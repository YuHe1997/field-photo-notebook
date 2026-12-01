// Hand a finished file to the phone's share sheet (LINE, Google Drive, Files) when the browser allows it, else download it.
export const DOCX_TYPE='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
export const DOWNLOAD_HINT='已下載到手機的「下載」資料夾，可從檔案 App 分享到 LINE 或雲端硬碟。';

export function downloadBlob(blob,name){
 const url=URL.createObjectURL(blob),link=document.createElement('a');
 link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
}

// Outcome: 'shared' | 'cancelled' | 'downloaded' | 'needs-tap' (share sheet needs a fresh tap after a long preparation).
export async function deliverFile(blob,name,{title=name,nav=globalThis.navigator,download=downloadBlob}={}){
 const file=new File([blob],name,{type:blob.type||DOCX_TYPE});
 let shareable=false;
 try{shareable=!!nav?.canShare?.({files:[file]});}catch{shareable=false;}
 if(shareable){
  const share=async()=>{
   try{await nav.share({files:[file],title});return {outcome:'shared'};}
   catch(error){
    if(error?.name==='AbortError')return {outcome:'cancelled'};
    // Share needs a recent tap; a long Word preparation can outlast it.
    if(error?.name==='NotAllowedError')return {outcome:'needs-tap',share};
    download(blob,name);return {outcome:'downloaded',hint:''};
   }
  };
  return nav.userActivation&&!nav.userActivation.isActive?{outcome:'needs-tap',share}:share();
 }
 download(blob,name);
 return {outcome:'downloaded',hint:DOWNLOAD_HINT};
}

export function deliveryMessage(result,name){
 if(result.outcome==='shared')return `已送出「${name}」。`;
 if(result.outcome==='cancelled')return '已取消分享，檔案沒有送出；可以再按一次。';
 if(result.outcome==='needs-tap')return `「${name}」已準備好，請按下方「分享 Word」送出。`;
 return result.hint?`「${name}」${result.hint}`:`已下載「${name}」。`;
}

// Writes the outcome into a status element; a 'needs-tap' outcome gets a button that opens the share sheet.
export function showDelivery(status,result,name){
 status.textContent=deliveryMessage(result,name);
 if(result.outcome!=='needs-tap')return;
 const again=document.createElement('button');again.type='button';again.className='share-again';again.textContent='分享 Word';
 again.onclick=async()=>{again.disabled=true;showDelivery(status,await result.share(),name);};
 status.append(document.createElement('br'),again);
}
