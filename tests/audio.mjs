import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CombatAudio} from '../js/engine/combat-audio.js';
import {sounds} from '../js/data/sounds.js';
import {arena,viewport,Range} from '../js/entities/sandbox.js';
import {Fighter} from '../js/entities/fighter.js';
import {PickupField} from '../js/entities/pickups.js';

const {heroes}=JSON.parse(readFileSync(new URL('../js/data/assets.json',import.meta.url)));
const id='id-01', bl='black-lotus';
function kit(...players) {
  const events=[];
  const mixer={
    voices:new Set(),
    play(name,{player,pan}) {
      assert.ok(sounds[name] && Math.abs(pan)<=.55,name);
      events.push(name);
      const voice={name,player};
      this.voices.add(voice);
      return voice;
    },
    stop(voice) { this.voices.delete(voice); },
    stopAll() { this.voices.clear(); },
  };
  const audio=new CombatAudio(mixer,{...viewport,x:0});
  audio.bind(players);
  return {events,audio,range:new Range(null,audio)};
}

test('the bank covers the registry and each take is distinct, non-silent PCM',()=>{
  const base=new URL('../assets/audio/',import.meta.url);
  const {rate,index}=JSON.parse(readFileSync(new URL('effects.json',base)));
  assert.equal(rate,32000);
  assert.deepEqual(Object.keys(index).sort(),Object.keys(sounds).sort());
  const seen=new Set();
  for (const key of Object.values(index).flat()) {
    const bytes=Buffer.from(key,'base64');
    assert.equal(bytes.length%2,0);
    assert.ok(bytes.some(x=>x));
    for(let i=0;i<bytes.length;i+=2) assert.ok(Math.abs(bytes.readInt16LE(i))<=Math.round(32767*.88));
    assert.ok(!seen.has(key));
    seen.add(key);
  }
  const previous=JSON.parse(readFileSync(new URL('../previews/audio-271.json',import.meta.url)));
  for (const name of ['heavy-shotgun','sawed-off','gatling','hmg','smg','rocket','explosion','magnum','rail']) {
    for(const old of previous.index[name]) assert.ok(!seen.has(old),name+' still uses an old sample');
  }
});

test('co-op reports match actual launches at both levels, with one rocket blast at contact',()=>{
  for(const level of [1,2]) for(const category of ['M','S','E']) {
    const players=[new Fighter(id,0,300,arena),new Fighter(bl,1,310,arena)];
    const {events,range}=kit(...players);
    const guns=players.map((p,i)=>{
      p.equip(i && category==='E'?'M':category,level);
      return p.getWeapon(heroes[p.id]);
    });
    const target=range.targets[0];
    range.targets=[{...target,x:636,home:636,hp:100}];
    for(let tick=0;tick<36;tick++) {
      range.update(1/60);
      players.forEach((p,i)=>{
        const fired=p.update(1/60,{down:(_,action)=>action==='fire'},heroes[p.id]);
        const before=events.length;
        if(fired) range.launch(p,{x:300,y:i?210:480,dx:1,dy:0},guns[i]);
        const report=fired?[guns[i].id]:[];
        if(fired && level===2) report.push('boost');
        assert.deepEqual(events.slice(before),report);
      });
      assert.equal(events.filter(e=>e==='explosion').length,range.blasts.length);
    }
    if(category==='E') {
      assert.equal(events.filter(e=>e==='explosion').length,1);
      assert.equal(range.blasts[0].x,615);
    }
  }
});

test('one report per volley, grouped pellets, separate rocket blast and penetrating rail',()=>{
  for (const [hero,names] of [[id,['gatling','hmg','heavy-shotgun','rocket']],[bl,['magnum','smg','sawed-off','rail']]]) {
    for (const [i,name] of names.entries()) {
      const p=new Fighter(hero,0,500,arena);
      p.equip('DMSE'[i],name==='rail'?2:1);
      const {range,events}=kit(p);
      const weapon=p.getWeapon(heroes[hero]);
      range.targets=[550,613].map(x=>({...range.targets[0],x,home:x}));
      range.launch(p,{x:500,y:480,dx:1,dy:0},weapon);
      assert.equal(range.shots.length,weapon.pellets);
      range.update(.25);
      assert.equal(events.filter(e=>e===name).length,1);
      const hit=['impact','heavy-hit','scatter','explosion','heavy-hit','impact','scatter','pierce'][i+(hero===bl?4:0)];
      assert.equal(events.filter(e=>e===hit).length,1,name+' '+events);
      if (name==='rail') assert.deepEqual(events,['rail','charge','pierce','electric']);
    }
  }
});

test('surface, armor and destruction cues come from resolved contacts',()=>{
  const p=new Fighter(id,0,510,arena), {range,events}=kit(p);
  const weapon=p.getWeapon(heroes[id]);
  range.launch(p,{x:510,y:473,dx:0,dy:1},weapon);
  range.update(.1);
  range.targets.at(-1).hp=1;
  range.launch(p,{x:2160,y:480,dx:1,dy:0},weapon);
  range.update(.1);
  assert.deepEqual(events,['rotor','gatling','metal','gatling','armor','destroy']);
});

test('foot contacts, jump, landing, drop and slide each follow physical movement',()=>{
  for (const [hero,key] of [[id,'id'],[bl,'bl']]) {
    const p=new Fighter(hero,0,300,arena), {events,audio}=kit(p);
    function tick(...keys) {
      p.update(1/60,{down:(_,action)=>keys.includes(action)},heroes[hero]);
      audio.movement(p,heroes[hero],false);
    }
    for (let i=0;i<60;i++) tick('right');
    assert.deepEqual(events,Array(4).fill(key+'-step'));
    events.length=0;
    p.jumpPressed=false;
    for (let i=0;i<75;i++) tick();
    assert.ok(p.onDeck);
    p.jumpPressed=true;
    for (let i=0;i<40;i++) tick();
    p.jumpPressed=true;
    for (let i=0;i<40;i++) tick();
    assert.deepEqual(events,['jump','land','drop','land','slide'].map(e=>key+'-'+e));
  }
});

test('successful pickups and subscribed life and crown events sound once across lineup changes',()=>{
  const p=new Fighter(bl,0,451,arena), {audio,events}=kit(p);
  audio.bind([p]);
  const supplies=new PickupField(arena);
  p.vitals.damage();
  p.vitals.damage();
  for (const token of ['H','1UP','M','M']) {
    supplies.spawn(token,p.x,p.y);
    for (const event of supplies.update(.02,[p],heroes)) audio.pickup(event);
  }
  for (let n=0;n<50;n++) p.vitals.takedown();
  p.vitals.damage({amount:100,bypass:true});
  p.vitals.advance(1.6);
  p.vitals.respawn();
  audio.dispose();
  p.vitals.damage({bypass:true});
  assert.deepEqual(events,['bl-hurt','health','life','pickup','upgrade','golden','crimson','inferno','bl-death','bl-respawn']);
});
