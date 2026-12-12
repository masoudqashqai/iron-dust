import { aimLayers, weaponPose } from './aim.js';

const projectRoot = new URL('../../', import.meta.url);
export const url = path => new URL(path, projectRoot).href;

export async function loadArt() {
  const response = await fetch(url('js/data/assets.json'), { cache: 'no-cache' });
  if (!response.ok) throw new Error('Could not load the asset manifest.');
  const manifest = await response.json();
  const paths = new Set([manifest.effects.muzzle.path]);
  const sheets = new Map();
  for (const hero of Object.values(manifest.heroes)) {
    paths.add(hero.weapon.path);
    if (hero.weapon.flash) paths.add(hero.weapon.flash.path);
    paths.add(hero.selection.path);
    for (const facing of Object.values(hero.facings)) {
      // Separate animation sheets pack the hand masks right below each body row.
      const clips = [];
      for (const clip of Object.values(facing.animations)) {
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
  const images = new Map(await Promise.all([...paths].map(async path => {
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
    return [path, image];
  })));
  return { manifest, images };
}

export function frameAt(clip, seconds, loop = true) {
  const frame = Math.floor(seconds * clip.fps);
  return loop ? frame % clip.count : Math.min(frame, clip.count - 1);
}

export function drawHero(ctx, art, id, x, y, action, frame, flash = -1, facing = 'right', footShift = 0, aim = 0) {
  const { manifest, images } = art;
  const { facings, weapon } = manifest.heroes[id];
  const dir = facings[facing];
  const anim = dir.animations[action];
  const [fw, fh] = manifest.frameSize;
  const [ax, ay] = dir.footAnchor || manifest.footAnchor;
  const sign = facing === 'left' ? -1 : 1;
  const left = Math.round(x) - ax, top = Math.round(y) - ay;
  const posed = aim && !anim.aim ? aimLayers(art,id,action,frame,facing,aim,flash) : null;
  const [hx, hy] = posed?.grip || anim.grips[frame];
  const sx = posed ? 0 : frame * fw, sy = posed ? 0 : anim.row * fh;
  const body = posed?.body || images.get(anim.sheet || dir.body);
  const hands = posed?.hands || images.get(anim.sheet || dir.hands);
  ctx.imageSmoothingEnabled = false;
  if (Math.abs(footShift) < .5) ctx.drawImage(body,sx,sy,fw,fh,left,top,fw,fh);
  else {
    // Let the ankle follow the planted sole, fading the correction up the shin.
    const shin = ay - (anim.planted ? 14 : 21), boot = ay - 7;
    const strip = (row, height, shift) => ctx.drawImage(body, sx,sy+row,fw,height,
      left+shift,top+row,fw,height);
    strip(0,shin,0);
    for (let row=shin; row<boot; row++) strip(row,1,Math.round(footShift*(row-shin)/(boot-shin)));
    strip(boot,fh-boot,Math.round(footShift));
  }
  // Authored aiming cells already contain the articulated arms at their final grips.
  const pose = anim.aim || posed?.grip ? { x:0, y:0, angle:(anim.aim || aim)*Math.PI/4 } : weaponPose(id,aim);
  const gx = left + hx + sign*pose.x + (sign < 0 ? 1 : 0), gy = top + hy + pose.y;
  const bx = weapon.muzzle[0]-weapon.grip[0], by = weapon.muzzle[1]-weapon.grip[1];
  // ID braces the vertical grip against his chest. Mirror across the barrel
  // in local space, including its lateral muzzle offset, without changing aim.
  const across = anim.inboard ? -1 : 1;
  ctx.save();
  ctx.translate(gx,gy);
  ctx.scale(sign,1);
  ctx.rotate(pose.angle);
  if (anim.inboard) ctx.scale(1,across);
  ctx.drawImage(images.get(weapon.path), -weapon.grip[0], -weapon.grip[1]);
  ctx.restore();
  ctx.drawImage(hands,sx,anim.sheet && !posed ? sy+fh : sy,fw,fh,left,top,fw,fh);
  const c = Math.cos(pose.angle), s = Math.sin(pose.angle);
  const muzzle = { x:gx+sign*(bx*c-by*across*s), y:gy+bx*s+by*across*c, dx:sign*c, dy:s };
  if (flash >= 0) {
    const effect = weapon.flash || manifest.effects.muzzle;
    const [w, h] = effect.frameSize;
    const s = weapon.flashScale;
    ctx.save();
    ctx.translate(muzzle.x,muzzle.y);
    ctx.scale(sign,1);
    ctx.rotate(pose.angle);
    ctx.drawImage(images.get(effect.path), flash * w, 0, w, h,
      -Math.round(effect.anchor[0]*s),-Math.round(effect.anchor[1]*s),Math.round(w*s),Math.round(h*s));
    ctx.restore();
  }
  return muzzle;
}

export function fitCanvas(canvas, container, integer = true) {
  const ratio = Math.min(container.clientWidth / canvas.width, container.clientHeight / canvas.height);
  const scale = integer && ratio >= 1 ? Math.floor(ratio) : ratio;
  canvas.style.width = Math.floor(canvas.width * scale) + 'px';
  canvas.style.height = Math.floor(canvas.height * scale) + 'px';
}
