// 增量雲端備份（老闆 12-21：幾個孔的 .tar 就 300MB，每次全部重傳太大）。
// 照片一張一個檔，雲端已有同一張、同一個指紋（sha256）的就不再傳；備份清單（.json）最後才寫，
// 所以只有照片全部傳完的備份會出現在「從雲端還原」的清單裡。drive 由呼叫端傳入，測試時換成假的。
import {formatPhotoFileName} from './drive.js';
import {projectOf} from './projects.js';
import {workDayOf} from './core.js';

// 老闆 12-21：工地訊號差，全部 300MB 傳不完。雲端備份只含目前這個專案、起始日（含）以後的照片，
// 加上這個專案的全部鑽探孔；起始日以前的照片不在雲端備份裡，孔記錄裡指向它們的照片會被拿掉。
export function scopeBackup(snapshot,holes,{projectId,fromDay}){
 const photos=snapshot.photos.filter(p=>projectOf(p)===projectId&&workDayOf(p)>=fromDay),ids=new Set(photos.map(p=>p.id));
 return {snapshot:{...snapshot,photos,groups:snapshot.groups.filter(g=>g.photoIds?.length&&g.photoIds.every(id=>ids.has(id)))},holes:holes.filter(h=>h?.projectId===projectId)};
}

export const backupPhotoKey=(id,sha256)=>`${id}:${sha256}`;
export const missingPhotos=(photos,have)=>photos.filter(x=>have.get(backupPhotoKey(x.record.id,x.record.sha256))?.size!==x.blob.size);

// At most `limit` at a time; after the first failure no new item starts.
export async function eachLimit(items,limit,fn){
 let next=0,failed=false;
 const worker=async()=>{while(!failed&&next<items.length){const item=items[next++];try{await fn(item);}catch(e){failed=true;throw e;}}};
 await Promise.all(Array.from({length:Math.min(limit,items.length)},worker));
}

// backup = {manifest, photos:[{record,blob}]} where record carries id, mime, sha256 and the restore path.
export async function backupIncremental({backup,folderId,name,drive,onProgress=()=>{},limit=3}){
 onProgress({phase:'compare'});
 const folder=await drive.ensureBackupPhotoFolder(folderId),have=await drive.listBackupPhotos(folder.id);
 const todo=missingPhotos(backup.photos,have),bytes=todo.reduce((n,x)=>n+x.blob.size,0),ids=new Map();
 let done=0,sent=0;onProgress({phase:'upload',done,count:todo.length,sent,bytes});
 await eachLimit(todo,limit,async x=>{
  const file=await drive.uploadBackupPhoto(x.blob,{name:formatPhotoFileName(x.record),photoId:x.record.id,sha256:x.record.sha256,mime:x.record.mime},folder.id);
  ids.set(x.record.id,file.id);done++;sent+=x.blob.size;onProgress({phase:'upload',done,count:todo.length,sent,bytes});
 });
 const photos=backup.manifest.photos.map(r=>{const driveId=ids.get(r.id)??have.get(backupPhotoKey(r.id,r.sha256))?.id;if(!driveId)throw Error(`照片 ${r.id} 沒有雲端檔案，未寫入備份清單`);return {...r,driveId};});
 onProgress({phase:'manifest'});
 const file=await drive.uploadBackupManifest({...backup.manifest,cloud:{schema:1,photoFolderId:folder.id},photos},name,folderId);
 return {file,photos:photos.length,uploaded:todo.length,bytes};
}

// Turns a cloud backup back into the same files a .tar holds, so the one restore path checks size and sha256 of every photo.
export async function restoreFromCloud({manifestId,drive,onProgress=()=>{},limit=3}){
 const m=await drive.downloadBackupManifest(manifestId);
 if(m?.schema!==1||m.cloud?.schema!==1||!Array.isArray(m.photos)||m.photos.some(p=>typeof p?.driveId!=='string'||!/^[\w-]+$/.test(p.driveId)||typeof p.path!=='string'))throw Error('這不是可還原的雲端備份清單');
 const entries=new Map();let done=0;onProgress({done,count:m.photos.length});
 await eachLimit(m.photos,limit,async p=>{entries.set(p.path,await drive.downloadBackupPhoto(p.driveId));done++;onProgress({done,count:m.photos.length});});
 const {cloud,...manifest}=m;
 entries.set('manifest.json',new Blob([JSON.stringify({...manifest,photos:m.photos.map(({driveId,...p})=>p)})],{type:'application/json'}));
 return entries;
}
