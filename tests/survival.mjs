import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Fighter} from '../js/entities/fighter.js';
import {arena, Range} from '../js/entities/sandbox.js';
import {ground, oneWay, solid} from '../js/engine/platforms.js';
import {survival, chooseSpawn, Vitals} from '../js/engine/survival.js';

const {heroes} = JSON.parse(readFileSync(new URL('../js/data/assets.json',import.meta.url)));
const rates = [25,30,60,120,144];
const tick = (actor,dt,...held) => actor.update(dt,{down:(_,a)=>held.includes(a)},heroes[actor.id]);
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b);
const lethal = {category:'hazard',amount:100};

for (const [id,maxHP] of [['id-01',12],['black-lotus',10]]) {
  const hero = heroes[id];
  const create = () => new Fighter(id,0,500,arena);

  test(id+' damage metadata, immunities, healing and consumption limits',()=>{
    const p = create(), v = p.vitals, events = [];
    v.onEvent = e=>events.push(e);
    assert.deepEqual([v.hp,v.maxHP,v.lives,v.streak,v.immunity],[maxHP,maxHP,3,0,0]);
    assert.equal(v.heal(),0);
    for (const amount of [-1,0,NaN,Infinity,.25]) {
      assert.equal(v.damage({amount}),false);
      assert.equal(v.heal(amount),0);
    }
    const impact = {x:p.x-12,y:p.y-20}, source = {};
    assert.equal(v.damage({source,impact,direction:1}),true);
    assert.equal(v.hp,maxHP-1);
    assert.equal(v.hit.impact,impact);
    assert.equal(v.immunity,1.2);
    assert.equal(v.damage(lethal),false);
    assert.equal(v.heal(),1);
    assert.equal(v.hp,maxHP);
    tick(p,1.19);
    assert.equal(v.damage({category:'heavy'}),false);
    tick(p,.01);
    assert.equal(v.damage({source}),false);
    assert.equal(v.damage({source:{owner:{player:1}}}),false);
    assert.equal(v.damage({category:'heavy'}),true);
    assert.equal(v.hp,maxHP-2);
    assert.equal(v.heal(),2);
    assert.equal(v.damage({category:'boss',amount:5,bypass:true}),true);
    assert.equal(v.hp,maxHP-5);
    assert.equal(v.extraLife(),1);
    assert.equal(v.extraLife(),1);
    assert.equal(v.extraLife(),0);
    assert.equal(v.lives,5);
    assert.deepEqual(events.map(e=>e.type),['hurt','heal','hurt','heal','hurt','extraLife','extraLife']);
    assert.ok(events.every(e=>e.player===0 && e.id===id));
  });

  test(id+' milestone rewards once per life, even when damaged or changing loadout',()=>{
    const p = create(), v = p.vitals, tiers = [];
    v.onEvent = e=>{ if(e.type==='streak') tiers.push([e.streak,e.tier,e.bonus]); };
    for (let i=1;i<=75;i++) {
      v.takedown();
      if (i===16) {
        v.damage({category:'heavy'});
        p.equip('M',2);
      }
      const bonus = i>=50 ? 7 : i>=30 ? 4 : i>=15 ? 2 : 0;
      assert.equal(v.maxHP,maxHP+bonus);
      assert.equal(v.hp,maxHP+bonus-(i>=16 ? 2 : 0));
      assert.equal(v.streak,i);
      if ([15,30,50].includes(i)) {
        assert.equal(v.crown.tier,tiers.length);
        for(let n=0;n<179;n++) tick(p,1/60);
        assert.ok(v.crown);
        tick(p,1/60);
        assert.equal(v.crown,null);
      }
    }
    assert.deepEqual(tiers,[[15,1,2],[30,2,2],[50,3,3]]);
    v.damage(lethal);
    assert.deepEqual([v.hp,v.maxHP,v.streak,v.lives,v.crown],[0,maxHP,0,2,null]);
    v.takedown();
    assert.equal(v.streak,0);
    tick(p,1.5);
    assert.equal(v.hp,maxHP);
    for(let i=0;i<15;i++) v.takedown();
    assert.equal(v.maxHP,maxHP+2);
    assert.equal(tiers.length,4);
  });

  test(id+' hit impulses remain independent of stance, flight, controls and frame rate',()=>{
    for (const hz of rates) for (const state of ['idle','run','jump','slide','crouch','aimDown','drop']) {
      const p = create(), control = create();
      const held = state==='run' ? ['right'] : ['drop','aimDown','crouch'].includes(state) ? ['down','fire'] : [];
      for (const a of [p,control]) {
        if (['drop','aimDown'].includes(state)) {
          a.support = arena.platforms[1];
          a.y = a.support.y;
        }
        if (state==='jump') a.jumpPressed = false;
        if (['slide','drop'].includes(state)) a.jumpPressed = true;
        tick(a,1/hz,...held);
      }
      assert.ok(p.vitals.damage({category:'contact',direction:-1}));
      for(let i=0;i<hz;i++) {
        assert.equal(tick(p,1/hz,...held),tick(control,1/hz,...held));
        assert.equal(p.state,control.state);
        assert.equal(p.y,control.y);
        assert.equal(p.support,control.support);
        assert.equal(p.hitbox(hero).height,control.hitbox(hero).height);
        assert.equal(p.aim,control.aim);
      }
      close(control.x-p.x,survival.knockback[id]);
      assert.equal(p.vitals.hurt,0);
      close(p.vitals.immunity,.2);
    }
  });

  test(id+' at 1 HP a jump and a shot start immediately and repeat on schedule',()=>{
    const p = create(), control = create();
    p.vitals.damage({amount:maxHP-1});
    p.jumpPressed = control.jumpPressed = false;
    for (let i=0;i<120;i++) {
      const fire = tick(p,1/60,'right','fire');
      assert.equal(fire,tick(control,1/60,'right','fire'));
      if (!i) assert.ok(fire && !p.grounded);
      assert.deepEqual([p.x,p.y,p.vy,p.state],[control.x,control.y,control.vy,control.state]);
    }
  });

  for (const hz of rates) test(id+' death, input, weapon retention, shield and final elimination at '+hz+' Hz',()=>{
    const p = create(), v = p.vitals, events = [];
    v.onEvent = e=>events.push(e.type);
    p.equip('E',2);
    const weapon = p.getWeapon(hero);
    const dt = 1/hz;
    while (v.lives) {
      const left = v.lives-1;
      assert.equal(v.damage(lethal),true);
      assert.equal(v.damage({...lethal,bypass:true}),false);
      assert.deepEqual([v.phase,v.hp,v.lives],['dying',0,left]);
      assert.equal(v.heal(),0);
      assert.equal(v.extraLife(),0);
      assert.equal(p.jump(),'busy');
      const x = p.x;
      let n = 0;
      do {
        n++;
        p.jumpPressed = false;
        p.firePressed = true;
        assert.equal(tick(p,dt,'fire','left'),false);
        if (n*dt<1.15-1e-9) assert.equal(v.phase,'dying');
        else if (left && n*dt<1.5-1e-9) assert.equal(v.phase,'waiting');
        assert.equal(v.lives,left);
        assert.equal(p.x,x);
        assert.ok(n<2*hz);
      } while (!v.active && v.phase!=='eliminated');
      assert.equal(n,Math.ceil(hz*(left ? 1.5 : 1.15)));
      if (!left) break;
      assert.deepEqual([v.hp,v.immunity,v.reboot],[maxHP,2,.36]);
      assert.equal(p.getWeapon(hero),weapon);
      assert.equal(p.support,arena.ground);
      assert.equal(tick(p,dt,'fire'),false);
      assert.equal(tick(p,dt),false);
      assert.equal(tick(p,dt,'fire'),true);
      for(let i=3;i<2*hz;i++) {
        assert.equal(v.damage(lethal),false);
        tick(p,dt);
      }
      assert.equal(v.immunity,0);
    }
    for (let n=0;n<hz;n++) assert.equal(tick(p,dt,'right','fire'),false);
    assert.deepEqual(events,['death','respawn','death','respawn','death','eliminated']);
    assert.equal(v.phase,'eliminated');
    assert.equal(v.lives,0);
    v.reset();
    assert.deepEqual([v.phase,v.hp,v.lives,v.immunity,v.hit],['active',maxHP,3,0,null]);
  });
}

test('a lethal hit mid-drop lands on the lower deck and waits for a safe opening',()=>{
  const [lower,upper] = arena.platforms;
  const p = new Fighter('black-lotus',0,500,arena);
  p.support = upper;
  p.y = upper.y;
  p.jumpPressed = true;
  tick(p,1/60,'down','fire');
  assert.equal(p.state,'fall');
  p.vitals.damage(lethal);
  p.findSpawn = ()=>null;
  for (let i=0;i<120;i++) tick(p,1/60,'right','fire');
  assert.equal(p.support,lower);
  assert.equal(p.y,lower.y);
  assert.equal(p.vitals.phase,'waiting');
  p.findSpawn = ()=>({x:620,support:upper});
  tick(p,1/60);
  assert.equal(p.vitals.active,true);
  assert.deepEqual([p.x,p.y,p.support,p.ignored,p.aim,p.duckDepth],[620,upper.y,upper,null,0,0]);
});

test('spawn anchors must fit standing inside visible world bounds on reachable supports',()=>{
  const floor = ground(500), ledge = oneWay(500,390,180);
  const world = { ground:floor, platforms:[ledge,solid(150,410,70,20)], width:1000 };
  const p = new Fighter('id-01',0,700,world);
  p.duckDepth = 1;
  const options = {
    hazards:[{x:240,y:490,width:30,height:10}], hostiles:[{x:320,y:440,width:30,height:40}],
    camera:{x:80,y:100,width:700,height:400},
  };
  const at = (x,support=floor)=>({x,support});
  const choose = points=>chooseSpawn(p,heroes[p.id],points,options);
  assert.equal(choose([at(15),at(90),at(178),at(250),at(312),at(900),at(700,ledge),
    at(501,ledge),at(575,oneWay(500,390,180)),{...at(575,ledge),accessible:false}]),null);
  const a = at(600,ledge), b = at(555,ledge), c = at(480);
  assert.equal(choose([a,b,c]),a);
  options.near = {x:620,y:390};
  assert.equal(choose([a,b,c]),b);
});

test('co-op damage, shield windows and streaks stay separate through staggered deaths',()=>{
  const p = new Fighter('id-01',0,445,arena), q = new Fighter('black-lotus',1,560,arena);
  for (let i=0;i<15;i++) p.vitals.takedown();
  p.vitals.damage();
  tick(p,.7);
  q.vitals.damage();
  tick(p,.5);
  tick(q,.5);
  assert.ok(p.vitals.damage(lethal));
  assert.equal(q.vitals.damage(lethal),false);
  assert.ok(tick(q,.25,'right','fire'));
  assert.ok(q.x>560);
  q.vitals.takedown();
  assert.deepEqual([q.vitals.hp,q.vitals.streak,q.vitals.lives],[9,1,3]);
  tick(p,.7);
  tick(q,.45);
  assert.ok(q.vitals.damage(lethal));
  tick(p,.8);
  tick(q,.8);
  assert.equal(p.vitals.active,true);
  assert.equal(q.vitals.phase,'dying');
  tick(q,.7);
  assert.equal(q.vitals.active,true);
  assert.equal(p.vitals.streak+q.vitals.streak,0);
});

test('co-op goals and earned HP follow each player across worlds until their own death',()=>{
  const saved = survival.coopTiers;
  try {
    survival.coopTiers = [{at:2,bonus:2},{at:4,bonus:2},{at:6,bonus:3}];
    const solo = new Vitals('id-01',0);
    const pair = ['id-01','black-lotus'].map((id,i)=>
      new Fighter(id,i,448+i*130,arena,new Vitals(id,i,true)));
    assert.equal(solo.nextTier.at,15);
    for (const {vitals:v} of pair) {
      v.takedown();
      v.takedown();
      v.damage();
      v.advance(survival.crownDuration);
      assert.equal(v.crown,null);
    }
    const next = {ground:ground(500), platforms:[], width:1000};
    const [p,q] = pair.map(a=>new Fighter(a.id,a.player,450,next,a.vitals));
    assert.deepEqual([p.vitals.streak,p.vitals.hp,p.vitals.maxHP],[2,13,14]);
    p.vitals.damage(lethal);
    assert.deepEqual([p.vitals.streak,p.vitals.maxHP,p.vitals.nextTier.at],[0,12,2]);
    assert.deepEqual([q.vitals.streak,q.vitals.hp,q.vitals.maxHP,q.vitals.nextTier.at],[2,11,12,4]);
    q.vitals.takedown();
    q.vitals.takedown();
    assert.deepEqual([q.vitals.crown.tier,q.vitals.maxHP],[2,14]);
    assert.throws(()=>new Fighter(q.id,0,450,next,q.vitals),/different fighter/);
  } finally { survival.coopTiers = saved; }
});

test('dummy takedowns credit only the shooting life and can be disabled',()=>{
  const p = new Fighter('id-01',0,500,arena);
  p.equip('E',2);
  for(const mode of ['live','disabled','dead','respawn']) {
    const range = new Range();
    const target = range.targets[7];
    const shot = {x:target.x-922,y:480,dx:1,dy:0};
    target.hp = 1;
    range.targets = [target];
    range.countStreak = mode!=='disabled';
    range.launch(p,shot,p.getWeapon(heroes[p.id]));
    if (mode==='dead' || mode==='respawn') {
      p.vitals.damage(lethal);
      range.launch(p,shot,p.getWeapon(heroes[p.id]));
      assert.equal(range.shots.length,1);
      if (mode==='respawn') tick(p,1.5);
    }
    range.update(2.4);
    assert.equal(target.hp,0);
    assert.equal(p.vitals.streak,mode==='live' ? 1 : 0);
    p.vitals.reset();
  }
  assert.equal(p.kills,4);
});

test('a knockback moves through the same wall and world contact solver as normal travel',()=>{
  const world = { ground:ground(500), platforms:[solid(500,400,40,100)], width:1000 };
  const p = new Fighter('id-01',0,477,world);
  assert.equal(p.vitals.damage({direction:NaN}),false);
  assert.equal(p.vitals.damage({direction:1,knockback:Infinity}),false);
  assert.equal(p.vitals.damage({direction:1,knockback:12}),true);
  for(let n=0;n<12;n++) tick(p,1/60);
  assert.equal(p.x,500-heroes[p.id].collision.width/2);
  p.x = 50;
  tick(p,1);
  assert.equal(p.vitals.damage({direction:-1,knockback:8}),true);
  tick(p,.2);
  assert.equal(p.x,48);
  assert.equal(p.support,world.ground);
});

test('a new run reads the configured health, lives, thresholds and recovery timings',()=>{
  const saved = {...survival};
  try {
    Object.assign(survival,{
      baseHP:{'id-01':8}, startLives:2, maxLives:4, heal:3, damage:{heavy:4},
      tiers:[{at:2,bonus:4}], damageImmunity:.4, deathDuration:.6, respawnDelay:.1,
      respawnImmunity:1.55,
    });
    const p = new Fighter('id-01',0,420,arena), v = p.vitals;
    assert.deepEqual([v.hp,v.lives],[8,2]);
    v.setLives(10);
    assert.equal(v.extraLife(),0);
    assert.equal(v.lives,4);
    v.damage({category:'heavy'});
    assert.equal(v.hp,4);
    assert.equal(v.heal(),3);
    v.takedown();
    v.takedown();
    assert.deepEqual([v.hp,v.maxHP,v.immunity],[11,12,.4]);
    tick(p,.4);
    v.damage(lethal);
    tick(p,.7);
    assert.deepEqual([v.hp,v.maxHP,v.lives,v.immunity],[8,8,3,1.55]);
  } finally { Object.assign(survival,saved); }
});
