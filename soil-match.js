// 拍照比土色（試用）：以同一張照片裡的《標準土色帖》色塊當尺，列出最像的 3 格給人點選。純函式，不碰 DOM、不連網。
// 格子一律取自 munsell.js；格位座標 x＝彩度欄索引 0..5、y＝明度 8→0 … 2→6。
import {MUNSELL_PAGES} from './munsell.js';

// 只有這兩頁的格子對照過實體書。
export const SUPPORTED_PAGES=Object.freeze(['2.5Y','5Y']);
// 四個錨點是色塊中心；anchors 陣列一律照這個順序給照片像素座標。
export const ANCHORS=Object.freeze([{label:'8/1',x:0,y:0},{label:'8/8',x:5,y:0},{label:'2/1',x:0,y:6},{label:'6/8',x:5,y:2}].map(Object.freeze));
export const LOG_LIMIT=200;

export class SoilMatchError extends Error{
 constructor(code,message){super(message);this.name='SoilMatchError';this.code=code;}
}
const degenerate=()=>new SoilMatchError('degenerate','四個點的位置不成一頁色卡（太靠近、排成一線或順序反了）');
const outside=()=>new SoilMatchError('outside','取樣範圍超出照片，請讓整頁色卡都在照片裡');

const median=values=>{const s=[...values].sort((a,b)=>a-b),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const SRGB_LINEAR=Float64Array.from({length:256},(_,i)=>{const c=i/255;return c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4;});
const luminance=([r,g,b])=>0.2126*r+0.7152*g+0.0722*b;

// Gaussian elimination with partial pivoting.
function solve(A,b){
 const n=b.length,M=A.map((row,i)=>[...row,b[i]]);
 for(let c=0;c<n;c++){
  let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;
  if(!(Math.abs(M[p][c])>1e-12))throw degenerate();
  [M[c],M[p]]=[M[p],M[c]];
  for(let r=c+1;r<n;r++){const f=M[r][c]/M[c][c];for(let k=c;k<=n;k++)M[r][k]-=f*M[c][k];}
 }
 const x=Array(n).fill(0);
 for(let r=n-1;r>=0;r--){let s=M[r][n];for(let k=r+1;k<n;k++)s-=M[r][k]*x[k];x[r]=s/M[r][r];}
 return x;
}

// Returns map(x,y) from grid position to photo pixel.
export function homography(anchors){
 if(!Array.isArray(anchors)||anchors.length!==4||!anchors.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)))throw degenerate();
 // 8/1 → 8/8 → 6/8 → 2/1 must stay a convex quadrilateral turning the same way as on the page (a photo is never mirrored).
 const ring=[anchors[0],anchors[1],anchors[3],anchors[2]];
 let doubleArea=0;
 ring.forEach((p,i)=>{
  const q=ring[(i+1)%4],r=ring[(i+2)%4],cross=(q.x-p.x)*(r.y-q.y)-(q.y-p.y)*(r.x-q.x);
  if(!(cross>0.1*distance(p,q)*distance(q,r)))throw degenerate();
  doubleArea+=p.x*q.y-q.x*p.y;
 });
 // 20 grid units² at no less than 8 px per column.
 if(doubleArea/2<20*8*8||distance(anchors[0],anchors[1])<5*8)throw degenerate();
 const A=[],b=[];
 ANCHORS.forEach(({x,y},i)=>{
  const {x:X,y:Y}=anchors[i];
  A.push([x,y,1,0,0,0,-X*x,-X*y],[0,0,0,x,y,1,-Y*x,-Y*y]);b.push(X,Y);
 });
 const h=solve(A,b);
 // The horizon must not cross the page (checked half a cell beyond its outer chips).
 for(const x of [-0.5,5.5])for(const y of [-0.5,6.5])if(!(h[6]*x+h[7]*y+1>0.05))throw degenerate();
 return (x,y)=>{const w=h[6]*x+h[7]*y+1;return {x:(h[0]*x+h[1]*y+h[2])/w,y:(h[3]*x+h[4]*y+h[5])/w};};
}

function pageChips(pageId){
 const page=SUPPORTED_PAGES.includes(pageId)&&MUNSELL_PAGES.find(p=>p.id===pageId);
 if(!page)throw new SoilMatchError('unsupported-page',`拍照比色目前只支援 ${SUPPORTED_PAGES.join('、')}`);
 return page.chips.map(c=>({notation:c.notation,name:c.name,value:Number(c.value),chroma:Number(c.column),x:page.columns.indexOf(c.column),y:8-Number(c.value)}));
}

// The sampling square of every chip: physically square in the photo, side about 0.4 of the column pitch.
export function chipQuads(anchors,pageId){
 const chips=pageChips(pageId),map=homography(anchors);
 return chips.map(chip=>{
  const {x,y}=chip,across=distance(map(x-0.5,y),map(x+0.5,y)),down=distance(map(x,y-0.5),map(x,y+0.5));
  const halfX=0.2,halfY=Math.min(0.3,0.2*across/down);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>map(x+i*halfX,y+j*halfY));
  return {...chip,halfX,halfY,corners,map};
 });
}

export const insideImage=(points,width,height)=>points.every(p=>p.x>=0&&p.y>=0&&p.x<=width&&p.y<=height);

const pixel=({data,width,height},x,y)=>{
 const i=(Math.min(height-1,Math.floor(y))*width+Math.min(width-1,Math.floor(x)))*4;
 return [SRGB_LINEAR[data[i]],SRGB_LINEAR[data[i+1]],SRGB_LINEAR[data[i+2]]];
};
const channelMedian=samples=>[0,1,2].map(k=>median(samples.map(s=>s[k])));

export function sampleChips(image,anchors,pageId){
 const quads=chipQuads(anchors,pageId),N=15;
 return quads.map(({notation,name,value,chroma,x,y,halfX,halfY,corners,map})=>{
  if(!insideImage(corners,image.width,image.height))throw outside();
  const samples=[];
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){
   const p=map(x+halfX*((2*i+1)/N-1),y+halfY*((2*j+1)/N-1));
   samples.push(pixel(image,p.x,p.y));
  }
  return {notation,name,value,chroma,rgb:channelMedian(samples)};
 });
}

// About 0.35 of the column pitch, from the two anchors on the value-8 row.
export const soilRadius=anchors=>0.35*distance(anchors[0],anchors[1])/5;

export const SOIL_EDGE_MESSAGE='點離照片邊緣太近，請點中間一點';
const soilSpot=radius=>Math.max(2,radius);
// The whole circle has to be in the photo: a clipped one would quietly sample a different spot.
export const soilSpotInside=(point,radius,width,height)=>{const r=soilSpot(radius);return radius>0&&point.x>=r&&point.y>=r&&point.x<=width-r&&point.y<=height-r;};

export function sampleSoil(image,point,radius){
 if(!soilSpotInside(point,radius,image.width,image.height))throw new SoilMatchError('outside',SOIL_EDGE_MESSAGE);
 const r=soilSpot(radius),step=Math.max(1,Math.floor(r/40)),samples=[];
 for(let y=Math.max(0,Math.floor(point.y-r));y<=Math.min(image.height-1,Math.ceil(point.y+r));y+=step)
  for(let x=Math.max(0,Math.floor(point.x-r));x<=Math.min(image.width-1,Math.ceil(point.x+r));x+=step)
   if(Math.hypot(x+0.5-point.x,y+0.5-point.y)<=r)samples.push(pixel(image,x,y));
 // Keep only the middle 35–65% by brightness: drops shadows in cracks and glints on dry grains.
 // On the 2026-12-16 photos: eye answer in the top 3 for 8/15 (was 7/15), first for 6/15 (was 7/15); a lit-and-shaded spot no longer reads light.
 samples.sort((a,b)=>luminance(a)-luminance(b));
 return channelMedian(samples.slice(Math.floor(samples.length*0.35),Math.ceil(samples.length*0.65)));
}

export function linearToLab([r,g,b]){
 const f=t=>t>216/24389?Math.cbrt(t):(24389/27*t+16)/116;
 const fx=f((0.4124564*r+0.3575761*g+0.1804375*b)/0.95047),fy=f(0.2126729*r+0.7151522*g+0.0721750*b),fz=f((0.0193339*r+0.1191920*g+0.9503041*b)/1.08883);
 return [116*fy-16,500*(fx-fy),200*(fy-fz)];
}
export const linearToHex=rgb=>'#'+rgb.map(v=>{const c=Math.min(1,Math.max(0,v)),g=c<=0.0031308?12.92*c:1.055*c**(1/2.4)-0.055;return Math.round(g*255).toString(16).padStart(2,'0');}).join('');

const features=([L,a,b])=>{const l=L/50,p=a/50,q=b/50;return [1,l,p,q,l*l,q*q,l*q];};
// Iteratively reweighted least squares: a chip with glare ends up with little weight.
function robustFit(X,y){
 let w=y.map(()=>1),beta;
 for(let round=0;round<20;round++){
  const n=X[0].length,A=Array.from({length:n},()=>Array(n).fill(0)),b=Array(n).fill(0);
  X.forEach((row,i)=>{for(let j=0;j<n;j++){b[j]+=w[i]*row[j]*y[i];for(let k=0;k<n;k++)A[j][k]+=w[i]*row[j]*row[k];}});
  for(let j=0;j<n;j++)A[j][j]+=1e-9;
  beta=solve(A,b);
  w=X.map((row,i)=>Math.min(1,0.4/Math.max(Math.abs(y[i]-dot(row,beta)),1e-9)));
 }
 return beta;
}

export function matchSoil(chips,soil){
 const lab=linearToLab(soil),labs=chips.map(c=>linearToLab(c.rgb)),X=labs.map(features);
 const top=chips.map((c,i)=>({notation:c.notation,name:c.name,deltaE:Math.hypot(...labs[i].map((v,k)=>v-lab[k]))})).sort((a,b)=>a.deltaE-b.deltaE).slice(0,3);
 const valueFit=robustFit(X,chips.map(c=>c.value)),chromaFit=robustFit(X,chips.map(c=>c.chroma)),f=features(lab);
 const darkening=chroma=>chips.filter(c=>c.chroma===chroma&&c.value>=3&&c.value<=8).sort((a,b)=>b.value-a.value).every((c,i,column)=>!i||luminance(c.rgb)<luminance(column[i-1].rgb));
 const residual=median(chips.map((c,i)=>Math.abs(c.value-dot(X[i],valueFit))));
 return {top,estimate:{value:dot(f,valueFit),chroma:dot(f,chromaFit)},quality:darkening(1)&&darkening(2)&&residual<=0.5?'ok':'check'};
}

// 試用紀錄：只有這些欄位。呼叫端多給的任何東西（照片、案名、孔號、GPS…）都不會進來。
const round=(v,digits)=>Math.round(v*10**digits)/10**digits;
export function logEntry({time,page,lab,estimate,top,eye,chosen,seconds,source,quality}){
 return {
  time,page,
  lab:{L:round(lab[0],2),a:round(lab[1],2),b:round(lab[2],2)},
  estimate:{value:round(estimate.value,2),chroma:round(estimate.chroma,2)},
  top:top.map(t=>({notation:t.notation,deltaE:round(t.deltaE,2)})),
  eye:eye??null,chosen,seconds:round(seconds,1),source,quality
 };
}
export const appendLog=(log,entry)=>[...log,entry].slice(-LOG_LIMIT);
export function parseLog(raw){
 try{const log=JSON.parse(raw||'[]');return Array.isArray(log)?log.filter(e=>e&&typeof e==='object'&&Array.isArray(e.top)):[];}catch{return [];}
}
export function logStats(log){
 const answered=log.filter(e=>e.eye);
 return {total:log.length,answered:answered.length,hits:answered.filter(e=>e.top.some(t=>t.notation===e.eye)).length};
}
