import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Training,trainingLanes,station} from '../js/entities/training.js';
import {Fighter} from '../js/entities/fighter.js';
import {arena} from '../js/entities/sandbox.js';

const {heroes}=JSON.parse(readFileSync(new URL('../js/data/assets.json',import.meta.url)));
const wall=station.x;
const lower=arena.platforms.find(p=>p.y===407 && p.x<=station.end && p.x+p.width>station.end);
function drill(id,hz,x,support=arena.ground,training=new Training()) {
  const actor=new Fighter(id,0,x,arena), hits=[];
  actor.support=support;
  actor.y=support.y;
  actor.vitals.onEvent=event=>hits.push({...event,time:training.time,state:actor.state});
  const until=(seconds,held=[])=>{
    while(training.time<seconds-1e-8) {
      actor.update(1/hz,{down:(_,action)=>held.includes(action)},heroes[id]);
      training.update(1/hz,[actor],heroes);
    }
  };
  return {actor,hits,until};
}

for (const id of Object.keys(heroes)) for(const hz of [25,30,60,120,144]) {
  test(id+' takes each bolt once and can duck, slide and jump to evade at '+hz+' Hz',()=>{
    const stand=drill(id,hz,wall-254);
    stand.until(4.2);
    assert.deepEqual(stand.hits.map(h=>[h.category,h.amount,h.impact.y,h.direction]),[
      ['projectile',1,461,-1],['heavy',2,496,-1],
    ]);
    const arrival=.72+(254-4-heroes[id].collision.width/2)/240;
    assert.ok(Math.abs(stand.hits[0].time-arrival)<1/hz+1e-8);
    const dodge=drill(id,hz,wall-254);
    dodge.until(2.2,['down']);
    dodge.until(3.2);
    dodge.actor.jumpPressed=false;
    dodge.until(4.3);
    assert.deepEqual(dodge.hits,[]);
    const slide=drill(id,hz,wall-305);
    slide.until(1.5);
    slide.actor.jumpPressed=true;
    slide.until(2.8);
    assert.deepEqual(slide.hits,[]);
    slide.actor.jumpPressed=true;
    slide.until(3.1);
    assert.deepEqual(slide.hits.map(h=>[h.state,h.amount]),[['slide',2]]);
  });
  test(id+' takes damage on a deck, during a drop and on contact at '+hz+' Hz',()=>{
    const deck=drill(id,hz,wall-310,lower);
    deck.until(3);
    assert.equal(deck.hits[0].impact.y,342);
    assert.equal(deck.actor.support,lower);
    const drop=drill(id,hz,wall-310,lower);
    drop.until(1.6);
    drop.actor.jumpPressed=true;
    drop.until(2.5);
    assert.deepEqual(drop.hits.map(h=>[h.state,h.impact.y]),[['fall',461]]);
    assert.equal(drop.actor.support,arena.ground);
    const pad=drill(id,hz,wall+19,arena.ground,new Training([]));
    pad.until(1.2);
    assert.deepEqual(pad.hits.map(h=>h.category),['contact']);
    pad.until(1.3);
    assert.equal(pad.hits.length,2);
  });
}

test('a bolt crossing in the final protected frame checks the exact time of contact',()=>{
  for(const hz of [25,30,60,120,144]) {
    // Four pixels of travel place these impacts at 1.17s and 1.20s.
    for (const [distance,expected] of [[128.5,11],[135.7,10]]) {
      const {actor,until}=drill('id-01',hz,wall-distance);
      actor.vitals.damage({direction:-1});
      until(1.3);
      assert.equal(actor.vitals.hp,expected,hz+' Hz at '+distance+' px');
    }
    const {actor,until}=drill('id-01',hz,wall-128.5);
    until(1.3);
    const arrival=.72+(128.5-24.5)/240;
    assert.ok(Math.abs(actor.vitals.immunity+actor.vitals.elapsed-arrival-1.2)<1e-8);
  }
});

test('one crossing hits the nearest player once, including ties and immune interception',()=>{
  const lane={...trainingLanes[1],speed:20000,delay:0,interval:.03};
  const training=new Training([lane]);
  const back=new Fighter('id-01',0,wall-290,arena), front=new Fighter('id-01',1,wall-129,arena);
  const actors=[back,front];
  training.update(.06,actors,heroes);
  assert.deepEqual([back.vitals.hp,front.vitals.hp],[12,11]);
  assert.equal(training.hostiles.length,1);
  front.vitals.damage({category:'hazard',amount:20,bypass:true});
  training.update(.02,actors,heroes);
  assert.equal(back.vitals.hp,11);
  const tied=new Fighter('id-01',1,wall-290,arena);
  training.update(.03,[tied,back],heroes);
  assert.equal(tied.vitals.hp,12);
});

test('the starting area, reference actors and animation previews stay safe',()=>{
  const training=new Training();
  const actors=[448,581,660,wall-254,wall+19].map((x,i)=>new Fighter('id-01',i===3?null:i,x,arena));
  actors[4].setPreview('run');
  for(let i=0;i<600;i++) training.update(.04,actors,heroes);
  assert.ok(actors.every(a=>a.vitals.hp===12));
});

test('disabling live fire clears all obstacles and rearming starts a fresh warning cycle',()=>{
  const training=new Training();
  training.update(1,[],heroes);
  assert.equal(training.hostiles.length,1);
  assert.equal(training.hazards.length,1);
  training.enabled=false;
  training.update(2,[],heroes);
  assert.deepEqual(training.hostiles,[]);
  assert.deepEqual(training.hazards,[]);
  training.enabled=true;
  training.update(.71,[],heroes);
  assert.deepEqual(training.hostiles,[]);
  training.update(.02,[],heroes);
  assert.equal(training.hostiles.length,1);
  assert.throws(()=>new Training([{...trainingLanes[1],interval:0}]),RangeError);
});
