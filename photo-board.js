// 電子字牌（老闆 12-22）：照片上貼一塊跟現場一樣的藍底白字牌，省得每孔換字、拿來拿去。
// 只存位置和大小，畫面、Word、上傳當日照片時才畫上去；原始影像不動，所以拍完還能移動、縮放或拿掉。
// x、y＝0～1，字牌在可移動範圍內的位置（0 靠左／上，1 靠右／下）；size＝字牌寬度佔照片長邊的比例。轉照片、裁切都不會跑出畫面。
export const BOARD_MIN=.08,BOARD_MAX=.45;
export const DEFAULT_BOARD=Object.freeze({x:1,y:1,size:.18});
const round4=n=>Math.round(n*10000)/10000,clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const validBoard=b=>!!b&&typeof b==='object'&&['x','y','size'].every(k=>Number.isFinite(b[k]))&&b.x>=0&&b.x<=1&&b.y>=0&&b.y<=1&&b.size>=BOARD_MIN&&b.size<=BOARD_MAX;
export const normalizeBoard=b=>({x:round4(clamp(b.x,0,1)),y:round4(clamp(b.y,0,1)),size:round4(clamp(b.size,BOARD_MIN,BOARD_MAX))});
export const boardLines=(head,holeNo)=>[...head,String(holeNo??'').trim()].filter(Boolean);
export function boardRect(board,width,height){
 const margin=Math.max(width,height)*.015,w=Math.min(Math.max(width,height)*board.size,width-2*margin,(height-2*margin)*4/3),h=w*3/4;
 return {left:margin+board.x*(width-2*margin-w),top:margin+board.y*(height-2*margin-h),width:w,height:h,freeX:width-2*margin-w,freeY:height-2*margin-h};
}
// dx、dy 以照片像素計；沒有空間可移的方向維持原位。
export function moveBoard(board,dx,dy,width,height){
 const r=boardRect(board,width,height);
 return normalizeBoard({...board,x:r.freeX>0?board.x+dx/r.freeX:board.x,y:r.freeY>0?board.y+dy/r.freeY:board.y});
}
// 縮放時字牌中心留在原處；靠邊的會被推回畫面內。
export function resizeBoard(board,size,width,height){
 const next=normalizeBoard({...board,size}),a=boardRect(board,width,height),b=boardRect(next,width,height);
 return moveBoard(next,a.left+a.width/2-b.left-b.width/2,a.top+a.height/2-b.top-b.height/2,width,height);
}
export function drawBoard(ctx,board,lines,width,height){
 const {left,top,width:w,height:h}=boardRect(board,width,height),row=h/3,pad=w*.07;
 ctx.save();ctx.setTransform(1,0,0,1,0,0);
 ctx.fillStyle='#1d2fc0';ctx.fillRect(left,top,w,h);
 ctx.fillStyle='#14219a';for(const i of [1,2])ctx.fillRect(left,top+row*i-h*.008,w,h*.016);
 ctx.strokeStyle='#fff';ctx.lineWidth=Math.max(1,w*.012);ctx.strokeRect(left+ctx.lineWidth/2,top+ctx.lineWidth/2,w-ctx.lineWidth,h-ctx.lineWidth);
 ctx.fillStyle='#fff';ctx.textAlign='left';ctx.textBaseline='middle';
 lines.slice(0,3).forEach((line,i)=>{
  const font=size=>`700 ${size}px "Helvetica Neue",Arial,"PingFang TC",sans-serif`,size=row*.74;
  ctx.font=font(size);const wide=ctx.measureText(line).width;if(wide>w-2*pad)ctx.font=font(size*(w-2*pad)/wide);
  ctx.fillText(line,left+pad,top+row*(i+.53));
 });
 ctx.restore();
}
