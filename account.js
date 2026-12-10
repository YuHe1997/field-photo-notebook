// Account sign-in for organization membership & entitlement checks.
// ID tokens live strictly in memory (never in localStorage, IndexedDB, cookies, URLs, or logs).
// Never touches Drive OAuth access tokens.
import {CLIENT_ID,loadGoogleGsi} from './drive.js';

export const API_BASE='https://field-api.withyuhe.com';
export const ACCOUNT_CACHE_KEY='field-account-v1';
export const ACTIVE_ORG_KEY='field-account-active-org';
export const REQUEST_TIMEOUT_MS=10000;
export {CLIENT_ID};

const VALID_STATUSES=new Set(['active','grace','expired','none']);

function defaultStorage(){
 try{
  if(typeof window!=='undefined'&&window.localStorage)return window.localStorage;
  const desc=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  if(desc&&'value' in desc)return desc.value??null;
  return null;
 }catch{return null;}
}
function safeGet(storage,key){
 try{return storage?.getItem?.(key)??null;}catch{return null;}
}
function safeSet(storage,key,value){
 try{storage?.setItem?.(key,value);}catch{}
}
function safeRemove(storage,key){
 try{storage?.removeItem?.(key);}catch{}
}

function normalizeEntitlement(raw){
 const status=VALID_STATUSES.has(raw?.status)?raw.status:'none';
 const mode=raw?.mode==='full'?'full':'read-only';
 const paidUntil=typeof raw?.paidUntil==='string'&&raw.paidUntil?raw.paidUntil:null;
 const graceUntil=typeof raw?.graceUntil==='string'&&raw.graceUntil?raw.graceUntil:null;
 return {status,paidUntil,graceUntil,mode};
}
function normalizeOrg(raw){
 if(!raw||typeof raw!=='object')return null;
 const id=typeof raw.id==='string'?raw.id.trim():'';
 if(!id)return null;
 return {
  id,
  name:typeof raw.name==='string'&&raw.name.trim()?raw.name.trim():id,
  role:typeof raw.role==='string'&&raw.role.trim()?raw.role.trim():'member',
  entitlement:normalizeEntitlement(raw.entitlement)
 };
}
function normalizeCache(raw){
 if(!raw||typeof raw!=='object')return null;
 const email=typeof raw.email==='string'?raw.email.trim():'';
 if(!email)return null;
 const orgs=Array.isArray(raw.orgs)?raw.orgs.map(normalizeOrg).filter(Boolean):[];
 const checkedAt=typeof raw.checkedAt==='string'&&Number.isFinite(Date.parse(raw.checkedAt))?raw.checkedAt:null;
 return {email,orgs,checkedAt};
}
function cloneCache(cache){
 if(!cache)return null;
 return {
  email:cache.email,
  checkedAt:cache.checkedAt,
  orgs:cache.orgs.map(o=>({...o,entitlement:{...o.entitlement}}))
 };
}

export function formatCheckedAt(value){
 if(!value)return '';
 const date=value instanceof Date?value:new Date(value);
 if(!Number.isFinite(date.getTime()))return '';
 const pad=n=>String(n).padStart(2,'0');
 return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function shortOrgName(name){
 const text=String(name??'').trim();
 if(!text)return '';
 const stripped=text.replace(/[（(][^）)]*[）)]\s*$/,'').trim();
 return stripped||text;
}

export function emailPrefix(email){
 const text=String(email??'').trim();
 if(!text)return '';
 const at=text.indexOf('@');
 return at>0?text.slice(0,at):text;
}

export function accountButtonLabel(state){
 if(!state?.account)return '登入';
 if(state.activeOrg?.name)return shortOrgName(state.activeOrg.name);
 return emailPrefix(state.account.email)||'帳號';
}

export function roleLabel(role){
 if(role==='owner')return '負責人';
 if(role==='admin')return '管理者';
 if(role==='member')return '成員';
 return String(role||'成員');
}

export function formatEntitlement(entitlement){
 const e=normalizeEntitlement(entitlement);
 const modeLabel=e.mode==='full'?'完整':'唯讀';
 if(e.status==='active'){
  const until=e.paidUntil?`（到期日：${e.paidUntil}）`:'';
  return {modeLabel,statusLabel:'使用中',text:`${modeLabel}${until}`};
 }
 if(e.status==='grace'){
  const dates=[e.paidUntil?`到期日：${e.paidUntil}`:'',e.graceUntil?`寬限至：${e.graceUntil}`:''].filter(Boolean).join('，');
  return {modeLabel,statusLabel:'寬限中',text:`${modeLabel}・寬限中${dates?`（${dates}）`:''}`};
 }
 if(e.status==='expired'){
  const until=e.paidUntil?`（已於 ${e.paidUntil} 到期）`:'（已到期）';
  return {modeLabel,statusLabel:'已到期',text:`${modeLabel}${until}`};
 }
 return {modeLabel,statusLabel:'未啟用',text:`${modeLabel}（尚未啟用訂閱）`};
}

export function createAccount({
 apiBase=API_BASE,
 clientId=CLIENT_ID,
 timeoutMs=REQUEST_TIMEOUT_MS,
 fetch:fetchImpl,
 storage:storageImpl,
 loadGsi:loadGsiImpl=loadGoogleGsi,
 getGoogleId:getGoogleIdImpl=()=>globalThis.google?.accounts?.id??null,
 now:nowImpl=()=>Date.now()
}={}){
 const getStorage=()=>storageImpl!==undefined?storageImpl:defaultStorage();
 const getFetch=()=>fetchImpl||globalThis.fetch;

 // ID token lives strictly in this closure; never persisted or returned.
 let idToken=null;
 let cache=null;
 let activeOrgId=null;
 let status='signed-out';
 let offline=false;
 let needsReauth=false;
 let lastError='';
 let generation=0;
 let authGeneration=0;
 const listeners=new Set();

 function resolveActiveOrg(orgs,{persist=false}={}){
  const storage=getStorage();
  if(!Array.isArray(orgs)||!orgs.length){
   activeOrgId=null;
   if(persist)safeRemove(storage,ACTIVE_ORG_KEY);
   return null;
  }
  if(orgs.length===1){
   activeOrgId=orgs[0].id;
   if(persist)safeSet(storage,ACTIVE_ORG_KEY,activeOrgId);
   return activeOrgId;
  }
  const saved=safeGet(storage,ACTIVE_ORG_KEY)||activeOrgId;
  if(saved&&orgs.some(o=>o.id===saved)){
   activeOrgId=saved;
   if(persist)safeSet(storage,ACTIVE_ORG_KEY,activeOrgId);
   return activeOrgId;
  }
  activeOrgId=orgs[0].id;
  if(persist)safeSet(storage,ACTIVE_ORG_KEY,activeOrgId);
  return activeOrgId;
 }

 function loadFromCache(){
  const storage=getStorage();
  const raw=safeGet(storage,ACCOUNT_CACHE_KEY);
  if(!raw){
   cache=null;activeOrgId=null;status='signed-out';offline=false;needsReauth=false;lastError='';
   return;
  }
  try{
   const parsed=normalizeCache(JSON.parse(raw));
   if(!parsed){
    cache=null;activeOrgId=null;status='signed-out';offline=false;needsReauth=false;lastError='';
    return;
   }
   cache=parsed;
   resolveActiveOrg(cache.orgs,{persist:false});
   status='cached';offline=false;needsReauth=false;lastError='';
  }catch{
   cache=null;activeOrgId=null;status='signed-out';offline=false;needsReauth=false;lastError='';
  }
 }

 function snapshot(){
  const account=cloneCache(cache);
  const activeOrg=account?.orgs.find(o=>o.id===activeOrgId)||null;
  const checkedAtText=account?.checkedAt?formatCheckedAt(account.checkedAt):'';
  const offlineMessage=offline
   ?(checkedAtText?`離線，上次確認：${checkedAtText}`:'離線，尚無本機確認紀錄。')
   :'';
  return {
   status,
   signedIn:!!account,
   offline,
   needsReauth,
   hasToken:!!idToken,
   account,
   activeOrg,
   activeOrgId:activeOrg?.id??null,
   checkedAtText,
   offlineMessage,
   error:lastError
  };
 }

 function notify(){
  const state=snapshot();
  for(const fn of listeners){try{fn(state);}catch{}}
  return state;
 }

 async function fetchMe(token,expectedAuthGen=authGeneration){
  const gen=++generation;
  const fetchFn=getFetch();
  if(typeof fetchFn!=='function'){
   if(expectedAuthGen!==authGeneration)return snapshot();
   status='offline';offline=true;needsReauth=false;
   lastError=cache?.checkedAt?`離線，上次確認：${formatCheckedAt(cache.checkedAt)}`:'目前無法連線確認帳號。';
   return notify();
  }
  const controller=typeof AbortController==='function'?new AbortController():null;
  let timer;
  try{
   const req=Promise.resolve().then(()=>fetchFn(`${apiBase}/v1/me`,{
    method:'GET',
    headers:{Authorization:`Bearer ${token}`},
    ...(controller?{signal:controller.signal}:{})
   }));
   req.catch(()=>{});
   const response=await Promise.race([
    req,
    new Promise((_,reject)=>{
     timer=setTimeout(()=>{
      controller?.abort();
      reject(Object.assign(new Error('timeout'),{name:'AbortError'}));
     },timeoutMs);
    })
   ]);
   if(gen!==generation||expectedAuthGen!==authGeneration)return snapshot();
   if(response.status===401){
    idToken=null;
    status='needs-reauth';offline=false;needsReauth=true;
    lastError='登入已過期，需要重新登入。';
    return notify();
   }
   if(!response.ok){
    status='offline';offline=true;needsReauth=false;
    lastError=cache?.checkedAt
     ?`離線，上次確認：${formatCheckedAt(cache.checkedAt)}`
     :`無法確認帳號（HTTP ${response.status}），請稍後再試。`;
    return notify();
   }
   let data;
   try{data=await response.json();}catch{data=null;}
   if(gen!==generation||expectedAuthGen!==authGeneration)return snapshot();
   const nextCache=normalizeCache({
    email:data?.email,
    orgs:data?.orgs,
    checkedAt:new Date(nowImpl()).toISOString()
   });
   if(!nextCache){
    status='offline';offline=true;needsReauth=false;
    lastError=cache?.checkedAt
     ?`離線，上次確認：${formatCheckedAt(cache.checkedAt)}`
     :'伺服器回應格式異常，請稍後再試。';
    return notify();
   }
   cache=nextCache;
   safeSet(getStorage(),ACCOUNT_CACHE_KEY,JSON.stringify(cache));
   resolveActiveOrg(cache.orgs,{persist:true});
   status='authenticated';offline=false;needsReauth=false;lastError='';
   return notify();
  }catch{
   if(gen!==generation||expectedAuthGen!==authGeneration)return snapshot();
   status='offline';offline=true;needsReauth=false;
   lastError=cache?.checkedAt?`離線，上次確認：${formatCheckedAt(cache.checkedAt)}`:'目前離線，無法連線確認帳號。';
   return notify();
  }finally{
   clearTimeout(timer);
  }
 }

 async function handleCredential(credential,expectedAuthGen){
  if(expectedAuthGen!==undefined&&expectedAuthGen!==authGeneration)return snapshot();
  const value=typeof credential==='string'?credential.trim():'';
  if(!value){
   idToken=null;
   status='needs-reauth';offline=false;needsReauth=true;
   lastError='未取得有效的 Google 登入憑證，請再試一次。';
   return notify();
  }
  const activeAuthGen=expectedAuthGen!==undefined?expectedAuthGen:authGeneration;
  idToken=value;
  return fetchMe(idToken,activeAuthGen);
 }

 async function refreshAccount(){
  if(!idToken){
   status='needs-reauth';offline=false;needsReauth=true;
   lastError='請點下方 Google 登入以重新確認組織權限。';
   return notify();
  }
  return fetchMe(idToken,authGeneration);
 }

 function setActiveOrg(orgId){
  if(!cache||!cache.orgs.some(o=>o.id===orgId))return snapshot();
  activeOrgId=orgId;
  safeSet(getStorage(),ACTIVE_ORG_KEY,orgId);
  return notify();
 }

 async function renderSignInButton(container,buttonOptions={}){
  if(!container)throw new Error('缺少 Google 登入按鈕容器。');
  const attemptGen=++authGeneration;
  const accounts=await loadGsiImpl();
  if(attemptGen!==authGeneration)return false;
  const googleId=accounts?.id||getGoogleIdImpl();
  if(!googleId||typeof googleId.initialize!=='function'||typeof googleId.renderButton!=='function'){
   throw new Error('Google 登入元件未能載入。');
  }
  googleId.initialize({
   client_id:clientId,
   callback:response=>{
    if(attemptGen!==authGeneration)return;
    handleCredential(response?.credential,attemptGen).catch(()=>{});
   },
   auto_select:false
  });
  if('innerHTML' in container)container.innerHTML='';
  googleId.renderButton(container,{
   type:'standard',
   theme:'outline',
   size:'large',
   text:'signin_with',
   shape:'pill',
   locale:'zh-TW',
   ...buttonOptions
  });
  return true;
 }

 function signOut(){
  authGeneration++;
  generation++;
  idToken=null;
  cache=null;
  activeOrgId=null;
  status='signed-out';
  offline=false;
  needsReauth=false;
  lastError='';
  const storage=getStorage();
  safeRemove(storage,ACCOUNT_CACHE_KEY);
  safeRemove(storage,ACTIVE_ORG_KEY);
  try{getGoogleIdImpl()?.disableAutoSelect?.();}catch{}
  return notify();
 }

 function subscribe(fn){
  listeners.add(fn);
  return ()=>listeners.delete(fn);
 }

 loadFromCache();

 return {
  getState:snapshot,
  hasIdToken:()=>!!idToken,
  handleCredential,
  refreshAccount,
  setActiveOrg,
  renderSignInButton,
  signOut,
  subscribe,
  reloadCache:()=>{loadFromCache();return notify();}
 };
}

let defaultAccount=null;
const shared=()=>defaultAccount||(defaultAccount=createAccount());
export const getAccountState=()=>shared().getState();
export const hasIdToken=()=>shared().hasIdToken();
export const handleCredential=credential=>shared().handleCredential(credential);
export const refreshAccount=()=>shared().refreshAccount();
export const setActiveOrg=orgId=>shared().setActiveOrg(orgId);
export const renderSignInButton=(container,options)=>shared().renderSignInButton(container,options);
export const signOut=()=>shared().signOut();
export const subscribeAccount=fn=>shared().subscribe(fn);
export const reloadAccountCache=()=>shared().reloadCache();
