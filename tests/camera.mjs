import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {HorizontalCamera} from '../js/engine/camera.js';
import {arena, viewport, rangeSpawn, Range} from '../js/entities/sandbox.js';
import {Training} from '../js/entities/training.js';
import {Fighter} from '../js/entities/fighter.js';

const {heroes}=JSON.parse(readFileSync(new URL('../js/data/assets.json',import.meta.url)));
const camera=()=>new HorizontalCamera(arena,viewport);
const right={down:(_,action)=>action==='right'};

test('travel selects the forward view, taps and stationary aim retain it, turns ease at the same rate',()=>{
  function traverse(hz) {
    const c=camera(), p={x:451}, dt=1/hz;
    const step=dx=>{ p.x+=dx; c.follow(dt,[p]); };
    step(0);
    for(let i=0;i<4*hz;i++)step(219*dt);
    assert.equal(Math.round(p.x)-c.x,346);
    const held=c.x;
    p.direction='left'; p.aim=-2; p.y=288;
    step(-6);
    for(let i=0;i<hz;i++)step(0);
    assert.equal(c.x,held);
    const turn=[];
    for(let i=1;i<=hz;i++) {
      const prev=c.x;
      step(-219*dt);
      assert.ok(c.x<=prev && prev-c.x<=1700*dt+1);
      if(i%(hz/5)===0)turn.push(c.x);
    }
    assert.deepEqual([Math.round(p.x)-c.x,c.y],[806,0]);
    for(let i=0;i<4*hz;i++)step(-219*dt);
    assert.equal(c.x,0);
    for(let i=0;i<9*hz;i++)step(219*dt);
    assert.equal(c.x,arena.width-viewport.width);
    return turn;
  }
  const first=traverse(30);
  traverse(60).forEach((x,i)=>assert.ok(Math.abs(first[i]-x)<=1));
});

test('shared view favors travel until the player bounds take priority, with no partner drag',()=>{
  const c=camera(), p={x:800}, q={x:984}, dt=1/60;
  const step=(a,b)=>{
    p.x+=c.limitTravel(p.x,a,q.x);
    q.x+=c.limitTravel(q.x,b,p.x);
    c.follow(dt,[p,q]);
    for(const v of [p,q])assert.ok(v.x>=c.x+95 && v.x<=c.x+c.width-95);
  };
  step(0,0);
  for(let i=0;i<60;i++)step(3,3);
  assert.equal((p.x+q.x)/2-c.x,346);
  for(let i=0;i<90;i++)step(-3,3);
  assert.equal(c.direction,0);
  const still=p.x;
  for(let i=0;i<150;i++)step(0,4);
  assert.equal(p.x,still);
  assert.equal(q.x-p.x,c.maxSeparation);
  assert.equal(c.limitTravel(q.x,-4,p.x),-4);
  const x=c.x;
  c.follow(dt,[q]);
  assert.ok(Math.abs(c.x-x)<5);
  const held=c.x;
  c.follow(dt,[]);
  assert.equal(c.x,held);
});

test('both fighters can jump the two gaps, reach the gallery and drop back to the firing deck',()=>{
  assert.deepEqual([arena.width,arena.height,viewport.width,viewport.height],[2304,648,1152,648]);
  const [lower,,bridge,deck,gallery]=arena.platforms;
  for(const id of Object.keys(heroes)) {
    const p=new Fighter(id,0,500,arena);
    function jump(from,x,to,drop=false) {
      p.resetPose(from);
      p.x=x;
      p.jumpPressed=drop;
      // The first jump can catch the lip of the upper deck before running off it.
      for(let i=0;i<90;i++)p.update(1/60,from.y===to.y ? right : {down:()=>false},heroes[id]);
      assert.equal(p.support,to);
    }
    jump(lower,716,bridge);
    jump(bridge,1168,deck);
    jump(deck,1472,gallery);
    jump(gallery,1472,deck,true);
  }
});

test('supplies and safe returns cover both ranges, including the far wall',()=>{
  assert.equal(arena.supplies.length,8);
  assert.equal(arena.supplies.filter(([,x])=>x<viewport.width).length,4);
  assert.deepEqual(new Set(arena.supplies.map(([k])=>k)),new Set(['D','M','S','E','H','1UP']));
  for(const [,x,s] of arena.supplies) {
    assert.ok(s===arena.ground || (x>=s.x && x<s.x+s.width));
  }
  const p=new Fighter('id-01',0,1920,arena), c=camera(), training=new Training();
  c.reset(c.end);
  const partner=new Fighter('black-lotus',1,2240,arena);
  for(const near of [null,partner]) {
    const spawn=rangeSpawn(p,heroes[p.id],c,training,near);
    assert.ok(spawn.x>c.x && spawn.x<c.x+c.width && spawn.x>training.pad.x+training.pad.width);
    if(near)assert.ok(Math.abs(spawn.x-near.x)<150);
  }
});

test('a rocket can leave the viewport, hit the distant group and deal splash damage',()=>{
  const r=new Range(), p=new Fighter('id-01',0,1000,arena);
  p.equip('E');
  r.launch(p,{x:1100,y:240,dx:1,dy:0},p.getWeapon(heroes[p.id]));
  r.update(.5);
  assert.ok(r.shots[0].x>viewport.width);
  r.update(.8);
  assert.equal(r.shots.length,0);
  assert.ok(r.hits.some(h=>h.splash) && r.hits.some(h=>!h.splash));
});
