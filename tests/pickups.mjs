import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PickupField } from '../js/entities/pickups.js';
import { Fighter } from '../js/entities/fighter.js';
import { ground, oneWay, solid } from '../js/engine/platforms.js';

const { heroes } = JSON.parse(readFileSync(new URL('../js/data/assets.json',import.meta.url)));
const lower = solid(100,420,150,20), upper = oneWay(150,310,220);
const world = { ground:ground(526), platforms:[lower,upper], width:700 };

for (const hz of [25,30,60,120,144]) {
  test('drops fall at a consistent rate and settle on the first supporting surface at '+hz+' Hz',()=>{
    const field = new PickupField(world);
    const top = field.spawn('E',210,120,{ gravity:700 });
    const mid = field.spawn('S',210,320);
    const base = field.spawn('M',400,120);
    const placed = field.spawn('D',310,upper.y);
    const frames = Math.floor(hz*.3);
    for (let i=0; i<frames; i++) field.update(1/hz,[],heroes);
    assert.ok(Math.abs(top.y-(120+350*(frames/hz)**2))<1e-8);
    assert.equal(placed.support,upper);
    assert.equal(placed.y,upper.y);
    // A long frame crosses both surfaces, in reverse declaration order.
    field.update(1,[],heroes);
    for (const [item,surface] of [[top,upper],[mid,lower],[base,world.ground]]) {
      assert.equal(item.support,surface);
      assert.equal(item.y,surface.y);
      assert.equal(item.vy,0);
    }
  });
}

for (const [id, weapons] of [
  ['id-01',{ D:'gatling', M:'hmg', S:'heavy-shotgun', E:'rocket' }],
  ['black-lotus',{ D:'magnum', M:'smg', S:'sawed-off', E:'grenade' }],
]) {
  test(id+' maps all pickups, upgrades once and forgets the previous upgrade',()=>{
    const field = new PickupField(world);
    const player = new Fighter(id,0,410,world);
    const take = (category,type,level) => {
      field.spawn(category,player.x,player.y);
      const events = field.update(1/60,[player],heroes);
      assert.deepEqual(events,[{ type, actor:player, x:player.x, y:player.y, category, level }]);
      assert.equal(field.items.length,0);
      const weapon = player.getWeapon(heroes[id]);
      assert.equal(weapon.id,weapons[category]);
      assert.equal(weapon.level,level);
    };
    take('D','upgraded',2);
    for (const category of ['M','S','E','D','M']) {
      take(category,'equipped',1);
      take(category,'upgraded',2);
      player.cooldown=.03;
      take(category,'max',2);
      assert.equal(player.cooldown,.03);
    }
  });
}

test('one recipient per pickup, with deterministic ties and independent co-op states',()=>{
  const field = new PickupField(world);
  const p1 = new Fighter('black-lotus',0,410,world), p2 = new Fighter('id-01',1,410,world);
  const tick = () => field.update(1/60,[p2,p1],heroes);
  p2.cooldown=.05;
  field.spawn('S',410,526,{ respawn:2 });
  assert.equal(tick()[0].actor,p1);
  assert.equal(p2.category,'D');
  assert.equal(p2.cooldown,.05);
  for (let i=0;i<119;i++) assert.deepEqual(tick(),[]);
  assert.equal(tick()[0].type,'upgraded');
  assert.equal(p1.level,2);
  p1.x=510;
  for (let i=0;i<119;i++) assert.deepEqual(tick(),[]);
  assert.equal(tick()[0].actor,p2);
  assert.equal(p2.level,1);
  assert.equal(p1.level,2);
});

test('only active players intersecting the item can collect it, including during a slide',()=>{
  const field = new PickupField(world);
  const player = new Fighter('id-01',0,410,world);
  const ref = new Fighter('black-lotus',null,410,world);
  field.spawn('E',410,526);
  const tick = () => field.update(1/60,[player,ref],heroes);
  player.setPreview('run');
  assert.deepEqual(tick(),[]);
  player.setPreview(null);
  player.jump(true);
  player.update(1/60,{down:()=>false},heroes[player.id]);
  const { x, y, slideRemaining, state } = player;
  assert.equal(tick()[0].actor,player);
  assert.deepEqual([player.x,player.y,player.slideRemaining,player.state],[x,y,slideRemaining,state]);
  assert.equal(state,'slide');
  field.spawn('M',410,world.ground.y-70);
  assert.deepEqual(tick(),[]);
  assert.equal(player.category,'E');
});
