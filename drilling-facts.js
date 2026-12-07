// 鑽探每層備註的「要素」常駐清單（老闆 12-07：讓鑽探描述更詳細，像監看的五要素一樣逐項 ✓／✗）。
// Pure: no DOM, no storage. 土色、土質已有自己的欄位，這裡只管備註該交代的事。
// 要素依專業鑽探紀錄整理：荷蘭 KNA 考古標準鑽孔描述法（ASB，以 NEN 5104 為本）、USDA 土壤野外描述手冊、
// 花蓮七腳川遺址鑽探紀錄（台灣實例）。整理稿見 .yuhe/drill-facts-research.md。
// 判斷「已寫到」：備註裡的句子在五案資料庫屬於 facets 的分類，或命中 has 的用詞。
// 點 ✗ 出現的寫法：先列標準寫法（seeds），再列本案與五案資料庫寫過的同類句子（pool 用詞再篩一次）。
import {noteFacets,facetPhrases} from './drilling-suggest.js';

export const DRILL_FACTS=Object.freeze([
 {key:'鬆緊',facets:['鬆緊黏性'],has:/鬆|緊|實|硬|軟|黏|密度|結持|易崩|可塑/,
  seeds:['質地緊密','土質鬆軟','質地鬆散易崩','堅硬難以鑽進','黏性強','可塑性高']},
 {key:'含水',facets:['含水'],has:/水|濕|潮|乾燥|乾硬/,
  seeds:['乾燥','微濕','潮濕','含水量高','飽水']},
 // 淘選、紋理、團塊：分辨水流自然沉積（淘選好、有紋層）和回填、擾亂（混雜、團塊）。
 {key:'結構',facets:['質地'],has:/淘選|均勻|混雜|紋理|紋層|層理|團塊|團粒|塊狀|結構/,
  seeds:['顆粒均勻','淘選良好','大小混雜、淘選不佳','可見水平紋理','團塊狀混雜','無明顯結構'],pool:/淘選|均勻|混雜|紋|團|塊|結構/},
 // 自然包含物：礫石（常是終孔原因、古河道）、貝殼（可能是貝塚）、根系。
 {key:'包含物',facets:['根系'],has:/夾|摻|混有|礫|碎石|石英|砂岩|貝|根|生痕/,
  seeds:['夾少量__公分碎石','礫石漸增','含植物根系','見貝殼碎片'],pool:/礫|碎石|石英|砂岩|貝|根|生痕/},
 // 氧化還原斑紋：推估地下水位變動，也和燒土區分。
 {key:'斑紋',facets:[],has:/鐵錳|斑|結核|還原|氧化|膠結/,
  seeds:['見紅褐色鐵斑','灰綠色還原斑','有鐵錳結核'],pool:/鐵錳|斑|結核|膠結/,from:'包含物'},
 // 文化遺留：寫種類和密度（零星／少量／多量）；沒有也要寫「未見」。炭屑、燒土也算考古指標物。
 {key:'遺物',facets:['遺物'],has:/陶|瓷|遺物|石器|獸骨|貝類|標本|炭|碳|燒土|磚|瓦/,
  seeds:['未見文化遺物','夾零星炭屑','夾少量炭屑','見燒土塊','出土陶片__片']},
 // 與下層界線：清楚、平整多為自然沉積面或人為切面；漸變多為土壤化或混合。
 {key:'層界',facets:['層界'],has:/界線|交界|界面|漸變|厚度|厚約|轉為|轉變/,
  seeds:['與下層界線清楚','與下層漸變','與下層界線模糊','界面呈波狀','層厚約__公分']},
 {key:'判讀',facets:['判讀'],has:/沖積|沉積|回填|擾動|擾亂|文化層|生土|堆積|耕土|耕作|腐植層|鬆土|原生|干擾/,
  seeds:['耕土層','原堆積層','文化層','近代擾亂層','回填土','自然沖積層']},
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
  const pool=[...f.facets,...(f.from?[f.from]:[])].flatMap(x=>facetPhrases(x,{note:s,holes})).filter(t=>!f.pool||f.pool.test(t));
  const seen=new Set(),out=[];
  for(const t of [...f.seeds,...pool]){
   if(seen.has(t)||s.includes(t))continue;
   seen.add(t);out.push(t);
   if(out.length>=limit)break;
  }
  return out;
 };
 return {items,options};
}
