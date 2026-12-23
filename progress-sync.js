// 多組共用鑽探進度（老闆 12-23）。只送孔號、狀態、組別、時間；座標、紀錄和照片都不送。
// Each phone reports only its own holes; the server keeps one row per phone and hole, so two teams never overwrite each other.
// Merging happens here. Pure except createProgressSync, whose clock, network and storage are all injected.
import {holeKey} from './drill-plan.js';
export const TEAMS=[1,2,3,4];
export const POLL_MS=15000;
const RANK={claimed:1,drilling:2,done:3},CLAIM_MS=4*3600*1000,TIMEOUT_MS=10000,MAX_CHANGES=400;
export const normalizeCode=raw=>String(raw??'').normalize('NFKC').toUpperCase().replace(/[^A-Z0-9]/g,'');

const fresh=(state,at,now)=>state!=='claimed'||now-at<CLAIM_MS;
// What this phone has to say: its own hole records, plus the holes it reserved. A record replaces the reservation.
export function localStates(holes,claims,now){
 const out=new Map();
 for(const [key,c] of Object.entries(claims))if(fresh('claimed',c.at,now))out.set(key,{no:c.no,state:'claimed',at:c.at});
 for(const h of holes){const no=h.holeNo.trim(),key=holeKey(no),state=h.status==='done'?'done':'drilling',old=out.get(key);if(key&&no.length<=20&&(!old||RANK[state]>RANK[old.state]))out.set(key,{no,state,at:h.updatedAt});}
 return out;
}
// Only differences from what the server already confirmed. Until the hole records have been read, a missing one says nothing.
export function pendingChanges(local,acked,{holesLoaded=true}={}){
 const changes=[];
 for(const [key,l] of local)if(acked[key]?.state!==l.state)changes.push({key,no:l.no,state:l.state,at:l.at});
 if(holesLoaded)for(const [key,a] of Object.entries(acked))if(!local.has(key))changes.push({key,no:a.no,state:'none',at:null});
 return changes.slice(0,MAX_CHANGES);
}
export const emptyProgress=(code,team)=>({v:1,code:normalizeCode(code),team,label:'',rev:0,lastOk:0,claims:{},acked:{},remote:{}});
export function readProgress(json){
 try{
  const d=JSON.parse(json),plain=o=>o&&typeof o==='object'&&!Array.isArray(o);
  return d.v===1&&typeof d.code==='string'&&d.code&&TEAMS.includes(d.team)&&Number.isSafeInteger(d.rev)&&plain(d.claims)&&plain(d.acked)&&plain(d.remote)?d:null;
 }catch{return null;}
}
export function applyReply(state,sent,reply,device){
 const next={...state,rev:reply.rev,label:reply.label,lastOk:reply.now,acked:reply.reset?{}:{...state.acked},remote:reply.reset||state.rev===0?{}:{...state.remote},claims:{...state.claims}};
 for(const c of sent)if(c.state==='none')delete next.acked[c.key];else next.acked[c.key]={no:c.no,state:c.state};
 for(const h of reply.holes){if(h.device===device)continue;const id=`${h.key}|${h.device}`;if(h.state==='none')delete next.remote[id];else next.remote[id]={no:h.no,state:h.state,team:h.team,at:h.at};}
 // The server handles requests one after another, so of two teams reserving one hole the later one sees the earlier here and gives way.
 const lost=[],others=othersByHole(next,reply.now);
 for(const c of sent)if(c.state==='claimed'){const o=others.get(c.key);if(o&&o.team!==next.team){delete next.claims[c.key];lost.push({no:c.no,other:o});}}
 return {state:next,lost};
}
// The furthest report from any other phone for each hole; a tie goes to the earlier one.
export function othersByHole(state,now){
 const out=new Map();
 for(const [id,r] of Object.entries(state.remote)){if(!fresh(r.state,r.at,now))continue;const key=id.slice(0,id.lastIndexOf('|')),old=out.get(key);
  // Another team outranks a teammate at the same stage: that is the one worth hearing about.
  const mine=t=>t===state.team?1:0;if(!old||RANK[r.state]>RANK[old.state]||RANK[r.state]===RANK[old.state]&&(mine(r.team)-mine(old.team)||r.at-old.at)<0)out.set(key,r);}
 return out;
}
// Lays the shared progress over planStatus points. A CSV's older progress gives way to a live report.
export function withLive(points,state,local,now){
 const others=othersByHole(state,now);
 return points.map(p=>{
  const key=holeKey(p.no),own=local.get(key),other=others.get(key)??null;if(!own&&!other)return p;
  const top=!own||other&&RANK[other.state]>RANK[own.state]?other:own;
  return {...p,state:top.state,other,ownClaim:own?.state==='claimed'};
 });
}
const VERB={claimed:'要鑽',drilling:'正在鑽',done:'已經鑽完'};
export const clock=at=>new Date(at).toLocaleTimeString('zh-TW',{hour:'2-digit',minute:'2-digit',hour12:false});
export const otherText=(no,o)=>`第 ${o.team} 組${VERB[o.state]} ${no}（${clock(o.at)}）`;
// A teammate's reservation is no reason to stop; anything else is.
export const inTheWay=(other,team)=>!!other&&(other.team!==team||other.state!=='claimed');
export function collisions(local,state,now){
 const others=othersByHole(state,now),out=[];
 for(const [key,l] of local){const o=others.get(key);if(l.state==='drilling'&&o&&o.team!==state.team&&o.state!=='claimed')out.push({no:l.no,other:o});}
 return out;
}
// 「第 1 組：正在鑽 A022」 one line per team, this team first.
export function teamLines(local,state,now){
 const teams=new Map(),add=(team,no,s)=>{if(s==='done')return;const t=teams.get(team)??{drilling:new Set(),claimed:new Set()};t[s].add(no);teams.set(team,t);};
 for(const l of local.values())add(state.team,l.no,l.state);
 for(const r of Object.values(state.remote))if(fresh(r.state,r.at,now))add(r.team,r.no,r.state);
 const list=s=>[...s].sort((a,b)=>a.localeCompare(b,'zh-TW',{numeric:true})).join('、');
 return [...teams].sort(([a],[b])=>(b===state.team)-(a===state.team)||a-b).map(([team,t])=>`第 ${team} 組：${[t.drilling.size?`正在鑽 ${list(t.drilling)}`:'',t.claimed.size?`準備鑽 ${list(t.claimed)}`:''].filter(Boolean).join('；')}`);
}

// getLocal(state) → {local:Map, holesLoaded, hold}; hold = someone is typing a hole number, so listen but do not report yet.
export function createProgressSync({url,device,getLocal,save,onChange,fetch=globalThis.fetch.bind(globalThis),now=Date.now,setTimer=setTimeout,clearTimer=clearTimeout}){
 let state=null,status='idle',timer=0,running=null,again=false,on=false,fails=0,generation=0;
 const put=next=>{state=next;save(next);};
 async function once(){
  const g=generation,{local,holesLoaded,hold}=getLocal(state),sent=hold?[]:pendingChanges(local,state.acked,{holesLoaded});
  const stop=new AbortController(),limit=setTimer(()=>stop.abort(),TIMEOUT_MS);
  try{
   const res=await fetch(url,{method:'POST',cache:'no-store',signal:stop.signal,headers:{Authorization:`Bearer ${state.code}`,'Content-Type':'application/json'},body:JSON.stringify({device,team:state.team,since:state.rev,changes:sent.map(c=>({no:c.no,state:c.state,at:Math.round(c.at??now())}))})});
   if(g!==generation)return null;
   if(res.status===401){status='denied';onChange({changed:false,lost:[]});return null;}
   if(!res.ok)throw Error(String(res.status));
   const reply=await res.json();if(g!==generation)return null;
   const {state:next,lost}=applyReply(state,sent,reply,device);
   fails=0;status='ok';put(next);if(sent.length===MAX_CHANGES||reply.reset||lost.length)again=true;
   onChange({changed:!!(sent.length||reply.holes.length||reply.reset),lost});return true;
  }catch{if(g===generation){fails++;status='offline';onChange({changed:false,lost:[]});}return false;}
  finally{clearTimer(limit);}
 }
 function schedule(){clearTimer(timer);timer=0;if(on&&state&&status!=='denied')timer=setTimer(()=>sync(),Math.min(POLL_MS*2**Math.min(fails,2),60000));}
 // One request at a time: a change made meanwhile goes out right after.
 function sync(){
  if(!state)return Promise.resolve(false);if(running){again=true;return running;}
  clearTimer(timer);
  const mine=(async()=>{let ok;do{again=false;ok=await once();}while(again&&ok&&state);return ok===true;})().finally(()=>{if(running===mine){running=null;schedule();}});
  return running=mine;
 }
 return {
  get state(){return state;},get status(){return status;},
  // A project switch or leaving: whatever is still under way must not write into the new state.
  use(next){generation++;state=next;status='idle';fails=0;running=null;again=false;schedule();},
  update(next){put(next);},
  sync,
  resume(){if(on)return;on=true;if(state&&status!=='denied')sync();},
  pause(){on=false;clearTimer(timer);timer=0;}
 };
}
