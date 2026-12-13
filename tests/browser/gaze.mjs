// One co-op sequence and four short overhead samples. --sheet also
// replays the co-op inputs against the last live 2.6.4 artwork in an isolated tab.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {boot,ev,stop,room,keys,frame} from './browser.mjs';
import {instrument25} from './audit.mjs';

const sheet=process.argv.includes('--sheet');
const fire=['KeyH','Numpad4'], up=['KeyW','ArrowUp'], down=['KeyS','ArrowDown'];
const right=['KeyD','ArrowRight'], left=['KeyA','ArrowLeft'], jump=['KeyJ','Numpad5'];

function capture(above=122) {
  const src=document.querySelector('#room-canvas');
  return ps.map(({x,y,dir})=>{
    const c=document.createElement('canvas');
    c.width=148;c.height=above+8;
    const ax=dir==='right'?55:92;
    c.getContext('2d').drawImage(src,Math.round(x)-ax,Math.round(y)-above,148,c.height,0,0,148,c.height);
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
    const rounds=await ev('fired.map(p=>[p.k,p.x,p.y,p.dx,p.dy,p.time,p.frame,p.flash,p.a,p.ground])');
    for(const i of [0,1]) {
      const shots=rounds.filter(([k])=>k===i);
      assert(shots.some(([,,,x,y])=>x===1 && y===0));
      assert(shots.some(([,,,x,y])=>Math.abs(x)<1e-8 && y===-1));
      assert(shots.some(([,,,x,y])=>x>.7 && y<-.7));
      assert(shots.some(([,,,x,y])=>Math.abs(x)<1e-8 && y===1));
      assert(shots.some(([,,,x,y])=>x<-.7 && y>.7));
    }
    if(!overrides)await checkTurns(stills);
    const png=previous && await ev('('+board+')(...'+JSON.stringify([previous,stills])+')');
    return {poses,rounds,stills,png};
  } finally {await stop()}
}

async function checkTurns(stills) {
  await ev('('+instrument25+')()');
  await room(false,true);
  function strips(){
    const [{x,y}]=ps;
    const c=document.querySelector('#room-canvas').getContext('2d');
    const band=(dx,dy,w,h)=>c.getImageData(Math.round(x)+dx,y+dy,w,h).data.join();
    return [band(-6,-62,13,11),band(-22,-23,45,23)];
  }
  for(const tag of ['D1','M2','S1','E2']){
    const left=tag[1]==='2';
    await ev('prepare("overhead","'+tag+'",1000/60)');
    if(left){await keys(['ArrowLeft']);await frame(2);await keys(['ArrowLeft'],false)}
    await keys(['ArrowUp']);
    await frame(5);
    const [chest,boots]=await ev('('+strips+')()');
    if(sheet)stills[tag]=await ev('('+capture+')(140)');
    await keys(['KeyW']);
    await frame();
    const [impact,contact]=await ev('('+strips+')()');
    assert.notEqual(chest,impact,tag+' torso stayed still');
    assert.equal(boots,contact,tag+' boots moved');
    assert.deepEqual(await ev('fired.map(s=>[s.action,s.frame,s.dx,s.dy,s.dir])'),
      [['aimUp',0,0,-1,left?'left':'right']]);
    if(sheet && tag==='S1'){
      await frame(3);
      stills.kick=await ev('('+capture+')(140)');
    }
    await keys(['KeyW','ArrowUp'],false);
    await frame();
    assert.equal(await ev('ps[0].drawAim'),-1);
    await keys(['KeyE','ArrowUp']);
    await frame();
    assert.deepEqual(await ev('ps.map(p=>[p.s,p.a,p.dir])'),[['jump',-2,left?'left':'right']]);
    await keys(['KeyE','ArrowUp'],false);
  }
  const {errors,result}=await ev('audit()');
  assert.deepEqual(errors,[]);
  assert.equal(result.volleys,4);
  console.log('Four overhead launches, hand/flash transforms, body response, boots, release and jump passed');
}

async function board(before,after) {
  const c=document.createElement('canvas');
  c.width=828;c.height=870;
  const p=c.getContext('2d');p.imageSmoothingEnabled=false;
  p.fillStyle='#101721';p.fillRect(0,0,c.width,c.height);
  const label=(s,x,y,ink,size=15,align='left')=>{
    p.font='italic 800 '+size+'px "Barlow Arcade", sans-serif';
    p.textAlign=align;
    p.fillStyle=ink;p.fillText(s,x,y);
  };
  const gold='#ffb554',light='#fff6df',blue='#75dafa',pink='#ff8b99',grey='#b3c9dc';
  const get=async src=>{const img=new Image();img.src=src;await img.decode();return img};
  label('IRON DUST',16,33,gold,25);
  label('VERTICAL AIM   /   2.6.5',130,33,light,25);
  label('COMBAT SANDBOX     1x   +   4x',812,32,grey,16,'right');
  p.fillStyle='#344657';p.fillRect(16,47,796,1);
  const top=[
    [before.high[0],'ID   /   2.6.4',grey],[after.high[0],'ID   /   2.6.5',blue],
    [after.level[1],'BL   /   LEVEL AIM',grey],[before.high[1],'BL   /   2.6.4',grey],
    [after.high[1],'BL   /   2.6.5',pink],
  ];
  for(const [i,[src,text,ink]] of top.entries()){
    const x=16+i*162,img=await get(src);
    label(text,x,73,ink,17);
    p.drawImage(img,x,83);
    p.drawImage(img,i<2?41:36,i<2?18:24,37,35,x,217,148,140);
  }
  label('BLACK LOTUS',16,393,pink,21);
  label('OVERHEAD STANCE',134,393,light,21);
  label('GROUNDED     3x',812,392,grey,16,'right');
  for(const [i,[slot,title]] of [
    ['D1','MAGNUM   /   L1'],['M2','COMPACT SMG   /   L2'],['S1','SAWED-OFF   /   L1'],
    ['kick','RECOIL   /   +50 MS'],['E2','CRIMSON RAIL   /   L2'],
  ].entries()){
    const x=16+i*162,img=await get(after[slot][0]);
    label(title,x,420,slot==='kick'?gold:grey,16);
    p.drawImage(img,slot.endsWith('2')?68:31,0,49,143,x,429,147,429);
  }
  return c.toDataURL().split(',')[1];
}

const paths=['data/assets.json','data/lotus-poses.js','engine/art.js','engine/lotus.js',
  'engine/gaze.js','entities/fighter.js','scenes/room.js'].map(file=>'js/'+file);
paths.push('assets/characters/black-lotus/overhead.png');
const before=sheet && await play(Object.fromEntries(paths.map(path=>
  [path,execFileSync('git',['show','1279ec6:'+path]).toString('base64')])));
const after=await play(null,before?.stills);
console.log('Co-op vertical and diagonal aim, run, jump, fall, deck and drop passed');
if(sheet) {
  // Only BL's grounded vertical origin and animation cel may change.
  const shots=rounds=>rounds.map(row=>row[0]===1 && row[8]===-2 && row[9] ?
    [row[0],Math.round(row[3]),row[4],row[5],row[7]]:row);
  assert.deepEqual(shots(after.rounds),shots(before.rounds));
  const samples=poses=>poses.map(pair=>pair.map((row,i)=>
    i===1 && row[0]==='fire' && row[1]===-2?[...row.slice(0,3),...row.slice(5)]:row));
  assert.deepEqual(samples(after.poses),samples(before.poses));
  for(const [i,tag] of ['ID','BL'].entries()) {
    for(const name of ['level','run','air','deck','angled','drop','dropDiagonal']) {
      assert(after.stills[name][i]===before.stills[name][i],tag+' changed in '+name);
    }
    assert(after.stills.high[i]!==before.stills.high[i],'Missing '+tag+' change overhead');
  }
  console.log(after.rounds.length,'matching shot times and headings. Horizontal, run, air and downward crops match 1279ec6.');
  writeFileSync('previews/upward-aim-265.png',Buffer.from(after.png,'base64'));
}
