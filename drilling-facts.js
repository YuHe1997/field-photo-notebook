// 鑽探每層備註的「要素」常駐清單（老闆 12-07：讓鑽探描述更詳細，像監看的五要素一樣逐項 ✓／✗）。
// Pure: no DOM, no storage. 土色、土質已有自己的欄位，這裡只管備註該交代的事。
// 要素依專業鑽探紀錄整理：荷蘭 KNA 考古標準鑽孔描述法（ASB，以 NEN 5104 為本）、USDA 土壤野外描述手冊、
// 花蓮七腳川遺址鑽探紀錄（台灣實例）。整理稿見 .yuhe/drill-facts-research.md。
// 判斷「已寫到」：備註裡的句子在五案資料庫屬於 facets 的分類，或命中 has 的用詞。
// 點要素出現的寫法：先列本案自己寫過的同類句子，再列標準寫法（seeds），最後五案資料庫（pool 用詞再篩一次）。
import {noteFacets,facetPhrases} from './drilling-suggest.js';
import {expandPhrase} from './drilling-phrases.js';
import {choices} from './drilling-form.js';

// seeds 可用 {a/b/c} 展開成多句（同 drilling-phrases.js 的 expandPhrase）。12-21 老闆：常用的鬆緊、含水、結構、包含物、斑紋詞太少，
// 點開要能一直滑著選，所以這幾項各擴到三、四十句；用詞取自老闆 12-21 南科嘉義二期的實寫，加上 USDA 野外描述的分級（乾／潮／濕、鬆／緊、黏性、可塑性）。
const fan=list=>Object.freeze(list.flatMap(expandPhrase));
export const DRILL_FACTS=Object.freeze([
 {key:'鬆緊',facets:['鬆緊黏性'],has:/鬆|緊|實|硬|軟|黏|密度|結持|崩|可塑|成形|搓|壓實/,
  seeds:fan(['質地緊密','土質鬆軟','質地鬆散易崩','堅硬難以鑽進','黏性強','可塑性高',
   '質地{極為/稍}緊密','質地緊實','土質硬實','質地極為硬實','土壤壓實難以下鑽','整體較爲鬆散','質地{稍/略為}鬆散','質地鬆散易碎',
   '輕捏即崩散','取出後易崩散','土質較軟','較上層{緊實/鬆散/硬實/鬆軟}','越往下越{緊實/鬆軟}',
   '{略帶/具}黏性','黏性{高/中等/低}','無黏性','黏性較上層{高/低}','越往下黏性越高',
   '可塑性{中等/低}','可塑性較上層高','越深可塑性越高','手捏可搓成細條','手捏可成形','手捏不易成形','結持度{高/低}','密度不高'])},
 {key:'含水',facets:['含水'],has:/水(?!平)|濕|潮|乾燥|乾硬|稍乾|軟泥/,
  seeds:fan(['乾燥','微濕','潮濕','含水量高','飽水',
   '稍乾','乾硬','含水量{低/稍高/偏高}','帶些微水氣','略為潮濕','濕潤','濕黏','濕軟','水分多土質濕黏',
   '含水量明顯較上層高','含水量較上層低','越往下含水量越高','表層較乾、下部轉濕','__公分以下明顯轉濕',
   '__至__公分呈軟泥狀','手捏可擠出水分','疑因前日降雨略為潮濕','__公分以下見地下水滲出','孔壁有滲水'])},
 // 淘選、紋理、團塊：分辨水流自然沉積（淘選好、有紋層）和回填、擾亂（混雜、團塊）。
 {key:'結構',facets:['質地'],has:/淘選|均勻|均一|均質|混雜|細緻|紋理|紋層|層理|薄層|互層|團塊|團粒|塊狀|稜塊|片狀|柱狀|結構|孔隙|裂隙|根孔/,
  seeds:fan(['顆粒均勻','淘選良好','大小混雜、淘選不佳','可見水平紋理','團塊狀混雜','無明顯結構',
   '團粒結構明顯','具團粒結構','團粒細小','團塊顆粒較大','於採土器取下後呈塊狀','呈塊狀結構','呈稜塊狀結構','呈片狀結構','呈塊狀崩落',
   '顆粒細緻','粒徑細緻均一','質地均質','顆粒粗細混雜','淘選不佳','可見細薄紋層','夾粉砂薄層','砂、黏土互層',
   '土塊混雜不均','孔隙{多/少}','具細小裂隙','根孔明顯'])},
 // 自然包含物：礫石（常是終孔原因、古河道）、貝殼（可能是貝塚）、根系。
 {key:'包含物',facets:['根系'],has:/夾|摻|混有|混雜灰|含植物|礫|碎石|石英|砂岩|貝|根|生痕|生物|孔洞|木屑|砂粒|粗砂|雲母/,
  seeds:fan(['夾少量__公分碎石','礫石漸增','含植物根系','見貝殼碎片',
   '夾{零星/少量/多量}碎石','__公分處夾粒徑約__公分碎石','夾{零星/少量}粗砂','夾細小砂粒','夾石英砂','夾風化砂岩碎屑',
   '零星混雜灰色黏土','夾灰色黏土團塊','夾乾粉砂土團','夾少量雲母片','__公分處有腐爛木屑',
   '{零星/少量/多量}植物細根','多植物根系分布','根系往下漸少','見生物孔洞','見螺貝殼碎片'])},
 // 氧化還原斑紋：推估地下水位變動，也和燒土區分。
 {key:'斑紋',facets:[],has:/鐵錳|斑|結核|還原|氧化|膠結|鐵鏽/,
  seeds:fan(['見紅褐色鐵斑','灰綠色還原斑','有鐵錳結核',
   '有駁雜微量膠結物','{零星/少量/多量}鐵錳膠結物','鐵錳膠結物使土色斑駁','膠結物使土色略為偏紅',
   '見紅褐、黑褐色斑點','見黃褐色鐵斑','見黑色鐵錳斑點','鐵錳結核粒徑約__公分','見灰色還原斑塊',
   '根孔周圍有鐵鏽色斑','斑紋越往下越{多/明顯}','斑紋較上層{多/少}'])},
 // 文化遺留：寫種類和密度（零星／少量／多量）；沒有也要寫「未見」。炭屑、燒土也算考古指標物。
 {key:'遺物',facets:['遺物'],has:/陶|瓷|遺物|石器|獸骨|貝類|標本|炭|碳|燒土|磚|瓦/,
  seeds:fan(['未見文化遺物','夾零星炭屑','夾少量炭屑','見燒土塊','出土陶片__片',
   '未見史前遺物','__公分處出土史前陶片__片','陶片外表紅褐色、斷面呈黑色','陶片表面疑似有繩紋','陶片過於細碎',
   '夾零星燒土粒','見獸骨碎片','__公分處有碎紅磚','見現代磚瓦碎片'])},
 // 與下層界線：清楚、平整多為自然沉積面或人為切面；漸變多為土壤化或混合。
 {key:'層界',facets:['層界'],has:/界線|交界|界面|漸變|厚度|厚約|轉為|轉變|過渡/,
  seeds:fan(['與下層界線清楚','與下層漸變','與下層界線模糊','界面呈波狀','層厚約__公分',
   '界面平整','界面不規則','土色漸轉為__','__公分處土色明顯轉變','__至__公分為過渡帶'])},
 {key:'判讀',facets:['判讀'],has:/沖積|沉積|回填|擾動|擾亂|文化層|生土|堆積|耕土|耕作|腐植層|鬆土|原生|干擾|整地|表土/,
  seeds:fan(['耕土層','原堆積層','文化層','近代擾亂層','回填土','自然沖積層','表土層','整地填土','疑似文化層','生土層'])},
 // 採樣：後續碳十四、浮選、孢粉要能追到樣本。
 {key:'採樣',facets:[],has:/採樣|採土樣|採炭樣|取樣|樣本|收入標本|未採/,
  seeds:['採土樣','採炭樣','收入標本','未採樣']}
].map(Object.freeze));

// 這段備註的要素清單：items＝每個要素 ✓／✗；options(key)＝點 ✗ 時可選的寫法。
export function drillFactChecklist({note='',holes=[],limit=8}={}){
 const s=String(note??''),facets=noteFacets(s);
 const items=DRILL_FACTS.map(f=>({key:f.key,have:f.facets.some(x=>facets.has(x))||f.has.test(s)}));
 const options=key=>{
  const f=DRILL_FACTS.find(x=>x.key===key);if(!f)return [];
  const facets=[...f.facets,...(f.from?[f.from]:[])],fit=t=>!f.pool||f.pool.test(t);
  const pool=facets.flatMap(x=>facetPhrases(x,{note:s,holes})).filter(fit),written=new Set(Array.isArray(holes)?choices(holes,'note'):[]);
  // 本案自己寫過的排最前（老闆自己的用詞），再來標準寫法，最後五案資料庫。
  const own=pool.filter(t=>written.has(t));
  const seen=new Set(),out=[];
  for(const t of [...own,...f.seeds,...pool]){
   if(seen.has(t)||s.includes(t))continue;
   seen.add(t);out.push(t);
   if(out.length>=limit)break;
  }
  return out;
 };
 return {items,options};
}

// 本案常見土層（老闆 12-22：把這次工作具代表性的土層歸納出來，點一下帶入，每次描述略有不同）。
// 從本機這個專案已記的層歸納，不寫死任何案子的資料（repo 是公開的）：同土色＋土質的層算一類，
// 收集各孔備註裡能通用的短句，依要素分好；組描述時每個要素抽一句，所以每次說法不同但都是自己寫過的話。
const PRESET_ORDER=['鬆緊','含水','結構','包含物','斑紋','遺物'];
// 跟深度、上下層、當天天氣綁在一起的句子搬到別孔會失真，不收。
const PRESET_CONTEXT=/上層|下層|上方|下方|同上|同樣|提高|增加|降低|轉為|轉變|轉黃|轉深|此孔|本孔|該孔|車道|前日|降雨|以下|以上|處有|處發現|公分|cm|整體/;
const MUNSELL_IN_TEXT=/\d+(?:\.\d+)?(?:R|YR|Y|GY|G|BG|B|PB|P|RP|N)\s?\d+(?:\.\d+)?\/\d+/gi;
export function presetClauses(note){
 return String(note??'').split(/[，,。；;！!？?\n]+/).map(s=>s.trim().replace(/^(同時|此外|另有|另|也|並|且|而)/,'')).filter(s=>{
  if(/^除了/.test(s)||s.length<3||s.length>30||PRESET_CONTEXT.test(s))return false;
  return !/[0-9０-９]/.test(s.replace(MUNSELL_IN_TEXT,''));
 });
}
// 判斷先後：斑紋（膠結、鐵錳）和夾雜物先認，否則「夾雜灰色黏土」會因「黏」被當成鬆緊。
const PRESET_DETECT=['遺物','斑紋','包含物','含水','鬆緊','結構'];
const MIXED_IN=/(夾雜|混雜|摻雜|夾有|混有).*(灰|砂|石|根|礫)/;
const presetFacet=clause=>{
 const bare=clause.replace(MUNSELL_IN_TEXT,'');
 const key=!/膠結|鐵錳|斑/.test(bare)&&MIXED_IN.test(bare)?'包含物':PRESET_DETECT.find(k=>DRILL_FACTS.find(f=>f.key===k).has.test(bare));
 // 遺物只收「未見…」這種通用說法；見到陶片要現場寫清楚。
 return key==='遺物'&&!/未見/.test(clause)?null:key??null;
};
export function layerPresets(holes,{min=2}={}){
 const groups=new Map();
 for(const h of Array.isArray(holes)?holes:[])for(const l of h?.layers??[]){
  const notation=l?.color?.notation,soil=String(l?.soil??'').trim();if(!notation||!soil)continue;
  const key=notation+'|'+soil;let g=groups.get(key);
  if(!g){g={key,color:l.color,soil,holes:new Set(),clauses:Object.fromEntries(PRESET_ORDER.map(k=>[k,[]]))};groups.set(key,g);}
  g.holes.add(h.id);
  for(const c of presetClauses(l.note)){const k=presetFacet(c);if(k&&!g.clauses[k].includes(c))g.clauses[k].push(c);}
 }
 return [...groups.values()].map(g=>({...g,count:g.holes.size,holes:undefined})).filter(g=>g.count>=min)
  .sort((a,b)=>b.count-a.count||a.key.localeCompare(b.key));
}
// 每個要素抽一句接起來；avoid＝上一次組出的句子，盡量不要一模一樣。
export function composeLayerNote(preset,{random=Math.random,avoid=''}={}){
 const pick=list=>list[Math.floor(random()*list.length)];
 let note='';
 for(let tries=0;tries<6;tries++){
  const parts=PRESET_ORDER.map(k=>preset?.clauses?.[k]??[]).filter(l=>l.length).map(pick);
  note=parts.length?parts.join('，')+'。':'';
  if(note!==avoid)break;
 }
 return note;
}
