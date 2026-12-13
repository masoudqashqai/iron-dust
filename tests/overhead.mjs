import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Fighter} from '../js/entities/fighter.js';
import {arena} from '../js/entities/sandbox.js';
import {overhead} from '../js/data/lotus-poses.js';

const {heroes,effects}=JSON.parse(readFileSync(new URL('../js/data/assets.json',import.meta.url)));
const hero=heroes['black-lotus'];
function step(actor,...held) {
  const fired=actor.update(1/60,{down:(_,key)=>held.includes(key)},hero);
  return {...actor.sample(hero,effects.muzzle),fired};
}

test('BL overhead recoil follows each launch and settles between shots at both levels',()=>{
  for(const key of 'DMSE')for(const level of [1,2]){
    const actor=new Fighter(hero.id,0,500,arena);
    actor.equip(key,level);
    const entry=step(actor,'up','fire');
    assert.deepEqual(entry,{action:'aimUp',frame:overhead.turnShot,flash:0,footShift:0,fired:true});
    const frames=[];
    do {
      const sample=step(actor,'up','fire');
      assert.equal(sample.action,'aimUp');
      if(sample.fired){
        assert.equal(sample.frame,0);
        assert.equal(sample.flash,0);
        break;
      }
      frames.push(sample.frame);
    } while(frames.length<35);
    assert.equal(frames.length+1,Math.ceil(60/actor.getWeapon(hero).roundsPerSecond));
    assert.equal(frames.at(-1),overhead.rest);
    assert.ok(frames.includes(1));
    assert.deepEqual([actor.x,actor.y,actor.hitbox(hero).height],[500,arena.floor,71]);
  }
});

test('BL can turn on cooldown, release to neutral, interrupt and jump in the last direction',()=>{
  const actor=new Fighter(hero.id,0,500,arena);
  assert.ok(step(actor,'left','up','fire').fired);
  assert.equal(actor.aim,-1);
  const turn=step(actor,'up','fire');
  assert.deepEqual([turn.frame,turn.flash,turn.fired],[overhead.turn,-1,false]);
  for(let i=0;i<3;i++)step(actor,'up');
  assert.equal(step(actor,'up').frame,overhead.rest);
  assert.equal(step(actor).drawAim,-1);
  assert.equal(actor.aim,0);
  assert.equal(step(actor,'left').drawAim,undefined);
  assert.equal(actor.state,'run');
  assert.equal(step(actor,'up').action,'aimUp');
  actor.jumpPressed=false;
  assert.equal(step(actor,'up').action,undefined);
  assert.deepEqual([actor.state,actor.aim,actor.direction],['jump',-2,'left']);
});

test('A deck turn, diagonal and drop immediately replace grounded up',()=>{
  const actor=new Fighter(hero.id,0,500,arena);
  actor.support=arena.platforms[1];
  actor.y=actor.support.y;
  assert.equal(step(actor,'up').action,'aimUp');
  assert.equal(step(actor,'down','fire').fired,true);
  assert.deepEqual([actor.state,actor.aim],['aimDown',2]);
  assert.equal(step(actor,'up').action,'aimUp');
  assert.equal(step(actor,'up','right').action,undefined);
  assert.equal(actor.aim,-1);
  assert.equal(step(actor,'up').action,'aimUp');
  actor.jumpPressed=true;
  assert.equal(step(actor,'down','fire').action,undefined);
  assert.deepEqual([actor.state,actor.aim],['fall',2]);
});

test('A quick upward tap cannot flash again when BL lowers her arms',()=>{
  const actor=new Fighter(hero.id,0,500,arena);
  actor.equip('S');
  assert.equal(step(actor,'up','fire').flash,0);
  const release=Array.from({length:6},()=>step(actor));
  assert.equal(release[0].drawAim,-1);
  assert.equal(release[4].drawAim,0);
  assert.ok(release.every(sample=>sample.flash===-1 && !sample.fired));
});
