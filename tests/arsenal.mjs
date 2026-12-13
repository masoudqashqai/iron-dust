import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Fighter} from '../js/entities/fighter.js';
import {arena, Range} from '../js/entities/sandbox.js';
import {weaponFor} from '../js/data/weapons.js';

const {heroes,effects}=JSON.parse(readFileSync(new URL('../js/data/assets.json',import.meta.url)));
const rates=[25,30,60,120,144];
const input={down:(_,action)=>action==='fire'};
const muzzle={x:550,y:480,dx:1,dy:0};
const expected={
  'id-01': { D:[12,16], M:[5,5], S:[2,2], E:[1.5,1.5] },
  'black-lotus': { D:[5.4,5.4], M:[15,18], S:[2,2], E:[3.5,3.5] },
};

for (const [id,hero] of Object.entries(heroes)) {
  for (const [key,pair] of Object.entries(expected[id])) {
    test(id+' '+key+' both levels keep cadence and recoil in sync at every refresh rate',()=>{
      for (const hz of rates) for (const [i,rps] of pair.entries()) {
        const actor=new Fighter(id,0,500,arena);
        actor.equip(key,i+1);
        const shots=[];
        const duration=actor.getWeapon(hero).id==='magnum' ? 5 : 4;
        assert.equal(actor.getWeapon(hero).roundsPerSecond,rps);
        for (let tick=0;tick<duration*hz;tick++) {
          const fired=actor.update(1/hz,input,hero);
          const {frame,flash}=actor.sample(hero,effects.muzzle);
          if (!fired) continue;
          assert.equal(frame,0);
          assert.equal(flash,0);
          const error=tick/hz-shots.length/rps;
          assert.ok(error>=-1e-8 && error<1/hz+1e-8, 'cadence drift at '+hz+' Hz');
          shots.push(tick);
        }
        assert.equal(shots.length,duration*rps);
      }
    });
  }

  test(id+' changes under held fire cannot replay an old shot or borrow another timer',()=>{
    for(const hz of rates) {
      const actor=new Fighter(id,0,500,arena), range=new Range();
      const tick=()=>actor.update(1/hz,input,hero);
      actor.equip('M',2);
      assert.equal(tick(),true);
      range.launch(actor,muzzle,actor.getWeapon(hero));
      actor.equip('D',2);
      actor.equip('E');
      assert.equal(actor.sample(hero,effects.muzzle).flash,-1);
      const n=Math.ceil(hz/expected[id].E[0]);
      for(let i=1;i<n;i++) {
        if(i===2) actor.equip('E',2);
        assert.equal(tick(),false);
      }
      assert.equal(tick(),true);
      range.launch(actor,muzzle,actor.getWeapon(hero));
      actor.equip('M');
      const fast=Math.ceil(hz/expected[id].M[0]);
      for(let i=1;i<fast;i++) assert.equal(tick(),false);
      assert.equal(tick(),true);
      assert.equal(range.shots[0].weapon,weaponFor(hero,'M',2));
      assert.equal(range.shots[1].weapon,weaponFor(hero,'E',2));
      assert.equal(actor.level,1);
      assert.equal(actor.spreadStep,0);
    }
  });
}

test('simultaneous co-op rocket and rail hits credit only the owner and exclude both fighters',()=>{
  const range=new Range();
  const id=new Fighter('id-01',0,320,arena), bl=new Fighter('black-lotus',1,335,arena);
  id.equip('E',2);
  bl.equip('E');
  for(const [actor,x,dx] of [[id,285,1],[bl,388,-1]]) {
    range.launch(actor,{...muzzle,x,dx},actor.getWeapon(heroes[actor.id]));
  }
  range.update(.12);
  assert.deepEqual(range.blasts.map(b=>b.weapon.id),['rocket']);
  assert.deepEqual([id.damage,bl.damage,id.kills,bl.kills],[6,4,1,0]);
  assert.equal(range.targets[3].hp,0);
});
