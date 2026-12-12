import { ground, oneWay } from '../engine/platforms.js';

const lower = oneWay(220,407,522);
const upper = oneWay(400,288,576);

export const arena = {
  width: 1152, height: 648, ground: ground(526),
  get floor() { return this.ground.y; },
  dummyHP: 10, respawnTime: 1.8, damageDuration: .5,
  platforms: [lower, upper],
};

function targets() {
  const dummy = (x, y, travel = 0) => ({
    x, y, home:x, travel, phase:0, hp:arena.dummyHP, respawn:0, flash:0,
  });
  return [dummy(102, arena.floor), dummy(875, upper.y), dummy(880, arena.floor, 154),
    dummy(338, arena.floor), dummy(660, lower.y)];
}

// Clip the complete segment against each target. Fast shots can cross a
// corner between frames, and only the nearest hit should take damage.
function impact(shot, target, dt) {
  let enter = 0, exit = dt;
  for (const [pos, speed, lo, hi] of [
    [shot.x, shot.vx, target.x-21, target.x+21],
    [shot.y, shot.vy, target.y-78, target.y-6],
  ]) {
    if (!speed) {
      if (pos < lo || pos > hi) return Infinity;
    } else {
      const t0 = (lo-pos)/speed, t1 = (hi-pos)/speed;
      enter = Math.max(enter, Math.min(t0,t1));
      exit = Math.min(exit, Math.max(t0,t1));
    }
  }
  return enter <= exit ? enter : Infinity;
}

export class Range {
  constructor() {
    this.targets = targets();
    this.shots = [];
    this.hits = [];
  }
  launch(actor, { x, y, dx, dy }, { projectileSpeed:speed, damage, projectile }) {
    this.shots.push({ x, y, vx:dx*speed, vy:dy*speed, owner:actor,
      speed, distance:0, damage, projectile });
  }
  update(dt) {
    for (const target of this.targets) {
      if (target.respawn > 0) {
        target.respawn = Math.max(0, target.respawn - dt);
        if (!target.respawn) target.hp = arena.dummyHP;
        continue;
      }
      target.flash = Math.max(0, target.flash - dt);
      target.phase += dt;
      target.x = target.home + target.travel * Math.sin(target.phase * .94);
    }
    this.hits = this.hits.filter(hit => (hit.age += dt) < arena.damageDuration);
    this.shots = this.shots.filter(shot => {
      let first = Infinity, hit;
      for (const target of this.targets) {
        if (!target.hp) continue;
        const t = impact(shot, target, dt);
        if (t < first) { first = t; hit = target; }
      }
      const elapsed = Math.min(dt, first);
      shot.x += shot.vx * elapsed;
      shot.y += shot.vy * elapsed;
      shot.distance += shot.speed * elapsed;
      if (!hit) return shot.x >= 0 && shot.x <= arena.width && shot.y >= 0 && shot.y <= arena.floor;
      const damage = Math.min(hit.hp, shot.damage);
      hit.hp -= damage;
      hit.flash = hit.hp ? .05 : 0;
      shot.owner.hits++;
      shot.owner.damage += damage;
      if (!hit.hp) { hit.respawn = arena.respawnTime; shot.owner.kills++; }
      this.hits.push({ x:shot.x, y:shot.y, center:hit.x, top:hit.y-110, age:0, damage,
        projectile:shot.projectile, angle:Math.atan2(-shot.vy,-shot.vx), index:shot.owner.hits,
        player:shot.owner.player, destroyed:!hit.hp });
      return false;
    });
  }
}
