// 南科嘉義二期「作業項目、範圍與深度」與紀錄集「工程描述」的接龍。Pure: no DOM, no storage.
// Same chain as 鑽探備註: while typing, complete from phrases (starts-with, then what follows the last few characters, then contains);
// after a finished clause, offer what usually comes next. This project's own wording first, then the phrase bank.
// Unlike 備註, facility codes stay as written (滯1、嘉58、TTB101); only measurements and coordinates are blanked or dropped.
import {SLOT,firstSlot} from './drilling-phrases.js';
import {suffixContinuations} from './drilling-suggest.js';
import {WORK_DB} from './nanke-work-db.js';

// List markers at the start of a line, one or several: 「1.」「2. 」「(1)」「（2） 」「1.(1)」「1. 1.(1) 」.
const LEAD=/^[ \t]*(?:(?:[0-9０-９]+[ \t]*[.．](?![0-9０-９])|[（(][0-9０-９]+[）)])[ \t]*)*/;
const FRAGMENT_BREAK=/[，,。；;、：:\n]/g;
const CLAUSE_BREAK=/[，,。；;：:\n]+/;
const ENDS_BREAK=/[，,。；;、：:\n]$/;
const COORD=/[（(][^（()）]*?[0-9]{2}\.[0-9]{3,}[^（()）]*?[0-9]{3}\.[0-9]{2,}[^（()）]*?[）)]|[0-9]{2}\.[0-9]{3,}\s*[,，、]\s*[0-9]{3}\.[0-9]{3,}/g;
// A number that is a measurement (「約100公分」「80~120公分」「0.8公尺」) becomes a blank; a code like 滯1 or 嘉58 does not.
const NUMBER='[0-9０-９]+(?:[.．][0-9０-９]+)?';
const MEASURE=new RegExp(NUMBER+'(?=\\s*(?:(?:[-~～至到]|－)\\s*'+NUMBER+'\\s*)?(?:公分|公尺|cm|CM|m(?![a-zA-Z])|米))','g');
const MAX_CLAUSE=40;

const stripLead=line=>line.replace(LEAD,'');
// 區名一律加引號（老闆 12-04）：「滯1」「停1」「綠2」「環1」「電1」「產（一）-1」，以及當地名用的「水」「電」（「水」區、「電」之東側）。
// 已有引號不重複加；灑水、排水、電線這類一般用字不動。打字時比對忽略引號，打「環」照樣找得到「環1」。
const AREA_CODE=/「?((?:滯|停|綠|環|綜|電)[0-9０-９]+|產[（(]一[）)]-?[0-9０-９]+)」?/g;
const AREA_CHAR=/(^|[^\u4e00-\u9fff「]|[於至與往在之及、])([水電])(?=[區之])/g;
export const quoteAreas=t=>String(t??'').replace(AREA_CODE,'「$1」').replace(AREA_CHAR,'$1「$2」');
export function normalizeWork(clause){
 return quoteAreas(stripLead(String(clause??'').replace(COORD,'').replace(/[（(]\s*[）)]/g,'')).replace(MEASURE,SLOT).replace(/__\s*(?:[-~～至到－])\s*__/g,'__～__').trim());
}
// Every clause of a text, normalized, in order; each line's list marker is dropped.
export function workClauses(text){
 const out=[];
 for(const line of String(text??'').replace(COORD,'').split('\n'))
  for(const part of stripLead(line).split(CLAUSE_BREAK)){const c=normalizeWork(part);if(c&&c.length<=MAX_CLAUSE)out.push(c);}
 return out;
}
const isContractor=c=>/(公司|工程處|營造廠)$/.test(c);

// The fragment being typed: from the last break (or the line's list marker) to the caret.
export function workFragment(text,caret=null){
 const s=String(text??''),end=caret===null||caret===undefined?s.length:Math.max(0,Math.min(caret,s.length)),before=s.slice(0,end);
 let start=0;for(const m of before.matchAll(FRAGMENT_BREAK))start=m.index+m[0].length;
 const lineStart=before.lastIndexOf('\n')+1;
 if(start===lineStart)start+=before.slice(lineStart).match(LEAD)[0].length;
 const raw=before.slice(start),lead=raw.length-raw.trimStart().length;
 return {start:start+lead,end,text:raw.trim()};
}

// records: [{text}] oldest first (saved 作業項目 by day, saved 工程描述 by update time).
function rank(records,pick){
 const counts=new Map();let order=0;
 for(const r of records??[]){const clauses=workClauses(r.text);for(const c of pick(clauses)){const e=counts.get(c)??{text:c,count:0,last:0};e.count++;e.last=++order;counts.set(c,e);}}
 return [...counts.values()].sort((a,b)=>b.count-a.count||b.last-a.last).map(e=>e.text);
}
// 少於 2 字的（打到一半的「環」）不算自己寫過的片語，跟片語庫同一個門檻。
const ownPhrases=records=>rank(records,cs=>cs.filter(c=>c.length>=2));
const ownFollows=(records,prev)=>rank(records,cs=>cs.flatMap((c,i)=>c===prev&&cs[i+1]&&!isContractor(cs[i+1])?[cs[i+1]]:[]));

// 照片所在區域（區域參考算出的名稱與權重）：提到這些區的片語往前，只提到別區的往後，沒提到區的不動。
// 交界兩區都有照片時按權重輪流排（6:4 大約每 5 個裡 3 個、2 個），兩區都看得到；
// 同一區裡維持原順序（本案自己寫過的 → 專業用語 → 月報寫法），也就是參考歷史紀錄。
// 區界資料寫「產(一)-1」，月報多寫全形「產（一）-1」：括號全半形都算。
const escape=t=>t.replace(/[(（]/g,'[（(]').replace(/[)）]/g,'[）)]');
const areaPattern=name=>new RegExp(name.length===1?'「'+name+'」|'+name+'區':escape(name)+'(?![0-9０-９])');
const OTHER_AREA=/(?:滯|停|綠|環|綜)[0-9０-９]|產[（(]一[）)]-?[0-9０-９]|「[水電]」|[水電]區/;
export function areaScorer(areas){
 const list=(areas??[]).filter(a=>a?.name&&a.weight>0).sort((a,b)=>b.weight-a.weight).map(a=>({re:areaPattern(a.name),weight:a.weight}));
 if(!list.length)return null;
 // 片語屬於它提到的、權重最高的那一區；只提到別區回 -1，沒提到區回 null。
 const areaOf=text=>{const i=list.findIndex(a=>a.re.test(text));return i>=0?i:OTHER_AREA.test(text)?-1:null;};
 return {list,areaOf};
}
function byArea(items,scorer,own=[]){
 if(!scorer)return items;
 const buckets=scorer.list.map(()=>[]),plain=[],others=[];
 for(const t of items){const i=scorer.areaOf(t);(i===null?plain:i<0?others:buckets[i]).push(t);}
 // 同一區裡，自己寫過的（寫越多次越前面）先出。
 const rankOf=t=>{const i=own.indexOf(t);return i<0?Infinity:i;};
 for(const b of buckets)b.sort((x,y)=>rankOf(x)-rankOf(y));
 // 平滑加權輪流：每輪各區加上自己的權重，分數最高的出一個、扣掉總權重。
 const out=[],credit=scorer.list.map(()=>0),total=scorer.list.reduce((n,a)=>n+a.weight,0);
 while(buckets.some(b=>b.length)){let best=-1;scorer.list.forEach((a,i)=>{if(!buckets[i].length)return;credit[i]+=a.weight;if(best<0||credit[i]>credit[best])best=i;});credit[best]-=total;out.push(buckets[best].shift());}
 return [...out,...plain,...others];
}

// 土質土色用自己的片語庫（WORK_DB.strata），作業項目與工程描述用 WORK_DB。
export const STRATA_DB=Object.freeze({clauses:[],seeds:WORK_DB.strata?.seeds??[],follows:WORK_DB.strata?.follows??{}});
export const STRATA_SUMMARY_DB=Object.freeze({clauses:[],seeds:WORK_DB.strataSummary?.seeds??[],follows:WORK_DB.strataSummary?.follows??{}});
const knownSets=new WeakMap();
const knownOf=db=>{if(!knownSets.has(db))knownSets.set(db,new Set([...db.clauses,...db.seeds]));return knownSets.get(db);};

// 比對時忽略標點與空白（「環1」、(一)、全半形括號）。
const PUNCT=/[\s「」『』"'“”‘’（）()、，,。．.；;：:]/g;
const bare=t=>String(t??'').replace(PUNCT,'');
// 這一行是主項目（「1. 」、「2.」，承包商那行）還是子項目（「(1)」「1.(1)」）。沒有編號回 null。
export function lineKind(text,caret=null){
 const s=String(text??''),end=caret===null||caret===undefined?s.length:Math.max(0,Math.min(caret,s.length)),line=s.slice(s.lastIndexOf('\n',end-1)+1,end);
 if(/^[ \t]*(?:[0-9０-９]+[ \t]*[.．]?[ \t]*)?[（(][0-9０-９]+[）)]/.test(line))return 'child';
 if(/^[ \t]*[0-9０-９]+[ \t]*[.．](?![0-9０-９])/.test(line))return 'main';
 return null;
}
// lineType：'child' 不列營造公司（紀錄集工程描述整欄都是）；不給就看這一行的編號。
export function suggestWork({text='',caret=null,records=[],areas=[],limit=8,db=WORK_DB,lineType=null}={}){
 if(!(limit>0))return [];
 const s=String(text??''),frag=workFragment(s,caret),own=ownPhrases(records);
 // Still filling a phrase's blanks (「滯洪池開挖80～__公分」): no suggestions until they are done.
 if(frag.text.includes(SLOT)||nextBlank(s,frag.end))return [];
 const KNOWN=knownOf(db),known=t=>KNOWN.has(t)||own.includes(t),scorer=areaScorer(areas);
 const fragNorm=normalizeWork(frag.text);
 // Professional wording (施工綱要規範、計畫書) before the reports' own wording; this project's saved texts before both.
 const lists=[own,db.seeds,db.clauses];
 const seen=new Set(),result=[];
 // 主項目只列營造公司；子項目不列營造公司。
 const kind=lineType??lineKind(s,frag.end),allow=t=>kind==='main'?isContractor(t):kind==='child'?!isContractor(t):true;
 const push=(t,label)=>{if(!t||seen.has(t)||t===frag.text||t===fragNorm||!allow(t))return false;seen.add(t);result.push(label&&label!==t?{text:t,label}:{text:t});return result.length>=limit;};
 // 片語本身含「、」（「黃褐色混灰色黏土、砂土」）：游標前剛好是整句已知片語時，當作已完成、給下一步。
 const head=s.slice(0,frag.end),whole=frag.text&&s.slice(frag.start-1,frag.start)==='、'?[...own,...db.seeds,...db.clauses].find(p=>p.includes('、')&&head.endsWith(p)):null;
 if(frag.text&&!whole&&!known(fragNorm)){
  const starts=[],has=[];
  const bf=bare(frag.text);
  for(const list of lists)for(const p of list){if(p.startsWith(frag.text)||bf&&bare(p).startsWith(bf))starts.push(p);else if(p.includes(frag.text)||bf&&bare(p).includes(bf))has.push(p);}
  for(const p of byArea(starts,scorer,own))if(push(p))return result;
  // Borrow only on two or more characters (one character, 「地」, pulls in 「地面作業」), and never across a direction: 「北基地」 must not take 「…基地排水銜接蔗埕排水0支線」 from 南基地.
  // 接在引號中間的（「環1」→「環1」西北角）不算借用，開頭相符那裡已經有了。
  for(const [suffix,cont] of suffixContinuations(frag.text,lists))if(suffix.length>=2&&!/^[」』）)]/.test(cont.slice(suffix.length))&&/[^0-9０-９.．~～\-_ ]/.test(suffix)&&!/[東西南北]/.test(frag.text.at(-suffix.length-1)??'')&&push(frag.text.slice(0,frag.text.length-suffix.length)+cont,cont))return result;
  for(const p of byArea(has,scorer,own))if(push(p))return result;
  return result;
 }
 const before=workClauses(s.slice(0,frag.text?frag.end:frag.start)),prev=whole??before.at(-1),used=new Set([...workClauses(s),...(whole?[whole]:[])]);
 // 「滯洪池開挖__～__公分」 with no chain of its own continues like the known item it starts with (「滯洪池開挖」).
 const base=prev&&!db.follows[prev]?Object.keys(db.follows).filter(k=>k.length>=3&&prev.startsWith(k)).sort((a,b)=>b.length-a.length)[0]:null;
 // A new line starts with the contractors; otherwise professional items before the reports' wording.
 const contractors=db.clauses.filter(isContractor),rest=[...db.seeds,...db.clauses];
 // 已經寫過的公司排到最後（新的主項目通常是另一家）。
 if(kind==='main'){const all=[...new Set([...own,...contractors])];for(const c of [...all.filter(c=>!used.has(c)),...all.filter(c=>used.has(c))])if(push(c))break;return result;}
 const candidates=prev?byArea([...ownFollows(records,prev),...(db.follows[prev]??[]),...(base?db.follows[base]:[]),...own,...rest],scorer,own):[...byArea(own,scorer,own),...contractors,...byArea(rest,scorer,own)];
 for(const c of candidates){if(used.has(c)||prev&&isContractor(c)&&!isContractor(prev))continue;if(push(c))break;}
 return result;
}

// Put a chosen phrase in: it replaces the fragment it completes, otherwise it is added after 「，」 (or right away at a line start).
// select = the phrase's first blank, so the user types the depth.
export function acceptWork(text,caret,phrase){
 const s=String(text??''),frag=workFragment(s,caret);
 let head,tail;
 if(frag.text&&(phrase.includes(frag.text)||bare(phrase).includes(bare(frag.text)))){head=s.slice(0,frag.start);tail=s.slice(frag.end);}
 else{
  const before=s.slice(0,frag.end),lineStart=before.lastIndexOf('\n')+1,line=before.slice(lineStart);
  const atStart=!before.trim()||ENDS_BREAK.test(before.trimEnd())||line.match(LEAD)[0].length===line.length;
  head=atStart?before:before.trimEnd()+'，';tail=s.slice(frag.end);
 }
 const slot=firstSlot(phrase),at=head.length;
 return {text:head+phrase+tail,select:slot?[at+slot[0],at+slot[1]]:null,caret:at+phrase.length};
}
// Enter on a line that still has a blank selects it, so 「__～__公分」 is: type, Enter, type. null = Enter does its usual thing.
export function nextBlank(text,caret){
 const s=String(text??''),lineEnd=(i=>i<0?s.length:i)(s.indexOf('\n',caret)),lineStart=s.lastIndexOf('\n',Math.max(0,caret-1))+1;
 const i=s.slice(lineStart,lineEnd).indexOf(SLOT);
 return i<0?null:[lineStart+i,lineStart+i+SLOT.length];
}
export {SLOT};

// 「沿用本機上一筆」：數字＋公分／公尺換成 __（今天一定要重填，不會把昨天的深度當今天的），其餘照抄、編號與換行不動。
export const blankMeasures=text=>String(text??'').replace(MEASURE,SLOT).replace(/__(\s*)(?:[-~～至到－])(\s*)__/g,'__～__');
// prev：上一個有填作業項目的工作日草稿。監看日期保留今天的。
export function carryOver(prev,fields,today){
 const out={};
 for(const key of fields)out[key]=key==='date'?today.date??'':key==='workScope'||key==='strataDesc'?blankMeasures(prev?.[key]):String(prev?.[key]??'');
 return out;
}
// 本機草稿裡，今天之前最近一個作業項目有內容的工作日。entries：[[day, draft]]。
export function previousFilledDay(entries,today){
 return entries.filter(([day,d])=>day<today&&typeof d?.workScope==='string'&&d.workScope.trim()).sort((a,b)=>b[0].localeCompare(a[0]))[0]??null;
}
