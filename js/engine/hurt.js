// Native offsets for wind-up, impact, catch and settle. Hands and receiver
// stay on the shoulder track. The crest / loose curls trail on their own beat.
const tracks = {
  'id-01':      [[-2,-1, 1, 0],[-4,-2,-1, 0],[-2, 1,-2, 0],[-1,0,0,0]],
  'black-lotus':[[-3,-1, 1, 2],[-5,-1,-1, 3],[-2, 1,-1,-2],[ 0,0,0,-1]],
};
export function flinch(id, progress, facing) {
  const phase = progress < .18 ? 0 : progress < .47 ? 1 : progress < .74 ? 2 : 3;
  const [back,dy,head,trail] = tracks[id][phase];
  const sign = facing==='left' ? -1 : 1;
  return {dx:back*sign,dy,head:head*sign,trail,phase};
}

// Resolve on the same pixel grid as the approved pose. Only the belt joins
// the moving chest to the planted hips. The ankle follows the normal run clock.
export function hurtBody(ctx,body,sx,sy,left,top,id,action,grip,sign,r,footShift,shin,aim=0) {
  const mech=id==='id-01', upright=['idle','fire','run'].includes(action);
  const waist=grip ? Math.min(93,grip[1]+(mech?5:14)) : 60;
  const {dx,dy,head,trail,phase}=r;
  const strip=(x,y,w,h,u=dx,v=dy)=>{
    if(h>0)ctx.drawImage(body,sx+x,sy+y,w,h,left+x+u,top+y+v,w,h);
  };
  if(upright) {
    const [gx,gy]=grip;
    const neck=gy-(mech?28:sign<0?4:6);
    // Keep the comb and helmet together. The back hair swings clear of
    // the forward shoulder and follows the crown into the recovery.
    if(mech) strip(0,0,148,neck,dx+head);
    else {
      const split=gx-sign*(sign<0?42:36);
      const fringe=sign<0?split:0, edge=sign<0?148-split:split;
      const front=sign<0?0:split;
      for(let i=0;i<edge;i++){
        const lag=Math.min(1,Math.abs(fringe+i-split)/10);
        strip(fringe+i,0,1,neck+14,dx+head,dy+Math.round(trail*lag));
      }
      strip(front,0,148-edge,neck,dx+head);
      strip(front,neck,148-edge,14);
    }
    const start=neck+(mech?0:14);
    strip(0,start,148,waist-start);
    if(phase===1 && action==='idle' && !aim) {
      // Narrow the visor / eye on the crest of the impulse.
      const x=left+dx+head+gx+sign*(mech?14:sign<0?-26:-21);
      const y=top+dy+gy-(mech?32:sign<0?8:10);
      ctx.fillStyle=mech?'#ff8b27':'#482033';
      ctx.fillRect(x-1,y,mech?5:3,1);
    }
  } else strip(0,0,148,waist);
  for(let y=waist+dy;y<waist+8;y++){
    const t=(waist+8-y)/(8-dy);
    strip(0,y-Math.round(dy*t),148,1,Math.round(dx*t),Math.round(dy*t));
  }
  if(!footShift) strip(0,waist+8,148,112-waist-8,0,0);
  else {
    strip(0,waist+8,148,shin-waist-8,0,0);
    for(let y=shin;y<99;y++)strip(0,y,148,1,Math.round(footShift*(y-shin)/(99-shin)),0);
    strip(0,99,148,13,footShift,0);
  }
}
