// 南科作業項目「五要素」：位置、機具、範圍／深度、方向、土方去向。Pure: no DOM, no storage, no model.
// 每條作業子項目用詞表與規則判斷已寫到哪些要素，只建議還缺、而且對這種工作有意義的要素：
// 開挖、整地、管溝這類土方工作才建議深度、方向、土方去向；圍籬噴漆、組合屋只會建議位置。
import {SLOT,firstSlot} from './drilling-phrases.js';
import {workFragment,lineKind,quoteAreas} from './nanke-work-suggest.js';
import {WORK_DB} from './nanke-work-db.js';

const LEAD=/^[ \t]*(?:(?:[0-9０-９]+[ \t]*[.．](?![0-9０-９])|[（(][0-9０-９]+[）)])[ \t]*)*/;
const PLACE='(?:滯[0-9０-９]|停[0-9０-９]|綠[0-9０-９一二三四五六七八九]|產[（(]一[）)]-?[0-9０-９]|環[0-9０-９]?|水區|「[水電]」|電[0-9０-９]|綜[0-9０-９]|嘉58|TTB[0-9]+|AAB[0-9]+|F[0-9]{3}|[北南]基地)';
// 判斷「已寫到」的規則。寫「未下挖」「表土推平」也算交代了深度。
export const FACTS=Object.freeze([
 {key:'位置',has:new RegExp(PLACE+'|[東西南北]{1,2}側|區域|工區|路段')},
 {key:'機具',has:/挖土機|怪手|推土機|堆土機|壓路機|卡車|土車|運土車|夾板車|灑水車|吊車|鑽機|鑽掘機|平土機|鏟裝機|破碎機|打樁機|機具|人工/},
 {key:'範圍深度',has:new RegExp('(?:[0-9０-９]+|'+SLOT+')\\s*(?:公分|公尺|cm|m(?![a-z]))|深約|深度|範圍|長約|寬約|未下挖|未開挖|表土|地表下')},
 {key:'方向',has:/由[東西南北]{1,2}向[東西南北]{1,2}|往[東西南北]{1,2}|朝.{1,8}方向|向[東西南北]{1,2}側?(?:推進|延伸|持續)/},
 {key:'土方去向',has:/土方|堆置|運至|運往|墊高|墊土|外運|回填|棄土|暫置/}
]);
// 有土方的工作：才問深度、方向、土方去向。
// 老闆 12-04：「土堤整理」沒出現要素 → 土堤、墊土、覆土、客土、壓實、表土這類也算土方工作。
const EARTHWORK=/挖|整地|推平|填|溝|鑽孔|基礎|降挖|剝除|掘除|整平|鋪整|夯實|滾壓|運土|土堤|堤頂|土方|墊土|墊高|堆土|覆土|客土|鋪墊|壓實|表土|黑砂/;
// 要用機具的工作：土方工作之外，樹木移除清運、除草、吊運吊掛也問機具。
const MACHINE_WORK=/挖|整地|推平|填|溝|鑽孔|降挖|剝除|掘除|整平|鋪整|夯實|滾壓|運土|土堤|堤頂|土方|墊土|墊高|堆土|覆土|客土|鋪墊|壓實|表土|黑砂|灑水|打設|吊放|吊運|吊掛|樹木|除草|清運/;
// 往一個方向推進的開挖：才問方向（整地不問）。
const ADVANCING=/開挖|下挖|降挖|挖掘|推進/;
// 判斷工作類型前先拿掉機具名稱：「挖土機吊放」不是開挖。
const work=c=>c.replace(/挖土機|怪手|推土機|堆土機|壓路機|運土車|土車/g,'');
const OPTIONS=Object.freeze({
 // 嘉科月報寫法：寫出幾台什麼機具（八成以上的條目都有），範圍寫東西向、南北向、深度。
 機具:['由一台挖土機施作','由兩台挖土機施作','由一台推土機推平','由一台壓路機壓實','由土車將土方載運'],
 範圍深度:['範圍東西向約__公尺、南北向約__公尺、深度約__公尺','下挖深度約__公分'],
 方向:['由南向北推進','由北向南推進','由東向西推進','由西向東推進'],
 土方去向:['土方往__側堆置','土方運至__作為墊土','土方就地回填']
});
const isContractor=c=>/(公司|工程處|營造廠)$/.test(c);

// 目前游標所在的那一條（一行）：內容、內容起點、行尾。
function itemAt(text,caret){
 const s=String(text??''),pos=caret===null||caret===undefined?s.length:Math.max(0,Math.min(caret,s.length));
 const start=s.lastIndexOf('\n',pos-1)+1,endAt=s.indexOf('\n',pos),end=endAt<0?s.length:endAt;
 const line=s.slice(start,end),lead=line.match(LEAD)[0].length;
 return {start,end,contentStart:start+lead,content:line.slice(lead).trim(),pos};
}
// 本案最常寫的位置（「滯1北側」），從自己的紀錄與片語庫取，給「補位置」用。
function topPlaces(records,limit=3){
 // 區名一律加引號：「滯1」北側。
 const counts=new Map(),re=new RegExp('「?'+PLACE+'」?[東西南北]{0,2}側?','g');
 for(const t of [...(records??[]).map(r=>r.text),...WORK_DB.clauses])for(const m of String(t??'').matchAll(re)){const bare=m[0].replace(/[「」]/g,''),k=/^[水電](?![0-9０-９])/.test(bare)?'「'+bare[0]+'」'+bare.slice(1).replace(/^區/,''):quoteAreas(bare);counts.set(k,(counts.get(k)??0)+1);}
 return [...counts].sort((a,b)=>b[1]-a[1]).slice(0,limit).map(([p])=>p);
}

// 已寫到哪些要素（給測試與統計用）。
export const factsIn=content=>FACTS.filter(f=>f.has.test(content)).map(f=>f.key);

// 這一條還缺、而且該補的要素建議。正在打字（片段還沒成為完整片語）時不出現，以免干擾補完。
export function factHints({text='',caret=null,records=[],areas=[],perFact=2,limit=5}={}){
 const s=String(text??''),item=itemAt(s,caret);
 if(item.pos<item.end&&s.slice(item.pos,item.end).trim())return [];
 // 主項目（承包商那行）不出五要素。
 if(lineKind(s,item.pos)==='main')return [];
 if(item.content.length<4||isContractor(item.content.replace(/[：:。]$/,''))||item.content.includes(SLOT))return [];
 // 剛開始打新的一句（片段不到 4 字）：先讓補完出現。
 const frag=workFragment(s,caret);
 if(frag.text&&frag.text.length<4)return [];
 const have=new Set(factsIn(item.content)),out=[];
 // 主管最在意的先：位置 → 多大多深 → 土方去哪 → 機具 → 方向。最多 limit 個，避免一長串。
 const c=item.content,w=work(c),earth=EARTHWORK.test(w);
 const wanted=['位置',...(earth?['範圍深度','土方去向']:[]),...(MACHINE_WORK.test(w)?['機具']:[]),...(ADVANCING.test(w)?['方向']:[])];
 // 整地類（沒有挖）先建議「表土推平未下挖」；開挖類先建議下挖深度。
 // 位置：照片所在區域優先（依權重），再補本案最常寫的位置。
 const places=()=>[...new Set([...(areas??[]).filter(a=>a?.name&&a.weight>0).sort((a,b)=>b.weight-a.weight).map(a=>a.name.length===1?'「'+a.name+'」':quoteAreas(a.name)),...topPlaces(records)])].slice(0,3);
 const options=key=>key==='位置'?places():key==='範圍深度'&&!/挖|溝|鑽孔/.test(work(c))?['表土推平未下挖','範圍東西向約__公尺、南北向約__公尺']:OPTIONS[key];
 // 先輪一遍各要素的第一個選項，再輪第二個：五個按鈕盡量涵蓋不同要素。
 const missing=wanted.filter(k=>!have.has(k));
 for(let i=0;i<perFact;i++)for(const key of missing){const t=options(key)[i];if(t)out.push({text:t,label:'補'+key+'：'+t,fact:key});}
 return out.slice(0,limit);
}

// 常駐清單（老闆 12-04「加常駐清單」）：游標所在這一條，該交代的要素逐項打勾或打叉，已寫到的要素就算不在清單也列出 ✓。
// 回傳 null＝不顯示（空行、主項目／承包商那行）。options：點 ✗ 時這個要素可選的寫法（全部，不限 2 個）。
// 第 6 項「座標」（老闆 12-04）：作業項目幾乎每條最後都附照片座標「（23.47,120.30）」。
const HAS_COORD=/[（(][^（()）]*?[0-9]{2}\.[0-9]{3,}[^（()）]*?[0-9]{3}\.[0-9]{2,}[^（()）]*?[）)]|座標/;
// 把座標「（緯度,經度）」接在游標這條最後（句尾「。」移到最後）。
export function insertCoordinates(text,caret,coords){
 const s=String(text??''),item=itemAt(s,caret),line=s.slice(item.contentStart,item.end).replace(/\s+$/,''),period=/[。.]$/.test(line);
 const core=period?line.slice(0,-1):line,added=`（${coords}）`+(period?'。':'');
 const next=s.slice(0,item.contentStart)+core+added+s.slice(item.end);
 return {text:next,caret:item.contentStart+core.length+added.length};
}
export function factChecklist({text='',caret=null,records=[],areas=[],coordinates=false}={}){
 const s=String(text??''),item=itemAt(s,caret);
 if(lineKind(s,item.pos)==='main')return null;
 const c=item.content;
 if(c.replace(/[。，,]/g,'').length<2||isContractor(c.replace(/[：:。]$/,'')))return null;
 const have=new Set(factsIn(c)),w=work(c),earth=EARTHWORK.test(w);
 const wanted=['位置',...(earth?['範圍深度','土方去向']:[]),...(MACHINE_WORK.test(w)?['機具']:[]),...(ADVANCING.test(w)?['方向']:[])];
 const keys=FACTS.map(f=>f.key).filter(k=>wanted.includes(k)||have.has(k));
 const order=['位置','範圍深度','土方去向','機具','方向'];
 const places=()=>[...new Set([...(areas??[]).filter(a=>a?.name&&a.weight>0).sort((a,b)=>b.weight-a.weight).map(a=>a.name.length===1?'「'+a.name+'」':quoteAreas(a.name)),...topPlaces(records,5)])].slice(0,5);
 const options=key=>(key==='位置'?places():key==='範圍深度'&&!/挖|溝|鑽孔/.test(work(c))?['表土推平未下挖','範圍東西向約__公尺、南北向約__公尺']:OPTIONS[key]).map(t=>({text:t,label:t,fact:key}));
 const items=order.filter(k=>keys.includes(k)).map(key=>({key,have:have.has(key)}));
 if(coordinates)items.push({key:'座標',have:HAS_COORD.test(c)});
 return {items,options};
}

// 補上一個要素：位置放在這條開頭；其餘接在這條最後（句尾「。」移到最後）。select = 第一個空格。
export function acceptHint(text,caret,hint){
 const s=String(text??''),item=itemAt(s,caret);
 if(hint.fact==='位置'){
  const at=item.contentStart,next=s.slice(0,at)+hint.text+s.slice(at);
  return {text:next,select:null,caret:item.end+hint.text.length};
 }
 const line=s.slice(item.contentStart,item.end),body=line.replace(/\s+$/,''),period=/[。.]$/.test(body);
 const core=period?body.slice(0,-1):body,joiner=/[，,；;：:]$/.test(core)||!core?'':'，';
 const added=joiner+hint.text+(period?'。':''),at=item.contentStart+core.length+joiner.length;
 const next=s.slice(0,item.contentStart)+core+added+s.slice(item.end);
 const slot=firstSlot(hint.text);
 return {text:next,select:slot?[at+slot[0],at+slot[1]]:null,caret:at+hint.text.length};
}
