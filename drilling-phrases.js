// Note phrases for drilling layers. Pure: no DOM, no storage.
// Seed wording comes from staff notes in five past drilling projects (.yuhe/drill-phrases/report.md).
// Template syntax: {a/b/c} fans out into one phrase per choice; any other {…} becomes a blank (SLOT) the user fills.
export const SLOT='__';
export const TONE_PREFIXES=Object.freeze(['疑似','疑為','推測']);
const SEED_TEMPLATES=[
 ['判讀',['地表鬆土','耕作土層','回填土','現代干擾層','自然沖積','水象沉積','疑似文化層','生土層','礫石層','自然堆積','{細砂土/細砂黏土/黏土}沖積層','L{n}']],
 ['根系',['土層內多植物根','土層內多植物細根','多植物根系分布','夾{零星/少量/多量}植物細根','頂部約{n}公分植物根較多','約{n}公分處有樹根']],
 ['質地',['質地鬆散','土質鬆散易崩','土質密度較低','土壤質地飽滿緊實','土質硬實','質地細緻','團塊顆粒明顯','結持度高','壤度{高/低}','以砂質顆粒為主','腐植質豐富呈深色']],
 ['含水',['含水量{高/偏高/低}','土層附黏性','底層多水','水分多土質濕黏','{a}至{b}公分呈軟泥狀','{n}cm以下開始出現地下水','疑因降雨影響']],
 ['包含物',['多鐵錳膠結物','有鐵錳膠結物使土色略為偏紅','有駁雜微量膠結物','有細碎風化砂岩','夾石英砂與深色細砂','多直徑{a}公分至{b}公分之礫石','另有零星碳粒分布']],
 ['擾動',['{n}公分處有碎紅磚','有零星細碎紅點，疑似為紅磚瓦','{n}cm處可見{塑膠垃圾/保麗龍/玻璃/混凝土塊}','推測為現代擾動','土色班雜夾有L{n}土色']],
 ['遺物',['{n}cm處出土{紅陶/碎陶/陶片}','有{獸骨/碎骨/貝類}','收入標本','過於細碎未收標本','未見史前遺物']],
 ['比較',['同上層','與上層相近','土色、土質延續上層','惟壤度{降低/增加}','粒徑{增大/轉細}','土色較上層{深/淺/略黃}']],
 ['語氣',[...TONE_PREFIXES,'難以確定為{A}或{B}']]
];
export function expandPhrase(template){
 const m=/\{([^{}]*\/[^{}]*)\}/.exec(template);
 if(!m)return [template.replace(/\{[^{}]*\}/g,SLOT)];
 return m[1].split('/').flatMap(choice=>expandPhrase(template.slice(0,m.index)+choice+template.slice(m.index+m[0].length)));
}
export const SEED_CATEGORIES=Object.freeze(SEED_TEMPLATES.map(([name,templates])=>Object.freeze({name,phrases:Object.freeze(templates.flatMap(expandPhrase))})));

// Hole-level facts staff used to write into the first / last layer note. {n} in an end reason is the hole depth.
export const SURFACE_SEEDS=Object.freeze(['地表為雜林','地表為菜園','地表為雜林內之草本植被','地表為草地','地表為雜草地','地表為竹林','地表有高大芒草叢生','周圍遭棄置廢棄物']);
export const END_REASON_SEEDS=Object.freeze(['{n}公分以下有礫石無法下鑽','{n}公分以下有大顆礫石無法下鑽','遭遇樹根與礫石無法下鑽','{n}cm處疑似遇石塊','{n}cm處疑似遇完整紅磚','{n}cm處疑似遇大範圍鋪面','{n}cm以下取土器已無法帶出土樣','達預定深度']);
export const fillDepth=(template,depth)=>template.replaceAll('{n}',depth>0?String(depth):SLOT);
// An end reason still worded exactly as a chip filled it follows the hole depth; one the user edited stays as typed.
export function followDepth(endReason,oldDepth,newDepth){
 const template=oldDepth!==newDepth&&END_REASON_SEEDS.find(t=>t.includes('{n}')&&fillDepth(t,oldDepth)===endReason);
 return template?fillDepth(template,newDepth):endReason;
}

// Clauses of a saved note, numbers turned into SLOT so 「25公分以下…」 and 「41公分以下…」 are one phrase.
const CLAUSE_BREAK=/[，,。；;！!？?\n／]+|\s\/\s/;
export const noteClauses=note=>note.split(CLAUSE_BREAK).map(normalizeClause).filter(s=>s&&s.length<=24);
export const normalizeClause=clause=>clause.trim().replace(/[0-9０-９]+(?:[.．][0-9０-９]+)?/g,SLOT);

export const firstSlot=(text,from=0)=>{const i=text.indexOf(SLOT,from);return i<0?null:[i,i+SLOT.length];};
const ENDS_CLAUSE=/[，,。；;、\n]$/;
const endsWithPrefix=text=>TONE_PREFIXES.some(p=>text.endsWith(p));
// A phrase after a tone prefix continues the same clause: 「疑似」+「回填土」→「疑似回填土」.
export function appendPhrase(note,phrase){
 const head=note.trimEnd();
 return !head||ENDS_CLAUSE.test(head)||endsWithPrefix(head)?head+phrase:head+'，'+phrase;
}
// Tone prefixes go in at the caret when it starts a clause (the user put it before 「文化層」); anywhere else, and every other phrase, appends.
// select = the first blank of the inserted phrase.
const atClauseStart=(note,caret)=>caret!==null&&caret<note.trimEnd().length&&(caret===0||/[，,。；;、\n]/.test(note[caret-1]));
export function insertPhrase(note,phrase,caret=null){
 if(TONE_PREFIXES.includes(phrase)&&atClauseStart(note,caret)){
  const at=Math.max(0,caret);return {note:note.slice(0,at)+phrase+note.slice(at),select:null,caret:at+phrase.length};
 }
 const next=appendPhrase(note,phrase);
 return {note:next,select:firstSlot(next,next.length-phrase.length),caret:next.length};
}
// Output join for a hole fact and a layer note: one 「。」 between them, never doubled.
export function joinSentences(first,second){
 const a=first.trim().replace(/[，,。；;、\s]+$/,''),b=second.trim().replace(/^[，,。；;、\s]+/,'');
 return a&&b?a+'。'+b:a||b;
}
