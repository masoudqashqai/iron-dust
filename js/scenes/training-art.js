import { survival } from '../engine/survival.js';

// Test apparatus bolted to the right wall. Keep its three ports aligned with
// the simulation. The firing indicators fill once before each launch.
const light = ['#33174e','#9438ef','#ea9bff','#fff1ff'];
const heavy = ['#51182b','#ed262c','#ff9b30','#fff9bd'];
const dark = '#111824';

function box(ctx,ink,x,y,w,h) {
  ctx.fillStyle=ink;
  ctx.fillRect(x,y,w,h);
}

function port(ctx,lane,time) {
  const {x,y,next,warning,category} = lane;
  const charge = 1-(next-time)/warning;
  const color = category==='heavy' ? heavy : light;
  if (charge>0) {
    ctx.globalAlpha = .25+.45*charge;
    for (let u=lane.end;u<x-12;u+=16) box(ctx,color[2],u,y,7,1);
    ctx.globalAlpha = 1;
    const tip = x-8-Math.round(8*charge);
    for (let i=-4;i<=4;i++) box(ctx,color[2],tip+Math.abs(i),y+i,3,1);
  }
  box(ctx,dark,x-2,y-14,41,28);
  box(ctx,'#526172',x+2,y-13,35,25);
  box(ctx,'#9babb0',x+2,y-13,34,2);
  box(ctx,'#222b39',x+4,y-10,32,21);
  box(ctx,color[0],x-1,y-7,8,15);
  box(ctx,color[charge>0?2:1],x,y-6,3,13);
  box(ctx,color[3],x,y-3,1,7);
  ctx.fillStyle=color[2];
  ctx.fillText('−'+survival.damage[category],x+21,y+2);
  for (let i=0;i<5;i++) box(ctx,charge>i/5 ? color[3] : '#535d66',x+9+i*5,y+5,4,3);
}

function pulse(ctx,bolt) {
  const x = Math.round(bolt.x), {y,radius:r} = bolt;
  const large = bolt.category==='heavy', palette = large ? heavy : light;
  // A hollow, diamond-shaped bolt and a double-ringed, solid hot core.
  ctx.save();
  ctx.translate(x,y);
  ctx.globalAlpha=.16;
  for (let i=-r-5;i<=r+5;i++) {
    const span=r+6-Math.abs(i);
    box(ctx,palette[2],-span,i,2*span+4,1);
  }
  ctx.globalAlpha=1;
  for (const sign of [-1,1]) {
    box(ctx,palette[1],r,sign*2-1,large?17:11,3);
    box(ctx,palette[2],r+3,sign*2,large?10:6,1);
    if (large) {
      box(ctx,palette[2],11,sign*5,6,1);
      box(ctx,palette[3],19,sign*4,2,1);
    } else {
      box(ctx,palette[2],9,sign*4,3,1);
    }
  }
  for (let i=-r-1;i<=r+1;i++) {
    const span = large ? Math.min(r+1,r+4-Math.abs(i)) : r+1-Math.abs(i);
    for (let j=0;j<=Math.min(span,4);j++) {
      const shade = large ? [0,1,1,2,3][j] : [0,2,3,1,0][j];
      box(ctx,palette[shade],-span+j,i,2*(span-j)+1,1);
    }
  }
  ctx.restore();
}

export function paintTraining(ctx,training) {
  if (!training.enabled) return;
  const {time,pad,lanes,bolts} = training;
  const {x,y,width} = pad;
  ctx.save();
  ctx.textAlign='center';
  ctx.font='bold 13px Consolas, monospace';
  // Leave the moving target and endurance target's HP labels unobstructed.
  box(ctx,dark,x+19,420,4,21);
  box(ctx,'#728396',x+20,420,1,21);
  for (const [top,bottom] of [[310,420],[441,y]]) {
    box(ctx,dark,x+3,top,width-6,bottom-top);
    box(ctx,'#536171',x+6,top,width-12,bottom-top);
    box(ctx,'#303a49',x+8,top,width-16,bottom-top);
    for (let j=top+2;j<bottom-4;j+=9) box(ctx,'#182130',x+11,j,width-22,5);
  }
  box(ctx,dark,x-26,289,90,22);
  box(ctx,'#eb6251',x-24,291,86,2);
  ctx.fillStyle='#ffcfad';
  ctx.fillText('LIVE FIRE',x+19,306);
  for (const bolt of bolts) pulse(ctx,bolt);
  for (const lane of lanes) port(ctx,lane,time);
  box(ctx,dark,x-2,y-1,width+4,pad.height+1);
  box(ctx,'#ed3036',x,y+1,width,7);
  for (let i=0;i<width-3;i+=4) {
    const h = 2+Math.round(2*Math.sin(i+time*11));
    box(ctx,'#ffb03d',x+i,y-h,3,5+h);
    box(ctx,'#fffeed',x+i,y-h,2,2);
  }
  box(ctx,'#491a24',x-10,y+17,width+20,17);
  for (const edge of [x-10,x+width+6]) {
    for (let i=0;i<14;i+=6) box(ctx,'#ef7245',edge,y+17+i,4,4);
  }
  ctx.fillStyle='#ffe18c';
  ctx.fillText('SHOCK',x+19,y+30);
  ctx.restore();
}
