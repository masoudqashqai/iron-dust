import {press} from '../input/actions.js';
import {bounds,clamp,PlatformRoutes} from './navigation.js';
import {chooseTarget,facing,incoming,shot,usefulPickup,visible} from './perception.js';

// Seconds and fractions of the viewport. No game balance constants are changed.
export const tuning = {
  think:.10, react:[.13,.24], danger:[.09,.15], commit:[.46,.74],
  burst:[.68,1.02], breathe:[.36,.63], afterKill:[1.0,1.6],
  formation:.089, follow:.155, regroup:.232, stuck:.54,
};
const dirName = d=>d<0 ? 'left' : d>0 ? 'right' : 'still';

// An input source for one real fighter. The planner samples the sandbox at
// 10 Hz. Steering stops at the intended column at simulation frequency.
export class Companion {
  constructor(actor,human,world,seed=2801) {
    this.actor=actor;
    this.human=human;
    this.world=world;
    this.nav=new PlatformRoutes(actor);
    this.seed=seed;
    this.keys={};
    this.time=0;
    this.side=Math.sign(actor.x-human.x) || 1;
    this.lastHumanX=human.x;
    this.reset();
  }
  random([lo,hi]) {
    this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
    return lo+(hi-lo)*this.seed/4294967296;
  }
  reset() {
    this.life=this.actor.vitals.life;
    this.next=this.time;
    this.reactAt=this.time;
    this.surface=this.human.support;
    this.surfaceSince=this.time;
    this.target=this.avoid=this.flight=this.pendingDanger=this.seenBolt=null;
    this.pursuit=this.unreachable=null;
    this.edgeAt=-Infinity;
    this.retryAt=this.restUntil=this.evadeUntil=this.recoverUntil=this.slideAt=this.jumpAt=this.time;
    this.failures=this.blocked=this.attempts=0;
    this.prevX=this.actor.x;
    this.prevY=this.actor.y;
    this.plan=this.intent('IDLE',this.actor.x,'forming up');
    this.clear();
  }
  clear() {
    for (const k in this.keys) this.keys[k]=false;
    this.move=0;
    this.next=this.time;
  }
  down(player,key) { return player===this.actor.player && !!this.keys[key]; }
  intent(state,x,reason,extra) { return {state,x,reason,...extra}; }
  get state() { return this.plan.state; }
  abandon(object,seconds=3) {
    this.avoid=object;
    this.retryAt=this.time+seconds;
    this.target=null;
    this.restUntil=this.time+.42;
  }
  recover() {
    const a=this.actor, now=this.time;
    this.blocked=0;
    this.failures=0;
    this.attempts++;
    this.flight=null;
    this.recoveryX=a.x;
    this.recoverUntil=now+.34;
    if (this.attempts===1) {
      this.next=now;
      return this.intent('RECOVER',a.x-34*this.move,'back off and retry');
    }
    if (this.attempts===2 && a.grounded) {
      this.recoverUntil=now+.55;
      return this.intent('RECOVER',a.x+96*this.move,'try clearing obstruction',{edge:'jump'});
    }
    this.abandon(this.pursuit || this.target,4);
    this.recoverUntil=now+2.25;
    const retreat=clamp(a.x-42*this.move,...bounds(a.world,a.support || a.world.ground));
    return this.intent('RECOVER',retreat,'abandon route and settle');
  }
  navigate(state,x,surface,reason) {
    const a=this.actor;
    const result=this.nav.step(a,surface,x);
    if (!result) {
      this.abandon(this.pursuit || this.target);
      this.unreachable=surface;
      return this.intent('REGROUP',clamp(this.formation(),...bounds(a.world,a.support)),'unreachable deck');
    }
    if (result.kind==='walk') return this.intent(state,result.x,reason);
    if (this.time<this.jumpAt || a.slideRemaining) return this.intent(state,a.x,'wait for footing');
    const drop=result.kind==='drop';
    this.flight=result;
    return this.intent(drop?'DROP':'JUMP',result.x,reason,{edge:result.kind});
  }
  // Prefer the human's current side of the screen and keep a lane of clear space.
  formation() {
    const a=this.actor,h=this.human,w=this.world.camera.width;
    const support=this.surface===this.unreachable ? a.support : this.surface || a.support;
    const [lo,hi]=bounds(a.world,support);
    const gap=w*tuning.formation;
    if (Math.abs(a.x-h.x)>gap*.64) this.side=Math.sign(a.x-h.x);
    if (h.x+this.side*gap<lo-10 || h.x+this.side*gap>hi+10) this.side=h.x<(hi+lo)/2 ? 1 : -1;
    let slot=clamp(h.x+this.side*gap,lo,hi);
    if (support===a.world.ground && this.onPad(slot)) {
      const {x,width}=this.world.training.pad;
      const near=h.x<x+width/2 ? x-48 : x+width+48;
      slot=Math.abs(h.x-near)>=54 ? near : clamp(h.x-this.side*gap,lo,hi);
    }
    return slot;
  }
  onPad(x) {
    const {enabled,pad}=this.world.training;
    return enabled && visible(pad.x,this.world.camera) && x>pad.x-32 && x<pad.x+pad.width+32;
  }
  safeSlide(end) {
    const a=this.actor, {pad}=this.world.training;
    return a.support!==a.world.ground || !this.world.training.enabled ||
      !visible(pad.x,this.world.camera) || Math.max(a.x,end)<pad.x-32 ||
      Math.min(a.x,end)>pad.x+pad.width+32;
  }
  evade(hero) {
    const a=this.actor, now=this.time, world=this.world;
    if (!a.grounded || a.slideRemaining || now<this.evadeUntil) return;
    if (world.training.enabled && a.support===a.world.ground) {
      const pad=world.training.pad;
      const center=pad.x+pad.width/2;
      const gap=(center-a.x)*this.move;
      // A spacing correction can point back toward the pad after landing.
      // Only jump when the route actually continues to the other side.
      const crossing=(this.plan.x-center)*this.move>0;
      if (crossing && gap>0 && gap<94 && now>=this.jumpAt && visible(pad.x,world.camera)) {
        this.evadeUntil=now+.85;
        return this.intent('EVADE',a.x+this.move*158,'clear shock pad',{edge:'jump'});
      }
      // A landing, knockback or interrupted dash may leave the feet on the
      // contact hazard. Walk off immediately, including during hit immunity.
      if (this.onPad(a.x)) {
        const x=a.x<center ? pad.x-54 : pad.x+pad.width+54;
        this.evadeUntil=now+.36;
        return this.intent('EVADE',x,'step off shock pad');
      }
    }
    if (a.vitals.immunity) return;
    const threat=incoming(a,hero,world,this.move);
    if (!threat || threat.bolt===this.seenBolt) { this.pendingDanger=null; return; }
    if (threat.bolt!==this.pendingDanger) {
      this.pendingDanger=threat.bolt;
      this.dodgeAt=now+this.random(tuning.danger);
    }
    if (now+.035<this.dodgeAt) return;
    this.seenBolt=threat.bolt;
    if (this.random([0,1])<.17) return;
    if (!threat.high) {
      if (now<this.jumpAt) return;
      this.evadeUntil=now+.73;
      return this.intent('EVADE',a.x+this.move*98,'jump low pulse',{edge:'jump'});
    }
    this.evadeUntil=now+.48;
    // Cross the incoming pulse while low. Retreating at slide speed would
    // leave the pulse behind us until the fighter stands up again.
    const dir=Math.sign(threat.bolt.x-a.x);
    const end=a.x+dir*a.motion.speed*a.motion.slideFactor*a.motion.slideDuration;
    const [lo,hi]=bounds(a.world,a.support);
    if (end>lo && end<hi && this.safeSlide(end) && !a.slideCooldown && now>=this.slideAt) {
      return this.intent('EVADE',end,'slide under high shot',{edge:'slide'});
    }
    return this.intent('EVADE',a.x,'duck under high shot',{duck:true});
  }
  aim(weapon) {
    const a=this.actor, h=this.human, t=this.target, now=this.time;
    const line=shot(a,t,weapon), delta=t.x-a.x, sign=Math.sign(delta) || facing(a);
    if (line) {
      if (line.dir && facing(a)!==line.dir && !line.vertical) {
        return this.intent('REPOSITION',a.x,'turn to cover',{turn:line.dir});
      }
      if (now<this.reactAt) return this.intent('ENGAGE',a.x,'acquire target');
      if (now>=this.burstEnd) {
        this.reactAt=now+this.random(tuning.breathe);
        this.burstEnd=this.reactAt+this.random(tuning.burst);
        return this.intent('ENGAGE',a.x,'check fire');
      }
      return this.intent('ENGAGE',a.x,line.vertical ? 'angle shot' : 'cover lane',{line});
    }
    // Line up below/above a target or close to a useful horizontal range.
    const height=Math.abs(t.y-a.y);
    const gap=Math.min(154,(weapon.range || 480)*.61);
    const goal=height>40 ? t.x : t.x-sign*gap;
    // Shoot through permeable decks from the partner's level. Never climb
    // away from a stationary partner just to chase a respawning target.
    const surface=a.support;
    let x=clamp(goal,...bounds(a.world,surface));
    if (Math.abs(x-a.x)<10 && height<40) x=clamp(t.x+sign*gap,...bounds(a.world,surface));
    if (Math.abs(x-h.x)>this.world.camera.width*.25 || now-this.acquired>1.85 ||
        (a.support===h.support && Math.abs(x-h.x)<54) || (height>40 && Math.abs(x-goal)>14)) {
      this.abandon(t);
      return this.intent('REGROUP',this.formation(),'leave poor firing angle');
    }
    return this.navigate('REPOSITION',x,surface,'line up a clear shot');
  }
  decide(hero) {
    const a=this.actor, h=this.human, now=this.time, world=this.world;
    const distance=Math.abs(h.x-a.x), width=world.camera.width;
    const travel=h.x-this.lastHumanX, advancing=Math.abs(travel)>4;
    this.lastHumanX=h.x;
    if (h.support && this.surface!==h.support) {
      this.surface=h.support;
      this.unreachable=null;
      this.surfaceSince=now;
    }
    if (now>=this.retryAt) this.avoid=null;
    if (now<this.recoverUntil || now<this.evadeUntil || a.slideRemaining) return this.plan;
    if (!a.grounded) return this.flight ? this.plan : this.intent('AIR',this.plan.x,'finish landing');
    const danger=this.evade(hero);
    if (danger) return danger;
    if (this.blocked>tuning.stuck || this.failures>=2) return this.recover();
    this.pursuit=null;
    if (advancing && distance<60 && a.support===h.support &&
        ((a.x-h.x)*travel<=0 || distance<28)) this.side=-Math.sign(travel);
    const slot=this.formation();
    const destination=this.surface===this.unreachable ? a.support : this.surface;
    const climb=destination && destination!==a.support && now-this.surfaceSince>.34;
    const regroup=distance>width*tuning.regroup;
    const trailing=advancing && travel*(h.x-a.x)>0;
    const catchUp=trailing && distance>width*(this.state==='FOLLOW' ? .113 : tuning.follow);
    if (h.vitals.active && (regroup || catchUp ||
        (climb && (now-this.surfaceSince>.92 || !this.target)))) {
      this.target=null;
      const plan=this.navigate(regroup?'REGROUP':'FOLLOW',slot,destination,climb?'match elevation':'close formation');
      // Close long gaps with an occasional slide, with room to finish on this surface.
      const slideDistance=a.motion.slideDuration*a.motion.speed*a.motion.slideFactor;
      if (regroup && !this.attempts && !plan.edge && !a.slideCooldown && now>=this.slideAt &&
          Math.abs(plan.x-a.x)>slideDistance+19 && this.surface===a.support &&
          this.safeSlide(a.x+Math.sign(plan.x-a.x)*slideDistance)) plan.edge='slide';
      return plan;
    }
    const item=usefulPickup(a,h,world,this.avoid);
    const weapon=a.getWeapon(hero);
    if (now>=this.restUntil && (!this.target || now>=this.commitUntil)) {
      const t=chooseTarget(a,h,world,weapon,this.avoid,this.target);
      if (t && t!==this.target) {
        this.target=t;
        this.targetId=t.rewardId;
        this.acquired=now;
        this.commitUntil=now+this.random(tuning.commit);
        this.reactAt=now+this.random(tuning.react);
        this.burstEnd=this.reactAt+this.random(tuning.burst);
        this.lastHit=now;
        this.hitCount=a.hits;
      }
    }
    if (item && (!this.target || (item.category==='H' && a.vitals.hp<=3))) {
      this.pursuit=item;
      return this.navigate('COLLECT',item.x,item.support,'take '+item.category);
    }
    const clearing=this.plan.reason==='clear partner silhouette';
    const close=distance<(clearing ? 96 : advancing ? 78 : 54);
    if (h.vitals.active && a.support===h.support && close) {
      // Let P1 run past a rear guard. When covering the front, keep moving
      // with the shot instead of alternating a running step and a turn.
      const passing=advancing && (a.x-h.x)*travel>0 && (slot-a.x)*travel>0 &&
        (a.motion.speed<h.motion.speed || this.target && (this.target.x-a.x)*travel<0);
      const line=this.target && shot(a,this.target,weapon);
      const firing=line && !line.vertical && now>=this.reactAt && now<this.burstEnd;
      if (passing) return this.intent('REPOSITION',a.x,'let partner pass',
        firing && line.dir===facing(a) ? {line} : {});
      return this.intent('REPOSITION',slot,'clear partner silhouette',
        firing && line.dir===Math.sign(slot-a.x) ? {line} : {});
    }
    if (this.target) {
      if (a.hits!==this.hitCount) { this.hitCount=a.hits; this.lastHit=now; }
      if (now>this.commitUntil && (now-this.lastHit>2.25 ||
          (now-this.acquired>3.6 && this.target.maxHP<=10))) {
        this.abandon(this.target);
      } else {
        return this.aim(weapon);
      }
    }
    if (h.vitals.active && (distance>width*tuning.follow || climb || (this.state==='FOLLOW' && Math.abs(a.x-slot)>10))) {
      return this.navigate('FOLLOW',slot,destination,'hold partner flank');
    }
    return this.intent('IDLE',a.x,h.vitals.active ? 'watch flank' : 'cover respawn');
  }
  update(dt,hero) {
    const a=this.actor, now=this.time+=dt;
    if (this.life!==a.vitals.life) this.reset();
    if (!a.vitals.active || a.preview) {
      if (this.state!=='RESPAWN') {
        this.clear();
        this.target=this.flight=null;
        this.plan=this.intent('RESPAWN',a.x,a.vitals.phase);
      }
      return;
    }
    if (this.target && (this.target.hp<=0 || this.target.rewardId!==this.targetId ||
        !visible(this.target.x,this.world.camera))) {
      this.restUntil=now+(this.target.hp<=0 ? this.random(tuning.afterKill) : .22);
      this.target=null;
      this.next=now;
    }
    if (this.flight && a.grounded && now>this.takeoff+.15) {
      const success=a.support===this.flight.to || (this.flight.kind==='drop' && a.support.y>this.fromY);
      this.failures=success ? 0 : this.failures+1;
      this.flight=null;
      this.next=now;
    }
    const moved=Math.abs(a.x-this.prevX)+Math.abs(a.y-this.prevY);
    // Down-diagonal fire locks the feet on a deck by design.
    const walking=this.move && !this.keys.down && this.state!=='RECOVER' && !a.slideRemaining;
    this.blocked=walking && moved<dt*18 ? this.blocked+dt : 0;
    if (this.attempts && Math.abs(a.x-this.recoveryX)>61) this.attempts=0;
    this.prevX=a.x;
    this.prevY=a.y;
    if (now+1e-8>=this.next) {
      this.next=Math.max(this.next+tuning.think,now+dt*.5);
      this.plan=this.decide(hero);
    }
    const {x,line,duck,turn,edge}=this.plan;
    const keys=this.keys;
    const fire=!!line && !!this.target;
    const aim=fire ? line.vertical : 0;
    // A turn is a single normal input frame. Stop walking at the planned column.
    this.move=turn ?? (aim ? line.dir : Math.abs(x-a.x)>Math.max(3,dt*a.motion.speed*.54) ? Math.sign(x-a.x) : 0);
    keys.left=this.move<0;
    keys.right=this.move>0;
    keys.up=aim<0;
    keys.down=!!duck || aim>0 || edge==='drop';
    keys.jump=edge==='jump' || edge==='drop';
    keys.slide=edge==='slide';
    const fresh=fire && !keys.fire;
    keys.fire=fire;
    if (fresh) press(a,'fire',this);
    if (keys.jump) {
      this.fromY=a.y;
      this.takeoff=now;
      this.jumpAt=now+(edge==='jump' ? .85 : .49);
      press(a,'jump',this);
    }
    if (keys.slide) {
      this.slideAt=now+1.85;
      press(a,'slide',this);
    }
    if (edge) {
      this.lastEdge=edge;
      this.edgeAt=now;
      this.plan.edge=null;
    }
    if (turn) this.plan.turn=0;
  }
  diagnostics() {
    const a=this.actor, target=this.target;
    const last=this.time-this.edgeAt<.85 ? this.lastEdge : '—';
    const range=target ? Math.round(Math.hypot(a.x-target.x,a.y-target.y))+' px' : '—';
    return [
      'CPU · '+this.state+'   /   '+this.plan.reason,
      'Target  '+(target?.rewardId || '—')+'   '+range+'   P1  '+Math.round(Math.abs(a.x-this.human.x))+' px',
      this.nav.name(a.support)+'  →  x '+Math.round(this.plan.x)+'   '+dirName(this.move)+'   '+(this.keys.fire?'FIRE':'hold fire')+'   '+last,
      'React '+Math.max(0,this.reactAt-this.time).toFixed(2)+'s   Stuck '+this.blocked.toFixed(2)+'s   Retries '+this.attempts,
    ].join('\n');
  }
}
