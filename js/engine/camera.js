// Positions are native world pixels. Composition is measured from the left.
const defaults = {
  rightFraction:.30, leftFraction:.70, deadZone:20,
  minPan:.18, maxPan:.56, panSpeed:820,
  edgeMargin:96, maxSeparation:896, softZone:96,
};
const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x));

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
    this.pan = null;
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
  follow(dt, subjects) {
    if (!subjects.length) {
      this.previous = this.intent = this.pan = null;
      this.travel = 0;
      return;
    }
    if (dt<=0) return;
    let left = Infinity, right = -Infinity;
    for (const {x} of subjects) {
      left = Math.min(left,x);
      right = Math.max(right,x);
    }
    const {deadZone,rightFraction,leftFraction,edgeMargin,minPan,maxPan,panSpeed} = this.settings;
    const changed = this.previous?.count!==subjects.length;
    const dl = changed ? 0 : left-this.previous.left;
    const dr = changed ? 0 : right-this.previous.right;
    this.previous = {left,right,count:subjects.length};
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
    const low = clamp(right+edgeMargin-this.width,0,this.end);
    const high = clamp(left-edgeMargin,0,this.end);
    if (moving || changed) {
      const fraction = this.direction>0 ? rightFraction : this.direction<0 ? leftFraction : .5;
      // Round the two anchors separately to keep a running sprite pixel-stable.
      this.target = Math.round((left+right)/2)-Math.round(this.width*fraction);
    }
    this.target = clamp(this.target,low,high);
    if (changed || (moving && before<deadZone)) {
      const duration = clamp(Math.abs(this.target-this.position)/panSpeed,minPan,maxPan);
      this.pan = {from:this.position,duration,age:0};
      // Only the portion of the tick after crossing the travel threshold counts.
      if (moving) dt *= (this.travel-deadZone)/distance;
    }
    let next = this.target;
    if (this.pan) {
      const t = Math.min(1,(this.pan.age+=dt)/this.pan.duration);
      next = this.pan.from + (this.target-this.pan.from)*t*t*(3-2*t);
      if (t===1) this.pan = null;
    }
    this.position = clamp(next,low,high);
    this.x = Math.round(this.position);
  }
}
