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
export function normalizeWork(clause){
 return stripLead(String(clause??'').replace(COORD,'').replace(/[（(]\s*[）)]/g,'')).replace(MEASURE,SLOT).replace(/__\s*(?:[-~～至到－])\s*__/g,'__～__').trim();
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
const ownPhrases=records=>rank(records,cs=>cs);
const ownFollows=(records,prev)=>rank(records,cs=>cs.flatMap((c,i)=>c===prev&&cs[i+1]&&!isContractor(cs[i+1])?[cs[i+1]]:[]));

const BANK=Object.freeze([...WORK_DB.clauses,...WORK_DB.seeds]);
const KNOWN=new Set(BANK);

export function suggestWork({text='',caret=null,records=[],limit=8}={}){
 if(!(limit>0))return [];
 const s=String(text??''),frag=workFragment(s,caret),own=ownPhrases(records);
 // Still filling a phrase's blanks (「滯洪池開挖80～__公分」): no suggestions until they are done.
 if(frag.text.includes(SLOT)||nextBlank(s,frag.end))return [];
 const known=t=>KNOWN.has(t)||own.includes(t);
 const fragNorm=normalizeWork(frag.text);
 // Professional wording (施工綱要規範、計畫書) before the reports' own wording; this project's saved texts before both.
 const lists=[own,WORK_DB.seeds,WORK_DB.clauses];
 const seen=new Set(),result=[];
 const push=(t,label)=>{if(!t||seen.has(t)||t===frag.text||t===fragNorm)return false;seen.add(t);result.push(label&&label!==t?{text:t,label}:{text:t});return result.length>=limit;};
 if(frag.text&&!known(fragNorm)){
  const starts=[],has=[];
  for(const list of lists)for(const p of list){if(p.startsWith(frag.text))starts.push(p);else if(p.includes(frag.text))has.push(p);}
  for(const p of starts)if(push(p))return result;
  // Borrow only on two or more characters (one character, 「地」, pulls in 「地面作業」), and never across a direction: 「北基地」 must not take 「…基地排水銜接蔗埕排水0支線」 from 南基地.
  for(const [suffix,cont] of suffixContinuations(frag.text,lists))if(suffix.length>=2&&/[^0-9０-９.．~～\-_ ]/.test(suffix)&&!/[東西南北]/.test(frag.text.at(-suffix.length-1)??'')&&push(frag.text.slice(0,frag.text.length-suffix.length)+cont,cont))return result;
  for(const p of has)if(push(p))return result;
  return result;
 }
 const before=workClauses(s.slice(0,frag.text?frag.end:frag.start)),prev=before.at(-1),used=new Set(workClauses(s));
 // 「滯洪池開挖__～__公分」 with no chain of its own continues like the known item it starts with (「滯洪池開挖」).
 const base=prev&&!WORK_DB.follows[prev]?Object.keys(WORK_DB.follows).filter(k=>k.length>=3&&prev.startsWith(k)).sort((a,b)=>b.length-a.length)[0]:null;
 // A new line starts with the contractors; otherwise professional items before the reports' wording.
 const contractors=WORK_DB.clauses.filter(isContractor),rest=[...WORK_DB.seeds,...WORK_DB.clauses];
 const candidates=prev?[...ownFollows(records,prev),...(WORK_DB.follows[prev]??[]),...(base?WORK_DB.follows[base]:[]),...own,...rest]:[...own,...contractors,...rest];
 for(const c of candidates){if(used.has(c)||prev&&isContractor(c)&&!isContractor(prev))continue;if(push(c))break;}
 return result;
}

// Put a chosen phrase in: it replaces the fragment it completes, otherwise it is added after 「，」 (or right away at a line start).
// select = the phrase's first blank, so the user types the depth.
export function acceptWork(text,caret,phrase){
 const s=String(text??''),frag=workFragment(s,caret);
 let head,tail;
 if(frag.text&&phrase.includes(frag.text)){head=s.slice(0,frag.start);tail=s.slice(frag.end);}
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
