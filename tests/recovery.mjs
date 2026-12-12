import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Fighter } from '../js/entities/fighter.js';
import { PickupField } from '../js/entities/pickups.js';
import { arena } from '../js/entities/sandbox.js';
import { survival } from '../js/engine/survival.js';

const { heroes } = JSON.parse(readFileSync(new URL('../js/data/assets.json',import.meta.url)));

function setup() {
  const field = new PickupField(arena);
  const id = new Fighter('id-01',0,510,arena);
  const bl = new Fighter('black-lotus',1,510,arena);
  const place = (category,respawn=0) => field.spawn(category,510,arena.floor,{respawn});
  const tick = (dt=1/60) => field.update(dt,[bl,id],heroes);
  return { field, id, bl, place, tick };
}

for (const hz of [25,30,60,120,144]) {
  test('H and 1UP fall, wait for an eligible player and replenish at '+hz+' Hz',()=>{
    const { field, id, bl, tick } = setup();
    bl.x=650;
    id.vitals.setLives(survival.maxLives);
    for (const category of ['H','1UP']) {
      field.spawn(category,510,arena.floor-80,{respawn:arena.recoveryTime});
    }
    for (let i=0;i<hz;i++) assert.deepEqual(tick(1/hz),[]);
    assert.equal(field.items.length,2);
    for (const item of field.items) {
      assert.equal(item.support,arena.ground);
      assert.equal(item.wait,0);
    }
    const v=id.vitals;
    v.setLives(2);
    v.damage({ amount:4 });
    const take = () => tick(1/hz).map(e=>[e.type,e.amount]);
    assert.deepEqual(take(),[['healed',2],['extraLife',1]]);
    assert.deepEqual([v.hp,v.lives],[10,3]);
    for (let i=1;i<arena.recoveryTime*hz;i++) assert.deepEqual(take(),[]);
    assert.deepEqual(take(),[['healed',2],['extraLife',1]]);
    assert.deepEqual([v.hp,v.lives],[12,4]);
  });
}

test('a capped P1 does not consume P2’s health or extra life, even at simultaneous contact',()=>{
  const { field, id, bl, place, tick }=setup();
  id.vitals.setLives(5);
  bl.equip('E',2);
  bl.vitals.damage({ amount:1 });
  const events=[];
  bl.vitals.onEvent=e=>events.push(e.type);
  place('H'); place('1UP');
  assert.deepEqual(tick().map(({ actor, category, amount })=>[actor.player,category,amount]),[[1,'H',1],[1,'1UP',1]]);
  assert.deepEqual(events,['heal','extraLife']);
  assert.deepEqual([bl.vitals.hp,bl.vitals.lives,bl.category,bl.level],[10,4,'E',2]);
  assert.deepEqual([id.vitals.hp,id.vitals.lives],[12,5]);
  assert.equal(field.items.length,0);
});

test('P1 wins an eligible tie, healing uses the streak cap and keeps slide and guard intact',()=>{
  const { id, bl, place, tick }=setup();
  for (const actor of [id,bl]) {
    for (let i=0;i<50;i++) actor.vitals.takedown();
    actor.vitals.damage({ amount:2 });
  }
  id.jump(true);
  id.update(1/60,{down:()=>false},heroes[id.id]);
  const { slideRemaining, vitals:{immunity} } = id;
  assert.equal(id.state,'slide');
  place('H'); place('1UP');
  assert.deepEqual(tick().map(e=>e.actor.player),[0,0]);
  assert.deepEqual([id.vitals.hp,id.vitals.lives,id.vitals.streak],[19,4,50]);
  assert.deepEqual([bl.vitals.hp,bl.vitals.lives,bl.vitals.streak],[15,3,50]);
  assert.deepEqual([id.state,id.slideRemaining,id.vitals.immunity],['slide',slideRemaining,immunity]);
  place('H');
  assert.equal(tick()[0].actor,bl);
  assert.equal(bl.vitals.hp,17);
});

test('dying, waiting and eliminated players cannot take supplies or change weapons',()=>{
  const { field, id, bl, place, tick } = setup();
  bl.vitals.setLives(1);
  for (const actor of [id,bl]) actor.vitals.damage({ amount:actor.vitals.hp });
  place('H'); place('1UP'); place('E');
  assert.deepEqual(tick(),[]);
  for (const actor of [id,bl]) actor.vitals.advance(survival.deathDuration);
  assert.deepEqual([id.vitals.phase,bl.vitals.phase],['waiting','eliminated']);
  assert.deepEqual(tick(),[]);
  assert.equal(field.items.length,3);
  assert.deepEqual([id.category,bl.category],['D','D']);
  assert.throws(()=>place('unknown'),RangeError);
});
