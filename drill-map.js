// Canvas map of the planned drilling points: north is up, one scale both ways, no base map and no network.
// At the starting zoom one finger still scrolls the page; once zoomed in, one finger moves the map.
import {distanceTo} from './drill-plan.js';
const TAP_RADIUS=26,MOVE_SLOP=8,MAX_ZOOM=16,PAD=22;
const LOOK={done:['#1a4a3c','#1a4a3c'],drilling:['#f2b134','#5e3b06'],todo:['#fffdf8','#675e4d'],claimed:['#cfe0f7','#1e62d0']};
export function createDrillMap(canvas,{onPick}){
 let points=[],selected=null,me=null,heading=null,frame=0,target=null,zoom=1,centre=null,box=null;
 const pointers=new Map();let moved=false,pinch=null;
 const size=()=>({w:canvas.clientWidth,h:canvas.clientHeight});
 function scale(){const {w,h}=size();return Math.min((w-PAD*2)/Math.max(box.w,1),(h-PAD*2)/Math.max(box.h,1))*zoom;}
 const toScreen=p=>{const {w,h}=size(),s=scale();return [w/2+(p.x-centre.x)*s,h/2-(p.y-centre.y)*s];};
 const toGround=(sx,sy)=>{const {w,h}=size(),s=scale();return {x:centre.x+(sx-w/2)/s,y:centre.y-(sy-h/2)/s};};
 function clamp(){
  if(zoom<=1.001){zoom=1;centre={x:box.x+box.w/2,y:box.y+box.h/2};}
  else centre={x:Math.min(box.x+box.w,Math.max(box.x,centre.x)),y:Math.min(box.y+box.h,Math.max(box.y,centre.y))};
  canvas.style.touchAction=zoom>1?'none':'pan-y';
 }
 function zoomAt(factor,sx,sy){const before=toGround(sx,sy);zoom=Math.min(MAX_ZOOM,Math.max(1,zoom*factor));const after=toGround(sx,sy);centre={x:centre.x+before.x-after.x,y:centre.y+before.y-after.y};clamp();draw();}
 function draw(){
  const {w,h}=size();if(!w||!h||!box)return;
  const ratio=window.devicePixelRatio||1;canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  const g=canvas.getContext('2d');g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,w,h);
  const s=scale(),r=Math.min(10,Math.max(3.5,3.5*Math.sqrt(zoom))),labels=points.length<2||spacing*s>=36;
  g.textAlign='center';g.textBaseline='top';g.font='600 12px system-ui, sans-serif';
  for(const p of points){const [x,y]=toScreen(p);if(x<-40||y<-40||x>w+40||y>h+40)continue;
   if(p.dim&&p.no!==selected){g.beginPath();g.arc(x,y,2,0,7);g.fillStyle='#cfc7b6';g.fill();continue;}
   const [fill,line]=LOOK[p.state];g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=fill;g.fill();g.lineWidth=1.5;g.strokeStyle=line;g.stroke();
   if(p.missing){g.beginPath();g.arc(x+r*.8,y-r*.8,Math.max(3.5,r*.5),0,7);g.fillStyle='#d3261a';g.fill();g.lineWidth=1.5;g.strokeStyle='#fffdf8';g.stroke();}
   if(labels){g.fillStyle='#231f18';g.fillText(p.no,x,y+r+(p.no===selected?9:3));}}
  const goal=me&&points.find(p=>p.no===target);
  if(goal){const [x,y]=toScreen(me),[tx,ty]=toScreen(goal);g.setLineDash([7,6]);g.lineWidth=2.5;g.strokeStyle='#1e62d0';g.beginPath();g.moveTo(x,y);g.lineTo(tx,ty);g.stroke();g.setLineDash([]);}
  if(me){const [x,y]=toScreen(me);g.beginPath();g.arc(x,y,Math.max(8,me.accuracyM*s),0,7);g.fillStyle='rgba(30,98,208,.16)';g.fill();if(heading!==null)beam(g,x,y);g.beginPath();g.arc(x,y,heading===null?7:9,0,7);g.fillStyle='#1e62d0';g.fill();g.lineWidth=2.5;g.strokeStyle='#fff';g.stroke();}
  const at=points.find(p=>p.no===selected);
  if(at){const [x,y]=toScreen(at);g.beginPath();g.arc(x,y,r+5,0,7);g.lineWidth=3;g.strokeStyle='#b3261e';g.stroke();if(!labels){g.font='700 15px system-ui, sans-serif';g.lineWidth=4;g.strokeStyle='#fffdf8';const ty=y>40?y-r-24:y+r+8,tx=Math.min(w-24,Math.max(24,x));g.strokeText(at.no,tx,ty);g.fillStyle='#231f18';g.fillText(at.no,tx,ty);}}
  const bar=[5,10,20,50,100,200,500,1000,2000,5000].filter(m=>m*s<=w/3).at(-1);
  if(bar){g.fillStyle='rgba(255,253,248,.85)';g.fillRect(6,h-28,bar*s+16,24);g.fillStyle=g.strokeStyle='#231f18';g.lineWidth=2;g.beginPath();g.moveTo(14,h-8);g.lineTo(14+bar*s,h-8);g.stroke();g.font='600 12px system-ui, sans-serif';g.textAlign='left';g.fillText(bar+' 公尺',14,h-25);}
 }
 // Where the phone faces: a fan from the blue dot, clockwise from north, fading outward.
 function beam(g,x,y){
  const length=84,half=.5,up=heading*Math.PI/180-Math.PI/2,fade=g.createRadialGradient(x,y,6,x,y,length);
  fade.addColorStop(0,'rgba(30,98,208,.75)');fade.addColorStop(1,'rgba(30,98,208,.08)');
  g.beginPath();g.moveTo(x,y);g.arc(x,y,length,up-half,up+half);g.closePath();g.fillStyle=fade;g.fill();
 }
 let spacing=0;
 function nearestGap(list){let gap=Infinity;for(const p of list.slice(0,40))for(const q of list)if(q!==p)gap=Math.min(gap,distanceTo(p,q));return Number.isFinite(gap)?gap:0;}
 const local=e=>{const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];};
 const spread=()=>{const [a,b]=[...pointers.values()];return {d:Math.hypot(a[0]-b[0],a[1]-b[1]),x:(a[0]+b[0])/2,y:(a[1]+b[1])/2};};
 canvas.addEventListener('pointerdown',e=>{if(!box)return;canvas.setPointerCapture?.(e.pointerId);if(!pointers.size)moved=false;pointers.set(e.pointerId,local(e));if(pointers.size===2){moved=true;pinch=spread();}});
 canvas.addEventListener('pointermove',e=>{
  const old=pointers.get(e.pointerId);if(!old)return;const now=local(e);
  if(pointers.size===2){pointers.set(e.pointerId,now);const next=spread();if(pinch.d>0&&next.d>0){const s=scale();centre={x:centre.x-(next.x-pinch.x)/s,y:centre.y+(next.y-pinch.y)/s};zoomAt(next.d/pinch.d,next.x,next.y);}pinch=next;return;}
  if(!moved&&Math.hypot(now[0]-old[0],now[1]-old[1])<MOVE_SLOP)return;
  moved=true;pointers.set(e.pointerId,now);if(zoom>1){const s=scale();centre={x:centre.x-(now[0]-old[0])/s,y:centre.y+(now[1]-old[1])/s};clamp();draw();}
 });
 canvas.addEventListener('pointerup',e=>{
  const at=pointers.get(e.pointerId);pointers.delete(e.pointerId);pinch=null;if(!at||moved||pointers.size)return;
  const ground=toGround(...at),hit=points.filter(p=>!p.dim).reduce((best,p)=>!best||distanceTo(ground,p)<distanceTo(ground,best)?p:best,null);
  if(hit&&distanceTo(ground,hit)*scale()<=TAP_RADIUS)onPick(hit.no);
 });
 canvas.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);pinch=null;});
 canvas.addEventListener('wheel',e=>{if(!box||!(e.ctrlKey||e.metaKey))return;e.preventDefault();zoomAt(Math.exp(-e.deltaY/200),...local(e));},{passive:false});
 // Hidden tabs have no size; this draws as soon as the map is shown, and again when the phone turns.
 new ResizeObserver(draw).observe(canvas);
 return {
  setPoints(next,{fit=false}={}){
   points=next;if(!next.length){box=null;return;}
   if(fit||!box){const xs=next.map(p=>p.x),ys=next.map(p=>p.y),x=Math.min(...xs),y=Math.min(...ys);box={x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y};spacing=nearestGap(next);zoom=1;clamp();}
   draw();
  },
  select(no,{reveal=false}={}){selected=no;const p=points.find(q=>q.no===no);if(p&&reveal){zoom=Math.max(zoom,4);centre={x:p.x,y:p.y};clamp();}draw();},
  setPosition(at){me=at;draw();},
  // Compass readings come many times a second: one redraw a frame, and none for a turn too small to see.
  setHeading(next){
   if(next===heading||next!==null&&heading!==null&&Math.abs((next-heading+540)%360-180)<1)return;
   heading=next;if(me&&!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});
  },
  setTarget(no){if(no!==target){target=no;draw();}},
  zoomBy(factor){const {w,h}=size();if(box)zoomAt(factor,w/2,h/2);},
  fit(){zoom=1;if(box){clamp();draw();}},
  screenOf(no){const p=points.find(q=>q.no===no);return p?toScreen(p):null;}
 };
}
