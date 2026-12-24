import {validDay,workDayOf} from './core.js';
export const DEFAULT_PROJECT='nanke-chiayi-2';
// Picker order; a kind with no project stays out of the picker. tabs = the bottom tabs the kind shows, first = where it lands (default DEFAULT_TABS).
export const DEFAULT_TABS=Object.freeze(['camera','photos','groups','monitoring']);
export const ALL_TABS=Object.freeze([...DEFAULT_TABS,'holes','specimen']);
export const PROJECT_KINDS=Object.freeze([
 Object.freeze({id:'drilling',label:'鑽探',tabs:Object.freeze(['monitoring','holes'])}),
 Object.freeze({id:'monitoring',label:'監看'}),
 Object.freeze({id:'excavation',label:'發掘'})
]);
// monitoringFormat names a form family, not one project: 'shanhua' = 監看紀錄表 (善化、關廟), 'nuke1' = 監看工作日誌 1–15 項 (核一、北港).
// Per-project wording, defaults and Word layout live in shanhua-form.js RECORD_SHEETS and nuke1-form.js JOURNALS.
export const PROJECTS=Object.freeze([
 Object.freeze({id:DEFAULT_PROJECT,name:'南部科學園區嘉義園區二期考古遺址監看計畫',shortName:'南科嘉義二期',areaReference:true,monitoringFormat:'nanke',kind:'monitoring',specimenSheet:'1nLztjmYtdHb9-AxR7V_m_6JjdMpiyztUoR06EQXuJRc',specimenPhotoFolder:'1TK-cW7-jqBM61sLPB4gzA8NwpiC0ynvT',photoRoot:Object.freeze({id:'1U5pD85cyxKQT8E9SKwRH7CVmjI2VTIHU',name:'監看記錄',month:'cn'})}),
 Object.freeze({id:'shanhua-1350pscp',name:'臺南市善化區光復路至文昌路1350PSCP汰換管線工程施工監看計畫',shortName:'善化 1350PSCP 汰換管線',areaReference:false,monitoringFormat:'shanhua',kind:'monitoring'}),
 Object.freeze({id:'nuke1-monitoring',name:'核能一廠三號低放射性廢棄物貯存庫暨土石方暫置場興建工程',shortName:'核一監看案',areaReference:false,monitoringFormat:'nuke1',kind:'monitoring',photoRoot:Object.freeze({id:'1k7fID0-oxtf6l7rBM0lW9kkfqcouq0iQ',name:'07_監看紀錄',month:'ym'})}),
 Object.freeze({id:'beigang-monitoring',name:'北港共融環境改善整體計畫一期工程',shortName:'北港監看',areaReference:false,monitoringFormat:'nuke1',kind:'monitoring'}),
 Object.freeze({id:'guanmiao-monitoring',name:'台19甲線47K+350~50K+800（新樁號49K+482~52K+934）拓寬工程施工期間文化資產監看計畫',shortName:'關廟台19甲監看',areaReference:false,monitoringFormat:'shanhua',kind:'monitoring'}),
 Object.freeze({id:'nanke-chiayi-2-drilling',name:'南部科學園區嘉義園區二期考古鑽探',shortName:'南科嘉義二期鑽探',areaReference:true,monitoringFormat:'drilling',kind:'drilling',geoidM:20.19,targetM:6.3,holeTargets:Object.freeze({A185:6.2,A206:6.2,A207:6.2,A226:6.2,A227:6.2,A228:6.2}),boardHead:Object.freeze(['CY2','AUGER'])})
]);
export const projectsOfKind=kind=>PROJECTS.filter(p=>p.kind===kind);
// Unknown identifiers fail closed to the legacy project, never to Shanhua.
export const projectOf=record=>PROJECTS.some(p=>p.id===record?.projectId)?record.projectId:DEFAULT_PROJECT;
export const projectInfo=id=>PROJECTS.find(p=>p.id===id)||PROJECTS[0];
// 有標本清冊的案子（南科監看）在監看表單右邊多一個「標本」分頁。
export const projectTabs=id=>{const tabs=PROJECT_KINDS.find(k=>k.id===projectInfo(id).kind)?.tabs??DEFAULT_TABS;return projectInfo(id).specimenSheet?[...tabs,'specimen']:tabs;};
export const usesGroups=id=>projectTabs(id).includes('groups');
export const projectKey=(base,id=DEFAULT_PROJECT)=>id===DEFAULT_PROJECT?base:`${base}-${projectOf({projectId:id})}`;
export const counterKey=id=>projectKey('field-photo-notebook-number-counters',id);
export const daysKey=id=>projectKey('field-photo-notebook-work-days',id);
export const monitoringDraftKey=(day,id=DEFAULT_PROJECT)=>id===DEFAULT_PROJECT?`field-mon-form-${day}`:`field-mon-form-${projectOf({projectId:id})}-${day}`;
export function readCounters(storage,id=DEFAULT_PROJECT){try{const data=JSON.parse(storage.getItem(counterKey(id))||'{}');return Object.fromEntries(Object.entries(data).filter(([d,n])=>validDay(d)&&Number.isSafeInteger(n)&&n>0));}catch{return {};}}
export function mergeProjectCounters(storage,incoming,id=DEFAULT_PROJECT){const out=readCounters(storage,id);for(const [d,n] of Object.entries(incoming??{}))if(validDay(d)&&Number.isSafeInteger(n)&&n>0)out[d]=Math.max(out[d]||0,n);storage.setItem(counterKey(id),JSON.stringify(out));return out;}
export function countersForRecords(storage,records,id=DEFAULT_PROJECT){const out=readCounters(storage,id);for(const p of records)if(projectOf(p)===id&&Number.isSafeInteger(p.photoNumber)&&p.photoNumber>0){const d=workDayOf(p);out[d]=Math.max(out[d]||0,p.photoNumber);}return out;}
export const numberIdentity=p=>`${projectOf(p)}:${workDayOf(p)}:${p.photoNumber}`;
export const backupRecord=p=>({...p,projectId:projectOf(p)});
export function restoreProjectRecords(manifest){const photos=manifest.photos.map(backupRecord),groups=manifest.groups.map(backupRecord);const numbers=new Set();for(const p of photos)if(p.photoNumber){const key=numberIdentity(p);if(numbers.has(key))throw Error('專案工作日照片編號重複');numbers.add(key);}const byId=new Map(photos.map(p=>[p.id,p]));for(const g of groups)if(g.photoIds.some(id=>byId.has(id)&&projectOf(byId.get(id))!==projectOf(g)))throw Error('紀錄集不可跨專案');return {photos,groups};}
