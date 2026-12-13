import {armAtlas,armCell,holds,centered,overhead,overheadGrip} from '../data/lotus-poses.js';
import {hurtBody} from './hurt.js';
import {lookUp} from './gaze.js';

// Cache the base and gaze once per cel, independently of the arm pair
// and recoil phase drawn over it. All non-upward angles share the base.
const bodies=new WeakMap();
function base(art,dir,action,frame,left,gaze) {
  if(!bodies.has(dir))bodies.set(dir,new Map());
  const cache=bodies.get(dir),key=action+'/'+frame+'/'+gaze;
  if(cache.has(key))return cache.get(key);
  const clip=dir.animations[action];
  const [w,h]=art.manifest.frameSize;
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const p=canvas.getContext('2d');
  p.imageSmoothingEnabled=false;
  p.drawImage(art.images.get(clip.sheet||dir.body),frame*w,clip.row*h,w,h,0,0,w,h);
  if(gaze<0)lookUp(p,'black-lotus',dir,action,frame,left,gaze);
  if(left){p.translate(w,0);p.scale(-1,1)}
  const [gx,gy]=clip.grips[frame];
  const low=action==='aimReturn';
  const diagonal=action==='aimDiagonal';
  const lift=frame===0?-1:0;
  const x=low?50:diagonal?53:left?w-1-gx-34:gx-29;
  const y=low?51+lift:diagonal?44+lift:gy+(left?2:-1);
  p.translate(x,y);
  if(low||diagonal) {
    p.clearRect(12,-2,25,15);
    if(diagonal) {
      p.clearRect(9,13,26,6);
      p.clearRect(14,19,21,3);
    } else {
      // The old descending forearm ends on a diagonal above the front thigh.
      for(let j=13;j<=26;j++) {
        const edge=Math.max(11,j-5);
        p.clearRect(edge,j,34-edge,1);
      }
    }
  } else {
    p.clearRect(14,-7,27,15);
    p.clearRect(12,-4,2,12);
    const tucked=action==='jump'||action==='crouch'||action==='crouchFire'||action==='duck'||action==='slide';
    p.clearRect(12,8,25,tucked?4:6);
    if(left)p.clearRect(9,12,10,tucked?1:4);
    if(!left && (action==='slide'||action==='duck'))p.clearRect(14,12,2,1);
  }
  // Patch the suit under the old sleeve, including its front seam.
  const patch=[
    '....1100000','..121122310','.1111111200','11111111110',
    '11112111110','11114111230','11113212320','11111122200',
    '.1111111100','..11111100','...1111200','....112200',
  ];
  const palette=['#100912','#1e111e','#432638','#805267','#f2d9bf'];
  patch.forEach((line,j)=>[...line].forEach((v,i)=>{
    if(v!=='.'){p.fillStyle=palette[v];p.fillRect(i+2,j,1,1)}
  }));
  const result={canvas,x,y};
  cache.set(key,result);
  return result;
}

export function twoHanded(art,dir,action,frame,facing,aim,weapon,kick) {
  const left=facing==='left', {canvas:body,x,y}=base(art,dir,action,frame,left,Math.min(aim,0));
  const low=['crouch','crouchFire','slide'].includes(action);
  const air=action==='jump'||action==='fall';
  let pose=aim+2;
  if(low)pose=5;
  if(air && aim>0)pose=aim===2?4:6;
  const [u,v]=holds[weapon.id].poses[pose];
  const [col,row]=armCell(weapon.id,left,pose,kick);
  const {cell,origin:[ox,oy],path}=armAtlas;
  const grip=[left?body.width-1-x-u:x+u,y+v];
  function drawArms(ctx,l,t,front) {
    ctx.save();
    ctx.translate(l+(left?body.width:0),t);
    if(left)ctx.scale(-1,1);
    ctx.drawImage(art.images.get(path),col,row+(front?cell:0),cell,cell,x-ox,y-oy,cell,cell);
    ctx.restore();
  }
  return {body,grip,drawArms};
}

// The back and deck turns share one foot anchor and the vertical weapon
// views. Flip only the weapon in Y. Neither turn reflects the complete body.
export function drawVertical(ctx,art,x,y,frame,weapon,facing,reaction,up) {
  const {images,manifest:{frameSize:[w,h],footAnchor:[ax,ay]}}=art;
  const {weapons,cell:[cw,ch],pivot:[px,py],grips}=centered;
  const {index,y:hand,lift}=grips[weapon.category],left=facing==='left';
  const [gx,gy]=up?overheadGrip(weapon.category,frame):[0,hand+lift[frame]];
  const body=images.get(up?overhead.path:centered.path),top=y-ay;
  const dx=up && reaction?reaction.dx:0,dy=reaction?.dy||0;
  const row=(2*index+(!up && left?centered.rows/2:0))*h;
  if(reaction) hurtBody(ctx,body,frame*w,row,x-ax,top,'black-lotus',up?'aimUp':'aimDown',null,1,
    {...reaction,dx},0,0);
  else ctx.drawImage(body,frame*w,row,w,h,x-ax,top,w,h);
  const gripX=x+gx+dx,gripY=top+gy+dy,sign=up?-1:1;
  ctx.save();
  ctx.translate(gripX,gripY);
  ctx.scale(1,sign);
  ctx.drawImage(images.get(weapons),(weapon.level-1)*cw,index*ch,cw,ch,-px,-py,cw,ch);
  ctx.restore();
  ctx.drawImage(body,frame*w,row+h,w,h,x-ax+dx,top+dy,w,h);
  return {x:gripX,y:gripY+sign*(weapon.muzzle[0]-weapon.grip[0]),dx:0,dy:sign};
}
