// User-initiated export only. Access tokens and the GIS client live in memory, never in backups.
import {documentTabs,selectedTab,appendAnchor,verifyProtected,dailyTablePlan,structureRequests,newTable,mergeRequests,contentRequests,assertAppendOnly,namedMarker,logicalTableCells,masterHeadingTemplate,headingRangeText,chronologicalPlacement,insertedRecordTable,verifyInsertionProtected,assertRecordInsertion,sourceMonitoringDate,parseMonitoringDate,replacedRecordExtent,replaceRecordRequests,assertRecordDeletion,verifyRecordRemoved} from './docs-append.js';
export const CLIENT_ID='659642111191-16q64t5mbd32hba7um1gvqd3vmc4tn9p.apps.googleusercontent.com';
const SCOPE='https://www.googleapis.com/auth/drive';
const DOCX='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const GOOGLE_DOC='application/vnd.google-apps.document';
const FOLDER='application/vnd.google-apps.folder';
let client,token=null,expiresAt=0,loading=null,gsiState='idle',authorizing;

export class DriveError extends Error{constructor(kind,message){super(message);this.name='DriveError';this.kind=kind;}}
export function parseDriveId(value){
 const input=value.trim();if(!input)return null; // My Drive root
 if(/^[\w-]{10,}$/.test(input))return input;
 try{const url=new URL(input);if(url.protocol!=='https:'||!['drive.google.com','docs.google.com'].includes(url.hostname))throw Error();
  const match=url.pathname.match(/\/(?:folders|document\/d)\/([\w-]+)/);if(match&&match[1].length>=10)return match[1];
  const id=url.searchParams.get('id');if(id&&/^[\w-]{10,}$/.test(id))return id;
 }catch{}throw new DriveError('input','請輸入有效的 Google Drive 資料夾 ID 或網址。');
}
const GSI_SRC='https://accounts.google.com/gsi/client';
const GSI_TIMEOUT_MS=10000;
function hasGoogleAccounts(){return !!(globalThis.google?.accounts?.oauth2||globalThis.google?.accounts?.id);}
function staleGsiScripts(){
 if(typeof document==='undefined')return [];
 if(typeof document.querySelectorAll==='function')return [...document.querySelectorAll(`script[src="${GSI_SRC}"]`)];
 const one=document.querySelector?.(`script[src="${GSI_SRC}"]`);
 return one?[one]:[];
}
export function loadGoogleGsi({timeoutMs=GSI_TIMEOUT_MS}={}){
 if(hasGoogleAccounts()){gsiState='loaded';return Promise.resolve(globalThis.google.accounts);}
 if(gsiState==='loading'&&loading)return loading;
 for(const old of staleGsiScripts())old?.remove?.();
 gsiState='loading';
 loading=new Promise((resolve,reject)=>{
  let settled=false;
  const script=document.createElement('script');
  script.src=GSI_SRC;script.async=true;script.defer=true;
  const useEvents=typeof script.addEventListener==='function'&&typeof script.removeEventListener==='function';
  let timer;
  const detach=()=>{
   clearTimeout(timer);
   if(useEvents){
    script.removeEventListener('load',onLoad);
    script.removeEventListener('error',onError);
   }
   if('onload' in script)script.onload=null;
   if('onerror' in script)script.onerror=null;
  };
  const fail=error=>{
   if(settled)return;
   settled=true;
   detach();
   script.remove?.();
   loading=null;
   gsiState='failed';
   reject(error);
  };
  const onLoad=()=>{
   if(settled)return;
   if(hasGoogleAccounts()){
    settled=true;
    detach();
    loading=null;
    gsiState='loaded';
    resolve(globalThis.google.accounts);
   }else{
    fail(new DriveError('auth','Google 登入元件未能載入。'));
   }
  };
  const onError=()=>{
   fail(new DriveError('network','無法載入 Google 登入元件，請檢查網路或瀏覽器封鎖設定。'));
  };
  timer=setTimeout(()=>{
   fail(new DriveError('network','載入 Google 登入元件逾時（10 秒），請檢查網路。本機 Word 匯出不受影響。'));
  },timeoutMs);
  if(useEvents){
   script.addEventListener('load',onLoad);
   script.addEventListener('error',onError);
  }else{
   script.onload=onLoad;
   script.onerror=onError;
  }
  try{
   document.head.append(script);
  }catch{
   fail(new DriveError('network','無法載入 Google 登入元件，請檢查網路或瀏覽器封鎖設定。'));
  }
 });
 return loading;
}
function gis(){
 if(globalThis.google?.accounts?.oauth2)return Promise.resolve(globalThis.google.accounts.oauth2);
 return loadGoogleGsi().then(accounts=>{
  if(accounts?.oauth2)return accounts.oauth2;
  throw new DriveError('auth','Google 登入元件未能載入。');
 });
}
export async function authorize(forceSelect=false){
 if(!forceSelect&&token&&Date.now()<expiresAt-60000)return token;
 if(authorizing)return authorizing;
 authorizing=authorizeFresh(forceSelect?'select_account':'').finally(()=>{authorizing=null;});
 return authorizing;
}
async function authorizeFresh(promptMode='select_account'){
 const oauth=await gis();
 return new Promise((resolve,reject)=>{
  if(!client)client=oauth.initTokenClient({client_id:CLIENT_ID,scope:SCOPE,callback:()=>{}});
  client.callback=result=>{
   if(result.error){token=null;reject(new DriveError('auth',`Google 授權未完成：${result.error_description||result.error}`));return;}
   token=result.access_token;expiresAt=Date.now()+(Number(result.expires_in)||3600)*1000;resolve(token);
  };
  client.error_callback=error=>reject(new DriveError('auth',`Google 登入中斷：${error.type||'視窗關閉或遭封鎖'}`));
  try{client.requestAccessToken({prompt:promptMode});}catch(e){reject(new DriveError('auth',`無法開啟 Google 授權：${e.message}`));}
 });
}
// 先把 Google 登入元件載好：之後按鈕一按就能直接開登入視窗（等元件載入才開，手機會當成彈出視窗擋掉）。
export function preloadGoogle(){return gis().then(()=>true,()=>false);}
export function hasToken(){return !!token&&Date.now()<expiresAt-60000;}
async function api(url,options={}){
 const access=await authorize();let response;
 try{response=await fetch(url,{...options,headers:{...options.headers,Authorization:`Bearer ${access}`}});}
 catch{throw new DriveError('network',options.method==='POST'?'網路未回應；上傳結果未知。請先到 Drive 檢查是否已建立文件，再決定是否重試。':'網路未回應；請檢查連線後重試。');}
 if(!response.ok){if(response.status===401){token=null;expiresAt=0;throw new DriveError('auth','Google 授權已過期，請重新登入後重試。');}
  let detail='';try{detail=(await response.json()).error?.message||'';}catch{}
  throw new DriveError('api',`Google API 回報 ${response.status}${detail?'：'+detail:''}。`);
 }
 try{return await response.json();}catch{throw new DriveError('api','Google API 回應格式不正確；請先檢查 Drive 再重試。');}
}
export async function listSharedDrives(){
 const drives=[];let pageToken;const seen=new Set();
 do{
  const params=new URLSearchParams({pageSize:'100',fields:'nextPageToken,drives(id,name)'});
  if(pageToken)params.set('pageToken',pageToken);
  const data=await api(`https://www.googleapis.com/drive/v3/drives?${params}`);
  drives.push(...(data.drives||[]));pageToken=data.nextPageToken;
  if(pageToken&&seen.has(pageToken))throw new DriveError('api','共用雲端硬碟分頁回應重複，請重新讀取。');
  if(pageToken)seen.add(pageToken);
 }while(pageToken);
 return drives.sort((a,b)=>a.name.localeCompare(b.name));
}
export async function listSubfolders(parentId,{shared=false,driveId=null}={}){
 const parent=parentId||'root';
 if(!/^[\w-]+$/.test(parent))throw new DriveError('input','資料夾 ID 格式無效。');
 const location=shared?'sharedWithMe = true':`'${parent}' in parents`;
 const q=`${location} and mimeType = '${FOLDER}' and trashed = false`;
 const files=[];let pageToken;const seen=new Set();
 do{
  const params=new URLSearchParams({q,fields:'nextPageToken,files(id,name,capabilities(canAddChildren))',pageSize:'100',orderBy:'name',supportsAllDrives:'true',includeItemsFromAllDrives:'true'});
  if(driveId){
   if(!/^[\w-]+$/.test(driveId))throw new DriveError('input','共用雲端硬碟 ID 格式無效。');
   params.set('corpora','drive');params.set('driveId',driveId);
  }
  if(pageToken)params.set('pageToken',pageToken);
  const data=await api(`https://www.googleapis.com/drive/v3/files?${params}`);
  files.push(...(data.files||[]));pageToken=data.nextPageToken;
  if(pageToken&&seen.has(pageToken))throw new DriveError('api','Drive 分頁回應重複，請重新讀取。');
  if(pageToken)seen.add(pageToken);
 }while(pageToken);
 return files;
}

// Read-only native-document picker; Word originals are deliberately excluded.
export async function listMonitoringDocuments(parentId,{driveId=null}={}){
 const parent=parentId||'root';
 if(!/^[\w-]+$/.test(parent)||driveId&&!/^[\w-]+$/.test(driveId))throw new DriveError('input','資料夾或共用雲端硬碟 ID 格式無效。');
 const files=[],seen=new Set();let pageToken;
 do{
  const params=new URLSearchParams({q:`'${parent}' in parents and mimeType = '${GOOGLE_DOC}' and trashed = false`,fields:'nextPageToken,files(id,name,mimeType,capabilities(canEdit))',pageSize:'100',orderBy:'name',supportsAllDrives:'true',includeItemsFromAllDrives:'true'});
  if(driveId){params.set('corpora','drive');params.set('driveId',driveId);}
  if(pageToken)params.set('pageToken',pageToken);
  const data=await api(`https://www.googleapis.com/drive/v3/files?${params}`);
  files.push(...(data.files||[]).filter(f=>f.mimeType===GOOGLE_DOC));pageToken=data.nextPageToken;
  if(pageToken&&seen.has(pageToken))throw new DriveError('api','母表清單分頁重複，請重新讀取。');
  if(pageToken)seen.add(pageToken);
 }while(pageToken);
 return files;
}

export async function createFolder(name,parentId=null){
 if(!name||!name.trim())throw new DriveError('input','資料夾名稱不可為空');
 const meta={name:name.trim(),mimeType:FOLDER};
 if(parentId)meta.parents=[parentId];
 const res=await api('https://www.googleapis.com/drive/v3/files?fields=id,name,mimeType&supportsAllDrives=true',{
  method:'POST',
  headers:{'Content-Type':'application/json; charset=UTF-8'},
  body:JSON.stringify(meta)
 });
 return res;
}

// Folder names follow the project's Minguo convention: 2026-10-25 -> 1151025.
export function rocDayName(day){
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(day||'');if(!m||Number(m[1])<1912)throw new DriveError('input','工作日格式無效。');
 return `${Number(m[1])-1911}${m[2]}${m[3]}`;
}
// 老闆 12-04：有人把「上傳到」選成某一天的資料夾（1151103），之後每天的資料夾都被建在 1151103 裡面。
// 上層若是日期資料夾就往上一層；若是別的月份資料夾（115年11月監看紀錄、11511），改用同一層這個月的那個（沒有就建）。
export const isDayFolderName=name=>/^\d{7}$/.test(String(name??'').trim());
export function monthFolderName(name,day){
 const n=String(name??'').trim(),d=rocDayName(day),y=d.slice(0,3),m=d.slice(3,5);
 let r=n.match(/^(\d{3})(\d{2})$/);
 if(r)return r[1]===y&&r[2]===m?null:y+m;
 r=n.match(/^(\d{3})年(\d{1,2})月(.*)$/);
 if(!r)return null;
 if(Number(r[1])===Number(y)&&Number(r[2])===Number(m))return null;
 return `${y}年${Number(m)}月${r[3]}`;
}
async function folderInfo(id){return api(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?fields=id,name,parents&supportsAllDrives=true`);}
async function ensureNamedFolder(parentId,name){
 const found=(await listSubfolders(parentId)).find(f=>f.name===name);
 return found??await createFolder(name,parentId);
}
export async function dailyFolderParent(parentId,day){
 if(!parentId)return parentId;
 let folder=await folderInfo(parentId);
 for(let i=0;i<3&&isDayFolderName(folder.name)&&folder.parents?.[0];i++)folder=await folderInfo(folder.parents[0]);
 const month=monthFolderName(folder.name,day);
 if(month&&folder.parents?.[0])return (await ensureNamedFolder(folder.parents[0],month)).id;
 return folder.id;
}
// 老闆 12-04「固定位置」：有 photoRoot 的專案不讓人選資料夾，一律 根資料夾 / 當月 / 當天。
// month 'cn'＝嘉義「115年12月監看紀錄」；'ym'＝核一「11512」。
export function photoMonthName(day,style){
 const d=rocDayName(day),y=d.slice(0,3),m=d.slice(3,5);
 return style==='ym'?y+m:`${y}年${Number(m)}月監看紀錄`;
}
export const fixedPhotoPath=(root,day)=>[root.name,photoMonthName(day,root.month),rocDayName(day)];
export async function ensureFixedDayFolder(root,day){
 const month=await ensureNamedFolder(root.id,photoMonthName(day,root.month));
 return ensureNamedFolder(month.id,rocDayName(day));
}
export async function ensureDailyFolder(parentId,day){
 const folderName=rocDayName(day);
 parentId=await dailyFolderParent(parentId,day);
 const existing=await listSubfolders(parentId);
 const found=existing.find(f=>f.name===folderName);
 if(found)return found;
 return await createFolder(folderName,parentId);
}

export async function verifyFolder(id){
 try{
  const file=await api(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?fields=id,mimeType,name,capabilities(canAddChildren)&supportsAllDrives=true`);
  if(file.mimeType!==FOLDER)throw new DriveError('input','指定的 ID 不是資料夾。');
  if(file.capabilities?.canAddChildren!==true)throw new DriveError('api','沒有權限在此資料夾新增文件。');
  return file;
 }catch(e){if(e.kind==='api'&&/回報 (403|404)/.test(e.message))throw new DriveError('api','無法存取此資料夾（403/404）。請確認目前 Google 帳號擁有資料夾的編輯權限，並已允許 App 存取 Google Drive。');throw e;}
}
// Metadata part, then the bytes as contentType (Drive converts when meta.mimeType differs).
async function uploadMultipart(meta,blob,contentType,fields){
 const boundary=`fieldPhotoNotebook_${crypto.randomUUID().replaceAll('-','')}`;
 const body=new Blob([`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: ${contentType}\r\n\r\n`,blob,`\r\n--${boundary}--\r\n`]);
 return api(`https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=${fields}&supportsAllDrives=true`,{
  method:'POST',headers:{'Content-Type':`multipart/related; boundary=${boundary}`},body
 });
}
// Keeps the file as-is (a .docx stays Word, not converted); permissions are inherited from the folder.
export async function uploadFile(blob,name,folderId,mime=blob.type||'application/octet-stream'){
 if(!blob)throw new DriveError('input','缺少要上傳的檔案');
 if(!folderId)throw new DriveError('input','請先選擇雲端資料夾。');
 await verifyFolder(folderId);
 const file=await uploadMultipart({name,mimeType:mime,parents:[folderId]},blob,mime,'id,webViewLink');
 if(!file.id)throw new DriveError('api','Drive 上傳未確認成功；請檢查 Drive。');
 return {id:file.id,webViewLink:file.webViewLink||`https://drive.google.com/file/d/${encodeURIComponent(file.id)}/view`};
}
export function validateGoogleDocName(value){
 if(typeof value!=='string'||!value.trim())throw new DriveError('input','請輸入獨立文件名稱。');
 const name=value.trim();
 if(name.length>128||/[\u0000-\u001f\u007f]/u.test(name))throw new DriveError('input','文件名稱請使用 128 字元內的單行文字，不可包含控制字元。');
 return name;
}
export async function uploadDayDoc(day,docBlob,folderId=null,{name:customName}={}){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day))throw new DriveError('input','工作日格式無效。');
 const name=customName===undefined?`施工監看紀錄-${rocDayName(day)}`:validateGoogleDocName(customName);
 if(folderId)await verifyFolder(folderId);
 const meta={name,mimeType:GOOGLE_DOC};if(folderId)meta.parents=[folderId];
 const file=await uploadMultipart(meta,docBlob,DOCX,'id,name,mimeType,webViewLink,parents');
 if(!file.id||file.mimeType!==GOOGLE_DOC)throw new DriveError('api','Drive 未確認轉換成原生 Google Doc；請先檢查 Drive，避免重複上傳。');
 return {...file,webViewLink:file.webViewLink||`https://docs.google.com/document/d/${encodeURIComponent(file.id)}/edit`};
}

// stem replaces the day_number_uuid part (e.g. a drilling hole number); the extension always follows the MIME type.
export function formatPhotoFileName(photo,stem=''){
 const day=photo.workDay||'unknown-day';
 const num=Number.isSafeInteger(photo.photoNumber)?String(photo.photoNumber).padStart(3,'0'):'000';
 const uuidPart=(photo.id||'').split('-')[0]||crypto.randomUUID().slice(0,8);
 const ext=photo.mime==='image/png'?'.png':photo.mime==='image/webp'?'.webp':'.jpg';
 return `${stem||`${day}_${num}_${uuidPart}`}${ext}`;
}

export async function uploadOriginalPhoto(photo,blob,folderId=null,fileName=formatPhotoFileName(photo)){
 if(!blob)throw new DriveError('input','缺少原始影像檔案');
 if(folderId)await verifyFolder(folderId);
 const meta={
  name:fileName,
  mimeType:photo.mime||blob.type||'image/jpeg',
  appProperties:{
   photoId:photo.id,
   workDay:photo.workDay||'',
   photoNumber:String(photo.photoNumber||'')
  }
 };
 if(folderId)meta.parents=[folderId];
 const res=await uploadMultipart(meta,blob,meta.mimeType,'id,name,mimeType,webViewLink,parents');
 if(!res.id)throw new DriveError('api','Drive 上傳未確認成功；請檢查 Drive。');
 return res;
}

// 試算表（監看標本清冊）：沿用同一個 drive 授權，Sheets API 接受 drive 權限範圍。值一律 RAW，避免「1151204-03」被當成數字或日期。
const SHEETS='https://sheets.googleapis.com/v4/spreadsheets/';
export async function readSheet(id,range){const r=await api(`${SHEETS}${encodeURIComponent(id)}/values/${encodeURIComponent(range)}`);return r.values??[];}
export async function appendSheetRows(id,values){return api(`${SHEETS}${encodeURIComponent(id)}/values/A1:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,{method:'POST',headers:{'Content-Type':'application/json; charset=UTF-8'},body:JSON.stringify({values})});}
export async function updateSheet(id,data){return api(`${SHEETS}${encodeURIComponent(id)}/values:batchUpdate`,{method:'POST',headers:{'Content-Type':'application/json; charset=UTF-8'},body:JSON.stringify({valueInputOption:'RAW',data})});}

async function docsApi(url,options={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),60000);
 try{return await api(url,{...options,signal:controller.signal});}finally{clearTimeout(timer);}
}
export async function readGoogleDocument(id){
 if(!/^[\w-]{10,}$/.test(id||''))throw new DriveError('input','Google 文件 ID 無效。');
 return docsApi(`https://docs.googleapis.com/v1/documents/${encodeURIComponent(id)}?includeTabsContent=true`);
}
export async function inspectMaster(value){
 const id=parseDriveId(value);if(!id)throw new DriveError('input','請貼上 Google 文件副本網址。');
 const file=await api(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?supportsAllDrives=true&fields=id,name,mimeType,parents,capabilities(canEdit)`);
 if(file.mimeType!==GOOGLE_DOC)throw new DriveError('input','這仍是 Word 或其他檔案。請使用原生 Google 文件副本，不會修改原 Word 母檔。');
 if(file.capabilities?.canEdit!==true)throw new DriveError('api','目前 Google 帳號沒有此文件的編輯權限。');
 const document=await readGoogleDocument(id),tabs=documentTabs(document);
 if(!tabs.length)throw new DriveError('api','Google 未回傳可操作的文件分頁。');
 return {file,document,tabs:tabs.map(t=>({id:t.id,title:t.title}))};
}
export async function appendMonitoringRecord({masterId,tabId,sourceId,day,recordDate=day,fingerprint,rowLayout,replace=false,onProgress=()=>{},onJournal}){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!/^[a-f0-9]{64}$/.test(fingerprint))throw new DriveError('input','追加識別資料無效。');
 if(typeof onJournal!=='function')throw new DriveError('input','追加操作必須能保存本機操作紀錄。');
 if(masterId===sourceId)throw new DriveError('input','當日文件不可與母檔相同。');
 const checked=await inspectMaster(masterId),before=checked.document;
 selectedTab(before,tabId);
 const source=await readGoogleDocument(sourceId),plan=dailyTablePlan(source,{rowLayout});
 if(sourceMonitoringDate(source)!==parseMonitoringDate(recordDate))throw new DriveError('input','來源文件日期與本次監看日期不同，未寫入母表；請先核對保留的來源文件。');
 const suffix=`${day}_${fingerprint}`,pending=`fpn_pending_${suffix}`,done=`fpn_done_${suffix}`;
 if(namedMarker(before,tabId,pending)||namedMarker(before,tabId,done))throw new DriveError('duplicate','母檔已有相同內容的追加標記。請開啟文件核對，不會重複追加。');
 const heading=masterHeadingTemplate(before,tabId);
 const placement=chronologicalPlacement(before,tabId,recordDate,{replace}),anchor=placement.anchor,headingText=heading?.text||`\n監看紀錄 ${placement.date}\n`;
 let current=before;
 const write=async(phase,requests,table=null)=>{
  if(typeof current.revisionId!=='string'||!current.revisionId)throw new DriveError('api','缺少目前母表版本，停止，未送出後續寫入。');
  assertRecordInsertion(requests,tabId,{placement,headingText,table,plan});
  if(current!==before)verifyInsertionProtected(before,current,tabId,placement);
  // Persist BEFORE sending. A lost response may already have committed; never auto-retry.
  onJournal({phase,masterId,tabId,sourceId,day,recordDate:placement.date,fingerprint});onProgress(phase);
  await docsApi(`https://docs.googleapis.com/v1/documents/${encodeURIComponent(masterId)}:batchUpdate`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({requests,writeControl:{requiredRevisionId:current.revisionId}})});
  current=await readGoogleDocument(masterId);verifyInsertionProtected(before,current,tabId,placement);
 };
 await write('建立追加表格',structureRequests(anchor,tabId,placement.date,pending,plan.rows.length,heading,placement));
 let table=insertedRecordTable(before,current,tabId,placement),merges=mergeRequests(table,tabId,plan);
 if(merges.length){await write('合併新表格儲存格',merges,table);table=insertedRecordTable(before,current,tabId,placement);}
 await write('填入文字與照片',contentRequests(table,tabId,plan,done,anchor,placement.date,heading),table);
 if(!namedMarker(current,tabId,done))throw new DriveError('api','追加完成標記未確認；請核對母檔，不會自動重試。');
 const expectedHeading=(heading?.text||`\n監看紀錄 ${placement.date}\n`).slice(1);
 if(headingRangeText(current,tabId,anchor+1,anchor+1+expectedHeading.length)!==expectedHeading)throw new DriveError('api','新增標題讀回不符，請核對副本；不自動重試。');
 const insertedNode=insertedRecordTable(before,current,tabId,placement),result={...insertedNode.table,startIndex:insertedNode.startIndex};
 let expectedText='',actualText='',expectedImages=0,actualImages=0;
 for(const row of plan.rows)for(const cell of row){expectedText+=cell.segments.filter(s=>s.kind==='text').map(s=>s.text).join('')+'\n';expectedImages+=cell.segments.filter(s=>s.kind==='image').length;}
 for(const [i,row] of result.tableRows.entries())for(const {cell} of logicalTableCells(row,plan.columns,plan.rows[i].map(c=>c.span)))for(const node of cell.content)for(const e of node.paragraph?.elements||[]){actualText+=e.textRun?.content||'';if(e.inlineObjectElement)actualImages++;}
 if(expectedText!==actualText||expectedImages!==actualImages)throw new DriveError('api','新增文字或照片數量核對不符，請檢查母檔；未刪除任何內容。');
 onJournal({phase:'verified',masterId,tabId,sourceId,day,recordDate:placement.date,fingerprint});
 let replaced=false;
 if(placement.replacing){
  // The new record is already written and verified. Only now is the OLD record of the same date removed,
  // in one guarded range, and read back. A failure here leaves both records (never none); no auto-retry.
  const extent=replacedRecordExtent(current,tabId,placement.date,result.startIndex),requests=replaceRecordRequests(extent,tabId);
  assertRecordDeletion(requests,tabId,extent);
  if(typeof current.revisionId!=='string'||!current.revisionId)throw new DriveError('api','缺少目前母表版本，未刪除舊紀錄。');
  onJournal({phase:'replace-deleting',masterId,tabId,sourceId,day,recordDate:placement.date,fingerprint});onProgress('刪除同日舊紀錄');
  await docsApi(`https://docs.googleapis.com/v1/documents/${encodeURIComponent(masterId)}:batchUpdate`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({requests,writeControl:{requiredRevisionId:current.revisionId}})});
  const afterDelete=await readGoogleDocument(masterId);verifyRecordRemoved(current,afterDelete,tabId,extent);
  onJournal({phase:'replaced',masterId,tabId,sourceId,day,recordDate:placement.date,fingerprint});replaced=true;
 }
 return {replaced,name:checked.file.name,webViewLink:`https://docs.google.com/document/d/${encodeURIComponent(masterId)}/edit`,images:actualImages,rows:result.tableRows.length};
}


// ── 備份到雲端硬碟：分段上傳（Drive resumable upload），斷線時問伺服器收到哪裡再接著送 ──
export const UPLOAD_CHUNK=8*1024*1024; // Drive wants multiples of 256 KiB.
const receivedUpTo=response=>{const m=/bytes=0-(\d+)/.exec(response.headers.get('Range')||'');return m?Number(m[1])+1:null;};
// send(url,init) is fetch with the token added. A 308 is Drive's "keep going"; it may hide its Range header from the page,
// and then the chunk just sent is taken as received. Network failures and 5xx ask where to resume, a few times, with a pause.
export async function sendResumable(session,blob,{send,chunkSize=UPLOAD_CHUNK,onProgress=()=>{},retries=4,wait=ms=>new Promise(r=>setTimeout(r,ms))}){
 const total=blob.size;let offset=0,failures=0;
 const finish=async response=>{try{return await response.json();}catch{throw new DriveError('api','Drive 沒有回報上傳結果；請到雲端硬碟檢查檔案。');}};
 const recover=async(error)=>{
  if(++failures>retries)throw error;await wait(1000*2**(failures-1));
  let response;try{response=await send(session,{method:'PUT',headers:{'Content-Range':`bytes */${total}`}});}catch{return;} // still offline: the next loop retries
  if(response.status===200||response.status===201)return finish(response);
  if(response.status===308){offset=receivedUpTo(response)??0;return;}
  if(response.status===404||response.status===410)throw new DriveError('api','上傳中斷太久，雲端已放棄這次上傳；請再按一次備份。');
 };
 onProgress(0,total);
 while(true){
  const end=Math.min(offset+chunkSize,total);let response;
  try{response=await send(session,{method:'PUT',headers:{'Content-Range':total?`bytes ${offset}-${end-1}/${total}`:'bytes */0'},body:blob.slice(offset,end)});}
  catch{const done=await recover(new DriveError('network','網路中斷，備份沒有傳完；請在網路穩定時再按一次。'));if(done)return done;continue;}
  if(response.status===200||response.status===201){onProgress(total,total);return finish(response);}
  if(response.status===308){offset=receivedUpTo(response)??end;failures=0;onProgress(offset,total);continue;}
  if(response.status>=500||response.status===429){const done=await recover(new DriveError('api',`Google 暫時無法接收（${response.status}），備份沒有傳完；請稍後再按一次。`));if(done)return done;continue;}
  if(response.status===401){token=null;expiresAt=0;throw new DriveError('auth','Google 授權已過期，請重新登入後再備份。');}
  throw new DriveError('api',`Google 拒絕這次上傳（${response.status}）。`);
 }
}
// The finished file must have exactly the bytes sent: anything else is reported, never called a backup.
export async function uploadBackup(blob,name,folderId,{onProgress}={}){
 if(!folderId)throw new DriveError('input','請先選擇備份的雲端資料夾。');
 await verifyFolder(folderId);const access=await authorize();
 const send=async(url,init)=>fetch(url,{...init,headers:{...init.headers,Authorization:`Bearer ${access}`}});
 let start;
 try{start=await send('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields=id,name,size,webViewLink',{method:'POST',headers:{'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':'application/x-tar','X-Upload-Content-Length':String(blob.size)},body:JSON.stringify({name,mimeType:'application/x-tar',parents:[folderId]})});}
 catch{throw new DriveError('network','網路未回應，備份還沒開始上傳；請檢查連線後再按一次。');}
 if(start.status===401){token=null;expiresAt=0;throw new DriveError('auth','Google 授權已過期，請重新登入後再備份。');}
 const session=start.ok&&start.headers.get('Location');if(!session)throw new DriveError('api',`Google 沒有開始這次上傳（${start.status}）。`);
 const file=await sendResumable(session,blob,{send,onProgress});
 if(!file?.id||Number(file.size)!==blob.size)throw new DriveError('api',`雲端檔案大小和備份不符（${file?.size??'未知'}／${blob.size} bytes），這次不算備份完成；請再按一次。`);
 return {id:file.id,name:file.name||name,webViewLink:file.webViewLink||`https://drive.google.com/file/d/${encodeURIComponent(file.id)}/view`};
}

// ── 增量雲端備份（R97）：照片一張一個檔，appProperties 記 photoId 與 sha256；雲端已有的不再傳 ──
export const BACKUP_PHOTO_FOLDER='備份照片';
const BACKUP_TAG='fieldNotebookBackup';
const transient=e=>e instanceof DriveError&&(e.kind==='network'||e.kind==='api'&&/回報 (429|5\d\d)/.test(e.message));
// Network drops and Google's 429/5xx get a few more tries with a growing pause; everything else stops at once.
export async function retrying(fn,{retries=3,wait=ms=>new Promise(r=>setTimeout(r,ms))}={}){
 for(let n=0;;n++){try{return await fn();}catch(e){if(n>=retries||!transient(e))throw e;await wait(1000*2**n);}}
}
async function listAll(params){
 const files=[],seen=new Set();let pageToken;
 do{
  const p=new URLSearchParams({...params,supportsAllDrives:'true',includeItemsFromAllDrives:'true'});if(pageToken)p.set('pageToken',pageToken);
  const data=await retrying(()=>api(`https://www.googleapis.com/drive/v3/files?${p}`));
  files.push(...(data.files||[]));pageToken=data.nextPageToken;
  if(pageToken&&seen.has(pageToken))throw new DriveError('api','Drive 分頁回應重複，請重新讀取。');
  if(pageToken)seen.add(pageToken);
 }while(pageToken);
 return files;
}
const checkId=id=>{if(!/^[\w-]+$/.test(id||''))throw new DriveError('input','資料夾或檔案 ID 格式無效。');return id;};
export async function ensureBackupPhotoFolder(folderId){await verifyFolder(checkId(folderId));return ensureNamedFolder(folderId,BACKUP_PHOTO_FOLDER);}
// photoId:sha256 -> {id,size}. Google's own sha256Checksum wins over the label we wrote; a file whose bytes no longer
// match its label is left out, so that photo is sent again.
export async function listBackupPhotos(photoFolderId){
 const files=await listAll({q:`'${checkId(photoFolderId)}' in parents and trashed = false`,fields:'nextPageToken,files(id,size,sha256Checksum,appProperties)',pageSize:'1000'});
 const have=new Map();
 for(const f of files){
  const {photoId,sha256}=f.appProperties||{};
  if(!photoId||!/^[a-f0-9]{64}$/.test(sha256||'')||f.sha256Checksum&&f.sha256Checksum!==sha256)continue;
  have.set(`${photoId}:${sha256}`,{id:f.id,size:Number(f.size)});
 }
 return have;
}
export async function uploadBackupPhoto(blob,{name,photoId,sha256,mime},photoFolderId){
 const type=mime||blob.type||'image/jpeg';
 const file=await retrying(()=>uploadMultipart({name,mimeType:type,parents:[photoFolderId],appProperties:{photoId,sha256}},blob,type,'id,size,sha256Checksum'));
 if(!file.id||Number(file.size)!==blob.size||file.sha256Checksum&&file.sha256Checksum!==sha256)throw new DriveError('api',`照片 ${name} 傳上去後核對不符，這次不算備份完成；請再按一次。`);
 return {id:file.id};
}
// Written last: a backup shows up in the restore list only once every photo it names is on Drive.
export async function uploadBackupManifest(manifest,name,folderId){
 const blob=new Blob([JSON.stringify(manifest)],{type:'application/json'});
 const file=await retrying(()=>uploadMultipart({name,mimeType:'application/json',parents:[checkId(folderId)],appProperties:{[BACKUP_TAG]:'1'}},blob,'application/json','id,name,size,webViewLink'));
 if(!file.id||Number(file.size)!==blob.size)throw new DriveError('api','備份清單傳上去後大小不符，這次不算備份完成；請再按一次。');
 return file;
}
export const listBackupManifests=folderId=>listAll({q:`'${checkId(folderId)}' in parents and appProperties has { key='${BACKUP_TAG}' and value='1' } and trashed = false`,fields:'nextPageToken,files(id,name,createdTime)',orderBy:'createdTime desc',pageSize:'100'});
async function download(id){
 const access=await authorize();let response;
 try{response=await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(checkId(id))}?alt=media&supportsAllDrives=true`,{headers:{Authorization:`Bearer ${access}`}});}
 catch{throw new DriveError('network','網路中斷，雲端備份沒有下載完；請在網路穩定時再試。');}
 if(response.status===401){token=null;expiresAt=0;throw new DriveError('auth','Google 授權已過期，請重新登入後再還原。');}
 if(!response.ok)throw new DriveError('api',`Google API 回報 ${response.status}：雲端備份的檔案讀不到（可能被移到垃圾桶）。`);
 return response.blob();
}
export const downloadBackupPhoto=id=>retrying(()=>download(id));
export async function downloadBackupManifest(id){
 const blob=await retrying(()=>download(id));
 try{return JSON.parse(await blob.text());}catch{throw new DriveError('api','雲端備份清單無法讀取。');}
}
