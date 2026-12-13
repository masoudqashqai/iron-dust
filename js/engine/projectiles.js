const spreadPattern = [0,-.25,.25,-.5,.5,.125,-.125];

// World coordinates are pixels and seconds. Each pellet owns its flight,
// contacts and remaining lifetime. All share the immutable launch definition.
export function volley(owner, {x,y,dx,dy}, weapon, born, sequence) {
  const { projectileSpeed:speed, pellets=1, spread=0, projectile, damage } = weapon;
  const heading = Math.atan2(dy,dx);
  const cone = spread * Math.PI / 180;
  let drift = 0;
  if (pellets === 1 && cone) {
    // Alternate around the crosshair, independent of frame rate and of P2.
    const step = owner.spreadStep ?? 0;
    drift = spreadPattern[step];
    owner.spreadStep = (step+1) % spreadPattern.length;
  }
  const lifetime = Math.min(weapon.lifetime || Infinity, weapon.range ? weapon.range/speed : Infinity);
  // Snap axial components so a vertical shot stays on its exact column.
  const component = n => Math.abs(n)<1e-12 ? 0 : n*speed;
  return Array.from({length:pellets}, (_,i) => {
    const angle = heading + cone * (pellets === 1 ? drift : i/(pellets-1)-.5);
    return { x, y, vx:component(Math.cos(angle)), vy:component(Math.sin(angle)),
      speed, owner, damage, projectile, weapon, born, volley:sequence,
      age:0, distance:0, lifetime, gravity:weapon.gravity || 0,
      pierced:weapon.penetration ? new Set() : null };
  });
}

// Clip against the time interval where the point is horizontally inside
// the moving box. Solve y(t) over that interval, including a possible apex.
// This also catches entry and exit on the same side in a single frame.
function contact(shot, box, limit) {
  let start=0, end=limit;
  const vx=shot.vx - (box.vx || 0);
  if (vx) {
    const t0 = (box.x-shot.x)/vx, t1 = (box.x+box.width-shot.x)/vx;
    start = Math.max(start, Math.min(t0,t1));
    end = Math.min(end, Math.max(t0,t1));
    if (start>end) return Infinity;
  } else if (shot.x<box.x || shot.x>box.x+box.width) return Infinity;

  const g=shot.gravity, vy=shot.vy+g*start;
  const y=shot.y+start*(shot.vy+.5*g*start);
  const bottom=box.y+box.height;
  if (y>=box.y && y<=bottom) return start;
  const above=y<box.y;
  const delta=(above ? box.y : bottom)-y;
  let t;
  if (!g) {
    if (!vy || (vy>0)!==above) return Infinity;
    t = delta/vy;
  } else {
    const d=vy*vy+2*g*delta;
    if (d<0 || (!above && vy>=0)) return Infinity;
    t = ((above ? 1 : -1)*Math.sqrt(d)-vy)/g;
  }
  return start+t<=end ? start+t : Infinity;
}

function eligible(shot, target) {
  return target.hp>0 && target.player==null && target!==shot.owner &&
    (target.spawned ?? 0)<=shot.born && !shot.pierced?.has(target);
}

function detonate(shot, point, direct, bodies, time, hit, blast) {
  const {radius,splash}=shot.weapon;
  blast(shot,point);
  for (const box of bodies) {
    if (box.target===direct || !eligible(shot,box.target)) continue;
    // Measure to the nearest point on the victim, even for ground impacts.
    const left=box.x+(box.vx || 0)*time;
    const x=Math.max(left,Math.min(point.x,left+box.width));
    const y=Math.max(box.y,Math.min(point.y,box.y+box.height));
    const distance=Math.hypot(x-point.x,y-point.y);
    if (distance>=radius || !splash) continue;
    const damage=Math.ceil(splash*(1-distance/radius));
    hit(shot,box.target,{x,y,angle:Math.atan2(point.y-y,point.x-x)},damage,false,true);
  }
}

function move(shot,t) {
  const {vx,vy,gravity:g}=shot;
  shot.age += t;
  shot.x += vx*t;
  shot.y += (vy+.5*g*t)*t;
  shot.vy += g*t;
  if (!g) shot.distance += shot.speed*t;
  else {
    // Integral of speed along the curve. Trails stay the same length at
    // different refresh rates, including at the peak of a vertical toss.
    const arc = v => (v*Math.hypot(vx,v)+(vx ? vx*vx*Math.asinh(v/Math.abs(vx)) : 0)) / 2;
    shot.distance += (arc(shot.vy)-arc(vy))/g;
  }
}

// Pass only eligible damage bodies, separately from scenery. On-hit callbacks
// resolve HP immediately, so another projectile can pass a just-destroyed box.
export function advanceShots(shots, dt, world, bodies, hit, blast, surface) {
  const contacts=[];
  const solids=world.platforms.filter(p=>p.kind==='solid');
  solids.push({x:0,y:world.ground.y,width:world.width,height:Infinity});
  for (const shot of shots) {
    const limit=Math.min(dt,shot.lifetime-shot.age);
    let stop=Infinity;
    for (const wall of solids) stop=Math.min(stop,contact(shot,wall,limit));
    if (stop!==Infinity) contacts.push({shot,time:stop});
    for (const box of bodies) {
      if (!eligible(shot,box.target)) continue;
      const time=contact(shot,box,limit);
      if (time<stop) contacts.push({shot,time,target:box.target});
    }
  }
  // Resolve by contact time, independent of target order or weapon speed.
  // Stable ties follow firing order. A target killed earlier is skipped.
  contacts.sort((a,b)=>a.time-b.time);
  for (const {shot,time,target} of contacts) {
    if (shot.spent || (target && !eligible(shot,target))) continue;
    const point = {
      x:shot.x+shot.vx*time, y:shot.y+(shot.vy+.5*shot.gravity*time)*time,
      angle:Math.atan2(-shot.vy-shot.gravity*time,-shot.vx),
    };
    const through=!!(target && shot.pierced && shot.pierced.size<shot.weapon.penetration);
    if (target) hit(shot,target,point,shot.damage,through,false);
    else if (!shot.weapon.radius) surface?.(shot,point);
    if (through) {
      shot.pierced.add(target);
      continue;
    }
    if (shot.weapon.radius) detonate(shot,point,target,bodies,time,hit,blast);
    move(shot,time);
    shot.spent=true;
  }
  return shots.filter(shot=>{
    if (shot.spent) return false;
    move(shot,Math.min(dt,shot.lifetime-shot.age));
    return shot.age+1e-10<shot.lifetime && shot.x>=0 && shot.x<=world.width &&
      (shot.y>=0 || shot.gravity>0) && shot.y<=world.ground.y;
  });
}
