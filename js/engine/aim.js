import {lookUp,lookDown} from './gaze.js';

// Aim is expressed in 45-degree steps from the fighter's facing direction.
// Offsets move the grip in sprite space, leaving the feet and head registered.
const offsets = {
  'id-01':       [[27,-5],[10,-3],[0,0],[14,-8],[23,-10]],
  'black-lotus': [[-11,-19],[-5,-16],[0,0],[-5,16],[-10,21]],
};

export function weaponPose(id, aim) {
  const [x,y] = offsets[id][aim+2];
  return {x,y,angle:aim*Math.PI/4};
}

function surface(width,height) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

// Sample an articulated part of an approved cel between two new joints.
function limb(ctx, src, crop, origin, end, from, to) {
  const a = Math.atan2(end[1]-origin[1], end[0]-origin[0]);
  const b = Math.atan2(to[1]-from[1], to[0]-from[0]);
  const length = Math.hypot(to[0]-from[0], to[1]-from[1]);
  const span = Math.hypot(end[0]-origin[0], end[1]-origin[1]);
  ctx.save();
  ctx.translate(...from);
  ctx.rotate(b);
  ctx.scale(length/span,1);
  ctx.rotate(-a);
  const [x,y,w,h] = crop;
  ctx.drawImage(src, x,y,w,h, x-origin[0],y-origin[1],w,h);
  ctx.restore();
}

function sleeve(ctx, shoulder, elbow, palm) {
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const [width,color] of [[6,'#140e1b'],[4,'#352335'],[1,'#98637a']]) {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(...shoulder); ctx.lineTo(...elbow); ctx.lineTo(...palm); ctx.stroke();
    if (width===4) ctx.translate(0,-1);
  }
  ctx.translate(0,1);
}

function lotus(body, src, left, pose) {
  const up = pose.y<0, vertical = Math.abs(pose.x)>=10;
  const wrist = [pose.x,pose.y];
  const elbow = vertical ? [-13,up?-4:7] : [-15,up?-6:7];
  const glove = [pose.x-3,pose.y+3];
  const support = () => sleeve(body, left?[-33,3]:[-22,4], [left?-23:-15,up?6:14],glove);
  body.clearRect(-17,-4,23,16);
  if (left) body.clearRect(-22,5,21,11);
  // Expose the suit beneath the former straight forearm.
  body.fillStyle='#211520';
  body.fillRect(-24,-2,7,9);
  body.fillStyle='#72455b';
  body.fillRect(-23,2,5,1);
  if (!left) support();
  limb(body,src,[18,8,19,9],[22,12],[36,12],[-28,0],elbow);
  limb(body,src,[34,8,20,8],[36,12],[50,12],elbow,wrist);
  if (left) support();
}

function mech(body, src, pose) {
  const {x,y,angle} = pose;
  const support = [x+31*Math.cos(angle), y+31*Math.sin(angle)];
  // The far gauntlet follows the second handle, with a separate elbow joint.
  body.clearRect(19,-9,24,14);
  const high = angle<0;
  const elbow = high ? [31,-17] : [30,-1];
  limb(body,src,[26,28,14,12],[28,34],[39,34],[14,-16],elbow);
  limb(body,src,[37,29,18,14],[39,34],[51,39],elbow,support);
  body.clearRect(-30,-11,20,13);
  body.fillStyle='#171725';
  body.beginPath(); body.ellipse(-4,-5,10,9,0,0,2*Math.PI); body.fill();
  body.fillStyle='#3d486c';
  body.fillRect(-8,-3,10,3);
  const near = [x/2-10, high ? -4 : -1];
  limb(body,src,[29,23,14,16],[36,24],[34,36],[-14,-15],near);
  limb(body,src,[26,28,28,16],[32,33],[50,39],near,[x,y]);
}

// Air attacks use the Phase 2.4 upper body, independent of the grounded stance.
function airborne(art,id,dir,frame,clip,aim,recoil,left,airDown) {
  const [w,h]=art.manifest.frameSize;
  const body=surface(w,h), hands=surface(w,h);
  const action=aim===2?airDown:'airDiagonal';
  const arms=dir.animations[action];
  const sheet=art.images.get(arms.sheet);
  const [gx,gy]=arms.grips[recoil];
  const lift=clip.grips[frame][1]-dir.animations.idle.grips[0][1];
  const {waist,armX,depth}=art.manifest.heroes[id].deckSeam;
  const sx=w*recoil, sy=h*arms.row;
  body.drawImage(art.images.get(dir.body),frame*w,clip.row*h+waist+lift,w,h-waist-lift,
    0,waist+lift,w,h-waist-lift);
  body.drawImage(sheet,sx,sy,w,waist,0,lift,w,waist);
  // The supporting arm extends below the belt on the forward side.
  const x=left?0:armX;
  body.drawImage(sheet,sx+x,sy+waist,w-armX,depth,x,waist+lift,w-armX,depth);
  hands.drawImage(sheet,sx,sy+h,w,h,0,lift,w,h);
  if(id==='id-01')lookDown(body,left,action,recoil,lift);
  return {body:body.canvas,hands:hands.canvas,grip:[gx,gy+lift]};
}

const cache = new Map();
export function aimLayers(art,id,action,frame,facing,aim,flash,weapon) {
  const air=aim>0 && (action==='fall' || action==='jump');
  const recoil=air && flash>=0?Math.min(flash,2):2;
  const key = [id,action,frame,facing,aim,recoil,air && weapon.airDown].join('/');
  if (cache.has(key)) return cache.get(key);
  const hero = art.manifest.heroes[id], dir = hero.facings[facing];
  const [w,h] = art.manifest.frameSize;
  const clip = dir.animations[action], [gx,gy] = clip.grips[frame];
  const left = facing==='left';
  if (air) {
    const result=airborne(art,id,dir,frame,clip,aim,recoil,left,weapon.airDown);
    cache.set(key,result);
    return result;
  }
  const body = surface(w,h), hands = surface(w,h);
  body.drawImage(art.images.get(clip.sheet || dir.body),frame*w,clip.row*h,w,h,0,0,w,h);
  if(clip.aim) {
    // ID's planted poses already have complete arms and a foreground mask.
    lookDown(body,left,action,frame);
    hands.drawImage(art.images.get(clip.sheet),frame*w,(clip.row+1)*h,w,h,0,0,w,h);
    const result={body:body.canvas,hands:hands.canvas};
    cache.set(key,result);
    return result;
  }
  if(aim<0)lookUp(body,id,dir,action,frame,left,aim);
  const pose = weaponPose(id,aim);
  for (const ctx of [body,hands]) {
    ctx.translate(gx+Number(left),gy);
    ctx.scale(left?-1:1,1);
  }
  const right = hero.facings.right;
  const [hx,hy] = right.animations.idle.grips[0];
  const src = surface(100,70);
  const isLotus = id==='black-lotus';
  src.drawImage(art.images.get(right.body),50-hx,(isLotus?12:39)-hy);
  if (isLotus) lotus(body,src.canvas,left,pose);
  else mech(body,src.canvas,pose);
  hands.translate(pose.x,pose.y);
  hands.rotate(pose.angle);
  hands.drawImage(art.images.get(right.hands),0,0,w,h,-hx,-hy,w,h);
  const result = {body:body.canvas,hands:hands.canvas};
  cache.set(key,result);
  return result;
}
