import {upgradeCue} from '../data/sounds.js';

const heroKey=actor=>actor.id==='id-01' ? 'id' : 'bl';
const crowns=['golden','crimson','inferno'];
const supplies={equipped:'pickup',upgraded:'upgrade',max:'notice'};

// Material names can be supplied by future targets or solid surfaces.
// Rockets report only their detonation, irrespective of the splash count.
export function impactCue(weapon,material,penetrated=false) {
  if (weapon.radius) return null;
  if (weapon.id==='rail') return penetrated ? 'pierce' : 'electric';
  if (weapon.pellets>1) return 'scatter';
  if (material==='metal') return 'metal';
  if (material==='armor') return 'armor';
  return weapon.id==='hmg' || weapon.id==='magnum' ? 'heavy-hit' : 'impact';
}

export class CombatAudio {
  constructor(mixer,view) {
    this.mixer=mixer;
    this.view=view;
    this.unsubscribe=[];
    this.motors=new Map();
    this.motion=new Map();
    this.scatter=new Map();
  }
  bind(players) {
    this.dispose();
    for (const actor of players) {
      actor.onMotion=event=>this.body(actor,event);
      this.unsubscribe.push(()=>{actor.onMotion=null;});
      this.unsubscribe.push(actor.vitals.subscribe(event=>this.vital(actor,event)));
    }
  }
  dispose() {
    this.silence();
    for (const unsubscribe of this.unsubscribe) unsubscribe();
    this.unsubscribe=[];
    this.motion.clear();
    this.scatter.clear();
  }
  silence() {
    this.motors.clear();
    this.mixer.stopAll(true);
  }
  pan(x) {
    const relative=(x-this.view.x)/this.view.width-.5;
    return Math.max(-.55,Math.min(.55,relative*.9));
  }
  world(name,player,x,rate=1) {
    return this.mixer.play(name,{player,pan:this.pan(x),rate});
  }
  body(actor,event) {
    this.world(heroKey(actor)+'-'+event,actor.player,actor.x);
  }
  vital(actor,{type,tier}) {
    if (type==='death' || type==='respawn') {
      this.stopMotor(actor,false);
      this.motion.delete(actor);
    }
    if (type==='streak') this.world(crowns[tier-1],actor.player,actor.x);
    else if (type==='heal' || type==='extraLife') this.world(type==='heal'?'health':'life',actor.player,actor.x);
    else if (type==='hurt' || type==='death' || type==='respawn') this.body(actor,type);
  }
  pickup({type,actor,x}) {
    // Successful recovery already emits a Vitals event, including for DEV heals.
    if (supplies[type]) this.world(supplies[type],actor.player,x);
  }
  switched(actor) {
    if (actor.category!=='D') this.stopMotor(actor,true);
    this.mixer.ui('switch');
  }
  fired(actor,muzzle,weapon) {
    const {id,level}=weapon, {player}=actor;
    if (id==='gatling') {
      const motor=this.motors.get(player);
      if (!motor || !this.mixer.voices.has(motor)) {
        const voice=this.world('rotor',player,actor.x,level===2 ? 1.12 : 1);
        if (voice) this.motors.set(player,voice);
      }
    }
    this.world(id,player,muzzle.x);
    if (level===2) this.world(upgradeCue(id),player,muzzle.x);
  }
  stopMotor(actor,windDown) {
    const motor=this.motors.get(actor.player);
    if (!motor) return;
    this.motors.delete(actor.player);
    if (!this.mixer.voices.has(motor)) return;
    this.mixer.stop(motor,windDown ? .045 : .005);
    if (windDown) this.world('spin-down',actor.player,actor.x);
  }
  // Update once per live simulation step, never from preview frames or recoil.
  movement(actor,hero,held) {
    if (!actor.vitals.active || actor.preview) return;
    const player=actor.player, motor=this.motors.get(player);
    if (motor) {
      const weapon=actor.getWeapon(hero);
      if (!held || weapon.id!=='gatling' || actor.sinceShot>2/weapon.roundsPerSecond) this.stopMotor(actor,true);
      else if (motor.panner) motor.panner.pan.setTargetAtTime(this.pan(actor.x),motor.source.context.currentTime,.025);
    }
    const {life,elapsed}=actor.vitals;
    const previous=this.motion.get(actor);
    const last=previous?.life===life ? previous : null;
    const {state,runDistance}=actor;
    const clip=hero.facings[actor.direction].animations.run;
    // Use the same nearest-frame calculation as Fighter.sample. The first
    // frame of each half-stride plants a new supporting foot.
    const contact=state==='run' ? Math.floor(Math.round(runDistance*clip.count/clip.stride)/(clip.count/2)) : -1;
    let stepTime=last?.stepTime ?? -Infinity;
    if (contact>=0 && contact!==last?.contact && elapsed-stepTime>.14) {
      this.body(actor,'step');
      stepTime=elapsed;
    }
    this.motion.set(actor,{contact,stepTime,life});
  }
  impact(shot,point,material,penetrated) {
    const name=impactCue(shot.weapon,material,penetrated);
    if (!name) return;
    const {player}=shot.owner;
    if (name==='scatter') {
      if (this.scatter.get(player)===shot.volley) return;
      this.scatter.set(player,shot.volley);
    }
    this.world(name,player,point.x);
  }
  hit(shot,point,target,penetrated,splash) {
    if (!splash) this.impact(shot,point,target.material,penetrated);
    if (!target.hp) this.world('destroy',shot.owner.player,target.x);
  }
  blast(shot,point) {
    this.world('explosion',shot.owner.player,point.x);
  }
}
