import { frameAt } from '../engine/art.js';
import { arena } from './sandbox.js';

const motion = {
  'id-01': { speed:171, leap:504, gravity:1040, slideDuration:.45, slideFactor:1.6 },
  'black-lotus': { speed:219, leap:540, gravity:1100, slideDuration:.4, slideFactor:1.8 },
};
const slideCooldown = .6;

export class Fighter {
  constructor(id, player, x, floor) {
    Object.assign(this, { id, player, x, y:floor, floor, vy:0, state:'idle', time:0,
      sinceShot:Infinity, cooldown:0, direction:'right', preview:null, firePressed:false,
      jumpBuffer:0, grace:0, platform:null, runDistance:0, duckDepth:0,
      slideRemaining:0, slideCooldown:0,
      aim:0, hits:0, damage:0, kills:0 });
    this.motion = motion[id];
  }
  get grounded() { return !this.vy && this.y === (this.platform?.y ?? this.floor); }
  hitbox(hero) {
    const { width, height, crouchHeight } = hero.collision;
    const h = Math.round(height + (crouchHeight - height) * this.duckDepth);
    return { x:this.x - width/2, y:this.y - h, width, height:h };
  }
  jump(duck = false) {
    if (this.preview || this.slideRemaining) return;
    if (!duck) {
      this.jumpBuffer = .12;
    } else if (this.grounded && !this.slideCooldown) {
      // Only a fresh grounded press can slide. Never buffer it across a landing.
      this.jumpBuffer = 0;
      this.slideRemaining = this.motion.slideDuration;
    }
  }
  pose(state) {
    if (this.state !== state) { this.state = state; this.time = 0; }
  }
  setPreview(action) {
    this.preview = action;
    this.vy = 0; this.y = this.floor; this.time = 0; this.sinceShot = Infinity; this.cooldown = 0; this.firePressed = false;
    this.jumpBuffer = 0; this.runDistance = 0; this.grace = 0; this.platform = null; this.aim = 0;
    this.slideRemaining = this.slideCooldown = 0;
    this.duckDepth = ['crouch', 'crouchFire', 'slide'].includes(action) ? 1 : 0;
    this.pose(action || 'idle');
  }
  update(dt, input, hero) {
    this.time += dt;
    this.sinceShot += dt;
    const active = this.player !== null;
    const dx = active ? Number(input.down(this.player,'right')) - Number(input.down(this.player,'left')) : 0;
    const facing = this.direction;
    if (dx && (this.preview || this.state !== 'slide')) this.direction = dx < 0 ? 'left' : 'right';
    if (this.direction !== facing) this.runDistance = 0;
    if (this.preview) return false;
    const clips = hero.facings[this.direction].animations;
    const down = active && input.down(this.player,'down');
    const up = active && input.down(this.player,'up');
    this.grace = this.grounded ? .075 : Math.max(0, this.grace - dt);
    if (this.jumpBuffer > 0 && this.grace > 0) {
      this.vy = -this.motion.leap;
      this.jumpBuffer = this.grace = 0;
      this.platform = null;
    }
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    // Split the final frame so slide travel and cooldown are independent of frame rate.
    const slideDt = Math.min(this.slideRemaining, dt), freeDt = dt - slideDt;
    if (this.slideRemaining) this.duckDepth = 1;
    const delta = freeDt * clips.duck.fps / clips.duck.count;
    this.duckDepth = this.grounded ? Math.max(0, Math.min(1, this.duckDepth + (down ? delta : -delta))) : 0;
    const previousX = this.x;
    const sign = this.direction === 'left' ? -1 : 1;
    const travel = sign * this.motion.slideFactor * slideDt + (this.duckDepth ? 0 : dx * freeDt);
    this.x = Math.min(arena.width-48, Math.max(48, this.x + travel * this.motion.speed));
    const distance = Math.abs(this.x - previousX);
    const over = p => this.x >= p.x-5 && this.x <= p.x+p.width+5;
    if (this.platform && !over(this.platform)) this.platform = null;
    if (slideDt) {
      this.slideRemaining -= slideDt;
      if (!this.grounded || this.slideRemaining < 1e-9) {
        this.slideRemaining = 0;
        this.slideCooldown = slideCooldown;
        if (!this.grounded) this.duckDepth = 0;
      }
    }
    this.slideCooldown -= freeDt;
    if (this.slideCooldown < 1e-9) this.slideCooldown = 0;
    if (!this.grounded) {
      const previousY = this.y;
      this.y += this.vy * dt + .5 * this.motion.gravity * dt * dt;
      this.vy += this.motion.gravity * dt;
      // One-way decks only catch a descending foot crossing their top.
      for (const p of arena.platforms) {
        if (previousY <= p.y && this.y >= p.y && this.vy >= 0 && over(p)) {
          this.platform = p;
          this.y = p.y; this.vy = 0;
          break;
        }
      }
      if (this.y >= this.floor) { this.y = this.floor; this.vy = 0; }
    }
    // Signed octants in facing-local space. Down on solid ground is crouch.
    const vertical = down ? (this.grounded ? 0 : 1) : up ? -1 : 0;
    this.aim = this.duckDepth ? 0 : vertical * (dx ? 1 : 2);
    // Carry fractional frames into the next interval, without banking shots during idle time.
    if (this.cooldown > 0) this.cooldown -= dt;
    const fired = active && (this.firePressed || input.down(this.player,'fire')) && this.cooldown <= 1e-9;
    this.firePressed = false;
    if (fired) {
      this.cooldown += 1 / hero.weapon.roundsPerSecond;
      this.sinceShot = 0;
    } else this.cooldown = Math.max(0, this.cooldown);
    let pose = 'idle';
    if (!this.grounded) pose = this.vy < 0 ? 'jump' : 'fall';
    else if (this.slideRemaining) pose = 'slide';
    else if (this.duckDepth === 1) {
      pose = this.sinceShot < clips.crouchFire.count / clips.crouchFire.fps ? 'crouchFire' : 'crouch';
    } else if (this.duckDepth > 0) pose = 'duck';
    else if (distance > 0) pose = 'run';
    else if (this.sinceShot < clips.fire.count / clips.fire.fps) pose = 'fire';
    this.pose(pose);
    this.runDistance = pose === 'run' ? this.runDistance + distance : 0;
    return fired;
  }
  sample(hero, effect) {
    const clip = hero.facings[this.direction].animations[this.state];
    // Keep recoil and flash on the same clock when a shot spans a stance change.
    const firing = this.state === 'fire' || this.state === 'crouchFire';
    const age = firing && this.preview ? this.time % (clip.count / clip.fps) : this.sinceShot;
    const loop = this.preview || !['jump','fall'].includes(this.state);
    // Complete the drawn recoil between rounds, even at the Gatling's cadence.
    const recoil = this.preview ? 1 : Math.max(1, clip.count * hero.weapon.roundsPerSecond / clip.fps);
    let frame = firing ? frameAt(clip,age * recoil,false) : frameAt(clip,this.time,loop);
    if (this.state === 'duck') frame = Math.floor(this.duckDepth * clip.count);
    if (this.state === 'slide' && !this.preview) {
      frame = Math.floor(clip.count * (1 - this.slideRemaining / this.motion.slideDuration));
    }
    let footShift = 0;
    if (this.state === 'run' && !this.preview) {
      const step = clip.stride / clip.count;
      const nearest = Math.round(this.runDistance / step);
      frame = nearest % clip.count;
      // Lock the supporting sole only during the contact portion of each step.
      if (frame % (clip.count / 2) < (clip.planted ?? 3)) {
        footShift = (nearest * step - this.runDistance) * (this.direction === 'left' ? -1 : 1);
        footShift = Math.round(this.x + footShift) - Math.round(this.x);
      }
    }
    effect = hero.weapon.flash || effect;
    const flash = Math.floor(age * (hero.weapon.flashFps ?? effect.fps));
    return { frame, footShift, flash:flash < effect.count ? flash : -1 };
  }
}
