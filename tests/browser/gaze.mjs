// One sustained, keyboard-driven co-op sequence. --sheet optionally replays
// it with the Phase 2.6 renderer in an isolated tab for the comparison.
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
      const samples=await ev('ps.map(p=>[p.s,p.a,p.dir,p.frame,p.flash,p.footShift])');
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
    await hold([...fire,...down,...left],4,'fall',1);
    await keys(held,false);
    const rounds=await ev('fired.map(p=>[p.k,p.x,p.y,p.dx,p.dy])');
    for(const i of [0,1]) {
      const shots=rounds.filter(([k])=>k===i);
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
  c.width=964;c.height=824;
  const p=c.getContext('2d');p.imageSmoothingEnabled=false;
  p.fillStyle='#101721';p.fillRect(0,0,c.width,c.height);
  const label=(s,x,y,ink,size=15)=>{
    p.font='italic 800 '+size+'px "Barlow Arcade", sans-serif';
    p.fillStyle=ink;p.fillText(s,x,y);
  };
  label('IRON DUST',16,33,'#ffb554',25);
  label('DIRECTIONAL AIM',130,33,'#fff6df',25);
  label('2.6  /  2.6.1      +      GAME  1x     /     DETAIL  4x',700,32,'#b3c9dc',15);
  for(const [row,first,second] of [[0,'high','run'],[1,'high','run'],[2,'deck','angled']]){
    const down=row===2, hero=Number(!row);
    const cells=[
      [down?'DECK':'LEVEL',after[down?'deck':'level'][down?1:hero]],
      ['BEFORE',before[first][hero]],['NOW',after[first][hero]],
      ['BEFORE',before[second][hero]],['NOW',after[second][hero]],
      [down?'DROP':'JUMP',after[down?'drop':'air'][hero]]
    ];
    for(const [col,[name,src]] of cells.entries()){
      const x=13+158*col,y=55+row*255;
      const image=new Image();image.src=src;await image.decode();
      const direction=col===1||col===2 ? (down?'DOWN':'UP') :
        col===3||col===4 ? (down?'DOWN 45':'UP 45') : '';
      const bl=row===0 || (down && !col);
      label((bl?'BL':'ID')+'   '+direction,x,y+12,bl?'#ff8b99':'#75dafa');
      p.textAlign='right';
      label(name,x+148,y+12,name==='NOW'?'#ffbb57':'#bed0df');
      p.textAlign='left';
      p.drawImage(image,x,y+18);
      const faceLeft=down || col===5;
      const cx=(faceLeft?92:55)+(faceLeft?-1:1)*(col===5 && down?13:col===3||col===4?6:1);
      const cy=bl?51:down && (col===1||col===2)?44:37;
      p.drawImage(image,cx-18,cy-12,37,24,x,y+150,148,96);
    }
  }
  return c.toDataURL().split(',')[1];
}

const saved={};
if(sheet) {
  const files=['engine/art','engine/aim','engine/lotus','engine/hurt','scenes/survival-fx'];
  for(const file of files) {
    const path='js/'+file+'.js';
    saved[path]=execFileSync('git',['show','ecc82f3:'+path]).toString('base64');
  }
}
const before=sheet&&await play(saved);
const after=await play(null,before.stills);
console.log('Co-op vertical and diagonal aim, run, jump, fall, deck and drop passed');
if(sheet) {
  assert.deepEqual(after.rounds,before.rounds);
  assert.deepEqual(after.poses,before.poses);
  assert(after.stills.level.every((s,i)=>s===before.stills.level[i]),'Horizontal reference changed');
  assert(after.stills.deck[1]===before.stills.deck[1],'BL vertical deck pose changed');
  for(const name of ['run','high','air','deck','angled','drop']) {
    assert(after.stills[name][0]!==before.stills[name][0],'Missing ID change in '+name);
    if(['run','high','air'].includes(name))assert(after.stills[name][1]!==before.stills[name][1],'Missing BL change in '+name);
  }
  console.log(after.rounds.length,'matching shot origins and headings, matching pose and recoil samples');
  writeFileSync('previews/directional-aim.png',Buffer.from(after.png,'base64'));
}
