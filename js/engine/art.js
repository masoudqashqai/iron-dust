import {twoHanded,drawVertical} from './lotus.js';
import {armAtlas,holds,centered,overhead} from '../data/lotus-poses.js';
import { aimLayers, weaponPose } from './aim.js';
import { categories, weaponFor } from '../data/weapons.js';
import { hurtBody } from './hurt.js';
import { upgradeFlash } from './upgrade-fx.js';

const projectRoot = new URL('../../', import.meta.url);
export const url = path => new URL(path, projectRoot).href;

export async function loadArt() {
  const response = await fetch(url('js/data/assets.json'), { cache: 'no-cache' });
  if (!response.ok) throw new Error('Could not load the asset manifest.');
  const manifest = await response.json();
  const paths = new Set([manifest.effects.muzzle.path, 'assets/effects/ordnance.png',
    'assets/effects/blasts.png','assets/pickups/tokens.png','assets/pickups/recovery.png']);
  const sheets = new Map([['assets/effects/ordnance.png',[48,16*13]],
    ['assets/effects/blasts.png',[112*15,112]],['assets/pickups/recovery.png',[72,252]]]);
  paths.add('assets/effects/crowns.png');
  sheets.set('assets/effects/crowns.png',[96*12,40*3]);
  for(const turn of [centered,overhead]){
    paths.add(turn.path);
    sheets.set(turn.path,[manifest.frameSize[0]*turn.columns,manifest.frameSize[1]*turn.rows]);
  }
  paths.add(centered.weapons);
  sheets.set(centered.weapons,[centered.cell[0]*2,centered.cell[1]*4]);
  paths.add(armAtlas.path);
  sheets.set(armAtlas.path,[armAtlas.cell*armAtlas.columns,
    armAtlas.cell*armAtlas.phases*4*Object.keys(holds).length]);
  for (const hero of Object.values(manifest.heroes)) {
    for (const category of categories) for (const level of [1,2]) {
      const weapon = weaponFor(hero,category,level);
      for (const path of [weapon.path,weapon.trim]) if (path) {
        paths.add(path);
        sheets.set(path,weapon.size);
      }
      if (weapon.flash) {
        const { path, frameSize:[w,h], count } = weapon.flash;
        paths.add(path);
        sheets.set(path,[w*count,h]);
      }
    }
    paths.add(hero.selection.path);
    for (const facing of Object.values(hero.facings)) {
      // Separate animation sheets pack the hand masks right below each body row.
      const clips = [];
      for (const clip of Object.values(facing.animations)) {
        if (clip.front || clip.overhead) continue;
        if (!clip.sheet) { clips.push(clip); continue; }
        paths.add(clip.sheet);
        const [width,height] = sheets.get(clip.sheet) || [0,0];
        sheets.set(clip.sheet, [Math.max(width,clip.count*manifest.frameSize[0]),
          Math.max(height,(clip.row+2)*manifest.frameSize[1])]);
      }
      const cols = Math.max(...clips.map(c => c.count));
      const rows = 1 + Math.max(...clips.map(c => c.row));
      for (const path of [facing.body, facing.hands]) {
        paths.add(path);
        sheets.set(path, [cols * manifest.frameSize[0], rows * manifest.frameSize[1]]);
      }
    }
  }
  const images = new Map();
  async function load(path) {
    const size = sheets.get(path);
    // Older five-row sheets silently draw transparent crouch frames. Tie both
    // sprite layers to the manifest and verify the actual decoded dimensions.
    const src = url(path) + (size ? `?atlas=${manifest.revision}-${size.join('x')}` : '');
    const image = new Image();
    image.src = src;
    await image.decode();
    if (size && (image.naturalWidth < size[0] || image.naturalHeight < size[1])) {
      image.src = src + '&reload=' + Date.now();
      await image.decode();
      if (image.naturalWidth < size[0] || image.naturalHeight < size[1]) {
        throw new Error(`Incomplete sprite sheet: ${path}, expected ${size.join('×')}`);
      }
    }
    images.set(path,image);
  }
  // Leave headroom for the font and menu when using the local development
  // server. A burst of concurrent atlas requests can exhaust its listen queue.
  const queue=paths.values();
  async function worker() {
    for (const path of queue) await load(path);
  }
  await Promise.all([worker(),worker(),worker()]);
  return { manifest, images };
}

export function frameAt(clip, seconds, loop = true) {
  const frame = Math.floor(seconds * clip.fps);
  return loop ? frame % clip.count : Math.min(frame, clip.count - 1);
}

// One reusable native-pixel layer, with room above the feet for overhead
// weapons and on either side for recoil. Compose one fighter at a time.
let hitLayer;
function beginHitLayer(x,y) {
  if (!hitLayer) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    hitLayer = canvas.getContext('2d');
  }
  hitLayer.clearRect(0,0,256,256);
  hitLayer.save();
  hitLayer.translate(128-x,160-y);
  return hitLayer;
}

export function drawHero(target, art, id, x, y, action, frame, flash = -1, facing = 'right',
  footShift = 0, aim = 0, weapon = weaponFor(art.manifest.heroes[id]), reaction = null, hitFlash = 0) {
  const ctx = hitFlash ? beginHitLayer(Math.round(x),Math.round(y)) : target;
  function finish(muzzle,sign,angle) {
    if (hitFlash) {
      // Tint the assembled silhouette once, including hands and equipment.
      // source-atop preserves the layer's alpha even where parts overlap.
      const left = Math.round(x)-128, top = Math.round(y)-160;
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = hitFlash;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(left,top,256,256);
      ctx.restore();
      target.drawImage(ctx.canvas,left,top);
    }
    if (flash>=0) drawFlash(target,art,weapon,flash,muzzle,sign,angle);
    return muzzle;
  }
  const { manifest, images } = art;
  const { facings } = manifest.heroes[id];
  const dir = facings[facing];
  // BL's non-firing, interruptible 40 ms release follows the upright 45°
  // pose on its way back to level aim. Keep her standing feet throughout.
  if (id==='black-lotus' && action==='aimReturn') {
    action='aimDiagonal';
    frame=dir.animations[action].count-1;
  }
  const clip = id==='id-01' && weapon.category!=='D' && (action==='aimDown' || action==='aimRise') ? action+'Wide' : action;
  const anim = dir.animations[clip];
  ctx.imageSmoothingEnabled = false;
  // Direct stills use settled aim. Live play samples a specific overhead
  // cel independently of the ordinary idle and horizontal firing clocks.
  const up=anim.overhead || (id==='black-lotus' && aim===-2 && (action==='idle'||action==='fire'));
  if (anim.front || up) {
    const column=up && !anim.overhead?overhead.rest:action==='aimRise'?centered.rise:frame;
    const muzzle=drawVertical(ctx,art,Math.round(x),Math.round(y),column,weapon,facing,reaction,up);
    return finish(muzzle,1,muzzle.dy*Math.PI/2);
  }
  const [fw, fh] = manifest.frameSize;
  const [ax, ay] = dir.footAnchor || manifest.footAnchor;
  const sign = facing === 'left' ? -1 : 1;
  let left = Math.round(x) - ax, top = Math.round(y) - ay;
  const kick = flash === 0 ? weapon.kick : flash === 1 ? Math.floor(weapon.kick/2) : 0;
  const aimStep = anim.aim || aim;
  const posed = holds[weapon.id] ? twoHanded(art,dir,action,frame,facing,aimStep,weapon,kick)
    : aimStep && (!anim.aim || id==='id-01') ? aimLayers(art,id,clip,frame,facing,aimStep,flash,weapon) : null;
  const [hx, hy] = posed?.grip || anim.grips[frame];
  const sx = posed ? 0 : frame * fw, sy = posed ? 0 : anim.row * fh;
  const body = posed?.body || images.get(anim.sheet || dir.body);
  const hands = posed?.hands || images.get(anim.sheet || dir.hands);
  if (reaction) {
    hurtBody(ctx,body,sx,sy,left,top,id,action,anim.grips[frame],sign,reaction,footShift,ay-(anim.planted?14:21),aimStep);
    left += reaction.dx;
    top += reaction.dy;
  } else if (Math.abs(footShift) < .5) ctx.drawImage(body,sx,sy,fw,fh,left,top,fw,fh);
  else {
    // Let the ankle follow the planted sole, fading the correction up the shin.
    const shin = ay - (anim.planted ? 14 : 21), boot = ay - 7;
    const strip = (row, height, shift) => ctx.drawImage(body, sx,sy+row,fw,height,
      left+shift,top+row,fw,height);
    strip(0,shin,0);
    for (let row=shin; row<boot; row++) strip(row,1,Math.round(footShift*(row-shin)/(boot-shin)));
    strip(boot,fh-boot,Math.round(footShift));
  }
  posed?.drawArms?.(ctx,left,top,false);
  // Authored aiming cells already contain the articulated arms at their final grips.
  const pose = anim.aim || posed?.grip ? { x:0, y:0, angle:aimStep*Math.PI/4 } : weaponPose(id,aim);
  const gx = left + hx + sign*pose.x + (sign < 0 ? 1 : 0), gy = top + hy + pose.y;
  // The receiver travels a few pixels within the braced hands. Use this same
  // local displacement for the shot origin and the flash in every direction.
  const ox = -weapon.grip[0]-kick, oy = -weapon.grip[1];
  const bx = weapon.muzzle[0]+ox, by = weapon.muzzle[1]+oy;
  // ID uses an inward grip. Mirror across the barrel
  // in local space, including its lateral muzzle offset, without changing aim.
  const across = anim.inboard ? -1 : 1;
  ctx.save();
  ctx.translate(gx,gy);
  ctx.scale(sign,1);
  ctx.rotate(pose.angle);
  if (anim.inboard) ctx.scale(1,across);
  ctx.drawImage(images.get(weapon.path), ox, oy);
  if (weapon.trim) {
    ctx.drawImage(images.get(weapon.trim),ox,oy);
    if (weapon.id === 'gatling' && flash >= 0) {
      // Move the highlight across the upgraded rotary assembly.
      ctx.fillStyle = ['#fff6de','#e3dee1','#bc99a0'][flash];
      for (const i of [43,54,63]) ctx.fillRect(ox+i,oy+9+flash*3,4,1);
    }
  }
  ctx.restore();
  if (posed?.drawArms) posed.drawArms(ctx,left,top,true);
  else ctx.drawImage(hands,sx,anim.sheet && !posed ? sy+fh : sy,fw,fh,left,top,fw,fh);
  const c = Math.cos(pose.angle), s = Math.sin(pose.angle);
  const muzzle = { x:gx+sign*(bx*c-by*across*s), y:gy+bx*s+by*across*c, dx:sign*c, dy:s };
  return finish(muzzle,sign,pose.angle);
}

function drawFlash(ctx,art,weapon,flash,muzzle,sign,angle) {
  const effect = weapon.flash || art.manifest.effects.muzzle;
  const [w,h] = effect.frameSize;
  const s = weapon.flashScale;
  ctx.save();
  ctx.translate(muzzle.x,muzzle.y);
  ctx.scale(sign,1);
  ctx.rotate(angle);
  if (weapon.level===2) upgradeFlash(ctx,weapon.id,flash);
  ctx.drawImage(art.images.get(effect.path), flash*w,0,w,h,
    -Math.round(effect.anchor[0]*s),-Math.round(effect.anchor[1]*s),Math.round(w*s),Math.round(h*s));
  ctx.restore();
}

export function fitCanvas(canvas, container, integer = true) {
  const ratio = Math.min(container.clientWidth / canvas.width, container.clientHeight / canvas.height);
  const scale = integer && ratio >= 1 ? Math.floor(ratio) : ratio;
  canvas.style.width = Math.floor(canvas.width * scale) + 'px';
  canvas.style.height = Math.floor(canvas.height * scale) + 'px';
}
