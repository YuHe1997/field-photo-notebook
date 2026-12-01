// Finds a newer App build that the service worker has already downloaded and verified, so the App can offer it.
export const CHECK_INTERVAL=30*60*1000;

export function releaseOf(cache){
 const match=/^field-photo-notebook-shell-v(\d+)(?:-[a-f0-9]{16})?$/.exec(cache||'');
 return match?Number(match[1]):null;
}

export const versionLabel=cache=>releaseOf(cache)===null?'版本確認中':`Release ${releaseOf(cache)}`;

// A waiting build is only an update when it is a strictly newer release than the one running now.
export function newerRelease(waitingCache,currentCache){
 const next=releaseOf(waitingCache),now=releaseOf(currentCache);
 return next!==null&&(now===null||next>now)?next:null;
}

export const dueForCheck=(lastCheck,now,interval=CHECK_INTERVAL)=>!lastCheck||now-lastCheck>=interval;

export function updatePageUrl(release,base){
 const url=new URL('./update.html',base);url.searchParams.set('release',String(release));url.searchParams.set('auto','1');return url.href;
}

export function askBuild(worker,timeout=700){
 if(!worker)return Promise.resolve(null);
 return new Promise(resolve=>{
  const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();resolve(null);},timeout);
  channel.port1.onmessage=event=>{clearTimeout(timer);channel.port1.close();resolve(event.data?.cache||null);};
  try{worker.postMessage({type:'GET_BUILD'},[channel.port2]);}catch{clearTimeout(timer);channel.port1.close();resolve(null);}
 });
}

// Waits for an install in progress to settle; the worker verifies every shell file before it becomes "installed".
function settled(worker,timeout){
 if(!worker||worker.state!=='installing')return Promise.resolve();
 return new Promise(resolve=>{
  const done=()=>{if(worker.state!=='installing'){clearTimeout(timer);worker.removeEventListener('statechange',done);resolve();}};
  const timer=setTimeout(()=>{worker.removeEventListener('statechange',done);resolve();},timeout);
  worker.addEventListener('statechange',done);
 });
}

// Returns {current, release} where release is the newer waiting release or null.
export async function checkForUpdate(registration,controller,{fetchNew=true,timeout=45000}={}){
 if(fetchNew)await registration.update();
 await settled(registration.installing,timeout);
 const [current,waiting]=await Promise.all([askBuild(controller),askBuild(registration.waiting)]);
 return {current,release:newerRelease(waiting,current)};
}
