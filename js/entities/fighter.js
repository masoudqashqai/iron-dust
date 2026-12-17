import { frameAt } from '../engine/art.js';
import { dropThrough, moveFighter } from '../engine/platforms.js';
import { weaponFor } from '../data/weapons.js';
import { deckFrame, overheadFrame } from '../data/lotus-poses.js';
import { Vitals, chooseSpawn } from '../engine/survival.js';

const motion = {
  'id-01': { speed:171, leap:504, gravity:1040, slideDuration:.45, slideFactor:1.6 },
  'black-lotus': { speed:219, leap:540, gravity:1100, slideDuration:.4, slideFactor:1.8 },
};
const slideCooldown = .6;

export class Fighter {
  constructor(id, player, x, world, vitals = new Vitals(id,player)) {
    Object.assign(this, { id, player, x, world, y:world.ground.y, vy:0, state:'idle', time:0,
      category:'D', level:1, spreadStep:0, sinceShot:Infinity, cooldown:0,
      direction:'right', preview:null, firePressed:false,
      jumpPressed:null, jumpBuffer:0, grace:0, support:world.ground, ignored:null, runDistance:0, duckDepth:0,
      slidePressed:false, slideRemaining:0, slideCooldown:0, overheadTime:null, lowerTime:null,
      aim:0, hits:0, damage:0, kills:0 });
    this.motion = motion[id];
    // A replacement body in another world can keep this player's run intact.
    if (vitals.id!==id || vitals.player!==player) throw new Error('Vitals belong to a different fighter');
    this.vitals = vitals;
    this.findSpawn = hero => chooseSpawn(this,hero,[{x,support:world.ground}]);
  }
  get grounded() { return this.support !== null; }
  get tag() { return this.cpu ? 'CPU' : this.player===null ? 'REF' : 'P'+(this.player+1); }
  get onDeck() { return this.support?.kind === 'oneWay'; }
  getWeapon(hero) { return weaponFor(hero,this.category,this.level); }
  equip(category, level = 1) {
    if (category === this.category && level === this.level) return;
    this.category = category;
    this.level = level;
    this.spreadStep = 0;
    // Cancel the old flash. On the next tick, use the new interval measured
    // from the last shot, even across several changes in the same frame.
    this.previousShotAge ??= this.sinceShot;
    this.sinceShot = Infinity;
  }
  hitbox(hero) {
    const { width, height, crouchHeight, aimDownHeight = height } = hero.collision;
    const h = this.onDeck && this.state === 'aimDown' ? aimDownHeight :
      Math.round(height + (crouchHeight - height) * this.duckDepth);
    return { x:this.x - width/2, y:this.y - h, width, height:h };
  }
  jump(duck = false) {
    if (!duck) return this.#requestMotion('jump');
    return this.#requestMotion(this.onDeck ? 'drop' : 'slide');
  }
  slide() { return this.#requestMotion('slide'); }
  #requestMotion(action) {
    if (!this.vitals.active || this.preview || this.slideRemaining) return 'busy';
    if (action === 'jump') {
      this.jumpBuffer = .12;
      return 'jump';
    }
    // Never carry a drop or slide over a landing.
    this.jumpBuffer = 0;
    if (!this.grounded) return 'ignored';
    if (action === 'drop') {
      dropThrough(this);
      this.onMotion?.('drop');
      return 'drop';
    }
    if (this.slideCooldown) return 'cooldown';
    this.slideRemaining = this.motion.slideDuration;
    this.onMotion?.('slide');
    return 'slide';
  }
  pose(state) {
    if (this.state !== state) { this.state = state; this.time = 0; }
  }
  clearInput() {
    this.firePressed = false;
    this.slidePressed = false;
    this.jumpPressed = null;
    this.jumpBuffer = 0;
  }
  setPreview(action) {
    this.preview = action;
    this.resetPose(this.world.ground,action);
  }
  resetPose(support, action = null) {
    this.transition = null;
    this.overheadTime = null;
    this.lowerTime = null;
    this.landedAt = 0;
    this.blockHeldFire = false;
    this.clearInput();
    this.vy = 0; this.y = support.y; this.time = 0; this.sinceShot = Infinity; this.cooldown = 0;
    this.previousShotAge = null;
    this.runDistance = 0; this.grace = 0; this.support = support; this.ignored = null; this.aim = 0;
    this.slideRemaining = this.slideCooldown = 0;
    this.duckDepth = ['crouch', 'crouchFire', 'slide'].includes(action) ? 1 : 0;
    this.pose(action || 'idle');
  }
  updateDeath(dt, input, hero) {
    this.clearInput();
    if (this.vitals.phase==='dying' && !this.grounded) {
      // Settle on the next real surface, respecting a drop already in progress.
      this.vy = Math.max(0,this.vy);
      moveFighter(this,0,dt,this.hitbox(hero));
      if (this.grounded) this.landedAt = this.vitals.elapsed + dt;
    }
    this.vitals.advance(dt);
    if (!this.vitals.ready) return;
    const point = this.findSpawn(hero);
    if (!point) return;
    this.resetPose(point.support);
    this.x = point.x;
    this.blockHeldFire = input.down(this.player,'fire');
    this.vitals.respawn();
  }
  update(dt, input, hero) {
    if (!this.preview && !this.vitals.active) {
      this.updateDeath(dt,input,hero);
      return false;
    }
    this.time += dt;
    this.sinceShot += dt;
    const active = this.player !== null;
    const dx = active ? Number(input.down(this.player,'right')) - Number(input.down(this.player,'left')) : 0;
    const facing = this.direction;
    if (dx && (this.preview || this.state !== 'slide')) this.direction = dx < 0 ? 'left' : 'right';
    if (this.direction !== facing) this.runDistance = 0;
    if (this.preview) return false;
    const push = this.vitals.advance(dt);
    const clips = hero.facings[this.direction].animations;
    const down = active && input.down(this.player,'down');
    const up = active && input.down(this.player,'up');
    const heldFire = active && input.down(this.player,'fire');
    if (!heldFire || this.firePressed) this.blockHeldFire = false;
    const fire = active && !this.blockHeldFire && (this.firePressed || heldFire);
    if (this.slidePressed || this.jumpPressed !== null) {
      // Dedicated Slide wins a simultaneous Jump, even with Down held on a deck.
      // For Jump, include Down arriving later in the frame or released after the press.
      const surface = this.support?.kind || 'air';
      const action = this.slidePressed ? this.slide() : this.jump(this.jumpPressed || down);
      this[this.slidePressed ? 'lastSlide' : 'lastJump'] = this.tag+' '+action+' · '+surface;
      this.slidePressed = false;
      this.jumpPressed = null;
    }
    this.grace = this.grounded ? .075 : Math.max(0, this.grace - dt);
    if (this.jumpBuffer > 0 && this.grace > 0) {
      this.vy = -this.motion.leap;
      this.jumpBuffer = this.grace = 0;
      this.support = null;
      this.onMotion?.('jump');
    }
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    // Split the final frame so slide travel and cooldown are independent of frame rate.
    const slideDt = Math.min(this.slideRemaining, dt), freeDt = dt - slideDt;
    const previousX = this.x;
    const sign = this.direction === 'left' ? -1 : 1;
    // On a deck the firing stance is full height, but Down still locks the feet.
    const move = this.grounded && (down || slideDt) ? 0 : dx;
    const travel = sign * this.motion.slideFactor * slideDt + move * freeDt;
    if (slideDt) this.duckDepth = 1;
    const airborne = !this.grounded;
    moveFighter(this, travel*this.motion.speed + push, dt, this.hitbox(hero));
    if (airborne && this.grounded) this.onMotion?.('land');
    const distance = Math.abs(this.x - previousX);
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
    // Resolve aim after contacts so a shot on the landing frame uses the new surface.
    const deckFire = this.onDeck && down && fire && !this.slideRemaining;
    const rising = deckFire && !dx && this.duckDepth >= .6;
    const delta = freeDt * clips.duck.fps / clips.duck.count;
    if (!this.grounded || deckFire) this.duckDepth = 0;
    else if (this.slideRemaining) this.duckDepth = 1;
    else if (down && fire) this.duckDepth = 1;
    else if (!down && !slideDt && (dx || up || fire)) this.duckDepth = 0;
    else this.duckDepth = Math.max(0, Math.min(1, this.duckDepth + (down ? delta : -delta)));
    const vertical = down ? (!this.grounded || deckFire ? 1 : 0) : up ? -1 : 0;
    this.aim = this.duckDepth ? 0 : vertical * (dx ? 1 : 2);
    // Carry fractional frames into the next interval, without banking shots during idle time.
    const interval = 1 / this.getWeapon(hero).roundsPerSecond;
    if (this.previousShotAge != null) {
      this.cooldown = Math.max(0, interval - this.previousShotAge);
      this.previousShotAge += dt;
    }
    if (this.cooldown > 0) this.cooldown -= dt;
    const fired = fire && this.cooldown <= 1e-9;
    this.firePressed = false;
    if (fired) {
      this.cooldown += interval;
      this.previousShotAge = null;
      this.sinceShot = 0;
    } else this.cooldown = Math.max(0, this.cooldown);
    let pose = 'idle';
    if (!this.grounded) pose = this.vy < 0 ? 'jump' : 'fall';
    else if (this.slideRemaining) pose = 'slide';
    else if (deckFire) pose = dx ? 'aimDiagonal' : 'aimDown';
    else if (this.duckDepth === 1) {
      pose = this.sinceShot < clips.crouchFire.count / clips.crouchFire.fps ? 'crouchFire' : 'crouch';
    } else if (this.duckDepth > 0) pose = 'duck';
    else if (distance > 0 && travel) pose = 'run';
    else if (this.sinceShot < clips.fire.count / clips.fire.fps) pose = 'fire';
    // Only the drawing changes. Start a vertical shot on the input frame, even
    // from a full crouch. A new action immediately interrupts the return pose.
    if (pose !== this.state) {
      this.transition = rising ? 'aimRise' :
        this.state === 'aimDown' && this.onDeck && !this.slideRemaining && !fire && !dx && !up ? 'aimReturn' : null;
    }
    if (this.transition === 'aimReturn' && (fire || dx || up)) this.transition = null;
    if (clips.aimUp) {
      // Idle and fire share this turn. A new shot can cross that state
      // boundary without restarting it. Only a neutral release eases out.
      const standing=pose==='idle' || pose==='fire';
      if (!standing || up || down || fire || dx) this.lowerTime=null;
      else if (this.overheadTime!==null) this.lowerTime=0;
      else if (this.lowerTime!==null) {
        this.lowerTime+=dt;
        if (this.lowerTime>=.035 && pose==='idle') this.lowerTime=null;
      }
      if (standing && this.aim===-2) this.overheadTime=this.overheadTime===null ? 0 : this.overheadTime+dt;
      else this.overheadTime=null;
    }
    this.pose(pose);
    this.runDistance = pose === 'run' ? this.runDistance + distance : 0;
    return fired;
  }
  sample(hero, effect) {
    const weapon = this.getWeapon(hero);
    const clips = hero.facings[this.direction].animations;
    const clip = clips[this.state];
    // Keep recoil and flash on the same clock when a shot spans a stance change.
    const firing = this.state === 'fire' || this.state === 'crouchFire' || !!clip.aim;
    const deck = this.state==='aimDown' && clip.front;
    const period = deck ? 1/weapon.roundsPerSecond : clip.count / clip.fps;
    const age = firing && this.preview ? this.time % period : this.sinceShot;
    const loop = this.preview || !['jump','fall'].includes(this.state);
    // Complete the drawn recoil between rounds, even at the Gatling's cadence.
    // The Magnum keeps its original recoil frames during the longer interval.
    const recoilRate = weapon.recoilRate ?? weapon.roundsPerSecond;
    const recoil = this.preview ? 1 : Math.max(1, clip.count * recoilRate / clip.fps);
    let frame = firing ? frameAt(clip,age * recoil,false) : frameAt(clip,this.time,loop);
    // Pivoting into deck aim during another shot's cooldown must not start
    // a new body impulse. Flash timing and gameplay still use the shot clock.
    const carried = deck && !this.preview && age>this.time;
    if (deck) frame=deckFrame(weapon.category,carried?Infinity:age);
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
    effect = weapon.flash || effect;
    const index = Math.floor(age * (weapon.flashFps ?? effect.fps));
    const flash = index < effect.count ? index : -1;
    if (this.overheadTime!==null) {
      // A horizontal or airborne shot on cooldown predates this turn.
      const previous=age>this.overheadTime;
      return {action:'aimUp',frame:overheadFrame(weapon.category,previous?Infinity:age,this.overheadTime),
        flash:previous?-1:flash,footShift:0};
    }
    // Let the old shot expire without replaying its flash at waist height.
    if (this.lowerTime!==null) {
      return {action:'idle',frame:0,drawAim:this.lowerTime<.035?-1:0,flash:-1,footShift:0};
    }
    if (this.transition && !carried && this.time < 1 / clips[this.transition].fps) {
      return { action:this.transition, frame:0, footShift:0, flash:this.transition === 'aimReturn' ? -1 : flash };
    }
    return { frame, footShift, flash };
  }
}
