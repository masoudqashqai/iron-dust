// The three left-travelling test lanes share the Range 03 wall panel.
export const station = { x:1930, end:1595 };
const { x:wall, end } = station;
export const trainingLanes = [
  { y:342, category:'projectile', radius:4, speed:250, delay:1.50, interval:3.8, warning:.50 },
  { y:461, category:'projectile', radius:4, speed:240, delay: .72, interval:3.8, warning:.50 },
  { y:496, category:'heavy',      radius:7, speed:172, delay:2.20, interval:3.8, warning:.85 },
];
const pad = { x:wall, y:516, width:38, height:10 };
const padDelay = 1.2;

// Intersect the live part of the flight with both axes in the moving
// fighter's frame. The actual pose (including a fresh slide) sets the size.
function contact(bolt, body, start, stop) {
  const { speed, y, radius:r, born } = bolt;
  const { box, x0, y0, vx, vy } = body;
  let enter = Math.max(0,born-start), exit = stop-start;
  const x = wall-speed*(start-born);
  for (const [pos,rate,lo,hi] of [
    [x-x0,-speed-vx,-box.width/2-r,box.width/2+r],
    [y-y0,-vy,-box.height-r,r],
  ]) {
    if (!rate) {
      if (pos<lo || pos>hi) return Infinity;
      continue;
    }
    const a = (lo-pos)/rate, b = (hi-pos)/rate;
    enter = Math.max(enter,Math.min(a,b));
    exit = Math.min(exit,Math.max(a,b));
  }
  return enter<=exit ? start+enter : Infinity;
}

export class Training {
  constructor(lanes = trainingLanes) {
    if (lanes.some(l=>!(l.speed>0 && l.interval>0 && l.delay>=0))) {
      throw new RangeError('Training lanes need positive speed and interval, and a nonnegative delay');
    }
    this.lanes = lanes.map(lane=>({ ...lane, x:wall, end, next:lane.delay }));
    this.pad = pad;
    this.enabled = true;
  }
  get enabled() { return this.on; }
  set enabled(value) {
    if (value===this.on) return;
    this.on = value;
    this.reset();
  }
  reset() {
    this.time = 0;
    this.bolts = [];
    this.previous = new WeakMap();
    for (const lane of this.lanes) lane.next = lane.delay;
  }
  get hazards() { return this.enabled ? [pad] : []; }
  get hostiles() {
    return this.bolts.map(({x,y,radius:r})=>({ x:x-r, y:y-r, width:2*r, height:2*r }));
  }
  update(dt,actors,heroes) {
    if (!this.enabled || dt<=0) return;
    const start = this.time;
    this.time += dt;
    const bodies = [];
    for (const actor of actors) {
      if (actor.player===null || actor.preview || !actor.vitals.active) {
        this.previous.delete(actor);
        continue;
      }
      const {x,y} = actor;
      const {x:x0,y:y0} = this.previous.get(actor) || actor;
      bodies.push({ actor, box:actor.hitbox(heroes[actor.id]), x0, y0, vx:(x-x0)/dt, vy:(y-y0)/dt });
      this.previous.set(actor,{x,y});
    }
    for (const lane of this.lanes) {
      while (lane.next<=this.time) {
        const {y,category,speed,radius} = lane;
        this.bolts.push({y,category,speed,radius,born:lane.next});
        lane.next += lane.interval;
      }
    }
    const contacts = [];
    for (const bolt of this.bolts) {
      const stop = Math.min(this.time,bolt.born+(wall-end)/bolt.speed);
      for (const body of bodies) {
        const time = contact(bolt,body,start,stop);
        if (time!==Infinity) contacts.push({time,bolt,actor:body.actor});
      }
      bolt.x = wall-bolt.speed*(this.time-bolt.born);
    }
    contacts.sort((a,b)=>a.time-b.time || a.actor.player-b.actor.player);
    for (const {time,bolt,actor} of contacts) {
      if (bolt.spent || !actor.vitals.active) continue;
      // Even a protected fighter intercepts a bolt. It cannot emerge on the
      // far side, hit a co-op partner or reapply after the timer expires.
      bolt.spent = true;
      const impact = { x:wall-bolt.speed*(time-bolt.born), y:bolt.y };
      actor.vitals.damage({category:bolt.category,source:bolt,impact,direction:-1,
        impactAge:Math.max(0,this.time-time)});
    }
    this.bolts = this.bolts.filter(b=>!b.spent && b.x>end);
    for (const {actor,box} of bodies) {
      if (!actor.vitals.active || box.x>=pad.x+pad.width || box.x+box.width<=pad.x ||
          box.y>=pad.y+pad.height || box.y+box.height<=pad.y) continue;
      // The old guard spaced pad contacts after any damaging hit, including a
      // bolt. Keep that delay local to the pad so ordinary attacks can resume.
      if (actor.vitals.hit?.age < padDelay-1e-9) continue;
      const impact = {x:Math.min(pad.x+pad.width,Math.max(pad.x,actor.x)),y:pad.y};
      actor.vitals.damage({category:'contact',source:pad,impact,direction:0});
    }
  }
}
