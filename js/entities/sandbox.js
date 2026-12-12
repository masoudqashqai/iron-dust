import { ground, oneWay } from '../engine/platforms.js';
import { advanceShots, volley } from '../engine/projectiles.js';

const lower = oneWay(220,407,522);
const upper = oneWay(400,288,576);

export const arena = {
  width: 1152, height: 648, ground: ground(526),
  get floor() { return this.ground.y; },
  dummyHP: 10, respawnTime: 1.8, damageDuration: .5, recoveryTime: 6,
  platforms: [lower, upper],
};

function targets() {
  const dummy = (x, y, {travel=0, maxHP=arena.dummyHP, cluster=false}={}) => ({
    x, y, home:x, travel, phase:0, hp:maxHP, maxHP, cluster, respawn:0, flash:0, spawned:0,
  });
  const group = x => dummy(x,upper.y,{cluster:true});
  return [dummy(102,arena.floor), group(875), dummy(850,arena.floor,{travel:154}),
    dummy(338,arena.floor), dummy(660,lower.y), group(815), group(935),
    dummy(1102,arena.floor,{maxHP:100})];
}

export class Range {
  constructor() {
    this.countStreak = true;
    this.time = this.sequence = 0;
    this.targets = targets();
    this.shots = [];
    this.hits = [];
    this.blasts = [];
    this.discharges = [];
  }
  launch(actor, muzzle, weapon) {
    if (actor.vitals && !actor.vitals.active) return;
    if (weapon.pellets>1) {
      const {x,y,dx,dy}=muzzle;
      this.discharges.push({x,y,angle:Math.atan2(dy,dx),age:0,weapon});
    }
    const shots = volley(actor,muzzle,weapon,this.time,++this.sequence);
    for (const shot of shots) shot.life = actor.vitals?.life;
    this.shots.push(...shots);
  }
  damage(shot,target,point,amount,penetrated,splash) {
    const damage = Math.min(target.hp,amount);
    target.hp -= damage;
    target.flash = target.hp ? .05 : 0;
    shot.owner.hits++;
    shot.owner.damage += damage;
    if (!target.hp) {
      target.respawn = arena.respawnTime;
      shot.owner.kills++;
      // A late projectile can still destroy a dummy, but a new life starts clean.
      const { vitals } = shot.owner;
      if (this.countStreak && vitals && shot.life===vitals.life) vitals.takedown();
    }
    this.hits.push({ ...point, target, center:target.x, top:target.y-110, age:0, damage,
      weapon:shot.weapon, projectile:shot.projectile, volley:shot.volley, penetrated, splash,
      index:shot.owner.hits, player:shot.owner.player, destroyed:!target.hp });
  }
  update(dt) {
    this.time += dt;
    const bodies = [];
    for (const target of this.targets) {
      if (target.respawn > 0) {
        target.respawn = Math.max(0, target.respawn - dt);
        if (target.respawn < 1e-9) {
          target.respawn = 0;
          target.hp = target.maxHP;
          // A round already in flight cannot hit the next life of this dummy.
          target.spawned = this.time;
        }
        continue;
      }
      target.flash = Math.max(0, target.flash - dt);
      const start = target.x;
      target.phase += dt;
      target.x = target.home + target.travel * Math.sin(target.phase * .94);
      bodies.push({target, x:start-21, y:target.y-78, width:42, height:72,
        vx:dt ? (target.x-start)/dt : 0});
    }
    this.hits = this.hits.filter(hit => (hit.age += dt) < arena.damageDuration);
    this.discharges = this.discharges.filter(fx => (fx.age += dt) < .16);
    this.blasts = this.blasts.filter(blast => (blast.age += dt) < .6);
    this.shots = advanceShots(this.shots,dt,arena,bodies,this.damage.bind(this),
      (shot,{x,y})=>this.blasts.push({x,y,age:0,weapon:shot.weapon}));
  }
}
