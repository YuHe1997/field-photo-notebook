// Per-hole drilling record (逐孔鑽探紀錄). Pure: no DOM, no storage.
// A layer's `from` is always the previous layer's `to` (first = 0); every write re-derives it, so the two cannot drift.
import {validDay} from './core.js';
import {noteClauses,joinSentences} from './drilling-phrases.js';
import {holeKey} from './drill-plan.js';
export class DrillingInputError extends Error{constructor(message){super(message);this.name='DrillingInputError';}}
export const HOLE_STATUSES=Object.freeze(['drilling','done']);
export const DEFAULT_SOILS=Object.freeze(['粉砂土','粉砂壤土','細砂土','砂土','砂質壤土','壤土','黏壤土','黏土','粉砂黏土','礫石']);
const MAX_DEPTH=100000;
const fail=message=>{throw new DrillingInputError(message);};
const text=(value,max,label)=>typeof value==='string'&&value.length<=max?value:fail(label+'格式無效');

// A09→A10, B3→B4, 099→100; no trailing digits → '' (the user types it).
export function nextHoleNo(prev){
 const m=/^(.*?)(\d+)$/.exec(typeof prev==='string'?prev.trim():'');
 return m?m[1]+String(BigInt(m[2])+1n).padStart(m[2].length,'0'):'';
}
// 跳著鑽時，上一孔的下一號可能已經開過（老闆 12-22）：一路往後找到沒用過的。
export function nextFreeHoleNo(prev,holes){
 const used=new Set(holes.map(h=>holeKey(h.holeNo)));let no=nextHoleNo(prev);
 while(no&&used.has(holeKey(no)))no=nextHoleNo(no);
 return no.length<=20?no:'';
}
export function parseDepth(input){
 const s=String(input??'').trim().replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0));
 if(!/^\d+$/.test(s))fail('深度請輸入整數公分');
 const n=Number(s);return n<=MAX_DEPTH?n:fail('深度超出範圍');
}
export const holeDepth=hole=>hole.layers.at(-1)?.to??0;
export function deriveLayers(layers){
 let from=0;
 return layers.map(l=>{
  if(!Number.isSafeInteger(l.to)||l.to<=from||l.to>MAX_DEPTH)fail(`第 ${from} cm 起的一層，底部深度需大於 ${from} cm`);
  const layer={from,to:l.to,color:l.color?{notation:l.color.notation,name:l.color.name}:null,soil:l.soil,note:l.note};from=l.to;return layer;
 });
}
// The bottom depth a layer at `index` may take: (from, max). index===layers.length is a new layer.
export function layerRange(layers,index){
 return {from:index===0?0:layers[index-1].to,max:index<layers.length-1?layers[index+1].to:Infinity};
}
export function putLayer(layers,index,layer){
 if(!Number.isSafeInteger(index)||index<0||index>layers.length)fail('分層位置無效');
 const {from,max}=layerRange(layers,index);
 if(!(layer.to>from))fail(`底部深度需大於起始深度 ${from} cm`);
 if(!(layer.to<max))fail(`底部深度需小於下一層的底部 ${max} cm`);
 const next=[...layers];next.splice(index,index<layers.length?1:0,checkLayer(layer));return deriveLayers(next);
}
// 填了但還沒按「加入此層／儲存此層」的內容。draft＝表單草稿（index null＝新的一層）。
export function layerPending(hole,draft){
 if(!hole||!draft)return false;
 const to=String(draft.to??'').trim(),soil=(draft.soil??'').trim(),note=(draft.note??'').trim(),color=draft.color?.notation??'';
 const saved=draft.index===null?null:hole.layers[draft.index];
 return saved?to!==String(saved.to)||soil!==saved.soil||note!==saved.note||color!==(saved.color?.notation??''):Boolean(to||soil||note||color);
}
// The next layer extends upward to cover the removed range.
export function removeLayer(layers,index){
 if(!Number.isSafeInteger(index)||index<0||index>=layers.length)fail('分層位置無效');
 return deriveLayers(layers.filter((_,i)=>i!==index));
}
function checkColor(color){
 if(color===null)return null;
 if(!color||typeof color!=='object')fail('土色格式無效');
 const notation=text(color.notation,40,'土色').trim();if(!notation)fail('土色格式無效');
 return {notation,name:text(color.name,60,'土色名稱').trim()};
}
function checkLayer(l){
 if(!l||typeof l!=='object')fail('分層格式無效');
 return {from:l.from,to:l.to,color:checkColor(l.color??null),soil:text(l.soil??'',40,'土質'),note:text(l.note??'',2000,'備註')};
}
// corePhotoIds is ordered; the first is the representative (Word, Google 文件, list thumbnail).
// Records saved before multi-photo support carry corePhotoId (string|null) instead: read as a list of zero or one.
// surfacePhotoIds (地表照, taken before drilling) works the same way; records older than it read as [].
const MAX_HOLE_PHOTOS=50;
function checkPhotoIds(ids,label){
 if(!Array.isArray(ids)||ids.length>MAX_HOLE_PHOTOS||ids.some(id=>typeof id!=='string'||!id||id.length>100)||new Set(ids).size!==ids.length)fail(label+'格式無效');
 return [...ids];
}
const checkCorePhotos=raw=>checkPhotoIds(raw.corePhotoIds===undefined?(raw.corePhotoId===null?[]:[raw.corePhotoId]):raw.corePhotoIds,'土芯照');
export const holePhotoIds=hole=>[...hole.surfacePhotoIds,...hole.corePhotoIds];
// surface (地表現況) and endReason (終孔原因) are hole facts; records older than them read as ''.
// weather (天氣)、tool (鑽具與口徑)、groundwater (地下水位)：老闆 12-07 依專業鑽探紀錄加的每孔欄位，舊紀錄讀成 ''。
const holeFact=(value,label)=>value===undefined?'':text(value,200,label);
export function validateHole(raw){
 if(!raw||typeof raw!=='object')fail('鑽探孔格式無效');
 const id=text(raw.id,100,'孔識別碼');if(!id)fail('孔識別碼格式無效');
 if(!validDay(raw.workDay))fail('鑽探日期格式無效');
 if(!Array.isArray(raw.layers))fail('分層格式無效');
 if(!HOLE_STATUSES.includes(raw.status))fail('孔狀態格式無效');
 for(const key of ['createdAt','updatedAt'])if(!Number.isFinite(raw[key]))fail('時間格式無效');
 return {id,projectId:text(raw.projectId,100,'專案'),holeNo:text(raw.holeNo,20,'孔號'),workDay:raw.workDay,siteName:text(raw.siteName,100,'遺址名稱'),surface:holeFact(raw.surface,'地表現況'),endReason:holeFact(raw.endReason,'終孔原因'),weather:holeFact(raw.weather,'天氣'),tool:holeFact(raw.tool,'鑽具'),groundwater:holeFact(raw.groundwater,'地下水位'),elevation:holeFact(raw.elevation,'孔口海拔'),gnss:holeFact(raw.gnss,'GNSS 高度'),easting:holeFact(raw.easting,'東距'),northing:holeFact(raw.northing,'北距'),layers:deriveLayers(raw.layers.map(checkLayer)),status:raw.status,surfacePhotoIds:checkPhotoIds(raw.surfacePhotoIds??[],'地表照'),corePhotoIds:checkCorePhotos(raw),createdAt:raw.createdAt,updatedAt:raw.updatedAt};
}
// Holes from a TAR backup: every one valid and new, or the restore writes nothing. A backup without the field (older than Release 58) restores no holes.
export function restoreHoles(incoming,{localIds,photoIds,projectIds}){
 if(incoming===undefined)return [];
 if(!Array.isArray(incoming))fail('鑽探紀錄格式無效');
 const seen=new Set();
 return incoming.map(raw=>{
  const hole=validateHole(raw);
  if(!projectIds.has(hole.projectId))fail('鑽探孔的專案不在本 App');
  if(seen.has(hole.id)||localIds.has(hole.id))fail('鑽探孔 ID 重複或與本機衝突');
  if(holePhotoIds(hole).some(id=>!photoIds.has(id)))fail('鑽探孔的土芯照或地表照不在備份或本機');
  seen.add(hole.id);return hole;
 });
}
export const newHole=({id,projectId,holeNo,workDay,siteName,weather,tool,now})=>validateHole({id,projectId,holeNo,workDay,siteName,surface:'',endReason:'',weather:weather??'',tool:tool??'',groundwater:'',layers:[],status:'drilling',surfacePhotoIds:[],corePhotoIds:[],createdAt:now,updatedAt:now});

export const compareHoles=(a,b)=>a.holeNo.localeCompare(b.holeNo,'en',{numeric:true})||a.createdAt-b.createdAt;
export const sortHoles=holes=>[...holes].sort(compareHoles);
export function duplicateHoleNos(holes){
 const seen=new Set(),dup=new Set();
 for(const h of holes){const no=h.holeNo.trim();if(!no)continue;if(seen.has(no))dup.add(no);seen.add(no);}
 return dup;
}
export const colorText=color=>color?`${color.notation} ${color.name}`.trim():'';
export const drillingDate=day=>validDay(day)?day.replaceAll('-','/'):fail('鑽探日期格式無效');

const USAGE=Object.freeze({
 color:{items:l=>l.color?[l.color]:[],key:c=>c.notation,seeds:[]},
 soil:{items:l=>l.soil.trim()?[l.soil.trim()]:[],key:s=>s,seeds:DEFAULT_SOILS},
 note:{items:l=>noteClauses(l.note),key:s=>s,seeds:[]}
});
// Most used first; ties go to the most recently used. Derived from saved holes only.
export function rankUsage(holes,field){
 const spec=USAGE[field];if(!spec)throw TypeError('unknown usage field: '+field);
 const counts=new Map();let order=0;
 for(const hole of [...holes].sort((a,b)=>a.updatedAt-b.updatedAt))for(const layer of hole.layers)for(const item of spec.items(layer)){
  const key=spec.key(item),entry=counts.get(key)??{item,count:0,last:0};entry.item=item;entry.count++;entry.last=++order;counts.set(key,entry);
 }
 return [...counts.values()].sort((a,b)=>b.count-a.count||b.last-a.last).map(e=>e.item);
}
export function choices(holes,field){
 const spec=USAGE[field],ranked=rankUsage(holes,field),keys=new Set(ranked.map(spec.key));
 return [...ranked,...spec.seeds.filter(s=>!keys.has(spec.key(s)))];
}
// The soil typed or tapped last comes first, then earlier ones, then the defaults: a soil entered with 「其他…」 leads the next layer.
export function recentSoils(holes,limit){
 const last=new Map();let order=0;
 for(const hole of [...holes].sort((a,b)=>a.updatedAt-b.updatedAt))for(const layer of hole.layers){const s=layer.soil.trim();if(s)last.set(s,++order);}
 const used=[...last].sort((a,b)=>b[1]-a[1]).map(([s])=>s);
 return [...used,...DEFAULT_SOILS.filter(s=>!last.has(s))].slice(0,limit);
}

// The previous hole in hole-number order: the source for 「複製上一孔同層」.
export function previousHole(holes,hole){
 const sorted=sortHoles(holes),i=sorted.findIndex(h=>h.id===hole.id);
 return i>0?sorted[i-1]:null;
}
// Layer notes as staff wrote them before the hole fields existed: 地表現況 leads the first note, 終孔原因 ends the last.
// A hole with no layers still yields one (empty-layer) note so the facts are not lost.
export function outputNotes(hole){
 const notes=hole.layers.length?hole.layers.map(l=>l.note):[''];
 notes[0]=joinSentences(hole.surface,notes[0]);
 notes[notes.length-1]=joinSentences(notes.at(-1),hole.endReason);
 return notes;
}

const csvCell=value=>/[",\r\n]/.test(value)?`"${value.replaceAll('"','""')}"`:value;
// A backup position for the hole until the GNSS data is merged: the phone fix of a core photo (taken where the hole
// was actually drilled) wins over a surface photo, which may be from a spot abandoned after hitting stone.
export function holePosition(hole,photoLocation){
 for(const [ids,from] of [[hole.corePhotoIds,'土芯照'],[hole.surfacePhotoIds,'地表照']])for(const id of ids){const at=photoLocation(id);if(at)return {...at,from};}
 return null;
}
export function holesCsv(holes,photoLabel=()=>'',photoLocation=()=>null){
 const rows=[['孔號','日期','遺址名稱','鑽探深度cm','層數','土芯照編號','地表照編號','地表現況','終孔原因','天氣','鑽具','地下水位','手機GPS緯度','手機GPS經度','GPS精度m','GPS來源','東距E','北距N','GNSS高度m','海拔高度m'],...sortHoles(holes).map(h=>{
  const at=holePosition(h,photoLocation);
  return [h.holeNo,drillingDate(h.workDay),h.siteName,String(holeDepth(h)),String(h.layers.length),h.corePhotoIds.map(photoLabel).join('、'),h.surfacePhotoIds.map(photoLabel).join('、'),h.surface,h.endReason,h.weather,h.tool,h.groundwater,...at?[at.latitude.toFixed(7),at.longitude.toFixed(7),String(Math.round(at.accuracyM)),at.from]:['','','',''],h.easting,h.northing,h.gnss,h.elevation];
 })];
 return '﻿'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n')+'\r\n';
}

// What one full .tar holds for a project's holes: each hole's updatedAt and the photos it carried (core and surface; the key keeps its old name so earlier marks still read).
// Comparing against what the archive contained (not a clock) means a save still queued during the backup counts as not backed up.
export function backupMark(manifest,projectId){
 const holes=manifest.drillingHoles.filter(h=>h.projectId===projectId);
 return {at:manifest.createdAt,holes:Object.fromEntries(holes.map(h=>[h.id,h.updatedAt])),corePhotoIds:holes.flatMap(holePhotoIds)};
}
export function parseBackupMark(json){
 try{
  const m=JSON.parse(json);
  return m&&Number.isFinite(m.at)&&m.holes&&typeof m.holes==='object'&&!Array.isArray(m.holes)&&Array.isArray(m.corePhotoIds)&&m.corePhotoIds.every(id=>typeof id==='string')?m:null;
 }catch{return null;}
}
// mark null = never backed up: every hole and photo is outstanding.
export function backupGap(holes,mark){
 const saved=mark?.holes??{},photos=new Set(mark?.corePhotoIds??[]);
 return {holes:holes.filter(h=>saved[h.id]!==h.updatedAt).length,photos:holes.flatMap(holePhotoIds).filter(id=>!photos.has(id)).length};
}
export const lastWorkedHole=holes=>holes.reduce((last,h)=>!last||h.updatedAt>last.updatedAt?h:last,null);

// Drive file names: core photos one → 'A01', several → 'A01-1', 'A01-2' in hole order; surface photos 'A01-地表', 'A01-地表-2'.
// A hole whose number is blank, or whose name would collide (ignoring case, as Windows and macOS do), keeps the normal name: absent from the map.
const FILE_NAME_UNSAFE=/[\\/:*?"<>|\u0000-\u001f\u007f]/g;
export const fileNameSafe=value=>value.replace(FILE_NAME_UNSAFE,'_').trim().replace(/^\.+|\.+$/g,'');
export function holePhotoFileStems(holes){
 const series=(ids,stem)=>ids.map((id,i)=>[id,ids.length===1?stem:`${stem}-${i+1}`]);
 const named=holes.flatMap(h=>{const stem=fileNameSafe(h.holeNo);return stem?[...series(h.corePhotoIds,stem),...series(h.surfacePhotoIds,stem+'-地表')]:[];});
 const count=(values,value)=>values.filter(v=>v===value).length,stems=named.map(([,stem])=>stem.toLowerCase()),ids=named.map(([id])=>id);
 return new Map(named.filter(([id,stem])=>count(stems,stem.toLowerCase())===1&&count(ids,id)===1));
}
