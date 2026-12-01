// Hand a finished file to the phone's share sheet (LINE, Google Drive, Files) when the browser allows it.
// Otherwise the person chooses: upload to the project's Drive folder and share the link, or download.
export const DOCX_TYPE='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
export const DOWNLOAD_HINT='已下載到手機的「下載」資料夾，可從檔案 App 分享到 LINE 或雲端硬碟。';
export const LINK_NOTE='上傳到這個專案設定的雲端資料夾，同事需有這個雲端資料夾的權限。';

export function downloadBlob(blob,name){
 const url=URL.createObjectURL(blob),link=document.createElement('a');
 link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
}

// cloud (optional, injected by the app so this module stays free of Drive code):
//  {missing():'login'|'folder'|null, setup():void, upload(blob,name):Promise<url>}
// Outcomes:
//  'shared' | 'cancelled'
//  'needs-tap'  {share}            share sheet needs a fresh tap after a long preparation
//  'choose'     {viaLink?,download,error?}  file sharing unavailable; both actions run from a tap
//  'downloaded' {hint}
//  'needs-setup'{missing,setup,choice}       not logged in or no folder for the link
//  'upload-failed' {message,choice}
//  'link-shared' {url} | 'link-needs-tap' {url,share} | 'link' {url,copied,error?}
const tapActive=nav=>nav?.userActivation?.isActive===true;
const tapExpired=nav=>!!nav?.userActivation&&!nav.userActivation.isActive;

export async function deliverFile(blob,name,{title=name,nav=globalThis.navigator,download=downloadBlob,cloud=null}={}){
 const file=new File([blob],name,{type:blob.type||DOCX_TYPE});
 const choose=error=>({outcome:'choose',...(error?{error}:{}),
  download:()=>{download(blob,name);return {outcome:'downloaded',hint:DOWNLOAD_HINT};},
  ...(cloud?{viaLink:()=>shareViaLink(blob,name,{title,nav,cloud,choice:choose(error)})}:{})});
 let shareable=false;
 try{shareable=!!nav?.canShare?.({files:[file]});}catch{shareable=false;}
 if(!shareable)return choose();
 // fresh: this call runs inside a tap. A refusal on a fresh tap means the device will not share this file type.
 const share=async fresh=>{
  fresh=fresh||tapActive(nav);
  try{await nav.share({files:[file],title});return {outcome:'shared'};}
  catch(error){
   if(error?.name==='AbortError')return {outcome:'cancelled'};
   if(error?.name==='NotAllowedError'&&!fresh)return {outcome:'needs-tap',share:()=>share(true)};
   return choose(error?.name||'Error');
  }
 };
 return tapExpired(nav)?{outcome:'needs-tap',share:()=>share(true)}:share(false);
}

async function shareViaLink(blob,name,{title,nav,cloud,choice}){
 const missing=cloud.missing();
 if(missing)return {outcome:'needs-setup',missing,setup:cloud.setup,choice};
 let url;
 try{url=await cloud.upload(blob,name);}
 catch(error){return {outcome:'upload-failed',message:error?.message||String(error),choice};}
 return shareLink(url,{title,nav,fresh:false});
}

async function shareLink(url,{title,nav,fresh}){
 const data={title,text:`${title}（Word 檔）`,url};
 let shareable=false;
 try{shareable=!!nav?.canShare?.({url})||!nav?.canShare&&!!nav?.share;}catch{shareable=false;}
 if(shareable){
  if(!fresh&&tapExpired(nav))return {outcome:'link-needs-tap',url,share:()=>shareLink(url,{title,nav,fresh:true})};
  try{await nav.share(data);return {outcome:'link-shared',url};}
  catch(error){
   if(error?.name==='AbortError')return {outcome:'link',url,copied:false};
   if(error?.name==='NotAllowedError'&&!fresh&&!tapActive(nav))return {outcome:'link-needs-tap',url,share:()=>shareLink(url,{title,nav,fresh:true})};
   return {outcome:'link',url,copied:await copyText(nav,url),error:error?.name||'Error'};
  }
 }
 return {outcome:'link',url,copied:await copyText(nav,url)};
}

async function copyText(nav,value){
 try{await nav.clipboard.writeText(value);return true;}catch{return false;}
}

export function deliveryMessage(result,name){
 switch(result.outcome){
  case 'shared':return `已送出「${name}」。`;
  case 'cancelled':return '已取消分享，檔案沒有送出；可以再按一次。';
  case 'needs-tap':return `「${name}」已準備好，請按下方「分享 Word」送出。`;
  case 'choose':return `這支手機的瀏覽器不能直接分享 Word 檔。請選擇怎麼交出「${name}」：`;
  case 'downloaded':return result.hint?`「${name}」${result.hint}`:`已下載「${name}」。`;
  case 'needs-setup':return result.missing==='login'?'請先登入 Google 並選擇資料夾：目前尚未登入 Google。登入後再按「上傳雲端並分享連結」。':'請先登入 Google 並選擇資料夾：這個專案還沒設定雲端資料夾。選好後再按「上傳雲端並分享連結」。';
  case 'upload-failed':return `上傳失敗：${result.message}`;
  case 'link-shared':return `已分享「${name}」的雲端連結。`;
  case 'link-needs-tap':return `「${name}」已上傳到雲端，請按下方「分享連結」送出。`;
  case 'link':return `「${name}」已上傳到雲端。${result.copied?'連結已複製，可貼到 LINE：':'請複製下方連結貼到 LINE：'}`;
 }
 return '';
}

const SETUP_LABEL={login:'登入 Google',folder:'選擇雲端資料夾'};

// Writes the outcome into a status element with the buttons that outcome needs; each button is a fresh tap.
export function showDelivery(status,result,name){
 status.textContent=deliveryMessage(result,name);
 if(result.error){const code=document.createElement('small');code.className='share-error';code.textContent=`（${result.error}）`;status.append(' ',code);}
 const buttons=[];
 const button=(label,run,primary=false)=>{
  const b=document.createElement('button');b.type='button';b.className=primary?'share-again':'share-choice';b.textContent=label;
  b.onclick=async()=>{for(const x of buttons)x.disabled=true;showDelivery(status,await run(),name);};
  buttons.push(b);return b;
 };
 const choices=choice=>{
  if(choice.viaLink)button('上傳雲端並分享連結',()=>{status.textContent=`正在上傳「${name}」到雲端…`;return choice.viaLink();},true);
  button('下載到手機',choice.download);
 };
 if(result.outcome==='needs-tap')button('分享 Word',result.share,true);
 if(result.outcome==='link-needs-tap')button('分享連結',result.share,true);
 if(result.outcome==='needs-setup')buttons.push(Object.assign(document.createElement('button'),{type:'button',className:'share-choice',textContent:SETUP_LABEL[result.missing]||'登入並選擇資料夾',onclick:async()=>{try{await result.setup();}catch(error){status.firstChild.textContent=`登入未完成：${error?.message||error}`;}}}));
 if(result.outcome==='choose')choices(result);
 if(result.outcome==='needs-setup'||result.outcome==='upload-failed')choices(result.choice);
 if(result.outcome==='choose'&&result.viaLink){const note=document.createElement('small');note.className='share-note';note.textContent=LINK_NOTE;status.append(document.createElement('br'),note);}
 if(result.outcome==='link'){
  const link=document.createElement('a');link.href=result.url;link.target='_blank';link.rel='noopener';link.className='share-link';link.textContent=result.url;
  const copy=document.createElement('button');copy.type='button';copy.className='share-choice';copy.textContent='複製連結';
  copy.onclick=async()=>{try{await globalThis.navigator.clipboard.writeText(result.url);copy.textContent='已複製';}catch{copy.textContent='無法自動複製，請長按連結';}};
  status.append(document.createElement('br'),link);buttons.push(copy);
 }
 if(buttons.length){const row=document.createElement('span');row.className='share-buttons';row.append(...buttons);status.append(row);}
}
