import {survival} from '../engine/survival.js';
import {bounds} from './navigation.js';

export const facing = actor => actor.direction==='left' ? -1 : 1;
export const visible = (x,view) => x>=view.x && x<=view.x+view.width;
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);

// The sandbox has a continuous floor and permeable decks. Only a solid volume
// blocks a sight line. Actual impacts are still decided by the projectile engine.
function clear(world,x,y,dx,dy) {
  for (const p of world.platforms) {
    if (p.kind!=='solid') continue;
    let lo=0, hi=1;
    for (const [start,delta,min,max] of [[x,dx,p.x,p.x+p.width],[y,dy,p.y,p.y+p.height]]) {
      if (!delta) {
        if (start<min || start>max) hi=-1;
      } else {
        const a=(min-start)/delta, b=(max-start)/delta;
        lo=Math.max(lo,Math.min(a,b));
        hi=Math.min(hi,Math.max(a,b));
      }
    }
    if (lo<=hi) return false;
  }
  return true;
}

export function shot(actor,target,weapon) {
  const dx=target.x-actor.x, x=Math.abs(dx), dy=target.y-actor.y;
  const reach=weapon.range || weapon.projectileSpeed*weapon.lifetime;
  if (Math.hypot(x,dy)>reach+22 || !clear(actor.world,actor.x,actor.y-44,dx,dy)) return null;
  if (Math.abs(dy)<27) {
    // At point blank a muzzle can already be on the far side of the dummy.
    if (x<(actor.id==='id-01' ? 77 : 49)) return null;
    return {dir:Math.sign(dx),vertical:0};
  }
  if (dy>0 && actor.grounded && !actor.onDeck) return null;
  const vertical=Math.sign(dy);
  if (x<14) return {dir:0,vertical};
  // Octants only. Upward diagonals require walking, deck diagonals lock the feet.
  if (Math.abs(x-Math.abs(dy))<=31) return {dir:Math.sign(dx),vertical};
  return null;
}

export function chooseTarget(a,h,world,weapon,avoid,current=null) {
  let best=null, value=-Infinity;
  for (const t of world.range.targets) {
    if (t.hp<=0 || t.respawn || t===avoid || !visible(t.x,world.camera)) continue;
    const d=distance(t,a), near=distance(t,h);
    if (d>world.camera.width*.44 || Math.abs(t.x-h.x)>world.camera.width*.49) continue;
    const behind=Math.sign(t.x-h.x)!==facing(h);
    const available=shot(a,t,weapon);
    if (!available && Math.abs(t.y-a.y)>40 && a.support) {
      const [lo,hi]=bounds(a.world,a.support);
      if (t.x<lo-14 || t.x>hi+14 || Math.abs(t.x-h.x)>world.camera.width*.25 ||
          (h.support===a.support && Math.abs(t.x-h.x)<54)) continue;
    }
    const score=500-d-.28*near-.42*Math.abs(t.y-a.y)+(t===current ? 95 : 0)
      +(available ? 109 : 0)+(facing(a)===Math.sign(t.x-a.x) ? 27 : 0)
      +(near<160 ? 80 : 0)+(t.travel ? 32 : 0)
      +(behind ? (h.sinceShot<.5 ? 151 : 40) : 0)
      +(t.maxHP>20 ? 74 : 0)+(h.vitals.hurt && near<240 ? 120 : 0);
    if (score>value) { best=t; value=score; }
  }
  return best;
}

export function usefulPickup(a,h,world,avoid) {
  const v=a.vitals, partner=h.vitals;
  let best=null, value=0;
  for (const item of world.field.items) {
    if (item.wait || !item.support || item===avoid || !visible(item.x,world.camera)) continue;
    const dist=distance(a,item), near=distance(h,item);
    if (dist>220 || Math.abs(item.x-h.x)>260) continue;
    const share=partner.active && near<170 && near<dist+70;
    let benefit=0;
    if (item.category==='H') {
      if (v.hp>=v.maxHP || (share && partner.hp<partner.maxHP && partner.hp<=v.hp)) continue;
      benefit=v.hp<=3 ? 360 : 207;
    } else if (item.category==='1UP') {
      if (v.lives>=survival.maxLives || (share && partner.lives<=v.lives)) continue;
      benefit=170;
    } else {
      if (share || v.hp<=2 || a.level===2) continue;
      if (item.category===a.category) benefit=166;
      else if (a.category==='D' && item.category!=='S') benefit=119;
    }
    const score=benefit-dist-(item.support===a.support ? 0 : 17);
    if (score>value) { value=score; best=item; }
  }
  return best;
}

// Only react to already visible bolts in this lane. No access to emitter clocks.
export function incoming(a,hero,world,dir) {
  const {width,height,crouchHeight}=hero.collision;
  const vx=dir*a.motion.speed;
  for (const bolt of world.training.bolts) {
    const gap=bolt.x-a.x-width/2-bolt.radius, dy=a.y-bolt.y;
    if (gap<0 || gap>186 || dy<0 || dy>height+bolt.radius || !visible(bolt.x,world.camera)) continue;
    const close=bolt.speed+vx;
    if (close>0 && gap/close<.37) return {bolt,high:dy>crouchHeight+bolt.radius};
  }
  return null;
}
