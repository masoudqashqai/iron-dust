import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {arena, Range} from '../js/entities/sandbox.js';
import {advanceShots,volley} from '../js/engine/projectiles.js';
import {oneWay, solid} from '../js/engine/platforms.js';
import {weaponFor} from '../js/data/weapons.js';

const {heroes}=JSON.parse(readFileSync(new URL('../js/data/assets.json',import.meta.url)));
const id=(category,level=1)=>weaponFor(heroes['id-01'],category,level);
const bl=(category,level=1)=>weaponFor(heroes['black-lotus'],category,level);
const hero=(player=0)=>({player,hits:0,damage:0,kills:0});
const at=(x,y=480,dx=1,dy=0)=>({x,y,dx,dy});
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-7,actual+' vs '+expected);
const rates=[25,30,60,120,144];

function practice(...positions) {
  const range=new Range();
  const blank=range.targets[0];
  range.targets=positions.map(x=>({...blank,x,home:x,hp:100,maxHP:100}));
  return range;
}

for (const [owner,get,category,speed,damages,counts=[1,1]] of [
  ['ID',id,'D',960,[1,1]], ['ID',id,'M',1050,[3,3]],
  ['ID',id,'S',760,[1,1],[7,9]], ['ID',id,'E',630,[7,9]],
  ['BL',bl,'D',607.2,[2,3]], ['BL',bl,'M',800,[1,1]],
  ['BL',bl,'S',650,[2,2],[4,6]], ['BL',bl,'E',1400,[4,5]],
]) {
  for (const level of [1,2]) test(owner+' '+category+level+' launch, travel and direct damage',()=>{
    const weapon=get(category,level);
    const damage=damages[level-1], count=counts[level-1];
    for (const hz of rates) {
      for (const [dx,dy] of [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]]) {
        const range=practice(), player=hero();
        range.launch(player,at(570,240,dx,dy),weapon);
        assert.equal(range.shots.length,count);
        const initial=range.shots.map(({vx,vy})=>({vx,vy}));
        const vx=initial.reduce((s,v)=>s+v.vx,0), vy=initial.reduce((s,v)=>s+v.vy,0);
        close(vx*dy-vy*dx,0);
        assert.ok(vx*dx+vy*dy>0);
        const frames=Math.floor(.1*hz), t=frames/hz;
        for(let i=0;i<frames;i++) range.update(1/hz);
        assert.equal(range.shots.length,count);
        range.shots.forEach((s,i)=>{
          const {vx,vy}=initial[i];
          close(Math.hypot(vx,vy),speed);
          close(s.age,t);
          close(s.x,570+vx*t);
          close(s.y,240+vy*t+.5*(weapon.gravity||0)*t*t);
          close(s.vy,vy+(weapon.gravity||0)*t);
          if (!weapon.gravity) close(s.distance,speed*t);
        });
      }
      const range=practice(550), player=hero();
      range.launch(player,at(500),weapon);
      for (let i=0;i<Math.ceil(.15*hz);i++) range.update(1/hz);
      assert.equal(player.hits,count);
      assert.equal(player.damage,damage*count);
      assert.equal(range.targets[0].hp,100-damage*count);
      assert.equal(new Set(range.hits.map(h=>h.volley)).size,1);
      assert.ok(range.hits.every(h=>!h.splash && h.damage===damage && h.weapon.id===weapon.id));
    }
  });
}

test('Magnum keeps its 1,320 px reach and catches thin targets in both directions',()=>{
  const reach=528*2.5;
  for(const level of [1,2]) for(const dir of [-1,1]) {
    const weapon=bl('D',level), x=dir>0?100:arena.width-100;
    for(const distance of [12,reach-.01,reach+.01]) {
      const [shot]=volley(hero(),at(x,240,dir),weapon,0,1);
      const box={x:x+dir*distance-(dir<0?1:0),y:239,width:1,height:2,target:{hp:10}};
      const hits=[];
      const remaining=advanceShots([shot],distance===12?1/25:3,arena,[box],
        (_,target,point,damage)=>hits.push(damage),assert.fail);
      assert.deepEqual(hits,distance<reach?[level+1]:[]);
      assert.equal(remaining.length,0);
      close(shot.distance,Math.min(distance,reach));
    }
  }
});

test('tightened SMG pattern stays centered, deterministic and personal to the shooter',()=>{
  const widths=[];
  for (const level of [1,2]) {
    const range=practice(), a=hero(), b=hero(1), angles=[];
    for (let i=0;i<14;i++) {
      range.launch(a,at(500),bl('M',level));
      const {vx,vy}=range.shots.at(-1);
      angles.push(Math.atan2(vy,vx)*180/Math.PI);
      if (i===1) {
        range.launch(b,at(500),bl('M',level));
        close(range.shots.at(-1).vy,0);
      }
    }
    close(angles.reduce((sum,n)=>sum+n,0),0);
    widths.push(Math.max(...angles)-Math.min(...angles));
    close(widths.at(-1),bl('M',level).spread);
  }
  assert.ok(widths[0]>widths[1] && widths[1]>0);
});

test('individual pellets stop at the range limit even on a long frame',()=>{
  for (const get of [id,bl]) for (const level of [1,2]) {
    const weapon=get('S',level);
    assert.ok(weapon.spread>0 && weapon.range>0 && weapon.lifetime>0);
    const range=practice(100+weapon.range+22), player=hero();
    range.launch(player,at(100),weapon);
    const shots=[...range.shots];
    range.update(1);
    assert.equal(player.hits,0);
    assert.equal(range.shots.length,0);
    const angles=shots.map(s=>Math.atan2(s.vy,s.vx));
    close(angles.at(-1)-angles[0],weapon.spread*Math.PI/180);
    for(const s of shots) {
      assert.ok(s.distance<=weapon.range+1e-7);
      assert.ok(s.age<=weapon.lifetime+1e-7);
    }
    close(shots[Math.floor(shots.length/2)].distance,weapon.range);
    assert.ok(bl('S',level).range<id('S',level).range);
  }
});

test('sweep finds the nearest target and one additional target only on HMG II',()=>{
  for (const level of [1,2]) {
    const range=practice(280,220,160), player=hero();
    range.launch(player,at(100),id('M',level));
    range.update(.25);
    assert.deepEqual(range.hits.map(h=>h.center),level===1?[160]:[160,220]);
    assert.equal(range.shots.length,0);
    assert.deepEqual(range.hits.map(h=>h.penetrated),level===1?[false]:[true,false]);
  }
});

test('a penetrating shot starting inside its victim never damages it twice',()=>{
  const range=practice(200,350), player=hero();
  range.launch(player,at(200),id('M',2));
  for (let i=0;i<30;i++) range.update(1/144);
  assert.deepEqual(range.targets.map(t=>t.hp),[97,97]);
  assert.equal(player.hits,2);
});

test('a moving corner can cross the shot between two 25 Hz frames',()=>{
  const range=practice(200), player=hero();
  range.targets[0].travel=154;
  range.launch(player,at(181,440,0,1),id('M'));
  range.update(.04);
  assert.ok(range.targets[0].x-21>181);
  assert.equal(player.hits,1);
  close(range.hits[0].y,448);
});

test('switches and upgrades cannot change rounds already in flight',()=>{
  const range=practice(500), player=hero();
  player.weapon=bl('E');
  range.launch(player,at(400),player.weapon);
  range.update(.05);
  player.weapon=bl('M',2);
  range.launch(player,at(410),player.weapon);
  range.update(.25);
  assert.deepEqual(range.hits.map(h=>[h.weapon.id,h.damage,h.volley]),[['rail',4,1],['smg',1,2]]);
  assert.equal(range.blasts.length,0);
});

test('co-op resolves actual impact order, caps damage, and lets later rounds pass a KO',()=>{
  const range=practice(230,320), first=hero(), second=hero(1);
  range.targets[0].hp=1;
  range.launch(first,at(160),bl('D',2));
  range.launch(second,at(160),id('M'));
  range.update(.35);
  assert.deepEqual(range.hits.map(h=>[h.player,h.center,h.damage]),[[1,230,1],[0,320,3]]);
  assert.equal(first.kills,0);
  assert.equal(second.kills,1);
});

test('explosions apply direct damage once, fall off, and skip both players',()=>{
  for (const level of [1,2]) {
    const w=id('E',level);
    const range=practice(280,280+w.radius*.25,280+w.radius*.75,280+w.radius,265,281);
    const a=Object.assign(range.targets[4],hero()), b=Object.assign(range.targets[5],hero(1));
    range.launch(a,at(220),w);
    range.update(.25);
    assert.equal(range.blasts.length,1);
    assert.deepEqual(range.hits.map(h=>h.splash),[false,true,true]);
    assert.deepEqual(range.targets.map(t=>100-t.hp),
      [w.damage,Math.ceil(w.splash*.75),Math.ceil(w.splash*.25),0,0,0]);
    assert.equal(b.hits,0);
    assert.equal(a.hits,3);
    range.update(.61);
    assert.equal(range.blasts.length,0);
    assert.equal(range.hits.length,0);
  }
});

test('respawn restores full health and excludes old direct and splash damage',()=>{
  const range=practice(900,960), player=hero();
  range.targets[0].hp=1;
  range.launch(player,at(870),id('D'));
  range.update(.02);
  assert.equal(player.kills,1);
  range.launch(player,at(100),id('E'));
  for(let i=0;i<120;i++) range.update(1/60);
  assert.deepEqual(range.targets.map(t=>t.hp),[100,93]);
  range.launch(player,at(870),id('D'));
  range.update(.02);
  assert.equal(range.targets[0].hp,99);
});

test('rail travels through decks, hits in order and never hits the same body twice',()=>{
  for (const level of [1,2]) for (const hz of rates) {
    const w=bl('E',level), player=hero();
    assert.equal(w.gravity,0);
    assert.equal(w.radius,0);
    assert.equal(w.penetration,level-1);
    const range=practice(365,270,200);
    range.launch(player,at(200),w);
    assert.equal(player.hits,0);
    for(let i=0;i<Math.ceil(.25*hz);i++) range.update(1/hz);
    assert.deepEqual(range.hits.map(h=>h.center),level===1?[200]:[200,270]);
    assert.deepEqual(range.hits.map(h=>h.penetrated),level===1?[false]:[true,false]);
    assert.equal(range.shots.length,0);
    assert.equal(range.blasts.length,0);
    const deck=practice(500);
    deck.launch(player,at(500,205,0,1),w);
    deck.update(.1);
    close(deck.shots[0].x,500);
    close(deck.shots[0].y,345);
    deck.update(.2);
    assert.equal(deck.targets[0].hp,100-w.damage);
    assert.equal(deck.blasts.length,0);
  }
});

test('a two-pixel solid stops a rail pulse even inside a single long frame',()=>{
  const range=practice(), w=bl('E',2);
  const world={...arena,platforms:[oneWay(300,360,400),solid(300,300,400,2)]};
  range.launch(hero(),at(500,400,0,-1),w);
  const [shot]=range.shots;
  const shots=advanceShots(range.shots,.12,world,[],assert.fail,assert.fail);
  assert.equal(shots.length,0);
  close(shot.y,302);
});

test('both shotgun fans reach 110% of Phase 2.7.1 path lengths at unchanged speed',()=>{
  for(const [get,base,speed,spread] of [[id,[268.4,297],760,[32,34]],[bl,[191.4,213.4],650,[25,25]]]) {
    for(const level of [1,2]) {
      const w=get('S',level), reach=base[level-1]*11/10;
      close(w.range,reach);
      assert.equal(w.spread,spread[level-1]);
      close(w.lifetime,reach/speed);
      for(const hz of rates) {
        const range=practice(), player=hero();
        range.launch(player,at(300,240),w);
        const shots=[...range.shots];
        while(range.shots.length) range.update(1/hz);
        for(const s of shots) {
          close(s.distance,reach);
          close(Math.hypot(s.x-300,s.y-240),reach);
          const ux=s.vx/speed, uy=s.vy/speed;
          for(const distance of [base[level-1]+.01,reach-.01,reach+.01]) {
            const probe=volley(player,at(300,240),w,0,1).find(q=>q.vy===s.vy);
            const box={x:300+ux*distance,y:240+uy*distance-1,width:1,height:2,target:{hp:10}};
            let hits=0;
            advanceShots([probe],1,arena,[box],()=>hits++,assert.fail);
            assert.equal(hits,distance<reach?1:0);
          }
        }
      }
    }
  }
});

test('rocket flight to contact is time-based, with one blast and no detonation at world edges',()=>{
  for(const level of [1,2]) {
    const w=id('E',level);
    assert.deepEqual([w.radius,w.splash,w.lifetime,w.roundsPerSecond],[level===1?88:106,5,3,1.5]);
    for(const hz of rates) {
      for(const distance of [126,315,630]) {
        const range=practice(100+distance+21);
        range.launch(hero(),at(100),w);
        const [shot]=range.shots;
        while(range.shots.length) range.update(1/hz);
        close(shot.age,distance/630);
        close(range.blasts[0].x,100+distance);
        assert.equal(range.blasts.length,1);
        assert.equal(range.hits.length,1);
      }
      for(const dx of [-1,1]) {
        const range=practice();
        range.launch(hero(),at(dx===1?arena.width-2:2,240,dx,0),w);
        range.update(1/hz);
        assert.equal(range.shots.length+range.blasts.length,0);
      }
    }
    const range=practice();
    range.launch(hero(),at(500,400,0,-1),w);
    const world={...arena,platforms:[solid(300,300,400,2)]}, blasts=[];
    assert.equal(advanceShots(range.shots,.2,world,[],assert.fail,(_,p)=>blasts.push(p)).length,0);
    assert.equal(blasts.length,1);
    close(blasts[0].y,302);
  }
});
