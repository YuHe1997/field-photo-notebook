// Live note phrase suggestions for drilling layers. Pure: no DOM, no storage.
import {TONE_PREFIXES,SEED_CATEGORIES,SEED_FOLLOWS,noteClauses,normalizeClause,firstSlot,appendPhrase} from './drilling-phrases.js';
import {choices} from './drilling-form.js';

const FRAGMENT_BREAK=/[，,。；;、！!？?\n／]+|\s\/\s/g;
const CLAUSE_BREAK=/[，,。；;！!？?\n／]+|\s\/\s/;
const ENDS_BREAK=/[，,。；;、！!？?\n／]$/;
const ALL_SEEDS=Object.freeze(SEED_CATEGORIES.flatMap(c=>c.phrases));
const ALL_SEED_SET=new Set(ALL_SEEDS);
const KNOWN=new Set([...ALL_SEEDS,...Object.keys(SEED_FOLLOWS),...Object.values(SEED_FOLLOWS).flat()]);
const JUDGE_SEEDS=SEED_CATEGORIES.find(c=>c.name==='判讀')?.phrases??[];
const FOLLOW_CATEGORIES=Object.freeze(SEED_CATEGORIES.filter(c=>c.name!=='語氣'));
const ROOT_CAT_INDEX=Math.max(0,FOLLOW_CATEGORIES.findIndex(c=>c.name==='根系'));
const stripTone=text=>TONE_PREFIXES.reduce((v,p)=>v.startsWith(p)&&v.length>p.length?v.slice(p.length):v,text);

export function currentFragment(note,caret=null){
 const s=String(note??'');
 const end=caret===null||caret===undefined?s.length:Math.max(0,Math.min(caret,s.length));
 const before=s.slice(0,end);
 let rawStart=0;
 for(const m of before.matchAll(FRAGMENT_BREAK))rawStart=m.index+m[0].length;
 const raw=before.slice(rawStart),trimmedStart=raw.trimStart();
 return {start:rawStart+(raw.length-trimmedStart.length),end,text:trimmedStart.trimEnd()};
}

function lastClauseBefore(before){
 const parts=before.split(CLAUSE_BREAK);
 for(let i=parts.length-1;i>=0;i--){
  const c=normalizeClause(parts[i]);
  if(c)return c;
 }
 return '';
}

function projectFollows(holes,prev){
 if(!prev||!Array.isArray(holes)||!holes.length)return [];
 const counts=new Map();let order=0;
 for(const hole of [...holes].sort((a,b)=>(a.updatedAt??0)-(b.updatedAt??0))){
  for(const layer of hole.layers??[]){
   const clauses=noteClauses(layer.note??'');
   for(let i=0;i<clauses.length-1;i++){
    if(clauses[i]!==prev)continue;
    const next=clauses[i+1];
    if(!next||next===prev)continue;
    const entry=counts.get(next)??{text:next,count:0,last:0};
    entry.count++;entry.last=++order;counts.set(next,entry);
   }
  }
 }
 return [...counts.values()].sort((a,b)=>b.count-a.count||b.last-a.last).map(e=>e.text);
}

function projectFirstClauses(holes){
 if(!Array.isArray(holes)||!holes.length)return [];
 const counts=new Map();let order=0;
 for(const hole of [...holes].sort((a,b)=>(a.updatedAt??0)-(b.updatedAt??0))){
  for(const layer of hole.layers??[]){
   const first=noteClauses(layer.note??'')[0];
   if(!first)continue;
   const entry=counts.get(first)??{text:first,count:0,last:0};
   entry.count++;entry.last=++order;counts.set(first,entry);
  }
 }
 return [...counts.values()].sort((a,b)=>b.count-a.count||b.last-a.last).map(e=>e.text);
}

function categoryIndex(prev,bare){
 const exact=FOLLOW_CATEGORIES.findIndex(c=>c.phrases.includes(prev)||c.phrases.includes(bare));
 if(exact>=0)return exact;
 return FOLLOW_CATEGORIES.findIndex(c=>c.phrases.some(p=>p.length>=2&&(bare.includes(p)||p.includes(bare))));
}

function nextCategorySeeds(prev,bare){
 const cat=categoryIndex(prev,bare);
 const start=cat>=0?(cat+1)%FOLLOW_CATEGORIES.length:ROOT_CAT_INDEX;
 const out=[],perRound=2,maxLen=Math.max(...FOLLOW_CATEGORIES.map(c=>c.phrases.length));
 for(let offset=0;offset<maxLen;offset+=perRound){
  for(let i=0;i<FOLLOW_CATEGORIES.length;i++){
   const phrases=FOLLOW_CATEGORIES[(start+i)%FOLLOW_CATEGORIES.length].phrases;
   for(let k=0;k<perRound;k++)if(offset+k<phrases.length)out.push(phrases[offset+k]);
  }
 }
 return out;
}

function matchesFragment(fragText,text){
 if(!fragText)return false;
 if(text.includes(fragText))return true;
 const prefix=TONE_PREFIXES.find(p=>fragText.startsWith(p));
 return Boolean(prefix&&fragText.length>prefix.length&&text.startsWith(prefix)&&text.slice(prefix.length).includes(fragText.slice(prefix.length)));
}

export function suggestNotes({note='',caret=null,holes=[],limit=6}={}){
 if(!(limit>0))return [];
 const s=String(note??''),frag=currentFragment(s,caret);
 const own=Array.isArray(holes)&&holes.length?choices(holes,'note'):[];
 // A fragment that already is a whole known phrase (just tapped, or typed in full) asks what comes next.
 const bare=TONE_PREFIXES.reduce((v,p)=>v.startsWith(p)&&v.length>p.length?v.slice(p.length):v,frag.text);
 const complete=[frag.text,bare].some(t=>own.includes(t)||KNOWN.has(t));
 if(frag.text&&!complete){
  const prefix=TONE_PREFIXES.find(p=>frag.text.startsWith(p))||'';
  const rest=prefix?frag.text.slice(prefix.length):'';
  const useTone=Boolean(prefix&&rest),needle=useTone?rest:frag.text;
  const startsOwn=[],startsSeed=[],hasOwn=[],hasSeed=[];
  const matchInto=(list,starts,has)=>{
   for(const phrase of list){
    let out=phrase,target=phrase;
    if(useTone){
     if(TONE_PREFIXES.includes(phrase))continue;
     if(phrase.startsWith(prefix)){out=phrase;target=phrase.slice(prefix.length);}
     else if(TONE_PREFIXES.some(p=>phrase.startsWith(p)))continue;
     else {out=prefix+phrase;target=phrase;}
    }
    if(out===frag.text)continue;
    if(target.startsWith(needle))starts.push(out);
    else if(target.includes(needle))has.push(out);
   }
  };
  matchInto(own,startsOwn,hasOwn);
  matchInto(ALL_SEEDS,startsSeed,hasSeed);
  const seen=new Set(),result=[];
  for(const group of [startsOwn,startsSeed,hasOwn,hasSeed]){
   for(const text of group){
    if(seen.has(text))continue;
    seen.add(text);result.push({text});
    if(result.length>=limit)return result;
   }
  }
  if(result.length)return result;
  const norm=normalizeClause(frag.text),bare=stripTone(norm);
  const completed=ALL_SEED_SET.has(norm)||ALL_SEED_SET.has(bare)||(norm in SEED_FOLLOWS)||(bare in SEED_FOLLOWS)||own.includes(norm)||own.includes(bare);
  if(!completed)return [];
 }
 const used=new Set(noteClauses(s));
 const before=s.slice(0,frag.end),prev=lastClauseBefore(before);
 let candidates;
 if(prev){
  const bare=stripTone(prev);
  candidates=[
   ...projectFollows(holes,prev),
   ...(bare!==prev?projectFollows(holes,bare):[]),
   ...(SEED_FOLLOWS[prev]??[]),
   ...(bare!==prev?(SEED_FOLLOWS[bare]??[]):[]),
   ...own,
   ...nextCategorySeeds(prev,bare)
  ];
 }else{
  candidates=!s.trim()?[...projectFirstClauses(holes),...JUDGE_SEEDS]:[];
 }
 const seen=new Set(),result=[];
 for(const text of candidates){
  if(!text||used.has(text)||seen.has(text))continue;
  seen.add(text);result.push({text});
  if(result.length>=limit)break;
 }
 return result;
}

export function acceptSuggestion(note,caret,text){
 const s=String(note??''),frag=currentFragment(s,caret),slot=firstSlot(text);
 if(frag.text&&matchesFragment(frag.text,text)){
  const head=s.slice(0,frag.start),tail=s.slice(frag.end),next=head+text+tail,insertStart=head.length;
  return {note:next,select:slot?[insertStart+slot[0],insertStart+slot[1]]:null,caret:insertStart+text.length};
 }
 const before=s.slice(0,frag.end),tail=s.slice(frag.end),trimmed=before.trimEnd();
 const joined=/\s\/\s+$/.test(before)?before+text:ENDS_BREAK.test(trimmed)?trimmed+text:appendPhrase(before,text);
 const insertStart=joined.length-text.length;
 return {note:joined+tail,select:slot?[insertStart+slot[0],insertStart+slot[1]]:null,caret:joined.length};
}
