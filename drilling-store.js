// Drilling holes live in their own database: never migrates or touches photo/Shanhua/Nuke1 data. Not in TAR.
let opening;
function openHoles(){
 if(!opening)opening=new Promise((resolve,reject)=>{
  const request=indexedDB.open('field-photo-notebook-drilling-v1',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('holes',{keyPath:'id'});
  request.onerror=()=>reject(request.error);request.onblocked=()=>reject(Error('鑽探資料庫被其他分頁占用'));
  request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();opening=null;};resolve(db);};
 }).catch(error=>{opening=null;throw error;});
 return opening;
}
async function transaction(mode,action){
 const db=await openHoles();return new Promise((resolve,reject)=>{
  const tx=db.transaction('holes',mode),request=action(tx.objectStore('holes'));let value;
  request.onsuccess=()=>{value=request.result;};tx.oncomplete=()=>resolve(value??null);
  tx.onerror=tx.onabort=()=>reject(tx.error||Error('鑽探紀錄儲存未完成'));
 });
}
export const getHoles=async projectId=>(await transaction('readonly',store=>store.getAll())).filter(h=>h?.projectId===projectId);
export const putHole=hole=>transaction('readwrite',store=>store.put(hole));
export const deleteHole=id=>transaction('readwrite',store=>store.delete(id));
