import {workDayOf,validDay,validateGroup,validCrop,normalizeCrop,rotateCrop,planDayMove} from './core.js';
import {validBoard,normalizeBoard} from './photo-board.js';
import {compareGroups} from './ordering.js';
import {PROJECTS,DEFAULT_PROJECT,projectOf,readCounters,mergeProjectCounters,countersForRecords} from './projects.js';
let connection;
export async function open(){if(connection)return connection;connection=await new Promise((resolve,reject)=>{const r=indexedDB.open('field-photo-notebook-v1',1);r.onupgradeneeded=()=>{for(const n of ['photos','assets','groups'])r.result.createObjectStore(n,{keyPath:'id'});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('請關閉其他使用本工具的分頁'));});return connection;}
export async function transaction(stores,action){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction(stores,'readwrite');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.failure||tx.error||Error('交易已中止'));try{action(tx);}catch(e){tx.abort();reject(e);}});}
function checked(tx,fn){return ()=>{try{fn();}catch(e){tx.failure=e;tx.abort();}};}
export async function all(store){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction(store),r=tx.objectStore(store).getAll();let result;r.onsuccess=()=>result=r.result;tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('讀取交易已中止'));});}
export const numberCounters=(projectId=DEFAULT_PROJECT)=>readCounters(localStorage,projectId);
export const mergeCounters=(incoming,projectId=DEFAULT_PROJECT)=>mergeProjectCounters(localStorage,incoming,projectId);
const countersFor=(records,projectId=DEFAULT_PROJECT)=>countersForRecords(localStorage,records,projectId);
// Additive metadata only: no DB version change, original Blob/title/notes edits or renumbering.
export const ensurePhotoIdentities=()=>transaction(['photos'],tx=>{const store=tx.objectStore('photos'),r=store.getAll();r.onsuccess=checked(tx,()=>{const records=r.result.sort((a,b)=>(a.buttonPressedAt??a.capturedAt??a.importedAt??0)-(b.buttonPressedAt??b.capturedAt??b.importedAt??0)||a.id.localeCompare(b.id)),counters=Object.fromEntries(PROJECTS.map(p=>[p.id,countersFor(records,p.id)]));for(const p of records){const workDay=workDayOf(p),counts=counters[projectOf(p)];let photoNumber=p.photoNumber;if(!Number.isSafeInteger(photoNumber)||photoNumber<1)photoNumber=counts[workDay]=(counts[workDay]||0)+1;if(p.workDay!==workDay||p.photoNumber!==photoNumber)store.put({...p,workDay,photoNumber});}for(const p of PROJECTS)mergeCounters(counters[p.id],p.id);});});
export const savePhoto=(photo,blob)=>transaction(['photos','assets'],tx=>{const store=tx.objectStore('photos'),r=store.getAll();r.onsuccess=checked(tx,()=>{const projectId=projectOf(photo),counters=countersFor(r.result,projectId),workDay=workDayOf(photo),photoNumber=(counters[workDay]||0)+1;mergeCounters({...counters,[workDay]:photoNumber},projectId);store.add({...photo,projectId,workDay,photoNumber});tx.objectStore('assets').add({id:photo.id,original:blob});});});
// 照片改工作日：同一個交易內讀照片、紀錄集與目前編號，寫回新的 workDay／photoNumber。回傳搬了幾張。
export async function movePhotosToDay(ids,day,projectId=DEFAULT_PROJECT){
 let moved=0;
 await transaction(['photos','groups'],tx=>{
  const store=tx.objectStore('photos'),pr=store.getAll(),gr=tx.objectStore('groups').getAll();
  gr.onsuccess=checked(tx,()=>{
   const mine=pr.result.filter(p=>projectOf(p)===projectId);
   const plan=planDayMove({photos:mine,groups:gr.result.filter(g=>projectOf(g)===projectId),ids,day,counters:countersFor(mine,projectId)});
   for(const p of plan.updates)store.put(p);
   mergeCounters(plan.counters,projectId);moved=plan.updates.length;
  });
 });
 return moved;
}
const groupInDay=(g,day,photos)=>g.workDay===day||g.photoIds.some(id=>photos.some(p=>p.id===id&&workDayOf(p)===day));
// Content saves read the current rank in the same transaction. Legacy mixed-day
// groups remain editable; no splitting, schema upgrade or original-byte writes.
export const saveGroup=(g,{existing=false}={})=>transaction(['photos','groups'],tx=>{
 const p=tx.objectStore('photos').getAll(),store=tx.objectStore('groups'),r=store.getAll();
 r.onsuccess=checked(tx,()=>{
  g={...g,projectId:projectOf(g)};
  validateGroup(g,new Set(p.result.filter(x=>projectOf(x)===g.projectId).map(x=>x.id)));
  const previous=r.result.find(x=>x.id===g.id);
  if(existing&&!previous)throw Error('紀錄集已被其他分頁移除；未重新建立');
  if(previous){const next={...previous,...g};delete next.sortOrder;if(Object.hasOwn(previous,'sortOrder'))next.sortOrder=previous.sortOrder;store.put(next);}
  else{
   const day=g.workDay??workDayOf(p.result.find(x=>x.id===g.photoIds[0]));
   const ordered=r.result.filter(x=>projectOf(x)===g.projectId&&groupInDay(x,day,p.result)).sort(compareGroups);
   ordered.forEach((x,i)=>store.put({...x,sortOrder:i+1}));store.add({...g,sortOrder:ordered.length+1});
  }
 });
});
export const saveGroupOrder=(day,orderedIds,projectId=DEFAULT_PROJECT)=>transaction(['photos','groups'],tx=>{
 if(!validDay(day)||!Array.isArray(orderedIds)||new Set(orderedIds).size!==orderedIds.length)throw Error('排序 ID 重複或日期無效');
 const p=tx.objectStore('photos').getAll(),store=tx.objectStore('groups'),r=store.getAll();
 r.onsuccess=checked(tx,()=>{
  const current=r.result.filter(g=>projectOf(g)===projectId&&groupInDay(g,day,p.result));
  if(current.length!==orderedIds.length||orderedIds.some(id=>!current.some(g=>g.id===id)))throw Error('同日紀錄集已變更，請重新載入後排序');
  orderedIds.forEach((id,i)=>store.put({...current.find(g=>g.id===id),sortOrder:i+1}));
 });
});
export const removeGroup=id=>transaction(['groups'],tx=>tx.objectStore('groups').delete(id));
// A saved crop window turns with the photo, so the same part stays framed.
export const setPhotoRotation=(id,rotation,delta=0)=>transaction(['photos'],tx=>{if(![0,90,180,270].includes(rotation))throw Error('旋轉角度無效');const store=tx.objectStore('photos'),r=store.get(id);r.onsuccess=checked(tx,()=>{if(!r.result)throw Error('照片已不存在，請重新整理');const next={...r.result,displayRotation:rotation};if(validCrop(next.crop)){const c=delta?normalizeCrop(rotateCrop(next.crop,delta)):next.crop;if(c)next.crop=c;else delete next.crop;}store.put(next);});});
// Non-destructive 4:3 crop window (normalised to the displayed photo). null removes it. Original bytes are never touched.
export const setPhotoCrop=(id,crop)=>transaction(['photos'],tx=>{const value=crop===null?null:normalizeCrop(crop);if(crop!==null&&!value)throw Error('裁切範圍無效');const store=tx.objectStore('photos'),r=store.get(id);r.onsuccess=checked(tx,()=>{if(!r.result)throw Error('照片已不存在，請重新整理');const next={...r.result};if(value)next.crop=value;else delete next.crop;store.put(next);});});
// 電子字牌的位置與大小；null＝這張不貼。原始影像不動。
export const setPhotoBoard=(id,board)=>transaction(['photos'],tx=>{if(board!==null&&!validBoard(board))throw Error('字牌位置無效');const store=tx.objectStore('photos'),r=store.get(id);r.onsuccess=checked(tx,()=>{if(!r.result)throw Error('照片已不存在，請重新整理');const next={...r.result};if(board)next.board=normalizeBoard(board);else delete next.board;store.put(next);});});
// Deletion is permanent but only for ungrouped originals. Check references INSIDE the same
// transaction to protect a group another tab may have saved after the confirmation.
export const deletePhotos=ids=>transaction(['photos','assets','groups'],tx=>{if(!ids.length||new Set(ids).size!==ids.length)throw Error('請選取照片');const r=tx.objectStore('groups').getAll();r.onsuccess=checked(tx,()=>{if(r.result.some(g=>g.photoIds.some(id=>ids.includes(id))))throw Error('照片已加入紀錄集，請先移出紀錄集再刪除');const p=tx.objectStore('photos').getAll();p.onsuccess=checked(tx,()=>{if(ids.some(id=>!p.result.some(x=>x.id===id)))throw Error('照片已變更，請重新整理');for(const id of ids){tx.objectStore('photos').delete(id);tx.objectStore('assets').delete(id);}});});});
// Every read is queued synchronously in one transaction, including original blobs and groups.
export async function snapshot(){const db=await open();return new Promise((resolve,reject)=>{const result={startedAt:Date.now()};const tx=db.transaction(['photos','assets','groups'],'readonly');for(const name of ['photos','assets','groups']){const request=tx.objectStore(name).getAll();request.onsuccess=()=>result[name]=request.result;}tx.oncomplete=()=>resolve({...result,completedAt:Date.now()});tx.onerror=()=>reject(tx.error||Error('快照讀取失敗'));tx.onabort=()=>reject(tx.error||Error('快照交易已中止'));});}
// Repair only: swap an undecodable original (e.g. HEIC stored before v44) for its converted JPEG, after explicit confirmation.
export const replaceOriginal=(id,blob,changes)=>transaction(['photos','assets'],tx=>{const store=tx.objectStore('photos'),r=store.get(id);r.onsuccess=checked(tx,()=>{if(!r.result)throw Error('照片已不存在，請重新整理');store.put({...r.result,...changes});tx.objectStore('assets').put({id,original:blob});});});
