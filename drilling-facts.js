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
 {key:'鬆緊',facets:['鬆緊黏性'],has:/鬆|緊|實|硬|軟|黏|密度|結持|崩|可塑|成形|搓|壓實|壓密|阻力|結合|成團|費力|堅|扎實|捏碎|扳折|施壓|推進|散落|散開|分散|碎散|散土|離散|土芯不易|附著|沾|塑|揉捏|捏壓|變形|揉成|壓成|壓入|彎折/,
  seeds:fan(['質地緊密','土質疏鬆','土質鬆軟','質地鬆散易崩','堅硬難以鑽進','黏性強','可塑性高',
   '質地{極為/稍}緊密','質地緊實','土質硬實','質地極為硬實','土壤壓實難以下鑽','整體較爲鬆散','質地{稍/略為}鬆散','質地鬆散易碎',
   '輕捏即崩散','取出後易崩散','土質較軟','較上層{緊實/鬆散/硬實/鬆軟}','越往下越{緊實/鬆軟}',
   '{略帶/具}黏性','黏性{高/中等/低}','無黏性','黏性較上層{高/低}','越往下黏性越高',
   '可塑性{中等/低}','可塑性較上層高','越深可塑性越高','手捏可搓成細條','手捏可成形','手捏不易成形','結持度{高/低}','密度不高'])},
 {key:'含水',facets:['含水'],has:/水(?!平)|濕|潮|乾燥|乾硬|稍乾|偏乾|乾爽|乾澀|乾白|潤|細粉|軟泥/,
  seeds:fan(['乾燥','微濕','潮濕','含水量高','飽水',
   '稍乾','乾硬','含水量{低/稍高/偏高}','帶些微水氣','略為潮濕','濕潤','濕黏','濕軟','水分多土質濕黏',
   '含水量明顯較上層高','含水量較上層低','越往下含水量越高','表層較乾、下部轉濕','__公分以下明顯轉濕',
   '__至__公分呈軟泥狀','手捏可擠出水分','疑因前日降雨略為潮濕','__公分以下見地下水滲出','孔壁有滲水'])},
 // 淘選、紋理、團塊：分辨水流自然沉積（淘選好、有紋層）和回填、擾亂（混雜、團塊）。
 {key:'結構',facets:['質地'],has:/淘選|均勻|均一|均質|混雜|細緻|紋理|紋層|層理|薄層|互層|團塊|團粒|塊狀|粒狀|團聚|小團粒|稜塊|片狀|柱狀|結構|孔隙|裂隙|根孔|土塊|質地前後|粗細|裂分為數塊|斷為數塊|成塊|斷面不平/,
  seeds:fan(['顆粒均勻','淘選良好','大小混雜、淘選不佳','可見水平紋理','團塊狀混雜','無明顯結構',
   '團粒結構明顯','具團粒結構','團粒細小','團塊顆粒較大','於採土器取下後呈塊狀','呈塊狀結構','呈稜塊狀結構','呈片狀結構','呈塊狀崩落',
   '顆粒細緻','粒徑細緻均一','質地均質','顆粒粗細混雜','淘選不佳','可見細薄紋層','夾粉砂薄層','砂、黏土互層','不同土色之土塊相互混雜','深淺土塊交錯分布，呈混雜狀','深色土塊與黃土混雜','兩種土色以團塊形式相混','不同土色之團塊相互混雜','深淺兩色土塊混雜分布','異色土團呈塊狀混雜','土色不均，呈團塊狀混雜',
   '土塊混雜不均','孔隙{多/少}','具細小裂隙','根孔明顯'])},
 // 自然包含物：礫石（常是終孔原因、古河道）、貝殼（可能是貝塚）、根系。
 {key:'包含物',facets:['根系'],has:/夾|摻|混有|混雜灰|含植物|礫|碎石|石英|砂岩|貝|根|生痕|生物|孔洞|木屑|砂粒|粗砂|雲母|砂感|砂質感|粉砂呈|粉砂團|粉砂小團|粉砂質|之粉砂|乾粉砂|石粒|石屑|灰色黏土(?!層)|草根|含[些少].{0,4}[砂黏]|略含|細砂顆粒|灰色黏土.{0,6}(混入|散布)/,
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
 {key:'遺物',facets:['遺物'],has:/陶|瓷|遺物|石器|獸骨|貝類|標本|炭|碳|燒土|磚|瓦|文化遺留|人工遺留|人工製品|文化現象/,
  seeds:fan(['未見文化遺物','夾零星炭屑','夾少量炭屑','見燒土塊','出土陶片__片',
   '未見史前遺物','__公分處出土史前陶片__片','陶片外表紅褐色、斷面呈黑色','陶片表面疑似有繩紋','陶片過於細碎',
   '夾零星燒土粒','見獸骨碎片','__公分處有碎紅磚','見現代磚瓦碎片'])},
 // 與下層界線：清楚、平整多為自然沉積面或人為切面；漸變多為土壤化或混合。
 {key:'層界',facets:['層界'],has:/界線|交界|界面|漸變|(?:向下|隨深度|愈向深處|漸).*黃|黃.*隨深度|厚度|厚約|轉為|轉變|過渡/,
  seeds:fan(['與下層界線清楚','與下層漸變','與下層界線模糊','界面呈波狀','層厚約__公分',
   '界面平整','界面不規則','土色漸轉為__','__公分處土色明顯轉變','__至__公分為過渡帶','土色向下漸偏黃','土色隨深度轉為黃褐','色調向下逐漸帶黃','黃褐色調隨深度增強','向下黃色調漸顯','隨深度增加黃色調漸顯','土色向下逐漸轉黃','愈向深處土色愈偏黃'])},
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
  for(const t of [...own,...f.seeds,...PRESET_TRAITS.filter(x=>x.facet===key).flatMap(x=>x.pro),...pool]){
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
// 12-23 下架的詞庫句子（鑽探土樣判斷不了，或用詞有誤）：已經存進備註的不動，但不再從備註學回來。
const RETIRED=new Set('粒徑一致，淘選良好|粒徑均一|粒徑大小相近|組成均勻，未見明顯分選|具次角塊狀構造|土塊稜角不明顯|團粒結構發育明顯|團粒構造發達|土壤呈團粒狀，粒間孔隙明顯|土體壓密，孔隙少|壓實程度高，鑽進阻力較大|可見現生植物根系|偶見植物根痕|無文化遺物出土|未見明顯文化現象|氧化還原斑紋明顯|具紅褐色氧化鐵斑與黑褐色錳斑|可見鐵錳氧化斑紋|可見鐵錳結核與斑紋|呈濕軟狀態|夾少量細礫'.split(/[|，]/));
export function presetClauses(note){
 return String(note??'').split(/[，,。；;！!？?\n]+/).map(s=>s.trim().replace(/^(同時|此外|另有|另|也|並|且|而)/,'')).filter(s=>{
  if(/^除了/.test(s)||s.length<3||s.length>30||PRESET_CONTEXT.test(s)||RETIRED.has(s))return false;
  return !/[0-9０-９]/.test(s.replace(MUNSELL_IN_TEXT,''));
 });
}
// 判斷先後：斑紋（膠結、鐵錳）和夾雜物先認，否則「夾雜灰色黏土」會因「黏」被當成鬆緊。
const PRESET_DETECT=['遺物','斑紋','包含物','含水','鬆緊','結構'];
const MIXED_IN=/(夾雜|混雜|摻雜|夾有|混有).*(灰|砂|石|根|礫)/;
// 帶逗號的詞庫句子存進備註後會被拆開，半句也要認得出來自哪個特性。
const fromLibrary=(t,clause)=>t.pro.some(p=>p===clause||p.split('，').includes(clause));
const presetFacet=clause=>{
 // 從這個詞庫填進去的句子，下次歸納時認回原來的要素。
 const known=PRESET_TRAITS.find(t=>fromLibrary(t,clause));if(known)return known.facet;
 const bare=clause.replace(MUNSELL_IN_TEXT,'');
 const key=!/膠結|鐵錳|斑/.test(bare)&&MIXED_IN.test(bare)?'包含物':PRESET_DETECT.find(k=>DRILL_FACTS.find(f=>f.key===k).has.test(bare));
 // 遺物只收「未見…」這種通用說法；見到陶片要現場寫清楚。
 return key==='遺物'&&!/未見/.test(clause)?null:key??null;
};
// distanceOf(孔)＝離正在記的這孔幾公尺（不知道就回 null）；有給就由近到遠排（老闆 12-24），沒有距離的排最後、照孔數。
export function layerPresets(holes,{min=2,distanceOf=()=>null}={}){
 const groups=new Map();
 for(const h of Array.isArray(holes)?holes:[]){const m=distanceOf(h);for(const l of h?.layers??[]){
  const notation=l?.color?.notation,soil=String(l?.soil??'').trim();if(!notation||!soil)continue;
  const key=notation+'|'+soil;let g=groups.get(key);
  if(!g){g={key,color:l.color,soil,holes:new Set(),clauses:Object.fromEntries(PRESET_ORDER.map(k=>[k,[]]))};groups.set(key,g);}
  g.holes.add(h.id);if(Number.isFinite(m)&&!(g.near?.m<=m))g.near={holeNo:h.holeNo,m};
  for(const c of presetClauses(l.note)){const k=presetFacet(c);if(k&&!g.clauses[k].includes(c))g.clauses[k].push(c);}
 }}
 const far=g=>g.near?Math.round(g.near.m):Infinity;
 return [...groups.values()].map(g=>({...g,count:g.holes.size,holes:undefined})).filter(g=>g.count>=min)
  .sort((a,b)=>(far(a)===far(b)?0:far(a)-far(b))||b.count-a.count||a.key.localeCompare(b.key));
}
// 專業片語庫（老闆 12-22：快捷土層要更多元、更專業，不只自己寫過的話）。
// 每個「特性」有偵測用詞和一組同義的專業寫法；一類土層的句子裡出現哪些特性，才會用那些特性的寫法，
// 不會憑空加上沒觀察到的東西。同一組互斥的特性（緊實／鬆散、濕／微濕／乾）只取這類土層裡出現最多次的那個。
// 用詞依 USDA 野外土壤描述（結持性、構造、氧化還原斑紋）與台灣考古鑽探紀錄的慣用說法整理。
export const PRESET_TRAITS=Object.freeze([
 {facet:'鬆緊',key:'緊實',group:'緊鬆',test:/緊密|緊實|硬實|壓實|堅硬|難以下鑽|密實/,pro:['質地緊密','土體緊實','結持性強，土體緊密','質地硬實，不易以手剝開','土體密實，手壓不易變形','土體緊密堅實','結持緊實','質地密實，指壓不易下陷','土質緊實，需施力方能剝開','鑽進時阻力明顯','土體堅實，鑽頭推進緩慢','手指難以壓入土體','需用力扳折方能破開','土體壓實，下鑽費力','鑽進時需反覆施壓','下鑽時須加力方能推進','轉動採土器時阻力偏大','土塊以手掰分頗為費力','土體結合緊密，難以搓散','土樣堅硬，難以徒手捏碎','以指捏壓仍能維持塊形','土體扎實，手感偏硬','土體緻密，徒手難以捏碎','土粒間結合牢固']},
 {facet:'鬆緊',key:'鬆散',group:'緊鬆',test:/鬆散|鬆軟|易崩|易碎|崩散|崩解|疏鬆|密度不高|較軟/,pro:['土質疏鬆','土體鬆散','結持性弱，輕壓即碎散','質地疏鬆，易崩解','土體疏鬆，取出後易散落','質地鬆軟，手捏即碎','結構鬆散，不易成塊','土體鬆軟，指壓即下陷','顆粒間結合力弱，易散開','結持性低，取出後易崩落','土質疏鬆，鑽進容易','稍加碰觸即散落','土芯不易保持完整','下鑽省力，幾無阻力','土體鬆脆','指間輕搓即成散土','卸取土樣時多自行散開','以指輕撥即可分散','土樣經輕微搓揉即散開','土塊稍受力即碎散','土樣鬆碎，難以整塊取下','採土器旋入輕鬆省力','土粒離散，不易聚合']},
 {facet:'鬆緊',key:'黏性',test:/黏|沾染/,pro:['具黏性','黏著性明顯','濕時具黏著感','黏性中等至強','手捏時黏手感明顯','土質帶黏性','具明顯黏著性','濕潤時易黏附於手指','略帶黏性','黏性中等','黏性中等，略沾指','搓揉後略黏附指面','指間按壓後有附著感','指腹捏合時略有沾黏感','手指分開時可感土粒牽黏','土樣易附著於指腹','搓揉後指面留有黏附土粒','按壓後易沾染指腹','捏取時稍有黏滯感']},
 {facet:'鬆緊',key:'可塑',test:/可塑|成形|搓/,pro:['可塑性高','濕時可塑性佳','可搓成細長土條而不斷裂','手捏可塑形，不易斷裂','具可塑性','可塑性中等','手捏可成形','可揉成團而不散','濕潤時可搓成土條','可搓成條狀並略為彎曲','揉捏後能維持形狀','可壓成薄片而不碎裂','受壓變形而不開裂','可揉成圓球，表面平滑','土樣受壓後能維持所塑形態','搓捻成條後仍能保持完整','揉塑後可保持一定形狀','可反覆揉捏改變形狀','搓成細條後彎折不易龜裂']},
 // 「黏性、含水量越往下越高」是趨勢，不是乾濕程度，所以排在前面先認；整層都乾時不用。
 {facet:'含水',key:'漸增',not:'乾',test:/(越|愈)(往下|深|至深)|隨深度|向下|往下|遞增|漸增|由上而下/,pro:['黏性與含水量隨深度漸增','向下漸趨濕黏','濕度與黏性均向下遞增','愈往深處愈顯濕黏','由上而下漸轉濕黏','深處較濕且黏性較強','黏性與含水量向下逐漸增加','隨深度增加而漸趨濕黏','向下水分漸多且黏性漸強','向下濕感及黏手程度逐漸增強','隨深度增加，水分與黏性均有提高','愈向深處愈濕潤黏手','含水與黏著程度均向下遞增','愈往深處水分與黏性愈高']},
 {facet:'含水',key:'濕',group:'乾濕',test:/含水量高|含水量偏高|濕黏|濕軟|水分多|飽水|很濕/,pro:['含水量高','土體濕潤','呈潮濕狀態','含水量偏高，觸感濕黏','手捏可感明顯水分','土體潮濕','水分含量偏高','觸感濕潤','土質濕潤，手捏留有水痕','手握後掌面留有濕痕','土面可見濕潤光澤','輕壓即感水分滲出','濕度明顯偏高','觸感濕涼','手握可覺水分甚多','以指觸試濕感明顯','各處均有明顯濕感','擠壓時土面隱現水膜','指間擠捏可感明顯水氣']},
 {facet:'含水',key:'微濕',group:'乾濕',test:/些微水氣|微濕|略為潮濕|稍高|略高|微潮|潮濕/,pro:['略具濕度','呈微濕狀態','帶有些許水分','觸感微潮','含水量中等，略帶濕潤','土體微潤','略帶水氣','稍具濕潤感','含水量中等','呈微潤狀態','觸感略濕','觸感微涼而不沾濕手掌','手握略感濕意，不留水痕','呈稍潤狀態','濕度介於乾與濕之間','土面微帶潮意','手觸僅感些微濕意','指腹可察覺輕微濕感','土樣稍顯潮潤','土塊觸之稍有潮意','保有少許潤氣','指間捏觸僅有微弱水氣','具輕微濕意，按壓不出水']},
 {facet:'含水',key:'乾',group:'乾濕',test:/乾燥|含水量低|較低|偏乾|稍乾|乾硬/,pro:['含水量低','土體偏乾','呈乾燥至微潤狀態','觸感乾爽，含水量少','土體乾燥','含水量偏低','水分少，質地偏乾','觸感乾燥','呈乾燥狀態','土面乾白','手搓揚起細粉','捏握全無濕意','乾燥，輕搓即成粉末','觸感乾澀','手捻幾無濕感','以指觸試未覺明顯濕意','手握不覺潮潤','土塊觸之頗為乾爽','搓捻時難以察覺水分','手感乾澀，未帶潮意']},
 {facet:'結構',key:'團粒',test:/團粒/,pro:['具團粒狀構造','可見細小團粒','團粒結構清晰','呈細團粒狀構造','土粒聚結成團粒','具細小團粒構造','團粒大小不一','土粒團聚成小圓粒','團粒輪廓清楚可辨','輕搓即分離為細小團粒','以細小團粒為主','團粒邊緣圓鈍','土樣多由細小團粒組成','團粒粗細略有差異','土粒多聚成細小團粒','取出後呈細碎粒狀團聚','手撥可見成群細小團粒','外觀呈屑粒狀團聚']},
 {facet:'結構',key:'塊狀',test:/塊狀|團塊/,pro:['呈塊狀構造','土塊呈塊狀剝離','取出時呈塊狀','團塊構造明顯','具塊狀構造','土體呈團塊狀','剝開時呈不規則塊狀','可見大小不一之土塊','土芯斷裂成大小不等的土塊','剝開後斷面不平整','取出後斷為數塊','以中小型土塊為主','卸取土樣時多成塊分離','取出土樣以土塊為主','各土塊外形不甚規則','可分成大小相異之團塊','手剝後分成數個較小土塊','自採土器脫出時成塊斷裂','手掰後裂分為數塊土體']},
 {facet:'結構',key:'均勻',test:/均勻|均一|細緻|均質/,pro:['顆粒均勻細緻','質地均質','土質均勻','顆粒細緻，分布均勻','質地均勻一致','組成單純，質地均一','手搓質感一致，顆粒均勻','質地前後一致，無明顯粗細變化','目視顆粒粗細差異甚小','指間搓捻時粗細感一致','可辨顆粒大小頗為接近，質地均勻','目視未見顆粒粗細明顯變化','指腹搓揉觸感細緻平順','手搓未覺粗粒，觸感細緻','土樣各部位質地均一','目視與手感皆細緻']},
 {facet:'包含物',key:'根系',test:/根/,pro:['可見零星植物細根','含少量植物根系','零星分布細小根系','夾有植物細根','局部見細根穿入','含零星草根','植物根系少量分布','細根疏落分布','偶見乾枯細根','可見鬚根穿插土中','殘留少許植物根鬚','土中偶有纖細草根','植物根系僅分布於局部','細根在土中分布疏落','局部土團中可辨植物細根','乾枯根段零散夾於土中','混有少量枯根碎段']},
 {facet:'包含物',key:'碎石',test:/碎石|礫|小石/,pro:['偶夾細小碎石','零星分布細小礫石','夾雜粒徑細小之碎石','含少量小碎石','零星可見碎石','偶見小礫石','局部夾雜碎石','碎石少量散布其中','偶含毫米級小石粒','夾有微小石屑','小石粒散見土中','碎石細小且數量稀少','手搓偶觸及小石粒','碎石僅見於局部土樣','細小石粒呈零散分布','石粒所占甚少','土中偶有小粒碎石','偶有零星細碎石屑夾雜']},
 // 乾粉砂團不是砂粒，分開列（12-23）。
 {facet:'包含物',key:'粉砂團',test:/粉砂/,pro:['夾少許乾燥粉砂','粉砂呈小團散布','間雜淺色粉砂團','雜有乾粉砂小團','部分土團由較乾之粉砂組成','土中偶見成團之乾粉砂','偶夾粉砂質小團','局部混雜少許粉砂質土','夾雜乾燥粉砂團塊']},
 {facet:'包含物',key:'砂',test:/砂粒|粉砂|粗砂|細砂/,pro:['夾少量細砂粒','含些許細砂','局部可見細砂顆粒','含少量砂粒','局部夾細砂','可見零星砂粒','砂粒少量混雜其中','略含細砂','搓揉時略帶砂質感','指間可感細微砂粒','局部砂感較明顯','含零星較粗砂粒','手捻稍有砂粒感','砂粒所占甚少','砂粒疏落分布於土中','少數土塊中可見砂粒','指間搓揉偶感微細砂粒','局部混入少量較粗砂粒']},
 {facet:'包含物',key:'灰黏土',test:/灰色黏土|灰土|灰色/,pro:['零星夾雜灰色黏土塊','偶見灰色黏土團塊混入','局部混雜灰色黏土斑塊','夾有少量灰色黏土','可見灰色黏土塊夾雜其中','局部夾灰色黏土團塊','灰色黏土呈小塊狀混入','含少許灰色黏土塊','灰色黏土零星散布','灰色黏土呈團塊狀散布','見灰色黏土小塊嵌於土中','灰色黏土團塊大小不一','灰色黏土僅局部可見','混有零星灰色黏土碎塊','灰色黏土呈斑塊狀分布','灰色黏土呈獨立小團散見其間','少數土塊內可辨灰色黏土','灰色黏土呈不規則斑塊分布','土團間偶有灰色黏土相雜','局部夾帶灰色黏土小團','斷面局部可見灰色黏土團']},
 {facet:'斑紋',key:'鐵錳',test:/膠結|鐵錳|斑/,pro:['散布紅褐、黑褐色鐵錳斑點','鐵錳斑點零星分布，土色略顯斑駁','可見鐵錳膠結物，使土色斑駁','見鐵錳斑點','局部可見紅褐色鐵質斑紋','偶見黑褐色錳質斑點','鐵錳斑紋散布其間','土色因鐵錳斑紋而不均','紅褐色與黑褐色斑點交錯','斑紋細小而數量少','紅褐色斑紋與周圍土色對比明顯','散見針點狀黑褐色斑點','斑點使土色呈花斑狀','斑紋呈點狀至斑塊狀','紅褐與黑褐色小斑點相間','散見深褐色及紅褐色小斑','局部斑紋呈紅褐及深褐二色','疑似鐵錳斑呈點狀散布','土塊上可辨紅褐及黑褐色斑紋','褐色斑點深淺不一','斷面可見零星鏽褐色斑點','局部可見黑褐色細小斑塊']},
 {facet:'遺物',key:'未見',test:/未見/,pro:['未見史前遺物','未見文化遺留','未發現人工遺物','未見陶片、炭屑等文化遺留','未見遺物','未見人工遺留','未發現史前文化遺物','土芯中未見文化遺物','經檢視未見文化遺物','手檢未見陶片','本層未見遺物','未見可辨識之人工製品','經目視檢視未見史前遺物','所取土樣未見文化遺物','土樣內未見可辨識之陶片','目視所及未見人工製品','土樣檢視未見陶片或其他遺物']}
].map(Object.freeze));
// 「未見砂粒…」「無根系」是說沒有，不能當成有這個特性（遺物的「未見」例外，那本身就是特性）。
const NEGATED=/未見|未發現|無明顯|沒有|不含|^無/;
const traitOf=(facet,clause)=>PRESET_TRAITS.find(t=>t.facet===facet&&fromLibrary(t,clause))??(facet!=='遺物'&&NEGATED.test(clause)?null:PRESET_TRAITS.find(t=>t.facet===facet&&t.test.test(clause.replace(MUNSELL_IN_TEXT,''))));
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
  counts.set(t,(counts.get(t)??0)+1);if(!fromLibrary(t,c))own.set(t,[...(own.get(t)??[]),c]);
 }
 const best=new Map();
 for(const [t,n] of counts)if(t.group&&(!best.has(t.group)||n>counts.get(best.get(t.group))))best.set(t.group,t);
 const want=preset?.want??{},asked=PRESET_TRAITS.filter(t=>t.facet===facet&&t.group&&want[t.group]===t.key);
 for(const t of asked)best.set(t.group,t);
 // 自己寫過的句子若講到相反的情形（指定疏鬆，句子卻寫硬實），這次不用。
 const against=PRESET_TRAITS.filter(t=>t.group&&want[t.group]&&want[t.group]!==t.key),fits=c=>!against.some(t=>t.test.test(c));
 const traits=[...asked,...[...counts.keys()].filter(t=>!asked.includes(t)&&(!t.group||best.get(t.group)===t)&&!(t.not&&[...best.values()].some(b=>b.key===t.not)))].map(t=>({key:t.key,test:t.test,asked:asked.includes(t),phrases:[...new Set([...(own.get(t)??[]).filter(fits),...t.pro])]}));
 for(const c of loose.filter(fits))traits.push({key:c,test:null,phrases:[c]});
 return traits;
}
// 每個要素取幾個特性：鬆緊、包含物可寫兩件事，其他一件。
const PRESET_PER_FACET={鬆緊:2,含水:2,結構:1,包含物:2,斑紋:1,遺物:1};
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
   for(const t of shuffle(traits).sort((a,b)=>Number(b.asked??false)-Number(a.asked??false)||Number(a.key==='漸增')-Number(b.key==='漸增'))){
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
// 描述用過幾次（老闆 12-24：越常選的排越下面，免得每孔寫得一樣）。描述是好幾句隨機接成的，整段幾乎不會重複，所以逐句數：
// 直接數本案各層備註裡出現幾次，不另存計數，以前的紀錄也算，改掉或刪掉的備註不算。
const noteClauses=note=>[...new Set(String(note??'').split(/[，,。；;！!？?\n]+/).map(c=>c.trim()).filter(Boolean))];
export function phraseUsage(holes){
 const usage=new Map();
 for(const h of Array.isArray(holes)?holes:[])for(const l of h?.layers??[])for(const c of noteClauses(l?.note))usage.set(c,(usage.get(c)??0)+1);
 return usage;
}
export const noteUses=(note,usage)=>noteClauses(note).reduce((n,c)=>n+(usage.get(c)??0),0);
export const leastUsedFirst=(notes,usage)=>notes.map(note=>({note,uses:noteUses(note,usage)})).sort((a,b)=>a.uses-b.uses);
