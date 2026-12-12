// Capture the real sandbox twice with identical inputs. Use only the earlier
// revision's changed resources in the first tab. The local game stays live.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {boot,ev,stop,room,tap,keys,frame,reset,tmp} from './browser.mjs';
import {apng,recorder} from './record.mjs';

const paths=['js/data/assets.json','js/data/lotus-poses.js','js/engine/art.js',
  'js/entities/fighter.js','assets/characters/black-lotus/center-down.png'];
const baseline=Object.fromEntries(paths.map(path=>[path,
  execFileSync('git',['show','29bc443:'+path]).toString('base64')]));
const duration=90;

function burst(ticks){
  const src=document.querySelector('#room-canvas'),c=document.createElement('canvas');
  c.width=158;c.height=107;
  const p=c.getContext('2d'),frames=[],shots=[],poses=[];
  for(let i=0;i<ticks;i++){
    step();
    const actor=ps[0],x=Math.round(actor.x),y=Math.round(actor.y);
    if(actor.shot)shots.push(i);
    poses.push(actor.frame);
    p.drawImage(src,x-79,y-89,158,107,0,0,158,107);
    frames.push(c.toDataURL());
  }
  return {frames,shots,poses};
}

async function film(vertical){
  await room(false,true);
  const tracks=[];
  for(const level of [1,2])for(const key of 'DMSE'){
    await reset();
    for(let i=0;i<2;i++){await tap('KeyE');await frame(45)}
    await keys(['ArrowRight']);await frame(57);await keys(['ArrowRight'],false);
    if(level===2){await keys(['ArrowLeft']);await frame(2);await keys(['ArrowLeft'],false)}
    await ev(`(()=>{
      const choose=x=>document.querySelector('.test-kit [data-player="0"][data-'+x+']').click();
      choose('category="${key}"');choose('level="${level}"');
    })()`);
    const held=vertical?['ArrowDown','KeyW']:['KeyW'];
    await keys(held);
    const track=await ev('('+burst+')('+duration+')');
    await keys(held,false);
    assert.deepEqual(await ev('[ps[0].dir,ps[0].a,ps[0].y]'),[level===1?'right':'left',vertical?2:0,288]);
    assert.equal(track.shots[0],0);
    for(const t of track.shots)assert.equal(track.poses[t],0);
    tracks.push(track);
  }
  return tracks;
}

// Draw a full native frame or a 3x detail from the same time sample.
function layout(ticks,detail){
  const cell=detail?225:160,height=detail?159:107;
  const width=cell*4;
  window.compose=(p,t)=>{
    const level=t<ticks?1:2;
    p.fillStyle='#0c131d';p.fillRect(0,0,width,p.canvas.height);
    p.textAlign='left';p.font='bold 14px Consolas, monospace';
    p.fillStyle='#fff1db';p.fillText('BLACK LOTUS  /  '+(detail?'3× DETAIL   ·   HALF SPEED':'1× NATIVE   ·   REAL TIME'),10,20);
    p.fillStyle='#85eaee';p.textAlign='right';
    p.fillText(level===1?'LEVEL 1   →':'←   LEVEL 2',width-12,20);
    p.textAlign='center';p.fillStyle='#ffae55';
    ['MAGNUM','COMPACT SMG','SAWED-OFF','CRIMSON RAIL'].forEach((label,i)=>p.fillText(label,(i+.5)*cell,44));
    const titles=['HORIZONTAL    /    REFERENCE','VERTICAL    /    2.5.4','VERTICAL    /    2.5.5'];
    for(let r=0;r<3;r++){
      const y=53+r*(height+27);
      p.fillStyle='#1a2837';p.fillRect(1,y,width-2,23);
      p.fillStyle=['#ffcf91','#ffaaa2','#85eaee'][r];p.fillText(titles[r],width/2,y+16);
      for(let i=0;i<4;i++){
        const img=captures[r*8+(level-1)*4+i][t%ticks];
        if(detail)p.drawImage(img,42,0,74,53,i*cell+1,y+24,222,159);
        else p.drawImage(img,i*cell+1,y+24);
      }
    }
  };
  return [0,0,width,53+3*(height+27),1];
}

let old;
await boot(false,false,baseline);
try{
  assert.ok(await ev("performance.getEntriesByType('resource').some(e=>e.name.includes('center-down.png?atlas=10-592x1792'))"));
  old=await film(true);
}finally{await stop()}
await boot();
try{
  const current=await film(true),horizontal=await film(false);
  await ev('window.captures=[]');
  for(const [i,track] of [...horizontal,...old,...current].entries()){
    assert.deepEqual(track.shots,old[i%8].shots);
    if(i>=16)console.log('DMSE'[i%4],i<20?1:2,track.poses.slice(0,32).join(''),track.shots.length,'shots');
    await ev(`Promise.all(${JSON.stringify(track.frames)}.map(async src=>{
      const img=new Image();img.src=src;await img.decode();return img;
    })).then(row=>captures.push(row))`);
  }
  for(const detail of [false,true]){
    const name=detail?'reaction-detail':'reaction';
    await ev('('+recorder+')(('+layout+')('+duration+','+detail+'),1,"comparison")');
    await ev('record('+duration*2+',[0,2,4,7,10,16,90,92,94,97,100,106])');
    const count=await ev('movie.length'),frames=[];
    for(let i=0;i<count;i+=10)frames.push(...await ev('movie.slice('+i+','+(i+10)+')'));
    if(detail)for(const f of frames)f.d*=2;
    apng(name,frames);
    writeFileSync(tmp+name+'-strip.png',Buffer.from(await ev('strip()'),'base64'));
  }
}finally{await stop()}
