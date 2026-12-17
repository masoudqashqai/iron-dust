// Positions are native world pixels. Composition is measured from the left.
const defaults = {
  rightFraction:.33, leftFraction:.67, deadZone:20,
  minPan:.36, maxPan:1.12, panSpeed:410, rampTime:.16,
  edgeMargin:96, maxSeparation:896, softZone:96,
};
const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x));

// Integral of smoothstep velocity over a ramp of length r, in seconds.
function ramp(t,r) {
  if (t<=0) return 0;
  if (t>=r) return t-r/2;
  const u=t/r;
  return r*u*u*u*(1-u/2);
}
function blend(t,r) {
  const u=clamp(t/r,0,1);
  return u*u*(3-2*u);
}

export class HorizontalCamera {
  constructor(world, viewport, options = {}) {
    this.width = viewport.width;
    this.height = viewport.height;
    this.end = Math.max(0,world.width-this.width);
    this.settings = { ...defaults, ...options };
    const {edgeMargin,maxSeparation} = this.settings;
    this.maxSeparation = Math.min(maxSeparation,this.width-2*edgeMargin);
    this.reset();
  }
  reset(left = 0) {
    this.position = this.target = clamp(left,0,this.end);
    this.x = Math.round(this.position);
    this.y = 0;
    this.previous = this.intent = null;
    this.travel = this.direction = 0;
    this.velocity = this.tracking = 0;
    this.pan = null;
  }

  // Ease from the current velocity to a cruise, then into the runner's
  // velocity. Include travel during the pan in the distance budget so a
  // moving destination cannot produce a second surge halfway through.
  panTo(target,speed,dt,reframe) {
    const {minPan,maxPan,panSpeed,rampTime}=this.settings;
    if (reframe || Math.abs(speed-this.tracking)>1e-6 ||
        Math.abs(target-this.target-speed*dt)>1e-6) {
      const gap=target-speed*dt-this.position;
      const duration=clamp(Math.abs(gap)/panSpeed+rampTime,minPan,maxPan);
      // When braking, fit the deceleration inside the remaining distance.
      // A negative cruise here would drift back after reaching a stop.
      const braking=speed===0 && gap*this.velocity>0;
      const r=braking ? Math.min(rampTime,duration/2,2*gap/this.velocity)
        : Math.min(rampTime,duration/4);
      const cruise=(gap+speed*duration-(this.velocity+speed)*r/2)/(duration-r);
      this.pan={from:this.position,start:this.velocity,cruise,duration,r,age:0};
      this.tracking=speed;
    }
    this.target=target;
    const p=this.pan;
    if (!p || p.age+dt>=p.duration) {
      this.pan=null;
      this.position=target;
      this.velocity=speed;
      return;
    }
    p.age+=dt;
    const {from,start,cruise,duration,r,age}=p;
    const end=age-duration+r;
    this.position=from+start*age+(cruise-start)*ramp(age,r)+(speed-cruise)*ramp(end,r);
    this.velocity=start+(cruise-start)*blend(age,r)+(speed-cruise)*blend(end,r);
  }

  // Only reduce outward travel. The partner never moves as a side effect,
  // and walking back toward them always works at full speed.
  limitTravel(x, travel, partnerX) {
    if ((x-partnerX)*travel<=0) return travel;
    const room = Math.max(0,this.maxSeparation-Math.abs(x-partnerX));
    const {softZone} = this.settings;
    if (room>=softZone && Math.abs(travel)<=room) return travel;
    const scale = softZone ? clamp(room/softZone,.15,1) : 1;
    return Math.sign(travel)*Math.min(room,Math.abs(travel)*scale);
  }

  // Only actual displacement counts. A facing change, a short correction
  // or a hit cannot flip the view. Opposing travel requests a neutral view.
  follow(dt, subjects, companion = null) {
    if (!subjects.length) {
      this.previous = this.intent = this.pan = null;
      this.travel = this.velocity = this.tracking = 0;
      return;
    }
    if (dt<=0) return;
    let left = Infinity, right = -Infinity;
    const slides=[];
    for (const actor of subjects) {
      left = Math.min(left,actor.x);
      right = Math.max(right,actor.x);
      if (actor.slideRemaining>0) slides.push({actor,x:actor.x});
    }
    const {deadZone,rightFraction,leftFraction,edgeMargin,rampTime} = this.settings;
    const previous=this.previous;
    const changed = previous?.count!==subjects.length;
    const dl = changed ? 0 : left-previous.left;
    const dr = changed ? 0 : right-previous.right;
    this.previous = {left,right,count:subjects.length,slides};
    const distance = Math.max(Math.abs(dl),Math.abs(dr));
    const intent = distance===0 ? null : dl*dr<0 ? 0 : Math.sign(dl+dr);
    if (intent!==this.intent) {
      this.intent = intent;
      this.travel = 0;
    }
    const before = this.travel;
    this.travel += distance;
    const moving = distance>0 && this.travel>=deadZone;
    if (moving) this.direction = intent;

    // Restrict the target and the in-flight pan to the interval in which
    // both players fit. At either world end, clamping takes precedence.
    // In CPU mode only, P1 drives the pan while both bodies still constrain the edges.
    const low = clamp(Math.max(right,companion?.x ?? right)+edgeMargin-this.width,0,this.end);
    const high = clamp(Math.min(left,companion?.x ?? left)-edgeMargin,0,this.end);
    const reframe=changed || (moving && before<deadZone);
    let target=this.target, speed=0;
    if (moving || changed) {
      const fraction = this.direction>0 ? rightFraction : this.direction<0 ? leftFraction : .5;
      target=(left+right)/2-Math.round(this.width*fraction);
      const bound=target<low ? right : target>high ? left : null;
      speed=(target<low ? dr : target>high ? dl : (dl+dr)/2)/dt;
      target=clamp(target,low,high);
      if (target===0 || target===this.end) speed=0;
      else if (!reframe && previous.slides.length) {
        // A ramp to rest covers velocity * rampTime/2. Begin braking at
        // that exact point, even when it falls partway through this tick.
        // Keep a running partner's share of the midpoint velocity intact.
        const frame=dt;
        const byEnd=(a,b)=>a.actor.slideRemaining-b.actor.slideRemaining;
        for (const {actor,x} of previous.slides.sort(byEnd)) {
          const remaining=actor.slideRemaining;
          const braking=rampTime/2-remaining;
          if (braking<=0 || (bound!==null && actor.x!==bound)) continue;
          if (dt>braking) {
            this.panTo(target-speed*braking,speed,dt-braking,false);
            dt=braking;
          }
          // A partial final step contributes its real displacement only.
          const velocity=(actor.x-x)/frame/(bound===null ? subjects.length : 1);
          target+=velocity*remaining;
          speed-=velocity;
        }
      }
      // Brake into a fixed world end instead of running into a hard stop.
      if (target+speed*rampTime/2<=0) { target=0; speed=0; }
      else if (target+speed*rampTime/2>=this.end) { target=this.end; speed=0; }
      if (moving && reframe) {
        // Finish the old motion up to the exact threshold crossing.
        const held=dt*(deadZone-before)/distance;
        this.panTo(this.target,0,held,false);
        dt-=held;
      }
    } else if (this.tracking) {
      // Allow room to brake even if input stops just before a pan ends.
      // Keep any unfinished look-ahead, without pulling back after braking.
      const coast=this.velocity*rampTime/2;
      const gap=target-this.position;
      if (gap*coast>=0 && Math.abs(gap)<Math.abs(coast)) target+=clamp(coast-gap,-deadZone,deadZone);
    }
    this.panTo(clamp(target,low,high),speed,dt,reframe);
    this.position = clamp(this.position,low,high);
    this.x = Math.round(this.position);
  }
}
