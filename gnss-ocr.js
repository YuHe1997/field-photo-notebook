// Reads the numbers on a photographed GNSS screen, on this phone: the picture never leaves it (Tesseract, vendor/tesseract).
import {splitGnssScan} from './drill-plan.js';
const BASE=new URL('./vendor/tesseract/',import.meta.url).href;
// The screen shows millimetres. A lost or spaced decimal point goes back in front of the last three digits.
export function tidyScan(text){
 return String(text??'').replace(/(^|[^\d.])(\d{6,7})[ ]?[.,·]?[ ]?(\d{3})(?!\d)/gm,'$1$2.$3');
}
// A value with fewer than two decimals was cut short: dropped, not saved half a metre off.
const whole=value=>/\.\d{2,}$/.test(value)?value:'';
// Two readings of one screen. A field is kept when both agree, or when only one saw it (named in single); two different values leave it empty (named in unsure).
export function agreeScans(texts){
 const scans=texts.map(t=>splitGnssScan(tidyScan(t))).filter(Boolean),out={easting:'',northing:'',gnss:'',unsure:[],single:[]};
 for(const key of ['easting','northing','gnss']){const seen=scans.map(s=>whole(s[key])).filter(Boolean),values=[...new Set(seen)];if(values.length===1){out[key]=values[0];if(seen.length<texts.length)out.single.push(key);}else if(values.length>1)out.unsure.push(key);}
 return out.easting||out.northing||out.gnss||out.unsure.length?out:null;
}
let workerPromise=null;
function engine(){
 workerPromise??=(async()=>{
  const {default:Tesseract}=await import(BASE+'tesseract.esm.min.js');
  return Tesseract.createWorker('eng',1,{workerPath:BASE+'worker.min.js',corePath:BASE+'tesseract-core-simd-lstm.wasm.js',langPath:BASE.replace(/\/$/,''),workerBlobURL:false,cacheMethod:'none',gzip:true});
 })().catch(e=>{workerPromise=null;throw e;});
 return workerPromise;
}
// Large while loaded: freed as soon as the scan dialog closes.
export async function closeOcr(){const w=workerPromise;workerPromise=null;try{await (await w)?.terminate();}catch{}}
export const warmOcr=()=>{engine().catch(()=>{});};
function resized(source,width){
 const c=document.createElement('canvas');c.width=width;c.height=Math.round(source.height*width/source.width);
 const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(source,0,0,c.width,c.height);return c;
}
export async function readGnssScreen(canvas){
 const worker=await engine(),texts=[];
 for(const [mode,width] of [['11',1500],['6',1900]]){
  await worker.setParameters({tessedit_pageseg_mode:mode});
  const c=resized(canvas,width);texts.push((await worker.recognize(c)).data.text);c.width=c.height=0;
 }
 return agreeScans(texts);
}
// Fetched once while there is a signal (the service worker keeps them across releases), so the scan works offline.
const FILES=['tesseract.esm.min.js','worker.min.js','tesseract-core-simd-lstm.wasm.js','eng.traineddata.gz'];
export async function storeOcrOffline(){
 if(!navigator.serviceWorker?.controller||navigator.onLine===false)return false;
 for(const name of FILES){const r=await fetch(BASE+name);if(!r.ok)return false;await r.arrayBuffer();}
 return true;
}
