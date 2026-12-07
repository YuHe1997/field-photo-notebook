// Live note phrase suggestions for drilling layers. Pure: no DOM, no storage.
import {SLOT,TONE_PREFIXES,SEED_CATEGORIES,SEED_FOLLOWS,SURFACE_SEEDS,END_REASON_SEEDS,fillDepth,noteClauses,normalizeClause,firstSlot,appendPhrase} from './drilling-phrases.js';
import {choices} from './drilling-form.js';
import {DRILL_DB} from './drilling-db.js';
import {FACT_DB} from './drilling-fact-db.js';

const FRAGMENT_BREAK=/[，,。；;、！!？?\n／]+|\s\/\s/g;
const CLAUSE_BREAK=/[，,。；;！!？?\n／]+|\s\/\s/;
const CLAUSE_BREAK_G=/[，,。；;！!？?\n／]+|\s\/\s/g;
const ENDS_BREAK=/[，,。；;、！!？?\n／]$/;
const LEVEL_RANK=Object.freeze({詳:0,中:1,簡:2});
const KEYWORD_STOP=/土層內|地層內|土層中|地層中|土層|地層|土壤|本層|含量|比例|明顯|較多|較少|顆粒|__|[有之的內中為與及並且於呈而則也亦在以、，,。；;（）()~\s]/g;

const ALL_SEEDS=Object.freeze(SEED_CATEGORIES.flatMap(c=>c.phrases));
const JUDGE_SEEDS=SEED_CATEGORIES.find(c=>c.name==='判讀')?.phrases??[];
const SEED_BY_NAME=new Map(SEED_CATEGORIES.map(c=>[c.name,c.phrases]));

const DB_CLAUSES=Object.freeze([...DRILL_DB.clauses].sort((a,b)=>b.n-a.n));
const DB_TEXTS=Object.freeze(DB_CLAUSES.map(c=>c.t));
const DB_BY_TEXT=new Map(DB_CLAUSES.map(c=>[c.t,c]));
const DB_FOLLOWS=DRILL_DB.follows??{};
const DB_DEGREE=DRILL_DB.degree??[];
const DB_TEMPLATES=DRILL_DB.templates??{};
const DB_ORDER=DRILL_DB.order??[];

const DB_BY_GROUP=new Map();
const DB_BY_FACET=new Map();
for(const c of DB_CLAUSES){
 if(c.g){
  const list=DB_BY_GROUP.get(c.g)??[];
  list.push(c);DB_BY_GROUP.set(c.g,list);
 }
 if(c.f){
  const list=DB_BY_FACET.get(c.f)??[];
  list.push(c);DB_BY_FACET.set(c.f,list);
 }
}
for(const list of DB_BY_GROUP.values()){
 list.sort((a,b)=>(LEVEL_RANK[a.l]??3)-(LEVEL_RANK[b.l]??3)||b.n-a.n);
}

const TEMPLATE_FACET=new Map();
for(const [facet,list] of Object.entries(DB_TEMPLATES)){
 for(const t of list)if(!TEMPLATE_FACET.has(t))TEMPLATE_FACET.set(t,facet);
}

const FOLLOW_FACETS=Object.freeze(DB_ORDER.map(name=>{
 const seen=new Set(),phrases=[];
 for(const t of [...(DB_BY_FACET.get(name)?.map(c=>c.t)??[]),...(SEED_BY_NAME.get(name)??[])]){
  if(seen.has(t))continue;
  seen.add(t);phrases.push(t);
 }
 return Object.freeze({name,phrases:Object.freeze(phrases)});
}));
const ROOT_FACET_INDEX=Math.max(0,FOLLOW_FACETS.findIndex(c=>c.name==='根系'));
const DEFER_FACETS=new Set(['判讀','比較']);
const DETAIL_ORDER=Object.freeze([
 ...DB_ORDER.filter(f=>!DEFER_FACETS.has(f)),
 ...DB_ORDER.filter(f=>DEFER_FACETS.has(f))
]);

const KNOWN=new Set([
 ...ALL_SEEDS,
 ...DB_TEXTS,
 ...TEMPLATE_FACET.keys(),
 ...Object.keys(DB_FOLLOWS),
 ...Object.values(DB_FOLLOWS).flat(),
 ...Object.keys(SEED_FOLLOWS),
 ...Object.values(SEED_FOLLOWS).flat()
]);

// What the suggestion engine knows about one text field (備註, 地表現況, 終孔原因).
// texts(hole): that field's saved texts in one hole. phrases: lists to complete from, in priority order.
// follows(prev,bare): what usually comes after a clause, outside this project. known(text): a whole phrase it recognizes.
// backfill(prev,bare): further next-clause ideas. openers: offered on an empty box after this project's own first clauses.
// render(text): shows a stored phrase (終孔原因 puts the hole depth into its blank).
const NOTE_LEXICON=Object.freeze({
 texts:hole=>(hole.layers??[]).map(l=>l.note??''),
 phrases:[DB_TEXTS,ALL_SEEDS],
 follows:(prev,bare)=>{
  const dbHit=findDbEntry(prev),dbKey=dbHit&&dbHit.t!==prev&&dbHit.t!==bare?dbHit.t:null;
  return [...(DB_FOLLOWS[prev]??[]),...(bare!==prev?(DB_FOLLOWS[bare]??[]):[]),...(dbKey?(DB_FOLLOWS[dbKey]??[]):[]),...(SEED_FOLLOWS[prev]??[]),...(bare!==prev?(SEED_FOLLOWS[bare]??[]):[])];
 },
 known:text=>KNOWN.has(text)||Boolean(findDbEntry(text)),
 backfill:(prev,bare)=>nextFacetBackfill(prev,bare),
 openers:JUDGE_SEEDS,
 render:text=>text
});
const sameOpening=(a,b)=>a.slice(0,2)===b.slice(0,2);
function factLexicon(field,{seeds,render}){
 const {clauses,follows}=FACT_DB[field],all=[...clauses,...seeds],known=new Set(all);
 return {
  texts:hole=>[hole[field]??''],
  phrases:[clauses,seeds],
  // After 「地表為雜林」 the next clause is usually about the surroundings, not another 「地表為…」; after 「__公分以下…」, not another depth.
  follows:(prev,bare)=>[...(follows[prev]??[]),...(bare!==prev?(follows[bare]??[]):[])].filter(t=>!sameOpening(t,bare)),
  known:text=>known.has(text),
  backfill:(prev,bare)=>[...all.filter(t=>!sameOpening(t,bare)),...all.filter(t=>sameOpening(t,bare))],
  openers:[...seeds,...clauses],
  render
 };
}
// 專業鑽探紀錄的寫法（老闆 12-07；依 KNA ASB、七腳川實例整理，見 .yuhe/drill-facts-research.md）。
// 不放進 drilling-phrases.js 的 SEEDS：那裡規定每句都要是同事寫過的原句。排在同事前四句之後，空白欄就看得到。
export const PRO_SURFACE=Object.freeze(['整地後裸露地表','地表散佈陶片','地表未見遺物','雜草覆蓋能見度低','水田休耕','旱作田壟間','柏油鋪面破除後鑽探','水泥鋪面破除後鑽探']);
export const PRO_END_REASON=Object.freeze(['{n}公分處遇地下水孔壁塌陷','已達生土','{n}公分以下遇硬層無法鑽進','{n}公分處遇水泥塊或建築廢料無法下鑽','遇石頭停止鑽探']);
const withPro=(seeds,pro)=>[...new Set([...seeds.slice(0,4),...pro,...seeds.slice(4)])];
const SURFACE_LEXICON=Object.freeze(factLexicon('surface',{seeds:withPro(SURFACE_SEEDS,PRO_SURFACE),render:text=>text}));
const DEPTH_SLOT=new RegExp(SLOT+'(?=\\s*(?:公分|cm))');
// Known end reasons as templates: the seeds, and corpus phrases whose one blank is a depth (「__公分…」, 「__cm…」).
// (drilling-phrases.js keeps an older seeds-only followDepth: that file is hash-locked by the 備註 database build.)
const END_REASON_TEMPLATES=Object.freeze([...new Set([...END_REASON_SEEDS,...PRO_END_REASON,...FACT_DB.endReason.clauses.filter(t=>t.split(SLOT).length===2&&DEPTH_SLOT.test(t)).map(t=>t.replace(SLOT,'{n}'))])]);
// An end reason still worded exactly as a known phrase filled with the depth follows the hole depth; one the user edited stays as typed.
export function followDepth(endReason,oldDepth,newDepth){
 const template=oldDepth!==newDepth&&END_REASON_TEMPLATES.find(t=>fillDepth(t,oldDepth)===endReason&&t.includes('{n}'));
 return template?fillDepth(template,newDepth):endReason;
}
const endReasonLexicon=depth=>factLexicon('endReason',{seeds:withPro(END_REASON_SEEDS,PRO_END_REASON).map(t=>fillDepth(t,0)),render:text=>depth>0?text.replace(DEPTH_SLOT,String(depth)):text});

const stripTone=text=>TONE_PREFIXES.reduce((v,p)=>v.startsWith(p)&&v.length>p.length?v.slice(p.length):v,text);

function findDbEntry(text){
 if(!text)return null;
 const direct=DB_BY_TEXT.get(text);
 if(direct)return direct;
 const bare=stripTone(text);
 if(bare!==text){
  const b=DB_BY_TEXT.get(bare);
  if(b)return b;
 }
 for(const candidate of bare!==text?[text,bare]:[text]){
  for(const axis of DB_DEGREE){
   const ordered=[...axis].sort((a,b)=>b.length-a.length);
   const matched=ordered.find(w=>candidate.includes(w));
   if(!matched)continue;
   for(const alt of axis){
    if(alt===matched)continue;
    const hit=DB_BY_TEXT.get(candidate.replace(matched,alt));
    if(hit)return hit;
   }
  }
 }
 return null;
}

function facetOfClause(text){
 const entry=findDbEntry(text);
 if(entry?.f)return entry.f;
 const norm=normalizeClause(text),bare=stripTone(norm);
 return TEMPLATE_FACET.get(norm)??TEMPLATE_FACET.get(bare)??null;
}

function clauseSpans(s){
 const spans=[];
 let segStart=0;
 const pushSeg=(start,end)=>{
  const raw=s.slice(start,end);
  const lead=raw.length-raw.trimStart().length;
  const trimmed=raw.trim();
  if(trimmed)spans.push({start:start+lead,end:start+lead+trimmed.length,text:trimmed});
 };
 for(const m of s.matchAll(CLAUSE_BREAK_G)){
  pushSeg(segStart,m.index);
  segStart=m.index+m[0].length;
 }
 pushSeg(segStart,s.length);
 return spans;
}

function splitAllClauses(s){
 return clauseSpans(s).map(sp=>normalizeClause(sp.text)).filter(Boolean);
}

function spanAtCaret(s,caret){
 const pos=caret===null||caret===undefined?s.length:Math.max(0,Math.min(caret,s.length));
 const spans=clauseSpans(s);
 const inside=spans.find(sp=>pos>=sp.start&&pos<=sp.end);
 if(inside)return inside;
 for(let i=spans.length-1;i>=0;i--){
  if(spans[i].end<=pos)return spans[i];
 }
 return null;
}

function isKnownClause(lex,text,own){
 if(!text)return false;
 const norm=normalizeClause(text),bare=stripTone(text),bareNorm=stripTone(norm);
 for(const t of [text,norm,bare,bareNorm]){
  if(!t)continue;
  if(own.includes(t)||lex.known(t))return true;
 }
 return false;
}

export function currentFragment(note,caret=null){
 const s=String(note??'');
 const end=caret===null||caret===undefined?s.length:Math.max(0,Math.min(caret,s.length));
 const before=s.slice(0,end);
 let rawStart=0;
 for(const m of before.matchAll(FRAGMENT_BREAK))rawStart=m.index+m[0].length;
 const raw=before.slice(rawStart),trimmedStart=raw.trimStart();
 return {start:rawStart+(raw.length-trimmedStart.length),end,text:trimmedStart.trimEnd()};
}

function typingFragment(lex,{note='',caret=null,holes=[]}={}){
 const s=String(note??''),frag=currentFragment(s,caret);
 if(!frag.text)return false;
 const own=ownPhrases(lex,holes);
 if(isKnownClause(lex,frag.text,own))return false;
 const enclosing=clauseSpans(s).find(sp=>frag.end>=sp.start&&frag.end<=sp.end);
 if(enclosing&&isKnownClause(lex,enclosing.text,own))return false;
 return true;
}
export const isTypingFragment=opts=>typingFragment(NOTE_LEXICON,opts);

function lastClauseBefore(before){
 const parts=before.split(CLAUSE_BREAK);
 for(let i=parts.length-1;i>=0;i--){
  const c=normalizeClause(parts[i]);
  if(c)return c;
 }
 return '';
}

// This project's clauses of one field, most used first; ties go to the most recently used (as rankUsage).
function ownPhrases(lex,holes){
 if(!Array.isArray(holes)||!holes.length)return [];
 const counts=new Map();let order=0;
 for(const hole of [...holes].sort((a,b)=>(a.updatedAt??0)-(b.updatedAt??0)))for(const text of lex.texts(hole))for(const c of noteClauses(text)){
  const entry=counts.get(c)??{text:c,count:0,last:0};entry.count++;entry.last=++order;counts.set(c,entry);
 }
 return [...counts.values()].sort((a,b)=>b.count-a.count||b.last-a.last).map(e=>e.text);
}

function projectFollows(lex,holes,prev){
 if(!prev||!Array.isArray(holes)||!holes.length)return [];
 const counts=new Map();let order=0;
 for(const hole of [...holes].sort((a,b)=>(a.updatedAt??0)-(b.updatedAt??0))){
  for(const text of lex.texts(hole)){
   const clauses=noteClauses(text);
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

function projectFirstClauses(lex,holes){
 if(!Array.isArray(holes)||!holes.length)return [];
 const counts=new Map();let order=0;
 for(const hole of [...holes].sort((a,b)=>(a.updatedAt??0)-(b.updatedAt??0))){
  for(const text of lex.texts(hole)){
   const first=noteClauses(text)[0];
   if(!first)continue;
   const entry=counts.get(first)??{text:first,count:0,last:0};
   entry.count++;entry.last=++order;counts.set(first,entry);
  }
 }
 return [...counts.values()].sort((a,b)=>b.count-a.count||b.last-a.last).map(e=>e.text);
}

function facetIndex(prev,bare){
 const f=facetOfClause(prev)||facetOfClause(bare);
 if(f){
  const idx=FOLLOW_FACETS.findIndex(c=>c.name===f);
  if(idx>=0)return idx;
 }
 const exact=FOLLOW_FACETS.findIndex(c=>c.phrases.includes(prev)||c.phrases.includes(bare));
 if(exact>=0)return exact;
 return FOLLOW_FACETS.findIndex(c=>c.phrases.some(p=>p.length>=2&&(bare.includes(p)||p.includes(bare))));
}

function nextFacetBackfill(prev,bare){
 if(!FOLLOW_FACETS.length)return [];
 const cat=facetIndex(prev,bare);
 const start=cat>=0?(cat+1)%FOLLOW_FACETS.length:ROOT_FACET_INDEX;
 const out=[],perRound=2,maxLen=Math.max(...FOLLOW_FACETS.map(c=>c.phrases.length));
 for(let offset=0;offset<maxLen;offset+=perRound){
  for(let i=0;i<FOLLOW_FACETS.length;i++){
   const phrases=FOLLOW_FACETS[(start+i)%FOLLOW_FACETS.length].phrases;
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

const SUFFIX_MAX=6,FUNCTION_CHARS=new Set([...'有之的為與及並且於呈而則在以也亦或、']);
// [suffix, continuation starting with suffix] pairs, longest suffix first; within one length the lists keep their order (own → DB by count → seeds).
// A one-character suffix that is a function word, or a continuation that adds a single character, is not worth a chip.
export function suffixContinuations(fragment,lists){
 const out=[],seen=new Set();
 for(let k=Math.min(SUFFIX_MAX,fragment.length);k>=1;k--){
  const suffix=fragment.slice(-k);
  if(k===1&&FUNCTION_CHARS.has(suffix))continue;
  const level=[],next=new Map();
  lists.forEach((list,src)=>{for(const phrase of list){
   let at=phrase.indexOf(suffix);
   while(at>=0){
    const cont=phrase.slice(at);
    if(cont.length>=suffix.length+2){
     const step=cont.slice(0,suffix.length+1);next.set(step,(next.get(step)??0)+1);
     if(!seen.has(cont)){seen.add(cont);level.push([suffix,cont,src]);}
     break;
    }
    at=phrase.indexOf(suffix,at+1);
   }
  }});
  // This project's own wording first; then the most common next character: after 「質」, 「質地…」 before 「質豐富…」 (from 腐植質).
  const rank=([,cont])=>next.get(cont.slice(0,suffix.length+1))??0;
  out.push(...level.map((x,i)=>[x,i]).sort((a,b)=>(a[0][2]===0?0:1)-(b[0][2]===0?0:1)||rank(b[0])-rank(a[0])||a[1]-b[1]).map(([[suffix,cont]])=>[suffix,cont]));
 }
 return out;
}

export const suggestNotes=opts=>suggestPhrases(NOTE_LEXICON,opts);
// 地表現況 / 終孔原因: the same completions and next-clause chain as 備註, from their own phrase lists. depth fills 終孔原因's 「__」.
export function suggestFact(field,{text='',caret=null,holes=[],depth=0,limit=8}={}){
 const lex=field==='surface'?SURFACE_LEXICON:field==='endReason'?endReasonLexicon(depth):null;
 if(!lex)throw TypeError('unknown fact field: '+field);
 return suggestPhrases(lex,{note:text,caret,holes,limit});
}

function suggestPhrases(lex,{note='',caret=null,holes=[],limit=8}={}){
 if(!(limit>0))return [];
 const s=String(note??''),frag=currentFragment(s,caret);
 const ownRaw=ownPhrases(lex,holes),own=ownRaw.map(lex.render);
 const enclosing=clauseSpans(s).find(sp=>frag.end>=sp.start&&frag.end<=sp.end);
 const enclosingKnown=Boolean(enclosing&&isKnownClause(lex,enclosing.text,ownRaw));
 // A fragment that already is a whole known phrase (just tapped, or typed in full) asks what comes next.
 const complete=isKnownClause(lex,frag.text,ownRaw)||enclosingKnown;
 const lists=[own,...lex.phrases.map(list=>list.map(lex.render))];
 if(frag.text&&!complete){
  const prefix=TONE_PREFIXES.find(p=>frag.text.startsWith(p))||'';
  const rest=prefix?frag.text.slice(prefix.length):'';
  const useTone=Boolean(prefix&&rest),needle=useTone?rest:frag.text;
  const starts=lists.map(()=>[]),has=lists.map(()=>[]);
  lists.forEach((list,i)=>{
   for(const phrase of list){
    let out=phrase,target=phrase;
    if(useTone){
     if(TONE_PREFIXES.includes(phrase))continue;
     if(phrase.startsWith(prefix)){out=phrase;target=phrase.slice(prefix.length);}
     else if(TONE_PREFIXES.some(p=>phrase.startsWith(p)))continue;
     else {out=prefix+phrase;target=phrase;}
    }
    if(out===frag.text)continue;
    if(target.startsWith(needle))starts[i].push(out);
    else if(target.includes(needle))has[i].push(out);
   }
  });
  const seen=new Set(),result=[];
  const push=(text,label)=>{if(seen.has(text)||text===frag.text)return false;seen.add(text);result.push(label&&label!==text?{text,label}:{text});return result.length>=limit;};
  for(const group of starts)for(const text of group)if(push(text))return result;
  // Then look only at the last few characters typed: 「土壤質」 asks what usually follows 「質」 (or 「壤質」),
  // so a long, never-seen sentence still gets suggestions. text = whole fragment continued; label = what the chip shows.
  for(const [suffix,cont] of suffixContinuations(frag.text,lists))
   if(push(frag.text.slice(0,frag.text.length-suffix.length)+cont,cont))return result;
  for(const group of has)for(const text of group)if(push(text))return result;
  return result;
 }
 const used=new Set(splitAllClauses(s));
 const before=s.slice(0,frag.end);
 const prev=enclosingKnown&&frag.text?normalizeClause(enclosing.text):lastClauseBefore(before);
 let candidates;
 if(prev){
  const bare=stripTone(prev);
  candidates=[
   ...projectFollows(lex,holes,prev),
   ...(bare!==prev?projectFollows(lex,holes,bare):[]),
   ...lex.follows(prev,bare),
   ...ownRaw,
   ...lex.backfill(prev,bare)
  ];
 }else{
  candidates=!s.trim()?[...projectFirstClauses(lex,holes),...lex.openers]:[];
 }
 const seen=new Set(),result=[];
 for(const raw of candidates){
  if(!raw||used.has(raw)||used.has(normalizeClause(raw)))continue;
  const text=lex.render(raw);
  if(seen.has(text))continue;
  seen.add(text);result.push({text});
  if(result.length>=limit)break;
 }
 return result;
}

function keywordBigrams(text){
 const out=new Set();
 for(const part of String(text??'').split(KEYWORD_STOP)){
  if(part.length<2)continue;
  for(let i=0;i<=part.length-2;i++)out.add(part.slice(i,i+2));
 }
 return out;
}

function hasSharedBigram(text,targetBigrams){
 if(!targetBigrams.size)return false;
 for(const part of String(text??'').split(KEYWORD_STOP)){
  if(part.length<2)continue;
  for(let i=0;i<=part.length-2;i++)if(targetBigrams.has(part.slice(i,i+2)))return true;
 }
 return false;
}

// 「換句話說」must keep the amount: a related sentence saying 少量 is not a rewording of 含量高.
const MORE=/多|高|大量|密集|豐富|增加|遍佈/,LESS=/少|微|零星|低|稀|減少|銳減|偶見/;
const amountSide=t=>LESS.test(t)?'less':MORE.test(t)?'more':'none';
export function rephrase({note='',caret=null,holes=[],limit=8}={}){
 if(!(limit>0))return null;
 const s=String(note??'');
 const span=spanAtCaret(s,caret);
 if(!span)return null;
 const raw=span.text,norm=normalizeClause(raw),bare=stripTone(norm);
 const own=Array.isArray(holes)&&holes.length?choices(holes,'note'):[];
 const entry=findDbEntry(norm)??findDbEntry(bare);
 const inOwn=own.includes(norm)||own.includes(bare);
 if(!entry&&!inOwn)return null;

 const exclude=new Set([raw,norm]);
 // (a) Same synonym group (詳 → 中 → 簡, then n desc)
 const sameG=entry?(DB_BY_GROUP.get(entry.g)??[]).map(c=>c.t).filter(t=>!exclude.has(t)):[];

 // (b) Degree-axis adjacent replacements
 const degUnique=[],degSeen=new Set(exclude);
 for(const axis of DB_DEGREE){
  const ordered=[...axis].map((w,i)=>({w,i})).sort((a,b)=>b.w.length-a.w.length);
  const hit=ordered.find(x=>raw.includes(x.w));
  if(!hit)continue;
  for(const nextIdx of [hit.i-1,hit.i+1]){
   if(nextIdx<0||nextIdx>=axis.length)continue;
   const alt=raw.replace(hit.w,axis[nextIdx]);
   if(!alt||degSeen.has(alt))continue;
   degSeen.add(alt);degUnique.push(alt);
  }
 }

 // (c) Same facet with shared >=2-char keyword bigram (by n desc)
 const sameF=[];
 if(entry){
  const bg=keywordBigrams(raw);
  const queryBg=bg.size?bg:keywordBigrams(entry.t);
  if(queryBg.size){
   for(const c of DB_BY_FACET.get(entry.f)??[]){
    if(c.g===entry.g||exclude.has(c.t))continue;
    if(hasSharedBigram(c.t,queryBg)&&amountSide(c.t)===amountSide(raw))sameF.push(c.t);
   }
  }
 }

 // Reserve room for degree replacements when same-group is large, while keeping (a) -> (b) -> (c) order.
 const degReserve=limit>=4?Math.min(degUnique.length,Math.floor(limit/2)):0;
 const maxSameG=Math.max(0,limit-degReserve);
 const seen=new Set(exclude),items=[];
 const push=(text,cap=limit)=>{
  if(!text||seen.has(text)||items.length>=cap)return;
  seen.add(text);items.push({text});
 };
 for(const t of sameG)push(t,maxSameG);
 for(const t of degUnique)push(t,limit);
 for(const t of sameG)push(t,limit);
 for(const t of sameF)push(t,limit);
 if(!items.length)return null;
 return {range:[span.start,span.end],items};
}

export function detailHints({note='',holes=[],limit=3}={}){
 if(!(limit>0))return [];
 const s=String(note??'');
 const clauses=splitAllClauses(s);
 const used=new Set(clauses);
 const present=new Set();
 for(const c of clauses){
  const f=facetOfClause(c);
  if(f)present.add(f);
 }
 const own=Array.isArray(holes)&&holes.length?choices(holes,'note'):[];
 const ownByFacet=new Map();
 for(const c of own){
  const f=facetOfClause(c);
  if(!f)continue;
  const list=ownByFacet.get(f)??[];
  list.push(c);ownByFacet.set(f,list);
 }
 const groups=[];
 for(const facet of DETAIL_ORDER){
  if(present.has(facet))continue;
  const candidates=[
   ...(ownByFacet.get(facet)??[]),
   ...(DB_BY_FACET.get(facet)?.map(c=>c.t)??[]),
   ...(DB_TEMPLATES[facet]??[])
  ];
  const seen=new Set(),items=[];
  for(const text of candidates){
   if(!text||used.has(text)||seen.has(text))continue;
   seen.add(text);items.push({text});
   if(items.length>=limit)break;
  }
  if(items.length){
   groups.push({facet,items});
   if(groups.length>=4)break;
  }
 }
 return groups;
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

export function replaceRange(note,[start,end],text){
 const s=String(note??'');
 const a=Math.max(0,Math.min(start,s.length)),b=Math.max(a,Math.min(end,s.length));
 const next=s.slice(0,a)+text+s.slice(b),slot=firstSlot(text);
 return {note:next,select:slot?[a+slot[0],a+slot[1]]:null,caret:a+text.length};
}

// 鑽探要素清單（老闆 12-07）用：這段備註已寫到哪些分類（判讀、鬆緊黏性、含水…）。
export const noteFacets=note=>new Set(splitAllClauses(String(note??'')).map(facetOfClause).filter(Boolean));
// 某一類的寫法：本案自己寫過的優先，再來是五案資料庫（依出現次數），最後是填空範本；已寫進備註的不再列。
export function facetPhrases(facet,{note='',holes=[]}={}){
 const used=new Set(splitAllClauses(String(note??'')));
 const own=Array.isArray(holes)&&holes.length?choices(holes,'note').filter(c=>facetOfClause(c)===facet):[];
 const seen=new Set(),out=[];
 for(const t of [...own,...(DB_BY_FACET.get(facet)?.map(c=>c.t)??[]),...(DB_TEMPLATES[facet]??[])]){
  if(!t||used.has(t)||seen.has(t))continue;
  seen.add(t);out.push(t);
 }
 return out;
}
