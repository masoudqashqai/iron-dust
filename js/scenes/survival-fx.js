import {survival} from '../engine/survival.js';
import {tierInk} from './score.js';

const amber='#ffba4b', red='#ff5367', white='#fff4c4';
const snap=Math.round;
function block(ctx,ink,x,y,w=1,h=1) {
  ctx.fillStyle=ink;
  ctx.fillRect(snap(x),snap(y),w,h);
}
function star(ctx,x,y,r,color) {
  block(ctx,color,x-r,y,2*r+1);
  block(ctx,color,x,y-r,1,2*r+1);
  block(ctx,white,x-1,y-1,3,3);
  block(ctx,'#fff',x,y);
}
function spark(ctx,x,y,t,color,span=1) {
  if(t>1 || t<0)return;
  for(let i=0;i<6;i++) {
    const a=1.2*i+.23,dx=Math.cos(a),dy=Math.sin(a);
    const r=(3+t*(i%2?25:17))*span;
    const u=x+r*dx,v=y+r*dy+12*t*t;
    for(let k=0;k<4-t*3;k++)block(ctx,k?color:white,u-k*dx,v-k*dy);
  }
  if(t<.42)star(ctx,x,y,snap(6-t*10),color);
}
function arc(ctx,x,y,color,age,sign) {
  const phase=Math.floor(age*22);
  for(let i=0;i<16;i++){
    const u=x+sign*(i+((i+phase)%5<2?2:0)),v=y+Math.floor(i*.38);
    block(ctx,color,u,v,2,2);
    if(i%3)block(ctx,white,u,v);
  }
}

// Guard rails contract at the boots. Affected fighters stay opaque enough
// to read their grip. Nothing here changes the collision box or inputs.
export function liveEffects(ctx,a,box,time) {
  const v=a.vitals, id=a.id==='id-01', sign=a.direction==='right'?1:-1;
  const x=snap(a.x),y=snap(a.y),top=snap(box.y),t=survival.hurtDuration-v.hurt;
  const color=id?amber:red;
  const u=x+sign*(id?-15:sign===1?-5:12),b=top+(id?17:11);
  if(v.hurt) {
    const point=v.hit.impact||{x:u,y:b};
    spark(ctx,point.x,point.y,t/.21,color,v.hit.category==='heavy'?1.25:.9);
    if(t<.14)arc(ctx,u,b,color,t,sign);
  }
  if(v.immunity) {
    const pulse=.5+.5*Math.sin(10*v.immunity);
    const r=box.width/2+9+3*pulse, ink=id?'#84e6ff':'#ff829a';
    ctx.save();
    ctx.globalAlpha=Math.min(1,v.immunity*5)*(.6+.25*pulse);
    for(const d of [-1,1]) {
      block(ctx,ink,x+d*r,y-12,2,9);
      block(ctx,ink,x+d*r-(d>0?5:0),y-3,7,2);
      block(ctx,white,x+d*r,y-9,1,4);
    }
    ctx.restore();
  }
  if(v.hp===1) {
    const age=(time+a.player*.57)%1.65;
    if(age<.24) {
      arc(ctx,u,b,color,age,sign);
      spark(ctx,u,b,age/.24,color,.52);
    }else if(age<.64)block(ctx,color,u-1,b,3,2);
  }
  if(v.reboot){
    const progress=1-v.reboot/survival.rebootDuration;
    const h=id?94:79;
    const scan=y-h*progress, radius=(id?36:24)-progress*6;
    for(const d of [-1,1]) {
      const col=x+d*radius;
      if(id) {
        for(let i=0;i<3;i++)block(ctx,i===0?white:amber,col-6,scan+i*4,11-i*3,i?1:2);
      }else{
        for(let i=0;i<16;i++)block(ctx,i<4?white:red,col+d*i*.48,scan+i,2,1);
      }
    }
    if(id && a.state==='idle' && !a.aim && progress<.76) {
      const visor=x+sign*10;
      block(ctx,progress<.22?'#231827':amber,visor-3,y-81,7,2);
      if(progress>.22)star(ctx,visor,y-81,3,amber);
    }
    if(!id && progress>.18)arc(ctx,u,b,red,progress,sign);
    spark(ctx,u,b,progress,color);
  }
}

export function collapseEffects(ctx,a,age,impactAge) {
  const id=a.id==='id-01', sign=a.direction==='right'?1:-1;
  const x=snap(a.x), y=snap(a.y);
  const c=id?amber:red;
  const point=a.vitals.hit?.impact || {x:x+sign*9,y:y-(id?67:58)};
  spark(ctx,point.x,point.y,impactAge/.23,c,1.22);
  // Two small impacts mark knee contact and the weight of the torso.
  if(a.grounded && age>.38 && age<.61){
    for(let i=0;i<10;i++){
      const d=(age-.38)*4.3;
      block(ctx,i%3?'#ac9a84':'#ffda98',x+(i%2?1:-1)*(12+i*4*d),
        y-2-(4+i)*4*d*(1-d),snap(4-3*d),1);
    }
  }
  const sy=y-(id?44:23);
  if(age>.57 && age<.91) {
    arc(ctx,x+sign*(id?-5:6),sy,c,age,sign);
    spark(ctx,x+sign*8,sy,(age-.63)/.27,c,.7);
  }
  if(id && age>.61){
    ctx.save();
    for(let j=0;j<4;j++){
      const t=(age-.61-j*.075)*2;
      if(t<0 || t>=1)continue;
      ctx.globalAlpha=.46*(1-t);
      const u=x-11*sign+snap(Math.sin(t*7+j)*5),b=y-47-t*31;
      const r=2+snap(3*t);
      block(ctx,'#a69b9e',u-r,b-r,r*2,r*2);
      block(ctx,'#eedfc4',u-r+1,b-r-1,r+1,2);
    }
    ctx.restore();
  }
}

const ranks=['GOLDEN','CRIMSON','INFERNO'];
export function reward(ctx,art,a,other,view,multiplier) {
  const {age,tier,bonus}=a.vitals.crown;
  const name=ranks[tier-1],ink=tierInk[tier];
  const frame=Math.floor(12*age)%12;
  const head=a.y-(a.id==='id-01'?96:80);
  const offset=head<124 || a.aim===-2;
  const right=a.x<view.x+200 || (a.x<view.x+view.width-200 && a.direction==='left');
  const center=offset ? a.x+(right?119:-119) : a.x;
  const half=90;
  const fit=(x,pad)=>Math.max(view.x+pad,Math.min(view.x+view.width-pad,snap(x)));
  let x=fit(center,half);
  const y=Math.max(115,snap(head-34+Math.max(0,8-60*age)));
  // Only separate simultaneous rewards as far as their labels need.
  if(other?.vitals.crown && Math.abs(a.y-other.y)<74 && Math.abs(a.x-other.x)<2*half) {
    const midpoint=fit((a.x+other.x)/2,2*half);
    x=midpoint+(a.x<other.x || (a.x===other.x && !a.player)?-half:half);
  }
  ctx.save();
  ctx.translate(x,y);
  ctx.globalAlpha=Math.min(1,(survival.crownDuration-age)*4);
  const dy=snap(2*Math.cos(age*6));
  ctx.drawImage(art.images.get('assets/effects/crowns.png'),96*frame,40*(tier-1),96,40,-48,-53+dy,96,40);
  if(frame<4 || frame>7)star(ctx,frame<4?-28:30,-42+dy,frame%4+1,ink);
  ctx.textAlign='center';
  ctx.font='italic 800 15px "Barlow Arcade", sans-serif';
  const label=name+' STREAK',w=Math.ceil(ctx.measureText(label).width+14);
  const left=-Math.round((w+70)/2);
  block(ctx,'#11101d',left,-17,w+70,21);
  block(ctx,ink,left,-17,3,21);
  block(ctx,ink,left+w,-15,68,17);
  ctx.fillStyle=ink;
  ctx.fillText(label,left+w/2+1,-1);
  ctx.fillStyle='#160f20';
  ctx.fillText('+'+bonus+' MAX HP',left+w+34,-1);
  block(ctx,'#11101d',-45,4,90,18);
  block(ctx,ink,-45,20,90,2);
  ctx.fillStyle=ink;
  ctx.fillText('SCORE ×'+multiplier,0,17);
  ctx.restore();
}
