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

test('opening and reversal peaks are at most half the 33edefb frame shifts, with exact tracking',()=>{
  // Peak displayed displacement in pixels per 60 Hz frame for the same runs at 33edefb.
  for (const [id,seconds,opening,turn] of [['id-01',5,21,26],['black-lotus',4,22,27]]) {
    const c=camera(), p=new Fighter(id,0,451,arena);
    const dx=p.motion.speed/60;
    c.follow(1/60,[p]);
    function run(step,frames,limit,column) {
      for (let i=0;i<frames;i++) {
        const x=c.x;
        p.x+=step;
        c.follow(1/60,[p]);
        assert.ok(Math.abs(c.x-x)<=limit/2);
        if (i>=frames-12) assert.equal(Math.round(p.x)-c.x,column);
      }
    }
    run(dx,seconds*60,opening,380);
    run(-dx,96,turn,772);
  }
});

test('braking is monotone, then stationary aim and short corrections leave the camera still',()=>{
  const c=camera(), p={x:451}, dt=1/60;
  const step=dx=>{ p.x+=dx; c.follow(dt,[p]); };
  step(0);
  for(let i=0;i<240;i++)step(219*dt);
  const release=c.x;
  for(let i=0;i<24;i++) {
    const prev=c.x;
    step(0);
    assert.ok(c.x>=prev && c.x<=release+20);
  }
  assert.ok(c.x>release);
  const held=c.x;
  p.direction='left'; p.aim=-2; p.y=288;
  for (const dx of [-6,-7,-6,0,0,0]) {
    step(dx);
    assert.deepEqual([c.x,c.direction,c.y],[held,1,0]);
  }
  for(let i=0;i<60;i++)step(0);
  assert.equal(c.x,held);
});

test('slides brake into the real endpoint and retain the last travel direction while aiming',()=>{
  function slide(hz,id,sign) {
    const c=camera(), p=new Fighter(id,0,600,arena), dt=1/hz;
    function tick(...keys) {
      p.update(dt,{down:(_,action)=>keys.includes(action)},heroes[id]);
      c.follow(dt,[p]);
    }
    tick();
    for(let i=0;i<3*hz;i++)tick('right');
    // Turn from a standstill for the backward slide, with no pending pan.
    if (sign<0) for(let i=0;i<hz;i++)tick();
    const start=p.x, path=[];
    p.jumpPressed=true;
    for(let i=0;i<2*hz;i++) {
      const before=c.position;
      if (i===0) tick('down',sign>0?'right':'left');
      else tick('up','fire');
      if (i===0) assert.equal(p.state,'slide');
      assert.equal(c.direction,Math.abs(p.x-start)<20 ? 1 : sign);
      assert.ok(sign*(c.position-before)>=-1e-6,'camera moved back after sliding');
      if ((i+1)%(hz/30)===0) path.push(c.x);
    }
    assert.ok(Math.abs(p.x-c.position-(sign>0?380:772))<1e-6);
    const held=c.x;
    tick('down',sign>0?'left':'right');
    assert.deepEqual([c.x,c.direction],[held,sign]);
    return path;
  }
  // ID's final step uses half a tick at 30 Hz and a whole tick at 60 Hz.
  for (const [id,sign] of [['id-01',1],['black-lotus',-1]]) {
    const path=slide(30,id,sign);
    slide(60,id,sign).forEach((x,i)=>assert.ok(Math.abs(x-path[i])<=1));
  }
});

test('resuming a run or following a co-op partner after a slide never overshoots the column',()=>{
  const idle={down:()=>false};
  for (const [id,partnerInput] of [['black-lotus',null],['id-01',right],['black-lotus',idle]]) {
    const c=camera(), p=new Fighter(id,0,500,arena), dt=1/30;
    const q=new Fighter(id==='id-01'?'black-lotus':'id-01',1,780,arena);
    const team=partnerInput ? [p,q] : [p];
    c.follow(dt,team);
    for(let i=-60;i<30;i++) {
      const before=c.position;
      if(i===0)p.jumpPressed=true;
      p.update(dt,i<0 || !partnerInput ? right : idle,heroes[id]);
      if(partnerInput)q.update(dt,partnerInput,heroes[q.id]);
      c.follow(dt,team);
      if(i<0)continue;
      const center=team.length===1 ? p.x : (p.x+q.x)/2;
      assert.ok(c.position>=before-1e-6);
      assert.ok(center-c.position>=380-1e-6);
      if(i===29)assert.equal(Math.round(center)-c.x,380);
      for (const v of team) assert.ok(v.x>=c.x+95 && v.x<=c.x+c.width-95);
    }
  }
});

test('interrupted turns carry velocity, agree across frame rates and clamp at both ends',()=>{
  function traverse(hz) {
    const c=camera(), p={x:451}, dt=1/hz;
    const step=dx=>{ p.x+=dx; c.follow(dt,[p]); };
    step(0);
    for(let i=0;i<4*hz;i++)step(219*dt);
    const turn=[];
    for (const [direction,seconds] of [[-1,.4],[1,.4],[-1,1.6]]) {
      for(let i=1;i<=seconds*hz;i++) {
        const previous=c.velocity;
        step(direction*219*dt);
        assert.ok(Math.abs(c.velocity-previous)<17000*dt);
        if(i%(hz/5)===0)turn.push(c.x);
      }
    }
    assert.deepEqual([Math.round(p.x)-c.x,c.y],[772,0]);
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
  for(let i=0;i<90;i++)step(3,3);
  assert.equal((p.x+q.x)/2-c.x,380);
  for(let i=0;i<90;i++) {
    const before=c.x;
    step(-3,3);
    if(i>=18) {
      assert.equal(c.direction,0);
      assert.ok(c.x<=before);
    }
  }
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
