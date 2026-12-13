// Distances are native world pixels. Smoothing is a time constant in seconds.
const defaults = {
  deadZone:176, smoothing:.08, maxSpeed:540,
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

  // Supply only active subjects. Hold the last view during a solo collapse.
  follow(dt, subjects) {
    if (!subjects.length || dt<=0) return;
    let left = Infinity, right = -Infinity;
    for (const {x} of subjects) {
      left = Math.min(left,x);
      right = Math.max(right,x);
    }
    const {deadZone,smoothing,maxSpeed,edgeMargin} = this.settings;
    const center = (left+right-this.width)/2;
    const zone = Math.min(deadZone/2,(this.width-(right-left))/2-edgeMargin);
    const previous = this.target;
    this.target = clamp(clamp(previous,center-zone,center+zone),0,this.end);

    // Integrate an exponential follower over the target's travel in this tick.
    // Limit long pans when a widely separated partner drops out.
    const blend = smoothing>0 ? -Math.expm1(-dt/smoothing) : 1;
    const step = (previous-this.position)*blend +
      (this.target-previous)*(1-blend*smoothing/dt);
    const next = this.position + clamp(step,-maxSpeed*dt,maxSpeed*dt);
    const low = clamp(right+edgeMargin-this.width,0,this.end);
    const high = clamp(left-edgeMargin,0,this.end);
    this.position = clamp(next,low,high);

    // Round the lag relative to the tracking edge. At steady speed this
    // keeps the runner on one pixel column even at fractional world speeds.
    const pixel = Math.round(this.target)-Math.round(this.target-this.position);
    this.x = this.position>=this.x ? Math.max(this.x,pixel) : Math.min(this.x,pixel);
  }
}
