// Drilling holes live in their own database: never migrates or touches photo/Shanhua/Nuke1 data. The TAR backup carries them in manifest.json drillingHoles.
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
  if(request)request.onsuccess=()=>{value=request.result;};tx.oncomplete=()=>resolve(value??null);
  tx.onerror=tx.onabort=()=>reject(tx.error||Error('鑽探紀錄儲存未完成'));
 });
}
export const getAllHoles=()=>transaction('readonly',store=>store.getAll());
export const getHoles=async projectId=>(await getAllHoles()).filter(h=>h?.projectId===projectId);
// One transaction, add not put: all restored holes land or none do, and an existing id is never overwritten.
export const addHoles=holes=>transaction('readwrite',store=>{for(const hole of holes)store.add(hole);});
export const putHole=hole=>transaction('readwrite',store=>store.put(hole));
export const deleteHole=id=>transaction('readwrite',store=>store.delete(id));
