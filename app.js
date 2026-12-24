import * as db from './db.js';
import {journalOf,NUKE1_REMARK,NUKE1_FIELDS,NUKE1_LABELS,emptyNuke1Form,validateNuke1Form,previousNuke1Value,nuke1Date,appendCoordinates} from './nuke1-form.js';
import {getNuke1File,saveNuke1File,removeNuke1File} from './nuke1-store.js';
import {nuke1Docx,nuke1PlacementKey,nuke1Placements,splitNuke1Groups,nuke1SlotOfGroup} from './nuke1-docx.js';
import {emptyShanhuaForm,fillShanhuaFixedDefaults,validateShanhuaForm,rocDate,SHANHUA_ID,recordSheetOf,SHANHUA_CARRY_FIELDS,previousWorkContent,previousShanhuaForm} from './shanhua-form.js';
import {shanhuaDocx} from './shanhua-docx.js';
import {getShanhuaFile,saveShanhuaFile,removeShanhuaFile} from './shanhua-store.js';
import {PROJECTS,PROJECT_KINDS,projectsOfKind,usesGroups,projectTabs,ALL_TABS,DEFAULT_PROJECT,projectOf,projectInfo,projectKey,daysKey,monitoringDraftKey,backupRecord,restoreProjectRecords,numberIdentity} from './projects.js';
import {getHoles,getAllHoles,addHoles,putHole,deleteHole} from './drilling-store.js';
import {newHole,nextFreeHoleNo,layerPending,validateHole,restoreHoles,holeDepth,layerRange,putLayer,removeLayer,parseDepth,choices,recentSoils,previousHole,holesCsv,sortHoles,duplicateHoleNos,colorText,backupMark,parseBackupMark,backupGap,lastWorkedHole,holePhotoIds,holePhotoFileStems,holePosition} from './drilling-form.js';
import {drillingDocx} from './drilling-docx.js';
import {SLOT,SEED_CATEGORIES,firstSlot,insertPhrase} from './drilling-phrases.js';
import {suggestNotes,suggestFact,followDepth,acceptSuggestion,rephrase,detailHints,replaceRange,isTypingFragment} from './drilling-suggest.js';
import {suggestWork,acceptWork,nextBlank,carryOver,previousFilledDay,STRATA_DB,STRATA_SUMMARY_DB} from './nanke-work-suggest.js';
import {factChecklist,acceptHint,insertCoordinates} from './nanke-work-facts.js';
import {drillFactChecklist,layerPresets,layerNoteOptions,phraseUsage,leastUsedFirst,PRESET_WANTS} from './drilling-facts.js';
import {MUNSELL_PAGES,munsellChip,munsellPageOf} from './munsell.js';
import {SUPPORTED_PAGES,ANCHORS,chipQuads,sampleChips,soilBoxMin,soilBoxOk,SOIL_BOX_MESSAGE,soilCells,sampleSoil,matchSoil,insideImage,linearToLab,linearToHex,logEntry,appendLog,parseLog,logStats} from './soil-match.js';
const PROJECT_KEY='field-photo-notebook-project';
let currentProject=(()=>{try{return projectOf({projectId:safeGetLocalStorage()?.getItem(PROJECT_KEY)});}catch{return DEFAULT_PROJECT;}})();
const isNanke=()=>currentProject===DEFAULT_PROJECT;
// Form families: 監看紀錄表 (善化、關廟) and 監看工作日誌 (核一、北港). The UI keeps the first project's names.
const isShanhua=()=>projectInfo(currentProject).monitoringFormat==='shanhua';
const isNuke1=()=>projectInfo(currentProject).monitoringFormat==='nuke1';
const projectSnapshot=s=>({...s,photos:s.photos.filter(p=>projectOf(p)===currentProject),groups:s.groups.filter(g=>projectOf(g)===currentProject)});
import {compareGroups} from './ordering.js';
import * as docsAppendInfo from './docs-append.js';
import {authorize,ensureBackupPhotoFolder,listBackupPhotos,uploadBackupPhoto,uploadBackupManifest,listBackupManifests,downloadBackupManifest,downloadBackupPhoto,hasToken,parseDriveId,uploadDayDoc,validateGoogleDocName,uploadOriginalPhoto,formatPhotoFileName,listSubfolders,listMonitoringDocuments,listSharedDrives,verifyFolder,createFolder,ensureDailyFolder,inspectMaster,appendMonitoringRecord,rocDayName,fixedPhotoPath,ensureFixedDayFolder,uploadFile,readSheet,appendSheetRows,updateSheet,preloadGoogle} from './drive.js';
import {backupIncremental,restoreFromCloud,scopeBackup} from './cloud-backup.js';
import {SPECIMEN_KINDS,specimenRows,claimSpecimens,currentSeq,specimenNumber,rowsOfNumbers,specimenPhotoStem} from './specimen.js';
import {preparePhotoGroups,photoTableDocx,tablePlan,monitoringDocx,monitoringRowLayout,exportJpeg} from './docx.js';
import {
  MON_FIELDS,
  MonitoringDraftManager,
  formatMonDate,
  safeGetLocalStorage
} from './mon-draft.js';
import {
  parseWorkScope,
  normalizeFullwidth,
  synchronizeBothStrata,
  getNextMainNumber,
  getNextChildNumber,
  insertTextAtCaret,
  handleWorkScopeKeyDown
} from './mon-numbering.js';
import {validCrop,normalizeCrop,rotateCrop,cropSummary,compactCoordinates,compactPhotoLines,gpsReading,photoSourceLabel,isNativeCamera,photoCameraBearing,directionLabel,readingAt,validateGroup,move,digest,tar,untar,localDay,validDay,workDayOf,numberedPhoto,numberedGroup,cameraAutoRotation,cameraPreviewRotation,cameraFrameTurn,skyEdgeFromTilt,previewRotation,zoomCapability,snapZoom,cropRect,focusCapabilities,mapPreviewTapToSensor,deriveCameraBearing} from './core.js';
import {WorkPhrasePicker,readPhraseMetadata,photoEngineeringPhrases,readSavedScopePhrases,phraseInsertion} from './work-phrases.js';
import {renderPhotoCanvas} from './photo-render.js';
import {openCropDialog} from './crop-ui.js';
import {DEFAULT_BOARD,validBoard,boardLines} from './photo-board.js';
import {openBoardDialog} from './board-ui.js';
import {deliverFile,showDelivery,DOCX_TYPE} from './share-file.js';
import {checkForUpdate,dueForCheck,updatePageUrl,versionLabel} from './app-update.js';
import {getAccountState,refreshAccount,setActiveOrg,renderSignInButton,signOut,subscribeAccount,accountButtonLabel,roleLabel,formatEntitlement} from './account.js';
import {isHeif,heifToJpeg,jpegName,canDecode,describeFormat} from './heic.js';
import {importFiles,nativeCameraFields,locateOnce} from './photo-import.js';
import {AREA_DATA} from './area-data.js';
import {createAreaMatcher,areaReferenceText} from './area-reference.js';
import {parsePlan,storePlan,readPlan,planStatus,planCounts,findPoint,nearestPoint,distanceTo,directionTo,toTwd97,bearingTo,screenHeading,smoothHeading,turnAngle,turnText,arrived,drillDepth,holeKey,readGnssHeight,splitGnssScan,gnssPoint,isSurveyed,PLAN_FILTERS,holesOffPlan,progressCsv,planByNo,holeSpot} from './drill-plan.js';import {createProgressSync,localStates,readProgress,emptyProgress,normalizeCode,withLive,othersByHole,otherText,inTheWay,collisions,teamLines,clock,TEAMS} from './progress-sync.js';
import {readGnssScreen,warmOcr,closeOcr,storeOcrOffline} from './gnss-ocr.js';
import {createDrillMap} from './drill-map.js';
import {initAutoGrow} from './form-fit.js';
let areaMatcher;try{areaMatcher=createAreaMatcher(AREA_DATA);}catch{areaMatcher=()=>({status:'unavailable',reason:'dataset-invalid',candidates:[],datasetVersion:AREA_DATA?.version});}
const areaReference=p=>{if(!projectInfo(projectOf(p)).areaReference)return null;try{return areaMatcher(p);}catch{return {status:'unavailable',reason:'dataset-invalid',candidates:[]};}};
const $=id=>document.getElementById(id);
const preventCameraPageZoom=e=>{if(document.body.classList.contains('camera-overlay-active'))e.preventDefault();};
for(const type of ['gesturestart','gesturechange','gestureend'])document.addEventListener(type,preventCameraPageZoom,{passive:false});
let overlayErrorText=null;
const say=s=>{
  $('status').textContent=s;
  $('status').hidden=!s;
  if($('cameraOverlay')&&!$('cameraOverlay').hidden){
    overlayErrorText=s;
    if($('cameraOverlayStatus')){$('cameraOverlayStatus').textContent=s;$('cameraOverlayStatus').classList.add('is-notice');}
  }
};
let photos=[],assets=[],groups=[],selected=new Set(),multi=false,edit=null,editBaseline=null,urls={gallery:[],groups:[],order:[],reference:[],nuke1:[],drilling:[],drillingCore:[],drillingSurface:[]},stream=null,watch=null,gps=null,heading=null,deviceTilt=null,sensorState='尚未啟用',active='camera',starting=false,busy=false,rotating=false,cameraSession=0,zoomState=null,focusState=null,lastFocusedElement=null,directionStatus='尚未啟用',gpsStatus='尚未啟用',activeSessionQueue=Promise.resolve(),constraintApplying=false,commitPromise=null,activeStartupSession=0,sessionReady=false;
const text=(tag,s)=>{const e=document.createElement(tag);e.textContent=s;return e;};
async function run(fn){try{await fn();}catch(e){say('操作／儲存失敗：'+e.message+'。資料未宣稱成功，請重試或先備份。');}}
const dayKey=()=>daysKey(currentProject);
const monKey=day=>monitoringDraftKey(day,currentProject);
function readDays(projectId=currentProject){try{const s=safeGetLocalStorage();const d=JSON.parse(s?.getItem(daysKey(projectId))||'{}');return {active:validDay(d.active)?d.active:null,days:Array.isArray(d.days)?d.days.filter(validDay):[]};}catch{return {active:null,days:[]};}}
let dayState=readDays(),activeDay=dayState.active;
let monDisplayedDay=null,daySwitchGeneration=0,dayTransitioning=false,loadGeneration=0;
let photoPhrasePicker=null,scopePhrasePicker=null;
let coordinateAlbum=null,coordinateAlbumGeneration=0,coordinateReturn=null;
function closePhrasePickers(){photoPhrasePicker?.invalidate();scopePhrasePicker?.invalidate();}
function displayedDay(){return monDisplayedDay||$('monForm')?.dataset?.displayedDay||activeDay;}
const previewCache=new Map(),rotations=new Map();
function rememberDay(day){const next={active:day,days:[...new Set([...dayState.days,day])].sort()};try{safeGetLocalStorage()?.setItem(dayKey(),JSON.stringify(next));}catch{}dayState=next;activeDay=day;}
async function load(){const generation=++loadGeneration;await db.ensurePhotoIdentities();const snapshot=await db.snapshot();if(generation!==loadGeneration)return;({photos,assets,groups}=projectSnapshot(snapshot));groups.sort(compareGroups);photos.sort((a,b)=>photoTime(a)-photoTime(b)||(a.photoNumber??0)-(b.photoNumber??0)||a.id.localeCompare(b.id));if(!activeDay)rememberDay(photos.length?workDayOf(photos.at(-1)):localDay());if(!monDisplayedDay)monDisplayedDay=activeDay;if($('monForm')&&monDisplayedDay)$('monForm').dataset.displayedDay=monDisplayedDay;render();}
const photoTime=p=>p.buttonPressedAt??p.capturedAt??p.importedAt??0;
const photoLabel=p=>p?numberedPhoto(p):'照片未取得';
const groupTitle=ids=>numberedGroup(ids,photos);
const dayPhotos=()=>photos.filter(p=>workDayOf(p)===activeDay);
const groupInDay=g=>g.workDay===activeDay||g.photoIds.some(id=>photos.some(p=>p.id===id&&workDayOf(p)===activeDay));
function releaseImages(pool){urls[pool].forEach(URL.revokeObjectURL);urls[pool]=[];}
// 字牌上的字跟著孔走：孔號改了，已貼的字牌一起改。沒有孔的照片不畫。
function withBoard(p){
 if(!p||!validBoard(p.board))return p;
 const hole=drillingHoles.find(h=>holePhotoIds(h).includes(p.id)),head=projectInfo(projectOf(p)).boardHead;
 return hole&&head?{...p,boardLines:boardLines(head,hole.holeNo)}:p;
}
function photoImage(id,pool,source={assets,photos}){const a=source.assets.find(a=>a.id===id),p=withBoard(source.photos.find(p=>p.id===id));if(!a)return text('p','原始影像未取得');const im=document.createElement('img');im.loading='lazy';im.alt=photoLabel(p);const key=`${id}:${p.displayRotation??'auto'}:${validCrop(p.crop)?[p.crop.x,p.crop.y,p.crop.w].join(','):'full'}:${p.boardLines?[p.board.x,p.board.y,p.board.size,...p.boardLines].join(','):''}`;if(previewCache.has(key)){im.src=previewCache.get(key);im.dataset.previewReady='true';im.dataset.rotation=p.displayRotation??rotations.get(id)??0;return im;}im.onerror=()=>{im.dataset.previewReady='true';im.dataset.previewError='true';im.alt=photoLabel(p)+'（原圖無法解碼，未刪除）';$('repairPhotos').hidden=false;};im.src=URL.createObjectURL(a.original);urls[pool].push(im.src);im.onload=()=>{im.onload=null;try{const {canvas:c,rotation:r}=renderPhotoCanvas(im,p,{maxSide:960});rotations.set(id,r);const result=c.toDataURL('image/jpeg',.9);if(previewCache.size>=60)previewCache.delete(previewCache.keys().next().value);previewCache.set(key,result);if(im.isConnected)im.src=result;im.dataset.rotation=r;im.dataset.previewReady='true';}catch{im.dataset.previewReady='true';say('此照片無法產生旋轉預覽；原圖仍保留。');}};return im;}
function photoAreaInfo(p,{collapsed=false}={}){
  if(!projectInfo(projectOf(p)).areaReference)return document.createDocumentFragment();
  const result=areaReference(p),box=text('div','');box.className='photo-area-reference';
  const reference=text('p',areaReferenceText(result));
  if(collapsed){const fold=text('details','');fold.className='area-summary-details';fold.append(text('summary','區域參考'),reference);box.append(fold);}else box.append(reference);
  const details=text('details','');details.append(text('summary','區域判讀依據（暫定）'));
  details.append(text('p',`區界版本：${result.datasetVersion||'未取得'}。依照片已保存定位及目前版本回算，換版後提示可能改變；不改原始 GPS。`));
  if(result.accuracyM!==null&&Number.isFinite(result.accuracyM))details.append(text('p',`GPS 回報精度：約 ${Math.ceil(result.accuracyM)} m；暫採圖界緩衝 ${result.mapBufferM} m。兩者均非總誤差保證。`));
  if(result.candidates?.length)details.append(text('p',result.candidates.map(c=>`${c.name}：${c.inside?'座標在標註內':`距標註邊緣約 ${Math.ceil(c.distanceM)} m`}`).join('；')));
  details.append(text('p','圖名、區界與套圖位置仍待確認。GPS 是拍攝者位置，不代表照片中的工程或被攝物位置；不自動填寫工程描述。'));
  box.append(details);return box;
}
function photoInfo(p){
  const box=text('div','');
  box.className='photo-info';
  for(const line of compactPhotoLines(p,0).slice(1))box.append(text('p',line));
  box.append(photoAreaInfo(p,{collapsed:true}));
  if(p?.heading?.degrees!==undefined||p?.cameraBearing!==undefined||p?.cameraBearingEvidence){
    const details=text('details','');
    details.className='camera-direction-details';
    details.append(text('summary','裝置羅盤參考'));
    if(p?.heading?.degrees!==undefined&&p?.heading?.degrees!==null){
      details.append(text('span',`裝置羅盤原始讀值：${p.heading.degrees.toFixed(1)}° `));
    }
    const bearing=photoCameraBearing(p);
    if(bearing.degrees!==null){
      details.append(text('span',`鏡頭朝向估計：${bearing.label}（${bearing.degrees.toFixed(1)}°，${bearing.method==='recorded'?(p.cameraBearingEvidence||'推估'):bearing.method}；需驗證）`));
    }else if(p?.cameraBearing===null&&p?.cameraBearingEvidence){
      details.append(text('span',`鏡頭朝向：未確認（${p.cameraBearingEvidence}）`));
    }
    box.append(details);
  }
  return box;
}
function editorValue(){return edit?JSON.stringify({photoIds:edit.photoIds,engineering:$('engineering').value,nuke1Slot:isNuke1()?$('nuke1Slot')?.value:undefined}):null;}
function editorDirty(){return !!edit&&editorValue()!==editBaseline;}
function canDiscardEditor(){return !editorDirty()||confirm('記事尚未儲存，確定放棄這次編輯？');}
window.addEventListener('beforeunload',e=>{if(editorDirty()||pending.length||busy||rotating||monDraftManager.hasAnyUnsaved()){e.preventDefault();e.returnValue='';}});
function isolateBackground(inert){
  const bgEls=[
    $('cameraGuide'),
    document.querySelector('header'),
    document.querySelector('nav'),
    $('status'),
    $('globalRetry'),
    $('photos'),
    $('groups'),
    $('monitoring'),
    $('editor')
  ];
  if($('camera')){
    bgEls.push(...$('camera').querySelectorAll(':scope > button, :scope > div:not(#cameraOverlay), :scope > p:not(#sensor)'));
  }
  for(const el of bgEls){
    if(el){
      if(inert)el.setAttribute('inert','');
      else el.removeAttribute('inert');
    }
  }
}
function stop(){
  cameraSession++;
  activeStartupSession=0;
  sessionReady=false;
  starting=false;
  activeSessionQueue=Promise.resolve();
  constraintApplying=false;
  overlayErrorText=null;
  isolateBackground(false);
  stream?.getTracks().forEach(t=>t.stop());
  stream=null;
  $('video').srcObject=null;
  if(watch!==null)navigator.geolocation.clearWatch(watch);
  watch=null;gps=null;heading=null;deviceTilt=null;
  zoomState?.cancelFrame?.();zoomState=null;
  focusState=null;
  if($('focusReticle'))$('focusReticle').hidden=true;
  if($('focusStatus'))$('focusStatus').textContent='';
  if($('cameraOverlayStatus'))$('cameraOverlayStatus').textContent='';
  if($('cameraOverlay'))$('cameraOverlay').hidden=true;
  leaveCameraFullscreen();lastLayoutKey='';frameKey='';previewRot=0;skyEdge=null;
  document.body.classList.remove('camera-overlay-active');
  directionStatus=gpsStatus='已停止';
  window.removeEventListener('deviceorientation',onOrientation);
  window.removeEventListener('deviceorientationabsolute',onOrientation);
  sensorState='感測已停止';
  zoomUI();sensors();
}
async function closeCamera(){
  // Leave full screen first: the browser will not move focus to the page while the overlay is still the full-screen element.
  await exitFullscreenAndWait();
  stop();tab('photos');
  const returnBtn=$('multi')||document.querySelector('[data-tab="photos"]');
  if(returnBtn?.focus){try{returnBtn.focus();}catch{}}
  if(pending.length){
    try{await commitPending();}
    catch(err){
      say('相機已關閉，但有 '+pending.length+' 張照片尚未完成儲存：'+err.message+'。照片保留於待存清單，請點「重試未完成照片儲存」。');
      updateRetryUI();
    }
  }
}
// Shown in 資訊: lets a real-phone test tell which way the platform delivers the camera picture.
function orientationDiagnostics(){
  const v=$('video'),sky=currentSky(),edge={0:'上緣',90:'右緣',180:'下緣',270:'左緣'};
  if(!v?.videoWidth||!v.videoHeight)return '相機影格未就緒';
  return `影格 ${v.videoWidth}×${v.videoHeight}；視窗${windowPortrait()?'直向':'橫向'}；朝天：${sky===null?'未取得':edge[sky]}；存檔轉 ${uprightRotation()}°；預覽轉 ${previewRot}°；畫面轉 ${frameTurnNow()}°`;
}
function sensors(){
  const now=Date.now(),fresh=heading?now-heading.readingAt<=2000:false;
  const bearing=photoCameraBearing({heading,cameraBearing:heading?.cameraBearing});
  let bearingText;
  if(!fresh){
    bearingText='無法可靠判定（讀值已過期，無即時姿態）';
  }else if(bearing.degrees!==null){
    bearingText=`估計 ${bearing.label}（${bearing.degrees.toFixed(1)}°，需驗證）`;
  }else{
    bearingText=`無法可靠判定${heading?.cameraBearingEvidence?`（${heading.cameraBearingEvidence}）`:''}`;
  }
  $('sensor').textContent=`${sensorState}；GPS 狀態：${gpsStatus}；方向狀態：${directionStatus}；GPS：${gps?`${gps.latitude.toFixed(6)}, ${gps.longitude.toFixed(6)} ±${gps.accuracyM}m；${now-gps.readingAt<=10000?'新鮮':'過期'}；${gps.accuracyM>20?'約略':'精度非保證'}`:'未取得'}；裝置羅盤：${heading?`裝置參考推估：${bearing.label}；${bearing.degrees?.toFixed(1)}°；${heading.quality}；${fresh?'新鮮':'過期'}（僅供參考）`:'未取得絕對方位'}；鏡頭朝向：${bearingText}；轉正診斷：${orientationDiagnostics()}`;
  if($('cameraOverlayStatus')){
    $('cameraOverlayStatus').classList.toggle('is-notice',Boolean(overlayErrorText));
    if(overlayErrorText){
      $('cameraOverlayStatus').textContent=overlayErrorText;
    }else if(starting){
      $('cameraOverlayStatus').textContent='正在啟動相機…';
    }else if(!fresh){
      $('cameraOverlayStatus').textContent=heading?`方向：${bearing.label}（讀值過期，需驗證）`:'等待方位';
    }else if(bearing.degrees!==null){
      $('cameraOverlayStatus').textContent=`鏡頭估計：${bearing.label}（${bearing.degrees.toFixed(1)}°，需驗證）`;
    }else if(heading){
      $('cameraOverlayStatus').textContent='鏡頭方向未確認';
    }else{
      $('cameraOverlayStatus').textContent='等待方位';
    }
  }
}
setInterval(sensors,1000);
if(/iPhone|iPod/.test(navigator.userAgent)&&!standaloneApp()&&$('fullscreenHint'))$('fullscreenHint').hidden=false;
function tab(name){if(name==='editor'&&!edit)return;const shown=projectTabs(currentProject);if(name!=='editor'&&!shown.includes(name))name=shown[0];closeCoordinateAlbum(false);closePhrasePickers();if(name!=='camera')stop();active=name;for(const n of ALL_TABS)$(n).hidden=n!==name;$('editor').hidden=name!=='editor'||!edit;$('editingTab').hidden=true;$('appendToEditor').hidden=$('returnToEditor').hidden=!edit;$('compose').hidden=!!edit;document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===name));if(name==='editor'){renderOrder();$('editor').scrollIntoView({block:'start'});const h=$('editor').querySelector('h2');h.tabIndex=-1;h.focus({preventScroll:true});}if(name==='monitoring'){updateMonUI();if(isNuke1())hydrateNuke1UI();}if(name==='holes')renderDrillingBackup();else stopPlanLocation();if(name==='specimen')renderSpecimen();}
window.tab=tab;
document.querySelectorAll('[data-tab]').forEach(b=>{b.onclick=()=>tab(b.dataset.tab);b.setAttribute('aria-pressed',String(b.dataset.tab===active));});
function currentCamera(session){return session===cameraSession&&active==='camera'&&!document.hidden;}
function beginDirection(session){const E=window.DeviceOrientationEvent;if(!E){directionStatus='不支援方向感測';sensors();return;}directionStatus='等待方向授權';let permission;try{permission=typeof E.requestPermission==='function'?E.requestPermission(true):Promise.resolve('granted');}catch(e){permission=Promise.reject(e);}Promise.resolve(permission).then(result=>{if(!currentCamera(session))return;if(result!=='granted'){directionStatus='方向權限被拒絕';sensors();return;}window.addEventListener('deviceorientation',onOrientation);window.addEventListener('deviceorientationabsolute',onOrientation);directionStatus='已啟用，等待絕對方位讀值';sensors();},e=>{if(currentCamera(session)){directionStatus='方向授權失敗：'+e.message;sensors();}});}
function setCameraDetails(open){
  $('cameraDetails').hidden=!open;
  $('cameraInfo').setAttribute('aria-expanded',String(open));
}
$('cameraInfo').onclick=()=>setCameraDetails($('cameraDetails').hidden);
$('cameraDetailsClose').onclick=()=>{setCameraDetails(false);$('cameraInfo').focus({preventScroll:true});};
// The picture the user sees must match the saved photo: turn the preview by the same gravity-based rotation that the
// capture applies, and keep re-measuring so a rotation of the phone (or the browser bars) can never leave it stretched.
let previewRot=0,lastLayoutKey='',frameKey='',skyEdge=null;
// Which phone edge points at the sky; null while there is no fresh sensor reading.
function currentSky(){return deviceTilt&&Date.now()-deviceTilt.readingAt<=2000&&skyEdge!==null?skyEdge:null;}
// Like a camera with buttons, the camera screen stays fixed to the phone. When the system rotates the screen along with the
// phone (landscape window) the whole camera frame is turned back, so every control stays exactly where it was in portrait.
function windowPortrait(){const overlay=$('cameraOverlay');return !overlay||overlay.clientHeight>=overlay.clientWidth;}
function wantedFrameTurn(){
  if(!$('cameraOverlay'))return 0;
  return cameraFrameTurn({skyEdge:currentSky(),screenAngle:screen.orientation?.angle??window.orientation??null,windowPortrait:windowPortrait()});
}
const frameTurnNow=()=>Number($('cameraFrame')?.dataset.turn)||0;
// Degrees clockwise that turn the live picture upright (sky at the top); the shutter saves the photo with this turn.
function uprightRotation(screenAngle=screen.orientation?.angle??window.orientation??null,tilt=null){
  const v=$('video');if(!v?.videoWidth||!v.videoHeight)return 0;
  return cameraAutoRotation({width:v.videoWidth,height:v.videoHeight,screenAngle,beta:tilt?.beta,gamma:tilt?.gamma,skyEdge:currentSky(),windowPortrait:windowPortrait()});
}
// The camera screen is fixed to the phone, but the picture inside it is what the lens sees, the right way up in the world,
// exactly like the saved photo. iPhone already levels the camera picture by itself (it turns wide when the phone is held
// sideways, even with portrait lock); this works out the turn either way from the saved-photo rotation and the sky edge.
function desiredPreviewRotation(){
  const v=$('video');if(!v?.videoWidth||!v.videoHeight)return 0;
  const sky=currentSky();
  if(sky===null){const turn=frameTurnNow();return v.videoWidth>v.videoHeight&&turn?(360-turn)%360:0;}
  return cameraPreviewRotation({captureRotation:uprightRotation(),skyEdge:sky});
}
function updateCameraFrame(){
  const overlay=$('cameraOverlay'),frame=$('cameraFrame');if(!overlay||!frame||overlay.hidden)return;
  const W=overlay.clientWidth,H=overlay.clientHeight;if(!W||!H)return;
  const turn=wantedFrameTurn(),fw=turn?H:W,fh=turn?W:H;
  const key=[W,H,turn].join('x');if(key===frameKey)return;frameKey=key;
  frame.classList.toggle('is-turned',turn!==0);frame.dataset.turn=String(turn);
  frame.style.setProperty('--fw',fw+'px');frame.style.setProperty('--fh',fh+'px');frame.style.setProperty('--fr',turn+'deg');
}
function previewDimensions(){
  updateCameraFrame();
  const v=$('video'),preview=$('cameraPreview'),vp=$('cameraViewport'),rotor=$('cameraRotor');
  if(!v||!preview||!vp)return;
  const vw=v.videoWidth,vh=v.videoHeight;
  if(!vw||!vh)return;
  const rot=desiredPreviewRotation(),turned=rot%180!==0,aspect=turned?vh/vw:vw/vh;
  // Layout size, not the on-screen box: the camera screen itself may be turned.
  const stage={width:preview.offsetWidth,height:preview.offsetHeight};
  if(!stage.width||!stage.height)return;
  const key=[vw,vh,rot,Math.round(stage.width),Math.round(stage.height)].join('x');
  if(key===lastLayoutKey)return;
  lastLayoutKey=key;previewRot=rot;
  preview.style.setProperty('--camera-aspect',aspect);
  vp.style.setProperty('--camera-aspect',aspect);
  let fitW,fitH;
  if(stage.width/stage.height>aspect){fitH=stage.height;fitW=stage.height*aspect;}
  else{fitW=stage.width;fitH=stage.width/aspect;}
  const boxW=Math.floor(fitW),boxH=Math.floor(fitH);
  vp.style.width=boxW+'px';
  vp.style.height=boxH+'px';
  if(rotor){rotor.style.setProperty('--vw',(turned?boxH:boxW)+'px');rotor.style.setProperty('--vh',(turned?boxW:boxH)+'px');rotor.style.setProperty('--rot',rot+'deg');}
}
// iOS often fires no video "resize" when the phone is turned: also poll while the camera is open.
setInterval(()=>{if(!$('cameraOverlay').hidden)previewDimensions();},350);
for(const type of ['resize','orientationchange'])window.addEventListener(type,()=>{lastLayoutKey='';previewDimensions();setTimeout(()=>{lastLayoutKey='';previewDimensions();},350);});
window.visualViewport?.addEventListener('resize',()=>{lastLayoutKey='';previewDimensions();});
screen.orientation?.addEventListener?.('change',()=>{lastLayoutKey='';previewDimensions();setTimeout(()=>{lastLayoutKey='';previewDimensions();},350);});
// A tap lands on the turned picture; the camera wants coordinates in its own (unturned) frame.
function unrotatePoint(x,y,rot){return rot===90?{x:y,y:1-x}:rot===180?{x:1-x,y:1-y}:rot===270?{x:1-y,y:x}:{x,y};}
// Real full screen where the browser allows it (Android Chrome, iPad); portrait lock where the OS allows it.
// iPhone Safari offers neither: there the "add to Home Screen" app is the only way to lose the address bar.
function lockPortrait(){try{screen.orientation?.lock?.('portrait')?.catch?.(()=>{});}catch{}}
let fullscreenWanted=false;
function enterCameraFullscreen(){
  const el=$('cameraOverlay'),request=el.requestFullscreen||el.webkitRequestFullscreen;
  fullscreenWanted=true;
  if(request&&!document.fullscreenElement&&!document.webkitFullscreenElement){
    try{
      const p=request.call(el,{navigationUI:'hide'});
      // The request is asynchronous: if the camera was refused/closed meanwhile, do not stay stuck in full screen.
      p?.then?.(()=>{if(fullscreenWanted)lockPortrait();else leaveCameraFullscreen();},()=>{});p?.catch?.(()=>{});
    }catch{}
  }
  lockPortrait();
}
function leaveCameraFullscreen(){
  fullscreenWanted=false;
  try{if(document.fullscreenElement||document.webkitFullscreenElement){const p=(document.exitFullscreen||document.webkitExitFullscreen).call(document);p?.catch?.(()=>{});}}catch{}
  try{screen.orientation?.unlock?.();}catch{}
}
async function exitFullscreenAndWait(){
  if(!(document.fullscreenElement||document.webkitFullscreenElement))return;
  try{await Promise.race([(document.exitFullscreen||document.webkitExitFullscreen).call(document),new Promise(r=>setTimeout(r,500))]);}catch{}
}
function standaloneApp(){return navigator.standalone===true||!!window.matchMedia?.('(display-mode: standalone)').matches;}
if(window.ResizeObserver&&$('cameraPreview')){new ResizeObserver(previewDimensions).observe($('cameraPreview'));}
$('video').addEventListener('loadedmetadata',previewDimensions);$('video').addEventListener('resize',previewDimensions);
function queueTrackConstraint(session,op){
  if(!currentCamera(session))return Promise.resolve();
  constraintApplying=true;zoomUI();
  activeSessionQueue=activeSessionQueue.catch(()=>{}).then(async()=>{
    if(!currentCamera(session))return;
    const track=stream?.getVideoTracks()[0];
    if(!track||track.readyState==='ended')return;
    await op(track);
  }).finally(()=>{
    if(session===cameraSession){constraintApplying=false;zoomUI();}
  });
  return activeSessionQueue;
}
function zoomUI(){const z=zoomState,disabled=!z||z.applying||constraintApplying||busy;for(const id of ['zoom','zoomIn','zoomOut'])$(id).disabled=disabled;$('zoom').disabled=!z||busy;$('start').disabled=starting||busy;$('shutter').disabled=!stream||starting||busy||!sessionReady||!!z?.applying||constraintApplying||z?.factor===null||z?.frameReady===false;if(!z){$('zoomValue').textContent='開啟相機後可縮放';$('zoomNote').textContent='支援時使用鏡頭 API；否則使用數位裁切，畫質會降低。';$('video').style.transform='none';return;}$('zoom').min=z.range.min;$('zoom').max=z.range.max;$('zoom').step=z.range.step;$('zoom').value=z.requested??z.factor??z.range.min;$('zoomValue').textContent=z.applying||constraintApplying?'正在套用縮放…':z.factor===null?'倍率未確認，請重新開啟':`${Number(z.factor.toFixed(2))}×`;$('zoomNote').textContent=z.mode==='camera-api'?'鏡頭 API 縮放（不保證光學）；變焦拍攝保存目前影格 JPEG，解析度依手機。':'數位裁切（非光學）：預覽與新照片一同裁切，放大越多解析度越低。';$('video').style.transform=z.mode==='browser-digital-crop'?`scale(${z.factor})`:'none';if(z.factor===null)for(const id of ['zoom','zoomIn','zoomOut'])$(id).disabled=true;}
function initZoom(track,session,settings){let cap=null;try{cap=track.getCapabilities?.();}catch{}const range=zoomCapability(cap,settings.zoom);zoomState={track,session,mode:range?'camera-api':'browser-digital-crop',range:range??{min:1,max:4,step:.1},factor:range?settings.zoom:1,applying:false,requested:null,frameReady:true};previewDimensions();zoomUI();}
function nextZoomFrame(z){const v=$('video');return new Promise((resolve,reject)=>{let frame,tick,timer,finished=false;const done=error=>{if(finished)return;finished=true;clearTimeout(timer);if(frame!==undefined)v.cancelVideoFrameCallback?.(frame);if(tick!==undefined)cancelAnimationFrame(tick);z.cancelFrame=null;error?reject(error):resolve();};z.cancelFrame=()=>done(Error('相機已停止'));timer=setTimeout(()=>done(Error('縮放後影格未更新，請重試或重新開啟')),4000);if(v.requestVideoFrameCallback)frame=v.requestVideoFrameCallback(()=>done());else{const before=v.currentTime;const check=()=>{if(v.currentTime>before)done();else tick=requestAnimationFrame(check);};tick=requestAnimationFrame(check);}});}
async function requestZoom(value){
  const z=zoomState;if(!z||busy||z.factor===null)return;
  z.requested=snapZoom(value,z.range);if(z.applying)return;
  z.applying=true;zoomUI();
  try{
    while(z.requested!==null&&zoomState===z&&currentCamera(z.session)){
      const next=z.requested;z.requested=null;
      if(z.mode==='camera-api'){
        await queueTrackConstraint(z.session,async track=>{
          await track.applyConstraints({advanced:[{zoom:next}]});
          if(zoomState!==z||!currentCamera(z.session))return;
          const actual=track.getSettings().zoom;
          if(!Number.isFinite(actual)||actual<z.range.min||actual>z.range.max){
            z.factor=null;throw Error('手機未回報可確認的倍率');
          }
          z.factor=actual;z.frameReady=false;
          await nextZoomFrame(z);
          if(zoomState!==z||!currentCamera(z.session))return;
          z.frameReady=true;
          if(Math.abs(actual-next)>Math.max(1e-6,z.range.step/2))throw Error('手機未套用要求倍率，顯示仍以實際讀值為準');
        });
      }else{
        z.factor=next;
        $('video').style.transform=`scale(${z.factor})`;
      }
    }
  }catch(e){
    if(zoomState===z&&currentCamera(z.session)){
      if(z.mode==='camera-api'){
        try{
          const actual=z.track.getSettings().zoom;
          const valid=Number.isFinite(actual)&&actual>=z.range.min&&actual<=z.range.max;
          if(!valid||actual!==z.factor)z.frameReady=false;
          z.factor=valid?actual:null;
        }catch{z.factor=null;z.frameReady=false;}
      }
      z.requested=null;say('縮放未成功：'+e.message+'；未宣稱已放大，可重新開啟相機。');
    }
  }finally{z.applying=false;if(zoomState===z)zoomUI();}
}
$('zoom').oninput=()=>run(()=>requestZoom(Number($('zoom').value)));$('zoomIn').onclick=()=>run(()=>requestZoom((zoomState?.factor??1)+Math.max(zoomState?.range.step??.1,.5)));$('zoomOut').onclick=()=>run(()=>requestZoom((zoomState?.factor??1)-Math.max(zoomState?.range.step??.1,.5)));
$('start').onclick=()=>run(async()=>{
  if(starting||busy||active!=='camera')return;
  stop();
  const session=cameraSession;
  starting=true;
  activeStartupSession=session;
  sessionReady=false;
  zoomUI();
  let acquired=null;
  try{
    if(!isSecureContext)throw Error('相機需要 HTTPS 或 localhost');
    // Synchronously open overlay and isolate background during user click gesture before any await!
    if($('cameraOverlay')){$('cameraOverlay').hidden=false;setCameraDetails(false);}
    document.body.classList.add('camera-overlay-active');
    frameKey='';updateCameraFrame();
    isolateBackground(true);
    overlayErrorText=null;
    if($('cameraOverlayStatus'))$('cameraOverlayStatus').textContent='正在啟動相機…';
    $('cameraClose').focus();
    // iOS needs requestPermission directly inside this click, before any await.
    beginDirection(session);
    // Full screen consumes the click's activation, so it must come AFTER the (iOS) sensor permission request.
    enterCameraFullscreen();
    acquired=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},aspectRatio:{ideal:4/3},width:{ideal:1600},height:{ideal:1200}},audio:false});
    if(!currentCamera(session)){acquired.getTracks().forEach(t=>t.stop());return;}
    stream=acquired;$('video').srcObject=acquired;
    await $('video').play();
    if(!currentCamera(session)){acquired.getTracks().forEach(t=>t.stop());return;}
    previewDimensions();
    const track=acquired.getVideoTracks()[0],settings=track.getSettings();
    sensorState='實際鏡頭：'+(settings.facingMode||'未知');initZoom(track,session,settings);initFocus(track,session);
    gpsStatus=navigator.geolocation?'等待定位授權／讀值':'不支援定位';
    if(navigator.geolocation)watch=navigator.geolocation.watchPosition(p=>{
      if(!currentCamera(session))return;const reading=gpsReading(p);
      if(reading){gps=reading;gpsStatus='已取得定位';}sensors();
    },e=>{if(!currentCamera(session))return;gps=null;gpsStatus='定位未取得：'+e.message;sensors();},{enableHighAccuracy:true,maximumAge:0,timeout:15000});sensors();
    sessionReady=true;
    sensors();
    if(!$('shutter').disabled)$('shutter').focus();
  }catch(e){
    acquired?.getTracks().forEach(t=>t.stop());
    if(session===cameraSession){stop();throw e;}
  }finally{
    if(session===activeStartupSession){
      starting=false;
      activeStartupSession=0;
      zoomUI();
    }
  }
});
$('stop').onclick=stop;
if($('cameraClose'))$('cameraClose').onclick=()=>run(closeCamera);
window.addEventListener('keydown',e=>{
  if(active!=='camera'||$('cameraOverlay')?.hidden)return;
  if(e.key==='Escape'){e.preventDefault();run(closeCamera);return;}
  if(e.key==='Tab'){
    const overlay=$('cameraOverlay');
    const focusables=[...overlay.querySelectorAll('button:not(:disabled), input:not(:disabled), [tabindex="0"]')].filter(el=>el.offsetParent!==null);
    if(!focusables.length)return;
    const first=focusables[0],last=focusables[focusables.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});window.addEventListener('pagehide',stop);
function initFocus(track,session){let sup={},cap={};try{sup=navigator.mediaDevices?.getSupportedConstraints?.()??{};}catch{}try{cap=track.getCapabilities?.()??{};}catch{}const caps=focusCapabilities(cap,sup);focusState={track,session,caps,sup,applying:false,pendingTap:null};if($('focusStatus'))$('focusStatus').textContent=caps.summary;}
async function handlePreviewTap(e){
  const fs=focusState;if(!fs||!stream||busy||!currentCamera(fs.session))return;
  const viewport=$('cameraViewport'),video=$('video');if(!viewport||!video||!video.videoWidth)return;
  const vpRect=viewport.getBoundingClientRect(),reticle=$('focusReticle'),status=$('focusStatus');
  // The tap is on the screen; the picture lives in the (possibly turned) camera screen: bring the tap into that frame.
  const turnNow=frameTurnNow(),theta=turnNow*Math.PI/180,dx=e.clientX-(vpRect.left+vpRect.width/2),dy=e.clientY-(vpRect.top+vpRect.height/2);
  const vpW=viewport.offsetWidth,vpH=viewport.offsetHeight,tapX=vpW/2+dx*Math.cos(theta)+dy*Math.sin(theta),tapY=vpH/2-dx*Math.sin(theta)+dy*Math.cos(theta);
  const inVp=tapX>=0&&tapX<=vpW&&tapY>=0&&tapY<=vpH;
  if(!inVp){if(status)status.textContent='點按位置在黑邊（letterbox）區域，請點按鏡頭影像區域';return;}
  const z=zoomState;
  const turned=previewRot%180!==0,mapping=mapPreviewTapToSensor(tapX,tapY,vpW,vpH,turned?video.videoHeight:video.videoWidth,turned?video.videoWidth:video.videoHeight,z?.mode,z?.factor);
  if(!mapping.inBounds){if(status)status.textContent=mapping.reason;return;}
  {const raw=unrotatePoint(mapping.sensorX,mapping.sensorY,previewRot);mapping.sensorX=raw.x;mapping.sensorY=raw.y;}
  if(reticle){reticle.style.left=`${tapX}px`;reticle.style.top=`${tapY}px`;reticle.className='focus-reticle requesting';reticle.hidden=false;}
  if(!fs.caps.canPointFocus){
    if(reticle)reticle.className='focus-reticle unsupported';
    if(status)status.textContent='此裝置不支援點對焦座標，維持自動模式';
    setTimeout(()=>{if(reticle&&focusState===fs)reticle.hidden=true;},1500);
    return;
  }
  fs.pendingTap=mapping;if(fs.applying)return;fs.applying=true;
  try{
    while(fs.pendingTap&&focusState===fs&&currentCamera(fs.session)){
      const next=fs.pendingTap;fs.pendingTap=null;
      if(status)status.textContent='正在要求點對焦…';
      try{
        await queueTrackConstraint(fs.session,async track=>{
          if(!currentCamera(fs.session))return;
          const advanced=[];
          const curZoom=(zoomState?.mode==='camera-api'&&Number.isFinite(zoomState.factor))?zoomState.factor:null;
          if(curZoom)advanced.push({zoom:curZoom});
          if(fs.caps.pointsOfInterest)advanced.push({pointsOfInterest:[{x:next.sensorX,y:next.sensorY}]});
          const reqFocusMode=fs.sup?.focusMode?(fs.caps.focusModes.includes('single-shot')?'single-shot':(fs.caps.focusModes.includes('continuous')?'continuous':null)):null;
          const reqExposureMode=fs.sup?.exposureMode?(fs.caps.exposureModes.includes('continuous')?'continuous':null):null;
          if(reqFocusMode)advanced.push({focusMode:reqFocusMode});
          if(reqExposureMode)advanced.push({exposureMode:reqExposureMode});
          await track.applyConstraints({advanced});
          if(!currentCamera(fs.session))return;
          let s={};try{s=track.getSettings();}catch{}
          if(zoomState?.mode==='camera-api'){
            const reportedZoom=s.zoom;
            const isZoomValid=Number.isFinite(reportedZoom)&&reportedZoom>=(zoomState.range.min-1e-4)&&reportedZoom<=(zoomState.range.max+1e-4);
            if(!isZoomValid){
              zoomState.factor=null;
              zoomState.frameReady=false;
              zoomUI();
            }else{
              zoomState.factor=reportedZoom;
              zoomState.frameReady=false;
              zoomUI();
              await nextZoomFrame(zoomState);
              if(!currentCamera(fs.session))return;
              zoomState.frameReady=true;
              zoomUI();
            }
          }else{
            zoomState.frameReady=false;
            zoomUI();
            await nextZoomFrame(zoomState);
            if(!currentCamera(fs.session))return;
            zoomState.frameReady=true;
            zoomUI();
          }
          const poiReported=Array.isArray(s.pointsOfInterest)&&s.pointsOfInterest.length>0;
          let poiMatched=false;
          if(poiReported){
            const read=s.pointsOfInterest[0];
            poiMatched=Number.isFinite(read?.x)&&Number.isFinite(read?.y)&&Math.abs(read.x-next.sensorX)<=0.05&&Math.abs(read.y-next.sensorY)<=0.05;
          }
          let coordText;
          if(poiMatched){
            coordText='點對焦已送出，裝置回讀座標相符';
          }else if(poiReported){
            coordText='點對焦已送出（裝置回讀座標與請求不符，未確認命中）';
          }else{
            coordText='點對焦已送出（裝置未回讀座標，未確認命中）';
          }
          let modeNotes=[];
          if(reqFocusMode){
            if(!s.focusMode){modeNotes.push('對焦模式未回讀');}
            else if(s.focusMode!==reqFocusMode){modeNotes.push('對焦模式不符');}
            else{modeNotes.push('對焦模式相符');}
          }
          if(reqExposureMode){
            if(!s.exposureMode){modeNotes.push('曝光模式未回讀');}
            else if(s.exposureMode!==reqExposureMode){modeNotes.push('曝光模式不符');}
            else{modeNotes.push('曝光模式相符');}
          }
          const modeStr=modeNotes.length?`（${modeNotes.join('、')}）`:'';
          if(status)status.textContent=coordText+(modeStr?`；${modeStr}`:'');
          if(reticle){
            const allModesConfirmed=!modeNotes.some(n=>n.includes('未')||n.includes('不符'));
            reticle.className=(poiMatched&&allModesConfirmed)?'focus-reticle confirmed':'focus-reticle unconfirmed';
          }
        });
      }catch(err){
        if(!currentCamera(fs.session))return;
        if(status)status.textContent='對焦請求未被接受：'+err.message+'；維持既有模式';
        if(reticle)reticle.className='focus-reticle failed';
      }
    }
  }finally{fs.applying=false;setTimeout(()=>{if(reticle&&focusState===fs)reticle.hidden=true;},2000);}
}
$('cameraPreview').onclick=e=>run(()=>handlePreviewTap(e));
function onOrientation(e){
  let degrees,source;
  const isAbsolute=e.absolute===true||e.type==='deviceorientationabsolute';
  const hasValidAlpha=Number.isFinite(e.alpha);
  const hasAnyReading=hasValidAlpha||Number.isFinite(e.beta)||Number.isFinite(e.gamma);
  if(e.isTrusted&&!hasAnyReading&&!Number.isFinite(e.webkitCompassHeading)){
    if(!heading)directionStatus='等待絕對方位讀值';
    return;
  }
  if(Number.isFinite(e.beta)&&Number.isFinite(e.gamma)){
    deviceTilt={beta:e.beta,gamma:e.gamma,readingAt:Date.now(),screenAngle:screen.orientation?.angle??window.orientation??null};
    skyEdge=skyEdgeFromTilt({beta:e.beta,gamma:e.gamma,previous:skyEdge});
    if(wantedFrameTurn()!==frameTurnNow()||desiredPreviewRotation()!==previewRot)previewDimensions();
  }else if(!e.isTrusted){
    deviceTilt=null;
  }
  if(Number.isFinite(e.webkitCompassHeading)&&e.webkitCompassHeading>=0){
    degrees=e.webkitCompassHeading;source='webkitCompassHeading';
  }else if(isAbsolute&&hasValidAlpha){
    degrees=(360-e.alpha)%360;source='absolute-alpha-device-reference';
  }else if(!isAbsolute&&hasValidAlpha){
    directionStatus='相對旋轉不是絕對羅盤';
    if(heading){
      heading.cameraBearing=null;
      heading.cameraBearingLabel=null;
      heading.cameraBearingAlgorithm=null;
      heading.cameraBearingEvidence='最新感測為相對旋轉，無有效即時姿態';
      heading.cameraTransformEvidence=heading.cameraBearingEvidence;
    }
    sensors();
    return;
  }else{
    directionStatus='方位讀值缺值或非數值';
    if(heading){
      heading.cameraBearing=null;
      heading.cameraBearingLabel=null;
      heading.cameraBearingAlgorithm=null;
      heading.cameraBearingEvidence='最新方位讀值缺值或非數值，無有效即時姿態';
      heading.cameraTransformEvidence=heading.cameraBearingEvidence;
    }
    sensors();
    return;
  }
  directionStatus='已取得裝置參考（需驗證）';
  const track=stream?.getVideoTracks()[0],facing=track?.getSettings().facingMode??'unknown';
  const derived=deriveCameraBearing({alpha:e.alpha,beta:e.beta,gamma:e.gamma,source,absolute:e.absolute===true,accuracy:Number.isFinite(e.webkitCompassAccuracy)?e.webkitCompassAccuracy:null,quality:Number.isFinite(e.webkitCompassAccuracy)&&e.webkitCompassAccuracy<0?'平台回報不可靠':'精度未保證／僅供參考',facingMode:facing,screenAngle:screen.orientation?.angle??window.orientation??null,readingAt:Date.now()});
  if(source==='webkitCompassHeading'&&facing==='environment'){
    const bearing=photoCameraBearing({heading:{degrees,source,beta:e.beta,gamma:e.gamma}});
    const sky=skyEdgeFromTilt({beta:e.beta,gamma:e.gamma});
    Object.assign(derived,{degrees:bearing.degrees,label:bearing.label,algorithm:bearing.method,evidence:`webkitCompassHeading＋朝天邊 ${sky??'未知'}°${sky===null?'（平放／姿態缺值，沿用羅盤）':''}；需驗證`});
  }
  heading={degrees,source,readingAt:Date.now(),timestampMeaning:'瀏覽器收到讀值時間（非硬體時間）',accuracy:Number.isFinite(e.webkitCompassAccuracy)?e.webkitCompassAccuracy:null,quality:Number.isFinite(e.webkitCompassAccuracy)&&e.webkitCompassAccuracy<0?'平台回報不可靠':'精度未保證／僅供參考',northReference:'平台絕對參考；真北／磁北未保證',alpha:e.alpha,beta:e.beta,gamma:e.gamma,screenAngle:screen.orientation?.angle??window.orientation??null,cameraBearing:derived.degrees,cameraBearingLabel:derived.label,cameraBearingAlgorithm:derived.algorithm,cameraBearingEvidence:derived.degrees!==null?derived.evidence:derived.reason,cameraTransformEvidence:derived.degrees!==null?derived.evidence:derived.reason};
  sensors();
}
let pending=[];
function updateRetryUI(){const has=pending.length>0;retry.hidden=!has;const o=$('overlayRetry');if(o)o.hidden=!has;const g=$('globalRetry');if(g)g.hidden=!has;}
async function commitPending(){
  if(commitPromise)return commitPromise;
  commitPromise=(async()=>{
    let lastSavedPhoto=null;
    while(pending.length){
      const item=pending[0];
      say('正在儲存原始影像…');
      try{
        await db.savePhoto(item.photo,item.blob);
        pending.shift();
        lastSavedPhoto=item.photo;
      }catch(err){
        say('儲存原始影像失敗：'+err.message+'；照片保留於待存清單，請點「重試未完成照片儲存」。');
        updateRetryUI();
        throw err;
      }
    }
    await load();
    say('已儲存於本機（未上傳）'+(lastSavedPhoto?.source==='camera'&&projectInfo(projectOf(lastSavedPhoto)).areaReference?'；'+areaReferenceText(areaReference(lastSavedPhoto)):''));
    updateRetryUI();
  })().finally(()=>{commitPromise=null;});
  return commitPromise;
}
const retry=text('button','重試未完成照片儲存');retry.hidden=true;retry.onclick=()=>run(commitPending);$('camera').append(retry);
if($('overlayRetry'))$('overlayRetry').onclick=()=>run(commitPending);
if($('globalRetry'))$('globalRetry').onclick=()=>run(commitPending);
function buttonReading(reading,time,limit){
  const sample=readingAt(reading,time,limit);
  if(!sample)return null;
  const {ageAtShutterMs,...rest}=sample;
  return {...rest,ageAtButtonPressMs:ageAtShutterMs,freshnessReference:'按下拍照按鈕時間；不是曝光時間'};
}
function completionReading(reading,time,limit){
  return reading?{...reading,ageAtAcquisitionCompletedMs:time-reading.readingAt,freshnessAtAcquisitionCompleted:time-reading.readingAt<=limit?'新鮮':'過期'}:null;
}
$('shutter').onclick=()=>run(async()=>{
  if(constraintApplying){await activeSessionQueue.catch(()=>{});}
  if(busy||!stream||zoomState?.applying||zoomState?.factor===null||zoomState?.frameReady===false)return;
  // Timestamp the actual gesture, before any queued storage work.
  const buttonPressedAt=Date.now(),session=cameraSession,track=stream.getVideoTracks()[0],workDay=activeDay,screenAngle=screen.orientation?.angle??window.orientation??null;
  const location=buttonReading(gps,buttonPressedAt,10000),direction=buttonReading(heading,buttonPressedAt,2000);
  const missing=[];if(!location||location.freshness==='過期')missing.push('GPS 未取得或過期');if(!direction||direction.freshness==='過期'||direction.accuracy<0)missing.push('方向未取得、過期或不可靠');if(missing.length&&!confirm(missing.join('；')+'。建議等待讀值／重新開啟。仍要拍照並保存缺值或未確認資料？'))return;
  const z=zoomState,captureSettings=track.getSettings(),reportedZoom=Number.isFinite(captureSettings.zoom)?captureSettings.zoom:null,zoom={mode:z?.mode??'unknown',factor:z?.mode==='camera-api'?reportedZoom:(z?.factor??null),reportedTrackZoom:reportedZoom,meaning:'API 倍率非光學認證；數位倍率為目前影格的中央裁切；曝光時間未知'},useZoomFrame=zoom.factor!==1;
  if(z?.mode==='camera-api'&&!zoomCapability({zoom:z.range},reportedZoom)){z.factor=null;z.frameReady=false;zoomUI();throw Error('拍照時相機未回報有效倍率，請重新開啟');}
  const currentFacing=captureSettings.facingMode??'unknown';
  const isFacingRear=currentFacing==='environment';
  const isDirectionFresh=direction&&direction.freshness==='新鮮';
  const isBearingValid=isDirectionFresh&&isFacingRear&&direction.cameraBearing!==null;
  const cBearing=isBearingValid?direction.cameraBearing:null;
  const cLabel=isBearingValid?direction.cameraBearingLabel:null;
  const cAlg=isBearingValid?direction.cameraBearingAlgorithm:null;
  let cEvidence;
  if(!isFacingRear){
    cEvidence=`目前鏡頭為 ${currentFacing}，僅後鏡頭（environment）支援鏡頭朝向估計`;
  }else if(!direction||!Number.isFinite(direction.readingAt)){
    cEvidence='未取得方位讀值，無即時鏡頭朝向';
  }else if(direction&&direction.cameraBearing===null){
    cEvidence=direction.cameraBearingEvidence||'姿態未提供有效即時方位';
  }else if(!isDirectionFresh){
    cEvidence='方位讀值已過期，無法提供即時鏡頭朝向估計';
  }else{
    cEvidence=direction?.cameraBearingEvidence??null;
  }
  busy=true;zoomUI();overlayErrorText=null;
  try{
    if(pending.length)await commitPending();
    if(session!==cameraSession||track.readyState==='ended')throw Error('相機已停止，請重新開啟後拍攝');
    const acquisitionStartedAt=Date.now();let blob,method,frameCopiedAt=null,outputWidth=null,outputHeight=null;
    const v=$('video'),tilt=buttonReading(deviceTilt,buttonPressedAt,10000)??direction;
    const captureRotation=uprightRotation(screenAngle,tilt);
    // Always save the live picture itself (what the viewfinder shows). ImageCapture.takePhoto is not used: on iPhone it
    // returns a picture fixed to the phone, so a photo taken with the phone sideways came out turned with the phone.
    {
      if(session!==cameraSession||track.readyState==='ended')throw Error('相機已停止，未擷取影像');
      if(!v.videoWidth)throw Error('相機影格尚未就緒');
      const crop=cropRect(v.videoWidth,v.videoHeight,zoom.mode==='browser-digital-crop'?zoom.factor:1),swapped=captureRotation%180!==0,c=document.createElement('canvas');c.width=swapped?crop.height:crop.width;c.height=swapped?crop.width:crop.height;
      const ctx=c.getContext('2d');
      if(captureRotation){ctx.translate(c.width/2,c.height/2);ctx.rotate(captureRotation*Math.PI/180);ctx.drawImage(v,crop.sx,crop.sy,crop.sw,crop.sh,-crop.width/2,-crop.height/2,crop.width,crop.height);}
      else ctx.drawImage(v,crop.sx,crop.sy,crop.sw,crop.sh,0,0,c.width,c.height);
      frameCopiedAt=Date.now();outputWidth=c.width;outputHeight=c.height;
      blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.92));method=useZoomFrame?'變焦瀏覽器影格擷取（數位／API 縮放，非 RAW）':'瀏覽器影格擷取（非 RAW／感光元件原檔）';
    }
    const acquisitionCompletedAt=Date.now();
    if(!blob)throw Error('未取得影像');
    const acquisitionAge=direction?(acquisitionCompletedAt-direction.readingAt):Infinity;
    const isAcquisitionFresh=isBearingValid&&acquisitionAge<=2000;
    const finalBearing=isAcquisitionFresh?cBearing:null;
    const finalLabel=isAcquisitionFresh?cLabel:null;
    const finalAlg=isAcquisitionFresh?cAlg:null;
    let finalEvidence;
    if(!isFacingRear){
      finalEvidence=cEvidence;
    }else if(!direction||!Number.isFinite(direction.readingAt)){
      finalEvidence='未取得方位讀值，無即時鏡頭朝向';
    }else if(direction&&direction.freshness==='過期'){
      finalEvidence='方位讀值於按鈕前已過期，無法提供即時鏡頭朝向估計';
    }else if(direction&&direction.cameraBearing===null){
      finalEvidence=direction.cameraBearingEvidence||'姿態未提供有效即時方位';
    }else if(!isAcquisitionFresh){
      finalEvidence=`影格取得完成時方位已過期（${Math.round(acquisitionAge/1000)} 秒），無即時鏡頭朝向`;
    }else{
      finalEvidence=cEvidence;
    }
    const headingCompleted=completionReading(direction,acquisitionCompletedAt,2000);
    if(headingCompleted){
      headingCompleted.cameraBearing=finalBearing;
      headingCompleted.cameraBearingLabel=finalLabel;
      headingCompleted.cameraBearingAlgorithm=finalAlg;
      headingCompleted.cameraBearingEvidence=finalEvidence;
      headingCompleted.cameraTransformEvidence=finalEvidence;
    }
    const id=crypto.randomUUID();
    pending.push({blob,photo:{id,source:'camera',capturedAt:null,buttonPressedAt,acquisitionStartedAt,acquisitionCompletedAt,frameCopiedAt,
      timingMeaning:'曝光時間未知；按鈕／呼叫開始／Blob 取得／影格複製均為瀏覽器裝置時鐘，非硬體曝光時間',
      importedAt:null,originalName:id+(blob.type==='image/png'?'.png':blob.type==='image/webp'?'.webp':'.jpg'),mime:blob.type,captureMethod:method,
      location:completionReading(location,acquisitionCompletedAt,10000),heading:headingCompleted,
      cameraFacing:currentFacing,cameraBearing:finalBearing,cameraBearingLabel:finalLabel,cameraBearingAlgorithm:finalAlg,cameraBearingEvidence:finalEvidence,cameraTransformEvidence:finalEvidence??'未驗證裝置／螢幕／鏡頭轉換',workDay,projectId:currentProject,screenAngle,zoom,outputWidth,outputHeight,displayRotation:0}});
    await commitPending();
  }finally{busy=false;zoomUI();}
});
// The one gallery save path: project photo number, uploads and TAR backup. Also used for the drilling core photo.
async function importPhotoFiles(files,photoFields){
  if(pending.length)throw Error('請先點「重試未完成照片儲存」，再選取照片。');
  const workDay=activeDay,projectId=currentProject,ids=[];
  busy=true;
  try{
    const result=await importFiles(files,{workDay,photoFields,isHeif,canDecode,heifToJpeg,describeFormat,jpegName,
      newId:()=>crypto.randomUUID(),now:()=>Date.now(),progress:say,
      save:async item=>{
        item.photo.projectId=projectId;
        pending.push(item);
        updateRetryUI();
        await db.savePhoto(item.photo,item.blob);
        pending.shift();
        updateRetryUI();
        ids.push(item.photo.id);
      }});
    await load();
    return {...result,ids};
  }finally{busy=false;updateRetryUI();}
}
$('import').onchange=()=>run(async()=>{
  const files=[...$('import').files];
  if(!files.length)return;
  try{say((await importPhotoFiles(files)).message);}finally{$('import').value='';}
});
$('nativeCamera').onclick=()=>$('nativeCameraInput').click();
$('nativeCameraInput').onchange=()=>run(async()=>{
  const files=[...$('nativeCameraInput').files];
  if(!files.length)return;
  try{
    say('正在取得目前位置…');
    const {reading,problem}=await locateOnce(navigator.geolocation),fields=nativeCameraFields(reading),{message}=await importPhotoFiles(files,fields);
    say(`${message}；手機相機照片${reading?`已記錄拍完回到 App 時的位置（精度約 ${Math.round(reading.accuracyM)} 公尺）`:`未記錄座標（${problem}）`}，無拍攝方向`);
  }finally{$('nativeCameraInput').value='';}
});
// Photos stored before v44 (or mislabeled HEIC) cannot be shown; offer to convert them in place.
$('repairPhotos').onclick=()=>run(async()=>{const bad=[];for(const p of photos){const a=assets.find(a=>a.id===p.id);if(a&&!await canDecode(a.original))bad.push([p,a.original]);}
  if(!bad.length){$('repairPhotos').hidden=true;say('所有照片都能正常顯示');return;}
  if(!confirm(`有 ${bad.length} 張照片無法顯示。要把其中的 HEIC／HEIF 轉成 JPEG 嗎？（轉換後本機改存 JPEG，不保留原檔 EXIF）`))return;
  let fixed=0;const failed=[];for(const [i,[p,blob]] of bad.entries()){say(`正在修復照片（${i+1}／${bad.length}）…`);try{const {blob:jpeg,decoder}=await heifToJpeg(blob);await db.replaceOriginal(p.id,jpeg,{originalName:jpegName(p.originalName),mime:'image/jpeg',convertedFrom:{name:p.originalName,mime:p.mime,size:blob.size,decoder,repairedAt:Date.now()},displayRotation:0,captureMethod:`${p.captureMethod??''}；已修復：HEIC／HEIF 轉為 JPEG（${decoder}）`});for(const k of [...previewCache.keys()])if(k.startsWith(p.id+':'))previewCache.delete(k);fixed++;}catch(e){failed.push(`${photoLabel(p)}（${p.mime||'未標類型'}，${await describeFormat(blob)}）`);}}
  await load();$('repairPhotos').hidden=!failed.length;say(`已修復 ${fixed} 張照片`+(failed.length?`；${failed.length} 張仍無法解碼：${failed.join('、')}`:''));});
function choose(id){if(multi){selected.has(id)?selected.delete(id):selected.add(id);}else selected=selected.has(id)?new Set():new Set([id]);render();}
function render(){renderProjectUI();$('editingTab').hidden=true;$('appendToEditor').hidden=!edit;releaseImages('gallery');releaseImages('groups');$('gallery').replaceChildren();const days=[...new Set([...dayState.days,...photos.map(workDayOf),activeDay])].filter(validDay).sort();$('workDay').replaceChildren();for(const d of days){const o=text('option',`${d}（${photos.filter(p=>workDayOf(p)===d).length} 張）`);o.value=d;$('workDay').append(o);}$('workDay').value=activeDay;const assignedIds=new Set(groups.flatMap(g=>g.photoIds));$('currentDay').replaceChildren(...[activeDay,`拍攝 ${dayPhotos().filter(p=>p.source==='camera'||isNativeCamera(p)).length} 張`,`相簿 ${dayPhotos().filter(p=>p.source==='gallery'&&!isNativeCamera(p)).length} 張`,`待整理 ${dayPhotos().filter(p=>!assignedIds.has(p.id)).length} 張`,`紀錄集 ${groups.filter(groupInDay).length} 組`].map(label=>text('span',label)));for(const id of selected)if(!dayPhotos().some(p=>p.id===id))selected.delete(id);const assigned=new Set(groups.flatMap(g=>g.photoIds));for(const p of dayPhotos().filter(p=>!assigned.has(p.id)||selected.has(p.id))){const card=text('div','');card.className='card';const b=text('button',`${selected.has(p.id)?'已選 · ':''}${photoLabel(p)} · ${photoSourceLabel(p)}${validCrop(p.crop)?' · 已裁切':''}`);b.setAttribute('aria-pressed',selected.has(p.id));b.prepend(photoImage(p.id,'gallery'));let timer,long=false;b.onpointerdown=e=>{if(e.button!==0)return;long=false;timer=setTimeout(()=>{long=true;multi=true;selected.add(p.id);render();},550);};b.onpointerup=b.onpointerleave=b.onpointercancel=()=>clearTimeout(timer);b.onclick=()=>{if(long){long=false;return;}choose(p.id);};const coordinates=text('p',compactCoordinates(p.location));coordinates.className='gallery-coordinates';card.append(b,photoAreaInfo(p,{collapsed:true}),coordinates,text('p',compactPhotoLines(p,0)[3]));$('gallery').append(card);}$('multi').textContent=multi?'結束多選':'選取多張';$('multi').setAttribute('aria-pressed',multi);$('selectionCount').textContent=`已選 ${selected.size} 張；本日待整理 ${dayPhotos().filter(p=>!assigned.has(p.id)).length} 張`;$('appendToEditor').disabled=$('moveSelectedDay').disabled=$('deleteSelected').disabled=$('rotateLeft').disabled=$('rotateRight').disabled=$('compose').disabled=!selected.size;$('cropSelected').disabled=selected.size!==1;$('returnToEditor').hidden=!edit;$('compose').hidden=!!edit;$('groupList').replaceChildren();if(!groups.some(groupInDay))$('groupList').append(text('p','本工作日尚無紀錄集。請到待整理照片選取照片並記事。'));const ordered=groups.filter(groupInDay).sort(compareGroups);$('toggleGroupOrder').disabled=ordered.length<2;$('groupOrderHint').textContent=ordered.length<2?'至少需要 2 組才能調整順序':'即時儲存 · 所有參考與匯出沿用此順序';for(const [index,g] of ordered.entries()){const a=text('article','');a.dataset.groupId=g.id;const orderTools=text('div','');orderTools.className='group-order-controls';orderTools.hidden=!groupOrdering;for(const [label,delta] of [['↑ 上移',-1],['↓ 下移',1]]){const b=text('button',label);b.dataset.direction=String(delta);b.disabled=index+delta<0||index+delta>=ordered.length;b.setAttribute('aria-label',`${groupTitle(g.photoIds)} ${label}`);b.onclick=()=>run(async()=>{await db.saveGroupOrder(activeDay,move(ordered.map(x=>x.id),index,delta),currentProject);await load();say('紀錄集順序已儲存');});orderTools.append(b);}a.append(orderTools,text('h3',`${index+1}. ${groupTitle(g.photoIds)}`),text('p',`${g.photoIds.length} 張 · 更新 ${new Date(g.updatedAt).toLocaleString()}`));const strip=text('div','');strip.className='group-photos';g.photoIds.forEach((id,i)=>{const p=photos.find(p=>p.id===id),figure=text('figure','');figure.append(photoImage(id,'groups'),text('figcaption',compactPhotoLines(p,i)[0]));strip.append(figure);});a.append(strip);const info=text('details','');info.append(text('summary',projectInfo(currentProject).areaReference?'照片資訊與區域判讀':'照片資訊'));g.photoIds.forEach((id,i)=>{const row=text('div','');row.append(text('strong',compactPhotoLines(photos.find(p=>p.id===id),i)[0]),photoInfo(photos.find(p=>p.id===id)));info.append(row);});a.append(info);for(const [label,value] of [['工程描述',g.engineering]]){const note=text('p',`${label}：${value||'未填寫'}`);note.className='note-text';a.append(note);}const e=text('button','編輯／排序照片');e.onclick=()=>openEditor(g);const d=text('button','移除紀錄集（保留原始照片）');d.className='danger';d.onclick=()=>run(async()=>{if(edit?.id===g.id){say('請先關閉或儲存此紀錄集的編輯，再移除。');return;}if(confirm('只移除此紀錄集，原始照片仍保留？')){await db.removeGroup(g.id);await load();say('已移除紀錄集，照片仍保留');}});a.append(e,d);$('groupList').append(a);}if(edit&&active==='editor')renderOrder();}
$('multi').onclick=()=>{multi=!multi;if(!multi)selected=new Set([...selected].slice(0,1));render();};
let groupOrdering=false,editingExisting=false;
$('toggleGroupOrder').onclick=()=>{groupOrdering=!groupOrdering;$('toggleGroupOrder').setAttribute('aria-pressed',String(groupOrdering));render();};
$('returnToEditor').onclick=()=>tab('editor');
function openEditor(g,ids=[...selected]){if(!canDiscardEditor())return;editingExisting=!!g;edit=structuredClone(g||{id:crypto.randomUUID(),title:'',notes:'',engineering:'',photoIds:ids,createdAt:Date.now(),workDay:activeDay,projectId:currentProject});$('title').value=groupTitle(edit.photoIds);$('engineering').value=edit.engineering;$('nuke1SlotField').hidden=!isNuke1();if(isNuke1())$('nuke1Slot').value=nuke1SlotFor(edit);editBaseline=editorValue();tab('editor');}
function renderOrder(focus){$('title').value=groupTitle(edit.photoIds);releaseImages('order');$('order').replaceChildren();$('photoInfo').replaceChildren();const previews=text('div','');previews.className='editor-previews';previews.dataset.count=edit.photoIds.length;edit.photoIds.forEach((id,i)=>{const figure=text('figure','');figure.append(photoImage(id,'order'),text('figcaption',compactPhotoLines(photos.find(p=>p.id===id),i)[0]));previews.append(figure);});$('order').append(previews);edit.photoIds.forEach((id,i)=>{const p=photos.find(p=>p.id===id),row=text('article',''),head=text('div',''),controls=text('div','');head.className='photo-row-head';controls.className='photo-row-controls';head.append(text('h3',compactPhotoLines(p,i)[0]));for(const [label,delta] of [['上移',-1],['下移',1]]){const b=text('button',delta<0?'↑':'↓');b.title=label;b.setAttribute('aria-label',`${i+1}. ${photoLabel(p)} ${label}`);b.dataset.photoId=id;b.dataset.action=label;b.disabled=i+delta<0||i+delta>=edit.photoIds.length;b.onclick=()=>{edit.photoIds=move(edit.photoIds,i,delta);renderOrder({id,action:label});say(`${photoLabel(p)} 已${label}至第 ${edit.photoIds.indexOf(id)+1} 張`);};controls.append(b);}const cr=text('button','裁切');cr.title='裁切照片（保持原比例）';cr.setAttribute('aria-label',`${i+1}. ${photoLabel(p)} 裁切`);cr.dataset.photoId=id;cr.dataset.action='裁切';cr.onclick=()=>run(()=>cropPhoto(id));controls.append(cr);const r=text('button','×');r.title='從此組移除';r.setAttribute('aria-label',`${i+1}. ${photoLabel(p)} 從此組移除`);r.dataset.photoId=id;r.dataset.action='從此組移除';r.onclick=()=>{edit.photoIds.splice(i,1);renderOrder({id:edit.photoIds[Math.min(i,edit.photoIds.length-1)],action:'從此組移除'});say(`${photoLabel(p)} 已從此組移除，原始照片仍保留`);};controls.append(r);head.append(controls);row.append(head,photoInfo(p));$('photoInfo').append(row);});if(focus){const controls=[...$('photoInfo').querySelectorAll('button')].filter(b=>b.dataset.photoId===focus.id&&!b.disabled);(controls.find(b=>b.dataset.action===focus.action)||controls[0]||$('addSelected')).focus();}}
$('compose').onclick=()=>{if(!selected.size){say('請先選照片');return;}openEditor();};$('appendToEditor').onclick=()=>{if(!edit)return;const day=edit.workDay??workDayOf(photos.find(p=>p.id===edit.photoIds[0])??{});if([...selected].some(id=>workDayOf(photos.find(p=>p.id===id))!==day)){say('請勿將不同工作日的照片加入同一記事。');return;}edit.photoIds=[...new Set([...edit.photoIds,...selected])];tab('editor');};$('addSelected').onclick=()=>{if(edit){tab('photos');say('請選取照片，再按「加入目前記事並返回」。');}};$('cancel').onclick=()=>{if(!canDiscardEditor())return;const returnTab=groups.some(g=>g.id===edit?.id)?'groups':'photos';$('editor').hidden=true;edit=null;editBaseline=null;releaseImages('order');render();tab(returnTab);};$('save').onclick=()=>run(async()=>{if(!edit)return;const title=groupTitle(edit.photoIds),g={...edit,title,notes:edit.notes??'',engineering:$('engineering').value,updatedAt:Date.now()};if(isNuke1())g.nuke1Slot=$('nuke1Slot').value;if(edit.title&&edit.title!==title&&!edit.legacyTitle)g.legacyTitle=edit.title;validateGroup(g,new Set(photos.map(p=>p.id)));await db.saveGroup(g,{existing:editingExisting});$('editor').hidden=true;edit=null;editBaseline=null;releaseImages('order');selected.clear();await load();say('紀錄集已儲存');tab('groups');});
// One full archive of everything in this App: the same bytes go to a download or to the cloud.
async function collectBackup(scope=null){let rawHoles=await getAllHoles(),snapshot=await db.snapshot();if(scope)({snapshot,holes:rawHoles}=scopeBackup(snapshot,rawHoles,scope));const photoIds=new Set(snapshot.photos.map(p=>p.id));let skippedHoles=0;const backupHoles=rawHoles.flatMap(h=>{try{const hole=validateHole(h);return [{...hole,surfacePhotoIds:hole.surfacePhotoIds.filter(id=>photoIds.has(id)),corePhotoIds:hole.corePhotoIds.filter(id=>photoIds.has(id))}];}catch{skippedHoles++;return [];}});const entries=[],records=[],photos=[];for(const p of snapshot.photos){const blob=snapshot.assets.find(a=>a.id===p.id)?.original;if(!blob)throw Error('原始影像缺失');const path=`originals/${p.id}.bin`;const record={...backupRecord(p),path,size:blob.size,sha256:await digest(blob)};entries.push([path,blob]);records.push(record);photos.push({record,blob});}for(const g of snapshot.groups)validateGroup(g,new Set(snapshot.photos.map(p=>p.id)));const manifest={schema:1,createdAt:Date.now(),...(scope?{scope}:{}),snapshotStartedAt:snapshot.startedAt,snapshotCompletedAt:snapshot.completedAt,completeness:'單一唯讀交易中的已提交資料；不含未儲存表單／待存照片／快照之後提交資料。鑽探孔在另一個資料庫，於照片快照前讀取；土芯照已不在本機的孔記為無土芯照',photos:records,drillingHoles:backupHoles,groups:snapshot.groups.map(backupRecord),workDays:readDays(DEFAULT_PROJECT).days,activeWorkDay:readDays(DEFAULT_PROJECT).active??localDay(),numberCounters:db.numberCounters(),activeProject:currentProject,projectStates:Object.fromEntries(PROJECTS.map(p=>[p.id,{...readDays(p.id),numberCounters:db.numberCounters(p.id)}]))};entries.push(['area-reference.json',new Blob([JSON.stringify({schema:1,calculatedAt:Date.now(),meaning:'暫定區界及本次備份時計算的參考；還原照片後仍依 App 當前區界回算，不自動匯入或信任此區界',dataset:AREA_DATA,photos:snapshot.photos.map(p=>({photoId:p.id,reference:areaReference(p)}))},null,2)],{type:'application/json'})]);entries.push(['manifest.json',new Blob([JSON.stringify(manifest,null,2)],{type:'application/json'})],['notes.txt',new Blob([snapshot.groups.map(g=>`${g.title}\n工作日：${g.workDay??'舊版請參照各照片 workDay'}\n工程描述：${g.engineering}\n${g.notes?'舊版備註（保留）：'+g.notes+'\n':''}${g.legacyTitle?'舊版名稱（保留）：'+g.legacyTitle+'\n':''}順序：${g.photoIds.join(', ')}\n`).join('\n')])],['README.txt',new Blob(['原始影像在 originals/；檔名與 MIME 在 manifest.json。GPS 是裝置位置；方向不是可靠鏡頭朝向。相機讀值以按鈕時間為基準，不是曝光資料。舊版 capturedAt / ageAtShutterMs 亦是按鈕時間／年齡。沒有 EXIF 嵌入或雲端同步。'])]);return {entries,photos,manifest,holes:backupHoles.length,skippedHoles};}
async function buildBackup(){const c=await collectBackup();return {archive:await tar(c.entries),manifest:c.manifest,holes:c.holes,skippedHoles:c.skippedHoles};}
const backupHolesNote=b=>`含 ${b.holes} 個鑽探孔${b.skippedHoles?`；${b.skippedHoles} 孔資料無法讀取、未備份`:''}`;
$('backup').onclick=()=>run(async()=>{say('正在建立本機備份（交易快照；不含未提交資料）…');const backup=await buildBackup(),url=URL.createObjectURL(backup.archive),a=document.createElement('a');a.href=url;a.download=`field-notebook-${Date.now()}.tar`;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);recordDrillingBackup(backup.manifest);say(`已交給瀏覽器下載（${backupHolesNote(backup)}）；請確認下載完成（無法驗證使用者是否取消）`);});
$('backupCloud').onclick=()=>run(backupToCloud);
// 從雲端還原：列出備份資料夾裡的備份清單（最新在上），選一份，下載照片後走和 .tar 一樣的核對與還原。
$('restoreCloud').onclick=()=>run(async()=>{
 let folder=null;try{folder=parseDriveId(readOptionalSetting(BACKUP_FOLDER_KEY)||'');}catch{}
 if(!folder){say('請先選雲端備份放在哪個資料夾，選好後再按一次「從雲端還原」。');await openDriveFolderBrowser('backup');return;}
 await authorize();say('正在讀取雲端備份清單…');
 const list=await listBackupManifests(folder),box=$('cloudRestoreList');box.replaceChildren();
 if(!list.length){say('這個雲端資料夾還沒有雲端備份。舊的 .tar 備份：請先從雲端硬碟下載到手機，再用「還原備份」選那個檔。');return;}
 for(const f of list.slice(0,10)){const at=Date.parse(f.createdTime),project=PROJECTS.find(p=>f.name.startsWith(`field-notebook-${p.id}-`)),b=text('button',`${project?projectShort(project.id):'全部專案'}　${Number.isFinite(at)?new Date(at).toLocaleString('zh-TW',{hour12:false}):f.name}`);b.type='button';b.onclick=()=>run(()=>restoreCloudBackup(f));box.append(b);}
 say('選一份要還原的雲端備份（最上面是最新的）。還原只會加入本機沒有的照片與紀錄，已有的資料會讓還原停下來。');
});
async function restoreCloudBackup(f){
 let lock=null;try{lock=await navigator.wakeLock?.request('screen');}catch{}
 try{
  const entries=await restoreFromCloud({manifestId:f.id,drive:cloudDrive,onProgress:({done,count})=>say(`正在下載雲端備份的照片 ${done}／${count} 張。請保持 App 開著、不要鎖螢幕。`)});
  $('cloudRestoreList').replaceChildren();say('驗證備份中…');await restoreEntries(entries);
 }finally{try{await lock?.release();}catch{}}
}
$('restore').onchange=()=>run(async()=>{const file=$('restore').files[0];if(!file)return;say('驗證備份中…');try{await restoreEntries(await untar(file));}finally{$('restore').value='';}});
// entries: path -> Blob, from a .tar or rebuilt from a cloud backup; every photo's size and sha256 are checked here.
async function restoreEntries(entries){const m=JSON.parse(await entries.get('manifest.json')?.text()),local=await db.snapshot();if(m.schema!==1||!Array.isArray(m.photos)||!Array.isArray(m.groups))throw Error('不支援的備份');Object.assign(m,restoreProjectRecords(m));if(m.projectStates!==undefined){if(!m.projectStates||typeof m.projectStates!=='object'||Array.isArray(m.projectStates))throw Error('專案狀態格式無效');for(const [id,s] of Object.entries(m.projectStates)){if(!PROJECTS.some(p=>p.id===id)||!s||!Array.isArray(s.days)||s.days.some(d=>!validDay(d))||(s.active!==null&&!validDay(s.active))||!s.numberCounters||typeof s.numberCounters!=='object'||Array.isArray(s.numberCounters)||Object.entries(s.numberCounters).some(([d,n])=>!validDay(d)||!Number.isSafeInteger(n)||n<1))throw Error('專案工作日／計數格式無效');}}if(m.workDays!==undefined&&(!Array.isArray(m.workDays)||m.workDays.some(d=>!validDay(d))))throw Error('工作日格式無效');if(m.activeWorkDay!==undefined&&!validDay(m.activeWorkDay))throw Error('目前工作日格式無效');if(m.numberCounters!==undefined&&(typeof m.numberCounters!=='object'||m.numberCounters===null||Array.isArray(m.numberCounters)||Object.entries(m.numberCounters).some(([d,n])=>!validDay(d)||!Number.isSafeInteger(n)||n<1)))throw Error('編號計數格式無效');const incomingNumbers=new Set();const ids=new Set(),gids=new Set(),staged=[];for(const p of m.photos){if(p.workDay!==undefined&&!validDay(p.workDay)||p.photoNumber!==undefined&&(!Number.isSafeInteger(p.photoNumber)||p.photoNumber<1)||p.displayRotation!==undefined&&![0,90,180,270].includes(p.displayRotation))throw Error('照片工作日／編號／旋轉格式無效');if(p.crop!==undefined&&!validCrop(p.crop))throw Error('照片裁切資料格式無效');if(p.board!==undefined&&!validBoard(p.board))throw Error('照片字牌資料格式無效');if(p.workDay&&p.photoNumber){const numberKey=numberIdentity(p);if(incomingNumbers.has(numberKey)||local.photos.some(x=>numberIdentity(x)===numberKey))throw Error('工作日照片編號重複或與本機衝突');incomingNumbers.add(numberKey);}if(typeof p.id!=='string'||!/^[-a-zA-Z0-9]+$/.test(p.id)||ids.has(p.id)||local.photos.some(x=>x.id===p.id)||p.path!==`originals/${p.id}.bin`||typeof p.originalName!=='string'||!['camera','gallery'].includes(p.source)||typeof p.mime!=='string'||!p.mime.startsWith('image/'))throw Error('照片格式／ID 重複或與本機衝突');ids.add(p.id);const b=entries.get(p.path);if(!b||b.size!==p.size||await digest(b)!==p.sha256)throw Error('影像大小或雜湊不符');const {path,size,sha256,...photo}=p;staged.push({photo,blob:new Blob([b],{type:p.mime})});}for(const g of m.groups){if(typeof g.id!=='string'||typeof g.title!=='string'||typeof g.notes!=='string'||typeof g.engineering!=='string'||gids.has(g.id)||local.groups.some(x=>x.id===g.id))throw Error('紀錄集格式／ID 衝突');gids.add(g.id);validateGroup(g,ids);}const holes=restoreHoles(m.drillingHoles,{localIds:new Set(m.drillingHoles===undefined?[]:(await getAllHoles()).map(h=>h?.id)),photoIds:new Set([...ids,...local.photos.map(p=>p.id)]),projectIds:new Set(PROJECTS.map(p=>p.id))});if(!confirm(`已驗證 ${staged.length} 張照片、${m.groups.length} 組${holes.length?`、${holes.length} 個鑽探孔`:''}，匯入本機？`))return;await db.transaction(['photos','assets','groups'],tx=>{for(const x of staged){tx.objectStore('photos').add(x.photo);tx.objectStore('assets').add({id:x.photo.id,original:x.blob});}for(const g of m.groups)tx.objectStore('groups').add(g);});let holeError=null;if(holes.length)await addHoles(holes).catch(error=>{holeError=error;});db.mergeCounters(m.numberCounters);const states=m.projectStates??{[DEFAULT_PROJECT]:{days:m.workDays??[],active:m.activeWorkDay??null,numberCounters:m.numberCounters??{}}};for(const [id,s] of Object.entries(states)){db.mergeCounters(s.numberCounters,id);const old=readDays(id);safeGetLocalStorage()?.setItem(daysKey(id),JSON.stringify({days:[...new Set([...old.days,...s.days])].sort(),active:s.active??old.active}));}dayState=readDays();activeDay=dayState.active;monDisplayedDay=null;drillingProject=null;await load();if(holeError)throw Error('照片與紀錄集已還原，但鑽探孔未寫入：'+holeError.message);say('備份已完整還原（原圖與顯示旋轉分開保存）');}
const shanhuaRememberKey=()=>projectKey('field-shanhua-remembered',currentProject);
const shanhuaRememberFields=SHANHUA_CARRY_FIELDS;
let shanhuaCarried=[];
let shanhuaProject=null,shanhuaDay=null,shanhuaWorking=false,shanhuaReady=false,shanhuaGeneration=0,shanhuaDirty=false;
const shanhuaUrls=new Map();
function buildShanhuaUI(){
 const box=text('div','');box.id='shanhuaMonitoring';box.className='shanhua-form';
 box.append(text('h2','監看紀錄表'));
 const form=document.createElement('form');form.id='shanhuaForm';form.noValidate=true;form.onsubmit=e=>e.preventDefault();
 function tag(parent,key){const badge=text('span','沿用');badge.className='carried-tag';badge.dataset.carried=key;badge.hidden=true;parent.append(badge);}
 function card(number,title){const section=text('section','');section.className='step-card';const heading=text('h3','');const no=text('span',number);no.className='step-no';heading.append(no,document.createTextNode('　'+title));section.append(heading);box.append(section);return section;}
 function group(parent,title,key){const set=document.createElement('fieldset'),legend=text('legend',title);if(key)tag(legend,key);set.append(legend);parent.append(set);return set;}
 function field(parent,path,label,{type='text',badge=true,value=null}={}){
  const wrap=text('label',''),caption=text('span',label),input=document.createElement(type==='textarea'?'textarea':'input');
  input.id='shanhua-'+path.replaceAll('.','-')+(value?'-'+value:'');input.dataset.shanhuaField=path;
  if(type==='textarea')input.rows=3;else input.type=type;
  if(value){input.value=value;input.name='shanhua-'+path;}
  if(badge&&SHANHUA_CARRY_FIELDS.concat('report').includes(path))tag(caption,path);
  if(type==='checkbox'||type==='radio'){wrap.className='shanhua-check';wrap.append(input,caption);}else wrap.append(caption,input);
  parent.append(wrap);return input;
 }
 const reference=card('01','參考前一天紀錄');reference.id='shanhuaReference';
 const previousStatus=text('p','');previousStatus.id='shanhuaPrevStatus';
 const view=document.createElement('details');view.id='shanhuaPrevView';view.append(text('summary','查看前一天紀錄表'));
 const preview=text('div','');preview.id='shanhuaPrevFields';view.append(preview);
 const apply=text('button','套用前一天紀錄表');apply.id='shanhuaApplyPrev';apply.type='button';apply.disabled=true;
 apply.onclick=()=>runShanhua(async()=>{
  const found=previousShanhuaForm(shanhuaDay,readShanhuaDrafts());if(!found)return;
  const current=readShanhuaInputs(),complete=[...SHANHUA_CARRY_FIELDS,'report'];
  if((current.workContent||complete.some(key=>!current.carried.includes(key)))&&!confirm('今日紀錄已有修改，要套用 '+rocDate(found.day)+' 的紀錄表？'))return;
  const next=fillShanhuaFixedDefaults({...found.form,day:current.day,docDate:current.docDate,carried:complete},currentProject);
  fillShanhuaInputs(next);shanhuaCarried=[...complete];updateShanhuaPresentation();saveShanhuaDraft();
 });
 reference.append(previousStatus,view,apply);
 const heading=text('h3','');const no=text('span','02');no.className='step-no';heading.append(no,document.createTextNode('　填寫今日紀錄'));box.append(heading,form);
 const basics=group(form,'基本資料');
 const date=document.createElement('input');date.id='shanhuaDay';date.type='text';date.readOnly=true;const dateLabel=text('label','監看日期');dateLabel.append(date);basics.append(dateLabel);
 field(basics,'docDate','文件製作日期',{type:'date'});
 const name=document.createElement('input');name.type='text';name.id='shanhuaProjectName';name.readOnly=true;const nameLabel=text('label','工程計畫名稱');nameLabel.append(name);basics.append(nameLabel);
 const details=document.createElement('details');details.id='shanhuaBasics';details.append(text('summary','沿用上次　修改'));basics.append(details);
 for(const [path,label] of [['owner','開發業主'],['contractor','施工單位'],['location','地點'],['placeName','小地名'],['site','相關遺址']])field(details,path,label);
 const today=form,work=group(today,'現地觀察與作業狀況');
 field(work,'workContent','今日工程內容',{type:'textarea'}).placeholder='例：今日繼續下挖3公尺並設置新管線…';
 const previous=text('button','帶入昨天內容');previous.id='shanhuaPrevWork';previous.type='button';work.append(previous);
 previous.onclick=()=>runShanhua(async()=>{
  const found=previousWorkContent(shanhuaDay,readShanhuaDrafts());if(!found){$('shanhuaStatus').textContent='沒有更早的工程內容可帶入';return;}
  const input=$('shanhua-workContent');if(input.value&&!confirm('工程內容已有文字，要以 '+found.day+' 的內容覆蓋？'))return;
  input.value=found.workContent;input.dispatchEvent(new Event('input',{bubbles:true}));
 });
 const strata=group(today,'地層堆積');field(strata,'stratigraphy','地層堆積狀況（土質、土色、堆積型態）',{type:'textarea'});
 const checks=group(strata,'地層勾選','landform noExcavation disturbedFill naturalLayer culturalLayer');
 const landform=field(checks,'landform.checked','地貌',{type:'checkbox'}).parentElement;
 const landformText=document.createElement('input');landformText.type='text';landformText.id='shanhua-landform-text';landformText.dataset.shanhuaField='landform.text';landformText.setAttribute('aria-label','地貌說明');landform.append(landformText);
 for(const [path,label] of [['noExcavation','無下挖'],['disturbedFill','擾亂填覆地層'],['naturalLayer','原堆積自然地層']])field(checks,path,label,{type:'checkbox',badge:false});
 field(checks,'culturalLayer.checked','原堆積文化層（測繪地層圖）',{type:'checkbox'});
 const cultureFields=text('div','');cultureFields.id='shanhuaCultureFields';cultureFields.className='shanhua-small-grid';checks.append(cultureFields);
 for(const [path,label] of [['layers','層數'],['thickness','厚度（公分）'],['from','起深（公分）'],['to','迄深（公分）']])field(cultureFields,'culturalLayer.'+path,label);
 const artifacts=group(today,'遺物出土狀況','artifacts');
 for(const [value,label] of [['none','無遺物出土'],['sparse','零星遺物出土'],['dense','遺物密集出土']])field(artifacts,'artifacts.status',label,{type:'radio',value});
 const artifactFields=text('div','');artifactFields.id='shanhuaArtifactFields';artifacts.append(artifactFields);field(artifactFields,'artifacts.position','位置');field(artifactFields,'artifacts.depth','深度');
 for(const [path,label] of [['features','遺跡、遺物'],['report','陳報資訊']])field(group(today,label),path,label,{type:'textarea'});
 const suggestion=document.createElement('details');suggestion.append(text('summary','相關建議（沿用，通常不用改）'));today.append(suggestion);field(suggestion,'suggestion','相關建議',{type:'textarea'});
 form.addEventListener('input',e=>{if(!shanhuaReady)return;const key=e.target.dataset.shanhuaField?.split('.')[0];shanhuaCarried=shanhuaCarried.filter(field=>field!==key);updateShanhuaPresentation();shanhuaDirty=true;try{saveShanhuaDraft();}catch(e){$('shanhuaStatus').textContent='草稿未儲存：'+e.message;}});
 const assets=group(today,'位置圖與簽名');field(assets,'mapCaption','位置圖說明',{type:'textarea'});
 for(const [kind,label] of [['map','施工與監看位置圖'],['monitor','監看人簽名'],['leader','計畫負責人簽名']]){
  const section=text('div','');section.className='shanhua-image';
  const input=document.createElement('input');input.type='file';input.accept='image/*';input.id='shanhuaImage-'+kind;
  input.className='shanhua-file-input';
  const wrap=text('label',label);wrap.htmlFor=input.id;
  const choose=text('button','選擇圖片');choose.type='button';choose.id='shanhuaChoose-'+kind;choose.onclick=()=>input.click();
  const image=document.createElement('img');image.id='shanhuaPreview-'+kind;image.alt=label;image.hidden=true;
  const remove=text('button','移除'+label);remove.type='button';remove.id='shanhuaRemove-'+kind;remove.hidden=true;
  input.onchange=()=>runShanhua(async()=>{const file=input.files[0];if(!file)return;const key=shanhuaImageKey(kind);await saveShanhuaFile(key,file);await refreshShanhuaImages();$('shanhuaStatus').textContent=label+'已儲存於本機';input.value='';});
  remove.onclick=()=>runShanhua(async()=>{await removeShanhuaFile(shanhuaImageKey(kind));await refreshShanhuaImages();$('shanhuaStatus').textContent=label+'已移除';});
  section.append(wrap,input,choose,remove,image);if(kind==='map'){const hint=text('p','沿用上次的位置圖');hint.id='shanhuaMapHint';hint.hidden=true;section.append(hint);}assets.append(section);
 }
 const note=text('p','簽名與位置圖只存在本機瀏覽器，換手機需重新上傳。草稿文字也只存在本機 localStorage，不在 TAR 備份內；簽名與位置圖亦不在 TAR 備份內。');note.className='export-note';assets.append(note);
 const output=card('03','輸出今日紀錄表');output.id='shanhuaOutput';const cloud=document.createElement('details');cloud.id='shanhuaCloud';cloud.append(text('summary','上傳到 Google 雲端（轉成 Google 文件）'));
 const folder=document.createElement('input');folder.type='hidden';folder.id='shanhuaFolder';
 const path=document.createElement('input');path.id='shanhuaFolderPath';path.readOnly=true;path.placeholder='尚未選擇資料夾';
 const folderLabel=text('label','紀錄表 Google 雲端資料夾');folderLabel.append(path);
 const browse=text('button','選擇雲端資料夾');browse.id='shanhuaBrowseFolder';browse.type='button';browse.onclick=()=>{if(!hasToken()){$('shanhuaStatus').textContent='尚未登入 Google，請先在 Google 雲端設定連線帳號後再選擇資料夾。';return;}openDriveFolderBrowser('shanhua');};
 const download=text('button','分享／下載 Word');download.id='shanhuaDownload';download.type='button';
 download.onclick=()=>runShanhua(async()=>{const {blob,name}=await prepareShanhuaDoc();showDelivery($('shanhuaStatus'),await deliverFile(blob,name+'.docx',{title:recordSheetOf(currentProject).title,cloud:linkCloud()}),name+'.docx');});
 const upload=text('button','上傳到 Google 雲端（轉成 Google 文件）');upload.id='shanhuaUpload';upload.type='button';
 upload.onclick=()=>runShanhua(async()=>{if(!hasToken())throw Error('尚未登入 Google，請先在 Google 雲端設定連線帳號');const folderId=parseDriveId(folder.value);if(!folderId)throw Error('請先選擇雲端資料夾');const day=shanhuaDay,{blob,name}=await prepareShanhuaDoc();await uploadDayDoc(day,blob,folderId,{name});$('shanhuaStatus').textContent='已上傳 Google 文件：'+name;});
 const connect=text('button','連線 Google 帳號');connect.id='shanhuaConnect';connect.type='button';connect.onclick=()=>runShanhua(async()=>{await authorize();$('shanhuaStatus').textContent='Google 已連線，請選擇雲端資料夾';});
 cloud.append(folder,folderLabel,connect,browse,upload);
 const status=text('p','');status.id='shanhuaStatus';status.setAttribute('role','status');
 const reset=text('button','以新草稿覆寫');reset.id='shanhuaResetDraft';reset.type='button';reset.hidden=true;
 reset.onclick=()=>{if(!confirm('確定以新草稿覆寫此日無法讀取的草稿？原草稿將被取代。'))return;try{const storage=safeGetLocalStorage();if(!storage)throw Error('本機儲存空間無法使用');let remembered={};try{remembered=JSON.parse(storage.getItem(shanhuaRememberKey())||'{}');}catch{ /* Invalid remembered JSON must not block an explicit reset. */ }const fresh=emptyShanhuaForm(shanhuaDay,remembered,currentProject);storage.setItem(monitoringDraftKey(shanhuaDay,currentProject),JSON.stringify(fresh));shanhuaDay=null;hydrateShanhuaUI();}catch(e){status.textContent='未完成：'+e.message;}};
 output.append(download,cloud,status,reset);
 box.append(advancedExport('shanhuaOtherExport'));return box;
}
function readShanhuaDrafts(){
 const storage=safeGetLocalStorage(),drafts={},prefix=monitoringDraftKey('',currentProject);
 if(storage)for(let i=0;i<storage.length;i++){const key=storage.key(i);if(key?.startsWith(prefix)){try{drafts[key.slice(prefix.length)]=JSON.parse(storage.getItem(key));}catch{ /* Preserve unreadable drafts. */ }}}
 return drafts;
}
function fillShanhuaInputs(form){
 for(const input of $('shanhuaForm').querySelectorAll('[data-shanhua-field]')){
  const value=input.dataset.shanhuaField.split('.').reduce((o,k)=>o[k],form);
  if(input.type==='checkbox')input.checked=value;else if(input.type==='radio')input.checked=input.value===value;else input.value=value;
 }
}
function updateShanhuaPrevious(){
 const found=previousShanhuaForm(shanhuaDay,readShanhuaDrafts());
 $('shanhuaPrevStatus').textContent=found?'前一天紀錄表：'+rocDate(found.day):'沒有更早的紀錄表草稿（只讀本機）';
 $('shanhuaApplyPrev').disabled=!shanhuaReady||!found;
 const preview=$('shanhuaPrevFields');preview.replaceChildren();
 if(!found)return;
 const form=found.form;
 preview.append(text('p','監看日期：'+rocDate(form.day)),text('p','文件製作日期：'+rocDate(form.docDate)),text('p','工程計畫名稱：'+recordSheetOf(currentProject).projectName));
 const labels={owner:'開發業主',contractor:'施工單位',location:'地點',placeName:'小地名',site:'相關遺址',workContent:'工程內容',stratigraphy:'地層堆積狀況',landform:'地貌',noExcavation:'無下挖',disturbedFill:'擾亂填覆地層',naturalLayer:'原堆積自然地層',culturalLayer:'原堆積文化層',artifacts:'遺物出土狀況',features:'遺跡、遺物',report:'陳報資訊',suggestion:'相關建議',mapCaption:'位置圖說明'};
 const nested={checked:'勾選',text:'說明',layers:'層數',thickness:'厚度（公分）',from:'起深（公分）',to:'迄深（公分）',status:'出土狀態',position:'位置',depth:'深度'};
 const display=value=>typeof value==='boolean'?(value?'✓':'—'):(value||'—');
 for(const [key,label] of Object.entries(labels)){
  const value=form[key];
  if(value&&typeof value==='object')for(const [part,item] of Object.entries(value))preview.append(text('p',label+'／'+nested[part]+'：'+(part==='status'?{none:'無遺物出土',sparse:'零星遺物出土',dense:'遺物密集出土'}[item]:display(item))));
  else preview.append(text('p',label+'：'+display(value)));
 }
}
function shanhuaControls(){return document.querySelectorAll('#shanhuaForm input,#shanhuaForm textarea,#shanhuaForm button,#shanhuaOutput input,#shanhuaOutput button,#shanhuaApplyPrev');}
function readShanhuaInputs(){
 if(!shanhuaReady||!shanhuaDay)throw Error('紀錄表草稿尚未載入，未改寫資料');
 const form=emptyShanhuaForm(shanhuaDay,{},currentProject);
 for(const input of $('shanhuaForm').querySelectorAll('[data-shanhua-field]')){
  const parts=input.dataset.shanhuaField.split('.'),key=parts.pop();let target=form;
  if(input.type==='radio'&&!input.checked)continue;
  for(const part of parts)target=target[part];target[key]=input.type==='checkbox'?input.checked:input.value;
 }
 form.carried=[...shanhuaCarried];return validateShanhuaForm(form);
}
function updateShanhuaPresentation(){
 for(const tag of $('shanhuaForm').querySelectorAll('[data-carried]'))tag.hidden=!tag.dataset.carried.split(/\s+/).some(key=>shanhuaCarried.includes(key));
 $('shanhuaBasics').querySelector('summary').textContent='沿用上次：'+['contractor','location','placeName','site'].map(key=>$('shanhua-'+key).value).filter(v=>v.trim()).join('／')+'　修改';
 $('shanhuaCultureFields').hidden=!$('shanhua-culturalLayer-checked').checked;
 $('shanhuaArtifactFields').hidden=$('shanhua-artifacts-status-none').checked;
}
function saveShanhuaDraft(){
 if(!shanhuaDay)return;
 const form=readShanhuaInputs(),storage=safeGetLocalStorage();if(!storage)throw Error('本機儲存空間無法使用');
 storage.setItem(monitoringDraftKey(shanhuaDay,currentProject),JSON.stringify(form));
 const remembered=fillShanhuaFixedDefaults(form,currentProject);
 storage.setItem(shanhuaRememberKey(),JSON.stringify(Object.fromEntries(shanhuaRememberFields.map(key=>[key,remembered[key]]))));
 shanhuaDirty=false;$('shanhuaStatus').textContent='草稿已自動儲存於本機';return form;
}
function hydrateShanhuaUI(){
 if(!validDay(activeDay)||(shanhuaDay===activeDay&&shanhuaProject===currentProject))return;
 shanhuaProject=currentProject;shanhuaDay=activeDay;$('shanhuaProjectName').value=recordSheetOf(currentProject).projectName;shanhuaReady=false;shanhuaDirty=false;
 $('shanhuaDay').value=rocDate(shanhuaDay);
 try{
  const storage=safeGetLocalStorage(),raw=storage?.getItem(monitoringDraftKey(shanhuaDay,currentProject));
  const form=raw?fillShanhuaFixedDefaults(validateShanhuaForm(JSON.parse(raw)),currentProject):emptyShanhuaForm(shanhuaDay,JSON.parse(storage?.getItem(shanhuaRememberKey())||'{}'),currentProject);
  if(form.day!==shanhuaDay)throw Error('草稿工作日不符，未覆寫');
  fillShanhuaInputs(form);
  shanhuaCarried=[...(form.carried||[])];updateShanhuaPresentation();
  $('shanhuaResetDraft').hidden=true;
  for(const input of shanhuaControls())input.disabled=false;
  shanhuaReady=true;updateShanhuaPrevious();
  const key=projectKey(MONITORING_FOLDER_KEY,currentProject),id=readOptionalSetting(key)||'';
  $('shanhuaFolder').value=id;$('shanhuaFolderPath').value=savedFolderPath(key,id)||(id?'已儲存的資料夾（請重新選擇）':'');
  $('shanhuaStatus').textContent=raw?'已載入本機草稿':'新草稿；標示「沿用」的欄位來自上次或預設，工程內容請自行填寫';
  refreshShanhuaImages().catch(e=>{$('shanhuaStatus').textContent='圖片載入失敗：'+e.message;});
 }catch(e){
  shanhuaCarried=[];updateShanhuaPresentation();
  for(const input of shanhuaControls())input.disabled=true;
  updateShanhuaPrevious();
  $('shanhuaStatus').textContent='此日草稿無法讀取，已保留原資料；可按『以新草稿覆寫』重新開始';
  $('shanhuaResetDraft').hidden=false;$('shanhuaResetDraft').disabled=false;
 }
}
// 位置圖 is per project (善化 keeps its original key); signatures are the phone owner's and shared.
const shanhuaImageKey=kind=>kind!=='map'?'signature:'+kind:currentProject===SHANHUA_ID?'map:current':currentProject+':map:current';
async function refreshShanhuaImages(){
 const generation=++shanhuaGeneration,day=shanhuaDay;
 const images=await Promise.all(['map','monitor','leader'].map(kind=>getShanhuaFile(shanhuaImageKey(kind))));
 if(generation!==shanhuaGeneration||day!==shanhuaDay)return;
 ['map','monitor','leader'].forEach((kind,index)=>{
  const old=shanhuaUrls.get(kind);if(old)URL.revokeObjectURL(old);shanhuaUrls.delete(kind);
  const image=$('shanhuaPreview-'+kind),value=images[index];image.hidden=$('shanhuaRemove-'+kind).hidden=!value;
  $('shanhuaChoose-'+kind).textContent=value?'更換':'選擇圖片';if(kind==='map')$('shanhuaMapHint').hidden=!value;
  image.removeAttribute('src');if(value){const url=URL.createObjectURL(value.blob);shanhuaUrls.set(kind,url);image.src=url;}
 });
}
async function runShanhua(action){
 if(shanhuaWorking||!isShanhua()||!shanhuaReady)return;
 shanhuaWorking=true;for(const input of shanhuaControls())input.disabled=true;
 try{await action();}catch(e){$('shanhuaStatus').textContent='未完成：'+e.message;}
 finally{shanhuaWorking=false;for(const input of shanhuaControls())input.disabled=!shanhuaReady;updateShanhuaPrevious();}
}
async function prepareShanhuaDoc(){
 const form=saveShanhuaDraft(),project=currentProject,sheet=recordSheetOf(project),[map,monitorSignature,leaderSignature]=await Promise.all(['map','monitor','leader'].map(kind=>getShanhuaFile(shanhuaImageKey(kind))));
 // 關廟 puts the day's 紀錄集 (photos + 說明) inside the record sheet; 善化 keeps its separate photo table.
 const groups=sheet.layout==='guanmiao'?(await dayGroupsForWord(form.day,{onProgress:(n,total)=>{$('shanhuaStatus').textContent=`正在本機整理照片 ${n}/${total}，不會上傳…`;}})).prepared:[];
 if(project!==currentProject||form.day!==activeDay)throw Error('工作日或專案已變更，未製作檔案');
 return {blob:await shanhuaDocx(form,{map,monitorSignature,leaderSignature,groups,project}),name:(sheet.layout==='guanmiao'?'關廟監看紀錄表_':'監看紀錄表_')+rocDate(form.day)};
}
window.addEventListener('beforeunload',e=>{if(shanhuaDirty||shanhuaWorking){e.preventDefault();e.returnValue='';}});
let nuke1Project=null,nuke1Day=null,nuke1Ready=false,nuke1Working=false,nuke1Dirty=false,nuke1Generation=0;
const nuke1Urls=new Map();
let nuke1Controller=null;
function buildNuke1UI(){
 const box=text('div','');box.id='nuke1Monitoring';box.append(text('h2','監看工作日誌'));
 function card(number,title){const section=text('section','');section.className='step-card';const heading=text('h3',''),no=text('span',number);no.className='step-no';heading.append(no,document.createTextNode('　'+title));section.append(heading);box.append(section);return section;}
 const prep=card('01','母表準備');prep.append(text('p','直接插入 Google 文件母表將在下一版提供；目前先下載 Word。'));
 const today=card('02','填寫今日紀錄'),form=document.createElement('form');form.id='nuke1Form';form.onsubmit=e=>e.preventDefault();today.append(form);
 function group(title){const set=document.createElement('fieldset');set.append(text('legend',title));form.append(set);return set;}
 function readonly(parent,id,label,value=''){const wrap=text('label',label),input=document.createElement(id==='nuke1ProjectName'?'textarea':'input');if(input.tagName==='INPUT')input.type='text';else input.rows=4;input.id=id;input.readOnly=true;input.value=value;wrap.append(input);parent.append(wrap);}
 const basics=group('基本資料');readonly(basics,'nuke1Day','監看日期');readonly(basics,'nuke1ProjectName','1.工程名稱');
 function slotBox(slot,title){const wrap=text('div',''),heading=text('h4',title),list=text('div',''),note=text('p','要修改請到紀錄集頁編輯');wrap.className='nuke1-slot';wrap.dataset.nuke1Slot=slot;heading.className='nuke1-slot-title';list.className='nuke1-slot-list';list.dataset.nuke1SlotList=slot;note.className='nuke1-slot-note';wrap.append(heading,list,note);return wrap;}
 const observations=group('現地觀察與作業狀況');
 for(const key of NUKE1_FIELDS){
  const parent=['contractor','location','site'].includes(key)?basics:observations,wrap=text('label',NUKE1_LABELS[key]),input=document.createElement('textarea');input.rows=key==='advice'?8:3;input.id='nuke1-'+key;input.dataset.nuke1Field=key;wrap.append(input);parent.append(wrap);
  if(key==='location'){
   const add=text('button','加入照片座標');add.id='nuke1AddCoordinates';add.type='button';parent.append(add);
   add.onclick=()=>runNuke1(async()=>{const latest=dayPhotos().filter(p=>projectOf(p)===currentProject&&compactCoordinates(p.location)!=='座標未取得').sort((a,b)=>photoTime(b)-photoTime(a))[0];if(!latest){$('nuke1Status').textContent='今天沒有含座標的照片';return;}const coordinates=appendCoordinates('',latest.location).split('\n')[0];if(input.value.includes(coordinates)){$('nuke1Status').textContent='這組座標已經加過了';return;}input.value=appendCoordinates(input.value,latest.location);nuke1Dirty=true;saveNuke1Draft();});
  }
  const prev=document.createElement('details');prev.className='nuke1-prev';prev.dataset.nuke1Prev=key;const preview=text('div',''),apply=text('button','帶入');preview.className='nuke1-prev-value';apply.type='button';apply.dataset.nuke1Apply=key;
  prev.append(text('summary','沒有前筆紀錄'),preview,apply);parent.append(prev);
  apply.onclick=()=>runNuke1(async()=>{const found=previousNuke1Value(nuke1Day,readNuke1Drafts(),key);if(!found)return;if(input.value.trim()&&input.value!==found.value&&!confirm('此欄已有文字，要以 '+nuke1Date(found.day)+' 的前筆紀錄覆寫？'))return;input.value=found.value;nuke1Dirty=true;saveNuke1Draft();});
  if(key==='strata')parent.append(slotBox('8','第 8 項的紀錄集'));
  if(key==='otherEvents')parent.append(slotBox('14','14.相關圖示或照片'));
 }
 form.append(text('p','15.備註：'+NUKE1_REMARK));
 const signatures=group('簽名（上傳一次，之後沿用）');signatures.id='nuke1Signatures';
 for(const [kind,label] of [['monitor','監看人員簽署'],['leader','計畫負責人簽署']]){
  const section=text('div','');section.className='nuke1-image';const input=document.createElement('input');input.type='file';input.accept='image/*';input.id='nuke1Image-'+kind;input.className='nuke1-file-input';const caption=text('label',label);caption.htmlFor=input.id;
  const choose=text('button','選擇圖片');choose.type='button';choose.id='nuke1Choose-'+kind;choose.onclick=()=>input.click();
  const remove=text('button','移除'+label);remove.type='button';remove.id='nuke1Remove-'+kind;remove.hidden=true;
  const image=document.createElement('img');image.id='nuke1Preview-'+kind;image.alt=label;image.hidden=true;
  input.onchange=()=>runNuke1(async()=>{const file=input.files[0];if(!file)return;await saveNuke1File('signature:'+kind,file);await refreshNuke1Images();input.value='';$('nuke1Status').textContent=label+'已儲存於本機';});
  remove.onclick=()=>runNuke1(async()=>{await removeNuke1File('signature:'+kind);await refreshNuke1Images();$('nuke1Status').textContent=label+'已移除';});
  section.append(caption,input,choose,remove,image);signatures.append(section);
 }
 signatures.append(text('p','簽名只存在本機、不在 TAR 備份內。草稿文字也只存在本機，不在 TAR 備份內。'));
 form.addEventListener('input',e=>{if(!nuke1Ready||!e.target.dataset.nuke1Field)return;nuke1Dirty=true;try{saveNuke1Draft();}catch(error){$('nuke1Status').textContent='草稿未儲存：'+error.message;}});
 const status=text('p','');status.id='nuke1Status';status.setAttribute('role','status');const reset=text('button','以新草稿覆寫');reset.id='nuke1ResetDraft';reset.type='button';reset.hidden=true;
 reset.onclick=()=>{if(!isNuke1()||!confirm('確定以新草稿覆寫此日無法讀取的草稿？原草稿將被取代。'))return;try{const storage=safeGetLocalStorage();if(!storage)throw Error('本機儲存空間無法使用');storage.setItem(monitoringDraftKey(nuke1Day,currentProject),JSON.stringify(emptyNuke1Form(nuke1Day,currentProject)));nuke1Day=null;hydrateNuke1UI();}catch(error){status.textContent='未完成：'+error.message;}};
 today.append(status,reset);
 const output=card('03','輸出今日紀錄表');output.id='nuke1Output';
 const download=text('button','分享／下載 Word');download.id='nuke1Download';download.type='button';download.onclick=()=>runNuke1(downloadNuke1Doc);
 const cancel=text('button','取消製作');cancel.id='nuke1Cancel';cancel.type='button';cancel.hidden=true;cancel.onclick=()=>nuke1Controller?.abort();
 const progress=text('p','');progress.id='nuke1ExportStatus';progress.setAttribute('role','status');const upload=text('button','依日期上傳母檔');upload.id='nuke1UploadMaster';upload.type='button';upload.disabled=true;const uploadNote=text('p','下一版提供');uploadNote.id='nuke1UploadNote';const uploadWrap=text('div','');uploadWrap.className='nuke1-upload-wrap';uploadWrap.append(upload,uploadNote);const actions=text('div','');actions.className='nuke1-output-actions';actions.append(download,uploadWrap);output.append(actions,cancel,progress);
 box.append(advancedExport('nuke1OtherExport'));return box;
}
// The day's 紀錄集 of the current project, photos prepared for Word (journal items 8/14, 關廟 photo rows).
async function dayGroupsForWord(day,{signal,onProgress}={}){
 const project=currentProject,raw=await db.snapshot(),snapshot={...raw,photos:raw.photos.filter(p=>projectOf(p)===project),groups:raw.groups.filter(g=>projectOf(g)===project)},byId=new Map(snapshot.photos.map(p=>[p.id,p]));
 const included=snapshot.groups.filter(g=>g.workDay===day||g.photoIds.some(id=>byId.has(id)&&workDayOf(byId.get(id))===day)).sort(compareGroups);
 const prepared=included.length?await preparePhotoGroups(snapshot,included.map(g=>g.id),{signal,onProgress}):[];
 return {snapshot,included,prepared};
}
function readNuke1Drafts(){
 const storage=safeGetLocalStorage(),drafts={},prefix=monitoringDraftKey('',currentProject);
 if(storage)for(let i=0;i<storage.length;i++){const key=storage.key(i);if(key?.startsWith(prefix))try{drafts[key.slice(prefix.length)]=JSON.parse(storage.getItem(key));}catch{ /* Preserve unreadable data. */ }}return drafts;
}
function nuke1Controls(){return $('nuke1Form').querySelectorAll('input,textarea,button');}
function updateNuke1Previous(){
 const drafts=readNuke1Drafts();for(const prev of $('nuke1Form').querySelectorAll('[data-nuke1-prev]')){const found=previousNuke1Value(nuke1Day,drafts,prev.dataset.nuke1Prev);prev.querySelector('summary').textContent=found?'參考前筆（'+nuke1Date(found.day)+'）':'沒有前筆紀錄';prev.querySelector('.nuke1-prev-value').textContent=found?.value||'';prev.querySelector('button').disabled=!nuke1Ready||nuke1Working||!found;}
}
function saveNuke1Draft(){
 if(!isNuke1()||!nuke1Ready||!nuke1Day)throw Error('日誌草稿尚未載入，未改寫資料');
 const storage=safeGetLocalStorage();if(!storage)throw Error('本機儲存空間無法使用');const form=emptyNuke1Form(nuke1Day,currentProject);for(const key of NUKE1_FIELDS)form[key]=$('nuke1-'+key).value;
 storage.setItem(monitoringDraftKey(nuke1Day,currentProject),JSON.stringify(validateNuke1Form(form)));nuke1Dirty=false;updateNuke1Previous();$('nuke1Status').textContent='草稿已自動儲存於本機';
}
function hydrateNuke1UI(){
 if(!validDay(activeDay))return;if(nuke1Day===activeDay&&nuke1Project===currentProject){updateNuke1Previous();renderNuke1Export();return;}nuke1Project=currentProject;nuke1Day=activeDay;$('nuke1ProjectName').value=journalOf(currentProject).projectName;nuke1Ready=false;nuke1Dirty=false;$('nuke1Day').value=nuke1Date(nuke1Day);
 try{
  const storage=safeGetLocalStorage();if(!storage)throw Error('本機儲存空間無法使用');const raw=storage.getItem(monitoringDraftKey(nuke1Day,currentProject)),form=raw===null?emptyNuke1Form(nuke1Day,currentProject):validateNuke1Form(JSON.parse(raw));
  if(form.day!==nuke1Day)throw Error('草稿工作日不符');for(const key of NUKE1_FIELDS)$('nuke1-'+key).value=form[key];
  nuke1Ready=true;for(const input of nuke1Controls())input.disabled=false;$('nuke1ResetDraft').hidden=true;$('nuke1Status').textContent=raw===null?'新草稿；輸入即自動保存於本機':'已載入本機草稿';
  refreshNuke1Images().catch(error=>{$('nuke1Status').textContent='簽名載入失敗：'+error.message;});
 }catch{
  for(const key of NUKE1_FIELDS)$('nuke1-'+key).value='';for(const input of nuke1Controls())input.disabled=true;$('nuke1ResetDraft').hidden=false;$('nuke1Status').textContent='此日草稿無法讀取，已保留原資料；可按『以新草稿覆寫』重新開始';
 }
 updateNuke1Previous();renderNuke1Export();
}
function nuke1LegacyPlacements(day){
 // Release 54 kept a per-day choice in localStorage; read it only as a fallback for groups without nuke1Slot. Never deleted.
 try{const storage=safeGetLocalStorage();if(!storage||!validDay(day))return {};const saved=JSON.parse(storage.getItem(nuke1PlacementKey(day))||'{}');return saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{};}catch{return {};}
}
const nuke1SlotFor=(g,photoList=photos)=>nuke1SlotOfGroup(g,photoList,nuke1LegacyPlacements);
function readNuke1Placements(selectedGroups,photoList=photos){
 return Object.fromEntries(selectedGroups.map(g=>[g.id,nuke1SlotFor(g,photoList)]));
}
function ensureNuke1SlotField(){
 if($('nuke1SlotField'))return;
 const label=text('label','放入監看工作日誌'),select=document.createElement('select');label.id='nuke1SlotField';select.id='nuke1Slot';
 for(const [value,title] of [['14','第 14 項（相關圖示或照片）'],['8','第 8 項（地層堆積狀況）']]){const option=text('option',title);option.value=value;select.append(option);}
 label.append(select);label.hidden=true;$('engineering').closest('label').after(label);
}
function renderNuke1Slots(){
 releaseImages('nuke1');
 const included=groups.filter(g=>projectOf(g)===currentProject&&groupInDay(g)).sort(compareGroups),placements=readNuke1Placements(included);
 for(const slot of ['8','14']){
  const list=document.querySelector(`[data-nuke1-slot-list="${slot}"]`);if(!list)continue;list.replaceChildren();
  const items=included.filter(g=>placements[g.id]===slot);
  if(!items.length){list.append(text('p',`今天沒有指定到第 ${slot} 項的紀錄集`));continue;}
  for(const g of items){
   const item=text('article',''),note=text('p',g.engineering.trim()||'（無說明）'),pics=text('div','');item.className='nuke1-slot-group';item.dataset.groupId=g.id;note.className='nuke1-slot-text';pics.className='nuke1-slot-photos';
   for(const id of g.photoIds)if(photos.some(p=>p.id===id))pics.append(photoImage(id,'nuke1'));
   item.append(note,pics);list.append(item);
  }
 }
}
function renderNuke1Export(){
 if(nuke1Working)return;
 $('nuke1Download').disabled=!nuke1Ready;
 renderNuke1Slots();
}
async function downloadNuke1Doc(){
 const day=nuke1Day,project=currentProject,form=emptyNuke1Form(day,project);for(const key of NUKE1_FIELDS)form[key]=$('nuke1-'+key).value;
 const controller=new AbortController();nuke1Controller=controller;$('nuke1Cancel').hidden=false;$('nuke1ExportStatus').textContent='正在讀取本機紀錄集…';
 try{
  saveNuke1Draft();
  const {snapshot,included,prepared}=await dayGroupsForWord(day,{signal:controller.signal,onProgress:(n,total)=>{$('nuke1ExportStatus').textContent=`正在本機整理照片 ${n}/${total}，不會上傳…`;}}),placements=readNuke1Placements(included,snapshot.photos);
  const [monitorSignature,leaderSignature]=await Promise.all(['monitor','leader'].map(kind=>getNuke1File('signature:'+kind)));
  const blob=await nuke1Docx(form,{...splitNuke1Groups(prepared,placements),monitorSignature,leaderSignature,project});
  if(controller.signal.aborted){$('nuke1ExportStatus').textContent='已取消製作，未下載檔案';return;}
  if(project!==currentProject||day!==activeDay)throw Error('工作日或專案已變更，未下載檔案');
  const {title}=journalOf(project),name=`${title}_${nuke1Date(day)}.docx`;
  showDelivery($('nuke1ExportStatus'),await deliverFile(blob,name,{title,cloud:linkCloud()}),name);
 }catch(error){$('nuke1ExportStatus').textContent=error.name==='AbortError'?'已取消製作，未下載檔案':'匯出未完成：'+error.message;}
 finally{nuke1Controller=null;$('nuke1Cancel').hidden=true;}
}
async function refreshNuke1Images(){
 const generation=++nuke1Generation,day=nuke1Day,images=await Promise.all(['monitor','leader'].map(kind=>getNuke1File('signature:'+kind)));if(generation!==nuke1Generation||day!==nuke1Day)return;
 ['monitor','leader'].forEach((kind,i)=>{const old=nuke1Urls.get(kind);if(old)URL.revokeObjectURL(old);nuke1Urls.delete(kind);const image=$('nuke1Preview-'+kind),value=images[i];image.hidden=$('nuke1Remove-'+kind).hidden=!value;$('nuke1Choose-'+kind).textContent=value?'更換':'選擇圖片';image.removeAttribute('src');if(value){const url=URL.createObjectURL(value.blob);nuke1Urls.set(kind,url);image.src=url;}});
}
async function runNuke1(action){
 if(!isNuke1()||!nuke1Ready||nuke1Working)return;nuke1Working=true;for(const input of [...nuke1Controls(),...$('nuke1Output').querySelectorAll('#nuke1Download')])input.disabled=true;
 try{await action();}catch(error){$('nuke1Status').textContent='未完成：'+error.message;}finally{nuke1Working=false;for(const input of nuke1Controls())input.disabled=!nuke1Ready;updateNuke1Previous();renderNuke1Export();}
}
window.addEventListener('beforeunload',e=>{if(nuke1Dirty||nuke1Working){e.preventDefault();e.returnValue='';}});
function advancedExport(id){const other=document.createElement('details');other.id=id;other.className='backup-restore';other.append(text('summary','備份與還原'));const tools=text('div','');tools.className='actions';other.append(tools);return other;}
// 逐孔鑽探紀錄: holes live in drilling-store (own IndexedDB); the core photo is a normal project photo.
const DRILLING_SITE_KEY='field-drilling-site-name',DRILLING_OPEN_KEY='field-drilling-open-hole',DRILLING_FOLDER_KEY='field-drilling-drive-folder-target';
const drillingDraftKey=id=>'field-drilling-layer-draft-v1-'+id;
// The two photo series of a hole. Only a core photo (the finished core) marks the hole done.
const HOLE_PHOTOS=Object.freeze({surface:{key:'surfacePhotoIds',label:'地表照',images:'drillingSurface',marksDone:false},core:{key:'corePhotoIds',label:'土芯照',images:'drillingCore',marksDone:true}});
const emptyLayerForm=()=>({index:null,to:'',color:null,soil:'',note:'',otherSoil:false});
let drillingProject=null,drillingHoles=[],drillingOpenId=null,drillingForm=emptyLayerForm(),drillingWorking=false,drillingGeneration=0,drillingSaving=Promise.resolve(),drillingSaveError=null,drillingPendingSaves=0,drillingExportChoice=new Map(),drillingListKey='',munsellPage='10YR',drillingPhraseCategory=null,drillingNoteCaret=null,drillingSuggestMode='next';
const drillingHole=()=>drillingHoles.find(h=>h.id===drillingOpenId)||null;
const drillingSay=message=>{$('drillingStatus').textContent=message;$('drillingListStatus').textContent=drillingOpenId?'':message;};
const holeName=h=>h.holeNo||'（未填孔號）';
// The first core photo still in this App stands for the hole in the list and in Word / Google 文件.
const representativePhoto=h=>h.corePhotoIds.find(id=>photos.some(p=>p.id===id));
function buildDrillingUI(){
 const box=text('div','');box.id='drillingMonitoring';box.append(text('h2','鑽探紀錄'));
 const holesTab=$('holes');holesTab.append(text('h2','孔列表'));
 const el=(tag,id,content='',className='')=>{const e=text(tag,content);if(id)e.id=id;if(className)e.className=className;return e;};
 const button=(id,label,onclick,className='')=>{const b=el('button',id,label,className);b.type='button';b.onclick=onclick;return b;};
 function card(number,title,id,parent=box){const section=el('section',id,'','step-card');const heading=text('h3',''),no=el('span','',number,'step-no');heading.append(no,document.createTextNode('　'+title));section.append(heading);parent.append(section);return section;}
 function field(parent,id,label,type='text'){const wrap=text('label',label),input=document.createElement(type==='textarea'?'textarea':'input');if(type!=='textarea')input.type=type;input.id=id;wrap.append(input);parent.append(wrap);return input;}
 function chipGroup(parent,id,title){const wrap=el('div','','','drilling-chip-group'),caption=el('p',id+'Title',title,'drilling-chip-title'),row=el('div',id,'','drilling-chips');row.setAttribute('role','group');row.setAttribute('aria-labelledby',caption.id);wrap.append(caption,row);parent.append(wrap);return wrap;}
 const nudge=el('div','drillingBackupNudge','','drilling-nudge');nudge.hidden=true;nudge.append(el('p','drillingNudgeText'),button('drillingNudgeBackup','去備份',()=>{tab('holes');$('drillingBackup').scrollIntoView({block:'start'});}));box.append(nudge);
 const start=card('01','開始鑽探','drillingStart');
 start.append(button('drillingStartNew','＋ 開新孔',()=>runDrilling(()=>openNewHole())),button('drillingResume','',()=>{const last=lastWorkedHole(drillingHoles);if(last)openDrillingHole(last.id);}),el('p','','之前的孔都在下方「孔列表」分頁，點一下就能跳回去。','export-note'));
 buildPlanCard(card('圖','孔位圖','drillingPlan',holesTab),{el,button});
 const holes=card('01','鑽探孔','drillingHoles',holesTab);
 holes.append(button('drillingNewHole','＋ 開新孔',()=>runDrilling(()=>openNewHole())),el('p','drillingListStatus','','drilling-status'),el('div','drillingHoleList'));
 const editor=card('01','逐層紀錄','drillingEditor');editor.hidden=true;
 const head=el('div','','','drilling-editor-head');head.append(button('drillingBack','← 孔列表',closeDrillingHole),el('p','drillingHoleSummary'));editor.append(head,el('p','drillingProgressWarn','','progress-warn'));
 const form=el('form','drillingForm');form.noValidate=true;form.onsubmit=e=>e.preventDefault();editor.append(form);
 // 每孔先打點（老闆 12-22）：最上面填 GNSS 顯示的高度，換算成海拔和建議深度。
 const gnssSet=document.createElement('fieldset');gnssSet.append(text('legend','GNSS 打點'));form.append(gnssSet);
 const easting=field(gnssSet,'drillingEasting','東距 E'),northing=field(gnssSet,'drillingNorthing','北距 N');
 const gnss=field(gnssSet,'drillingGnss','高度（m）');gnss.parentElement.className='drilling-fact-field';gnss.inputMode='decimal';gnss.maxLength=400;gnss.autocomplete='off';gnss.placeholder='照儀器上的數字填';
 gnssSet.append(button('drillingGnssScan','拍儀器螢幕',()=>openGnssScan()),el('p','drillingGnssStatus','','drilling-status'),el('p','drillingGnssResult','','drill-target'));gnssSet.querySelector('#drillingGnssStatus').setAttribute('role','status');
 for(const input of [easting,northing]){input.parentElement.className='drilling-fact-field';input.inputMode='decimal';input.maxLength=400;input.autocomplete='off';input.placeholder=input===easting?'6 位數':'7 位數';}
 const saveGnss=()=>{const read=readGnssHeight(gnss.value,projectInfo(currentProject).geoidM);editDrillingHole({easting:easting.value.trim().slice(0,60),northing:northing.value.trim().slice(0,60),gnss:gnss.value.trim().slice(0,60),elevation:read?String(read.elevation):''});renderDrillTarget();};
 // 一次掃進整個畫面：座標和高度各歸各欄；沒掃到的欄位保留原值，掃到但分不出高度就留給人填。
 for(const input of [easting,northing,gnss])input.addEventListener('input',()=>{
  const scan=splitGnssScan(input.value);
  if(scan){if(!scan[{drillingEasting:'easting',drillingNorthing:'northing',drillingGnss:'gnss'}[input.id]])input.value='';for(const [to,key] of [[easting,'easting'],[northing,'northing'],[gnss,'gnss']])if(scan[key])to.value=scan[key];}
  saveGnss();
 });
 // 從照片複製的文字常是一行一個數字；單行欄位會吃掉換行、把數字黏在一起，所以自己讀剪貼簿。
 fillGnss=(scan,done)=>{
  const say=message=>{$('drillingGnssStatus').textContent=message;};
  if(!scan)return false;
  for(const [to,key] of [[easting,'easting'],[northing,'northing'],[gnss,'gnss']])if(scan[key])to.value=scan[key];
  saveGnss();
  const missing=[['easting','東距'],['northing','北距'],['gnss','高度']].filter(([key])=>!scan[key]).map(([,label])=>label);
  say(missing.length?`${done}，但${missing.join('、')}沒有讀到，請自己填。`:`${done}，請和儀器螢幕核對。`);return true;
 };
 for(const input of [easting,northing,gnss])input.addEventListener('paste',e=>{if(fillGnss(splitGnssScan(e.clipboardData?.getData('text')),'已貼上'))e.preventDefault();});
 // 東距、北距填反：大小就看得出來。兩欄都填了才對調，只填一欄就搬會被接著填的數字蓋掉。
 for(const input of [easting,northing])input.addEventListener('change',()=>{
  const digits=input.value.normalize('NFKC').match(/\d+(?:\.\d+)?/g);if(digits?.length===1)input.value=digits[0];
  if(gnssPoint({easting:northing.value,northing:easting.value}))[easting.value,northing.value]=[northing.value,easting.value];
  saveGnss();
 });
 // 掃描會帶進「H:」「m」這些字，離開欄位時只留數字。
 gnss.addEventListener('change',()=>{const read=readGnssHeight(gnss.value);if(!read||gnss.value===String(read.value))return;gnss.value=String(read.value);saveGnss();});
 // Filled once when the hole opens, then folded to one line so each layer starts at the top of the screen.
 const basicsSet=document.createElement('fieldset'),basicsFold=el('details','drillingBasics','','drilling-basics'),basics=el('div','drillingBasicsFields');
 basicsFold.append(el('summary','drillingBasicsLine'),basics);basicsSet.append(text('legend','孔基本資料'),basicsFold);form.append(basicsSet);
 const holeNo=field(basics,'drillingHoleNo','孔號'),site=field(basics,'drillingSiteName','遺址名稱'),day=field(basics,'drillingWorkDay','鑽探日期','date');
 function factField(parent,id,label){const wrap=el('div','','','drilling-fact'),row=text('label',label),input=document.createElement('input');row.className='drilling-fact-field';input.type='text';input.id=id;input.maxLength=200;input.autocomplete='off';row.append(input);const chips=el('div',id+'Chips','','drilling-chips drilling-chips-scroll');chips.setAttribute('role','group');chips.setAttribute('aria-label',label+'常用');wrap.append(row,chips);parent.append(wrap);return input;}
 // 天氣、鑽具、地下水位（老闆 12-07）：一個欄位一個值，點選項＝整個換掉；有「__」就選起來讓人打數字。
 function pickField(parent,id,key,label){
  const wrap=el('div','','','drilling-fact'),row=text('label',label),input=document.createElement('input');row.className='drilling-fact-field';input.type='text';input.id=id;input.maxLength=200;input.autocomplete='off';row.append(input);
  const chips=el('div',id+'Chips','','drilling-chips drilling-chips-scroll');chips.setAttribute('role','group');chips.setAttribute('aria-label',label+'選項');wrap.append(row,chips);parent.append(wrap);
  input.addEventListener('input',()=>{editDrillingHole({[key]:input.value.trim()});renderHolePicks();});
 }
 // Photo blocks: 地表照 in the basics (before drilling), 土芯照 in 收孔 (the finished core, which marks the hole done).
 function photoBlock(parent,kind){const {label}=HOLE_PHOTOS[kind],input=document.createElement('input');input.type='file';input.accept='image/*';input.setAttribute('capture','environment');input.id=kind+'PhotoInput';input.className='drilling-file-input';input.tabIndex=-1;input.setAttribute('aria-hidden','true');
  const preview=el('div',kind+'PhotoPreview','','drilling-photo-preview');parent.append(preview,input,button(kind+'PhotoButton','拍'+label,()=>{if(!drillingWorking)input.click();}));
  input.onchange=()=>runDrilling(async()=>{const file=input.files[0];input.value='';if(file)await saveHolePhoto(kind,file);});}
 const surface=factField(basics,'drillingSurface','地表現況');photoBlock(basics,'surface');
 for(const [id,key,label] of HOLE_PICKS.filter(p=>p[1]!=='groundwater'))pickField(basics,id,key,label);
 holeNo.maxLength=20;holeNo.autocomplete='off';holeNo.setAttribute('autocapitalize','characters');site.maxLength=100;site.autocomplete='off';
 holeNo.addEventListener('input',()=>{editDrillingHole({holeNo:holeNo.value.trim()});renderDrillTarget();});
 holeNo.addEventListener('change',()=>{renderProgressWarn();shareProgressSoon();const hole=drillingHole();if(hole)for(const kind of Object.keys(HOLE_PHOTOS))renderHolePhotos(hole,kind);});
 site.addEventListener('input',()=>{try{safeGetLocalStorage()?.setItem(projectKey(DRILLING_SITE_KEY,currentProject),site.value.trim());}catch{}editDrillingHole({siteName:site.value.trim()});});
 day.addEventListener('input',()=>{if(validDay(day.value))editDrillingHole({workDay:day.value});else drillingSay('請選擇鑽探日期');});
 // 改了鑽探日期：這孔記在別天的照片要不要一起搬（老闆 12-22）。
 day.addEventListener('change',()=>runDrilling(async()=>{
  const hole=drillingHole(),to=day.value;if(!hole||!validDay(to))return;
  const ids=holePhotoIds(hole).filter(id=>{const p=photos.find(p=>p.id===id);return p&&workDayOf(p)!==to;});
  if(!ids.length||!confirm(`這孔有 ${ids.length} 張照片記在別天，要一起改到 ${to} 嗎？\n照片編號會接在 ${to} 的照片後面重新編，拍照時間不變。`))return;
  await drillingSaving;const n=await db.movePhotosToDay(ids,to,currentProject);await load();
  drillingSay(`已把這孔 ${n} 張照片改到 ${to}`);
 }));
 const layers=document.createElement('fieldset');layers.append(text('legend','分層'),el('p','drillingDepth'),el('p','drillingTarget','','drill-target'),el('ol','drillingLayers'));form.append(layers);
 const layerForm=el('fieldset','drillingLayerForm');layerForm.append(el('legend','drillingLayerLegend','新增一層'),el('p','drillingLayerStart'));form.append(layerForm);
 const copy=el('div','drillingCopyRow','','drilling-copy-row');copy.append(button('drillingCopyAbove','複製上一層',()=>copyLayerFrom('above')),button('drillingCopyPrevHole','複製上一孔同層',()=>copyLayerFrom('previousHole')));layerForm.append(copy);
 // 本案常見土層（老闆 12-22）：點一下帶入土色、土質和一段描述；再點一次換一種說法。
 const presetRow=el('div','drillingPresetRow','','drilling-preset-row');presetRow.append(el('p','drillingPresetTitle','本案常見土層','drilling-preset-title'),el('div','drillingPresetChips','','drilling-chips drilling-chips-scroll'),el('div','drillingPresetWants','','drilling-chips drilling-preset-wants'),el('div','drillingPresetNotes','','drilling-preset-notes'),button('drillingPresetClose','收起描述',closePresetNotes));layerForm.append(presetRow);
 const to=field(layerForm,'drillingLayerTo','底部深度（cm）');to.inputMode='numeric';to.pattern='[0-9]*';to.enterKeyHint='done';to.autocomplete='off';
 to.parentElement.className='drilling-depth-field';to.addEventListener('input',()=>{drillingForm.to=to.value;saveLayerDraft();});
 to.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();to.blur();}});
 chipGroup(layerForm,'drillingColorChips','土色');
 const soil=chipGroup(layerForm,'drillingSoilChips','土質'),other=document.createElement('input');other.type='text';other.id='drillingSoilOther';other.placeholder='輸入其他土質';other.maxLength=40;other.setAttribute('aria-label','其他土質');other.hidden=true;soil.append(other);
 other.addEventListener('input',()=>{drillingForm.soil=other.value;saveLayerDraft();});
 const note=field(layerForm,'drillingLayerNote','備註','textarea');note.rows=5;note.maxLength=2000;initAutoGrow([note]);
 note.parentElement.className='drilling-note-field';
 const trackCaret=()=>{drillingNoteCaret=note.selectionStart>=note.value.length?null:note.selectionStart;};
 const updateNoteValue=()=>{const had=Boolean(drillingForm.note.trim());drillingForm.note=note.value;if(had&&!drillingForm.note.trim())drillingSuggestMode='next';trackCaret();saveLayerDraft();};
 note.addEventListener('input',e=>{updateNoteValue();if(!e.isComposing)renderNoteSuggest();});
 note.addEventListener('compositionend',()=>{updateNoteValue();renderNoteSuggest();});
 for(const type of ['click','keyup','focus'])note.addEventListener(type,e=>{trackCaret();if(!e.isComposing)renderNoteSuggest();});
 note.addEventListener('select',trackCaret);
 // Enter jumps to the next blank a phrase left, so 「__至__公分」 is: type, Enter, type.
 note.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing)return;const slot=firstSlot(note.value);if(slot){e.preventDefault();note.setSelectionRange(...slot);}});
 const suggestModes=el('div','drillingSuggestModes','','drilling-suggest-modes');
 suggestModes.setAttribute('role','group');suggestModes.setAttribute('aria-label','備註建議模式');suggestModes.hidden=true;
 for(const [mode,label] of [['next','接下一句'],['rephrase','換句話說'],['detail','補一句']]){
  const b=el('button','',label);b.type='button';b.dataset.mode=mode;b.setAttribute('aria-pressed',String(mode==='next'));
  b.addEventListener('pointerdown',e=>e.preventDefault());
  b.addEventListener('mousedown',e=>e.preventDefault());
  b.onclick=()=>{if(b.disabled)return;drillingSuggestMode=mode;renderNoteSuggest();};
  suggestModes.append(b);
 }
 const suggest=el('div','drillingNoteSuggest','','drilling-chips drilling-chips-scroll');
 suggest.setAttribute('role','group');suggest.setAttribute('aria-label','建議片語');suggest.hidden=true;
 // 要素常駐清單（老闆 12-07）：備註下方一排 ✓／✗，點 ✗ 建議列換成那個要素的寫法。
 const facts=el('div','drillingNoteFacts','','fact-checklist');facts.setAttribute('role','group');facts.setAttribute('aria-label','這層備註的要素（點 ✗ 補上）');
 layerForm.append(facts,suggestModes,suggest);
 const morePhrases=el('details','drillingMorePhrases');morePhrases.append(text('summary','更多片語'));
 const picker=el('div','drillingPhrasePicker','','drilling-chip-group');
 const tabs=el('div','drillingPhraseTabs','','drilling-chips drilling-chips-scroll drilling-phrase-tabs'),chips=el('div','drillingNoteChips','','drilling-chips drilling-chips-scroll');
 tabs.setAttribute('role','group');tabs.setAttribute('aria-label','備註片語分類');chips.setAttribute('role','group');chips.setAttribute('aria-label','備註片語（點一下加入，左右滑看更多）');
 picker.append(tabs,chips);morePhrases.append(picker);layerForm.append(morePhrases);
 const layerActions=el('div','','','drilling-layer-actions');layerActions.append(button('drillingAddLayer','加入此層',()=>runDrilling(submitLayer)),button('drillingCancelLayer','取消編輯',()=>{drillingForm=emptyLayerForm();drillingSuggestMode='next';saveLayerDraft();renderDrillingEditor();}));layerForm.append(layerActions);
 // 收孔: written when the hole ends, so it sits after the layers.
 const core=el('div','drillingCore','','drilling-core');core.append(text('h4','收孔'));form.append(core);
 pickField(core,...HOLE_PICKS.find(p=>p[1]==='groundwater'));
 const endReason=factField(core,'drillingEndReason','終孔原因');photoBlock(core,'core');
 // Same chain as 備註: typing completes from that field's phrases, a finished phrase offers what usually follows. IME composition waits for compositionend.
 for(const [input,key] of [[surface,'surface'],[endReason,'endReason']]){
  input.addEventListener('input',e=>{editDrillingHole({[key]:input.value.trim()});if(!e.isComposing)renderHoleFacts();});
  input.addEventListener('compositionend',()=>renderHoleFacts());
  for(const type of ['click','keyup','focus'])input.addEventListener(type,e=>{if(!e.isComposing)renderHoleFacts();});
 }
 const bottom=el('div','','','drilling-bottom-row');bottom.append(button('drillingNextHole','＋ 開新孔',()=>runDrilling(()=>openNewHole())),button('drillingDeleteHole','刪除此孔',()=>runDrilling(removeDrillingHole),'danger'));
 editor.append(el('p','drillingStatus','','drilling-status'),bottom);
 editor.querySelector('#drillingStatus').setAttribute('role','status');
 const output=card('02','輸出鑽探紀錄','drillingOutput',holesTab);
 output.append(el('p','','預設勾選已完成的孔，依孔號排序；有填 GNSS 打點的會帶入座標和換算後的海拔高度，沒填的留空；標準高一律留空。鑽探紀錄與土芯照存在本機 App 裡；請用下方「03 備份」定期備份到雲端硬碟。','export-note'),el('ul','drillingExportList'));
 output.append(button('drillingDownload','下載 Word',()=>runDrilling(downloadDrillingDoc)));
 const cloud=el('details','drillingCloud');cloud.append(text('summary','上傳為 Google 文件'));
 const folder=document.createElement('input');folder.type='hidden';folder.id='drillingFolder';
 const path=document.createElement('input');path.id='drillingFolderPath';path.readOnly=true;path.placeholder='尚未選擇資料夾';const folderLabel=text('label','鑽探紀錄的 Google 雲端資料夾');folderLabel.append(path);
 cloud.append(folder,folderLabel,button('drillingConnect','連線 Google 帳號',()=>runDrilling(async()=>{await authorize();$('drillingExportStatus').textContent='Google 已連線，請選擇資料夾';})),button('drillingBrowseFolder','選擇雲端資料夾',()=>{if(!hasToken()){$('drillingExportStatus').textContent='尚未登入 Google，請先按「連線 Google 帳號」。';return;}openDriveFolderBrowser('drilling');}),button('drillingUpload','上傳為 Google 文件',()=>runDrilling(uploadDrillingDoc)));
 output.append(cloud,button('drillingCsv','匯出孔資料 CSV',()=>runDrilling(downloadDrillingCsv)),el('p','drillingExportStatus','','drilling-status'));
 output.querySelector('#drillingExportStatus').setAttribute('role','status');
 const backup=card('03','備份','drillingBackup',holesTab);
 backup.append(el('p','drillingBackupLast','','drilling-backup-last'),el('p','drillingBackupGap','','drilling-backup-gap'),button('drillingBackupCloud','備份到雲端硬碟',()=>runDrilling(backupToCloud)),el('p','backupCloudLast','','drilling-backup-last'),backupFolderBlock(),button('drillingBackupNow','改成下載 .tar 到手機',()=>runDrilling(backupFromDrilling),'backup-download'),el('p','drillingBackupStatus','','drilling-status'),el('p','drillingPersist','','export-note'),el('p','','鑽探孔與土芯照只存在這支手機的 App 裡，不會自動上傳。「下載 .tar」是所有專案的完整備份。「備份到雲端硬碟」只備份這個專案、從上面日期起的照片和這個專案的全部鑽探孔，而且只傳雲端還沒有的照片；工地訊號差時每天按一次就好，要補舊的日子就把日期往前改。照片放在備份資料夾裡的「備份照片」，不會在手機留下檔案；請不要刪「備份照片」裡的檔案，否則依賴它們的備份就還原不了。','export-note'));
 backup.querySelector('#drillingBackupStatus').setAttribute('role','status');
 holesTab.append(advancedExport('drillingOtherExport'));
 const dialog=el('dialog','munsellDialog');dialog.setAttribute('aria-labelledby','munsellHeading');
 const top=el('div','','','dialog-heading');top.append(el('h3','munsellHeading','選擇土色（Munsell）'),button('closeMunsell','關閉',()=>dialog.close()));
 dialog.append(top,el('div','munsellTabs','','munsell-tabs'),el('div','munsellGrid','','munsell-grid'),el('p','','色塊僅供參考：螢幕顏色和實體色票不同，請以實體色票比對後點選。','export-note'));
 top.firstChild.onclick=tapSoilTrialSwitch;dialog.addEventListener('close',endSoil);
 document.body.append(dialog);
 return box;
}
function hydrateDrillingUI(){
 if(drillingProject===currentProject){renderDrilling();return;}
 askDrillingPersistence();
 setTimeout(()=>storeOcrOffline().catch(()=>{}),8000);
 drillingProject=currentProject;drillingHoles=[];drillingOpenId=null;drillingForm=emptyLayerForm();drillingSuggestMode='next';drillingExportChoice=new Map();drillingListKey='';loadProgress();loadPlan();
 const key=projectKey(DRILLING_FOLDER_KEY,currentProject),folder=readOptionalSetting(key)||'';$('drillingFolder').value=folder;$('drillingFolderPath').value=savedFolderPath(key,folder)||(folder?'已儲存的資料夾（請重新選擇）':'');
 renderDrilling();drillingSay('正在讀取本機鑽探紀錄…');
 const generation=++drillingGeneration,project=currentProject;
 getHoles(project).then(raw=>{
  if(generation!==drillingGeneration)return;
  let unreadable=0;drillingHoles=raw.flatMap(h=>{try{return [validateHole(h)];}catch{unreadable++;return [];}});
  progressHolesRead=!unreadable;runProgress();
  const open=readOptionalSetting(projectKey(DRILLING_OPEN_KEY,project));
  if(drillingHoles.some(h=>h.id===open))openDrillingHole(open,{scroll:false});else renderDrilling();
  drillingSay(unreadable?`有 ${unreadable} 孔資料無法讀取，已保留原資料、未顯示`:'');
 },error=>{if(generation===drillingGeneration)drillingSay('鑽探紀錄讀取失敗：'+error.message);});
}
// Every change is written at once; writes queue in order so the last edit wins.
function saveDrillingHole(next){
 const before=drillingHoles.find(h=>h.id===next.id);if(before)next={...next,endReason:followDepth(next.endReason,holeDepth(before),holeDepth(next))};
 const hole=validateHole({...next,updatedAt:Date.now()});
 drillingHoles=drillingHoles.some(h=>h.id===hole.id)?drillingHoles.map(h=>h.id===hole.id?hole:h):[...drillingHoles,hole];
 drillingPendingSaves++;shareProgressSoon();
 const write=drillingSaving.then(()=>putHole(hole)).finally(()=>{drillingPendingSaves--;});
 drillingSaving=write.then(()=>{drillingSaveError=null;},error=>{drillingSaveError=error;drillingSay('鑽探紀錄未存入本機：'+error.message);});
 return write;
}
function editDrillingHole(patch){
 const hole=drillingHole();if(!hole)return;
 try{saveDrillingHole({...hole,...patch}).catch(()=>{ /* Shown by the save queue. */ });}catch(error){drillingSay('未存入：'+error.message);return;}
 renderPlan();renderDrillingList();renderDrillingSummary();renderDrillingBackup();
}
// ── 孔位圖：匯入的預定孔位，只存在這支手機；狀態由孔號對到本機的鑽探孔 ──
const DRILLING_PLAN_KEY='field-drilling-plan';
let drillPlan=null,drillMap=null,planSelected=null,planMe=null,planWatch=null,planHeading=null,planHeadingAt=0,planGoal=null,planCompass=false,planFilter='all';
const PLAN_STATES={todo:'未鑽',claimed:'準備鑽',drilling:'鑽探中',done:'完成'};
function buildPlanCard(box,{el,button}){
 const file=el('input','planFile','','drilling-file-input');file.type='file';file.accept='.csv,.txt,text/csv,text/comma-separated-values,text/plain,application/vnd.ms-excel';file.tabIndex=-1;file.setAttribute('aria-hidden','true');
 file.onchange=async()=>{const chosen=file.files[0];file.value='';if(chosen)await importPlan(chosen);};
 const body=el('div','planBody');body.hidden=true;
 const legend=el('p','planLegend','','plan-legend');for(const state of Object.keys(PLAN_STATES)){const item=el('span');item.dataset.state=state;item.append(el('i'),el('span','plan-'+state));legend.append(item);}
 const lack=el('span');lack.dataset.state='missing';lack.append(el('i'),el('span','','缺打點'));legend.append(lack);
 const filters=el('div','planFilters','','drilling-chips plan-filters');filters.setAttribute('role','group');filters.setAttribute('aria-label','篩選顯示的孔');
 const frame=el('div','','','plan-frame'),canvas=el('canvas','planMap');canvas.setAttribute('role','img');
 const zoom=el('div','','','plan-zoom');for(const [label,name,act] of [['＋','放大',()=>drillMap.zoomBy(2)],['－','縮小',()=>drillMap.zoomBy(.5)],['全','看全部孔位',()=>drillMap.fit()]]){const b=button('',label,act);b.setAttribute('aria-label',name);zoom.append(b);}
 frame.append(canvas,el('span','','北 ↑','plan-north'),zoom);
 const find=el('div','','','plan-find'),query=el('input','planQuery');query.type='text';query.placeholder='輸入孔號，例如 A012';query.maxLength=20;query.autocomplete='off';query.enterKeyHint='search';query.setAttribute('aria-label','找孔號');query.setAttribute('autocapitalize','characters');
 const search=()=>{const hit=drillPlan&&findPoint(drillPlan.points,query.value);if(!hit){$('planStatus').textContent=query.value.trim()?`孔位裡沒有 ${query.value.trim()}`:'請先輸入孔號';return;}$('planStatus').textContent='';query.blur();pickPlanPoint(hit.no,true);};
 query.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();search();}});find.append(query,button('planFind','找孔',search));
 const pick=el('div','planPick','','plan-pick');pick.setAttribute('role','status');
 const guide=el('div','planGuide','','plan-guide');guide.hidden=true;guide.setAttribute('role','status');
 const arrow=el('div','planArrow','','plan-arrow');arrow.setAttribute('aria-hidden','true');arrow.innerHTML='<svg viewBox="0 0 100 100"><path class="plan-arrow-head" d="M50 6 L84 84 L50 66 L16 84 Z"/><g class="plan-arrow-here"><circle cx="50" cy="50" r="42"/><path d="M30 52 L45 66 L71 36"/></g></svg>';
 const words=el('div','','','plan-guide-text');words.append(el('strong','planGuideTitle'),el('p','planGuideTurn'),el('p','planGuideNote'));guide.append(arrow,words);
 body.append(filters,legend,frame,el('div','planFilterList','','plan-filter-list'),button('planLocate','顯示我的位置和方向',togglePlanLocation),guide,el('p','planHere','','plan-here'),pick,find);
 buildProgressBox(box,{el,button});
 box.append(el('p','planIntro','匯入孔位 CSV（孔號和 TWD97 座標），就能在圖上看到每一孔的位置和進度。','export-note'),body,el('p','planStatus','','drilling-status'),button('planShare','匯出進度 CSV 給同事',sharePlanProgress),button('planImport','匯入孔位 CSV',()=>file.click()),file,el('p','planNote','','export-note'));
 box.querySelector('#planStatus').setAttribute('role','status');
 drillMap=createDrillMap(canvas,{onPick:no=>pickPlanPoint(no)});
}
function loadPlan(){stopPlanLocation();drillPlan=readPlan(readOptionalSetting(projectKey(DRILLING_PLAN_KEY,currentProject)));planSelected=null;planFilter='all';$('planStatus').textContent='';$('planQuery').value='';drillMap.select(null);drillMap.setPoints(drillPlan?planStatus(drillPlan.points,[]):[],{fit:true});}
// ── 共用進度：各組的手機互相看到哪些孔要鑽、正在鑽、鑽完（老闆 12-23）──
const PROGRESS_KEY='field-drilling-progress',PROGRESS_DEVICE_KEY='field-progress-device';
// 本機預覽只連本機的測試伺服器，不會寫進正式的進度表。
const PROGRESS_URL=(['localhost','127.0.0.1'].includes(location.hostname)?'http://localhost:8797':'https://field-api.withyuhe.com')+'/v1/progress/sync';
let progress=null,progressTeam=1,progressHolesRead=false,progressTimer=0,progressNote='';
function progressDevice(){const s=safeGetLocalStorage();let id=s?.getItem(PROGRESS_DEVICE_KEY);if(!id){id=crypto.randomUUID();s?.setItem(PROGRESS_DEVICE_KEY,id);}return id;}
const progressLocal=state=>localStates(drillingHoles,state.claims,Date.now());
function saveProgress(state){try{const s=safeGetLocalStorage(),key=projectKey(PROGRESS_KEY,drillingProject);if(state)s?.setItem(key,JSON.stringify(state));else s?.removeItem(key);}catch{ /* Still shared while the app stays open. */ }}
function buildProgressBox(box,{el,button}){
 const wrap=el('div','progressBox','','progress-box');
 const join=el('details','progressJoin');join.append(el('summary','','和其他組即時共用進度'),el('p','','輸入工作隊代碼並選組別，每組就能看到哪些孔有人要鑽、正在鑽、鑽完了。只會傳孔號、狀態、組別和時間。','export-note'));
 const code=el('input','progressCode');code.type='text';code.maxLength=20;code.autocomplete='off';code.placeholder='工作隊代碼';code.setAttribute('aria-label','工作隊代碼');code.setAttribute('autocapitalize','characters');code.spellcheck=false;
 join.append(code,el('div','progressJoinTeams','','drilling-chips'),button('progressJoinButton','加入',()=>joinProgress()));
 const live=el('div','progressLive');live.hidden=true;live.append(el('strong','progressTitle'),el('p','progressState'),el('p','progressTeams'),el('p','progressWarn','','progress-warn'));
 const settings=el('details','progressSettings');settings.append(el('summary','','換組或停止共用'),el('div','progressTeamPick','','drilling-chips'),button('progressLeave','停止共用',leaveProgress));live.append(settings);
 const note=el('p','progressNote','','drilling-status');note.setAttribute('role','status');wrap.append(join,live,note);box.append(wrap);
 progress=createProgressSync({url:PROGRESS_URL,device:progressDevice(),save:saveProgress,
  getLocal:state=>({local:progressLocal(state),holesLoaded:progressHolesRead,hold:!progressHolesRead||document.activeElement===$('drillingHoleNo')}),
  onChange:({changed,lost})=>{if(progress.status==='ok'&&progressNote.startsWith('還沒傳出去'))progressNote='';if(lost.length)progressNote=lost.map(l=>`${otherText(l.no,l.other)}，已取消你們的占孔`).join('\n');if(changed)renderPlan();renderProgress();}});
}
function loadProgress(){progressHolesRead=false;progressNote='';const state=readProgress(readOptionalSetting(projectKey(PROGRESS_KEY,currentProject)));progress.use(state);if(state)progressTeam=state.team;renderProgress();}
function runProgress(){if(progressHolesRead&&drillingProject===currentProject&&!document.hidden)progress?.resume();else progress?.pause();}
// 改了孔況就送出；連續修改合成一次。
function shareProgressSoon(){if(!progress?.state)return;clearTimeout(progressTimer);progressTimer=setTimeout(()=>{if(!document.hidden)progress.sync();},1200);}
document.addEventListener('visibilitychange',runProgress);window.addEventListener('online',()=>{if(!document.hidden)progress?.sync();});
function renderProgress(){
 const state=progress?.state;$('progressJoin').hidden=!!state;$('progressLive').hidden=!state;$('progressNote').textContent=progressNote;
 const teams=pick=>TEAMS.map(n=>chipButton(`第 ${n} 組`,n===(state?.team??progressTeam),()=>pick(n)));
 if(!state){$('progressJoinTeams').replaceChildren(...teams(n=>{progressTeam=n;renderProgress();}));renderProgressWarn();return;}
 const now=Date.now(),local=progressLocal(state),clash=collisions(local,state,now),at=state.lastOk?clock(state.lastOk):'';
 $('progressTitle').textContent=`共用進度 · 你是第 ${state.team} 組`;
 $('progressState').textContent=progress.status==='denied'?'工作隊代碼已更換或無效，請停止共用後用新代碼加入。':progress.status==='offline'?`連不上網路，目前顯示 ${at||'之前'} 的進度；恢復後會自動補傳。`:at?`${at} 更新`:'正在連線…';
 $('progressBox').dataset.status=progress.status;
 $('progressTeams').textContent=teamLines(local,state,now).join('\n')||'目前沒有人在鑽。';
 $('progressWarn').textContent=clash.map(c=>`撞孔：你們和第 ${c.other.team} 組都開了 ${c.no}`).join('\n');
 $('progressTeamPick').replaceChildren(...teams(n=>{const s=progress.state;progressTeam=n;progress.update({...s,team:n,acked:Object.fromEntries(Object.entries(s.acked).filter(([,a])=>a.state==='done'))});renderProgress();renderPlan();progress.sync();}));
 renderProgressWarn();
}
// 逐層紀錄頁最上面：這一孔別組已經在鑽或鑽完。
function renderProgressWarn(){
 const box=$('drillingProgressWarn'),state=progress?.state,hole=drillingHole();if(!box)return;
 const other=state&&hole?othersByHole(state,Date.now()).get(holeKey(hole.holeNo)):null;
 box.textContent=other&&other.team!==state.team&&hole.status!=='done'?`${otherText(holeName(hole),other)}，請先確認有沒有重複。`:'';
}
async function joinProgress(){
 const code=normalizeCode($('progressCode').value);if(code.length!==10){progressNote='工作隊代碼是 10 個英文字母和數字，請再核對。';renderProgress();return;}
 progressNote='正在連線…';renderProgress();progress.use(emptyProgress(code,progressTeam));const joined=progress.state;
 const ok=await progress.sync();if(progress.state&&progress.state.code!==joined.code)return;
 if(ok){progressNote='';$('progressCode').value='';runProgress();}
 else{progressNote=progress.status==='denied'?'沒有這個代碼，請再核對。':'連不上，請確認網路後再加入。';progress.use(null);saveProgress(null);}
 renderProgress();renderPlan();
}
async function leaveProgress(){
 if(!confirm('停止共用進度？這支手機的鑽探紀錄不受影響，但看不到其他組，其他組也看不到你們之後的進度。'))return;
 const state=progress.state;if(state&&Object.keys(state.claims).length){progress.update({...state,claims:{}});await progress.sync();}
 progress.use(null);saveProgress(null);progressNote='已停止共用。';renderProgress();renderPlan();
}
async function toggleClaim(no){
 const state=progress.state;if(!state)return;const key=holeKey(no),claims={...state.claims},had=key in claims&&progressLocal(state).get(key)?.state==='claimed';
 if(had)delete claims[key];else claims[key]={no,at:Date.now()};
 progressNote='';progress.update({...state,claims});renderPlan();renderProgress();
 const ok=await progress.sync();if(!ok&&!had)progressNote=`還沒傳出去：其他組暫時看不到你們要鑽 ${no}，恢復連線後會自動補傳。`;
 renderPlan();renderProgress();
}
// 開孔前先問最新進度（最多等 2.5 秒），別組已經要鑽、在鑽或鑽完就先提醒。
async function clearToDrill(no){
 if(!progress.state||!no)return true;
 const other=othersByHole(progress.state,Date.now()).get(holeKey(no));
 return !inTheWay(other,progress.state.team)||confirm(`${otherText(no,other)}。\n還是要開 ${no} 嗎？`);
}
const freshProgress=()=>progress.state?Promise.race([progress.sync(),new Promise(r=>setTimeout(r,2500))]):null;
const planPoints=()=>{const points=planStatus(drillPlan.points,drillingHoles),state=progress?.state;return state?withLive(points,state,progressLocal(state),Date.now()):points;};
async function importPlan(file){
 try{
  const points=parsePlan(await file.text()),plan={name:file.name,importedAt:Date.now(),points},before=drillPlan?.points.length;
  const storage=safeGetLocalStorage();if(!storage)throw Error('這個瀏覽器不能儲存孔位');storage.setItem(projectKey(DRILLING_PLAN_KEY,currentProject),storePlan(plan));
  const known=planCounts(planStatus(points,[]));
  loadPlan();renderPlan();$('planStatus').textContent=`已匯入 ${points.length} 孔（${points[0].no}～${points.at(-1).no}）${known.done+known.drilling?`，帶入進度：完成 ${known.done}、鑽探中 ${known.drilling}`:''}${before?`，取代原本的 ${before} 孔；已寫的鑽探紀錄不受影響`:''}`;
 }catch(error){$('planStatus').textContent='未匯入：'+error.message+(drillPlan?'。原本的孔位還在':'');}
}
// 把全部孔位的進度交給同事（老闆 12-23）：同事在自己的 App 匯入就看得到，GIS 也能開。先試分享選單，不行就下載。
async function sharePlanProgress(){
 if(!drillPlan)return;
 const now=new Date(),two=n=>String(n).padStart(2,'0'),name=`孔位進度_${projectInfo(currentProject).shortName}_${now.getFullYear()}${two(now.getMonth()+1)}${two(now.getDate())}_${two(now.getHours())}${two(now.getMinutes())}.csv`;
 const points=planPoints(),counts=planCounts(points),off=holesOffPlan(points,drillingHoles).length;
 const file=new File([progressCsv(points,{dateOf:h=>h.workDay,depthOf:holeDepth})],name,{type:'text/csv'}),say=how=>{$('planStatus').textContent=`${how}：完成 ${counts.done}、鑽探中 ${counts.drilling}、未鑽 ${counts.todo}${off?`。另有 ${off} 孔的孔號不在圖上，沒有放進去`:''}`;};
 try{if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:name});say('已交出進度');return;}}catch(error){if(error.name==='AbortError')return;}
 downloadBlob(file,name);say('已下載進度 CSV');
}
// 篩選孔位（老闆 12-22）：先開孔後補打點時，看得出哪些還沒打。沒選到的孔縮成淡點，保留相對位置。
function renderPlanFilters(points){
 const off=holesOffPlan(points,drillingHoles),offBy={all:[],todo:[],missing:off.filter(h=>!isSurveyed(h)),surveyed:off.filter(h=>isSurveyed(h)),day:off.filter(h=>h.workDay===activeDay)};
 const [,month,date]=activeDay.split('-'),labels={all:'全部',missing:'缺打點',day:`${Number(month)}/${Number(date)} 的孔`,surveyed:'已打點',todo:'未鑽'},pick=key=>points.filter(p=>PLAN_FILTERS[key](p,activeDay));
 const shown=pick(planFilter),key=JSON.stringify([planFilter,activeDay,drillPlan.importedAt,Object.keys(labels).map(k=>pick(k).length),shown.map(p=>[p.no,isSurveyed(p.hole,p)]),(offBy[planFilter]).map(h=>[h.id,h.holeNo,isSurveyed(h)])]);
 // 定位時每秒重畫：內容沒變就不換按鈕，免得正按下去就被換掉。
 if($('planFilters').dataset.key===key)return shown;$('planFilters').dataset.key=key;
 $('planFilters').replaceChildren(...Object.entries(labels).map(([key,label])=>chipButton(`${label} ${pick(key).length+offBy[key].length}`,planFilter===key,()=>{planFilter=key;planSelected=null;drillMap.select(null);drillMap.fit();renderPlan();})));
 const list=$('planFilterList'),listed=planFilter==='missing'||planFilter==='day';list.hidden=!listed;
 if(listed){
  const mark=done=>planFilter==='day'?done?' ✓':' 缺打點':'';
  const chips=[...shown.map(p=>chipButton(p.no+mark(isSurveyed(p.hole,p)),false,()=>pickPlanPoint(p.no,true))),...offBy[planFilter].map(h=>chipButton(`${holeName(h)}（不在圖上）${mark(isSurveyed(h))}`,false,()=>openDrillingHole(h.id)))];
  const row=text('div','');row.className='drilling-chips';row.append(...chips);
  list.replaceChildren(text('p',chips.length?planFilter==='missing'?'已開孔但座標或高度還沒填齊，點孔號可以找到它：':'點孔號可以找到它：':planFilter==='missing'?'開過的孔都打點了。':'這個工作日還沒有孔。'),row);
 }
 return shown;
}
function renderPlan(){
 const on=!!drillPlan;$('planBody').hidden=!on;$('planIntro').hidden=on;$('planImport').textContent=on?'換一份孔位／進度 CSV':'匯入孔位 CSV';$('planShare').hidden=!on;
 $('planNote').textContent=on?`${drillPlan.name}，${new Date(drillPlan.importedAt).toLocaleDateString('zh-TW')} 匯入。孔位只存在這支手機，不在 .tar 備份裡；${!progress?.state&&drillPlan.points.some(p=>p.progress)?'進度是匯入檔案當時的，加上這支手機上的鑽探孔；同一孔以這支手機的紀錄為準':progress?.state?'進度包含各組共用的孔':'進度只算這支手機上的鑽探孔'}。`:'';
 if(!on)return;
 const points=planPoints(),counts={...planCounts(points),claimed:points.filter(p=>p.state==='claimed').length};
 document.querySelector('#planLegend [data-state="claimed"]').hidden=!progress?.state;
 for(const [state,label] of Object.entries(PLAN_STATES))$('plan-'+state).textContent=`${label} ${counts[state]}`;
 $('planMap').setAttribute('aria-label',`孔位圖，共 ${counts.total} 孔，完成 ${counts.done}，鑽探中 ${counts.drilling}，${counts.claimed?`準備鑽 ${counts.claimed}，`:''}未鑽 ${counts.todo}`);
 const shown=renderPlanFilters(points);
 drillMap.setPoints(points.map(p=>({...p,dim:!shown.includes(p),missing:PLAN_FILTERS.missing(p)})));drillMap.setPosition(planMe);
 const here=$('planHere');here.hidden=!planMe;
 if(planMe){const near=nearestPoint(points,planMe),todo=nearestPoint(points.filter(p=>p.state==='todo'),planMe),say=p=>`${p.no}，${directionTo(planMe,p)}方 ${Math.round(distanceTo(planMe,p))} 公尺`;
  here.textContent=`最近的孔：${say(near)}${todo&&todo.no!==near.no?`\n最近的未鑽孔：${say(todo)}`:''}\n手機定位誤差約 ±${Math.round(planMe.accuracyM)} 公尺，只能帶你走到附近，孔位仍以現場放樣為準。`;}
 planGoal=planMe?points.find(p=>p.no===planSelected)??nearestPoint(planFilter==='all'?points.filter(p=>p.state==='todo'):shown,planMe):null;drillMap.setTarget(planGoal?.no??null);renderPlanGuide();
 const box=$('planPick'),point=points.find(p=>p.no===planSelected);
 if(!point){box.replaceChildren(text('p','點圖上的孔，可以看孔號、座標和進度。'));return;}
 const depth=drillDepth(point,point.hole?.elevation,projectInfo(currentProject).targetM);
 const go=text('button',point.hole?'打開這孔的紀錄':`開 ${point.no} 的鑽探紀錄`);go.type='button';go.id='planOpen';
 const claim=progress?.state&&!point.hole&&(point.state==='todo'||point.ownClaim)?text('button',point.ownClaim?`取消占孔 ${point.no}`:`我們要鑽 ${point.no}（先占孔）`):null;if(claim){claim.type='button';claim.id='planClaim';claim.onclick=()=>toggleClaim(point.no);}
 go.onclick=()=>{if(point.hole)openDrillingHole(point.hole.id);else runDrilling(()=>openNewHole(point.no));};
 box.replaceChildren(text('strong',`${point.no} · ${PLAN_STATES[point.state]}${isSurveyed(point.hole,point)?' · 已打點':PLAN_FILTERS.missing(point)?' · 缺打點':''}`),...point.other?[text('p',otherText(point.no,point.other))]:!point.hole&&!point.ownClaim&&point.state!=='todo'?[text('p','進度來自匯入的 CSV，這支手機沒有這孔的紀錄。')]:[],...depth?[text('p',drillTargetText(depth))]:[],text('p',`東距 ${point.x.toFixed(2)}　北距 ${point.y.toFixed(2)}（TWD97）`),...claim?[claim]:[],...planMe?[text('p',`從你的位置往${directionTo(planMe,point)}方 ${Math.round(distanceTo(planMe,point))} 公尺`)]:[],go);
}
// The arrow turns with the phone when there is a compass; without one it is drawn on the north-up map's terms.
function renderPlanGuide(){
 const box=$('planGuide');box.hidden=!planGoal;if(!planGoal)return;
 const d=distanceTo(planMe,planGoal),bearing=bearingTo(planMe,planGoal),fresh=planHeading!==null&&Date.now()-planHeadingAt<3000,here=arrived(d,planMe.accuracyM);
 box.dataset.arrived=String(here);box.dataset.compass=String(fresh);
 $('planArrow').style.transform=`rotate(${fresh?turnAngle(bearing,planHeading):bearing}deg)`;
 $('planGuideTitle').textContent=`${planGoal.no}${planSelected?'':`（最近的${{all:'未鑽孔',missing:'缺打點孔',day:'這天的孔',surveyed:'已打點孔',todo:'未鑽孔'}[planFilter]}）`}　${Math.round(d)} 公尺`;
 $('planGuideTurn').textContent=here?'已到附近，請找現場樁位':fresh?turnText(turnAngle(bearing,planHeading)):`往${directionTo(planMe,planGoal)}方`;
 $('planGuideNote').textContent=here?`手機定位誤差約 ±${Math.round(planMe.accuracyM)} 公尺，再近就分不出來`:fresh?'手機平拿、上緣朝前，箭頭指向孔':planCompass?'指北針暫時沒有讀數，箭頭以地圖上方為北':'這支手機沒有指北針讀數，箭頭以地圖上方為北';
}
function onPlanHeading(e){
 const angle=screen.orientation?.angle??window.orientation??0,next=screenHeading(e,angle);if(next===null)return;
 if(e.type==='deviceorientation'&&!Number.isFinite(e.webkitCompassHeading))return; // Android's plain event is relative; its absolute twin carries the compass.
 planCompass=true;planHeading=smoothHeading(Date.now()-planHeadingAt<3000?planHeading:null,next);planHeadingAt=Date.now();drillMap.setHeading(planHeading);if(planGoal)renderPlanGuide();
}
function startPlanCompass(){
 const E=window.DeviceOrientationEvent;if(!E)return;
 // iOS asks once, and only inside the tap itself: call before anything is awaited. Listening costs nothing when it is refused: no readings arrive.
 if(typeof E.requestPermission==='function'){try{E.requestPermission().catch(()=>{});}catch{}}
 window.addEventListener('deviceorientationabsolute',onPlanHeading);window.addEventListener('deviceorientation',onPlanHeading);
}
function pickPlanPoint(no,reveal=false){planSelected=no;drillMap.select(no,{reveal});renderPlan();}
function stopPlanLocation(){
 window.removeEventListener('deviceorientationabsolute',onPlanHeading);window.removeEventListener('deviceorientation',onPlanHeading);planHeading=null;planHeadingAt=0;planCompass=false;planGoal=null;drillMap?.setHeading(null);
 if(planWatch!==null)navigator.geolocation?.clearWatch(planWatch);const was=planWatch!==null||planMe;planWatch=null;planMe=null;
 if($('planLocate')){$('planLocate').textContent='顯示我的位置和方向';$('planGuide').hidden=true;drillMap.setTarget(null);if(was){drillMap.setPosition(null);renderPlan();}}
}
function togglePlanLocation(){
 if(planWatch!==null){stopPlanLocation();$('planStatus').textContent='';return;}
 if(!navigator.geolocation){$('planStatus').textContent='這個瀏覽器不支援定位';return;}
 $('planStatus').textContent='正在定位…';$('planLocate').textContent='停止顯示我的位置';startPlanCompass();
 planWatch=navigator.geolocation.watchPosition(p=>{if(planWatch===null)return;planMe={...toTwd97(p.coords),accuracyM:p.coords.accuracy};$('planStatus').textContent='';renderPlan();},
  e=>{if(planWatch===null)return;if(e.code===1)stopPlanLocation();$('planStatus').textContent=e.code===1?'沒有定位權限，請在手機設定允許這個網站使用位置':'暫時收不到定位，會繼續嘗試';},{enableHighAccuracy:true,maximumAge:5000,timeout:20000});
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPlanLocation();});
async function runDrilling(action){
 if(drillingWorking)return;drillingWorking=true;$('drillingMonitoring').classList.add('is-working');
 try{await action();}catch(error){drillingSay('未完成：'+error.message);if(active==='holes')$('drillingExportStatus').textContent='未完成：'+error.message;}
 finally{drillingWorking=false;$('drillingMonitoring').classList.remove('is-working');}
}
async function openNewHole(plannedNo){
 await settleLayerDraft('開新孔');finishHole();
 // 老闆 12-22：忘了開始新一天就開孔。工作日不是今天時先問；取消＝照舊記在原工作日（補登舊資料時用）。
 const today=localDay();
 if(activeDay!==today&&confirm(`工作日還是 ${activeDay}，今天是 ${today}。\n按「確定」：先開始新一天（${today}）再開孔。\n按「取消」：照舊記在 ${activeDay}。`)){await changeDay(today);if(activeDay!==today)return;}
 await freshProgress();
 const last=[...drillingHoles].sort((a,b)=>a.createdAt-b.createdAt).at(-1),taken=progress.state?[...othersByHole(progress.state,Date.now()).values()].map(o=>({holeNo:o.no})):[];
 const holeNo=plannedNo??(last?nextFreeHoleNo(last.holeNo,[...drillingHoles,...taken]):drillPlan?.points[0].no??'A01');if(!await clearToDrill(holeNo))return;
 const hole=newHole({id:crypto.randomUUID(),projectId:currentProject,holeNo,workDay:activeDay,siteName:readOptionalSetting(projectKey(DRILLING_SITE_KEY,currentProject))||'',tool:last?.tool??'',weather:last?.workDay===activeDay?last.weather:'',now:Date.now()});
 await saveDrillingHole(hole);openDrillingHole(hole.id);drillingSay(`已開新孔 ${holeName(hole)}；輸入第一層的底部深度`);
}
function readLayerDraft(id){
 try{
  const d=JSON.parse(safeGetLocalStorage()?.getItem(drillingDraftKey(id))||'null');
  if(!d||typeof d!=='object'||typeof d.to!=='string'||typeof d.soil!=='string'||typeof d.note!=='string'||!(d.index===null||Number.isSafeInteger(d.index)))return emptyLayerForm();
  const color=d.color&&typeof d.color.notation==='string'&&typeof d.color.name==='string'?{notation:d.color.notation,name:d.color.name}:null;
  return {index:d.index,to:d.to,color,soil:d.soil,note:d.note,otherSoil:d.otherSoil===true};
 }catch{return emptyLayerForm();}
}
function saveLayerDraft(){
 const f=drillingForm,blank=f.index===null&&!f.to&&!f.color&&!f.soil&&!f.note;
 try{const s=safeGetLocalStorage();if(!s||!drillingOpenId)return;if(blank)s.removeItem(drillingDraftKey(drillingOpenId));else s.setItem(drillingDraftKey(drillingOpenId),JSON.stringify(f));}catch{ /* The hole record itself is in IndexedDB. */ }
}
function openDrillingHole(id,{scroll=true}={}){
 // 換孔前讓游標離開輸入框：還在焦點上的欄位不會被重填，會殘留上一孔的值（iPhone 點按鈕不會搶走焦點）。
 if(id!==drillingOpenId&&$('drillingForm')?.contains(document.activeElement))document.activeElement.blur();
 if(id!==drillingOpenId)$('drillingGnssStatus').textContent='';
 drillingOpenId=id;try{safeGetLocalStorage()?.setItem(projectKey(DRILLING_OPEN_KEY,currentProject),id);}catch{}
 const hole=drillingHole();drillingForm=readLayerDraft(id);if(drillingForm.index!==null&&drillingForm.index>=hole.layers.length)drillingForm.index=null;drillingSuggestMode='next';
 $('drillingBasics').open=!hole.layers.length;renderDrilling();$('drillingStatus').textContent='';if(scroll){tab('monitoring');$(hole.layers.length?'drillingLayerForm':'drillingEditor').scrollIntoView({block:'start'});}
}
function closeDrillingHole(){
 finishHole();
 drillingOpenId=null;drillingForm=emptyLayerForm();drillingSuggestMode='next';try{safeGetLocalStorage()?.removeItem(projectKey(DRILLING_OPEN_KEY,currentProject));}catch{}
 renderDrilling();tab('holes');window.scrollTo(0,0);
}
function renderDrilling(){if(!$('drillingMonitoring'))return;const open=!!drillingHole();const last=lastWorkedHole(drillingHoles);$('drillingStart').hidden=open;$('drillingEditor').hidden=!open;$('drillingResume').hidden=!last;if(last)$('drillingResume').textContent=`繼續上一孔 ${holeName(last)}`;renderPlan();renderProgress();renderDrillingList();renderDrillingEditor();renderDrillingExport();renderDrillingBackup();}
function renderDrillingList(){
 const holes=sortHoles(drillingHoles),dup=duplicateHoleNos(holes);
 const key=JSON.stringify(holes.map(h=>[h.id,h.holeNo,h.workDay,h.status,holeDepth(h),h.layers.length,representativePhoto(h)??null,holeDraftPending(h)]));
 if(key===drillingListKey)return;drillingListKey=key;
 releaseImages('drilling');const list=$('drillingHoleList');list.replaceChildren();
 if(!holes.length)list.append(text('p','尚未開孔。按「開新孔」開始第一孔。'));
 for(const h of holes){
  const card=document.createElement('button');card.type='button';card.className='drilling-hole';card.dataset.holeId=h.id;
  const lead=representativePhoto(h),thumb=lead?photoImage(lead,'drilling'):text('span','尚無土芯照');thumb.classList.add('drilling-thumb');
  const info=text('span',''),state=text('span',h.status==='done'?'完成':'鑽探中');info.className='drilling-hole-info';state.className='drilling-state';state.dataset.status=h.status;
  info.append(text('strong',holeName(h)),state,text('span',`${h.workDay} · 深度 ${holeDepth(h)} cm · ${h.layers.length} 層`));
  if(holeDraftPending(h))info.append(Object.assign(text('span','有一層填了沒加入'),{className:'drilling-warn'}));
  if(dup.has(h.holeNo.trim()))info.append(Object.assign(text('span','孔號重複'),{className:'drilling-warn'}));
  card.append(thumb,info);card.onclick=()=>openDrillingHole(h.id);list.append(card);
 }
}
function renderDrillingSummary(){const hole=drillingHole();if(hole)$('drillingHoleSummary').textContent=`孔 ${holeName(hole)} · ${hole.status==='done'?'完成':'鑽探中'} · 目前深度 ${holeDepth(hole)} cm`;}
// 建議鑽探深度（老闆 12-22）：孔口海拔減目標海拔；還沒測海拔的孔用孔位 CSV 裡的保守值。
function drillTargetText(d){
 if(d.cm===null)return '高度看起來不對，算不出建議深度。請檢查 GNSS 的數字和桿高。';
 return d.surveyed?`要鑽 ${d.cm.toFixed(1)} cm（精確值，未進位）`:`建議鑽到 ${d.cm} cm（還沒填 GNSS 高度，先用保守值）`;
}
// ── 拍儀器螢幕（老闆 12-22：不要跳去別的相機，全部在 App 裡完成） ──
// 照片只在這支手機的記憶體裡辨識，不儲存、不上傳；讀出的數字和照片並排，按「填入」才寫進這一孔。
let fillGnss=null,gnssStream=null,gnssScanTurn=0;
function buildGnssDialog(){
 const el=(tag,id,content='',className='')=>{const e=text(tag,content);if(id)e.id=id;if(className)e.className=className;return e;},button=(id,label,act,className='')=>{const b=el('button',id,label,className);b.type='button';b.onclick=act;return b;};
 const dialog=el('dialog','gnssDialog');dialog.setAttribute('aria-labelledby','gnssHeading');
 const top=el('div','','','dialog-heading');top.append(el('h3','gnssHeading','拍儀器螢幕'),button('gnssClose','關閉',()=>dialog.close()));
 const video=el('video','gnssVideo');video.muted=true;video.autoplay=true;video.playsInline=true;video.setAttribute('playsinline','');
 const frame=el('div','gnssFrame','','gnss-frame');frame.append(video,el('div','gnssGuide','','gnss-guide'));
 const note=el('p','gnssNote','','gnss-note');note.setAttribute('role','status');
 const file=el('input','gnssFile','','drilling-file-input');file.type='file';file.accept='image/*';file.tabIndex=-1;file.setAttribute('aria-hidden','true');file.onchange=()=>{const chosen=file.files[0];file.value='';if(chosen)scanGnssFile(chosen);};
 const actions=el('div','','','gnss-actions');actions.append(button('gnssShutter','拍照辨識',shootGnss,'soil-primary'),button('gnssFill','填入',()=>{},'soil-primary'),button('gnssRetake','重拍',startGnssCamera),button('gnssPick','選照片',()=>file.click()));
 dialog.append(top,frame,el('div','gnssShot','','gnss-shot'),el('div','gnssValues','','gnss-values'),note,actions,file);
 dialog.addEventListener('close',()=>{gnssScanTurn++;stopGnssCamera();$('gnssShot').replaceChildren();closeOcr();});
 document.body.append(dialog);return dialog;
}
function openGnssScan(){if(!drillingHole())return;const dialog=$('gnssDialog')||buildGnssDialog();if(!dialog.open)dialog.showModal();warmOcr();startGnssCamera();}
function stopGnssCamera(){gnssStream?.getTracks().forEach(t=>t.stop());gnssStream=null;const video=$('gnssVideo');if(video)video.srcObject=null;}
// 三個畫面：live 對準、work 辨識中、done 看結果。
function gnssView(view,note){
 $('gnssFrame').hidden=view!=='live';$('gnssShot').hidden=view==='live';$('gnssValues').hidden=view!=='done';
 $('gnssShutter').hidden=view!=='live';$('gnssFill').hidden=view!=='done';$('gnssRetake').hidden=view!=='done';$('gnssPick').hidden=view==='work';$('gnssNote').textContent=note;
}
async function startGnssCamera(){
 stopGnssCamera();const turn=++gnssScanTurn,video=$('gnssVideo'),shutter=$('gnssShutter');gnssView('live','正在啟動鏡頭…');shutter.disabled=true;
 try{
  if(!isSecureContext||!navigator.mediaDevices?.getUserMedia)throw Error('unsupported');
  const next=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1440}},audio:false});
  if(turn!==gnssScanTurn){next.getTracks().forEach(t=>t.stop());return;}
  gnssStream=next;video.srcObject=next;await video.play();if(turn!==gnssScanTurn)return;
  shutter.disabled=false;$('gnssNote').textContent='把座標和高度那幾行放進框裡，盡量填滿、拿正、避開反光。';
 }catch{if(turn!==gnssScanTurn)return;stopGnssCamera();gnssView('live','鏡頭打不開。請允許這個網站使用相機，或按「選照片」。');}
}
// The part of the frame inside the guide, at the camera's own resolution (the video fills its box, so its edges are cut off).
function shootGnss(){
 const video=$('gnssVideo');if(!video.videoWidth)return;
 const v=video.getBoundingClientRect(),g=$('gnssGuide').getBoundingClientRect(),k=Math.max(v.width/video.videoWidth,v.height/video.videoHeight);
 const left=(video.videoWidth-v.width/k)/2+(g.left-v.left)/k,topY=(video.videoHeight-v.height/k)/2+(g.top-v.top)/k,shot=document.createElement('canvas');
 shot.width=Math.round(g.width/k);shot.height=Math.round(g.height/k);shot.getContext('2d').drawImage(video,left,topY,shot.width,shot.height,0,0,shot.width,shot.height);
 readGnssShot(shot);
}
async function scanGnssFile(file){
 stopGnssCamera();const turn=++gnssScanTurn;gnssView('work','讀取照片中…');let url=null;
 try{
  const blob=!await canDecode(file)&&await isHeif(file)?(await heifToJpeg(file)).blob:file;url=URL.createObjectURL(blob);
  const image=new Image();image.src=url;await image.decode();if(turn===gnssScanTurn)readGnssShot(soilCanvas(image,image.naturalWidth,image.naturalHeight));
 }catch{if(turn===gnssScanTurn)gnssView('done','這張照片讀不出來，請重拍或換一張。'),$('gnssValues').replaceChildren(),$('gnssFill').hidden=true;}
 finally{if(url)URL.revokeObjectURL(url);}
}
async function readGnssShot(shot){
 stopGnssCamera();const turn=++gnssScanTurn;shot.className='';$('gnssShot').replaceChildren(shot);gnssView('work','辨識中，第一次要等幾秒…');
 let scan=null,failed=false;try{scan=await readGnssScreen(shot);}catch{failed=true;}
 if(turn!==gnssScanTurn)return;
 const usable=scan&&(scan.easting||scan.northing||scan.gnss);
 gnssView('done',failed?'辨識程式還沒下載好。請在有訊號的地方開一次，之後沒訊號也能用。':usable?'請把數字和上面的照片逐一核對，正確才按「填入」。':'沒有讀到座標。請靠近一點、拿正、避開反光再拍一次。');
 $('gnssFill').hidden=!usable;$('gnssValues').replaceChildren();if(!usable)return;
 for(const [key,label] of [['easting','東距 E'],['northing','北距 N'],['gnss','高度']]){
  const row=text('p',''),remark=scan.unsure.includes(key)?'兩次讀的不一樣，請自己填':!scan[key]?'沒讀到，請自己填':scan.single.includes(key)?'不太確定，請特別核對':'';
  row.append(text('span',label),text('strong',scan[key]||'—'));if(remark)row.append(text('em',remark));$('gnssValues').append(row);
 }
 const place=gnssPlaceText({...drillingHole(),easting:scan.easting,northing:scan.northing});if(place&&gnssPoint(scan))$('gnssValues').append(text('p',place.replace('座標已記下，','')));
 $('gnssFill').onclick=()=>{fillGnss(scan,'已填入');$('gnssDialog').close();};
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&gnssStream){gnssScanTurn++;stopGnssCamera();gnssView('live','鏡頭已停止。');$('gnssShutter').hidden=true;$('gnssRetake').hidden=false;}});
// 打點座標對照匯入的孔位：離哪個預定孔最近，不是這一孔就提醒（老闆 12-22）。
const PLAN_FAR_M=5;
function gnssPlaceText(hole){
 if(!hole.easting&&!hole.northing)return '';
 const at=gnssPoint(hole);if(!at)return '座標還不完整：東距是 6 位數、北距是 7 位數（TWD97，公尺）。';
 const near=drillPlan&&nearestPoint(drillPlan.points,at),mine=drillPlan?.points.find(p=>holeKey(p.no)===holeKey(hole.holeNo));
 if(!near)return '座標已記下。';
 const far=p=>`${distanceTo(at,p).toFixed(1)} 公尺`;
 return !mine?`座標已記下，最近的預定孔是 ${near.no}（${far(near)}）。`:near.no===mine.no?distanceTo(at,mine)>PLAN_FAR_M?`請核對座標：離 ${mine.no} 預定孔位有 ${far(mine)}，可能讀錯或填錯數字。`:`座標已記下，離 ${mine.no} 預定孔位 ${far(mine)}。`:`請確認孔號或座標：這個點離 ${near.no} 最近（${far(near)}），離 ${mine.no} 有 ${far(mine)}。`;
}
function renderDrillTarget(){
 const hole=drillingHole(),box=$('drillingTarget');if(!hole)return;
 const result=$('drillingGnssResult'),typed=hole.gnss||hole.elevation,read=readGnssHeight(typed,projectInfo(currentProject).geoidM);
 const key=holeKey(hole.holeNo),d=drillDepth(key?drillPlan?.points.find(p=>holeKey(p.no)===key):undefined,hole.elevation,projectInfo(currentProject).targetM);box.hidden=!d;
 const place=gnssPlaceText(hole);
 result.textContent=(place?place+'\n':'')+(!typed?place?'高度還沒填。':'填好會自動換算海拔和建議深度。不想打字就按「拍儀器螢幕」，會自動讀出座標和高度。'
  :!read?'讀不出高度，請只留一個數字，例如 28.62。'
  :`海拔 ${read.elevation.toFixed(3)} m${read.ellipsoidal?`（橢球高 ${read.value} − ${projectInfo(currentProject).geoidM}）`:'（已是海拔，不再換算）'}${d?'\n'+drillTargetText(d):''}`);
 if(!d)return;
 const left=d.cm===null?null:Math.round((d.cm-holeDepth(hole))*10)/10;box.dataset.reached=String(left!==null&&left<=0);
 box.textContent=drillTargetText(d)+(left===null?'':left>0?`，還差 ${left} cm`:'，已達到')+(d.surveyed?'':'。在最上面填 GNSS 高度就會重算。');
}
function renderDrillingEditor(){
 const hole=drillingHole();if(!hole)return;
 renderDrillingSummary();renderBasicsLine(hole);
 for(const [id,key] of [['drillingHoleNo','holeNo'],['drillingSiteName','siteName'],['drillingWorkDay','workDay'],['drillingSurface','surface'],['drillingEndReason','endReason'],...HOLE_PICKS])if(document.activeElement!==$(id))$(id).value=hole[key];
 if(document.activeElement!==$('drillingGnss'))$('drillingGnss').value=hole.gnss||hole.elevation;
 for(const [id,key] of [['drillingEasting','easting'],['drillingNorthing','northing']])if(document.activeElement!==$(id))$(id).value=hole[key];
 renderHoleFacts();renderHolePicks();
 $('drillingDepth').textContent=hole.layers.length?`共 ${hole.layers.length} 層，目前深度 ${holeDepth(hole)} cm`:'尚無分層。';
 renderDrillTarget();
 const list=$('drillingLayers');list.replaceChildren();
 hole.layers.forEach((l,i)=>{
  const item=text('li',''),head=text('div',''),range=text('strong',`${l.from}~${l.to} cm`),tools=text('div','');item.className='drilling-layer';item.dataset.editing=String(drillingForm.index===i);head.className='drilling-layer-head';tools.className='drilling-layer-tools';
  const change=text('button','編輯'),remove=text('button','刪除');change.type=remove.type='button';remove.className='danger';change.setAttribute('aria-label',`編輯 ${l.from}~${l.to} cm`);remove.setAttribute('aria-label',`刪除 ${l.from}~${l.to} cm`);
  change.onclick=()=>editDrillingLayer(i);remove.onclick=()=>runDrilling(()=>removeDrillingLayer(i));tools.append(change,remove);head.append(range,tools);
  const color=text('p','');color.className='drilling-layer-color';if(l.color)color.append(colorSwatch(l.color));color.append(document.createTextNode('土色：'+(colorText(l.color)||'—')));
  item.append(head,color,text('p','土質：'+(l.soil||'—')),text('p','備註：'+(l.note||'—')));list.append(item);
 });
 renderLayerForm();
 for(const kind of Object.keys(HOLE_PHOTOS))renderHolePhotos(hole,kind);
}
function renderBasicsLine(hole){
 const parts=[holeName(hole),hole.siteName,hole.workDay.replaceAll('-','/'),hole.surface&&'地表：'+hole.surface,hole.surfacePhotoIds.length&&`地表照 ${hole.surfacePhotoIds.length} 張`].filter(Boolean);
 $('drillingBasicsLine').textContent=parts.join(' · ');
}
function renderHolePhotos(hole,kind){
 const {key,label,images}=HOLE_PHOTOS[kind],ids=hole[key];
 releaseImages(images);const preview=$(kind+'PhotoPreview');preview.replaceChildren();
 ids.forEach((id,i)=>{
  const p=photos.find(p=>p.id===id),item=text('figure',''),caption=text('figcaption',''),tools=text('div',''),name=p?photoLabel(p):'這張'+label;
  item.className='drilling-core-item';tools.className='drilling-core-tools';item.dataset.photoId=id;
  if(i===0&&ids.length>1)caption.append(Object.assign(text('span','代表'),{className:'drilling-core-lead'}));
  caption.append(p?`${photoLabel(p)}（${workDayOf(p)}）${p.location?'':' · 無 GPS'}`:'不在本機（可能已刪除）');
  const remove=text('button','刪除');remove.type='button';remove.className='danger';remove.setAttribute('aria-label',`刪除${label} ${name}`);remove.onclick=()=>runDrilling(()=>removeHolePhoto(kind,id));
  if(i>0){const lead=text('button','設為代表');lead.type='button';lead.setAttribute('aria-label',name+' 設為代表照片');lead.onclick=()=>runDrilling(()=>leadHolePhoto(kind,id));tools.append(lead);}
  if(p&&projectInfo(currentProject).boardHead){const board=text('button',validBoard(p.board)?'移動字牌':'貼字牌');board.type='button';board.setAttribute('aria-label',`${label} ${name} ${board.textContent}`);board.onclick=()=>runDrilling(()=>editPhotoBoard(id));tools.append(board);}
  tools.append(remove);item.append(p?photoImage(id,images):text('p',label+'不在本機'),caption,tools);preview.append(item);
 });
 $(kind+'PhotoButton').textContent=ids.length?'再拍一張'+label:'拍'+label;
}
function colorSwatch(color){const s=text('span','');s.className='drilling-swatch';const chip=munsellChip(color.notation);if(chip)s.style.background=chip.rgb;else s.dataset.unknown='true';s.setAttribute('aria-hidden','true');return s;}
function chipButton(label,pressed,onclick){const b=text('button',label);b.type='button';b.className='drilling-chip';b.setAttribute('aria-pressed',String(pressed));b.onclick=onclick;return b;}
// 點土層＝帶入土色、土質並列出描述；點一種描述先問，確定才寫進備註並收合（老闆 12-22）。
// 一次備好 60 種、用過越少的排越上面，每次多露出 12 種，所以往下翻也一定是越來越常用的（老闆 12-24）。
const PRESET_POOL=60,PRESET_STEP=12;
const presetNotePool=preset=>({notes:leastUsedFirst(layerNoteOptions(preset,{count:PRESET_POOL}),phraseUsage(drillingHoles)),shown:PRESET_STEP});
// 正在記的這孔到其他孔的距離；這孔自己不算。這孔還不知道在哪裡就回 null，土層照孔數排。
function distanceFromHole(hole){
 const planned=planByNo(drillPlan?.points),spot=h=>holeSpot(h,planned,x=>holePosition(x,id=>photos.find(p=>p.id===id)?.location)),here=spot(hole);
 return here&&(h=>{const at=h.id===hole.id?null:spot(h);return at?distanceTo(here,at):null;});
}
function applyLayerPreset(p){
 const f=drillingForm,pool=presetNotePool(p);
 f.color=p.color;f.soil=p.soil;f.otherSoil=false;
 drillingPresetOptions={holeId:drillingOpenId,index:f.index,layers:drillingHole().layers.length,preset:{...p,want:{}},...pool};
 saveLayerDraft();renderLayerForm();$('drillingPresetNotes').scrollTop=0;
 drillingSay(`已帶入 ${p.color.notation} ${p.soil}`+(pool.notes.length?'；請從下面挑一種描述':'；可點緊鬆、乾濕產生描述，或自己寫備註'));
}
// 換條件就整批重列；再點一次同一個＝取消。
function wantPresetNotes(group,key){
 const o=drillingPresetOptions,want={...o.preset.want};if(want[group]===key)delete want[group];else want[group]=key;
 o.preset={...o.preset,want};Object.assign(o,presetNotePool(o.preset));renderLayerForm();$('drillingPresetNotes').scrollTop=0;
}
function morePresetNotes(){
 drillingPresetOptions.shown+=PRESET_STEP;renderLayerForm();
}
function closePresetNotes(){drillingPresetOptions=null;renderLayerForm();$('drillingPresetRow').scrollIntoView({block:'nearest'});}
function choosePresetNote(note){
 const f=drillingForm,old=f.note.trim();
 if(!confirm(`要用這段描述嗎？\n\n${note}`+(old&&old!==note?'\n\n會取代目前已寫的備註。':'')))return;
 f.note=note;saveLayerDraft();$('drillingLayerNote').value=note;drillingNoteCaret=null;closePresetNotes();
 drillingSay('已填入備註，可以直接改字');
}
function renderLayerForm(){
 const hole=drillingHole(),f=drillingForm,editing=f.index!==null,{from,max}=layerRange(hole.layers,editing?f.index:hole.layers.length);
 $('drillingLayerLegend').textContent=(editing?`編輯第 ${f.index+1} 層`:`新增第 ${hole.layers.length+1} 層`)+` · 自 ${from} cm 起`;
 $('drillingLayerStart').textContent=max!==Infinity?`底部需小於 ${max} cm`:'';$('drillingLayerStart').hidden=max===Infinity;
 if(document.activeElement!==$('drillingLayerTo'))$('drillingLayerTo').value=f.to;$('drillingLayerTo').placeholder=`大於 ${from}`;
 const noteBox=$('drillingLayerNote');if(document.activeElement!==noteBox&&noteBox.value!==f.note){noteBox.value=f.note;drillingNoteCaret=null;}
 const index=editing?f.index:hole.layers.length,above=hole.layers[index-1],prev=previousHole(drillingHoles,hole);
 $('drillingCopyAbove').hidden=!above;$('drillingCopyPrevHole').hidden=!prev?.layers[index];$('drillingCopyRow').hidden=!above&&!prev?.layers[index];
 if(prev)$('drillingCopyPrevHole').setAttribute('aria-label',`複製上一孔 ${holeName(prev)} 第 ${index+1} 層`);
 const update=()=>{saveLayerDraft();renderLayerForm();};
 const distanceOf=distanceFromHole(hole),presets=layerPresets(drillingHoles,{min:1,distanceOf:distanceOf??undefined}).slice(0,24);
 $('drillingPresetTitle').textContent='本案常見土層'+(distanceOf?'（離這孔近的在前）':'（這孔還沒有位置，先照孔數排）');$('drillingPresetRow').hidden=!presets.length;
 $('drillingPresetChips').replaceChildren(...presets.map(p=>{const b=chipButton(`${p.color.notation} ${p.soil}・`+(p.near?`${p.near.holeNo} ${Math.round(p.near.m)} m`:`${p.count} 孔`),f.color?.notation===p.color.notation&&f.soil===p.soil,()=>applyLayerPreset(p));b.prepend(colorSwatch(p.color));b.title=colorText(p.color)+' '+p.soil+`，共 ${p.count} 孔`+(p.near?`，最近的是 ${p.near.holeNo}，約 ${Math.round(p.near.m)} 公尺`:'');return b;}));
 const o=drillingPresetOptions,showNotes=o&&o.holeId===hole.id&&o.index===f.index&&o.layers===hole.layers.length&&f.color?.notation===o.preset.color.notation&&f.soil===o.preset.soil;
 $('drillingPresetWants').hidden=!showNotes;$('drillingPresetWants').replaceChildren(...showNotes?PRESET_WANTS.flatMap(({group,options})=>options.map(([key,label])=>chipButton(label,o.preset.want[group]===key,()=>wantPresetNotes(group,key)))):[]);
 const noteList=$('drillingPresetNotes'),noteTop=noteList.scrollTop;noteList.replaceChildren(...showNotes?[...o.notes.slice(0,o.shown).map(({note,uses})=>{const b=chipButton(note,f.note===note,()=>choosePresetNote(note));b.append(Object.assign(text('small',uses?`這些句子用過 ${uses} 次`:'還沒用過'),{className:'drilling-note-uses'}));return b;}),...o.shown<o.notes.length?[chipButton('再來更多說法',false,morePresetNotes)]:[text('p','沒有更多不同的說法了')]]:[]);noteList.scrollTop=noteTop;
 $('drillingPresetClose').hidden=!showNotes;
 const colors=choices(drillingHoles,'color').slice(0,6);if(f.color&&!colors.some(c=>c.notation===f.color.notation))colors.push(f.color);
 $('drillingColorChips').replaceChildren(...colors.map(c=>{const b=chipButton(c.notation,f.color?.notation===c.notation,()=>{f.color=f.color?.notation===c.notation?null:c;update();});b.title=colorText(c);b.setAttribute('aria-label',colorText(c));b.prepend(colorSwatch(c));return b;}),chipButton('色票…',false,openMunsell));
 $('drillingColorChipsTitle').textContent=f.color?'土色：'+colorText(f.color):'土色';
 const soils=choices(drillingHoles,'soil');f.otherSoil=f.otherSoil||(!!f.soil&&!soils.includes(f.soil));
 // Three soils, the one used last first; the chosen one stays visible. 「其他…」 opens the rest and a box to type a new one.
 const shown=recentSoils(drillingHoles,3);if(!f.otherSoil&&f.soil&&!shown.includes(f.soil))shown.push(f.soil);
 const soilChip=s=>chipButton(s,!f.otherSoil&&f.soil===s,()=>{f.otherSoil=false;f.soil=f.soil===s?'':s;update();});
 $('drillingSoilChips').replaceChildren(...shown.map(soilChip),chipButton('其他…',f.otherSoil,()=>{f.otherSoil=!f.otherSoil;f.soil='';update();if(f.otherSoil)$('drillingSoilOther').focus();}),...f.otherSoil?soils.filter(s=>!shown.includes(s)).map(soilChip):[]);
 $('drillingSoilOther').hidden=!f.otherSoil;if(document.activeElement!==$('drillingSoilOther'))$('drillingSoilOther').value=f.otherSoil?f.soil:'';
 const own={name:'本案常用',phrases:choices(drillingHoles,'note').slice(0,20)},categories=[own,...SEED_CATEGORIES];
 const category=categories.find(c=>c.name===drillingPhraseCategory)||(own.phrases.length?own:SEED_CATEGORIES[0]);
 $('drillingPhraseTabs').replaceChildren(...categories.map(c=>chipButton(c.name,c===category,()=>{drillingPhraseCategory=c.name;renderLayerForm();$('drillingNoteChips').scrollLeft=0;})));
 $('drillingNoteChips').replaceChildren(...category.phrases.length?category.phrases.map(phrase=>chipButton(phrase,false,()=>addNotePhrase(phrase))):[text('span','加入幾層後，這裡會列出本案寫過的句子')]);
 if(document.activeElement===noteBox)renderNoteSuggest();else{hideNoteSuggest();renderNoteFacts();}
 $('drillingAddLayer').textContent=editing?'儲存此層':'加入此層';$('drillingCancelLayer').hidden=!editing;
 $('drillingLayers').querySelectorAll('.drilling-layer').forEach((item,i)=>{item.dataset.editing=String(f.index===i);});
}
function openMunsell(){
 const chosen=drillingForm.color&&munsellPageOf(drillingForm.color.notation),ranked=choices(drillingHoles,'color')[0];
 munsellPage=chosen?.id||(ranked&&munsellPageOf(ranked.notation)?.id)||munsellPage;renderMunsell();$('munsellDialog').showModal();
}
function renderMunsell(){
 const page=MUNSELL_PAGES.find(p=>p.id===munsellPage)||MUNSELL_PAGES[0],selected=drillingForm.color?.notation;
 $('munsellTabs').replaceChildren(...MUNSELL_PAGES.map(p=>{const b=chipButton(p.id,p.id===page.id,()=>{munsellPage=p.id;renderMunsell();});b.className='munsell-tab';return b;}));
 fillMunsellGrid($('munsellGrid'),page,selected,pickMunsell);
 renderSoilBar(page.id);
}
function pickMunsell(color){
 recordSoilTrial(color.notation);
 drillingForm.color=color;saveLayerDraft();$('munsellDialog').close();renderLayerForm();
}
function fillMunsellGrid(grid,page,selected,pick){
 grid.replaceChildren(text('span',''));grid.style.setProperty('--munsell-columns',page.columns.length);
 for(const c of page.columns)grid.append(Object.assign(text('span',c),{className:'munsell-axis'}));
 for(const value of page.values){
  grid.append(Object.assign(text('span',value+'/'),{className:'munsell-axis'}));
  for(const column of page.columns){
   const c=page.chips.find(x=>x.value===value&&x.column===column);
   if(!c){grid.append(text('span',''));continue;}
   const b=text('button',c.notation.split(' ')[1]);b.type='button';b.className='munsell-chip';b.style.background=c.rgb;b.style.color=Number(value)<=4?'#fff':'#231f18';
   b.setAttribute('aria-label',`${c.notation} ${c.name}`);b.title=`${c.notation} ${c.name}`;b.setAttribute('aria-pressed',String(c.notation===selected));
   b.onclick=()=>pick({notation:c.notation,name:c.name});
   grid.append(b);
  }
 }
}
// ── 拍照比色（試用，預設隱藏；連點對話框標題 5 下開關）──
// Everything in `soil` lives only while the dialog is open: photo, answers, timer. Only the trial log is stored.
const SOIL_TRIAL_KEY='field-soil-match-trial',SOIL_LOG_KEY='field-soil-match-log-v1';
let soil=null,soilTaps=[],soilStream=null,soilCameraRequest=0,soilFileRead=0;
const soilTrialOn=()=>{try{return safeGetLocalStorage()?.getItem(SOIL_TRIAL_KEY)==='1';}catch{return false;}};
const readSoilLog=()=>{try{return parseLog(safeGetLocalStorage()?.getItem(SOIL_LOG_KEY));}catch{return [];}};
function soilNode(tag,className,content='',id=''){const e=text(tag,content);if(className)e.className=className;if(id)e.id=id;return e;}
function soilButton(label,onclick,id='',className=''){const b=soilNode('button',className,label,id);b.type='button';b.onclick=onclick;return b;}
const soilActions=(...buttons)=>{const row=soilNode('div','soil-actions');row.append(...buttons);return row;};
function tapSoilTrialSwitch(){
 const now=Date.now();soilTaps=[...soilTaps.filter(t=>now-t<3000),now];
 if(soilTaps.length<5)return;soilTaps=[];
 const on=!soilTrialOn();
 let line=$('soilToggleStatus');
 if(!line){line=soilNode('p','soil-toggle-status','','soilToggleStatus');line.setAttribute('role','status');$('munsellHeading').parentElement.after(line);}
 try{const storage=safeGetLocalStorage();if(on)storage.setItem(SOIL_TRIAL_KEY,'1');else storage.removeItem(SOIL_TRIAL_KEY);}
 catch{line.textContent='無法儲存拍照比色試用開關';return;}
 line.textContent=on?'拍照比色試用已開啟':'拍照比色試用已關閉';
 if(!on&&soil){leaveSoilFlow();soil=null;}else renderMunsell();
}
function renderSoilBar(pageId){
 if(!soilTrialOn()){$('soilBar')?.remove();$('soilLogBox')?.remove();return;}
 if(!$('soilBar')){
  const bar=soilNode('div','','','soilBar');
  bar.append(soilButton('拍照比色（試用）',()=>beginSoil(munsellPage),'soilStart','soil-primary'),soilNode('p','soil-note','目前只支援 2.5Y、5Y','soilUnsupported'));
  $('munsellDialog').insertBefore(bar,$('munsellGrid'));
  const box=soilNode('div','','','soilLogBox'),status=soilNode('p','soil-note','','soilLogStatus'),json=soilNode('textarea','','','soilLogText');
  status.setAttribute('role','status');json.readOnly=true;json.hidden=true;json.setAttribute('aria-label','試用紀錄 JSON');
  box.append(soilNode('p','soil-stats','','soilStats'),soilActions(soilButton('複製紀錄',copySoilLog,'soilCopyLog'),soilButton('清除紀錄',clearSoilLog,'soilClearLog','danger')),status,json);
  $('munsellDialog').append(box);
 }
 const supported=SUPPORTED_PAGES.includes(pageId),{total,answered,hits}=logStats(readSoilLog());
 $('soilStart').disabled=!supported;$('soilUnsupported').hidden=supported;
 $('soilStats').textContent=`試用 ${total} 次；眼睛的答案在前 3 名 ${hits}/${answered}`;
}
async function copySoilLog(){
 const log=readSoilLog(),value=JSON.stringify(log,null,1),box=$('soilLogText');
 try{await navigator.clipboard.writeText(value);box.hidden=true;$('soilLogStatus').textContent=`已複製 ${log.length} 筆紀錄`;}
 catch{box.hidden=false;box.value=value;box.select();$('soilLogStatus').textContent='無法自動複製，請長按下方文字全選後複製';}
}
function clearSoilLog(){
 if(!confirm('清除全部拍照比色試用紀錄？清除後無法復原。'))return;
 try{safeGetLocalStorage().removeItem(SOIL_LOG_KEY);$('soilLogText').hidden=true;$('soilLogText').value='';$('soilLogStatus').textContent='紀錄已清除';}
 catch{$('soilLogStatus').textContent='紀錄未清除';}
 renderMunsell();
}
function recordSoilTrial(chosen){
 if(!soil?.pending)return;
 const {pending,eye,startedAt}=soil;soil.pending=null;
 try{safeGetLocalStorage().setItem(SOIL_LOG_KEY,JSON.stringify(appendLog(readSoilLog(),logEntry({...pending,time:new Date().toISOString(),eye,chosen,seconds:(Date.now()-startedAt)/1000}))));}
 catch(error){drillingSay('拍照比色試用紀錄未存入：'+error.message);}
}
function beginSoil(pageId){
 soil??={photo:null,view:0};
 soil.page=pageId;showSoilPhoto();
}
// Every step replaces the panel, so nothing from a later step (above all the computed result) is in the page early.
function showSoilStep(step,title,...content){
 stopSoilCamera();soil.step=step;soil.view++;
 const dialog=$('munsellDialog');dialog.dataset.soilStep=step;
 let panel=$('soilPanel');if(!panel){panel=soilNode('div','','','soilPanel');dialog.append(panel);}
 panel.replaceChildren(soilNode('h4','soil-title',title),...content);dialog.scrollTop=0;soil.shownAt=performance.now();
}
// A double tap on the step before must not act on this one, so the eye and result steps ignore taps for 0.5 s.
const soilSettled=()=>performance.now()-soil.shownAt>=500;
function releaseSoilPhoto(){if(soil?.photo){soil.photo.width=soil.photo.height=0;soil.photo.remove();soil.photo=null;}}
function leaveSoilFlow(){
 stopSoilCamera();releaseSoilPhoto();if(soil){soil.step=null;soil.view++;}
 $('soilPanel')?.remove();delete $('munsellDialog').dataset.soilStep;renderMunsell();
}
function endSoil(){
 stopSoilCamera();releaseSoilPhoto();soil=null;soilTaps=[];
 for(const id of ['soilPanel','soilToggleStatus'])$(id)?.remove();
 delete $('munsellDialog').dataset.soilStep;
}
function stopSoilCamera(){
 soilCameraRequest++;soilStream?.getTracks().forEach(t=>t.stop());soilStream=null;
 const video=$('soilVideo');if(video)video.srcObject=null;
}
// Stopped while the photo step stays on screen (background, track ended, refused): offer to open it again.
function pauseSoilCamera(message){
 stopSoilCamera();
 if(soil?.step!=='photo')return;
 $('soilVideo').hidden=true;$('soilShutter').hidden=true;$('soilRestart').hidden=false;$('soilCameraNote').textContent=message;
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseSoilCamera('相機已停止，可再開啟或選照片。');});
window.addEventListener('pagehide',()=>pauseSoilCamera('相機已停止，可再開啟或選照片。'));
async function startSoilCamera(){
 stopSoilCamera();
 const request=soilCameraRequest,video=$('soilVideo'),shutter=$('soilShutter');
 video.hidden=false;shutter.hidden=false;shutter.disabled=true;$('soilRestart').hidden=true;$('soilCameraNote').textContent='正在啟動相機…';
 try{
  if(!isSecureContext||!navigator.mediaDevices?.getUserMedia)throw Error('unsupported');
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},aspectRatio:{ideal:4/3},width:{ideal:1600},height:{ideal:1200}},audio:false});
  if(request!==soilCameraRequest){stream.getTracks().forEach(t=>t.stop());return;}
  soilStream=stream;video.srcObject=stream;
  stream.getTracks().forEach(t=>t.addEventListener('ended',()=>{if(stream===soilStream)pauseSoilCamera('相機中斷了，可再開啟或選照片。');}));
  await video.play();
  if(request!==soilCameraRequest)return;
  shutter.disabled=false;$('soilCameraNote').textContent='';
 }catch{
  if(request!==soilCameraRequest)return;
  stopSoilCamera();video.hidden=true;shutter.hidden=true;$('soilCameraNote').textContent='無法使用 App 內相機（未授權或不支援），請用「選照片」。';
 }
}
// A copy of the frame or file, long side at most 2000 px.
function soilCanvas(source,width,height){
 const scale=Math.min(1,2000/Math.max(width,height)),canvas=soilNode('canvas','soil-photo');
 canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
 canvas.getContext('2d',{willReadFrequently:true}).drawImage(source,0,0,canvas.width,canvas.height);
 return canvas;
}
function showSoilPhoto(){
 releaseSoilPhoto();
 // A new photo is a new round: the answer by eye, its lock, an unrecorded result and the clock start over.
 // Only going back from the result on the same photo keeps them.
 Object.assign(soil,{startedAt:Date.now(),eye:null,revealed:false,pending:null});
 const video=soilNode('video','soil-video','','soilVideo');video.muted=true;video.autoplay=true;video.playsInline=true;video.setAttribute('playsinline','');
 const note=soilNode('p','soil-note','','soilCameraNote');note.setAttribute('role','status');
 const input=soilNode('input','drilling-file-input','','soilFile');input.type='file';input.accept='image/*';
 input.onchange=()=>{const file=input.files[0];input.value='';if(file)readSoilFile(file);};
 const shutter=soilButton('拍照',()=>{if(video.videoWidth)useSoilPhoto(soilCanvas(video,video.videoWidth,video.videoHeight),'camera');},'soilShutter','soil-primary');
 const restart=soilButton('開啟相機',startSoilCamera,'soilRestart','soil-primary');
 showSoilStep('photo','1／5　拍色卡和土',soilNode('p','soil-note',`把土放在 ${soil.page} 那一頁旁邊，整頁色塊和土都拍進去，避開反光。`),video,note,soilActions(soilButton('返回',leaveSoilFlow,'soilBack'),soilButton('選照片',()=>input.click(),'soilPick'),shutter,restart),input);
 startSoilCamera();
}
async function readSoilFile(file){
 stopSoilCamera();
 // Only the file picked last may be used, however long each one takes to decode.
 const session=soil,view=soil.view,read=++soilFileRead,stale=()=>soil!==session||soil.view!==view||read!==soilFileRead;
 $('soilVideo').hidden=true;$('soilShutter').hidden=true;$('soilRestart').hidden=false;$('soilCameraNote').textContent='讀取照片中…';
 let url=null;
 try{
  const blob=!await canDecode(file)&&await isHeif(file)?(await heifToJpeg(file)).blob:file;
  if(stale())return;
  url=URL.createObjectURL(blob);const image=new Image();image.src=url;await image.decode();
  if(stale())return;
  useSoilPhoto(soilCanvas(image,image.naturalWidth,image.naturalHeight),'file');
 }catch{if(!stale())$('soilCameraNote').textContent='這張照片讀不出來，請換一張。';}
 finally{if(url)URL.revokeObjectURL(url);}
}
function useSoilPhoto(canvas,source){
 const {width,height}=canvas,unit=Math.min(width/7,height/8);
 releaseSoilPhoto();
 soil.photo=canvas;soil.source=source;soil.box=null;
 soil.anchors=ANCHORS.map(a=>({x:width/2+(a.x-2.5)*unit,y:height/2+(a.y-3)*unit}));
 showSoilAlign();
}
function soilPoint(event){
 const rect=soil.photo.getBoundingClientRect(),{width,height}=soil.photo;
 return {x:Math.min(width,Math.max(0,(event.clientX-rect.left)*width/rect.width)),y:Math.min(height,Math.max(0,(event.clientY-rect.top)*height/rect.height))};
}
function soilStage(){
 const wrap=soilNode('div','soil-stage-wrap'),stage=soilNode('div','soil-stage'),svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox',`0 0 ${soil.photo.width} ${soil.photo.height}`);svg.setAttribute('aria-hidden','true');
 stage.append(soil.photo,svg);wrap.append(stage);
 return {wrap,stage,svg};
}
// White line on a black one, readable on any photo.
function soilShape(svg,tag,attributes,bad=false){
 for(const layer of ['under','over']){
  const shape=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [name,value] of Object.entries(attributes))shape.setAttribute(name,value);
  shape.setAttribute('class',`soil-line-${layer}${bad?' soil-line-bad':''}`);svg.append(shape);
 }
}
// Turns the four start points a quarter turn clockwise, then keeps them inside the photo.
function turnSoilAnchors(){
 const {width,height}=soil.photo,mean=key=>soil.anchors.reduce((sum,p)=>sum+p[key],0)/4,cx=mean('x'),cy=mean('y');
 const turned=soil.anchors.map(p=>({x:cx-(p.y-cy),y:cy+(p.x-cx)}));
 const xs=turned.map(p=>p.x),ys=turned.map(p=>p.y),left=Math.min(...xs),top=Math.min(...ys),w=Math.max(...xs)-left,h=Math.max(...ys)-top;
 const margin=0.08*Math.min(width,height),scale=Math.min(1,(width-2*margin)/w,(height-2*margin)/h);
 const x=Math.min(width-margin-w*scale,Math.max(margin,left+w*(1-scale)/2)),y=Math.min(height-margin-h*scale,Math.max(margin,top+h*(1-scale)/2));
 soil.anchors=turned.map(p=>({x:x+(p.x-left)*scale,y:y+(p.y-top)*scale}));
}
function showSoilAlign(){
 const {width,height}=soil.photo,{wrap,stage,svg}=soilStage(),message=soilNode('p','soil-note','','soilAlignNote');message.setAttribute('role','status');
 const next=soilButton('下一步',showSoilBox,'soilNext','soil-primary'),loupe=soilNode('canvas','soil-loupe','','soilLoupe');
 loupe.width=loupe.height=240;loupe.hidden=true;
 let quads=null;
 const handles=ANCHORS.map((anchor,i)=>{
  const handle=soilNode('div','soil-handle');handle.dataset.anchor=anchor.label;handle.append(soilNode('span','',anchor.label));
  let grab=null;
  handle.onpointerdown=e=>{e.preventDefault();handle.setPointerCapture?.(e.pointerId);const p=soilPoint(e);grab={x:soil.anchors[i].x-p.x,y:soil.anchors[i].y-p.y};magnify(i);};
  handle.onpointermove=e=>{if(!grab)return;const p=soilPoint(e);soil.anchors[i]={x:Math.min(width,Math.max(0,p.x+grab.x)),y:Math.min(height,Math.max(0,p.y+grab.y))};draw();magnify(i);};
  handle.onpointerup=handle.onpointercancel=handle.onlostpointercapture=()=>{grab=null;loupe.hidden=true;};
  return handle;
 });
 // Shows the point 3× in the opposite corner, because the finger covers it.
 function magnify(i){
  const point=soil.anchors[i],size=40*width/soil.photo.getBoundingClientRect().width,zoom=240/size,ctx=loupe.getContext('2d');
  ctx.fillStyle='#000';ctx.fillRect(0,0,240,240);ctx.drawImage(soil.photo,point.x-size/2,point.y-size/2,size,size,0,0,240,240);
  const path=new Path2D();
  for(const quad of quads??[]){quad.corners.forEach((c,k)=>path[k?'lineTo':'moveTo'](120+(c.x-point.x)*zoom,120+(c.y-point.y)*zoom));path.closePath();}
  path.moveTo(96,120);path.lineTo(144,120);path.moveTo(120,96);path.lineTo(120,144);
  ctx.strokeStyle='#000';ctx.lineWidth=5;ctx.stroke(path);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke(path);
  loupe.dataset.side=point.x<width/2?'right':'left';loupe.dataset.edge=point.y<height/2?'bottom':'top';loupe.hidden=false;
 }
 function draw(){
  let problem='';svg.replaceChildren();quads=null;
  try{quads=chipQuads(soil.anchors,soil.page);}catch(error){problem=error.message;}
  for(const quad of quads??[]){
   const bad=!insideImage(quad.corners,width,height);if(bad)problem='有取樣方格超出照片，請讓整頁色卡都在照片裡。';
   soilShape(svg,'polygon',{points:quad.corners.map(c=>`${c.x},${c.y}`).join(' ')},bad);
  }
  next.disabled=!!problem;
  message.textContent=problem||'拖 4 個點到所標色塊的正中央，確認每個小方格都落在色塊裡。方向不對先按「轉 90°」。';
  const centre={x:soil.anchors.reduce((sum,p)=>sum+p.x,0)/4,y:soil.anchors.reduce((sum,p)=>sum+p.y,0)/4};
  handles.forEach((handle,i)=>{
   const {x,y}=soil.anchors[i],away=Math.hypot(x-centre.x,y-centre.y)||1;
   handle.style.left=`${x/width*100}%`;handle.style.top=`${y/height*100}%`;
   // The label sits outside the grid, whichever way the page is turned, so it never hides a sampling square.
   handle.firstChild.style.transform=`translate(-50%,-50%) translate(${(x-centre.x)/away*34}px,${(y-centre.y)/away*34}px)`;
  });
 }
 stage.append(...handles,loupe);draw();
 showSoilStep('align','2／5　對齊色卡',message,wrap,soilActions(soilButton('返回',showSoilPhoto,'soilBack'),soilButton('轉 90°',()=>{turnSoilAnchors();draw();},'soilTurn'),next));
}
function showSoilBox(){
 const {width,height}=soil.photo,{wrap,stage,svg}=soilStage(),min=soilBoxMin(soil.anchors);stage.classList.add('soil-drag');
 const next=soilButton(soil.revealed?'看結果':'下一步',()=>soil.revealed?showSoilResult():showSoilEye(),'soilNext','soil-primary');
 const note=soilNode('p','','','soilBoxNote');note.setAttribute('role','status');
 // Background left out of the sample is painted blue, so a wrong split shows before the result does.
 const mask=soilNode('canvas','soil-mask');mask.width=width;mask.height=height;svg.before(mask);
 let start=null,previous=null;
 const mark=()=>{
  let separated=false;
  const box=soil.box,ok=!box||soilBoxOk(box,min),ctx=mask.getContext('2d');
  svg.replaceChildren();ctx.clearRect(0,0,width,height);
  if(box)soilShape(svg,'rect',{x:box.x0,y:box.y0,width:box.x1-box.x0,height:box.y1-box.y0},!ok);
  if(box&&ok&&!start){
   const found=soilCells(soil.photo.getContext('2d').getImageData(0,0,width,height),box);
   separated=found.separated;
   ctx.fillStyle='rgba(0,110,255,.6)';for(const c of found.cells)if(!c.soil)ctx.fillRect(c.x-found.step/2,c.y-found.step/2,found.step,found.step);
  }
  note.className=ok||start?'soil-note':'soil-warning';
  note.textContent=!ok&&!start?SOIL_BOX_MESSAGE:box&&!start?separated?'藍色是不算進去的背景。土沒有被塗藍就可以下一步，不對就重框。':'沒有分出背景，整個框都會算成土。框裡如果有黑卡，請縮小重框，只框土。':'按住拖曳，把整塊土框進去。土放在黑卡上，框到一點黑卡沒關係；不要框到手或色卡。';
  next.disabled=!box||!ok||!!start;
 };
 stage.onpointerdown=e=>{if(start||!e.isPrimary)return;e.preventDefault();stage.setPointerCapture?.(e.pointerId);previous=soil.box;start=soilPoint(e);};
 stage.onpointermove=e=>{if(!start||!e.isPrimary)return;const p=soilPoint(e);soil.box={x0:Math.min(start.x,p.x),y0:Math.min(start.y,p.y),x1:Math.max(start.x,p.x),y1:Math.max(start.y,p.y)};mark();};
 stage.onpointerup=e=>{if(!start||!e.isPrimary)return;if(soil.box===previous)soil.box={x0:start.x,y0:start.y,x1:start.x,y1:start.y};start=null;mark();};
 stage.onpointercancel=e=>{if(!start||!e.isPrimary)return;start=null;soil.box=previous;mark();};
 mark();
 showSoilStep('box','3／5　框住土',note,wrap,soilActions(soilButton('返回',showSoilAlign,'soilBack'),next));
}
// Nothing is computed before this step ends, so the answer by eye cannot be swayed.
function showSoilEye(){
 const page=MUNSELL_PAGES.find(p=>p.id===soil.page),grid=soilNode('div','munsell-grid','','soilEyeGrid');
 // 「略過」 and the chips can sit where 「下一步」 was.
 const answer=notation=>{if(!soilSettled())return;soil.eye=notation;showSoilResult();};
 fillMunsellGrid(grid,page,null,color=>answer(color.notation));
 showSoilStep('eye','4／5　先選你用眼睛比的答案',soilNode('p','soil-note',`${page.id} 頁`),grid,soilActions(soilButton('返回',showSoilBox,'soilBack'),soilButton('略過',()=>answer(null),'soilSkip')));
}
function soilCard(tag,swatch,title,detail){
 const card=soilNode(tag,'soil-card'),colour=soilNode('span','soil-swatch');colour.style.background=swatch;
 card.append(colour,soilNode('strong','',title),soilNode('span','soil-card-name',detail));
 return card;
}
function showSoilResult(){
 const back=soilButton('返回',()=>{if(soilSettled())showSoilBox();},'soilBack');
 let chips,sample,result;
 try{
  const image=soil.photo.getContext('2d').getImageData(0,0,soil.photo.width,soil.photo.height);
  chips=sampleChips(image,soil.anchors,soil.page);sample=sampleSoil(image,soil.box,soilBoxMin(soil.anchors));result=matchSoil(chips,sample);
 }catch(error){showSoilStep('result','沒有算出結果',soilNode('p','soil-warning',error.message),soilActions(back));return;}
 soil.revealed=true;
 soil.pending={page:soil.page,lab:linearToLab(sample),estimate:result.estimate,top:result.top,source:soil.source,quality:result.quality};
 const row=soilNode('div','soil-results');row.append(soilCard('div',linearToHex(sample),'這次的土','取樣色'));
 for(const {notation,name} of result.top){
  const card=soilCard('button',linearToHex(chips.find(c=>c.notation===notation).rgb),notation,name);
  card.type='button';card.dataset.notation=notation;card.setAttribute('aria-label',`${notation} ${name}`);card.onclick=()=>{if(soilSettled())pickMunsell({notation,name});};row.append(card);
 }
 const content=[soilNode('p','soil-lead','請對照實體色卡再選'),row,soilNode('p','soil-note',soil.eye?`你用眼睛選的：${soil.eye}`:'眼睛的答案：略過')];
 if(result.quality==='check'){
  const warning=soilNode('div','soil-warning');warning.append(soilNode('p','','色卡可能反光或沒對齊，建議重拍'),soilButton('重拍',()=>{if(soilSettled())showSoilPhoto();},'soilRetake'));
  content.unshift(warning);
 }
 showSoilStep('result','5／5　最像的 3 格',...content,soilActions(back,soilButton('都不像，自己選',()=>{if(!soilSettled())return;munsellPage=soil.page;leaveSoilFlow();},'soilNone')));
}
function editDrillingLayer(index){
 const hole=drillingHole(),l=hole.layers[index],f=drillingForm;
 if(f.index===null&&(f.to||f.color||f.soil||f.note)&&!confirm(`新增中的這層尚未加入，要放棄它並改為編輯第 ${index+1} 層？`))return;
 drillingForm={index,to:String(l.to),color:l.color,soil:l.soil,note:l.note,otherSoil:!!l.soil&&!choices(drillingHoles,'soil').includes(l.soil)};drillingSuggestMode='next';
 saveLayerDraft();renderDrillingEditor();$('drillingLayerForm').scrollIntoView({block:'start'});
}
// Fills the draft only; the user still checks it and taps 加入此層. The depth is never copied.
function copyLayerFrom(source){
 const hole=drillingHole(),f=drillingForm,index=f.index??hole.layers.length;
 const from=source==='above'?hole.layers[index-1]:previousHole(drillingHoles,hole)?.layers[index];if(!from)return;
 drillingForm={...f,color:from.color,soil:from.soil,note:from.note,otherSoil:!!from.soil&&!choices(drillingHoles,'soil').includes(from.soil)};
 saveLayerDraft();renderLayerForm();drillingSay(`已複製${source==='above'?'上一層':`上一孔 ${holeName(previousHole(drillingHoles,hole))} 第 ${index+1} 層`}的土色、土質、備註；請輸入底部深度後按「${f.index===null?'加入此層':'儲存此層'}」`);
}
function hideNoteSuggest(){
 const modes=$('drillingSuggestModes'),bar=$('drillingNoteSuggest');
 if(modes)modes.hidden=true;
 if(bar){bar.hidden=true;bar.replaceChildren();}
}
function makeSuggestChip(phrase,onclick){
 const b=chipButton(phrase,false,onclick);
 b.addEventListener('pointerdown',e=>e.preventDefault());
 b.addEventListener('mousedown',e=>e.preventDefault());
 return b;
}
let drillingFactPick=null,drillingPresetOptions=null;
// 要素：✗＝還沒寫到、✓＝已寫到；兩種都能點開詞庫（老闆 12-21：點開後一直滑著選，連選好幾句），再點一次收起。
function renderNoteFacts(){
 const box=$('drillingNoteFacts');if(!box)return null;
 const list=drillFactChecklist({note:drillingForm.note,holes:drillingHoles,limit:160});
 box.replaceChildren(...list.items.map(({key,have})=>{
  const b=text('button',key+(have?' ✓':' ✗'));b.type='button';b.className='fact'+(have?' have':'');b.setAttribute('aria-pressed',String(drillingFactPick===key));
  b.addEventListener('pointerdown',e=>e.preventDefault());b.addEventListener('mousedown',e=>e.preventDefault());
  b.onclick=()=>{drillingFactPick=drillingFactPick===key?null:key;const note=$('drillingLayerNote');if(document.activeElement!==note)note.focus({preventScroll:true});renderNoteSuggest();};
  return b;}));
 return list;
}
function renderNoteSuggest(){
 const bar=$('drillingNoteSuggest'),modes=$('drillingSuggestModes');if(!bar)return;
 const note=drillingForm.note,caret=drillingNoteCaret,holes=drillingHoles;
 const list=renderNoteFacts();
 if(list&&drillingFactPick){
  if(modes)modes.hidden=true;
  const key=drillingFactPick,close=makeSuggestChip(`收起${key}`,()=>{drillingFactPick=null;renderNoteSuggest();});close.classList.add('fact-close');
  const keep=bar.classList.contains('fact-options')&&bar.dataset.fact===key?bar.scrollTop:0;
  bar.classList.add('fact-options');bar.dataset.fact=key;
  bar.replaceChildren(close,...list.options(key).map(phrase=>{const b=makeSuggestChip(phrase,()=>acceptNoteSuggestion(phrase));b.classList.add('work-hint');return b;}));
  bar.scrollLeft=0;bar.scrollTop=keep;bar.hidden=false;
  return;
 }
 bar.classList.remove('fact-options');delete bar.dataset.fact;
 if(isTypingFragment({note,caret,holes})){
  if(modes)modes.hidden=true;
  const items=suggestNotes({note,caret,holes});
  bar.replaceChildren(...items.map(({text:phrase,label})=>makeSuggestChip(label||phrase,()=>acceptNoteSuggestion(phrase))));
  bar.scrollLeft=0;bar.hidden=!items.length;
  return;
 }
 const rep=rephrase({note,caret,holes});
 if(drillingSuggestMode==='rephrase'&&!rep)drillingSuggestMode='next';
 if(modes){
  modes.hidden=false;
  for(const b of modes.querySelectorAll('button[data-mode]')){
   const m=b.dataset.mode;
   b.disabled=m==='rephrase'&&!rep;
   b.setAttribute('aria-pressed',String(m===drillingSuggestMode));
  }
 }
 if(drillingSuggestMode==='rephrase'&&rep){
  bar.replaceChildren(...rep.items.map(({text:phrase})=>makeSuggestChip(phrase,()=>acceptNoteReplacement(rep.range,phrase))));
  bar.scrollLeft=0;bar.hidden=!rep.items.length;
 }else if(drillingSuggestMode==='detail'){
  const groups=detailHints({note,holes}),nodes=[];
  for(const g of groups){
   const label=text('span',g.facet+'：');label.className='drilling-suggest-facet';
   nodes.push(label);
   for(const {text:phrase} of g.items)nodes.push(makeSuggestChip(phrase,()=>acceptNoteSuggestion(phrase)));
  }
  bar.replaceChildren(...nodes);
  bar.scrollLeft=0;bar.hidden=!nodes.length;
 }else{
  const items=suggestNotes({note,caret,holes});
  bar.replaceChildren(...items.map(({text:phrase})=>makeSuggestChip(phrase,()=>acceptNoteSuggestion(phrase))));
  bar.scrollLeft=0;bar.hidden=!items.length;
 }
}
function applyNoteEdit(r){
 const box=$('drillingLayerNote');
 drillingForm.note=r.note;box.value=r.note;drillingNoteCaret=r.caret>=r.note.length?null:r.caret;saveLayerDraft();
 if(document.activeElement!==box)box.focus({preventScroll:true});
 if(r.select){box.setSelectionRange(...r.select);hideNoteSuggest();}
 else{box.setSelectionRange(r.caret,r.caret);renderNoteSuggest();}
}
function acceptNoteSuggestion(phrase){applyNoteEdit(acceptSuggestion(drillingForm.note,drillingNoteCaret,phrase));}
function acceptNoteReplacement(range,phrase){applyNoteEdit(replaceRange(drillingForm.note,range,phrase));}
function addNotePhrase(phrase){
 const box=$('drillingLayerNote'),r=insertPhrase(drillingForm.note,phrase,drillingNoteCaret);
 drillingForm.note=r.note;box.value=r.note;drillingNoteCaret=r.caret>=r.note.length?null:r.caret;saveLayerDraft();
 if(r.select){box.focus({preventScroll:true});box.setSelectionRange(...r.select);}
}
const HOLE_FACTS=Object.freeze([['drillingSurface','surface'],['drillingEndReason','endReason']]);
const HOLE_PICKS=Object.freeze([['drillingWeather','weather','天氣'],['drillingTool','tool','鑽具'],['drillingGroundwater','groundwater','地下水位']]);
const HOLE_PICK_SEEDS=Object.freeze({
 weather:['晴','多雲','陰','小雨','雨後'],
 tool:['手搖螺旋鑽，口徑__公分','半圓槽鑽，口徑__公分','機械鑽'],
 groundwater:['未見地下水','__公分見地下水','__公分見地下水，孔壁塌陷']
});
// 本案其他孔用過的值優先（用得多的在前），再接標準選項。
function holePickOptions(key,hole,current){
 // 地下水位每孔的深度不同，別孔的值沒有參考價值：只列標準寫法。
 const counts=new Map();if(key!=='groundwater')for(const h of drillingHoles)if(h.id!==hole.id&&h[key])counts.set(h[key],(counts.get(h[key])??0)+1);
 return [...new Set([...[...counts].sort((a,b)=>b[1]-a[1]).map(([v])=>v),...HOLE_PICK_SEEDS[key]])].filter(v=>v!==current).slice(0,8);
}
function renderHolePicks(){
 const hole=drillingHole();if(!hole)return;
 for(const [id,key] of HOLE_PICKS){
  $(id+'Chips').replaceChildren(...holePickOptions(key,hole,$(id).value.trim()).map(v=>makeSuggestChip(v,()=>{
   const input=$(id);input.value=v;editDrillingHole({[key]:v});renderHolePicks();
   const blank=firstSlot(v);if(blank){input.focus({preventScroll:true});input.setSelectionRange(...blank);}
  })));
  $(id+'Chips').scrollLeft=0;
 }
}
const factCaret=input=>document.activeElement===input&&input.selectionStart<input.value.length?input.selectionStart:null;
// Other holes only: this hole's own text is saved on every keystroke, and would read as a finished phrase while still being typed.
function renderHoleFacts(){
 const hole=drillingHole();if(!hole)return;
 const holes=drillingHoles.filter(h=>h.id!==hole.id),depth=holeDepth(hole);
 for(const [id,key] of HOLE_FACTS){
  const input=$(id),caret=factCaret(input);
  const items=suggestFact(key,{text:input.value,caret,holes,depth});
  const bar=$(id+'Chips');bar.replaceChildren(...items.map(({text:phrase,label})=>makeSuggestChip(label||phrase,()=>acceptFactSuggestion(id,key,phrase))));bar.scrollLeft=0;
 }
}
// A phrase with a blank (「__公分…」 before the first layer) selects it so the user types the depth.
function acceptFactSuggestion(id,key,phrase){
 const input=$(id),r=acceptSuggestion(input.value,factCaret(input),phrase);
 input.value=r.note;editDrillingHole({[key]:r.note.trim()});
 if(document.activeElement!==input)input.focus({preventScroll:true});
 input.setSelectionRange(...(r.select??[r.caret,r.caret]));renderHoleFacts();
}
// 漏層（老闆 12-22）：填了沒按「加入此層」就拍土芯照或開新孔，那層不會進紀錄。先問；加入失敗（例如沒填深度）會丟出錯誤，停在這孔。
async function settleLayerDraft(next){
 const hole=drillingHole(),f=drillingForm;if(!layerPending(hole,f))return;
 const what=f.index===null?`第 ${hole.layers.length+1} 層填了還沒加入`:`第 ${f.index+1} 層改了還沒儲存`,act=f.index===null?'加入':'儲存';
 if(confirm(`孔 ${holeName(hole)} ${what}。\n按「確定」：先${act}這一層，再${next}。\n按「取消」：不${act}，直接${next}（草稿留在這孔）。`)){try{await submitLayer();}catch(error){tab('monitoring');$('drillingLayerForm').scrollIntoView({block:'start'});throw error;}}
}
// 有土芯照又有分層、沒有懸著的草稿，就是完成。
function finishHole(){
 const hole=drillingHole();if(!hole||hole.status==='done'||!hole.corePhotoIds.length||!hole.layers.length||layerPending(hole,drillingForm))return;
 saveDrillingHole({...hole,status:'done'}).catch(()=>{ /* Shown by the save queue. */ });
}
const holeDraftPending=h=>layerPending(h,h.id===drillingOpenId?drillingForm:readLayerDraft(h.id));
async function submitLayer(){
 const hole=drillingHole(),f=drillingForm,index=f.index??hole.layers.length;
 const blank=firstSlot(f.note);if(blank){const box=$('drillingLayerNote');box.focus();box.setSelectionRange(...blank);throw Error(`備註還有「${SLOT}」沒填，請輸入數字或刪掉`);}
 const layers=putLayer(hole.layers,index,{to:parseDepth(f.to),color:f.color,soil:f.soil.trim(),note:f.note.trim()});
 await saveDrillingHole({...hole,layers,...hole.corePhotoIds.length?{status:'done'}:{}});
 if(hole.layers.length===0)$('drillingBasics').open=false;
 const saved=layers[index];drillingForm=emptyLayerForm();drillingSuggestMode='next';saveLayerDraft();renderDrilling();
 drillingSay(`${f.index===null?'已加入':'已更新'} ${saved.from}~${saved.to} cm`);
 if(f.index===null)$('drillingLayerForm').scrollIntoView({block:'start'});
}
async function removeDrillingLayer(index){
 const hole=drillingHole(),l=hole.layers[index];
 if(!confirm(`刪除 ${l.from}~${l.to} cm 這一層？`+(index<hole.layers.length-1?`下一層會往上接到 ${l.from} cm。`:'')))return;
 const layers=removeLayer(hole.layers,index);
 if(drillingForm.index===index){drillingForm=emptyLayerForm();drillingSuggestMode='next';}else if(drillingForm.index>index)drillingForm.index--;
 saveLayerDraft();await saveDrillingHole({...hole,layers});renderDrilling();drillingSay(`已刪除 ${l.from}~${l.to} cm`);
}
// Both photo series come from the phone's camera app; one GPS fix is taken as the file returns. The core photo's fix is
// the hole's backup position (CSV), since the surface photo may be from a spot abandoned after hitting stone.
async function saveHolePhoto(kind,file){
 const {key,label,marksDone}=HOLE_PHOTOS[kind],id=drillingOpenId;drillingSay(`正在定位並儲存${label}…`);
 const {reading,problem}=await locateOnce(navigator.geolocation),result=await importPhotoFiles([file],{...nativeCameraFields(reading),...projectInfo(currentProject).boardHead?{board:{...DEFAULT_BOARD}}:{}});say('');if(!result.ids.length)throw Error(result.message);
 // Linked to the hole only once the original reads back from IndexedDB; otherwise the button stays for a retake.
 if(!await storedOriginalReadable(result.ids[0]))throw Error(`${label}沒有完整存入本機，未加入此孔。請再按一次拍照。`);
 const hole=drillingHoles.find(h=>h.id===id);if(!hole)throw Error(`此孔已不存在，${label}仍保存在 App 內，完整備份 .tar 會包含它`);
 await saveDrillingHole({...hole,[key]:[...hole[key],result.ids[0]]});renderDrilling();
 // 照片先存好才問，問的結果不影響照片。
 let layerProblem='';
 if(marksDone&&drillingOpenId===id){
  try{await settleLayerDraft('收孔');}catch(error){layerProblem=error.message;}
  const now=drillingHole();if(!layerProblem&&now.layers.length&&now.status!=='done')await saveDrillingHole({...now,status:'done'});
  renderDrilling();
 }
 const done=drillingHoles.find(h=>h.id===id)?.status==='done';
 const p=photos.find(p=>p.id===result.ids[0]),gps=reading?`GPS 精度約 ${Math.round(reading.accuracyM)} 公尺`:`沒有 GPS（${problem}）`;
 drillingSay(`${label}已存為 ${p?photoLabel(p):'照片'}，${gps}。`+(p?.board?'字牌貼在右下角，擋到東西就按「移動字牌」。':'')+(!marksDone?'':layerProblem?`但最後一層還沒加入：${layerProblem}。補好後按「加入此層」就會標為完成。`:done?`孔 ${holeName(hole)} 標為完成；收拾好可按「＋ 開新孔」。`:'這孔還沒有分層，先不標完成；加入分層後會自動標為完成。'));
 if(done&&marksDone)$('drillingNextHole').scrollIntoView({block:'center',behavior:'smooth'});
}
async function editPhotoBoard(id){
 const p=photos.find(p=>p.id===id),original=assets.find(a=>a.id===id)?.original,hole=drillingHoles.find(h=>holePhotoIds(h).includes(id));if(!p||!original||!hole)throw Error('找不到照片，請重新整理。');
 const result=await openBoardDialog({photo:p,original,lines:boardLines(projectInfo(projectOf(p)).boardHead,hole.holeNo)});if(!result)return;
 if(result.turn){const im=new Image(),url=URL.createObjectURL(original);try{im.src=url;await im.decode();await db.setPhotoRotation(id,(previewRotation(p,im.naturalWidth,im.naturalHeight)+result.turn)%360,result.turn);}finally{URL.revokeObjectURL(url);}}
 await db.setPhotoBoard(id,result.board);
 for(const k of previewCache.keys())if(k.startsWith(id+':'))previewCache.delete(k);
 await load();drillingListKey='';renderDrilling();drillingSay(`${photoLabel(p)}：${result.board?'字牌已儲存':'這張不貼字牌'}${result.turn?'，照片已轉正':''}；原始影像沒有更動`);
}
async function leadHolePhoto(kind,photoId){
 const {key}=HOLE_PHOTOS[kind],hole=drillingHole();if(!hole?.[key].includes(photoId))return;
 await saveDrillingHole({...hole,[key]:[photoId,...hole[key].filter(id=>id!==photoId)]});renderDrilling();
 drillingSay(kind==='core'?'已設為代表照片：Word／Google 文件與孔列表會用這張':'已設為代表地表照');
}
// Deleting removes the photo from the App too; a photo left behind would still be uploaded and backed up.
async function removeHolePhoto(kind,photoId){
 const {key,label,marksDone}=HOLE_PHOTOS[kind],hole=drillingHole();if(!hole?.[key].includes(photoId))return;
 const p=photos.find(p=>p.id===photoId),name=p?photoLabel(p):'這張'+label;
 if(!confirm(`刪除${label} ${name}？會從孔 ${holeName(hole)} 移除，並從 App 永久刪除原圖（之後不會上傳或備份）。無法復原。`))return;
 const ids=hole[key].filter(id=>id!==photoId);
 await saveDrillingHole({...hole,[key]:ids,...marksDone&&!ids.length?{status:'drilling'}:{}});
 if(p){
  try{await db.deletePhotos([photoId]);}catch(error){renderDrilling();throw Error(`已從此孔移除，但照片未刪除：${error.message}`);}
  rotations.delete(photoId);for(const k of previewCache.keys())if(k.startsWith(photoId+':'))previewCache.delete(k);await load();
 }
 renderDrilling();drillingSay(`已刪除${label} ${name}`+(marksDone&&!ids.length?`；孔 ${holeName(hole)} 沒有土芯照了，改回鑽探中`:''));
}
async function storedOriginalReadable(photoId){
 try{const blob=(await db.all('assets')).find(a=>a.id===photoId)?.original;return blob instanceof Blob&&blob.size>0&&(await blob.slice(0,64).arrayBuffer()).byteLength>0;}catch{return false;}
}
// Core photos live only in this browser's IndexedDB: the 孔列表 backup card says what the last full .tar did not hold.
const DRILLING_BACKUP_KEY='field-drilling-last-backup';
const readBackupMark=()=>{try{return parseBackupMark(safeGetLocalStorage()?.getItem(projectKey(DRILLING_BACKUP_KEY,currentProject)));}catch{return null;}};
// Called by the #backup handler once the .tar is handed to the browser; one full backup covers every drilling project.
function recordDrillingBackup(manifest){
 for(const p of projectsOfKind('drilling'))try{safeGetLocalStorage()?.setItem(projectKey(DRILLING_BACKUP_KEY,p.id),JSON.stringify(backupMark(manifest,p.id)));}catch{ /* The card keeps showing the work as not backed up. */ }
 renderDrillingBackup();
}
// ── 備份到雲端硬碟：打包後直接分段上傳，手機上不留 .tar ──
function backupFolderBlock(){
 const wrap=text('div','');wrap.className='backup-folder';
 const input=document.createElement('input');input.type='hidden';input.id='backupFolder';
 const path=document.createElement('input');path.id='backupFolderPath';path.readOnly=true;path.placeholder='尚未選擇資料夾';
 const label=text('label','備份放在');label.append(path);
 const choose=text('button','換資料夾');choose.type='button';choose.id='backupChooseFolder';choose.onclick=()=>openDriveFolderBrowser('backup');
 const saved=readOptionalSetting(BACKUP_FOLDER_KEY)||'';input.value=saved;path.value=savedFolderPath(BACKUP_FOLDER_KEY,saved)||(saved?'已儲存的資料夾（請重新選擇）':'');
 const from=document.createElement('input');from.type='date';from.id='backupFromDay';
 from.onchange=()=>{if(!validDay(from.value)){renderCloudBackup();return;}try{safeGetLocalStorage()?.setItem(backupFromKey(),from.value);}catch{}renderCloudBackup();};
 const fromLabel=text('label','雲端備份從這天起的照片');fromLabel.className='backup-from';fromLabel.append(from);
 const status=text('p','');status.id='backupCloudStatus';status.className='drilling-status';status.setAttribute('role','status');
 wrap.append(input,label,choose,fromLabel,status);return wrap;
}
const BACKUP_FOLDER_KEY='field-backup-drive-folder',BACKUP_CLOUD_KEY='field-backup-cloud-last';
// 每個專案各自的起始日：第一次按雲端備份時定為目前工作日；之後只往後累積，要補舊的日子就把日期往前改。
const backupFromKey=()=>projectKey('field-backup-cloud-from',currentProject),cloudMarkKey=()=>projectKey(BACKUP_CLOUD_KEY,currentProject);
function cloudBackupScope(){const saved=readOptionalSetting(backupFromKey());return {projectId:currentProject,fromDay:validDay(saved)?saved:(validDay(activeDay)?activeDay:localDay())};}
const projectShort=id=>{const p=projectInfo(id);return p.shortName||p.name;};
const cloudDrive={ensureBackupPhotoFolder,listBackupPhotos,uploadBackupPhoto,uploadBackupManifest,downloadBackupManifest,downloadBackupPhoto};
function backupCloudSay(message){if($('backupCloudStatus'))$('backupCloudStatus').textContent=message;say(message);}
function readCloudBackup(){try{const m=JSON.parse(safeGetLocalStorage()?.getItem(cloudMarkKey())||'null');return m&&Number.isFinite(m.at)&&typeof m.name==='string'?m:null;}catch{return null;}}
function renderCloudBackup(){
 const last=readCloudBackup(),text=last?`上次雲端備份：${new Date(last.at).toLocaleString('zh-TW',{hour12:false})}（${last.path||'雲端資料夾'}）`:'尚未備份到雲端';
 const scope=cloudBackupScope(),range=`備份範圍：${projectShort(scope.projectId)}，${scope.fromDay} 起的照片＋這個專案的全部鑽探孔。`;
 for(const id of ['backupCloudLast','backupCloudLastMain'])if($(id))$(id).textContent=text+'\n'+range;
 if($('backupFromDay')&&document.activeElement!==$('backupFromDay'))$('backupFromDay').value=scope.fromDay;
}
const backupStamp=at=>{const d=new Date(at),two=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${two(d.getMonth()+1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;};
const megabytes=n=>(n/1048576).toFixed(n<10485760?1:0);
async function backupToCloud(){
 try{await backupToCloudOnce();}catch(error){backupCloudSay('未備份到雲端：'+error.message);}
}
async function backupToCloudOnce(){
 let folder=null;try{folder=parseDriveId($('backupFolder').value.trim());}catch{}
 if(!folder){backupCloudSay('第一次使用：請選一個雲端資料夾放備份（建議公司共用雲端硬碟裡的資料夾）。選好後再按一次「備份到雲端硬碟」。');await openDriveFolderBrowser('backup');return;}
 if(!navigator.onLine){backupCloudSay('目前沒有網路，回到有網路的地方再備份。');return;}
 await authorize();
 // The phone must not sleep mid-upload: the page would stop sending.
 let lock=null;try{lock=await navigator.wakeLock?.request('screen');}catch{}
 try{
  const scope=cloudBackupScope();try{safeGetLocalStorage()?.setItem(backupFromKey(),scope.fromDay);}catch{}
  backupCloudSay('正在整理要備份的資料…');const backup=await collectBackup(scope),name=`field-notebook-${scope.projectId}-${backupStamp(backup.manifest.createdAt)}.json`;
  const result=await backupIncremental({backup,folderId:folder,name,drive:cloudDrive,onProgress:p=>backupCloudSay(p.phase==='compare'?'正在比對雲端已有的照片…':p.phase==='manifest'?'照片都傳好了，正在寫入備份清單…':p.count?`正在上傳新照片 ${p.done}／${p.count} 張（${megabytes(p.sent)}／${megabytes(p.bytes)} MB）。請保持 App 開著、不要鎖螢幕。`:'雲端已有全部照片，不用再傳。')});
  recordDrillingBackup(backup.manifest);
  try{safeGetLocalStorage()?.setItem(cloudMarkKey(),JSON.stringify({at:backup.manifest.createdAt,name:result.file.name||name,id:result.file.id,path:$('backupFolderPath').value||'',photos:result.photos,uploaded:result.uploaded}));}catch{}
  renderCloudBackup();backupCloudSay(`已備份到雲端：${projectShort(scope.projectId)} ${scope.fromDay} 起的 ${result.photos} 張照片（這次新傳 ${result.uploaded} 張、${megabytes(result.bytes)} MB${result.uploaded<result.photos?'，其餘雲端已有':''}），${backupHolesNote(backup)}。每張照片都核對過大小與指紋。`);
 }finally{try{await lock?.release();}catch{}}
}
async function backupFromDrilling(){
 const before=readBackupMark()?.at;$('drillingBackupStatus').textContent='正在建立完整備份…';
 await $('backup').onclick();
 $('drillingBackupStatus').textContent=readBackupMark()?.at!==before?'已交給瀏覽器下載 .tar。請到下載資料夾確認檔案存在（App 無法得知下載是否被取消）。':$('status').textContent;
}
const PERSIST_TEXT={checking:'正在確認瀏覽器是否允許持續儲存…',granted:'瀏覽器已允許持續儲存：空間不足時不會自動清除本機資料。手機遺失、重設或清除網站資料仍會失去，請照樣備份。',denied:'瀏覽器未允許持續儲存：空間不足時本機資料可能被清除，請勤備份。',unsupported:'這個瀏覽器無法要求持續儲存，請勤備份。'};
let drillingPersist='checking',drillingPersistAsked=null;
// Asked once, quietly, the first time a drilling project opens; Chrome decides without a prompt.
function askDrillingPersistence(){
 drillingPersistAsked??=(async()=>{
  const storage=navigator.storage;if(!storage?.persist){drillingPersist='unsupported';return;}
  try{drillingPersist=await storage.persisted?.()||await storage.persist()?'granted':'denied';}catch{drillingPersist='denied';}
 })().then(renderDrillingBackup);
}
function renderDrillingBackup(){
 renderCloudBackup();if(!$('drillingBackup'))return;
 const mark=readBackupMark(),gap=backupGap(drillingHoles,mark),outstanding=gap.holes+gap.photos>0;
 $('drillingBackupLast').textContent=mark?`上次完整備份：${new Date(mark.at).toLocaleString('zh-TW',{hour12:false})}`:'尚未備份';
 $('drillingBackupGap').textContent=outstanding?`${mark?'之後':'目前'}有 ${gap.holes} 孔、${gap.photos} 張鑽探照片尚未備份`:drillingHoles.length?'所有鑽探孔與照片都在上次備份裡':'尚無鑽探孔';
 $('drillingBackup').dataset.outstanding=String(outstanding);
 $('drillingPersist').textContent=PERSIST_TEXT[drillingPersist];
 $('drillingBackupNudge').hidden=!gap.photos;
 $('drillingNudgeText').textContent=`鑽探照片只存在這支手機，記得備份（${gap.photos} 張尚未備份）`;
}
async function removeDrillingHole(){
 const hole=drillingHole();if(!hole)return;
 if(!confirm(`刪除孔 ${holeName(hole)} 和它的 ${hole.layers.length} 層紀錄？無法復原。土芯照不會刪除，仍保存在 App 內，完整備份 .tar 會包含它。`))return;
 await drillingSaving;await deleteHole(hole.id);drillingHoles=drillingHoles.filter(h=>h.id!==hole.id);shareProgressSoon();
 try{safeGetLocalStorage()?.removeItem(drillingDraftKey(hole.id));}catch{}
 closeDrillingHole();drillingSay(`已刪除孔 ${holeName(hole)}；土芯照仍保存在 App 內，完整備份 .tar 會包含它`);
}
const drillingChosen=h=>drillingExportChoice.get(h.id)??h.status==='done';
function renderDrillingExport(){
 const holes=sortHoles(drillingHoles),list=$('drillingExportList');list.replaceChildren();
 if(!holes.length)list.append(text('li','尚無鑽探孔'));
 for(const h of holes){
  const item=text('li',''),label=text('label',''),check=document.createElement('input');check.type='checkbox';check.checked=drillingChosen(h);check.dataset.holeId=h.id;
  check.onchange=()=>{drillingExportChoice.set(h.id,check.checked);renderDrillingExport();};
  label.append(check,text('span',`${holeName(h)} · ${holeDepth(h)} cm · ${h.layers.length} 層 · ${h.status==='done'?'完成':'鑽探中'}${holeDraftPending(h)?' · 有一層填了沒加入':''}`));item.append(label);list.append(item);
 }
 const n=holes.filter(drillingChosen).length;
 $('drillingDownload').textContent=`分享／下載 Word（${n} 孔）`;$('drillingUpload').textContent=`上傳為 Google 文件（${n} 孔）`;$('drillingCsv').textContent=`匯出孔資料 CSV（全部 ${holes.length} 孔）`;
}
async function prepareDrillingDoc(){
 await drillingSaving;if(drillingSaveError)throw Error('有鑽探紀錄未存入本機，請先處理');
 const holes=sortHoles(drillingHoles).filter(drillingChosen);if(!holes.length)throw Error('請至少勾選一孔');
 const images=new Map(),missing=[];
 for(const [i,h] of holes.entries()){
  if(!h.corePhotoIds.length)continue;
  const lead=representativePhoto(h),p=photos.find(p=>p.id===lead),a=assets.find(a=>a.id===lead);
  if(!p||!a){missing.push(holeName(h));continue;}
  $('drillingExportStatus').textContent=`正在本機整理土芯照 ${i+1}/${holes.length}，不會上傳…`;
  images.set(h.id,await exportJpeg(withBoard(p),a.original));
 }
 return {blob:await drillingDocx(holes,{photos:images}),name:`鑽探紀錄_${projectInfo(currentProject).shortName}_${rocDayName(activeDay)}`,count:holes.length,missing};
}
const missingNote=missing=>missing.length?`；${missing.join('、')} 的土芯照不在本機，表內留空`:'';
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
async function downloadDrillingDoc(){
 const {blob,name,count,missing}=await prepareDrillingDoc(),file=name+'.docx',status=$('drillingExportStatus');
 showDelivery(status,await deliverFile(blob,file,{title:'鑽探紀錄',cloud:linkCloud()}),file);
 if(missing.length)status.prepend(`${count} 孔${missingNote(missing)}。`);
}
async function uploadDrillingDoc(){
 if(!hasToken())throw Error('尚未登入 Google，請先按「連線 Google 帳號」');
 const folderId=parseDriveId($('drillingFolder').value);if(!folderId)throw Error('請先選擇雲端資料夾');
 const {blob,name,count,missing}=await prepareDrillingDoc();$('drillingExportStatus').textContent='正在上傳並轉成 Google 文件…';
 await uploadDayDoc(activeDay,blob,folderId,{name});$('drillingExportStatus').textContent=`已上傳 Google 文件：${name}（${count} 孔）${missingNote(missing)}`;
}
async function downloadDrillingCsv(){
 await drillingSaving;if(!drillingHoles.length)throw Error('尚無鑽探孔');
 const label=id=>{const p=photos.find(p=>p.id===id);return p?formatPhotoFileName(p).replace(/\.\w+$/,''):'（照片不在本機）';};
 downloadBlob(new Blob([holesCsv(drillingHoles,label,id=>photos.find(p=>p.id===id)?.location??null)],{type:'text/csv;charset=utf-8'}),`鑽探孔資料_${projectInfo(currentProject).shortName}_${rocDayName(activeDay)}.csv`);
 $('drillingExportStatus').textContent=`已交給瀏覽器下載 CSV（${drillingHoles.length} 孔）。`;
}
window.addEventListener('beforeunload',e=>{if(drillingPendingSaves||drillingWorking){e.preventDefault();e.returnValue='';}});
// One monitoring panel per monitoringFormat. A panel with otherExport takes the shared photo tools; folder = the FOLDER_TARGETS entry its Word files go to.
const MONITORING_PANELS={
 nanke:{panel:'nankeMonitoring',folder:'monitoring',tab:'監看表單'},
 shanhua:{panel:'shanhuaMonitoring',folder:'shanhua',otherExport:'shanhuaOtherExport',shareAfter:'shanhuaDownload',hydrate:hydrateShanhuaUI,tab:'監看表單'},
 nuke1:{panel:'nuke1Monitoring',otherExport:'nuke1OtherExport',shareAfter:'nuke1Download',hydrate:hydrateNuke1UI,tab:'監看表單'},
 drilling:{panel:'drillingMonitoring',folder:'drilling',otherExport:'drillingOtherExport',hydrate:hydrateDrillingUI,tab:'鑽探紀錄'}
};
function syncProjectPickers(){
 const kind=projectInfo(currentProject).kind;$('projectKind').value=kind;
 $('project').replaceChildren(...projectsOfKind(kind).map(p=>{const option=text('option',p.shortName);option.value=p.id;option.title=p.name;return option;}));$('project').value=currentProject;
}
let projectUIReady=false,sharedToolSlots=[],nankeAlsoDoc=true;
function renderProjectUI(){
 if(!projectUIReady){
  projectUIReady=true;nankeAlsoDoc=$('photoAlsoDoc').checked;ensureNuke1SlotField();
  for(const k of PROJECT_KINDS)if(projectsOfKind(k.id).length){const option=text('option',k.label);option.value=k.id;$('projectKind').append(option);}
  const wrapper=document.createElement('div');wrapper.id='nankeMonitoring';wrapper.append(...$('monitoring').childNodes);$('monitoring').append(wrapper,buildShanhuaUI(),buildNuke1UI(),buildDrillingUI());
  const shared=[$('exportWord'),$('backup'),$('restore').parentElement,...['restoreCloud','cloudRestoreList','persist','storage','photoDriveExport'].map($)];
  sharedToolSlots=shared.map(node=>{const slot=document.createComment('shared project photo tool');node.before(slot);return {node,slot};});
  // Defense in depth: hidden Nanke controls must not dispatch for other projects.
  document.addEventListener('click',e=>{if(!isNanke()&&e.target.closest('#nankeMonitoring,#masterSetupDialog,#scopePhrasePanel')){e.preventDefault();e.stopImmediatePropagation();}},true);
 }
 syncProjectPickers();$('projectName').textContent=projectInfo(currentProject).name;
 $('areaDatasetNote').hidden=!projectInfo(currentProject).areaReference;
 const panel=MONITORING_PANELS[projectInfo(currentProject).monitoringFormat];
 for(const p of Object.values(MONITORING_PANELS))$(p.panel).hidden=p!==panel;
 $('nuke1SlotField').hidden=!isNuke1()||!edit;
 document.querySelector('[data-tab="monitoring"] .tab-label').textContent=panel.tab;
 panel.hydrate?.();
 // Each kind shows its own bottom tabs (projectTabs); never leave the user on a hidden tab. 建立紀錄集 hides via CSS when there is no 紀錄集.
 const shown=projectTabs(currentProject);
 for(const b of document.querySelectorAll('nav [data-tab]'))if(b.dataset.tab!=='editor')b.hidden=!shown.includes(b.dataset.tab);
 document.body.dataset.groups=usesGroups(currentProject)?'on':'off';
 if(active!=='editor'&&!shown.includes(active))tab(shown[0]);
 $('scopePhrasePanel').hidden=!isNanke();
 for(const {node,slot} of sharedToolSlots){
  if(!panel.otherExport)slot.after(node);
  else if(node.id==='photoDriveExport')$(panel.otherExport).before(node);
  else if(node.id==='exportWord')panel.shareAfter?$(panel.shareAfter).after(node):slot.after(node);
  else $(panel.otherExport).querySelector('.actions').append(node);
 }
 $('photoAlsoDoc').parentElement.hidden=!isNanke();
 if(!isNanke())$('photoAlsoDoc').checked=false;
 $('exportWord').hidden=!usesGroups(currentProject);
 refreshUploadSummary();
}
async function changeProject(id){
 if(id===currentProject)return;
 if(isShanhua()&&shanhuaReady)saveShanhuaDraft();
 if(isNuke1()&&nuke1Ready)saveNuke1Draft();
 if(nuke1Working)throw Error('請先完成簽名儲存');
 if(shanhuaWorking)throw Error('請先完成紀錄表圖片儲存或輸出');
 if(drillingWorking)throw Error('請先完成土芯照儲存或鑽探紀錄輸出');
 await drillingSaving;if(drillingSaveError)throw Error('鑽探紀錄尚未存入本機，請再改一次讓它存入後再切換專案');
 if(busy||pending.length||rotating||monitoringWorking||uploadingPhotos||dayTransitioning||exportWorking)throw Error('請先完成照片儲存、旋轉或輸出，再切換專案');
 if(editorDirty())throw Error('記事尚未儲存，請先儲存或關閉編輯再切換專案');
 if(monDraftManager.hasAnyUnsaved())throw Error('監看草稿尚未安全儲存，請先處理再切換專案');
 if(isNanke()&&monDisplayedDay&&$('monForm').dataset.hydratedDay===monDisplayedDay){const saved=monDraftManager.saveDraft(monDisplayedDay,readMonInputs(true));if(!saved.success)throw Error('監看草稿儲存未完成，未切換專案');}
 stop();closeCoordinateAlbum(false);closePhrasePickers();
 for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
 if(isNanke())nankeAlsoDoc=$('photoAlsoDoc').checked;
 const nextProject=projectOf({projectId:id});localStorage.setItem(PROJECT_KEY,nextProject);
 dayTransitioning=true;$('projectKind').disabled=$('project').disabled=$('workDay').disabled=$('newDay').disabled=true;
 try{
 currentProject=nextProject;
 dayState=readDays();activeDay=dayState.active;monDisplayedDay=null;
 delete $('monForm').dataset.hydratedDay;
 edit=null;editBaseline=null;selected.clear();multi=false;releaseImages('order');
 $('photoAlsoDoc').checked=isNanke()?nankeAlsoDoc:false;
 $('photoDriveFolder').value=readOptionalSetting(projectKey(PHOTO_FOLDER_KEY,currentProject))||'';$('photoDrivePath').value=savedFolderPath(projectKey(PHOTO_FOLDER_KEY,currentProject),$('photoDriveFolder').value)||($('photoDriveFolder').value?'已儲存的資料夾（請重新選擇）':'');
 await load();if(active==='editor')tab('photos');else tab(active);
 say(`已切換專案：${projectInfo(currentProject).shortName}`);
 }finally{dayTransitioning=false;$('projectKind').disabled=$('project').disabled=$('workDay').disabled=$('newDay').disabled=false;}
 if(isNanke())updateMonUI();monitoringControls();
}
$('project').onchange=()=>run(async()=>{try{await changeProject($('project').value);}finally{syncProjectPickers();}});
$('projectKind').onchange=()=>run(async()=>{try{await changeProject(projectsOfKind($('projectKind').value)[0].id);}finally{syncProjectPickers();}});
async function changeDay(day){
  if(!validDay(day))throw Error('日期請使用有效 YYYY-MM-DD');
  if(isShanhua()&&shanhuaReady)saveShanhuaDraft();
  if(isNuke1()&&nuke1Ready)saveNuke1Draft();
  if(nuke1Working)throw Error('請先完成簽名儲存');
  if(shanhuaWorking)throw Error('請先完成紀錄表圖片儲存或輸出');
  if(busy||pending.length||rotating)throw Error('請先完成照片儲存或旋轉再切換工作日');
  if(!canDiscardEditor()){$('workDay').value=activeDay;return;}
  stop();closeCoordinateAlbum(false);closePhrasePickers();

  // 1. Bind form saves to currently displayed day: flush pending edits before transition
  const prevDisplayed = monDisplayedDay;
  if(isNanke()&&prevDisplayed&&$('monForm').dataset.hydratedDay===prevDisplayed){
    monDraftManager.saveDraft(prevDisplayed, readMonInputs(true));
  }

  // 2. Protect transition and handle rapid switches with generation token
  const currentSwitch = ++daySwitchGeneration;
  dayTransitioning = true;monitoringControls();

  edit=null;
  editBaseline=null;
  $('editor').hidden=true;
  releaseImages('order');
  selected.clear();
  multi=false;
  if(active==='editor')tab('photos');

  rememberDay(day);

  try {
    await load();
  } finally {
    if(currentSwitch !== daySwitchGeneration){
      return;
    }
    dayTransitioning = false;monitoringControls();
  }

  monDisplayedDay = day;
  if($('monForm')) $('monForm').dataset.displayedDay = day;
  updateMonUI();monitoringControls();
  say(`已切換工作日 ${day}，其他日期照片仍保留`);
}
$('workDay').onchange=()=>run(async()=>{try{await changeDay($('workDay').value);}catch(e){$('workDay').value=activeDay;throw e;}});
$('newDay').onclick=()=>run(async()=>{const day=prompt('新工作日日期（YYYY-MM-DD）。只分開整理，不清除照片，也不改拍照時間。',localDay());if(day===null)return;await changeDay(day.trim());});
$('moveSelectedDay').onclick=()=>run(async()=>{if(edit&&(editorDirty()||groups.some(g=>g.id===edit.id))){say('請先儲存或關閉記事，再改照片的工作日。');return;}const ids=[...selected];if(!ids.length)return;if(groups.some(g=>g.photoIds.some(id=>ids.includes(id))))throw Error('已有記事的照片請先移出紀錄集再改工作日');const input=prompt(`把 ${ids.length} 張照片改到哪一個工作日（YYYY-MM-DD）？\n照片編號會接在那天的照片後面重新編，拍照時間不變。`,localDay());if(input===null)return;const day=input.trim();if(!validDay(day))throw Error('日期請使用有效 YYYY-MM-DD');if(day===activeDay){say('這些照片已在這個工作日');return;}const n=await db.movePhotosToDay(ids,day,currentProject);try{const next={active:activeDay,days:[...new Set([...dayState.days,day])].sort()};safeGetLocalStorage()?.setItem(dayKey(),JSON.stringify(next));dayState=next;}catch{}selected.clear();await load();say(`已把 ${n} 張照片改到 ${day}；要看它們請在「工作日」選 ${day}`);});
$('deleteSelected').onclick=()=>run(async()=>{if(edit&&(editorDirty()||groups.some(g=>g.id===edit.id))){say('請先儲存或關閉記事，再刪除照片。');return;}const ids=[...selected];if(!ids.length)return;if(groups.some(g=>g.photoIds.some(id=>ids.includes(id))))throw Error('已有記事的照片請先移出紀錄集再刪除');if(!confirm(`永久刪除 ${ids.length} 張照片及原圖？無法復原，建議先下載完整備份。`))return;await db.deletePhotos(ids);if(edit){edit=null;editBaseline=null;$('editor').hidden=true;releaseImages('order');}for(const id of ids){rotations.delete(id);for(const k of previewCache.keys())if(k.startsWith(id+':'))previewCache.delete(k);}selected.clear();await load();say(`已永久刪除 ${ids.length} 張照片；其他照片編號不變`);});
async function rotateSelected(delta){if(rotating||!selected.size)return;rotating=true;$('rotateLeft').disabled=$('rotateRight').disabled=true;say('正在調整顯示方向…');try{for(const id of [...selected]){const p=photos.find(p=>p.id===id);let r=p.displayRotation??rotations.get(id);if(r===undefined){const a=assets.find(a=>a.id===id);const url=URL.createObjectURL(a.original);try{const im=new Image();im.src=url;await im.decode();r=previewRotation(p,im.naturalWidth,im.naturalHeight);}finally{URL.revokeObjectURL(url);}}await db.setPhotoRotation(id,(r+delta+360)%360,delta);for(const k of previewCache.keys())if(k.startsWith(id+':'))previewCache.delete(k);}await load();say('已儲存顯示方向，原始影像位元組未改動');}finally{rotating=false;$('rotateLeft').disabled=$('rotateRight').disabled=!selected.size;}}
$('rotateLeft').onclick=()=>run(()=>rotateSelected(-90));$('rotateRight').onclick=()=>run(()=>rotateSelected(90));
// Simple crop: a window that keeps the photo's own 4:3 shape; shrink it inwards and slide it to leave things out.
async function cropPhoto(id){
  const p=photos.find(x=>x.id===id),a=assets.find(x=>x.id===id);if(!p||!a)throw Error('找不到照片，請重新整理。');
  if(rotating)return;
  const result=await openCropDialog({photo:p,original:a.original});
  if(result===undefined)return;
  await db.setPhotoCrop(id,result);for(const k of previewCache.keys())if(k.startsWith(id+':'))previewCache.delete(k);
  await load();say(result?'已儲存裁切（'+cropSummary(result)+'）；原始影像位元組未改動。':'已還原為完整照片。');
}
$('cropSelected').onclick=()=>run(()=>{if(selected.size!==1){say('請只選一張照片再裁切。');return;}return cropPhoto([...selected][0]);});
let exportSnapshot=null,exportDay=null,exportOrder=[],exportSelected=new Set(),exportBlob=null,exportWorking=false,exportGeneration=0,exportController=null,exportUrls=[];
function resetExportPreview(){exportBlob=null;exportUrls.forEach(URL.revokeObjectURL);exportUrls=[];$('exportPreview').replaceChildren();$('downloadWord').disabled=true;}
function exportControls(){const ids=exportOrder.filter(id=>exportSelected.has(id));for(const el of $('exportRows').querySelectorAll('input,button'))el.disabled=exportWorking||el.dataset.edge==='true';$('exportAll').disabled=$('exportNone').disabled=exportWorking;$('prepareWord').disabled=exportWorking||!ids.length;$('downloadWord').disabled=exportWorking||!exportBlob;$('exportSelection').textContent=`已選 ${ids.length} 組、${ids.reduce((n,id)=>n+(exportSnapshot?.groups.find(g=>g.id===id)?.photoIds.length??0),0)} 張照片`;} 
function renderExportChoices(focus){$('exportRows').replaceChildren();exportOrder.forEach((id,i)=>{const g=exportSnapshot.groups.find(g=>g.id===id),name=numberedGroup(g.photoIds,exportSnapshot.photos),row=text('li',''),label=text('label',''),check=document.createElement('input');check.type='checkbox';check.checked=exportSelected.has(id);check.dataset.groupId=id;check.setAttribute('aria-label',`選取 ${name}`);check.onchange=()=>{check.checked?exportSelected.add(id):exportSelected.delete(id);resetExportPreview();$('exportStatus').textContent='選取已改變，請重新製作預覽。';exportControls();};label.append(check,text('span',`${i+1}. ${name} · ${g.photoIds.length} 張`));row.append(label,text('p',g.engineering.length>180?g.engineering.slice(0,180)+'…':g.engineering||'工程描述未填寫'));const actions=text('div','');actions.className='actions';for(const [name,delta] of [['上移',-1],['下移',1]]){const b=text('button',name);b.dataset.groupId=id;b.dataset.action=name;b.dataset.edge=String(i+delta<0||i+delta>=exportOrder.length);b.setAttribute('aria-label',`第 ${i+1} 組 ${numberedGroup(g.photoIds,exportSnapshot.photos)} ${name}`);b.onclick=()=>{exportOrder=move(exportOrder,i,delta);resetExportPreview();$('exportStatus').textContent='匯出順序已改變，請重新製作預覽。';renderExportChoices({id,action:name});};actions.append(b);}row.append(actions);$('exportRows').append(row);});exportControls();if(focus){const buttons=[...$('exportRows').querySelectorAll('button')].filter(b=>b.dataset.groupId===focus.id&&!b.disabled);(buttons.find(b=>b.dataset.action===focus.action)||buttons[0]||$('prepareWord')).focus();}}
$('exportWord').onclick=()=>run(async()=>{if($('exportDialog').open)return;if(!validDay(activeDay)){say('工作日尚未載入，請稍候再開啟匯出。');return;}if(editorDirty()||pending.length||busy||rotating){say('請先儲存或關閉未完成的記事／照片，再匯出已儲存紀錄集。');return;}const day=activeDay,projectId=currentProject,snapshot=projectSnapshot(await db.snapshot());if(projectId!==currentProject||$('exportDialog').open||day!==activeDay||(isNanke()?$('monitoring').hidden:$('groups').hidden)||editorDirty()||pending.length||busy||rotating)return;const byId=new Map(snapshot.photos.map(p=>[p.id,p]));const included=snapshot.groups.filter(g=>g.workDay===day||g.photoIds.some(id=>byId.has(id)&&workDayOf(byId.get(id))===day)).sort(compareGroups);if(!included.length){say('本工作日沒有已儲存紀錄集可匯出。');return;}exportGeneration++;exportSnapshot=snapshot;exportDay=day;exportOrder=included.map(g=>g.id);exportSelected=new Set(exportOrder);exportWorking=false;resetExportPreview();$('exportStatus').textContent='請確認選取與順序，再按「預覽並製作表格」。';$('exportSnapshotInfo').textContent=`工作日 ${day} · 已儲存快照 ${new Date(snapshot.completedAt).toLocaleString()}；不修改原圖或記事。`;renderExportChoices();$('exportDialog').showModal();});
$('exportAll').onclick=()=>{exportSelected=new Set(exportOrder);resetExportPreview();renderExportChoices();};$('exportNone').onclick=()=>{exportSelected.clear();resetExportPreview();renderExportChoices();};
$('closeExport').onclick=()=>$('exportDialog').close();$('exportDialog').addEventListener('close',()=>{exportGeneration++;exportController?.abort();exportController=null;exportWorking=false;resetExportPreview();exportSnapshot=null;exportOrder=[];exportSelected.clear();$('exportRows').replaceChildren();});
$('prepareWord').onclick=async()=>{if(exportWorking||!$('exportDialog').open||!exportSnapshot)return;const token=++exportGeneration;exportController?.abort();exportController=new AbortController();const signal=exportController.signal,ids=exportOrder.filter(id=>exportSelected.has(id));exportWorking=true;resetExportPreview();exportControls();try{const prepared=await preparePhotoGroups(exportSnapshot,ids,{signal,onProgress:(n,total)=>{if(token===exportGeneration)$('exportStatus').textContent=`正在本機整理照片 ${n}/${total}，不會上傳…`;}});if(token!==exportGeneration||!$('exportDialog').open)return;const blob=await photoTableDocx(prepared);if(token!==exportGeneration||!$('exportDialog').open)return;const table=document.createElement('table');table.className='docx-preview-table';const body=document.createElement('tbody');for(const row of tablePlan(prepared)){const tr=document.createElement('tr');if(row.kind==='description'){const td=document.createElement('td');td.colSpan=2;const p=text('p',row.engineering);p.className='note-text';td.append(p);tr.append(td);}else for(let i=0;i<2;i++){const td=document.createElement('td'),photo=row.photos[i];if(photo){const im=document.createElement('img'),url=URL.createObjectURL(photo.blob);exportUrls.push(url);im.src=url;im.alt=photoLabel(exportSnapshot.photos.find(p=>p.id===photo.photoId));td.append(im);}else{const blank=text('div','');blank.className='empty-export-photo';blank.setAttribute('aria-label','本列無第二張照片');td.append(blank);}tr.append(td);}body.append(tr);}table.append(body);$('exportPreview').append(text('p','以下為連續表格預覽；Word 會依頁面長度自動跨頁。'),table);exportBlob=blob;const low=prepared.flatMap(g=>g.photos).filter(p=>Math.max(p.width,p.height)<800).length;$('exportStatus').textContent=`表格已製作完成，${prepared.length} 組／${prepared.reduce((n,g)=>n+g.photos.length,0)} 張；可下載可編輯 Word。${low?'其中 '+low+' 張解析度較低，列印放大可能模糊。':''}`;}catch(e){if(token===exportGeneration&&e.name!=='AbortError'){resetExportPreview();$('exportStatus').textContent='匯出未完成：'+e.message+'；原始資料未改動。';}}finally{if(token===exportGeneration){exportWorking=false;exportControls();}}};
$('downloadWord').onclick=async()=>{if(!exportBlob||exportWorking)return;const name=`照片表格-${exportDay}.docx`;showDelivery($('exportStatus'),await deliverFile(exportBlob,name,{title:'照片表格',cloud:linkCloud()}),name);};
window.addEventListener('pagehide',()=>exportController?.abort());
const draftManagers=new Map();
function projectDraftManager(){if(!draftManagers.has(currentProject)){const storage=safeGetLocalStorage(),id=currentProject;const key=k=>k.startsWith('field-mon-form-')?monitoringDraftKey(k.slice('field-mon-form-'.length),id):projectKey(k,id);draftManagers.set(id,new MonitoringDraftManager(storage?{getItem:k=>storage.getItem(key(k)),setItem:(k,v)=>storage.setItem(key(k),v),removeItem:k=>storage.removeItem(key(k))}:null));}return draftManagers.get(currentProject);}
const monDraftManager=new Proxy({},{get:(_,name)=>{const manager=projectDraftManager();return typeof manager[name]==='function'?manager[name].bind(manager):manager[name];}});
function readMonInputs(preserveWhitespace = true){
 return Object.fromEntries(Object.entries(MON_FIELDS).map(([key, id]) => [key, preserveWhitespace ? $(id).value : $(id).value.trim()]));
}
function fillMonInputs(data){
 for(const [key, id] of Object.entries(MON_FIELDS)) $(id).value = data?.[key] !== undefined && data?.[key] !== null ? data[key] : '';
 try{refreshPrevLocal();}catch{}
}
function loadMonForm(day){
 return monDraftManager.getDraft(day || displayedDay());
}
function saveMonForm(day, data){
 return monDraftManager.saveDraft(day || displayedDay(), data);
}
function updateMonStatusUI(){
 const d = displayedDay();
 const st = monDraftManager.getStatus(d);
 $('monStatus').textContent = st ? st.status : '';
 const isUnsaved = monDraftManager.hasUnsaved(d);
 const isCorrupt = monDraftManager.hasCorrupt(d);
 const isConflict = monDraftManager.hasConflict(d);
 const isReadBlocked = monDraftManager.isReadBlocked(d);
 $('monRetrySave').hidden = !isUnsaved || isCorrupt;
 $('monExportDraft').hidden = !isUnsaved && !isCorrupt && !isConflict && !isReadBlocked;
 $('monOverwriteCorrupt').hidden = !isCorrupt;
 $('monOverwriteConflict').hidden = !isConflict;
}
function syncStrataBoth(notifyIfNoChange = false){
 const d = displayedDay();
 const scope = $('monWorkScope').value;
 const summary = $('monStrataSummary').value;
 const desc = $('monStrata').value;
 const res = synchronizeBothStrata(scope, summary, desc);

 if(res.warnings.length > 0){
  $('monSyncNotice').textContent = res.warnings.join('；');
  $('monSyncNotice').hidden = false;
 }else{
  $('monSyncNotice').textContent = '';
  $('monSyncNotice').hidden = true;
 }

 if(res.changed){
  $('monStrataSummary').value = res.strataSummary;
  $('monStrata').value = res.strataDesc;
  if(!dayTransitioning){
   monDraftManager.saveDraft(d, readMonInputs(true));
   updateMonStatusUI();
  }
  if(notifyIfNoChange) say('已同步地層欄位編號。');
 }else if(notifyIfNoChange){
  say('地層欄位編號與作業項目已一致，無須變更。');
 }
}

function updateMonUI(){
 if(!isNanke()||dayTransitioning)return;
 const d = displayedDay();
 if(!validDay(d))return;
 $('monForm').dataset.hydratedDay=d;
 refreshStandaloneOptions();refreshTemplateRestore();
 fillMonInputs(null);
 const data = monDraftManager.getDraft(d);
 if(data){
  fillMonInputs(data);
 }else{
  $('monDate').value = formatMonDate(d);
 }
 updateMonStatusUI();
 const scope = $('monWorkScope').value;
 const summary = $('monStrataSummary').value;
 const desc = $('monStrata').value;
 const check = synchronizeBothStrata(scope, summary, desc);
 if(check.warnings.length > 0){
  $('monSyncNotice').textContent = check.warnings.join('；');
  $('monSyncNotice').hidden = false;
 }else{
  $('monSyncNotice').textContent = '';
  $('monSyncNotice').hidden = true;
 }
}
$('monForm').addEventListener('input', (e) => {
 const d = displayedDay();
 if(!isNanke() || dayTransitioning || !d) return;
 monDraftManager.saveDraft(d, readMonInputs(true));
 updateMonStatusUI();
 if(e.target === $('monWorkScope')){
  const parsed = parseWorkScope($('monWorkScope').value);
  if(parsed.warnings.length > 0){
   $('monSyncNotice').textContent = parsed.warnings.join('；');
   $('monSyncNotice').hidden = false;
  }else{
   $('monSyncNotice').textContent = '';
   $('monSyncNotice').hidden = true;
  }
 }
});
let isTransientOffer = false,suppressScopeOffer=false;

$('monWorkScope').addEventListener('focus', () => {
 if(!suppressScopeOffer&&$('monWorkScope').value === ''){
  isTransientOffer = true;
  $('monWorkScope').value = '1. ';
  $('monWorkScope').setSelectionRange(3, 3);
 }
});
$('monWorkScope').addEventListener('input', () => {
 isTransientOffer = false;
});
$('monWorkScope').addEventListener('blur', () => {
 if(isTransientOffer && $('monWorkScope').value === '1. '){
  isTransientOffer = false;
  $('monWorkScope').value = '';
  return;
 }
 isTransientOffer = false;
 syncStrataBoth(false);
});
$('monWorkScope').addEventListener('change', () => {
 syncStrataBoth(false);
});
$('monWorkScope').addEventListener('keydown', (e) => {
 handleWorkScopeKeyDown(e, $('monWorkScope'));
});
// 南科作業項目／紀錄集工程描述接龍（nanke-work-suggest.js）：本案已存的作業項目（依日期）與工程描述優先，再來是片語庫。
function workRecords(){
 const s=safeGetLocalStorage(),drafts=[];
 try{for(let i=0;i<(s?.length??0);i++){const k=s.key(i),m=/^field-mon-form-(\d{4}-\d{2}-\d{2})$/.exec(k??'');if(!m)continue;try{const d=JSON.parse(s.getItem(k));if(typeof d?.workScope==='string')drafts.push([m[1],d.workScope]);}catch{}}}catch{}
 drafts.sort((a,b)=>a[0].localeCompare(b[0]));
 const saved=[...groups].sort((a,b)=>(a.updatedAt??a.createdAt??0)-(b.updatedAt??b.createdAt??0));
 return [...drafts.map(([,text])=>({text})),...saved.map(g=>({text:g.engineering??''}))];
}
// 照片所在區域：紀錄集看這組照片，作業項目看本工作日的照片。每張照片 1 票，分給它的候選區（座標在區內的 2 份、邊界附近的 1 份），交界兩區都有票。
function workAreas(id){
 const list=id==='engineering'?(edit?.photoIds??[]).map(pid=>photos.find(p=>p.id===pid)).filter(Boolean):dayPhotos(),votes=new Map();
 for(const p of list){const r=areaReference(p);if(!r||!['within-reference','boundary','near-outside'].includes(r.status)||!r.candidates.length)continue;const total=r.candidates.reduce((n,c)=>n+(c.inside?2:1),0);for(const c of r.candidates)votes.set(c.name,(votes.get(c.name)??0)+(c.inside?2:1)/total);}
 return [...votes].map(([name,weight])=>({name,weight}));
}
const workCaret=input=>input.selectionStart>=input.value.length?null:input.selectionStart;
// 土質土色：本機各日草稿的土質土色優先，再來是土色片語庫（不混作業項目、不出五要素）。
function strataRecords(field='strataDesc'){
 const s=safeGetLocalStorage(),drafts=[];
 try{for(let i=0;i<(s?.length??0);i++){const k=s.key(i),m=/^field-mon-form-(\d{4}-\d{2}-\d{2})$/.exec(k??'');if(!m)continue;try{const d=JSON.parse(s.getItem(k));if(typeof d?.[field]==='string')drafts.push([m[1],d[field]]);}catch{}}}catch{}
 // 每條開頭的「滯1北側開挖：」是作業項目，不當土色片語。
 return drafts.sort((a,b)=>a[0].localeCompare(b[0])).map(([,text])=>({text:text.replace(/^([ \t]*[0-9０-９]+[.．]?[（(][0-9０-９]+[）)])[ \t]*[^：:\n]{1,30}[：:]/gm,'$1 ')}));
}
// 游標所在那一行的編號（「1.(2) 」→「1.(2)」）。
function strataKeyAt(text,caret){
 const s=String(text??''),start=s.lastIndexOf('\n',Math.max(0,caret-1))+1,m=s.slice(start).match(/^[ \t]*([0-9０-９]+)[ \t]*[.．]?[ \t]*[（(]([0-9０-９]+)[）)]/);
 return m?`${Number(normalizeFullwidth(m[1]))}.(${Number(normalizeFullwidth(m[2]))})`:null;
}
let factPick=null;
function renderWorkChips(id){
 const input=$(id),bar=$(id+'Chips');
 if(id==='monStrata'||id==='monStrataSummary'){
  const summary=id==='monStrataSummary',on=isNanke()&&document.activeElement===input;
  let items=on?suggestWork({text:input.value,caret:workCaret(input),records:strataRecords(summary?'strataSummary':'strataDesc'),db:summary?STRATA_SUMMARY_DB:STRATA_DB}):[];
  // 地層堆積：這條對應的作業項目有挖就先給「原堆積」，沒有挖（整地、圍籬）先給「未下挖」。
  // 這條已經寫完（句號結尾）就不再出建議。
  if(summary){const at=input.selectionStart,line=input.value.slice(input.value.lastIndexOf('\n',Math.max(0,at-1))+1,at);if(/[。.]\s*$/.test(line)&&!/^[ \t]*[0-9０-９]+[.．]?$/.test(line.trim()))items=[];}
  if(summary&&items.length){const key=strataKeyAt(input.value,input.selectionStart),work=key&&parseWorkScope($('monWorkScope').value).items.find(i=>i.key===key)?.lineText;if(work){const dug=/挖|溝|鑽|掘/.test(work)&&!/未下挖|無下挖|未開挖/.test(work),first=dug?'原堆積':'未下挖';items=[...items.filter(i=>i.text===first),...items.filter(i=>i.text!==first)];}}
  bar.replaceChildren(...items.map(({text:phrase,label})=>makeSuggestChip(label||phrase,()=>acceptWorkChip(id,phrase))));
  bar.hidden=!bar.children.length;bar.scrollLeft=0;return;
 }
 const on=isNanke()&&document.activeElement===input,records=on?workRecords():[],caret=workCaret(input);
 // 這條還缺的要素（位置、範圍深度、土方去向、機具、方向）排在前面，樣式不同；再來是接龍建議。
 const areas=on?workAreas(id):[];
 // 五要素常駐清單（這一條 ✓／✗）；點了 ✗ 的要素，建議列換成那個要素的寫法。
 const list=on?factChecklist({text:input.value,caret,records,areas,coordinates:id==='monWorkScope'}):null,facts=$(id+'Facts');
 if(on){
  if(factPick?.id===id&&(list?.disabled||!list?.items.some(i=>i.key===factPick.key&&!i.have)))factPick=null;
  facts.replaceChildren(...(list?.items??[]).map(({key,have})=>{
   if(have){const t=text('span',key+' ✓');t.className='fact';return t;}
   // 主項目（營造公司那行）：列出但不能點。
   if(list.disabled){const t=text('span',key);t.className='fact off';return t;}
   const b=text('button',key+' ✗');b.type='button';b.className='fact';b.setAttribute('aria-pressed',String(factPick?.id===id&&factPick.key===key));
   b.addEventListener('pointerdown',e=>e.preventDefault());b.addEventListener('mousedown',e=>e.preventDefault());
   // 座標 ✗：直接開照片（紀錄集），點一張就把座標貼進這條。
   if(key==='座標'){b.onclick=()=>openCoordinateAlbum({pick:true});return b;}
   b.onclick=()=>{factPick=factPick?.id===id&&factPick.key===key?null:{id,key};if(document.activeElement!==input)input.focus({preventScroll:true});renderWorkChips(id);};
   return b;}));
  facts.hidden=!list;
 }
 const hints=on&&list&&factPick?.id===id?list.options(factPick.key):[],items=on&&!hints.length?suggestWork({text:input.value,caret,records,areas,lineType:id==='engineering'?'child':null}):[];
 const hintChips=hints.map(h=>{const b=makeSuggestChip(h.label,()=>acceptWorkHint(id,h));b.classList.add('work-hint');return b;});
 bar.replaceChildren(...hintChips,...items.map(({text:phrase,label})=>makeSuggestChip(label||phrase,()=>acceptWorkChip(id,phrase))));
 bar.hidden=!bar.children.length;bar.scrollLeft=0;
}
function acceptWorkHint(id,hint){
 const input=$(id),r=acceptHint(input.value,workCaret(input),hint);
 input.value=r.text;
 if(document.activeElement!==input)input.focus({preventScroll:true});
 input.setSelectionRange(...(r.select??[r.caret,r.caret]));
 input.dispatchEvent(new Event('input',{bubbles:true}));
}
// A phrase with a measurement blank selects 「__」 so the depth is typed straight in.
function acceptWorkChip(id,phrase){
 // 地層堆積一條就是一句（「未下挖。」），點了直接補句號。
 if(id==='monStrataSummary'&&!/[。.]$/.test(phrase))phrase+='。';
 const input=$(id),r=acceptWork(input.value,workCaret(input),phrase);
 input.value=r.text;
 if(document.activeElement!==input)input.focus({preventScroll:true});
 input.setSelectionRange(...(r.select??[r.caret,r.caret]));
 input.dispatchEvent(new Event('input',{bubbles:true}));
}
for(const id of ['monWorkScope','engineering','monStrata','monStrataSummary']){
 const input=$(id);
 input.addEventListener('input',e=>{if(e.isComposing)return;if(factPick?.id===id)factPick=null;renderWorkChips(id);});
 input.addEventListener('compositionend',()=>renderWorkChips(id));
 for(const type of ['click','keyup','focus'])input.addEventListener(type,e=>{if(!e.isComposing)renderWorkChips(id);});
 input.addEventListener('blur',()=>{$(id+'Chips').hidden=true;});
 // Capture runs before the 作業項目 numbering handler: Enter fills the next 「__」 first.
 input.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing||!isNanke())return;const blank=nextBlank(input.value,input.selectionStart);if(!blank)return;e.preventDefault();e.stopImmediatePropagation();input.setSelectionRange(...blank);renderWorkChips(id);},true);
}
// 鍵盤開著時按「新增主項目／子項目」不讓輸入框失焦，鍵盤不收、直接接著寫（老闆 12-04）。
for(const id of ['addMainItem','addChildItem'])for(const type of ['pointerdown','mousedown'])$(id).addEventListener(type,e=>{if(document.activeElement===$('monWorkScope'))e.preventDefault();});
$('addMainItem').onclick = () => {
 const ta = $('monWorkScope');
 ta.focus();
 if(isTransientOffer && ta.value === '1. '){
  isTransientOffer = false;
  ta.setSelectionRange(3, 3);
  ta.dispatchEvent(new Event('input', {bubbles: true}));
  return;
 }
 isTransientOffer = false;
 const val = ta.value;

 if(!val.trim() || val.trim() === '1.'){
  ta.value = '';
  insertTextAtCaret(ta, '1. ');
  ta.dispatchEvent(new Event('input', {bubbles: true}));
  return;
 }
 const nextMain = getNextMainNumber(val);
 const selStart = ta.selectionStart ?? val.length;
 const selEnd = ta.selectionEnd ?? val.length;
 const before = val.slice(0, selStart);
 const after = val.slice(selEnd);

 const needPrefix = before.length > 0 && !before.endsWith('\n');
 const prefix = needPrefix ? '\n' : '';
 const needSuffix = after.length > 0 && !after.startsWith('\n');
 const suffix = needSuffix ? '\n' : '';

 const itemText = `${prefix}${nextMain}. `;
 const insertText = `${itemText}${suffix}`;
 insertTextAtCaret(ta, insertText);

 if(suffix.length > 0){
  const newCaret = selStart + itemText.length;
  ta.setSelectionRange(newCaret, newCaret);
 }
 ta.dispatchEvent(new Event('input', {bubbles: true}));
 syncStrataBoth(false);
};
// 一鍵清除（老闆 12-04）：作業項目連同地層堆積、土質土色一起清空；先備份，可用「還原上一份表單備份」復原。
$('clearWorkScope').onclick=()=>{
 if(monitoringWorking||uploadingPhotos||dayTransitioning)return;
 const day=displayedDay(),current=readMonInputs(true);
 if(![current.workScope,current.strataSummary,current.strataDesc].some(v=>v.trim())){say('作業項目與地層欄位已經是空的。');return;}
 if(!confirm('清除「作業項目、範圍與深度」「地層堆積」「土質、土色」三欄？\n其他欄位不動；清除前會先備份，可按「還原上一份表單備份」復原。'))return;
 try{
  preserveTemplateForm(day,current);
  const saved=monDraftManager.saveDraft(day,{...current,workScope:'',strataSummary:'',strataDesc:''});fillMonInputs(saved.data);
  monDraftManager.setStatus(day,{status:saved.success?'已清除作業項目與地層兩欄；可按「還原上一份表單備份」復原。':'已清除，但草稿尚未儲存成功；清除前備份已保留。',isError:!saved.success,isUnsaved:!saved.success});
  updateMonStatusUI();$('monSyncNotice').hidden=true;$('monWorkScope').focus();
 }catch(e){say('清除未完成：'+e.message);}
};
$('addChildItem').onclick = () => {
 const ta = $('monWorkScope');
 const val = ta.value;
 ta.focus();

 const selStart = ta.selectionStart ?? val.length;
 const selEnd = ta.selectionEnd ?? val.length;

 if(!val.trim()){
  insertTextAtCaret(ta, '1.(1) ');
  ta.dispatchEvent(new Event('input', {bubbles: true}));
  return;
 }
 const nextChild = getNextChildNumber(val, selStart);
 const before = val.slice(0, selStart);
 const after = val.slice(selEnd);

 const needPrefix = before.length > 0 && !before.endsWith('\n');
 const prefix = needPrefix ? '\n' : '';
 const needSuffix = after.length > 0 && !after.startsWith('\n');
 const suffix = needSuffix ? '\n' : '';

 const itemText = `${prefix}(${nextChild}) `;
 const insertText = `${itemText}${suffix}`;
 insertTextAtCaret(ta, insertText);

 if(suffix.length > 0){
  const newCaret = selStart + itemText.length;
  ta.setSelectionRange(newCaret, newCaret);
 }
 ta.dispatchEvent(new Event('input', {bubbles: true}));
 syncStrataBoth(false);
};
function closeCoordinateAlbum(restore=true){
 const back=coordinateReturn;coordinateReturn=null;coordinateAlbum=null;coordinateAlbumGeneration++;
 const dialog=$('coordinateAlbumDialog');if(dialog?.open)dialog.close();
 releaseImages('reference');$('coordinateAlbumList')?.replaceChildren();$('coordinateAlbumPhoto')?.replaceChildren();$('coordinateAlbumInfo')?.replaceChildren();
 if(restore&&back&&!dayTransitioning&&back.day===displayedDay()&&!$('monitoring').hidden){const ta=$(back.id||'monWorkScope');suppressScopeOffer=true;try{ta.focus({preventScroll:true});if(ta.value===back.value){ta.setSelectionRange(back.start,back.end,back.direction);ta.scrollTop=back.scrollTop;}}finally{suppressScopeOffer=false;}window.scrollTo(back.x,back.y);}
}
function coordinateAlbumEntries(snapshot,day,mode){
 const dayPhotos=snapshot.photos.filter(p=>(validDay(p.workDay)||Number.isFinite(p.buttonPressedAt??p.capturedAt??p.importedAt??p.createdAt))&&workDayOf(p)===day),byId=new Map(dayPhotos.map(p=>[p.id,p]));
 if(mode==='pending'){const assigned=new Set(snapshot.groups.flatMap(g=>g.photoIds));return dayPhotos.filter(p=>!assigned.has(p.id)).sort((a,b)=>(a.photoNumber??0)-(b.photoNumber??0)).map(p=>({photo:p,source:'待整理照片'}));}
 const entries=[];for(const g of [...snapshot.groups].sort(compareGroups)){if(g.workDay!=null&&g.workDay!==day)continue;const ids=g.photoIds.filter(id=>byId.has(id));if(!ids.length)continue;const source=numberedGroup(ids,snapshot.photos);for(const id of ids)entries.push({photo:byId.get(id),source,engineering:g.engineering||''});}return entries;
}
function renderCoordinateAlbum(index=-1){
 const state=coordinateAlbum;if(!state?.snapshot||!$('coordinateAlbumDialog').open)return;
 releaseImages('reference');for(const id of ['coordinateAlbumList','coordinateAlbumPhoto','coordinateAlbumInfo'])$(id).replaceChildren();
 state.index=index;$('coordinateAlbumStatus').textContent='';$('coordinateAlbumList').hidden=index>=0;$('coordinateAlbumDetail').hidden=index<0;
 $('coordinatePending').setAttribute('aria-pressed',state.mode==='pending');$('coordinateGroups').setAttribute('aria-pressed',state.mode==='groups');
 if(index<0){
  if(!state.entries.length){$('coordinateAlbumStatus').textContent=state.mode==='pending'?'本工作日沒有待整理照片':'本工作日沒有紀錄集照片';return;}
  for(const [i,entry] of state.entries.entries()){const button=text('button','');button.type='button';button.className='coordinate-thumbnail';button.append(photoImage(entry.photo.id,'reference',state.snapshot),text('strong',photoLabel(entry.photo)),text('small',entry.source));if(entry.engineering){const note=text('small',entry.engineering);note.className='coordinate-source-note';button.append(note);}button.onclick=()=>{if(state.pick){pickCoordinates(entry);return;}state.listScroll=$('coordinateAlbumList').scrollTop;renderCoordinateAlbum(i);$('coordinateAlbumValue').focus({preventScroll:true});};$('coordinateAlbumList').append(button);}
  $('coordinateAlbumList').scrollTop=state.listScroll||0;return;
 }
 const entry=state.entries[index];if(!entry){renderCoordinateAlbum();return;}
 const image=photoImage(entry.photo.id,'reference',state.snapshot);image.classList.add('coordinate-image');
 let touch=null;image.onpointerdown=e=>{touch=e.pointerType==='touch'?{x:e.clientX,y:e.clientY}:null;};image.onpointercancel=()=>{touch=null;};image.onpointerup=e=>{if(!touch)return;const dx=e.clientX-touch.x,dy=e.clientY-touch.y;touch=null;if(Math.abs(dx)>45&&Math.abs(dy)<60){const next=index+(dx<0?1:-1);if(next>=0&&next<state.entries.length)renderCoordinateAlbum(next);}};
 $('coordinateAlbumPhoto').append(text('h3',`${photoLabel(entry.photo)} · ${index+1}/${state.entries.length}`),image,text('p',entry.source));
 if(entry.engineering){const note=text('p',`工程描述：${entry.engineering}`);note.className='note-text';$('coordinateAlbumPhoto').append(note);}
 const coordinates=compactCoordinates(entry.photo.location);$('coordinateAlbumValue').value=coordinates;$('copyPhotoCoordinates').disabled=coordinates==='座標未取得';
 const info=photoInfo(entry.photo);info.querySelector(':scope > p:nth-child(2)')?.remove();$('coordinateAlbumInfo').append(info);$('coordinatePrevious').disabled=index===0;$('coordinateNext').disabled=index===state.entries.length-1;
}
$('viewPhotoCoordinates').onclick=()=>openCoordinateAlbum();
$('viewPhotoCoordinatesStrata').onclick=()=>openCoordinateAlbum({source:'monStrata'});
// 標本取號（老闆 12-04）：監看表單右邊的「標本」分頁，三步：1 領號（填包數、種類…，先寫進共用的「監看標本清冊」才給號）
// → 2 把號碼寫在袋子上 → 3 拍標本袋照片（照片裡看得到號碼），上傳到「監看標本照片」並把連結填回清冊。
// 進行中的這一批記在本機（關掉 App 再開還在第幾步），一批完成才清掉。
const SPECIMEN_RECORDER_KEY='field-specimen-recorder',specimenFlowKey=()=>projectKey('field-specimen-flow',currentProject);
let specimenForm={bags:1,kind:''},specimenBusy=false;
const specimenSheetApi=id=>({read:range=>readSheet(id,range),append:values=>appendSheetRows(id,values),update:data=>updateSheet(id,data)});
const hhmm=t=>{const d=new Date(t);return Number.isFinite(d.getTime())?`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`:'';};
const readSpecimenFlow=()=>{try{return JSON.parse(safeGetLocalStorage()?.getItem(specimenFlowKey())||'null');}catch{return null;}};
const writeSpecimenFlow=f=>{const s=safeGetLocalStorage();if(!s)return;f?s.setItem(specimenFlowKey(),JSON.stringify(f)):s.removeItem(specimenFlowKey());};
const specimenSay=t=>{$('specimenStatus').textContent=t;};
function specimenNumbersBox(id,numbers,lead=''){$(id).replaceChildren(...(lead?[text('span',lead)]:[]),text('strong',numbers.join('、')));}
function renderSpecimenKinds(){
 $('specimenKinds').replaceChildren(...SPECIMEN_KINDS.map(k=>{const b=text('button',k);b.type='button';b.setAttribute('aria-pressed',specimenForm.kind===k);b.onclick=()=>{specimenForm.kind=specimenForm.kind===k?'':k;$('specimenKind').value='';renderSpecimenKinds();};return b;}));
}
function renderSpecimen(){
 const info=projectInfo(currentProject);if(!info.specimenSheet)return;
 preloadGoogle();
 const flow=readSpecimenFlow(),step=!flow?1:flow.step;
 $('specimenSheetLink').href=`https://docs.google.com/spreadsheets/d/${info.specimenSheet}/edit`;
 for(const n of [1,2,3]){const tag=$(`specimenStepTag${n}`);tag.classList.toggle('done',step==='done'||n<step);step===n?tag.setAttribute('aria-current','step'):tag.removeAttribute('aria-current');}
 $('specimenStep1').hidden=step!==1;$('specimenStep2').hidden=step!==2;$('specimenStep3').hidden=step!==3;$('specimenDone').hidden=step!=='done';
 if(step===1){
  if(!$('specimenRecorder').value)$('specimenRecorder').value=safeGetLocalStorage()?.getItem(SPECIMEN_RECORDER_KEY)||'';
  $('specimenBags').textContent=String(specimenForm.bags);renderSpecimenKinds();showSpecimenCurrent();
 }
 if(step===2)specimenNumbersBox('specimenNumbers',flow.numbers,`${flow.numbers.length} 包`);
 if(step===3){specimenNumbersBox('specimenNumbersSmall',flow.numbers);$('specimenUpload').hidden=!flow.photoId;$('specimenShoot').textContent=flow.photoId?'重拍標本袋照片':'拍標本袋照片';
  $('specimenShot').replaceChildren();releaseImages('reference');if(flow.photoId&&photos.some(p=>p.id===flow.photoId))$('specimenShot').append(photoImage(flow.photoId,'reference'));}
 if(step==='done')specimenNumbersBox('specimenNumbersDone',flow.numbers);
}
async function showSpecimenCurrent(){
 const info=projectInfo(currentProject),day=activeDay,el=$('specimenCurrent');
 if(!hasToken()){el.textContent='按「取號」時會登入 Google，再從清冊接著編號。';return;}
 el.textContent='正在讀取清冊…';
 try{const n=currentSeq(await readSheet(info.specimenSheet,'A:B'),day);el.textContent=n?`今天目前編到 ${specimenNumber(day,n)}`:`今天還沒有標本，下一包是 ${specimenNumber(day,1)}`;}
 catch(e){el.textContent=`讀不到清冊：${e.message}`;}
}
const fix7=n=>n.toFixed(7).replace(/\.?0+$/,'');
async function claimSpecimen(){
 if(specimenBusy)return;
 const info=projectInfo(currentProject),recorder=$('specimenRecorder').value.trim(),kind=$('specimenKind').value.trim()||specimenForm.kind;
 if(!recorder){specimenSay('請填紀錄人。');$('specimenRecorder').focus();return;}
 specimenBusy=true;$('specimenClaim').disabled=true;
 // 登入一定要在按下的當下開（不能等定位完）；定位同時進行。
 const login=authorize(),located=locateOnce(navigator.geolocation);login.catch(()=>{});
 try{
  specimenSay('正在登入 Google 並取得目前位置…');
  await login;
  const {reading,problem}=await located;
  if(!reading&&!confirm(`沒有取得座標（${problem}），仍要取號嗎？`)){specimenSay('');return;}
  specimenSay('正在取號，寫進清冊…');
  const day=activeDay,token=crypto.randomUUID(),now=Date.now();
  const spot=reading?{source:'camera',projectId:currentProject,location:{...reading},buttonPressedAt:reading.readingAt}:null;
  const r=spot?areaReference(spot):null,area=r&&['within-reference','boundary'].includes(r.status)&&r.candidates.length?r.candidates.map(c=>c.name).join('／'):'';
  const rows=specimenRows({day,time:hhmm(now),area,latitude:reading?fix7(reading.latitude):'',longitude:reading?fix7(reading.longitude):'',kind,count:$('specimenCount').value.trim(),note:$('specimenNote').value.trim(),recorder,bags:specimenForm.bags,token});
  const mine=await claimSpecimens(specimenSheetApi(info.specimenSheet),{day,rows,token});
  safeGetLocalStorage()?.setItem(SPECIMEN_RECORDER_KEY,recorder);
  writeSpecimenFlow({step:2,day,numbers:mine.map(m=>m.number),at:now});
  specimenForm={bags:1,kind:''};$('specimenKind').value=$('specimenCount').value=$('specimenNote').value='';
  specimenSay('號碼已寫進清冊。');renderSpecimen();
 }catch(e){specimenSay(`取號失敗：${e.message}`);}
 finally{specimenBusy=false;$('specimenClaim').disabled=false;}
}
async function uploadSpecimenPhoto(){
 const info=projectInfo(currentProject),flow=readSpecimenFlow();if(!flow?.photoId)return;
 const p=photos.find(x=>x.id===flow.photoId),original=assets.find(a=>a.id===flow.photoId)?.original;
 if(!p||!original){specimenSay('本機找不到這張照片，請重拍。');return;}
 specimenBusy=true;$('specimenShoot').disabled=$('specimenUpload').disabled=true;
 try{
  specimenSay('正在上傳照片…');
  await authorize();
  const blob=await preparePhotoForDrive(p,original,{applyCrop:false});
  const file=await uploadOriginalPhoto(p,blob,info.specimenPhotoFolder,formatPhotoFileName(p,specimenPhotoStem(flow.numbers)));
  const link=file.webViewLink||`https://drive.google.com/file/d/${file.id}/view`;
  const rows=rowsOfNumbers(await readSheet(info.specimenSheet,'A:A'),flow.numbers);
  if(rows.length!==flow.numbers.length)throw Error('清冊裡找不到全部的號碼，照片已上傳，請到清冊手動貼連結：'+link);
  await updateSheet(info.specimenSheet,rows.map(m=>({range:`J${m.row}`,values:[[link]]})));
  writeSpecimenFlow({...flow,step:'done',link});specimenSay('');renderSpecimen();
 }catch(e){specimenSay(`照片沒有上傳成功：${e.message}。號碼仍有效，可按「重新上傳」。`);$('specimenUpload').hidden=false;}
 finally{specimenBusy=false;$('specimenShoot').disabled=$('specimenUpload').disabled=false;}
}
$('specimenLess').onclick=()=>{specimenForm.bags=Math.max(1,specimenForm.bags-1);$('specimenBags').textContent=String(specimenForm.bags);};
$('specimenMore').onclick=()=>{specimenForm.bags=Math.min(20,specimenForm.bags+1);$('specimenBags').textContent=String(specimenForm.bags);};
$('specimenKind').oninput=()=>{if($('specimenKind').value.trim()&&specimenForm.kind){specimenForm.kind='';renderSpecimenKinds();}};
$('specimenClaim').onclick=claimSpecimen;
$('specimenWritten').onclick=()=>{const f=readSpecimenFlow();if(!f)return;writeSpecimenFlow({...f,step:3});specimenSay('');renderSpecimen();};
$('specimenShoot').onclick=()=>$('specimenCameraInput').click();
$('specimenCameraInput').onchange=()=>run(async()=>{
 const file=$('specimenCameraInput').files[0];$('specimenCameraInput').value='';if(!file)return;
 specimenSay('正在儲存照片…');
 const {reading}=await locateOnce(navigator.geolocation),result=await importPhotoFiles([file],nativeCameraFields(reading));say('');
 if(!result.ids.length){specimenSay(result.message);return;}
 const f=readSpecimenFlow();if(!f)return;writeSpecimenFlow({...f,photoId:result.ids[0]});renderSpecimen();
 await uploadSpecimenPhoto();
});
$('specimenUpload').onclick=()=>run(uploadSpecimenPhoto);
$('specimenAgain').onclick=()=>{writeSpecimenFlow(null);specimenSay('');renderSpecimen();};
// pick：從五要素「座標 ✗」進來，先開紀錄集，點一張照片就把「（緯度,經度）」貼到這條最後並回到作業項目。
async function openCoordinateAlbum({source='monWorkScope',pick=false}={}){
 const context=phraseContext('monitoring');if(!context||$('coordinateAlbumDialog').open)return;
 const ta=$(source);coordinateReturn={id:source,day:context.day,value:ta.value,start:ta.selectionStart,end:ta.selectionEnd,direction:ta.selectionDirection,scrollTop:ta.scrollTop,x:window.scrollX,y:window.scrollY};
 const generation=++coordinateAlbumGeneration;coordinateAlbum={snapshot:null,day:context.day,mode:pick?'groups':'pending',entries:[],index:-1,pick};
 $('coordinateAlbumDay').textContent=`工作日：${context.day}`;$('coordinateAlbumStatus').textContent='讀取中…';$('coordinateAlbumDetail').hidden=true;$('coordinateAlbumList').hidden=false;$('coordinateAlbumDialog').showModal();
 try{const snapshot=projectSnapshot(await db.snapshot());if(generation!==coordinateAlbumGeneration)return;if(context.key!==phraseContext('monitoring')?.key){closeCoordinateAlbum(false);return;}coordinateAlbum.snapshot=snapshot;coordinateAlbum.entries=coordinateAlbumEntries(snapshot,context.day,coordinateAlbum.mode);
  // 紀錄集沒有照片時改看待整理照片。
  if(pick&&!coordinateAlbum.entries.length){coordinateAlbum.mode='pending';coordinateAlbum.entries=coordinateAlbumEntries(snapshot,context.day,'pending');}
  renderCoordinateAlbum();if(pick&&coordinateAlbum.entries.length)$('coordinateAlbumStatus').textContent='點一張照片，座標會貼到這條最後';}
 catch(e){if(generation===coordinateAlbumGeneration)$('coordinateAlbumStatus').textContent='無法讀取照片：'+e.message;}
}
function pickCoordinates(entry){
 const coords=compactCoordinates(entry.photo.location);
 if(coords==='座標未取得'){$('coordinateAlbumStatus').textContent=`${photoLabel(entry.photo)} 沒有座標，請換一張`;return;}
 const back=coordinateReturn,ta=$(back?.id||'monWorkScope');
 if(!back||back.day!==displayedDay()||ta.value!==back.value){closeCoordinateAlbum(false);say('作業項目已變更，未貼上座標。');return;}
 const r=insertCoordinates(ta.value,back.start,coords);
 coordinateReturn=null;closeCoordinateAlbum(false);
 ta.value=r.text;ta.focus({preventScroll:true});ta.setSelectionRange(r.caret,r.caret);window.scrollTo(back.x,back.y);
 ta.dispatchEvent(new Event('input',{bubbles:true}));say(`已貼上 ${photoLabel(entry.photo)} 的座標`);
}
$('closeCoordinateAlbum').onclick=()=>closeCoordinateAlbum();
$('coordinateAlbumDialog').addEventListener('cancel',e=>{e.preventDefault();closeCoordinateAlbum();});
$('coordinateAlbumDialog').addEventListener('close',()=>{if(!$('coordinateAlbumDialog').open&&coordinateReturn)closeCoordinateAlbum();});
for(const [id,mode] of [['coordinatePending','pending'],['coordinateGroups','groups']])$(id).onclick=()=>{if(!coordinateAlbum?.snapshot)return;coordinateAlbum.mode=mode;coordinateAlbum.listScroll=0;coordinateAlbum.entries=coordinateAlbumEntries(coordinateAlbum.snapshot,coordinateAlbum.day,mode);renderCoordinateAlbum();};
$('coordinateAlbumBack').onclick=()=>renderCoordinateAlbum();
$('coordinatePrevious').onclick=()=>{if(coordinateAlbum?.index>0)renderCoordinateAlbum(coordinateAlbum.index-1);};
$('coordinateNext').onclick=()=>{if(coordinateAlbum&&coordinateAlbum.index+1<coordinateAlbum.entries.length)renderCoordinateAlbum(coordinateAlbum.index+1);};
$('coordinateAlbumDialog').addEventListener('keydown',e=>{if(!coordinateAlbum||coordinateAlbum.index<0||e.target.matches('input,textarea')||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='ArrowLeft'){e.preventDefault();$('coordinatePrevious').click();}if(e.key==='ArrowRight'){e.preventDefault();$('coordinateNext').click();}});
$('copyPhotoCoordinates').onclick=async()=>{
 const state=coordinateAlbum,generation=coordinateAlbumGeneration,index=state?.index,entry=state?.entries[index];if(!entry||!$('coordinateAlbumDialog').open||state.day!==displayedDay())return;
 const value=compactCoordinates(entry.photo.location);if(value==='座標未取得')return;
 try{await navigator.clipboard.writeText(value);if(generation===coordinateAlbumGeneration&&coordinateAlbum?.index===index&&coordinateAlbum.entries[index]===entry)$('coordinateAlbumStatus').textContent='已複製座標';}
 catch{if(generation!==coordinateAlbumGeneration||coordinateAlbum?.index!==index||coordinateAlbum.entries[index]!==entry)return;$('coordinateAlbumStatus').textContent='無法自動複製，請長按或選取座標複製';$('coordinateAlbumValue').focus();$('coordinateAlbumValue').select();}
};
function phraseContext(kind){
 const day=displayedDay();
 if(dayTransitioning||!validDay(day)||day!==activeDay||day!==$('workDay').value||$('monForm').dataset.displayedDay!==day||monitoringWorking||uploadingPhotos)return null;
 if(kind==='monitoring'){if($('monitoring').hidden)return null;return {day,key:`monitoring:${day}:${daySwitchGeneration}`};}
 if(!edit||$('editor').hidden||(edit.workDay??workDayOf(photos.find(p=>p.id===edit.photoIds[0])??{}))!==day||!edit.photoIds.every(id=>photos.some(p=>p.id===id&&workDayOf(p)===day)))return null;
 return {day,key:JSON.stringify(['engineering',day,daySwitchGeneration,edit.id,edit.photoIds])};
}
function applyWorkPhrase(target,phrase,before,scope){
 const plan=phraseInsertion(before.value,before.start,before.end,phrase,{scope});
 suppressScopeOffer=true;
 try{target.focus();target.setSelectionRange(plan.start,plan.end);insertTextAtCaret(target,plan.text);}
 finally{suppressScopeOffer=false;}
 if(scope)isTransientOffer=false;
 target.dispatchEvent(new Event('input',{bubbles:true}));return plan;
}
function restoreWorkPhrase(target,x,scope){
 suppressScopeOffer=true;
 try{target.focus();target.setSelectionRange(x.start,x.start+x.length);insertTextAtCaret(target,'');target.setSelectionRange(x.before.start,x.before.end);}
 finally{suppressScopeOffer=false;}
 if(scope)isTransientOffer=false;target.dispatchEvent(new Event('input',{bubbles:true}));
}
function phrasePickerElements(prefix,panel,target){return {panel:$(panel),search:$(prefix+'PhraseSearch'),list:$(prefix+'PhraseList'),status:$(prefix+'PhraseStatus'),refresh:$('refresh'+(prefix==='photo'?'Photo':'Scope')+'Phrases'),undo:$('undo'+(prefix==='photo'?'Photo':'Scope')+'Phrase'),target:$(target)};}
photoPhrasePicker=new WorkPhrasePicker({
 ...phrasePickerElements('photo','photoPhrasePanel','monWorkScope'),getContext:()=>phraseContext('monitoring'),
 loadSource:async c=>{const snapshot=projectSnapshot(await readPhraseMetadata(await db.open())),choices=photoEngineeringPhrases(snapshot,c.day);return {choices,revision:JSON.stringify(choices.map(p=>[p.text,p.revision])),emptyMessage:'本工作日尚無工程描述片語' };},
 apply:(p,b)=>applyWorkPhrase($('monWorkScope'),p,b,true),restore:x=>restoreWorkPhrase($('monWorkScope'),x,true),
 successMessage:()=>monDraftManager.hasUnsaved(displayedDay())?{text:'已插入，但草稿尚未儲存。',quiet:false}:{text:'已插入',quiet:true}
});
scopePhrasePicker=new WorkPhrasePicker({
 ...phrasePickerElements('scope','scopePhrasePanel','engineering'),getContext:()=>phraseContext('engineering'),
 loadSource:async c=>{if(!isNanke())return {choices:[],emptyMessage:'此專案的監看作業項目片語尚未提供'};if(monDraftManager.hasUnsaved(c.day)||monDraftManager.hasCorrupt(c.day)||monDraftManager.hasConflict(c.day)||monDraftManager.isReadBlocked(c.day))throw Error('本工作日監看草稿尚未安全儲存，請先重試儲存或匯出備份；不使用舊草稿冒充最新內容');return {...readSavedScopePhrases(safeGetLocalStorage(),c.day),emptyMessage:'本工作日尚無作業子項目片語' };},
 apply:(p,b)=>applyWorkPhrase($('engineering'),p,b,false),restore:x=>restoreWorkPhrase($('engineering'),x,false),
 successMessage:()=>({text:'已插入，請按「儲存紀錄集」。',quiet:true})
});
$('syncStrata').onclick = () => {
 syncStrataBoth(true);
};
$('monRetrySave').onclick = () => {
 const d = displayedDay();
 if(monDraftManager.isReadBlocked(d)){
  monDraftManager.retryRead(d);
 }else{
  monDraftManager.saveDraft(d, readMonInputs(true));
 }
 updateMonStatusUI();
};
$('monOverwriteConflict').onclick = async () => {
 const d = displayedDay();
 if(!monDraftManager.hasConflict(d))return;
 const expectedRaw=monDraftManager.getConflict(d).externalRaw;
 if(!confirm('其他分頁已更新或刪除草稿。建議先匯出備份。確認以本頁記憶體內容覆寫外部草稿？取消不變更任何資料。'))return;
 // Let storage notifications queued during the modal confirmation reach this tab
 // before comparing the exact external revision the user agreed to replace.
 $('monOverwriteConflict').disabled=true;
 try{
  await new Promise(resolve=>setTimeout(resolve,0));
  monDraftManager.forceOverwriteConflict(d,expectedRaw);
  updateMonStatusUI();
 }finally{$('monOverwriteConflict').disabled=dayTransitioning;}
};
$('monExportDraft').onclick = () => {
 const d = displayedDay();
 const exp = monDraftManager.exportCopy(d);
 if(!exp){
  say('無可匯出之草稿文字');
  return;
 }
 const textContent = exp.combinedText || (exp.type === 'corrupt_raw' ? exp.raw : (exp.json || JSON.stringify(exp.data, null, 2)));
 const blob = new Blob([textContent], {type: 'text/plain;charset=utf-8'});
 const url = URL.createObjectURL(blob), a = document.createElement('a');
 a.href = url;
 a.download = `監看草稿備份-${d}.txt`;
 document.body.append(a);
 a.click();
 a.remove();
 setTimeout(() => URL.revokeObjectURL(url), 60000);
 say('已下載草稿文字複本（含原始異常字串及記憶體變更），請確認存檔。');
};
$('monOverwriteCorrupt').onclick = () => {
 const d = displayedDay();
 if(!confirm('確認要覆寫異常草稿？此動作無法復原。')){
  return;
 }
 monDraftManager.forceOverwriteCorrupt(d);
 updateMonStatusUI();
};
function templateBackup(day){
 const storage=safeGetLocalStorage(),id=storage?.getItem(`field-mon-template-latest-${day}`);if(!id)return null;
 if(!id.startsWith(`field-mon-template-backup-${day}-`))throw Error('表單備份索引異常，未還原。');
 const backup=JSON.parse(storage.getItem(id)||'null');if(backup?.day!==day||!Object.keys(MON_FIELDS).every(k=>typeof backup.fields?.[k]==='string'))throw Error('表單備份不完整，未還原。');return backup;
}
function refreshTemplateRestore(){try{$('restoreMonTemplate').hidden=!templateBackup(displayedDay());}catch{$('restoreMonTemplate').hidden=false;}}
function preserveTemplateForm(day,fields){
 if(!monDraftManager.saveDraft(day,fields).success)throw Error('目前表單未能安全儲存，先處理草稿問題；未取代欄位。');
 const storage=safeGetLocalStorage();if(!storage)throw Error('無法保存套用前的表單備份，未取代欄位。');
 const id=`field-mon-template-backup-${day}-${crypto.randomUUID()}`,backup={day,fields,rawDraft:storage.getItem(monKey(day)),createdAt:Date.now()};
 storage.setItem(id,JSON.stringify(backup));storage.setItem(`field-mon-template-latest-${day}`,id);refreshTemplateRestore();
}
$('fillMonTemplate').onclick=async()=>{
 if(monitoringWorking||uploadingPhotos||dayTransitioning)return;
 if(!masterReady()){$('monStatus').textContent='請先登入、選擇並檢查本月母表。';return;}
 const day=displayedDay(),generation=daySwitchGeneration,current=readMonInputs(true),input=$('masterDocUrl').value.trim(),preferred=$('masterTab').value||null;
 monitoringWorking=true;monitoringControls();
 try{
  if(docsAppendInfo.DOCS_APPEND_BUILD!=='date-order-v2')throw Error('請先安全更新 App，不要清除網站資料。');
  if(day!==$('workDay').value)throw Error('工作日尚未切換完成，未套用。');
  if(!validDay(day)||!input)throw Error('請先填入 Google 母表副本網址；多分頁文件請先檢查並選擇分頁。');
  $('monStatus').textContent='正在唯讀取得母表最後一個監看表格…';
  const result=await inspectMaster(input);acceptMasterCheck(result,input,preferred);
  const source=docsAppendInfo.lastMonitoringTemplate(result.document,$('masterTab').value||null);
  if(generation!==daySwitchGeneration||day!==displayedDay()||JSON.stringify(current)!==JSON.stringify(readMonInputs(true)))throw Error('讀取期間工作日或表單已變更，未取代欄位，請重新操作。');
  if(!confirm(`套用「${result.file.name}」最後表格（${source.date}）的文字欄位？\n目前表單將先保存備份，日期保留「${current.date}」，照片不帶入。`)){updateMonStatusUI();return;}
  preserveTemplateForm(day,current);
  const saved=monDraftManager.saveDraft(day,{...source.fields,date:current.date});fillMonInputs(saved.data);
  monDraftManager.setStatus(day,{status:saved.success?`已套用母表末筆 ${source.date}；監看日期保留。可在「Word 備份與其他操作」還原套用前表單。`:'已帶入文字，但草稿尚未儲存成功；套用前表單備份已保留，請先備份／處理儲存問題。',isError:!saved.success,isUnsaved:!saved.success});updateMonStatusUI();
 }catch(e){updateMonStatusUI();$('monStatus').textContent='套用未完成：'+e.message;say('套用未完成：'+e.message);}
 finally{monitoringWorking=false;monitoringControls();}
};
// 沿用本機上一筆（老闆 12-04）：不用登入母表；今天作業項目空白時才出現，數字換成 __，套用前表單先備份（可用「還原上一份表單備份」復原）。
function previousLocalDraft(){
 const day=displayedDay(),storage=safeGetLocalStorage();if(!storage||!validDay(day))return null;
 const [head,tail]=monKey('\u0000').split('\u0000'),entries=[];
 try{for(let i=0;i<storage.length;i++){const k=storage.key(i)??'';if(!k.startsWith(head)||!k.endsWith(tail))continue;const d=k.slice(head.length,k.length-tail.length);if(!validDay(d))continue;try{entries.push([d,JSON.parse(storage.getItem(k))]);}catch{}}}catch{}
 return previousFilledDay(entries,day);
}
function refreshPrevLocal(){
 const b=$('fillPrevLocal');if(!b)return;
 const prev=isNanke()&&!$('monWorkScope').value.trim()?previousLocalDraft():null;
 b.hidden=!prev;if(prev)b.textContent=`沿用本機上一筆（${Number(prev[0].slice(5,7))}/${Number(prev[0].slice(8))}）`;
 b.disabled=monitoringWorking||uploadingPhotos||dayTransitioning;
}
$('fillPrevLocal').onclick=()=>{
 if(monitoringWorking||uploadingPhotos||dayTransitioning)return;
 try{
  const day=displayedDay(),prev=previousLocalDraft();if(!prev)throw Error('本機沒有更早的作業項目。');
  const current=readMonInputs(true);
  if(current.workScope.trim())throw Error('今天的作業項目已經有內容，未覆蓋。');
  if(!confirm(`沿用本機 ${prev[0]} 的表單？\n深度、長度等數字會換成 __ 讓你重填；監看日期保留「${current.date}」，照片不帶入。目前表單會先保存備份。`))return;
  preserveTemplateForm(day,current);
  const saved=monDraftManager.saveDraft(day,carryOver(prev[1],Object.keys(MON_FIELDS),current));fillMonInputs(saved.data);
  monDraftManager.setStatus(day,{status:saved.success?`已沿用本機 ${prev[0]}；數字已換成 __，按 Enter 跳下一格。可用「還原上一份表單備份」復原。`:'已帶入文字，但草稿尚未儲存成功；套用前表單備份已保留。',isError:!saved.success,isUnsaved:!saved.success});
  updateMonStatusUI();refreshPrevLocal();
  const ta=$('monWorkScope'),blank=nextBlank(ta.value,0)??(i=>i<0?null:[i,i+2])(ta.value.indexOf('__'));ta.focus();if(blank)ta.setSelectionRange(...blank);
 }catch(e){say('沿用未完成：'+e.message);$('monStatus').textContent='沿用未完成：'+e.message;}
};
$('monWorkScope').addEventListener('input',refreshPrevLocal);
$('restoreMonTemplate').onclick=()=>{
 if(monitoringWorking||uploadingPhotos||dayTransitioning)return;
 try{const day=displayedDay(),backup=templateBackup(day);if(!backup)throw Error('沒有此工作日的表單備份。');if(!confirm('還原上一份表單備份？目前表單也會先另存備份；不改動照片或母表。'))return;preserveTemplateForm(day,readMonInputs(true));const saved=monDraftManager.saveDraft(day,backup.fields);fillMonInputs(saved.data);updateMonStatusUI();}catch(e){say('還原未完成：'+e.message);}
};
// The offline download and Drive export use the same committed snapshot preparation.
async function prepareMonitoringDay({day=displayedDay(),formData=readMonInputs()}={}){
 if(!isNanke())throw Error('此專案不使用南科監看紀錄表');
 const snapshot=projectSnapshot(await db.snapshot()),byId=new Map(snapshot.photos.map(p=>[p.id,p]));
 const included=snapshot.groups.filter(g=>g.workDay===day||g.photoIds.some(id=>byId.has(id)&&workDayOf(byId.get(id))===day)).sort(compareGroups);
 const prepared=included.length?await preparePhotoGroups(snapshot,included.map(g=>g.id)):[];
 return {day,docBlob:await monitoringDocx(formData,prepared),rowLayout:monitoringRowLayout(prepared)};
}
let monitoringWorking=false;
const standaloneNames=new Map();
// A standalone Google Doc copy of the day's record is ALWAYS kept (it is also the source of the master append).
const defaultStandaloneName=day=>validDay(day)?`施工監看紀錄-${rocDayName(day)}`:'施工監看紀錄';
function refreshStandaloneOptions(){
 const day=displayedDay()||'',input=$('masterStandaloneName');
 if(input.dataset.workDay!==day){input.value=standaloneNames.has(day)?standaloneNames.get(day):defaultStandaloneName(day);input.dataset.workDay=day;}
 const busy=monitoringWorking||uploadingPhotos||dayTransitioning;
 input.disabled=$('browseMonitoringDriveFolders').disabled=$('standaloneWhere').disabled=busy;
 refreshDailyFolderLabels();
}
// Remember where the day's original photos went: the standalone record copy is kept in the same folder.
const dayFolderKey=day=>projectKey(`field-photo-day-folder-${day}`,currentProject),dayDocKey=day=>projectKey(`field-standalone-doc-${day}`,currentProject);
function readJson(key){try{const raw=safeGetLocalStorage()?.getItem(key);return raw?JSON.parse(raw):null;}catch{return null;}}
function writeJson(key,value){try{safeGetLocalStorage()?.setItem(key,JSON.stringify(value));}catch{}}
// 固定位置的專案：藏起選資料夾與「建立當日資料夾」，路徑直接顯示 監看記錄 / 115年12月監看紀錄 / 1151204。
function refreshPhotoDestination(){
 const root=projectInfo(currentProject).photoRoot,day=displayedDay();
 $('browseDriveFolders').hidden=!!root;$('autoDailySubfolder').closest('label').hidden=!!root;
 if(root)$('photoDrivePath').value=validDay(day)?fixedPhotoPath(root,day).join(' / '):root.name;
}
function refreshDailyFolderLabels(){
 refreshPhotoDestination();
 const day=displayedDay(),name=validDay(day)?rocDayName(day):'';
 if($('dailyFolderName'))$('dailyFolderName').textContent=name?`（${name}）`:'';
 if($('standaloneWhereHint')){const known=readJson(dayFolderKey(day));$('standaloneWhereHint').textContent=known?`今天的照片資料夾：${known.name}`:'今天尚未上傳照片；將改用下方指定的資料夾，或母檔所在資料夾。';}
}
$('masterStandaloneName').addEventListener('input',()=>standaloneNames.set(displayedDay()||'',$('masterStandaloneName').value));
function showDailySource(sourceId){
 const link=document.createElement('a');link.href=`https://docs.google.com/document/d/${encodeURIComponent(sourceId)}/edit`;link.target='_blank';link.rel='noopener noreferrer';link.textContent='開啟當日獨立 Google 文件';$('driveResult').replaceChildren(link);
}
function monitoringControls(){
 const busy=monitoringWorking||uploadingPhotos||dayTransitioning;
 for(const id of [...Object.values(MON_FIELDS),'addMainItem','addChildItem','clearWorkScope','syncStrata','monRetrySave','monOverwriteConflict','monOverwriteCorrupt'])$(id).disabled=dayTransitioning;
 for(const id of ['viewPhotoCoordinates','viewPhotoCoordinatesStrata','exportMonDocx','uploadDrive','uploadPhotosToDrive','browseMonitoringDriveFolders','browseDriveFolders','driveFolder','photoDriveFolder','monitoringAutoDailySubfolder','autoDailySubfolder','connectDrive','switchGoogleAccount','masterDocUrl','masterTab','checkMaster','photoAlsoDoc','fillMonTemplate','restoreMonTemplate','loginMonthMaster','browseMasterDocuments'])$(id).disabled=busy;
 refreshStandaloneOptions();refreshPrevLocal();
 $('fillMonTemplate').disabled=busy||!masterReady();$('fillDisabledReason').hidden=masterReady();$('finishMasterSetup').disabled=busy||!masterReady();refreshMasterSelection();
 $('appendMaster').disabled=busy||!masterReady()||!validDay(displayedDay())||displayedDay()!==$('workDay').value;$('openMaster').disabled=busy||!checkedMaster;
}
$('exportMonDocx').onclick=async()=>{
 if(monitoringWorking||uploadingPhotos)return;monitoringWorking=true;monitoringControls();
 try{
  $('shareStatus').textContent='正在處理照片並製作監看日誌 Word…';
  const {day,docBlob}=await prepareMonitoringDay();
  const name=`${loadMonForm(day)?.date||day}_施工監看紀錄.docx`;
  showDelivery($('shareStatus'),await deliverFile(docBlob,name,{title:'監看工作日誌',cloud:linkCloud()}),name);
 }catch(e){$('shareStatus').textContent='製作失敗：'+e.message;}
 finally{monitoringWorking=false;monitoringControls();}
};
$('connectDrive').onclick=async()=>{
 if(monitoringWorking||uploadingPhotos)return;monitoringWorking=true;monitoringControls();$('driveAccount').hidden=false;
 try{await authorize();$('driveAccount').textContent='已取得 Google Drive 授權（僅本頁有效；過期時須重新授權）。';}
 catch(e){$('driveAccount').textContent='授權失敗：'+e.message;$('driveStatus').textContent='授權失敗：'+e.message;}
 finally{monitoringWorking=false;monitoringControls();}
};

let uploadingPhotos=false;
function readOptionalSetting(key){try{return safeGetLocalStorage()?.getItem(key)||null;}catch{return null;}}
const ALSO_DOC_KEY='field-photo-also-doc';
if(readOptionalSetting(ALSO_DOC_KEY)==='0')$('photoAlsoDoc').checked=false;
$('photoAlsoDoc').addEventListener('change',()=>{try{safeGetLocalStorage()?.setItem(ALSO_DOC_KEY,$('photoAlsoDoc').checked?'1':'0');}catch{}});
function refreshUploadSummary(){const parts=[$('autoDailySubfolder').checked?'建立當日資料夾':'直接傳到所選資料夾'];if(!$('photoAlsoDoc').parentElement.hidden&&$('photoAlsoDoc').checked)parts.push('同時建立獨立文件');parts.push($('uploadCropped').checked?'套用裁切':'完整原圖');$('photoUploadSummary').textContent='：'+parts.join('・');}
for(const id of ['autoDailySubfolder','photoAlsoDoc','uploadCropped'])$(id).addEventListener('change',refreshUploadSummary);
refreshUploadSummary();
const PHOTO_FOLDER_KEY='field-photo-drive-folder-target';
const savedFolder=readOptionalSetting(projectKey(PHOTO_FOLDER_KEY,currentProject));
if(savedFolder&&$('photoDriveFolder'))$('photoDriveFolder').value=savedFolder;

$('photoDriveFolder')?.addEventListener('change',()=>{
 try{safeGetLocalStorage()?.setItem(projectKey(PHOTO_FOLDER_KEY,currentProject),$('photoDriveFolder').value.trim());}catch{}
});

const MONITORING_FOLDER_KEY='field-monitoring-drive-folder-target';
const savedMonitoringFolder=readOptionalSetting(MONITORING_FOLDER_KEY);
if(savedMonitoringFolder)$('driveFolder').value=savedMonitoringFolder;
$('driveFolder').addEventListener('change',()=>{
 try{safeGetLocalStorage()?.setItem(MONITORING_FOLDER_KEY,$('driveFolder').value.trim());}catch{}
});

// Keep the shared modal outside hidden tab sections, so monitoring can open it too.
document.body.append($('folderBrowserDialog'));
// One browser, with explicit and independent photo/document destinations.
let folderDestination='photos';
// Document destinations (specific) must be a real folder; photos may go to My Drive root.
const FOLDER_TARGETS={
 photos:()=>({input:$('photoDriveFolder'),path:$('photoDrivePath'),status:$('photoDriveStatus'),key:projectKey(PHOTO_FOLDER_KEY,currentProject),heading:'選擇照片的 Drive 資料夾'}),
 monitoring:()=>({input:$('driveFolder'),path:$('monitoringDrivePath'),status:$('driveStatus'),key:MONITORING_FOLDER_KEY,specific:true,heading:'選擇監看紀錄表的 Drive 資料夾'}),
 shanhua:()=>({input:$('shanhuaFolder'),path:$('shanhuaFolderPath'),status:$('shanhuaStatus'),key:projectKey(MONITORING_FOLDER_KEY,currentProject),specific:true,heading:'選擇監看紀錄表的 Drive 資料夾'}),
 drilling:()=>({input:$('drillingFolder'),path:$('drillingFolderPath'),status:$('drillingExportStatus'),key:projectKey(DRILLING_FOLDER_KEY,currentProject),specific:true,heading:'選擇鑽探紀錄的 Drive 資料夾'}),
 // One folder for every project: a backup holds them all.
 backup:()=>({input:$('backupFolder'),path:$('backupFolderPath'),status:$('backupCloudStatus'),key:BACKUP_FOLDER_KEY,specific:true,picked:()=>backupCloudSay(`備份資料夾：${$('backupFolderPath').value}。再按一次「備份到雲端硬碟」開始。`),heading:'選擇備份的雲端資料夾'})
};
// A Word file shared as a Drive link goes to the project's document folder, else its photo folder.
function linkCloud(){
 const own=MONITORING_PANELS[projectInfo(currentProject).monitoringFormat]?.folder;
 const folderOf=t=>{if(t==='photos'&&projectInfo(currentProject).photoRoot)return projectInfo(currentProject).photoRoot.id;try{return parseDriveId(FOLDER_TARGETS[t]().input?.value||'');}catch{return null;}};
 const folderId=()=>[own,'photos'].filter(Boolean).map(folderOf).find(Boolean)||null;
 return {
  missing:()=>!folderId()?'folder':hasToken()?null:'login',
  setup:()=>folderId()?authorize():openDriveFolderBrowser(own||'photos'),
  upload:async(blob,name)=>(await uploadFile(blob,name,folderId(),DOCX_TYPE)).webViewLink
 };
}
function folderTarget(){return (FOLDER_TARGETS[folderDestination]??FOLDER_TARGETS.photos)();}
function savedFolderPath(key,id){
 try{const stored=JSON.parse(safeGetLocalStorage()?.getItem(key+'-path')||'null');return stored?.id===id&&typeof stored.path==='string'?stored.path:'';}catch{return '';}
}
$('photoDrivePath').value=savedFolderPath(projectKey(PHOTO_FOLDER_KEY,currentProject),savedFolder)|| (savedFolder?'已儲存的資料夾（請重新選擇）':'');
$('monitoringDrivePath').value=savedFolderPath(MONITORING_FOLDER_KEY,savedMonitoringFolder)|| (savedMonitoringFolder?'已儲存的資料夾（請重新選擇）':'');
let currentBrowsingFolderId=null,currentBrowsingFolderName='';
let browsingShared=false,browsingDriveId=null,browsingDriveList=false,folderHistory=[],folderRequest=0;
async function selectDriveFolder(id,name){
 if(folderDestination==='master')return;
 try{
  if(folderTarget().specific&&!id){$('folderBrowserStatus').textContent='請先進入或建立一個具體資料夾，再選取。';return;}
  if(id)await verifyFolder(id);
  const target=folderTarget();
  target.input.value=id||'';
  const parts=folderHistory.map(p=>p.name);
  parts.push(currentBrowsingFolderName);
  if(id!==currentBrowsingFolderId)parts.push(name);
  const path=parts.filter(Boolean).join(' / ');
  target.path.value=path;
  try{safeGetLocalStorage()?.setItem(target.key,id||'');safeGetLocalStorage()?.setItem(target.key+'-path',JSON.stringify({id:id||'',path}));}catch{}
  $('folderBrowserDialog').close();
  target.status.textContent=`已選擇：${name}`;target.picked?.();
 }catch(e){$('folderBrowserStatus').textContent='無法選取：'+e.message;}
}
async function showDriveFolder(id,name,shared=false,push=false,driveId=null,driveList=false){
 if(push)folderHistory.push({id:currentBrowsingFolderId,name:currentBrowsingFolderName,shared:browsingShared,driveId:browsingDriveId,driveList:browsingDriveList});
 currentBrowsingFolderId=id;browsingShared=shared;browsingDriveId=driveId;browsingDriveList=driveList;
 currentBrowsingFolderName=name;
 $('folderBrowserCurrent').textContent=[...folderHistory.map(p=>p.name),name].filter(Boolean).join(' / ');
 $('folderUp').disabled=!folderHistory.length;
 $('folderSelectCurrent').hidden=$('folderCreateControls').hidden=folderDestination==='master';
 $('folderSelectCurrent').disabled=shared||driveList||folderDestination==='master';
 $('createNewSubfolder').disabled=shared||driveList||folderDestination==='master';
 await refreshFolderList(id);
}
async function refreshFolderList(parentId){
 const request=++folderRequest;const shared=browsingShared,driveId=browsingDriveId,driveList=browsingDriveList,pickingMaster=folderDestination==='master';
 const listEl=$('folderList'),statusEl=$('folderBrowserStatus');
 if(!listEl)return;
 listEl.replaceChildren();
 if(statusEl)statusEl.textContent='正在讀取資料夾清單…';
 try{
  const [folders,documents]=await Promise.all([driveList?listSharedDrives():listSubfolders(parentId,{shared,driveId}),pickingMaster&&!driveList?listMonitoringDocuments(parentId,{driveId}):Promise.resolve([])]);
  if(request!==folderRequest)return;
  if(!folders.length&&!documents.length){
   if(statusEl)statusEl.textContent=driveList?'目前登入帳號沒有可列出的共用雲端硬碟；請確認使用公司帳號且已加入硬碟成員。':shared?'目前帳號沒有可列出的共用資料夾；可貼上已獲授權的資料夾連結。':pickingMaster?'此資料夾內沒有原生 Google 文件或子資料夾；請返回上層，或關閉後貼上母表副本網址。':'此資料夾內目前沒有子資料夾；可選取目前資料夾或返回上層。';
   return;
  }
  for(const f of folders){
   const li=document.createElement('li');
   li.style.cssText='display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border-bottom:1px solid #eef1eb';
   const nameSpan=document.createElement('span');
   nameSpan.textContent=f.name;
   nameSpan.style.cssText='font-weight:500;overflow-wrap:anywhere';
   const btn=document.createElement('button');
   btn.type='button';
   btn.textContent='選取此資料夾';
   btn.style.cssText='min-height:36px;padding:4px 8px;font-size:0.85rem';
   btn.disabled=f.capabilities?.canAddChildren!==true;
   if(btn.disabled)btn.textContent='無新增權限';
   btn.onclick=()=>selectDriveFolder(f.id,f.name);
   const enter=document.createElement('button');
   enter.type='button';enter.textContent='進入';
   enter.onclick=()=>showDriveFolder(f.id,f.name,false,true,driveList?f.id:driveId);
   li.append(nameSpan,enter);
   if(!driveList&&!pickingMaster)li.append(btn);
   listEl.append(li);
  }
  for(const file of documents){
   const li=document.createElement('li'),name=document.createElement('span'),choose=document.createElement('button');li.className='master-document-choice';name.textContent=file.name;choose.type='button';choose.textContent=file.capabilities?.canEdit===true?'選擇母表':'無編輯權限';choose.disabled=file.capabilities?.canEdit!==true;
   choose.onclick=()=>{if(request!==folderRequest||!$('masterSetupDialog').open||!/^[-\w]+$/.test(file.id))return;$('masterDocUrl').value=`https://docs.google.com/document/d/${file.id}/edit`;$('masterDocUrl').dispatchEvent(new Event('input'));$('masterCheckStatus').textContent=`已選擇：${file.name}。請按「檢查母表」。`;$('folderBrowserDialog').close();++folderRequest;};
   li.append(name,choose);listEl.append(li);
  }
  if(statusEl)statusEl.textContent=driveList?`共找到 ${folders.length} 個共用雲端硬碟。按「進入」選擇其中的專案資料夾。`:pickingMaster?`共 ${folders.length} 個子資料夾、${documents.length} 份 Google 文件。只列出原生 Google 文件，請選擇母表副本，再檢查。`:`共找到 ${folders.length} 個資料夾。可進入子資料夾，或選取有新增權限的資料夾。`;
 }catch(e){
  if(request===folderRequest&&statusEl)statusEl.textContent='讀取失敗：'+e.message;
 }
}

$('switchGoogleAccount')?.addEventListener('click',async()=>{
 if(monitoringWorking||uploadingPhotos)return;monitoringWorking=true;monitoringControls();$('driveAccount').hidden=false;$('driveAccount').textContent='正在開啟 Google 帳號選擇視窗…';
 const statusEl=$('photoDriveStatus');
 if(statusEl)statusEl.textContent='正在開啟 Google 帳號選擇視窗…';
 try{
  await authorize(true);
  if(statusEl)statusEl.textContent='已成功切換 Google 帳號！';$('driveAccount').textContent='已切換帳號，請重新檢查母檔與獨立文件資料夾權限。';
 }catch(e){
  if(statusEl)statusEl.textContent='帳號切換未完成：'+e.message;$('driveAccount').textContent='帳號切換未完成：'+e.message;
 }finally{monitoringWorking=false;monitoringControls();}
});

async function openDriveFolderBrowser(destination){
 if(monitoringWorking||uploadingPhotos)return;
 folderDestination=destination;
 const target=destination==='master'?null:folderTarget();
 const inputVal=target?.input.value.trim()||'';
 let folderId=null;
 try{folderId=parseDriveId(inputVal);}catch(e){
  if(target)target.status.textContent=e.message;
  return;
 }
 folderHistory=[];
 const session=++folderRequest;$('folderList').replaceChildren();$('folderBrowserCurrent').textContent='';
 $('folderSelectCurrent').hidden=$('folderCreateControls').hidden=destination==='master';
 $('folderBrowserHeading').textContent=destination==='master'?'選擇本月 Google 母表副本':folderTarget().heading;
 $('folderBrowserDialog')?.showModal();
 if($('newSubfolderName'))$('newSubfolderName').value=validDay(displayedDay())?rocDayName(displayedDay()):'';
 try{
  await authorize();
  if(session!==folderRequest||!$('folderBrowserDialog').open)return;
  if(folderId){
   const folder=await verifyFolder(folderId);
   if(session!==folderRequest||!$('folderBrowserDialog').open)return;
   await showDriveFolder(folderId,savedFolderPath(target.key,folderId)||folder.name||'目標資料夾');
  }else{
   await showDriveFolder(null,'共用雲端硬碟',false,false,null,true);
  }
 }catch(e){
  if(session===folderRequest&&$('folderBrowserDialog').open)$('folderBrowserStatus').textContent='授權失敗：'+e.message;
 }
}
$('browseMasterDocuments').addEventListener('click',()=>openDriveFolderBrowser('master'));
$('browseDriveFolders')?.addEventListener('click',()=>openDriveFolderBrowser('photos'));
$('browseMonitoringDriveFolders')?.addEventListener('click',()=>openDriveFolderBrowser('monitoring'));

$('folderMyDrive')?.addEventListener('click',()=>{folderHistory=[];showDriveFolder(null,'我的雲端硬碟');});
$('folderShared')?.addEventListener('click',()=>{folderHistory=[];showDriveFolder(null,'與我共用',true);});
$('folderSharedDrives')?.addEventListener('click',()=>{folderHistory=[];showDriveFolder(null,'共用雲端硬碟',false,false,null,true);});
$('folderUp')?.addEventListener('click',()=>{
 const previous=folderHistory.pop();
 if(previous)showDriveFolder(previous.id,previous.name,previous.shared,false,previous.driveId,previous.driveList);
});
$('folderSelectCurrent')?.addEventListener('click',()=>{
 if(folderDestination!=='master'&&!browsingShared&&!browsingDriveList)selectDriveFolder(currentBrowsingFolderId,currentBrowsingFolderName);
});

$('closeFolderBrowser')?.addEventListener('click',()=>{
 $('folderBrowserDialog')?.close();++folderRequest;
});
$('folderBrowserDialog').addEventListener('cancel',()=>{++folderRequest;});

$('createNewSubfolder')?.addEventListener('click',async()=>{
 if(folderDestination==='master')return;
 const nameInput=$('newSubfolderName');
 const name=nameInput?.value.trim();
 if(!name){if($('folderBrowserStatus'))$('folderBrowserStatus').textContent='請輸入新資料夾名稱';return;}
 const btn=$('createNewSubfolder');
 btn.disabled=true;
 try{
  if($('folderBrowserStatus'))$('folderBrowserStatus').textContent=`正在建立「${name}」…`;
  const created=await createFolder(name,currentBrowsingFolderId);
  await selectDriveFolder(created.id,created.name);
 }catch(e){
  if($('folderBrowserStatus'))$('folderBrowserStatus').textContent='建立失敗：'+e.message;
 }finally{
  btn.disabled=false;
 }
});

// Where the standalone record copy goes: today's photo folder by default (then a chosen folder, then the master's folder).
function resolveStandalonePlacement(day,target){
 const name=validateGoogleDocName($('masterStandaloneName').value||defaultStandaloneName(day)),where=$('standaloneWhere').value,known=readJson(dayFolderKey(day));
 let folderId=null,label='';
 if(where==='photos'&&known?.id){folderId=known.id;label=`照片當日資料夾「${known.name}」`;}
 else{
  const chosen=parseDriveId($('driveFolder').value);
  if(chosen){folderId=chosen;label=`指定資料夾「${$('monitoringDrivePath').value||'已選資料夾'}」`;}
  else if(where==='chosen')throw Error('請先選擇獨立文件資料夾，或改用「照片當日資料夾」。');
 }
 if(folderId)return {placement:{custom:true,folderId,name},placementLabel:`獨立文件副本：${name}\n存放於：${label}`};
 return {placement:{custom:false,folderId:target.parent,name},placementLabel:`獨立文件副本：${name}\n存放於：${target.parent?'母檔所在資料夾':'我的雲端硬碟'}（今天尚未上傳照片，也未指定資料夾）`};
}
async function blobFingerprint(blob){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))].map(n=>n.toString(16).padStart(2,'0')).join('');}
// Uploaded "original" photos keep full size and are only turned upright; the crop is applied only when asked for.
async function preparePhotoForDrive(photo,original,{applyCrop=false}={}){
 const hasExplicitRotation=[90,180,270].includes(photo.displayRotation);
 const needsAutoCameraFix=photo.source==='camera'&&photo.displayRotation===undefined&&photo.mime==='image/jpeg';
 const cropIt=applyCrop&&validCrop(photo.crop);
 photo=withBoard(photo);const boardIt=!!photo.boardLines;
 if(!hasExplicitRotation&&!needsAutoCameraFix&&!cropIt&&!boardIt)return original;
 const url=URL.createObjectURL(original);let canvas;
 try{
  const im=new Image();im.src=url;await im.decode();
  const w=im.naturalWidth,h=im.naturalHeight,r=previewRotation(photo,w,h);
  if((!r||r%360===0)&&!cropIt&&!boardIt)return original;
  // iPhone 的畫布上限約 1,670 萬像素，超過會變空白；貼字牌的照片長邊最多 4096（iPhone 一般照片 4032，不受影響）。
  canvas=renderPhotoCanvas(im,photo,{maxSide:boardIt?4096:Infinity,applyCrop:cropIt}).canvas;
  const mime=photo.mime==='image/png'?'image/png':photo.mime==='image/webp'?'image/webp':'image/jpeg';
  return (await new Promise(resolve=>canvas.toBlob(resolve,mime,0.92)))||original;
 }finally{
  URL.revokeObjectURL(url);if(canvas)canvas.width=canvas.height=1;
 }
}
// "同時建立獨立文件": the day's monitoring record as a Google Doc next to the photos. Identical content is never duplicated.
async function createStandaloneCopy(day,folderId,statusEl){
 if(statusEl)statusEl.textContent='照片已上傳，正在建立獨立監看紀錄文件…';
 const name=validateGoogleDocName($('masterStandaloneName').value||defaultStandaloneName(day));
 const {docBlob}=await prepareMonitoringDay({day,formData:readMonInputs()}),fingerprint=await blobFingerprint(docBlob),saved=readJson(dayDocKey(day));
 if(saved?.docId&&saved.fingerprint===fingerprint&&saved.folderId===folderId)return `；獨立文件「${saved.name}」內容未變，沿用既有文件。`;
 const finalName=saved?.docId&&saved.name===name?validateGoogleDocName(`${name}（更新 ${new Date().toTimeString().slice(0,5).replace(':','')}）`):name;
 const file=await uploadDayDoc(day,docBlob,folderId,{name:finalName});
 writeJson(dayDocKey(day),{docId:file.id,folderId,name:finalName,fingerprint,at:Date.now()});showDailySource(file.id);
 return `；已建立獨立文件「${finalName}」。`;
}
// How 上傳當日原始照片 names files, per project kind; a kind without a rule, or a photo the rule leaves out, keeps the normal name.
const PHOTO_FILE_STEMS={
 drilling:async()=>{await drillingSaving;return holePhotoFileStems((await getHoles(currentProject)).flatMap(h=>{try{return [validateHole(h)];}catch{return [];}}));}
};
async function photoFileNamer(){
 const stems=await PHOTO_FILE_STEMS[projectInfo(currentProject).kind]?.()??new Map();
 return photo=>formatPhotoFileName(photo,stems.get(photo.id));
}
$('uploadPhotosToDrive')?.addEventListener('click',async()=>{
 if(uploadingPhotos||monitoringWorking)return;
 const statusEl=$('photoDriveStatus');
 let folderId=null;
 if(!projectInfo(currentProject).photoRoot)try{folderId=parseDriveId($('photoDriveFolder').value);}catch(e){if(statusEl)statusEl.textContent=e.message;return;}
 const batchDay=displayedDay();
 const autoDaily=$('autoDailySubfolder').checked;
 const uploadList=photos.filter(p=>workDayOf(p)===batchDay&&(p.source==='camera'||p.source==='gallery')).map(p=>({photo:p,original:assets.find(a=>a.id===p.id)?.original}));
 if(!uploadList.length){if(statusEl)statusEl.textContent='目前工作日沒有可上傳的照片。';return;}
 if(uploadList.some(item=>!item.original)){if(statusEl)statusEl.textContent='原始照片缺失，未開始上傳。請先檢查本機資料。';return;}
 uploadingPhotos=true;monitoringControls();
 try{
  await authorize();
  let targetFolderId=folderId,targetFolderName=$('photoDrivePath')?.value.split('/').pop().trim()||'照片資料夾';
  const root=projectInfo(currentProject).photoRoot;
  if(root){
   if(statusEl)statusEl.textContent=`正在檢查/建立 ${fixedPhotoPath(root,batchDay).join(' / ')}…`;
   const dailyFolder=await ensureFixedDayFolder(root,batchDay);
   targetFolderId=dailyFolder.id;targetFolderName=dailyFolder.name;
  }else if(autoDaily&&targetFolderId){
   if(statusEl)statusEl.textContent=`正在檢查/建立工作日子資料夾 ${rocDayName(batchDay)}…`;
   const dailyFolder=await ensureDailyFolder(targetFolderId,batchDay);
   targetFolderId=dailyFolder.id;targetFolderName=dailyFolder.name;
  }
  const fileName=await photoFileNamer();
  let successCount=0;
  for(let i=0;i<uploadList.length;i++){
   const {photo:p,original}=uploadList[i];
   if(statusEl)statusEl.textContent=`正在上傳照片 (${i+1}/${uploadList.length})：${photoLabel(p)}…`;
   const uploadBlob=await preparePhotoForDrive(p,original,{applyCrop:$('uploadCropped')?.checked===true});
   await uploadOriginalPhoto(p,uploadBlob,targetFolderId,fileName(p));
   successCount++;
  }
  if(targetFolderId)writeJson(dayFolderKey(batchDay),{id:targetFolderId,name:targetFolderName,at:Date.now()});
  let docNote='';
  if(isNanke()&&$('photoAlsoDoc')?.checked&&targetFolderId){
   try{docNote=await createStandaloneCopy(batchDay,targetFolderId,statusEl);}
   catch(e){docNote=`；但獨立文件未建立：${e.message}`;}
  }
  if(statusEl)statusEl.textContent=`成功上傳 ${successCount} 張原始照片至 Google Drive（${targetFolderName}）！本機照片仍保留。${docNote}`;
 }catch(e){
  if(statusEl)statusEl.textContent=`上傳失敗：${e.message}。已成功項目不受影響。`;
 }finally{
  uploadingPhotos=false;monitoringControls();
 }
});

$('uploadDrive').onclick=async()=>{
 if(monitoringWorking||uploadingPhotos)return;
 let folderId;
 try{folderId=parseDriveId($('driveFolder').value);}catch(e){$('driveStatus').textContent=e.message;return;}
 const batch={day:displayedDay(),formData:readMonInputs()};
 const autoDaily=$('monitoringAutoDailySubfolder').checked;
 monitoringWorking=true;monitoringControls();$('driveResult').replaceChildren();
 try{
  // Freeze workday, form and destination before authorization yields.
  await authorize();$('driveAccount').textContent='已取得 Google Drive 授權（僅本頁有效）。';
  let targetFolderId=folderId;
  if(autoDaily&&folderId){
   await verifyFolder(folderId);
   $('driveStatus').textContent=`正在檢查/建立工作日 ${batch.day} 的子資料夾…`;
   targetFolderId=(await ensureDailyFolder(folderId,batch.day)).id;
  }
  $('driveStatus').textContent=`正在生成 ${batch.day} 的監看紀錄表並上傳；請勿重複點擊…`;
  const {day,docBlob}=await prepareMonitoringDay(batch);
  const file=await uploadDayDoc(day,docBlob,targetFolderId);
  const link=document.createElement('a');link.href=file.webViewLink;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Open Google Doc（開啟 Google 文件）';
  $('driveResult').append(link);
  $('driveStatus').textContent=`已上傳 ${file.name||day} 並轉為 Google Doc。轉換可能改變版面，請開啟檢查。此操作不會同步本機資料。`;
 }catch(e){$('driveStatus').textContent=`${e.kind==='auth'?'授權':e.kind==='network'?'網路':e.kind==='api'?'Drive API':'匯出'}失敗：${e.message}`;if(!hasToken())$('driveAccount').textContent='尚未授權或授權已過期；請重新登入。';}
 finally{monitoringWorking=false;monitoringControls();}
};
// Master append is explicit, copy-first, and uses the SAME GIS client as other App exports.
let checkedMaster=null;
$('masterBuild').textContent=`母表追加核心：${docsAppendInfo.DOCS_APPEND_BUILD||'舊版，請使用下方更新連結'}`;
$('masterUpdate').addEventListener('click',event=>{const reason=updateBlocker();if(reason){event.preventDefault();$('updateCheckStatus').textContent=reason;}});
const MASTER_TARGET_KEY='field-monitoring-master-target',MASTER_JOURNAL_KEY='field-monitoring-master-journal-v1';
try{$('masterDocUrl').value=safeGetLocalStorage()?.getItem(MASTER_TARGET_KEY)||'';}catch{}
function masterReady(){return !!checkedMaster&&$('masterDocUrl').value.trim()===checkedMaster.input&&checkedMaster.tabs.some(t=>(t.id||'')===$('masterTab').value);}
function refreshMasterSelection(){
 const tab=checkedMaster?.tabs.find(t=>(t.id||'')===$('masterTab').value);
 $('masterSelectionStatus').textContent=masterReady()?`已檢查：${checkedMaster.file.name}${checkedMaster.tabs.length>1?`／${tab.title}`:''}`:checkedMaster?'請先選擇母表分頁，再完成設定。':'請先登入、選擇並檢查本月母表。';
}
$('loginMonthMaster').onclick=async()=>{
 if(monitoringWorking||uploadingPhotos||dayTransitioning)return;
 $('masterSetupDialog').showModal();await $('connectDrive').onclick();
};
$('closeMasterSetup').onclick=()=>$('masterSetupDialog').close();
$('finishMasterSetup').onclick=()=>{if(!masterReady()||monitoringWorking||uploadingPhotos||dayTransitioning)return;$('masterSetupDialog').close();$('fillMonTemplate').focus();};
function masterJournal(){const storage=safeGetLocalStorage();if(!storage)throw Error('無法保存本機操作紀錄，為避免重複追加，暫不寫入母檔。');const raw=storage.getItem(MASTER_JOURNAL_KEY);const data=raw?JSON.parse(raw):{};if(!data||Array.isArray(data)||typeof data!=='object')throw Error('操作紀錄異常，請先核對母檔；不要清除網站資料。');return {storage,data};}
function saveMasterJournal(key,entry){const {storage,data}=masterJournal();data[key]=entry;storage.setItem(MASTER_JOURNAL_KEY,JSON.stringify(data));}
$('masterDocUrl').addEventListener('input',()=>{checkedMaster=null;$('masterCheckStatus').textContent='';monitoringControls();});
function masterTitleNotice(){
 if(!masterReady())return '請先選擇追加分頁。';
 const heading=docsAppendInfo.masterHeadingTemplate?.(checkedMaster.document,$('masterTab').value||null);
 return heading?'將沿用母檔三行標題與格式，不另加日期標題。':'未辨識到母檔三行標題，仍使用原本日期標題；請先確認範本。';
}
$('masterTab').addEventListener('change',()=>{try{$('masterCheckStatus').textContent=masterTitleNotice();}catch(e){$('masterCheckStatus').textContent=e.message;}monitoringControls();});
$('switchGoogleAccount').addEventListener('click',()=>{checkedMaster=null;$('masterCheckStatus').textContent='帳號切換後請重新檢查母表。';monitoringControls();});
$('openMaster').onclick=()=>{if(checkedMaster)window.open(`https://docs.google.com/document/d/${encodeURIComponent(checkedMaster.file.id)}/edit`,'_blank','noopener,noreferrer');};
function acceptMasterCheck(result,input,preferred=null){
 checkedMaster={...result,input};$('masterTab').replaceChildren();
 if(result.tabs.length>1){const option=document.createElement('option');option.value='';option.textContent='請選擇要追加的分頁';$('masterTab').append(option);}
 for(const tab of result.tabs){const option=document.createElement('option');option.value=tab.id||'';option.textContent=tab.title;$('masterTab').append(option);}
 if(preferred&&result.tabs.some(t=>t.id===preferred))$('masterTab').value=preferred;
 $('masterTabLabel').hidden=result.tabs.length<=1;try{safeGetLocalStorage()?.setItem(MASTER_TARGET_KEY,input);}catch{}
}
$('checkMaster').onclick=async()=>{
 if(monitoringWorking||uploadingPhotos)return;
 const input=$('masterDocUrl').value.trim();checkedMaster=null;monitoringWorking=true;monitoringControls();
 try{
  $('masterCheckStatus').textContent='正在唯讀檢查格式、編輯權限與分頁…';
  const result=await inspectMaster(input);acceptMasterCheck(result,input);
  $('masterCheckStatus').textContent=`可追加：${result.file.name}。${masterTitleNotice()}尚未修改任何內容。`;
 }catch(e){checkedMaster=null;$('masterCheckStatus').textContent=`檢查失敗：${e.message}（未修改文件）`;}
 finally{monitoringWorking=false;monitoringControls();}
};
$('appendMaster').onclick=async()=>{
 if(monitoringWorking||uploadingPhotos||dayTransitioning||!masterReady())return;
 if(docsAppendInfo.DOCS_APPEND_BUILD!=='date-order-v2'){$('masterStatus').textContent='追加核心仍是舊版，尚未寫入。請使用「更新 App 程式」連結，不要清除網站資料。';return;}
 if(!navigator.locks?.request){$('masterStatus').textContent='此瀏覽器沒有多分頁防重複鎖，暫不追加；當日 Word 與獨立 Google 文件仍可匯出。';return;}
 const target={id:checkedMaster.file.id,name:checkedMaster.file.name,tabId:$('masterTab').value||null,parent:checkedMaster.file.parents?.[0]||null};
 const batch={day:displayedDay(),formData:readMonInputs()};
 let placement,placementLabel,recordDate;
 try{
  recordDate=docsAppendInfo.parseMonitoringDate(batch.formData.date);
  if(batch.day!==$('workDay').value)throw Error('工作日尚未切換完成，請稍候。');
  if(!validDay(batch.day))throw Error('工作日尚未載入，請稍候再操作。');
  refreshStandaloneOptions();
  ({placement,placementLabel}=resolveStandalonePlacement(batch.day,target));
 }catch(e){$('masterStatus').textContent=`尚未寫入：${e.message}`;return;}
 if(!confirm(`依監看日期 ${recordDate} 插入「${target.name}」。\n${recordDate!==batch.day?`注意：目前工作日為 ${batch.day}，照片仍取該工作日；補登前請確認工作日正確。\n`:''}${placementLabel}\n同日已有紀錄時會再詢問是否取代；其餘原有內容不刪除、不覆寫。是否繼續？`))return;
 let masterWriteAttempted=false;
 monitoringWorking=true;monitoringControls();$('driveResult').replaceChildren();
 try{
  await authorize();
  await navigator.locks.request(`field-master-${target.id}-${target.tabId||''}`,{ifAvailable:true},async lock=>{
   if(!lock)throw Error('另一個分頁正在操作這份母檔，請稍後檢查。');
   $('masterStatus').textContent='正在凍結當日表單與照片快照…';
   const {day,docBlob,rowLayout}=await prepareMonitoringDay(batch);
   const digest=await crypto.subtle.digest('SHA-256',await docBlob.arrayBuffer());
   const fingerprint=[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
   const key=`${target.id}:${target.tabId||''}:${day}:${fingerprint}`,{data}=masterJournal(),previous=data[key];
   for(const record of Object.values(data))if(record.masterId===target.id&&(record.tabId||null)===target.tabId&&!['verified','replaced','superseded','source-ready','source-uploading'].includes(record.phase))throw Error('此母檔有未確認完成的操作。請先開啟母檔核對；不自動重試，也不要清除網站資料。');
   if(previous&&!['source-ready','superseded'].includes(previous.phase))throw Error(['verified','replaced'].includes(previous.phase)?'相同內容已完成追加，不會重複加入。':'先前上傳結果未確認，請核對 Drive；不自動重新上傳。');
   const fresh=await inspectMaster(target.id);
   let replace=false;
   if(docsAppendInfo.monitoringRecords(fresh.document,target.tabId).some(r=>r.date===recordDate)){
    if(!confirm(`母檔已有 ${recordDate} 的紀錄。\n\n是否取代？\n新紀錄會先加入並讀回核對；確認無誤後，才刪除該日期的舊紀錄。\n舊紀錄上若有人手動加過內容，也會一併被取代。`))throw Error('已取消取代；母檔未修改。');
    replace=true;
   }
   docsAppendInfo.chronologicalPlacement(fresh.document,target.tabId,recordDate,{replace});
   let sourceId=previous?.sourceId;
   if(previous){
    if(typeof sourceId!=='string'||!sourceId)throw Error('既有來源的操作紀錄不完整，請先核對，不重新上傳。');
    showDailySource(sourceId);
    // The source document that was already created keeps its recorded location (which may now resolve differently) and name;
    // a name typed since then is refused rather than silently ignored: it is never renamed or uploaded again.
    if(previous.sourcePlacement){
     const kept=previous.sourcePlacement.name;
     if(kept!==placement.name&&!kept.startsWith(placement.name+'（'))throw Error('已有保留的來源文件，名稱與本次設定不一致。請先開啟核對並恢復原名稱；不移動、改名或重複上傳。');
     placement=previous.sourcePlacement;
    }
   }else if(!sourceId){
    const saved=readJson(dayDocKey(day));
    // The photo upload step may already have created the identical standalone copy: reuse, never duplicate.
    if(saved?.docId&&saved.fingerprint===fingerprint&&placement.custom&&saved.folderId===placement.folderId){sourceId=saved.docId;placement={...placement,name:saved.name};}
    else if(replace)placement={...placement,name:validateGoogleDocName(`${placement.name}（取代版 ${new Date().toTimeString().slice(0,5).replace(':','')}）`)};
   }
   const journalPlacement=previous?previous.sourcePlacement:placement;
   if(sourceId&&!previous){saveMasterJournal(key,{phase:'source-ready',masterId:target.id,tabId:target.tabId,sourceId,day,fingerprint,sourcePlacement:placement});showDailySource(sourceId);}
   if(!sourceId){
    if(placement.custom)await verifyFolder(placement.folderId);
    saveMasterJournal(key,{phase:'source-uploading',masterId:target.id,tabId:target.tabId,day,fingerprint,sourcePlacement:placement});
    $('masterStatus').textContent=`正在建立獨立文件「${placement.name}」…`;
    sourceId=(await uploadDayDoc(day,docBlob,placement.folderId,{name:placement.name})).id;
    showDailySource(sourceId);
    saveMasterJournal(key,{phase:'source-ready',masterId:target.id,tabId:target.tabId,sourceId,day,fingerprint,sourcePlacement:placement});
   }
   showDailySource(sourceId);
   const result=await appendMonitoringRecord({masterId:target.id,tabId:target.tabId,sourceId,day,recordDate,fingerprint,rowLayout,replace,onProgress:phase=>{$('masterStatus').textContent=`${phase}…請勿關閉頁面。`;},onJournal:entry=>{saveMasterJournal(key,{...entry,...(journalPlacement?{sourcePlacement:journalPlacement}:{})});masterWriteAttempted=true;}});
   if(result.replaced){const {storage,data:all}=masterJournal();for(const [k,v] of Object.entries(all))if(k!==key&&v.masterId===target.id&&(v.tabId||null)===target.tabId&&v.recordDate===recordDate&&v.phase==='verified')all[k]={...v,phase:'superseded'};storage.setItem(MASTER_JOURNAL_KEY,JSON.stringify(all));}
   $('masterStatus').textContent=result.replaced?`已取代監看日期 ${recordDate} 的紀錄（工作日 ${day}）：${result.rows} 列、${result.images} 張照片。新紀錄核對後才刪除舊紀錄；請開啟副本核對版面。`:`已追加監看日期 ${recordDate}（工作日 ${day}）：${result.rows} 列、${result.images} 張照片。原有內容已比對保留；請開啟副本核對版面。`;
  });
 }catch(e){$('masterStatus').textContent=`已停止：${e.message}${masterWriteAttempted?' 如已建立新表格，會保留現況供核對，不刪除、不自動重試。':' 母檔尚未開始寫入，不需刪除任何表格。'}`;}
 finally{monitoringWorking=false;monitoringControls();}
};
$('persist').onclick=()=>run(async()=>{const ok=await navigator.storage?.persist?.();say(ok?'瀏覽器允許持續儲存，仍須備份':'未取得持續儲存保證，請備份');});
run(async()=>{await load();const s=await navigator.storage?.estimate?.();$('storage').textContent=s?`使用約 ${(s.usage/1048576).toFixed(1)} MB / 配額約 ${(s.quota/1048576).toFixed(0)} MB（可能變動）`:'無法取得配額';});
window.addEventListener('storage',e=>{
  for(const day of e.key===null ? [...new Set([displayedDay(),...monDraftManager.getUnsavedDays()])] : e.key?.startsWith(monitoringDraftKey('',currentProject)) ? [e.key.slice(monitoringDraftKey('',currentProject).length)] : []){
    if(!validDay(day))continue;
    if(displayedDay()===day){
      if(!monDraftManager.hasUnsaved(day)){
        monDraftManager.clearCache(day);
        updateMonUI();
      }else{
        monDraftManager.checkExternalChange(day);
        updateMonStatusUI();
      }
    }else if(monDraftManager.hasUnsaved(day))monDraftManager.checkExternalChange(day);
  }
});
// Home-screen access: guidance on iOS; a native prompt only when the browser offers it.
let homeScreenPrompt=null,homeScreenInstalled=false;
const homeScreenMode=window.matchMedia('(display-mode: standalone)');
const homeScreenIOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const homeScreenAndroid=/Android/.test(navigator.userAgent);
const homeScreenEmbedded=/Line\/|\bLINE\b|FBAN|FBAV|Instagram|MicroMessenger/i.test(navigator.userAgent);
function updateHomeScreenUI(){
 const installed=homeScreenInstalled||homeScreenMode.matches||navigator.standalone===true;
 $('homeScreenHelp').hidden=installed;
 $('installHomeScreen').hidden=installed||homeScreenIOS||homeScreenEmbedded||!homeScreenPrompt;
 $('homeScreenInstructions').textContent=homeScreenEmbedded
  ? '請先複製網址，用 iPhone 的 Safari 或 Android 的 Chrome 開啟；不要在 LINE 等內建瀏覽器內加入。'
  :homeScreenIOS
   ? '在 Safari 點「分享」→「加入主畫面」。若有「作為網頁 App 打開」，可開啟後按「加入」。分享按鈕的位置依 iOS 版本不同；網站不能替你按下加入。'
   :homeScreenPrompt
    ? '點下方「安裝至主畫面」，再於瀏覽器的確認視窗選擇安裝。'
    :homeScreenAndroid
     ? '在 Chrome 的 ⋮ 選單選「安裝應用程式」或「加入主畫面」（名稱依版本不同）。沒有安裝按鈕時，也可由這個選單加入捷徑。'
     : '手機請用 Safari／Chrome 開啟此網址，從分享／選單加入主畫面。電腦 Chrome 可使用網址列的安裝圖示或選單中的安裝功能。';
}
window.addEventListener('beforeinstallprompt',event=>{
 event.preventDefault();homeScreenPrompt=event;updateHomeScreenUI();
});
window.addEventListener('appinstalled',()=>{
 homeScreenInstalled=true;homeScreenPrompt=null;updateHomeScreenUI();
 $('homeScreenStatus').textContent='瀏覽器回報已安裝。請從主畫面圖示開啟，並確認原有資料。';
});
homeScreenMode.addEventListener?.('change',updateHomeScreenUI);
$('homeScreenUrl').value=new URL('./',document.baseURI).href;
$('homeScreenHelp').onclick=()=>{updateHomeScreenUI();$('homeScreenStatus').textContent='';$('homeScreenDialog').showModal();};
$('closeHomeScreen').onclick=()=>$('homeScreenDialog').close();
$('homeScreenBackup').onclick=()=>$('backup').click();
$('homeScreenMonitoring').onclick=()=>{$('homeScreenDialog').close();tab('monitoring');if(!isNanke())return;$('exportMonDocx').scrollIntoView({block:'center'});};
$('copyHomeScreenUrl').onclick=async()=>{
 try{
  if(!navigator.clipboard?.writeText)throw Error('clipboard unavailable');
  await navigator.clipboard.writeText($('homeScreenUrl').value);
  $('homeScreenStatus').textContent='網址已複製。';
 }catch{$('homeScreenUrl').focus();$('homeScreenUrl').select();$('homeScreenStatus').textContent='無法自動複製，請長按／選取上方網址手動複製。';}
};
$('installHomeScreen').onclick=async()=>{
 const prompt=homeScreenPrompt;if(!prompt)return;
 homeScreenPrompt=null;$('installHomeScreen').disabled=true;
 try{
  await prompt.prompt();
  const choice=await prompt.userChoice;
  $('homeScreenStatus').textContent=choice?.outcome==='accepted'
   ? '已送出安裝確認；請等待瀏覽器完成，並從主畫面確認圖示與資料。'
   : '未安裝，資料沒有變更；之後仍可從瀏覽器選單加入主畫面。';
 }catch{$('homeScreenStatus').textContent='瀏覽器未能開啟安裝視窗；請從分享／選單加入主畫面。';}
 finally{$('installHomeScreen').disabled=false;updateHomeScreenUI();}
};
updateHomeScreenUI();
// App updates: the service worker downloads and verifies a new build in the background; the user decides when to switch.
let updateRegistration=null,offeredRelease=null,updateDismissed=false,lastUpdateCheck=0;
function updateBlocker(){
 if(monitoringWorking||uploadingPhotos)return '請先等目前的上傳或輸出完成，再更新。';
 if(drillingWorking||drillingPendingSaves)return '請先等鑽探紀錄儲存完成，再更新。';
 if(stream)return '請先關閉相機，再更新。';
 if(busy||pending.length||rotating||exportWorking||shanhuaWorking||nuke1Working)return '請先等照片儲存或 Word 製作完成，再更新。';
 if(editorDirty())return '請先儲存或關閉正在編輯的紀錄集，再更新。';
 return '';
}
async function refreshUpdate({fetchNew=true}={}){
 if(!updateRegistration)return null;
 lastUpdateCheck=Date.now();
 const {current,release}=await checkForUpdate(updateRegistration,navigator.serviceWorker.controller,{fetchNew});
 $('appVersion').textContent=versionLabel(current);
 if(release){offeredRelease=release;$('updateBanner').hidden=updateDismissed;$('dialogUpdateNow').hidden=false;$('headerUpdate').classList.add('has-update');$('headerUpdate').textContent='有新版';}
 return release;
}
function startUpdate(status){const reason=updateBlocker();if(reason){status.textContent=reason;return;}location.href=updatePageUrl(offeredRelease,document.baseURI);}
$('updateNow').onclick=()=>startUpdate($('updateBannerStatus'));
$('dialogUpdateNow').onclick=()=>startUpdate($('updateCheckStatus'));
$('updateLater').onclick=()=>{updateDismissed=true;$('updateBanner').hidden=true;};
$('checkUpdate').onclick=async()=>{
 const status=$('updateCheckStatus');
 if(!updateRegistration){status.textContent='這個瀏覽器還沒準備好離線程式，暫時無法檢查更新；請重新開啟 App 再試。';return;}
 $('checkUpdate').disabled=true;status.textContent='正在檢查更新…';
 try{const release=await refreshUpdate();status.textContent=release?`有新版本 Release ${release}，可以更新。`:'已是最新版。';}
 catch{status.textContent='目前無法連線檢查更新，請有網路時再試。';}
 finally{$('checkUpdate').disabled=false;}
};
// Header button: one tap checks, and goes straight to the update page when a newer build is ready.
$('headerUpdate').onclick=async()=>{
 const button=$('headerUpdate');
 if(!updateRegistration){say('這個瀏覽器還沒準備好離線程式，暫時無法更新；請重新開啟 App 再試。');return;}
 button.disabled=true;
 try{
  if(!offeredRelease)say('正在檢查更新…');
  const release=offeredRelease||await refreshUpdate();
  if(!release){say(`已是最新版（${$('appVersion').textContent}）。`);return;}
  const reason=updateBlocker();if(reason){say(reason);return;}
  location.href=updatePageUrl(release,document.baseURI);
 }catch{say('目前無法連線檢查更新，請有網路時再試。');}
 finally{button.disabled=false;}
};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&dueForCheck(lastUpdateCheck,Date.now()))refreshUpdate().catch(()=>{});});
// Header account button & panel: reads local cache only at startup; never auto-prompts or calls API until user acts.
const mountedGoogleSlots=new WeakSet(),loadingGoogleSlots=new WeakSet();
async function mountAccountGoogleButton(slot,statusEl,retryBtn,{force=false}={}){
 if(!slot||loadingGoogleSlots.has(slot))return;
 if(!force&&mountedGoogleSlots.has(slot)&&slot.childNodes.length)return;
 loadingGoogleSlots.add(slot);
 if(retryBtn)retryBtn.hidden=true;
 if(statusEl&&!statusEl.textContent)statusEl.textContent='正在載入 Google 登入按鈕…';
 try{
  const mounted=await renderSignInButton(slot);
  if(mounted)mountedGoogleSlots.add(slot);
  if(statusEl&&statusEl.textContent==='正在載入 Google 登入按鈕…')statusEl.textContent='';
 }catch(e){
  mountedGoogleSlots.delete(slot);
  if(statusEl)statusEl.textContent=e?.message||'無法載入 Google 登入元件，請檢查網路連線。';
  if(retryBtn)retryBtn.hidden=false;
 }finally{
  loadingGoogleSlots.delete(slot);
 }
}
let lastAccountStatus=null;
function renderAccountUI(state){
 const btn=$('headerAccount'),label=$('headerAccountLabel'),dot=$('headerAccountDot'),panel=$('accountPanel');
 if(!btn||!label||!dot||!panel)return;
 const justSignedIn=state.status==='authenticated'&&lastAccountStatus!==null&&lastAccountStatus!=='authenticated';
 lastAccountStatus=state.status;
 if(justSignedIn&&!panel.hidden){
  panel.hidden=true;
  btn.setAttribute('aria-expanded','false');
 }
 const textLabel=accountButtonLabel(state);
 label.textContent=textLabel;
 btn.classList.toggle('is-signed-in',state.signedIn);
 dot.hidden=!state.needsReauth;
 btn.setAttribute('aria-label',state.signedIn
  ?`帳號：${state.activeOrg?.name||state.account.email}${state.needsReauth?'（需要重新登入）':''}`
  :'帳號登入');
 $('accountSignedOut').hidden=state.signedIn;
 $('accountSignedIn').hidden=!state.signedIn;
 if(!state.signedIn){
  $('accountSignInStatus').textContent=state.error||'';
  if(!panel.hidden)mountAccountGoogleButton($('accountGoogleButton'),$('accountSignInStatus'),$('accountRetryGsi'));
  return;
 }
 $('accountEmail').textContent=state.account.email;
 const orgs=state.account.orgs||[];
 const switchWrap=$('accountOrgSwitchWrap'),select=$('accountOrgSelect');
 if(orgs.length>1){
  switchWrap.hidden=false;
  const currentIds=[...select.options].map(o=>o.value).join('\n');
  const nextIds=orgs.map(o=>o.id).join('\n');
  if(currentIds!==nextIds){
   select.textContent='';
   for(const org of orgs){
    const opt=document.createElement('option');
    opt.value=org.id;opt.textContent=org.name;
    select.append(opt);
   }
  }
  if(state.activeOrgId)select.value=state.activeOrgId;
 }else{
  switchWrap.hidden=true;
 }
 if(!orgs.length||!state.activeOrg){
  $('accountOrgDetails').hidden=true;
  $('accountNoOrg').hidden=false;
 }else{
  $('accountOrgDetails').hidden=false;
  $('accountNoOrg').hidden=true;
  $('accountOrgName').textContent=state.activeOrg.name;
  $('accountOrgRole').textContent=roleLabel(state.activeOrg.role);
  $('accountOrgEntitlement').textContent=formatEntitlement(state.activeOrg.entitlement).text;
 }
 const checkedEl=$('accountCheckedAt');
 checkedEl.classList.toggle('is-offline',state.offline);
 checkedEl.textContent=state.offline
  ?(state.offlineMessage||(state.checkedAtText?`離線，上次確認：${state.checkedAtText}`:'離線，尚無本機確認紀錄。'))
  :(state.checkedAtText?`上次確認：${state.checkedAtText}`:'');
 $('accountReauthBox').hidden=!state.needsReauth;
 if(state.needsReauth){
  $('accountReauthText').textContent=state.error||'登入已過期，需要重新登入。';
  if(!panel.hidden)mountAccountGoogleButton($('accountReauthGoogleButton'),$('accountReauthText'),null);
 }
}
function toggleAccountPanel(open){
 const panel=$('accountPanel'),btn=$('headerAccount');
 if(!panel||!btn)return;
 const next=open===undefined?panel.hidden:open;
 panel.hidden=!next;
 btn.setAttribute('aria-expanded',String(next));
 if(next)renderAccountUI(getAccountState());
}
$('headerAccount')?.addEventListener('click',()=>toggleAccountPanel());
$('closeAccountPanel')?.addEventListener('click',()=>toggleAccountPanel(false));
$('accountRetryGsi')?.addEventListener('click',()=>mountAccountGoogleButton($('accountGoogleButton'),$('accountSignInStatus'),$('accountRetryGsi'),{force:true}));
$('accountOrgSelect')?.addEventListener('change',e=>setActiveOrg(e.target.value));
$('accountRefresh')?.addEventListener('click',async()=>{
 const button=$('accountRefresh');
 button.disabled=true;
 $('accountCheckedAt').textContent='正在重新確認組織與權限…';
 try{await refreshAccount();}
 finally{button.disabled=false;}
});
$('accountSignOut')?.addEventListener('click',()=>{
 mountedGoogleSlots.delete($('accountGoogleButton'));
 mountedGoogleSlots.delete($('accountReauthGoogleButton'));
 $('accountGoogleButton').textContent='';
 $('accountReauthGoogleButton').textContent='';
 signOut();
});
subscribeAccount(renderAccountUI);
renderAccountUI(getAccountState());
if('serviceWorker' in navigator&&isSecureContext)run(async()=>{const registration=await navigator.serviceWorker.register('./sw.js',{scope:'./'});await navigator.serviceWorker.ready;const update=()=>{$('offline').textContent=navigator.serviceWorker.controller?'離線殼已受控制；照片只存 IndexedDB，仍需備份。':'離線殼已安裝，重新載入後確認控制。';refreshUpdate({fetchNew:false}).catch(()=>{});};updateRegistration=registration;registration.addEventListener('updatefound',()=>refreshUpdate({fetchNew:false}).catch(()=>{}));update();navigator.serviceWorker.addEventListener('controllerchange',update);refreshUpdate().catch(()=>{});});
