// 移動／縮放字牌：手指拖、兩指開合或拉桿；也能放左右下角、把轉錯方向的照片轉正、這張不要字牌。
import {renderPhotoCanvas} from './photo-render.js';
import {DEFAULT_BOARD,BOARD_MIN,BOARD_MAX,validBoard,moveBoard,resizeBoard,drawBoard} from './photo-board.js';
const node=(tag,content='',props={})=>Object.assign(document.createElement(tag),{textContent:content},props);
// Resolves to {board,turn} (board null = 不貼；turn = degrees clockwise the photo was turned) or undefined (cancelled).
export async function openBoardDialog({photo,original,lines}){
 const url=URL.createObjectURL(original),im=new Image();
 const view=rotation=>renderPhotoCanvas(im,rotation===null?{...photo,board:null}:{...photo,board:null,crop:null,displayRotation:rotation},{maxSide:1200});
 let base;
 try{im.src=url;await im.decode();base=view(null);}catch(e){im.src='';throw e;}finally{URL.revokeObjectURL(url);}
 const start=base.rotation;let turn=0,board=validBoard(photo.board)?{...photo.board}:{...DEFAULT_BOARD};
 const dialog=node('dialog','',{id:'boardDialog',className:'crop-dialog'}),canvas=node('canvas','',{id:'boardCanvas'}),stage=node('div','',{className:'crop-stage'});
 dialog.setAttribute('aria-labelledby','boardHeading');canvas.setAttribute('aria-label','字牌預覽：拖曳移動字牌');stage.append(canvas);
 const button=(id,label,onclick,className='')=>node('button',label,{id,type:'button',onclick,className});
 const slider=node('input','',{id:'boardSize',type:'range',min:BOARD_MIN*100,max:BOARD_MAX*100,step:1}),sliderLabel=node('label','字牌大小',{className:'crop-slider'});sliderLabel.append(slider);
 const W=()=>canvas.width,H=()=>canvas.height,ctx=canvas.getContext('2d');
 const draw=()=>{ctx.drawImage(base.canvas,0,0);drawBoard(ctx,board,lines,W(),H());slider.value=String(Math.round(board.size*100));};
 const show=()=>{canvas.width=base.width;canvas.height=base.height;draw();};
 slider.oninput=()=>{board=resizeBoard(board,Number(slider.value)/100,W(),H());draw();};
 const touches=new Map(),at=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*W()/r.width,y:(e.clientY-r.top)*H()/r.height};};
 // Each finger added or lifted starts a new gesture from the board as it is now, so nothing jumps.
 let from=null;
 const begin=()=>{const p=[...touches.values()];from=p.length?{board:{...board},p:p.map(q=>({...q}))}:null;};
 const spread=p=>Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
 canvas.onpointerdown=e=>{if(touches.size>=2)return;touches.set(e.pointerId,at(e));canvas.setPointerCapture?.(e.pointerId);begin();e.preventDefault();};
 canvas.onpointermove=e=>{
  if(!touches.has(e.pointerId)||!from)return;touches.set(e.pointerId,at(e));
  const p=[...touches.values()],mid=q=>({x:q.reduce((n,a)=>n+a.x,0)/q.length,y:q.reduce((n,a)=>n+a.y,0)/q.length}),a=mid(from.p),b=mid(p);
  const sized=p.length===2?resizeBoard(from.board,from.board.size*spread(p)/Math.max(1,spread(from.p)),W(),H()):from.board;
  board=moveBoard(sized,b.x-a.x,b.y-a.y,W(),H());draw();
 };
 canvas.onpointerup=canvas.onpointercancel=e=>{if(touches.delete(e.pointerId))begin();};
 const corner=x=>()=>{board={...board,x,y:1};draw();};
 const places=node('div','',{className:'actions'}),finishRow=node('div','',{className:'actions'});
 return new Promise(resolve=>{
  const finish=value=>{if(dialog.open)dialog.close();dialog.remove();canvas.width=canvas.height=base.canvas.width=base.canvas.height=1;im.src='';resolve(value);};
  places.append(button('boardLeft','左下角',corner(0)),button('boardRight','右下角',corner(1)),button('boardTurn','照片轉 90°',()=>{base.canvas.width=1;turn=(turn+90)%360;base=turn?view((start+turn)%360):view(null);show();}));
  finishRow.append(button('boardNone','這張不貼',()=>finish({board:null,turn})),button('boardCancel','取消',()=>finish(undefined)),button('boardSave','儲存',()=>finish({board,turn}),'primary'));
  dialog.append(node('h3','移動字牌',{id:'boardHeading'}),stage,sliderLabel,places,finishRow);
  dialog.addEventListener('cancel',e=>{e.preventDefault();finish(undefined);});
  document.body.append(dialog);show();dialog.showModal();
 });
}
