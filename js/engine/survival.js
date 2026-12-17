// Seconds, integer HP and horizontal travel in world pixels. A player's Vitals
// belongs to their whole run. Changing a chapter or a checkpoint keeps it intact.
export const survival = {
  baseHP:{ 'id-01':12, 'black-lotus':10 },
  startLives:3, maxLives:5, heal:2,
  damage:{ projectile:1, heavy:2, contact:1, hazard:1, boss:2 },
  knockback:{ 'id-01':4, 'black-lotus':6 },
  damageImmunity:.2, hurtDuration:.2, flashDuration:.08, flashOpacity:.7,
  deathDuration:1.15, respawnDelay:.35, respawnImmunity:2, rebootDuration:.36,
  tiers:[{at:15,bonus:2}, {at:30,bonus:2}, {at:50,bonus:3}],
  coopTiers:null, // Optional replacement for both players, in the same crown order.
  crownDuration:3,
};

const epsilon = 1e-9;
const remaining = (time,dt) => time-dt < epsilon ? 0 : time-dt;

export class Vitals {
  constructor(id, player, coop = false) {
    this.id = id;
    this.player = player;
    // Choose once per run. Losing a partner doesn't change the remaining goals.
    this.tiers = coop && survival.coopTiers ? survival.coopTiers : survival.tiers;
    this.life = 0;
    this.reset();
  }
  get active() { return this.phase === 'active'; }
  get immunity() { return remaining(this.immuneUntil,this.elapsed); }
  get hitFlash() {
    if (!this.hit) return 0;
    const {flashDuration,flashOpacity} = survival;
    return flashOpacity*(remaining(flashDuration,this.hit.age)/flashDuration);
  }
  get nextTier() { return this.tiers.find(tier=>tier.at>this.streak); }
  get tier() { return this.tiers.filter(tier=>this.streak>=tier.at).length; }
  reset() {
    this.life++;
    this.lives = Math.min(survival.startLives,survival.maxLives);
    this.hp = this.maxHP = survival.baseHP[this.id];
    this.phase = 'active';
    this.elapsed = this.immuneUntil = this.hurt = this.reboot = this.streak = 0;
    this.crown = this.hit = null;
    this.impacts = new WeakSet();
  }
  subscribe(listener) {
    this.listeners ??= new Set();
    this.listeners.add(listener);
    return ()=>this.listeners.delete(listener);
  }
  emit(type, detail) {
    const event={ type, player:this.player, id:this.id, ...detail };
    this.onEvent?.(event);
    this.listeners?.forEach(listener=>listener(event));
  }
  // Pass the unique projectile object as source. Continuous contact and hazards
  // can damage again after immunity. Only an explicit override bypasses it.
  damage({ category='projectile', amount=survival.damage[category], source, impact, impactAge=0,
    direction=0, knockback=survival.knockback[this.id], bypass=false } = {}) {
    // Swept contacts can precede the end of this update. Check and start
    // protection at the actual contact time, including on the expiry frame.
    const time = Math.max(0,this.elapsed-impactAge);
    if (!this.active || !this.hp || this.player === null || !Number.isFinite(impactAge) || impactAge<0 ||
        (time+epsilon<this.immuneUntil && !bypass) ||
        !Number.isSafeInteger(amount) || amount<=0 || source?.owner?.player != null ||
        !Number.isFinite(direction) || !Number.isFinite(knockback)) return false;
    if (source && typeof source==='object' && (category==='projectile' || category==='heavy')) {
      if (this.impacts.has(source)) return false;
      this.impacts.add(source);
    }
    const lost = Math.min(this.hp,amount);
    this.hit = { category, amount:lost, source, impact, age:impactAge, direction:Math.sign(direction),
      knockback:Math.max(0,knockback), bypass };
    this.hp -= lost;
    if (this.hp) {
      this.hurt = survival.hurtDuration;
      this.immuneUntil = time+survival.damageImmunity;
      this.emit('hurt',this.hit);
    } else {
      this.phase = 'dying';
      this.lives--;
      this.elapsed = this.hurt = this.immuneUntil = this.reboot = this.streak = 0;
      this.crown = null;
      this.maxHP = survival.baseHP[this.id];
      this.emit('death',this.hit);
    }
    return true;
  }
  heal(amount = survival.heal) {
    if (!this.active || !Number.isSafeInteger(amount) || amount<=0) return 0;
    const gained = Math.min(amount,this.maxHP-this.hp);
    this.hp += gained;
    if (gained) this.emit('heal',{amount:gained});
    return gained;
  }
  extraLife() {
    if (!this.active || this.lives>=survival.maxLives) return 0;
    this.lives++;
    this.emit('extraLife',{lives:this.lives});
    return 1;
  }
  // The range can adjust the count, but only lethal damage spends the active life.
  setLives(count) {
    if (this.active && Number.isSafeInteger(count)) {
      this.lives = Math.min(survival.maxLives,Math.max(1,count));
    }
  }
  takedown() {
    if (!this.active || this.player === null) return;
    this.streak++;
    const i = this.tiers.findIndex(tier=>tier.at===this.streak);
    if (i<0) return;
    const { bonus } = this.tiers[i];
    this.hp += bonus;
    this.maxHP += bonus;
    this.crown = { tier:i+1, bonus, age:0 };
    this.emit('streak',{...this.crown,streak:this.streak});
  }
  advance(dt) {
    if (this.phase==='eliminated') return 0;
    // The impact clock survives the switch to the collapse clock on lethal hits.
    if (this.hit) this.hit.age += dt;
    this.elapsed += dt;
    if (this.phase==='dying' && this.elapsed+epsilon>=survival.deathDuration) {
      this.elapsed = Math.max(0,this.elapsed-survival.deathDuration);
      this.phase = this.lives ? 'waiting' : 'eliminated';
      if (!this.lives) this.emit('eliminated');
    }
    if (!this.active) return 0;
    if (this.crown && (this.crown.age+=dt)+epsilon>=survival.crownDuration) this.crown = null;
    this.reboot = remaining(this.reboot,dt);
    if (!this.hurt) return 0;
    // Integrate an easing impulse over exactly the part of this frame in hurt.
    const before = this.hurt;
    this.hurt = remaining(before,dt);
    const fraction = (before**2-this.hurt**2)/survival.hurtDuration**2;
    return this.hit.direction*this.hit.knockback*fraction;
  }
  get ready() { return this.phase==='waiting' && this.elapsed+epsilon>=survival.respawnDelay; }
  respawn() {
    if (!this.ready) return;
    this.phase = 'active';
    this.life++;
    this.hp = this.maxHP;
    this.elapsed = 0;
    this.hit = null;
    this.immuneUntil = survival.respawnImmunity;
    this.reboot = survival.rebootDuration;
    this.emit('respawn');
  }
}

// Each stage supplies its reachable checkpoint anchors and current obstacles.
// Check the full standing body even when the previous life ended in a slide.
// If temporarily blocked, remain in 'waiting' and retry on the next tick.
export function chooseSpawn(actor, hero, points, { hazards=[], hostiles=[], camera, near } = {}) {
  const { world } = actor;
  const { width, height } = hero.collision;
  const headroom = Math.max(height,hero.height || 0);
  const walls = world.platforms.filter(p=>p.kind==='solid');
  let best = null, score = Infinity;
  for (const point of points) {
    const {x,support} = point, y = support?.y;
    if (!Number.isFinite(x) || !Number.isFinite(y) || x<48 || x>world.width-48 ||
        y<headroom || y>world.ground.y || point.accessible===false || support.accessible===false) continue;
    const left = x-width/2, right = x+width/2;
    if (support!==world.ground && (!world.platforms.includes(support) ||
        left<support.x || right>support.x+support.width)) continue;
    if (camera && (left<camera.x || right>camera.x+camera.width ||
        y-headroom<camera.y || y>camera.y+camera.height)) continue;
    const overlaps = b => left<b.x+b.width && right>b.x && y-height<b.y+b.height && y>b.y;
    if (walls.some(overlaps) || hazards.some(overlaps) || hostiles.some(overlaps)) continue;
    if (!near) return point;
    // A deck change costs a jump. Prefer nearby anchors on the partner's
    // floor when that also gives them room to move.
    const distance = Math.hypot(x-near.x,(y-near.y)*1.5);
    // Prefer a separate landing over covering the surviving player's sprite.
    const rank = distance + (distance<48 ? world.width : 0);
    if (rank<score) { best = point; score = rank; }
  }
  return best;
}
