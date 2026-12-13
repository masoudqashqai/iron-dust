// One sustained, keyboard-driven co-op sequence. --sheet optionally replays
// it with only the Phase 2.6.1 head artwork in an isolated tab.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {boot,ev,stop,room,keys,frame} from './browser.mjs';

const sheet=process.argv.includes('--sheet');
const fire=['KeyH','Numpad4'], up=['KeyW','ArrowUp'], down=['KeyS','ArrowDown'];
const right=['KeyD','ArrowRight'], left=['KeyA','ArrowLeft'], jump=['KeyJ','Numpad5'];

function capture() {
  const src=document.querySelector('#room-canvas');
  return ps.map(({x,y,dir})=>{
    const c=document.createElement('canvas');
    c.width=148;c.height=130;
    const ax=dir==='right'?55:92;
    c.getContext('2d').drawImage(src,Math.round(x)-ax,Math.round(y)-122,148,130,0,0,148,130);
    return c.toDataURL();
  });
}

async function play(overrides,previous) {
  await boot(false,false,overrides);
  try {
    // Start both tabs on the same clock to avoid rounding a flash boundary
    // differently when the two pages finish loading at different times.
    await ev('window.now=10000;step(2)');
    await room(true);
    const stills={},poses=[];
    let held=[];
    async function hold(next,ticks,state,aim,name) {
      await keys(held.filter(k=>!next.includes(k)),false);
      await keys(next.filter(k=>!held.includes(k)));
      held=next;
      await frame(ticks);
      const samples=await ev('ps.map(p=>[p.s,p.a,p.dir,p.action,p.frame,p.flash,p.footShift])');
      for(const row of samples)assert.deepEqual(row.slice(0,2),[state,aim],name);
      poses.push(samples);
      if(sheet && name)stills[name]=await ev('('+capture+')()');
    }
    await hold(fire,4,'fire',0,'level');
    await hold([...fire,...up],10,'fire',-2,'high');
    await hold([...fire,...up,...right],10,'run',-1,'run');
    // Face left on the jump. Exercise the wide ID grip and BL's separate
    // arm atlas at L2, then return to the deck and drop while firing.
    await ev(`['S','E'].forEach((slot,i)=>{
      const pick=s=>document.querySelector('.test-kit [data-player="'+i+'"][data-'+s+']').click();
      pick('category='+slot);pick('level="2"');
    })`);
    await hold([...fire,...up,...jump,...left],8,'jump',-1);
    await hold([...fire,...up],14,'jump',-2,'air');
    await hold([...fire,...up],9,'fall',-2);
    await hold([],35,'idle',0);
    await hold([...fire,...down],6,'aimDown',2,'deck');
    await hold([...fire,...down,...left],36,'aimDiagonal',1,'angled');
    await hold([...fire,...down,...jump],6,'fall',2,'drop');
    await hold([...fire,...down,...left],4,'fall',1,'dropDiagonal');
    await keys(held,false);
    const rounds=await ev('fired.map(p=>[p.k,p.x,p.y,p.dx,p.dy,p.time,p.frame,p.flash])');
    for(const i of [0,1]) {
      const shots=rounds.filter(([k])=>k===i);
      assert(shots.some(([,,,x,y])=>x===1 && y===0));
      assert(shots.some(([,,,x,y])=>Math.abs(x)<1e-8 && y===-1));
      assert(shots.some(([,,,x,y])=>x>.7 && y<-.7));
      assert(shots.some(([,,,x,y])=>Math.abs(x)<1e-8 && y===1));
      assert(shots.some(([,,,x,y])=>x<-.7 && y>.7));
    }
    const png=previous && await ev('('+board+')(...'+JSON.stringify([previous,stills])+')');
    return {poses,rounds,stills,png};
  } finally {await stop()}
}

async function board(before,after) {
  const c=document.createElement('canvas');
  c.width=980;c.height=656;
  const p=c.getContext('2d');p.imageSmoothingEnabled=false;
  p.fillStyle='#101721';p.fillRect(0,0,c.width,c.height);
  const label=(s,x,y,ink,size=15,align='left')=>{
    p.font='italic 800 '+size+'px "Barlow Arcade", sans-serif';
    p.textAlign=align;
    p.fillStyle=ink;p.fillText(s,x,y);
  };
  label('IRON DUST',16,33,'#ffb554',25);
  label('UPWARD AIM',130,33,'#fff6df',25);
  label('2.6.1  /  2.6.2       GAME  1x      DETAIL  4x',964,32,'#b3c9dc',15,'right');
  p.fillStyle='#344657';p.fillRect(16,47,948,1);
  for(const [hero,y,tag,ink] of [[1,56,'BLACK LOTUS','#ff8b99'],[0,356,'ID-01','#75dafa']]){
    // The tight gutters pair each matched pose. Both crops in a pair use
    // exactly the same head window, including the shoulder and collar.
    for(const [x,pose,state,source,cx] of [
      [16, tag,        'LEVEL', after.level,56],
      [180,'VERTICAL', 'BEFORE',before.high,56],
      [334,'VERTICAL', 'AFTER', after.high, 56],
      [498,'DIAGONAL', 'BEFORE',before.run, 61],
      [652,'DIAGONAL', 'AFTER', after.run,  61],
      [816,'AIRBORNE', 'AFTER', after.air,  91],
    ]){
      const image=new Image();image.src=source[hero];await image.decode();
      label(pose,x,y+16,ink);
      label(state,x+148,y+16,state==='AFTER'?'#ffbb57':'#bed0df',15,'right');
      p.drawImage(image,x,y+24);
      p.drawImage(image,cx-18,hero===1?36:22,37,32,x,y+156,148,128);
    }
  }
  return c.toDataURL().split(',')[1];
}

const path='js/engine/gaze.js';
const before=sheet && await play({
  [path]:execFileSync('git',['show','d384abe:'+path]).toString('base64')
});
const after=await play(null,before?.stills);
console.log('Co-op vertical and diagonal aim, run, jump, fall, deck and drop passed');
if(sheet) {
  assert.deepEqual(after.rounds,before.rounds);
  assert.deepEqual(after.poses,before.poses);
  for(const [i,tag] of ['ID','BL'].entries()) {
    for(const name of ['level','deck','angled','drop','dropDiagonal']) {
      assert(after.stills[name][i]===before.stills[name][i],tag+' changed in '+name);
    }
    for(const name of ['run','high','air']) {
      assert(after.stills[name][i]!==before.stills[name][i],'Missing '+tag+' change in '+name);
    }
  }
  console.log(after.rounds.length,'matching shots, poses and flashes. Both level and all downward crops match d384abe.');
  writeFileSync('previews/upward-aim.png',Buffer.from(after.png,'base64'));
}
