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
 {key:'鬆緊',facets:['鬆緊黏性'],has:/鬆|緊|實|硬|軟|黏|密度|結持|崩|可塑|成形|搓|壓實|壓密|阻力|結合力|成團/,
  seeds:fan(['質地緊密','土質疏鬆','土質鬆軟','質地鬆散易崩','堅硬難以鑽進','黏性強','可塑性高',
   '質地{極為/稍}緊密','質地緊實','土質硬實','質地極為硬實','土壤壓實難以下鑽','整體較爲鬆散','質地{稍/略為}鬆散','質地鬆散易碎',
   '輕捏即崩散','取出後易崩散','土質較軟','較上層{緊實/鬆散/硬實/鬆軟}','越往下越{緊實/鬆軟}',
   '{略帶/具}黏性','黏性{高/中等/低}','無黏性','黏性較上層{高/低}','越往下黏性越高',
   '可塑性{中等/低}','可塑性較上層高','越深可塑性越高','手捏可搓成細條','手捏可成形','手捏不易成形','結持度{高/低}','密度不高'])},
 {key:'含水',facets:['含水'],has:/水(?!平)|濕|潮|乾燥|乾硬|稍乾|偏乾|微潤|軟泥/,
  seeds:fan(['乾燥','微濕','潮濕','含水量高','飽水',
   '稍乾','乾硬','含水量{低/稍高/偏高}','帶些微水氣','略為潮濕','濕潤','濕黏','濕軟','水分多土質濕黏',
   '含水量明顯較上層高','含水量較上層低','越往下含水量越高','表層較乾、下部轉濕','__公分以下明顯轉濕',
   '__至__公分呈軟泥狀','手捏可擠出水分','疑因前日降雨略為潮濕','__公分以下見地下水滲出','孔壁有滲水'])},
 // 淘選、紋理、團塊：分辨水流自然沉積（淘選好、有紋層）和回填、擾亂（混雜、團塊）。
 {key:'結構',facets:['質地'],has:/淘選|均勻|均一|均質|混雜|細緻|紋理|紋層|層理|薄層|互層|團塊|團粒|塊狀|稜塊|片狀|柱狀|結構|孔隙|裂隙|根孔|土塊|粒徑大小相近/,
  seeds:fan(['顆粒均勻','淘選良好','大小混雜、淘選不佳','可見水平紋理','團塊狀混雜','無明顯結構',
   '團粒結構明顯','具團粒結構','團粒細小','團塊顆粒較大','於採土器取下後呈塊狀','呈塊狀結構','呈稜塊狀結構','呈片狀結構','呈塊狀崩落',
   '顆粒細緻','粒徑細緻均一','質地均質','顆粒粗細混雜','淘選不佳','可見細薄紋層','夾粉砂薄層','砂、黏土互層',
   '土塊混雜不均','孔隙{多/少}','具細小裂隙','根孔明顯'])},
 // 自然包含物：礫石（常是終孔原因、古河道）、貝殼（可能是貝塚）、根系。
 {key:'包含物',facets:['根系'],has:/夾|摻|混有|混雜灰|含植物|礫|碎石|石英|砂岩|貝|根|生痕|生物|孔洞|木屑|砂粒|粗砂|雲母|含[些少].{0,4}[砂黏]|略含|細砂顆粒|灰色黏土.{0,6}(混入|散布)/,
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
 {key:'遺物',facets:['遺物'],has:/陶|瓷|遺物|石器|獸骨|貝類|標本|炭|碳|燒土|磚|瓦|文化遺留|人工遺留|文化現象/,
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
// 專業片語庫（老闆 12-22：快捷土層要更多元、更專業，不只自己寫過的話）。
// 每個「特性」有偵測用詞和一組同義的專業寫法；一類土層的句子裡出現哪些特性，才會用那些特性的寫法，
// 不會憑空加上沒觀察到的東西。同一組互斥的特性（緊實／鬆散、濕／微濕／乾）只取這類土層裡出現最多次的那個。
// 用詞依 USDA 野外土壤描述（結持性、構造、氧化還原斑紋）與台灣考古鑽探紀錄的慣用說法整理。
export const PRESET_TRAITS=Object.freeze([
 {facet:'鬆緊',key:'緊實',group:'緊鬆',test:/緊密|緊實|硬實|壓實|堅硬|難以下鑽|密實/,pro:['質地緊密','土體緊實','結持性強，土體緊密','壓實程度高，鑽進阻力較大','質地硬實，不易以手剝開','土體密實，手壓不易變形','土體緊密堅實','結持緊實','土體壓密，孔隙少','質地密實，指壓不易下陷','土質緊實，需施力方能剝開','鑽進時阻力明顯']},
 {facet:'鬆緊',key:'鬆散',group:'緊鬆',test:/鬆散|鬆軟|易崩|易碎|崩散|崩解|疏鬆|密度不高|較軟/,pro:['土質疏鬆','土體鬆散','結持性弱，輕壓即碎散','質地疏鬆，易崩解','土體疏鬆，取出後易散落','質地鬆軟，手捏即碎','結構鬆散，不易成塊','土體鬆軟，指壓即下陷','顆粒間結合力弱，易散開','結持性低，取出後易崩落','土質疏鬆，鑽進容易']},
 {facet:'鬆緊',key:'黏性',test:/黏/,pro:['具黏性','黏著性明顯','濕時具黏著感','黏性中等至強','手捏時黏手感明顯','土質帶黏性','具明顯黏著性','濕潤時易黏附於手指','略帶黏性','黏性中等','黏性強，鑽具上附著明顯']},
 {facet:'鬆緊',key:'可塑',test:/可塑|成形|搓/,pro:['可塑性高','濕時可塑性佳','可搓成細長土條而不斷裂','手捏可塑形，不易斷裂','具可塑性','可塑性中等','手捏可成形','可揉成團而不散','濕潤時可搓成土條']},
 {facet:'含水',key:'濕',group:'乾濕',test:/含水量高|含水量偏高|濕黏|濕軟|水分多|飽水|很濕/,pro:['含水量高','土體濕潤','呈潮濕狀態','含水量偏高，觸感濕黏','手捏可感明顯水分','土體潮濕','水分含量偏高','觸感濕潤','土質濕潤，手捏留有水痕','呈濕軟狀態']},
 {facet:'含水',key:'微濕',group:'乾濕',test:/些微水氣|微濕|略為潮濕|稍高|略高|微潮|潮濕/,pro:['略具濕度','呈微濕狀態','帶有些許水分','觸感微潮','含水量中等，略帶濕潤','土體微潤','略帶水氣','稍具濕潤感','含水量中等','呈微潤狀態','觸感略濕']},
 {facet:'含水',key:'乾',group:'乾濕',test:/乾燥|含水量低|較低|偏乾|稍乾|乾硬/,pro:['含水量低','土體偏乾','呈乾燥至微潤狀態','觸感乾爽，含水量少','土體乾燥','含水量偏低','水分少，質地偏乾','觸感乾燥','呈乾燥狀態']},
 {facet:'結構',key:'團粒',test:/團粒/,pro:['團粒結構發育明顯','具團粒狀構造','可見細小團粒','團粒結構清晰','土壤呈團粒狀，粒間孔隙明顯','團粒構造發達','呈細團粒狀構造','土粒聚結成團粒','具細小團粒構造','團粒大小不一']},
 {facet:'結構',key:'塊狀',test:/塊狀|團塊/,pro:['呈塊狀構造','具次角塊狀構造','土塊呈塊狀剝離','取出時呈塊狀','團塊構造明顯','具塊狀構造','土體呈團塊狀','剝開時呈不規則塊狀','土塊稜角不明顯','可見大小不一之土塊']},
 {facet:'結構',key:'均勻',test:/均勻|均一|細緻|均質/,pro:['顆粒均勻細緻','粒徑均一','質地均質','粒徑一致，淘選良好','組成均勻，未見明顯分選','粒徑大小相近','土質均勻','顆粒細緻，分布均勻','質地均勻一致','組成單純，質地均一']},
 {facet:'包含物',key:'根系',test:/根/,pro:['可見零星植物細根','含少量植物根系','偶見植物根痕','零星分布細小根系','夾有植物細根','可見現生植物根系','局部見細根穿入','含零星草根','植物根系少量分布']},
 {facet:'包含物',key:'碎石',test:/碎石|礫|小石/,pro:['偶夾細小碎石','夾少量細礫','零星分布細小礫石','夾雜粒徑細小之碎石','含少量小碎石','零星可見碎石','偶見小礫石','局部夾雜碎石','碎石少量散布其中']},
 {facet:'包含物',key:'砂',test:/砂粒|粉砂|粗砂|細砂/,pro:['夾少量細砂粒','含些許細砂','夾雜乾燥粉砂團塊','局部可見細砂顆粒','含少量砂粒','局部夾細砂','可見零星砂粒','砂粒少量混雜其中','略含細砂']},
 {facet:'包含物',key:'灰黏土',test:/灰色黏土|灰土|灰色/,pro:['零星夾雜灰色黏土塊','偶見灰色黏土團塊混入','局部混雜灰色黏土斑塊','夾有少量灰色黏土','可見灰色黏土塊夾雜其中','局部夾灰色黏土團塊','灰色黏土呈小塊狀混入','含少許灰色黏土塊','灰色黏土零星散布']},
 {facet:'斑紋',key:'鐵錳',test:/膠結|鐵錳|斑/,pro:['可見鐵錳氧化斑紋','散布紅褐、黑褐色鐵錳斑點','具紅褐色氧化鐵斑與黑褐色錳斑','鐵錳斑點零星分布，土色略顯斑駁','氧化還原斑紋明顯','可見鐵錳膠結物，使土色斑駁','見鐵錳斑點','局部可見紅褐色鐵質斑紋','偶見黑褐色錳質斑點','鐵錳斑紋散布其間','可見鐵錳結核與斑紋','土色因鐵錳斑紋而不均']},
 {facet:'遺物',key:'未見',test:/未見/,pro:['未見史前遺物','未見文化遺留','未發現人工遺物','未見陶片、炭屑等文化遺留','未見遺物','無文化遺物出土','未見人工遺留','未發現史前文化遺物','未見明顯文化現象']}
].map(Object.freeze));
// 「未見砂粒…」「無根系」是說沒有，不能當成有這個特性（遺物的「未見」例外，那本身就是特性）。
const NEGATED=/未見|未發現|無明顯|沒有|不含|^無/;
const traitOf=(facet,clause)=>facet!=='遺物'&&NEGATED.test(clause)?null:PRESET_TRAITS.find(t=>t.facet===facet&&t.test.test(clause.replace(MUNSELL_IN_TEXT,'')));
// 現場這一層可能和以前記的不同（老闆 12-22：5Y 4/2 沒有疏鬆、乾燥可選）：互斥組可以直接指定，指定的一定寫進描述。
export const PRESET_WANTS=Object.freeze([
 {group:'緊鬆',options:[['緊實','緊實'],['鬆散','疏鬆']]},
 {group:'乾濕',options:[['乾','乾燥'],['微濕','微濕'],['濕','潮濕']]}
]);
// 一類土層某要素可用的「特性」：自己寫過的句子歸到特性下，再補上專業寫法；互斥組只留最常見的。
export function presetTraits(preset,facet){
 const counts=new Map(),own=new Map(),loose=[];
 for(const c of preset?.clauses?.[facet]??[]){
  const t=traitOf(facet,c);
  if(!t){loose.push(c);continue;}
  counts.set(t,(counts.get(t)??0)+1);own.set(t,[...(own.get(t)??[]),c]);
 }
 const best=new Map();
 for(const [t,n] of counts)if(t.group&&(!best.has(t.group)||n>counts.get(best.get(t.group))))best.set(t.group,t);
 const want=preset?.want??{},asked=PRESET_TRAITS.filter(t=>t.facet===facet&&t.group&&want[t.group]===t.key);
 for(const t of asked)best.set(t.group,t);
 // 自己寫過的句子若講到相反的情形（指定疏鬆，句子卻寫硬實），這次不用。
 const against=PRESET_TRAITS.filter(t=>t.group&&want[t.group]&&want[t.group]!==t.key),fits=c=>!against.some(t=>t.test.test(c));
 const traits=[...asked,...[...counts.keys()].filter(t=>!asked.includes(t)&&(!t.group||best.get(t.group)===t))].map(t=>({key:t.key,test:t.test,asked:asked.includes(t),phrases:[...new Set([...(own.get(t)??[]).filter(fits),...t.pro])]}));
 for(const c of loose.filter(fits))traits.push({key:c,test:null,phrases:[c]});
 return traits;
}
// 每個要素取幾個特性：鬆緊、包含物可寫兩件事，其他一件。
const PRESET_PER_FACET={鬆緊:2,含水:1,結構:1,包含物:2,斑紋:1,遺物:1};
// 組描述：每個要素挑特性、每個特性抽一種說法（自己的或專業的），依序接起來；avoid＝上一次組出的句子。
export function composeLayerNote(preset,{random=Math.random,avoid=''}={}){
 const pick=list=>list[Math.floor(random()*list.length)];
 const shuffle=list=>{const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
 let note='';
 for(let tries=0;tries<6;tries++){
  const parts=[];
  for(const facet of PRESET_ORDER){
   const traits=presetTraits(preset,facet);if(!traits.length)continue;
   // 去重只在同一要素內：「灰色黏土」是包含物，不能因為前面講過黏性就被擋掉。
   const mine=[],covered=[];let taken=0;
   for(const t of shuffle(traits).sort((a,b)=>Number(b.asked??false)-Number(a.asked??false))){
    if(taken>=PRESET_PER_FACET[facet])break;
    // 前面抽到的句子已經講到這個特性（例如「硬實具黏性」已含黏性），就不再重複。
    if(t.test&&mine.some(p=>t.test.test(p)))continue;
    // 反過來也一樣：這句不能又帶到前面已講過的特性（「黏著性明顯」之後不要再抽「硬實具黏性」）。
    const fresh=t.phrases.filter(ph=>!covered.some(re=>re.test(ph)));if(!fresh.length)continue;
    const phrase=pick(fresh);mine.push(phrase);parts.push(phrase);if(t.test)covered.push(t.test);taken++;
   }
  }
  note=parts.length?parts.join('，')+'。':'';
  if(note!==avoid)break;
 }
 return note;
}
// 一次列出幾種不同的描述讓人挑（老闆 12-22：想要更多選擇，由人審核）。組不出更多不同的說法就少列。
export function layerNoteOptions(preset,{count=12,random=Math.random,exclude=[]}={}){
 const notes=new Set(),old=new Set(exclude);
 for(let tries=0;tries<count*20&&notes.size<count;tries++){const note=composeLayerNote(preset,{random});if(note&&!old.has(note))notes.add(note);}
 return [...notes];
}
