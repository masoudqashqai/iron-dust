import { ground, oneWay } from '../engine/platforms.js';
import { advanceShots, volley } from '../engine/projectiles.js';
import { chooseSpawn } from '../engine/survival.js';

export const viewport = { width:1152, height:648 };

// Two stacked stations and a shorter transfer deck. Both fighters can
// clear the gaps on the lower route without changing their jump arcs.
const lower = oneWay(220,407,516);
const upper = oneWay(400,288,450);
const bridge = oneWay(848,407,340);
const firingDeck = oneWay(1296,407,504);
const gallery = oneWay(1408,288,448);
const floor = ground(526);

export const arena = {
  width: 2304, height: 648, ground: floor,
  get floor() { return this.ground.y; },
  dummyHP: 10, respawnTime: 1.8, damageDuration: .5, recoveryTime: 6,
  platforms: [lower, upper, bridge, firingDeck, gallery],
  supplies: [
    ['M',270,floor], ['S',260,lower], ['D',764,upper], ['E',1020,bridge],
    ['H',1344,floor], ['1UP',1472,gallery], ['S',1536,firingDeck], ['H',2080,floor],
  ],
  // Keep landing points out of the three active lanes and off the shock pad.
  spawns: [
    ...[174,448,581,824,1016,1220,1472,2010,2160].map(x=>({x,support:floor})),
    {x:480,support:lower}, {x:572,support:lower}, {x:436,support:upper}, {x:650,support:upper},
    {x:924,support:bridge}, {x:1128,support:bridge}, {x:1376,support:firingDeck},
    {x:1552,support:gallery}, {x:1818,support:gallery},
  ],
};

export function rangeSpawn(actor, hero, camera, training, partner) {
  const near = partner?.vitals.active ? partner : null;
  const margin = camera.settings.edgeMargin;
  const points = arena.spawns.filter(({x}) =>
    x>=camera.x+margin && x<=camera.x+camera.width-margin &&
    (!near || Math.abs(near.x-x)<=camera.maxSeparation));
  // When nobody else is alive, return close to the fall on the same route.
  if (!near) {
    const distance = p => Math.hypot(p.x-actor.x,p.support.y-actor.y);
    points.sort((a,b)=>distance(a)-distance(b));
  }
  return chooseSpawn(actor,hero,points,{
    camera, near, hazards:training.hazards, hostiles:training.hostiles,
  });
}

let nextDummy=0;
function targets() {
  const dummy = (x, y, archetype, {travel=0, maxHP=arena.dummyHP, cluster=false}={}) => ({
    x, y, home:x, travel, phase:0, hp:maxHP, maxHP, cluster, respawn:0, flash:0, spawned:0,
    archetype, rewardId:'dummy/'+ ++nextDummy,
  });
  const group = (x,key) => dummy(x,gallery.y,key,{cluster:true});
  return [dummy(102,arena.floor,'A'), group(1712,'E'), dummy(1104,arena.floor,'C',{travel:154}),
    dummy(338,arena.floor,'A'), dummy(660,lower.y,'B'), group(1652,'D'), group(1772,'F'),
    {...dummy(2232,arena.floor,'F',{maxHP:100}),material:'armor'}];
}

export class Range {
  constructor(score=null,feedback=null) {
    if (score && !score.practice) throw new Error('Sandbox requires a practice run');
    this.score=score;
    this.feedback=feedback;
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
    this.feedback?.fired(actor,muzzle,weapon);
  }
  damage(shot,target,point,amount,penetrated,splash) {
    if (target.hp<=0) return;
    const damage = Math.min(target.hp,amount);
    target.hp -= damage;
    target.flash = target.hp ? .05 : 0;
    shot.owner.hits++;
    shot.owner.damage += damage;
    if (!target.hp) {
      target.respawn = arena.respawnTime;
      shot.owner.kills++;
      const { vitals } = shot.owner;
      if (this.score) {
        this.score.defeat({
          source:'training',eligible:true,id:target.rewardId,archetype:target.archetype,
          player:shot.owner.player,life:shot.life,countStreak:this.countStreak,
          at:{x:target.x,y:target.y-55},
        });
      } else if (this.countStreak && vitals && shot.life===vitals.life) vitals.takedown();
    }
    this.hits.push({ ...point, target, center:target.x, top:target.y-110, age:0, damage,
      weapon:shot.weapon, projectile:shot.projectile, volley:shot.volley, penetrated, splash,
      index:shot.owner.hits, player:shot.owner.player, destroyed:!target.hp });
    this.feedback?.hit(shot,point,target,penetrated,splash);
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
          target.rewardId = 'dummy/'+ ++nextDummy;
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
      (shot,{x,y})=>{
        this.blasts.push({x,y,age:0,weapon:shot.weapon});
        this.feedback?.blast(shot,{x,y});
      },
      (shot,point)=>this.feedback?.impact(shot,point,'metal'));
  }
}
