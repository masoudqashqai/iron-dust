// Real room, normal keyboard events and sandbox buttons. The probe only
// observes actors. No test hooks are needed in the shipped game.
import assert from 'node:assert/strict';
import {boot, ev, stop, room, key, keys, tap, frame} from './browser.mjs';
import {station} from '../../js/entities/training.js';

async function observe() {
  const {Fighter} = await import('./js/entities/fighter.js');
  const update = Fighter.prototype.update, players = [];
  Fighter.prototype.update = function(...args) {
    if (this.player!==null) players[this.player] = this;
    return update.apply(this,args);
  };
  window.probe = n=>{
    const p = players[n], v = p.vitals;
    const panel = document.querySelectorAll('.range-stats>div')[n];
    const text = sel=>panel.querySelector(sel).textContent;
    return {
      id:p.id, x:p.x, y:p.y, grounded:p.grounded, state:p.state, weapon:p.category+p.level,
      hp:v.hp, max:v.maxHP, lives:v.lives, streak:v.streak, phase:v.phase,
      immunity:v.immunity, hurt:v.hurt, category:v.hit?.category, crown:v.crown?.tier || 0,
      rounds:fired.filter(s=>s.k===n).length, hits:p.hits, damage:p.damage, takedowns:p.kills,
      hud:[text('.health strong'), +text('.lives strong'), +text('.streak strong'),
        panel.querySelectorAll('.segments i').length,panel.querySelectorAll('.filled').length,
        panel.dataset.weapon,text('.condition')],
    };
  };
  window.press = selector=>{
    const button = document.querySelector(selector);
    if (!button?.offsetWidth || button.disabled || button.closest('[inert]')) {
      throw new Error('Unavailable control '+selector);
    }
    button.click();
  };
}

const rates = [25,30,60,120,144];
const count = (hz,s)=>Math.ceil(hz*s-1e-8);
const advance = (hz,s)=>frame(count(hz,s),1000/hz);
const click = selector=>ev('press('+JSON.stringify(selector)+')');
const dev = name=>click('.survival-dev [data-test="'+name+'"]');
const over = ()=>ev('!!document.querySelector(".game-over")');
const open = async()=>{
  if (!await ev('!!document.querySelector(".survival-dev")?.offsetWidth')) await click('.survival-toggle');
};
async function lineUp(ms) {
  await tap('KeyC');
  await frame(1,ms);
  await open();
}
async function equip(n,tag) {
  const kit = '.test-kit [data-player="'+n+'"]';
  await click(kit+'[data-category="'+tag[0]+'"]');
  await click(kit+'[data-level="'+tag[1]+'"]');
}
let checks = 0;
async function check(n,expected) {
  const p = await ev('probe('+n+')');
  const status = p.phase==='eliminated' ? 'Eliminated' : p.phase!=='active' ? (p.lives ? 'Respawning' : 'Down') :
    p.hp===1 ? 'Critical' : p.immunity ? 'Guard' : '';
  assert.deepEqual(p.hud,[p.hp+'/'+p.max,p.lives,p.streak,p.max,p.hp,p.weapon,status]);
  for (const [k,v] of Object.entries(expected)) assert.equal(p[k],v,'P'+(n+1)+' '+k+' '+JSON.stringify(p));
  checks++;
  return p;
}
const fresh = bl=>({
  id:bl?'black-lotus':'id-01', hp:bl?10:12, max:bl?10:12, lives:3, streak:0, crown:0,
  phase:'active', immunity:0, weapon:'D1', hits:0, damage:0, takedowns:0,
});

async function finalDeath(hz) {
  const frames = count(hz,1.15);
  await frame(frames-1,1000/hz);
  assert.equal(await over(),false);
  await frame(1,1000/hz);
  assert.equal(await over(),true);
}

async function solo(hz,bl) {
  const {max} = fresh(bl), ms = 1000/hz;
  await room(false,bl);
  await open();
  await check(0,fresh(bl));
  await dev('hit');
  await frame(1,ms);
  const hit = await check(0,{hp:max-1});
  assert.ok(hit.hurt>0 && hit.immunity>1);
  await dev('heavy');
  await frame(count(hz,1.2)-1,ms);
  await check(0,{hp:max-1,immunity:0,hurt:0});
  await dev('heavy');
  await frame(1,ms);
  await check(0,{hp:max-3});
  await dev('tier');
  await frame(1,ms);
  await check(0,{hp:max-1,max:max+2,streak:15,crown:1});
  await dev('critical');
  await frame(1,ms);
  await check(0,{hp:1,streak:15});
  await dev('heal');
  await dev('tier');
  await frame(1,ms);
  await check(0,{hp:max+4,max:max+4,streak:30,crown:2});
  await dev('tier');
  await equip(0,'E2');
  await frame(1,ms);
  const inferno = {hp:max+7,max:max+7,streak:50,crown:3,weapon:'E2'};
  await check(0,inferno);
  await lineUp(ms);
  assert.equal(await ev('document.querySelector(".compare").getAttribute("aria-pressed")'),'true');
  const before = await check(0,{...inferno,lives:3});
  await dev('death');
  await keys(['KeyW','KeyE','ArrowRight']);
  const dying = count(hz,1.15);
  await frame(dying-1,ms);
  await check(0,{phase:'dying',hp:0,lives:2,streak:0,crown:0,max,x:before.x,rounds:0});
  await key('ArrowRight',false);
  await frame(1,ms);
  await check(0,{phase:'waiting',lives:2,rounds:0});
  assert.equal(await over(),false);
  await frame(count(hz,1.5)-dying,ms);
  const respawn = await check(0,{phase:'active',lives:2,hp:max,immunity:2,grounded:true,weapon:'E2'});
  assert.ok(respawn.x>=48 && respawn.x<=1104 && [526,407,288].includes(respawn.y));
  await dev('heavy');
  await advance(hz,.2);
  await check(0,{rounds:0,grounded:true,hp:max});
  // Keyup and a fresh press can occur between frames.
  await keys(['KeyW','KeyE'],false);
  await keys(['KeyW','KeyE']);
  await frame(1,ms);
  await keys(['KeyW','KeyE'],false);
  await check(0,{rounds:1,state:'jump',grounded:false,hp:max});
  await dev('less');
  await dev('death');
  await finalDeath(hz);
  await check(0,{phase:'eliminated',lives:0});
  await tap('Enter');
  await frame(2,ms);
  assert.equal(await over(),false);
  await check(0,{...fresh(bl),x:451,y:526});
  assert.ok(await ev('!rng.shots.length && rng.targets.every(t=>t.hp===t.maxHP)'));
}

async function coop(hz,bl) {
  const ms = 1000/hz, a = fresh(bl), b = fresh(!bl);
  await room(true,bl);
  await open();
  await check(0,a);
  await check(1,b);
  await equip(0,'S2');
  await equip(1,'M2');
  await dev('p1');
  await dev('hit');
  await advance(hz,.5);
  await dev('p2');
  await dev('heavy');
  await advance(hz,.7);
  await check(0,{hp:a.max-1,immunity:0});
  assert.ok((await check(1,{hp:b.max-2})).immunity>0);
  await dev('hit');
  await dev('tier');
  await dev('p1');
  await dev('heavy');
  await frame(1,ms);
  await check(0,{hp:a.max-3,streak:0});
  const partner = await check(1,{hp:b.max,streak:15});
  await dev('death');
  await keys(['KeyH','Numpad4','ArrowLeft']);
  await advance(hz,.35);
  await keys(['KeyH','Numpad4','ArrowLeft'],false);
  await check(0,{lives:2,phase:'dying',rounds:0});
  const moving = await check(1,{hp:b.max,lives:3,weapon:'M2'});
  assert.ok(moving.rounds>0 && moving.x<partner.x);
  await dev('p2');
  await dev('death');
  await advance(hz,1.2);
  assert.equal(await over(),false);
  await check(0,{lives:2,hp:a.hp,phase:'active',weapon:'S2'});
  await check(1,{lives:2,hp:0,phase:'waiting',streak:0});
  await advance(hz,.4);
  await check(1,{lives:2,hp:b.hp,phase:'active',weapon:'M2'});
  await dev('reset');
  await frame(1,ms);
  await check(1,{lives:3,hp:b.hp,immunity:0});
  await check(0,{lives:2,weapon:'S2'});
  await dev('p1');
  await dev('less');
  await dev('death');
  await advance(hz,1.3);
  await check(0,{lives:0,phase:'eliminated'});
  assert.equal(await over(),false);
  await dev('p2');
  await dev('tier');
  await lineUp(ms);
  await check(0,{lives:0,phase:'eliminated'});
  await check(1,{hp:b.hp+2,max:b.max+2,streak:15,crown:1,weapon:'M2'});
  await key('Numpad4');
  await advance(hz,.3);
  await key('Numpad4',false);
  assert.ok((await check(1,{hp:b.hp+2,lives:3})).rounds>moving.rounds);
  await dev('p2');
  await dev('less');
  await dev('less');
  await dev('death');
  await finalDeath(hz);
  await click('.game-over .menu-item');
  await frame(2,ms);
  await check(0,a);
  await check(1,b);
  await open();
  await dev('over');
  await finalDeath(hz);
  await tap('ArrowDown');
  await tap('Enter');
  assert.equal(await ev('document.querySelector("#screen").dataset.scene'),'menu');
}

// Walk to the relocated station, then start a fresh warning cycle.
async function approach(hz,bl,coop=false) {
  const held=coop?['KeyD','ArrowRight']:['ArrowRight'];
  await open();
  await dev('training');
  await keys(held);
  await advance(hz,(station.x-254-(coop?581:451))/(bl?219:171));
  await keys(held,false);
  await dev('training');
}

async function lanes(hz,bl) {
  // Run into the active lanes, take both hits, then duck under the next
  // high bolt and jump over the low one. No actor is repositioned by the probe.
  await room(false,bl);
  const {max} = fresh(bl);
  await approach(hz,bl);
  await advance(hz,2.2);
  await check(0,{hp:max-1,category:'projectile'});
  await advance(hz,1.9);
  await check(0,{hp:max-3,category:'heavy'});
  await key('ArrowDown');
  await advance(hz,2.8);
  await check(0,{hp:max-3,state:'crouch',immunity:0});
  await key('ArrowDown',false);
  await tap('KeyE');
  await advance(hz,1.1);
  await check(0,{hp:max-3,grounded:true});
}

async function partnerLanes() {
  for (const dodge of [false,true]) {
    await room(true);
    await approach(60,true,true);
    const start=await ev('ps[0].x');
    if (dodge) await key('ArrowDown');
    await frame(132);
    await check(1,{hp:dodge ? 10 : 9,state:dodge ? 'crouch' : 'idle'});
    if (dodge) await key('ArrowDown',false);
    await frame(60);
    if (dodge) await tap('Numpad5');
    await frame(45);
    await check(1,{hp:dodge ? 10 : 7,grounded:!dodge});
    await check(0,{...fresh(false),x:start});
  }
}

async function supplies() {
  await room(true);
  await open();
  await dev('p2');
  await dev('death');
  await key('Numpad4');
  await frame(12);
  await dev('reset');
  await frame(4);
  await check(1,{rounds:0,phase:'active'});
  await key('Numpad4',false);
  await dev('critical');
  await dev('health');
  await dev('life');
  await frame(24);
  const recovering = await check(1,{hp:3,lives:4});
  await tap('Escape');
  await frame(90);
  await check(1,{immunity:recovering.immunity});
  await tap('Escape');
  await dev('more');
  await dev('life');
  await frame(30);
  await check(1,{lives:5});
  // A capped player's dropped module stays in the world until it can help.
  await dev('less');
  await frame();
  await check(1,{lives:5});
  await dev('lives');
  await dev('heal');
  await dev('health');
  await frame(36);
  await dev('hit');
  await frame();
  await check(1,{hp:10,lives:3});
  await check(0,fresh(false));
  await dev('training');
  await dev('streak');
  await dev('tier');
  await equip(1,'M2');
  await key('ArrowRight');
  await frame(53);
  await key('ArrowRight',false);
  await tap('F8');
  await key('Numpad4');
  await frame(180);
  assert.ok(await ev('document.querySelector(".key-check").innerText.includes("Numpad4")'));
  await tap('F8');
  const a = await check(1,{hp:12,streak:15,crown:0});
  assert.ok(a.takedowns>0 && a.x>750);
  await dev('streak');
  // Turn toward the two stationary 10 HP dummies with P1 in the line of fire.
  await key('ArrowLeft');
  await frame();
  await key('ArrowLeft',false);
  await frame(150);
  await key('Numpad4',false);
  const b = await check(1,{hp:12});
  assert.ok(b.takedowns>a.takedowns);
  assert.equal(b.streak,15+b.takedowns-a.takedowns);
  await check(0,fresh(false));
}

await boot();
try {
  await ev('('+observe.toString()+')()');
  if (process.argv.includes('--smoke')) {
    await solo(60,true);
    await coop(60,false);
    console.log('60 Hz solo and co-op hits, crowns, lineup, respawn and retry passed');
  } else {
    await partnerLanes();
    await supplies();
    console.log('P2 lane hits and dodges, recovery modules, toggles, pause and F8 passed');
    for (const hz of rates) {
      for (const bl of [false,true]) {
        await solo(hz,bl);
        await lanes(hz,bl);
      }
      await coop(hz,hz===30 || hz===120);
      console.log(hz+' Hz: both solo fighters, live lanes and co-op passed');
    }
  }
  console.log(checks+' player and HUD snapshots passed');
} finally {
  await stop();
}
