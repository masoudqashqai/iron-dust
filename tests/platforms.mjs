// node --test tests/platforms.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Fighter} from '../js/entities/fighter.js';
import {arena} from '../js/entities/sandbox.js';
import {ground, oneWay, solid} from '../js/engine/platforms.js';

const {heroes}=JSON.parse(readFileSync(new URL('../js/data/assets.json',import.meta.url)));
const [lower,upper]=arena.platforms;
function step(actor,held=[],dt=1/60) {
  const fire=actor.update(dt,{down:(_,action)=>held.includes(action)},heroes[actor.id]);
  const clip=heroes[actor.id].facings[actor.direction].animations[actor.state];
  const {frame}=actor.sample(heroes[actor.id],{count:3,fps:30});
  assert.ok(frame>=0 && frame<clip.count,actor.state+' frame '+frame);
  return fire;
}

test('one player can drop and land while the other holds diagonal aim',()=>{
  const first=new Fighter('id-01',0,480,arena);
  const second=new Fighter('black-lotus',1,560,arena);
  const maps=[['down','fire'],['down','fire','left']];
  const input={down:(player,action)=>maps[player].includes(action)};
  for (const actor of [first,second]) {
    actor.support=upper;
    actor.y=upper.y;
  }
  first.jumpPressed=true;
  for(let i=0;i<42;i++) {
    for (const actor of [first,second]) actor.update(1/60,input,heroes[actor.id]);
    assert.equal(second.support,upper);
    assert.equal(second.state,'aimDiagonal');
    assert.equal(second.x,560);
    if (i===0) assert.equal(first.state,'fall');
  }
  assert.equal(first.support,lower);
  assert.equal(first.state,'aimDown');
});

test('BL deck motion starts on shots, settles before the next and never replays on a turn',()=>{
  const hero=heroes['black-lotus'];
  for(const key of 'DMSE')for(const level of [1,2])for(const side of ['left','right']){
    const p=new Fighter(hero.id,0,660,arena);
    p.support=upper;p.y=upper.y;p.direction=side;
    p.equip(key,level);
    const sample=()=>p.sample(hero,{count:3,fps:30});
    const frames=new Set();
    let cycles=0;
    for(let i=0;i<240;i++){
      const fired=step(p,['down','fire'],1/240);
      const {frame,flash}=sample();
      if(fired){
        if(i){
          assert.deepEqual([...frames],[0,1,2,3,4]);
          cycles++;
        }
        assert.deepEqual([frame,flash],[0,0]);
        frames.clear();
      }
      if(frames.size)assert.ok(frame>=[...frames].at(-1));
      frames.add(frame);
    }
    assert.ok(cycles>=1);
    let fired=false;
    for(let i=0;i<240&&!fired;i++)fired=step(p,['down','fire',side],1/240);
    assert.ok(fired);
    assert.equal(p.state,'aimDiagonal');
    assert.equal(step(p,['down','fire'],1/240),false);
    assert.equal(sample().frame,4);
    p.equip(key,level===1?2:1);
    assert.equal(sample().frame,4);
    assert.equal(sample().flash,-1);
  }
});

test('BL stands at full height on the first deck shot and remembers the entry direction',()=>{
  const hero=heroes['black-lotus'];
  for(const key of 'DMSE')for(const level of [1,2])for(const side of ['left','right']){
    for(const hz of [25,30,60,120,144])for(const release of [[],['down'],['fire']]){
      const p=new Fighter(hero.id,0,660,arena);
      p.support=upper;p.y=upper.y;p.direction=side;
      p.equip(key,level);
      const tick=held=>step(p,held,1/hz);
      for(let i=0;i<Math.ceil(.4*hz);i++)tick(['down']);
      assert.equal(p.hitbox(hero).height,47);
      let shots=0;
      for(let i=0;i<2*hz;i++){
        const fired=tick(['down','fire']);
        if(!i){
          assert.ok(fired);
          assert.equal(p.sample(hero,hero.weapon.flash).action,'aimRise');
        }
        shots+=Number(fired);
        assert.equal(p.hitbox(hero).height,71);
        assert.equal(p.state,'aimDown');
        assert.equal(p.direction,side);
        assert.equal(p.x,660);
        assert.equal(p.aim,2);
      }
      assert.equal(shots,Math.ceil(p.getWeapon(hero).roundsPerSecond*2));
      for(let i=0;i<Math.ceil(.5*hz);i++)tick(release);
      assert.equal(p.direction,side);
      assert.equal(p.aim,0);
      assert.equal(p.hitbox(hero).height,release.includes('down')?47:71);
      assert.equal(p.sample(hero,hero.weapon.flash).action,undefined);
      tick([side]);
      assert.equal(p.state,'run');
      assert.ok(side==='left'?p.x<660:p.x>660);
    }
  }
});

for (const id of Object.keys(heroes)) {
  test(id+' grounded aim keeps the feet fixed and transitions can be interrupted',()=>{
    const hero=heroes[id], {height,width,crouchHeight}=hero.collision;
    const p=new Fighter(id,0,500,arena);
    p.y=upper.y; p.support=upper;
    const sample=()=>p.sample(hero,{count:3,fps:30});
    for(let i=0;i<30;i++) step(p,['down']);
    assert.equal(p.hitbox(hero).height,crouchHeight);
    assert.equal(step(p,['down','fire']),true);
    assert.equal(sample().action,'aimRise');
    assert.equal(sample().flash,0);
    assert.equal(p.aim,2);
    const verticalHeight=id==='black-lotus'?height:height-5;
    assert.deepEqual(p.hitbox(hero),{x:500-width/2,y:upper.y-verticalHeight,width,height:verticalHeight});
    step(p,['down','fire','left']);
    assert.equal(sample().action,undefined);
    assert.equal(p.state,'aimDiagonal');
    assert.equal(p.hitbox(hero).height,height);
    step(p,['down','fire']);
    step(p,['down']);
    assert.equal(sample().action,'aimReturn');
    assert.equal(sample().flash,-1);
    assert.equal(p.x,500);
    assert.equal(p.y,upper.y);
    step(p,['right']);
    assert.equal(sample().action,undefined);
    assert.equal(p.state,'run');
    assert.ok(p.x>500);
    assert.equal(p.hitbox(hero).height,height);
  });

  for (const hz of [25,30,60,120,144]) test(id+' stacked decks at '+hz+' Hz',()=>{
    const p=new Fighter(id,0,500,arena);
    const tick=(...keys)=>step(p,keys,1/hz);
    for (const deck of [lower,upper]) {
      p.jumpPressed=false;
      for (let i=0;i<hz;i++) tick();
      assert.equal(p.support,deck);
    }
    const shots=[];
    for (let i=0;i<2*hz;i++) {
      const direction=['left','right',null][Math.floor(i*3/hz)%3];
      if (tick('down','fire',direction)) shots.push(i);
      assert.equal(p.aim,direction?1:2);
      assert.equal(p.x,500);
      assert.equal(p.support,upper);
    }
    assert.equal(shots.length,Math.ceil(2*heroes[id].weapon.roundsPerSecond));
    for (const next of [lower,arena.ground]) {
      p.jumpPressed=true;
      tick('fire','down','right');
      assert.equal(p.state,'fall');
      assert.equal(p.aim,1);
      assert.equal(p.jump(true),'ignored');
      for(let i=0;i<hz;i++) tick('fire','down');
      assert.equal(p.support,next);
      assert.equal(p.ignored,null);
      assert.equal(p.aim,next===lower?2:0);
    }
    const start=p.x;
    p.jumpPressed=true;
    do { tick('down','fire'); } while(p.slideRemaining);
    assert.ok(Math.abs(p.x-start-p.motion.speed*p.motion.slideFactor*p.motion.slideDuration)<1e-6);
    assert.equal(p.jump(true),'cooldown');
    assert.equal(p.state,'crouchFire');
    assert.equal(p.aim,0);
  });

  test(id+' catches the first of several surfaces crossed in one tick',()=>{
    const top=oneWay(100,300,200), middle=oneWay(100,304,200);
    const world={width:500,ground:ground(500),platforms:[oneWay(100,309,200),middle,top]};
    const p=new Fighter(id,0,150,world);
    p.y=top.y; p.support=top; p.jumpPressed=true;
    step(p,[],.04);
    assert.equal(p.support,middle);
    assert.equal(p.ignored,null);
    p.y=200; p.support=null; p.vy=4000;
    step(p,[],.04);
    assert.equal(p.support,top);
  });

  test(id+' solid surfaces have a top, sides and underside',()=>{
    const block=solid(200,350,150,32);
    const world={width:600,ground:ground(500),platforms:[block]};
    const p=new Fighter(id,0,285,world);
    p.jumpPressed=false;
    const {height,width}=heroes[id].collision;
    for(let i=0;i<60;i++) {
      step(p);
      assert.ok(p.y-height>=block.y+block.height);
    }
    p.x=180-width/2; p.y=362; p.support=null;
    for(let i=0;i<9;i++) step(p,['right']);
    assert.equal(p.x,200-width/2);
    p.y=305; p.x=260; p.vy=210;
    for(let i=0;i<30;i++) step(p,['down','fire']);
    assert.equal(p.support,block);
    assert.equal(p.aim,0);
    assert.equal(p.jump(true),'slide');
  });
}
