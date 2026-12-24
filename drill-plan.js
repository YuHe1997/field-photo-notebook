// Planned drilling points (孔位) imported from a CSV. Pure: no DOM, no storage, no sensors.
// Coordinates are TWD97 TM2 zone 121, in metres, exactly as the GIS export gives them.
export class PlanError extends Error{constructor(message){super(message);this.name='PlanError';}}
const fail=message=>{throw new PlanError(message);};
const MAX_POINTS=5000;
// Main-island TWD97 ranges do not overlap, so a value says by itself whether it is the easting or the northing.
const isX=n=>n>=100000&&n<=400000,isY=n=>n>=2400000&&n<=2850000;
// Hole numbers match whatever the case or zero padding: a001 = A001 = A1.
export const holeKey=no=>String(no??'').normalize('NFKC').trim().toUpperCase().replace(/\d+/g,d=>d.replace(/^0+(?=\d)/,''));

function csvRows(text){
 const rows=[];let row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];
  if(quoted){if(c!=='"')cell+=c;else if(text[i+1]==='"'){cell+='"';i++;}else quoted=false;}
  else if(c==='"'&&!cell)quoted=true;
  else if(c===','||c==='\t'||c===';'){row.push(cell.trim());cell='';}
  else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell.trim());rows.push(row);row=[];cell='';}
  else cell+=c;}
 row.push(cell.trim());rows.push(row);return rows;
}
const numberOf=s=>/^\d+(\.\d+)?$/.test(s)?Number(s):NaN;
// Optional columns, found by header only: 孔口海拔 (surveyed ground, m)、目標海拔 (m)、建議深度 (cm, used until the ground is surveyed).
// 狀態 and 打點 carry someone else's progress; they are kept as small numbers so a stored plan stays a list of numbers.
const EXTRA=[['elevation',/孔口海拔/],['target',/目標海拔/],['depth',/建議深度/],['progress',/^(狀態|進度)$/],['located',/^打點$/]];
const WORDS={progress:{未鑽:0,鑽探中:1,完成:2},located:{未打點:0,已打點:1}};
const STATES=['todo','drilling','done'],STATE_WORDS=Object.keys(WORDS.progress);
// Column order is free. The hole number is the 「孔號／編號」 column when a header names one, otherwise the first other filled cell.
export function parsePlan(text){
 if(typeof text!=='string'||text.startsWith('PK')||text.includes('\u0000'))fail('這不是 CSV 檔。Excel 請先另存成 CSV；kmz 不能直接匯入');
 const points=[],seen=new Map();let noColumn=-1,extra=[];
 for(const [i,row] of csvRows(text.replace(/^\uFEFF/,'')).entries()){
  if(row.every(c=>!c))continue;
  const values=row.map(numberOf),xi=values.findIndex(isX),yi=values.findIndex(isY),line=`第 ${i+1} 列`;
  if(xi<0||yi<0){if(points.length||noColumn>=0||values.some(Number.isFinite))fail(`${line}讀不到座標；需要 TWD97 的東距與北距（公尺）`);noColumn=row.findIndex(c=>/孔號|孔位|編號|hole/i.test(c));extra=EXTRA.map(([key,name])=>[key,row.findIndex(c=>name.test(c))]).filter(([,j])=>j>=0);continue;}
  const no=noColumn>=0?row[noColumn]:row.find((c,j)=>c&&j!==xi&&j!==yi);
  if(!no)fail(`${line}沒有孔號`);if(no.length>20)fail(`${line}的孔號太長`);
  const key=holeKey(no);if(seen.has(key))fail(`${line}的孔號 ${no} 和 ${seen.get(key)} 重複`);seen.set(key,no);
  const point={no,x:values[xi],y:values[yi]};
  for(const [name,j] of extra)if(WORDS[name]){const v=WORDS[name][row[j]];if(v||name==='located'&&v===0)point[name]=v;}else if(row[j]){if(!Number.isFinite(values[j]))fail(`${line}的${{elevation:'孔口海拔',target:'目標海拔',depth:'建議深度'}[name]}不是數字`);point[name]=values[j];}
  points.push(point);if(points.length>MAX_POINTS)fail(`孔位超過 ${MAX_POINTS} 個`);
 }
 return points.length?points:fail('檔案裡沒有孔位');
}
export const storePlan=({name,importedAt,points})=>JSON.stringify({version:1,name,importedAt,points:points.map(p=>EXTRA.some(([key])=>p[key]!==undefined)?[p.no,p.x,p.y,...EXTRA.map(([key])=>p[key]??null)]:[p.no,p.x,p.y])});
// Anything unreadable is no plan: the CSV can be imported again.
export function readPlan(json){
 try{
  const d=JSON.parse(json),points=d.points.map(([no,x,y,...more])=>({no,x,y,...Object.fromEntries(EXTRA.map(([key],i)=>[key,more[i]]).filter(([,v])=>Number.isFinite(v)))}));
  return d.version===1&&typeof d.name==='string'&&Number.isFinite(d.importedAt)&&points.length&&points.every(p=>typeof p.no==='string'&&p.no&&isX(p.x)&&isY(p.y))?{name:d.name,importedAt:d.importedAt,points}:null;
 }catch{return null;}
}

// A scan of the whole GNSS screen, sorted into its fields. The easting and northing tell themselves apart by size; the height only
// when a single other decimal of 2 or more is left (accuracies are smaller; a pole height or a second height makes it a guess, so none).
// null: nothing to sort (one number, no coordinate, or two candidates for one).
export function splitGnssScan(raw){
 const numbers=(String(raw??'').normalize('NFKC').replace(/(\d),(?=\d{3})/g,'$1').match(/\d+(?:\.\d+)?/g)??[]);
 const east=numbers.filter(n=>isX(+n)),north=numbers.filter(n=>isY(+n));
 if(numbers.length<2||east.length>1||north.length>1||!east.length&&!north.length)return null;
 const height=numbers.filter(n=>n.includes('.')&&+n>=2&&!isX(+n)&&!isY(+n));
 return {easting:east[0]??'',northing:north[0]??'',gnss:height.length===1?height[0]:''};
}
// The surveyed point of a hole, or null until both numbers are plausible TWD97 metres.
export function gnssPoint({easting,northing}){
 const x=numberOf(String(easting??'').normalize('NFKC').trim()),y=numberOf(String(northing??'').normalize('NFKC').trim());
 return isX(x)&&isY(y)?{x,y}:null;
}
// The height read off the GNSS screen, typed or scanned (「H:28.621m」 is fine). Ground here is far below the geoid undulation,
// so a value above it is an ellipsoidal height and gets it subtracted; a smaller one already is the elevation. Two numbers: no guess.
export function readGnssHeight(raw,geoidM){
 const numbers=String(raw??'').normalize('NFKC').match(/-?\d+(?:\.\d+)?/g);
 if(numbers?.length!==1)return null;
 const value=Number(numbers[0]),ellipsoidal=Number.isFinite(geoidM)&&value>geoidM;
 return {value,ellipsoidal,elevation:Math.round((ellipsoidal?value-geoidM:value)*1000)/1000};
}
// A few holes go deeper than the rest (12-24: finds near A187 lay below the usual target). The project's own list wins over an already
// imported plan that still carries the old target, but never makes a hole shallower; the cautious depth grows by the same difference.
export function aimFor(point,no,{targetM,holeTargets}={}){
 const key=holeKey(no),deeper=key?Object.entries(holeTargets??{}).find(([name])=>holeKey(name)===key)?.[1]:undefined,now=point?.target??targetM;
 if(deeper===undefined||now<=deeper)return point;
 return {...point,target:deeper,...Number.isFinite(point?.depth)&&Number.isFinite(now)?{depth:point.depth+Math.round((now-deeper)*100)}:{}};
}
// How deep to drill: down to the target elevation, to the millimetre; the boss rounds it himself (12-22). The elevation typed on the hole wins over
// the plan's; with neither, the plan's own cautious depth. An impossible depth is a wrong elevation (GNSS ellipsoidal height reads about 20 m high here).
// An older plan without a target column, or a hole that is not on the plan, uses the project's own target.
export function drillDepth(point,typed='',projectTarget){
 point??={};const target=point.target??projectTarget;
 const entered=String(typed??'').normalize('NFKC').trim(),value=entered?Number(entered):point.elevation;
 if(entered||value!==undefined){
  if(!Number.isFinite(target))return null;
  const cm=Math.round((value-target)*1000)/10;
  return cm>0&&cm<=500?{cm,surveyed:true}:{cm:null,surveyed:true};
 }
 return Number.isFinite(point.depth)?{cm:point.depth,surveyed:false}:null;
}

// WGS84 → TWD97 TM2 (central meridian 121°, GRS80). The two datums agree far closer than a phone fix does.
export function toTwd97({latitude,longitude}){
 const rad=Math.PI/180,a=6378137,f=1/298.257222101,k=.9999,e2=f*(2-f),ep=e2/(1-e2),p=latitude*rad,c=Math.cos(p),A=(longitude-121)*rad*c;
 const N=a/Math.sqrt(1-e2*Math.sin(p)**2),T=Math.tan(p)**2,C=ep*c*c;
 const M=a*((1-e2/4-3*e2**2/64-5*e2**3/256)*p-(3*e2/8+3*e2**2/32+45*e2**3/1024)*Math.sin(2*p)+(15*e2**2/256+45*e2**3/1024)*Math.sin(4*p)-35*e2**3/3072*Math.sin(6*p));
 return {x:250000+k*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep)*A**5/120),y:k*(M+N*Math.tan(p)*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep)*A**6/720))};
}
export const distanceTo=(from,to)=>Math.hypot(to.x-from.x,to.y-from.y);
const COMPASS=['北','東北','東','東南','南','西南','西','西北'];
export const directionTo=(from,to)=>COMPASS[Math.round(((Math.atan2(to.x-from.x,to.y-from.y)*180/Math.PI+360)%360)/45)%8];
// 一孔在哪裡：GNSS 打點最準，其次孔位表上同孔號的點，再其次照片的手機定位（photoAt 給經緯度）；都沒有就是 null。
export const planByNo=points=>new Map((points??[]).map(p=>[holeKey(p.no),p]));
export function holeSpot(hole,planned,photoAt=()=>null){
 const at=gnssPoint(hole)??planned.get(holeKey(hole.holeNo));if(at)return {x:at.x,y:at.y};
 const photo=photoAt(hole);return photo?toTwd97(photo):null;
}
export const nearestPoint=(points,at)=>points.reduce((best,p)=>!best||distanceTo(at,p)<distanceTo(at,best)?p:best,null);

// Each planned point with the hole record that carries its number. This phone's own record wins over the progress the CSV brought. Two records with one number: the finished one, then the latest.
export function planStatus(points,holes){
 const byKey=new Map(),rank=h=>(h.status==='done'?1e15:0)+h.updatedAt;
 for(const h of holes){const key=holeKey(h.holeNo),old=byKey.get(key);if(key&&(!old||rank(h)>rank(old)))byKey.set(key,h);}
 return points.map(p=>{const hole=byKey.get(holeKey(p.no))??null;return {...p,hole,state:hole?hole.status:STATES[p.progress]??'todo'};});
}
export const planCounts=points=>({total:points.length,done:points.filter(p=>p.state==='done').length,drilling:points.filter(p=>p.state==='drilling').length,todo:points.filter(p=>p.state==='todo').length});
// 打點 is finished when the hole record has both coordinates and a height, or the imported plan already carries a surveyed elevation or says 已打點.
export const isSurveyed=(hole,point)=>!!(hole&&gnssPoint(hole)&&hole.elevation)||Number.isFinite(point?.elevation)||point?.located===1;
export const PLAN_FILTERS={
 all:()=>true,
 missing:p=>!isSurveyed(p.hole,p)&&(!!p.hole||p.located===0&&(p.state==='drilling'||p.state==='done')),
 day:(p,day)=>p.hole?.workDay===day,
 surveyed:p=>isSurveyed(p.hole,p),
 todo:p=>p.state==='todo'
};
// The plan with everyone's progress as this phone knows it (planStatus points), for a colleague to import or to open in GIS. The planned
// coordinates come first: parsePlan takes the first easting and northing of a row. Target and depth travel along so nothing is lost.
export function progressCsv(points,{dateOf=()=>'',depthOf=()=>''}={}){
 const cell=v=>{const s=String(v??'');return /[",\r\n]/.test(s)?`"${s.replaceAll('"','""')}"`:s;};
 const rows=[['孔號','東距E','北距N','狀態','打點','實測東距E','實測北距N','孔口海拔m','目標海拔m','建議深度cm','鑽探日期','鑽探深度cm'],...points.map(p=>{
  const at=p.hole&&gnssPoint(p.hole),own=numberOf(String(p.hole?.elevation??'').normalize('NFKC').trim());
  return [p.no,p.x,p.y,STATE_WORDS[STATES.indexOf(p.state)]??'未鑽',isSurveyed(p.hole,p)?'已打點':PLAN_FILTERS.missing(p)||p.state==='todo'||p.state==='claimed'?'未打點':'',at?.x,at?.y,Number.isFinite(own)?own:p.elevation,p.target,p.depth,p.hole?dateOf(p.hole):'',p.hole?depthOf(p.hole):''];
 })];
 return '\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n')+'\r\n';
}
// Hole records whose number is not on the plan: the map cannot show them, so a list has to.
export function holesOffPlan(points,holes){const known=new Set(points.map(p=>holeKey(p.no)));return holes.filter(h=>!known.has(holeKey(h.holeNo)));}
// An exact number wins; otherwise digits alone find the hole when only one ends in that number (12 → A012).
export function findPoint(points,query){
 const key=holeKey(query);if(!key)return null;
 const exact=points.find(p=>holeKey(p.no)===key);if(exact||!/^\d+$/.test(key))return exact??null;
 const ending=points.filter(p=>/(\d+)$/.exec(holeKey(p.no))?.[1]===key);return ending.length===1?ending[0]:null;
}

// ── 找孔箭頭 ──
// Degrees clockwise from grid north to the target (TWD97 grid north is within a fraction of a degree of true north here).
export const bearingTo=(from,to)=>(Math.atan2(to.x-from.x,to.y-from.y)*180/Math.PI+360)%360;
const wrap=d=>((d%360)+360)%360;
// Which way the top of the screen points. iOS gives webkitCompassHeading; Android gives an absolute alpha
// (counter-clockwise), and the top edge's horizontal heading is 360-alpha while the phone leans back less than upright.
// In landscape the screen's top is a side edge: add the screen angle. A relative (non-absolute) alpha is no compass.
export function screenHeading({webkitCompassHeading,alpha,beta,absolute},screenAngle=0){
 const turn=Number.isFinite(screenAngle)?screenAngle:0;
 if(Number.isFinite(webkitCompassHeading)&&webkitCompassHeading>=0)return wrap(webkitCompassHeading+turn);
 if(absolute===true&&Number.isFinite(alpha)&&(!Number.isFinite(beta)||Math.abs(beta)<90))return wrap(360-alpha+turn);
 return null;
}
// Eases toward a new reading the short way round, so 359° → 1° does not spin the arrow.
export const smoothHeading=(previous,next,weight=.25)=>previous===null?next:wrap(previous+(((next-previous+540)%360)-180)*weight);
// -180…180: negative turns left.
export const turnAngle=(bearing,heading)=>((bearing-heading+540)%360)-180;
export function turnText(angle){
 const a=Math.abs(angle),side=angle<0?'左':'右';
 return a<=15?'正前方':a<=60?`前方偏${side}`:a<=120?`${side}手邊`:a<=165?`後方偏${side}`:'正後方';
}
// Close enough that the phone cannot tell you more: the stake on site decides.
export const arrived=(distanceM,accuracyM)=>distanceM<=Math.max(3,Math.min(accuracyM,10));
