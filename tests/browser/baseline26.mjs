// Compare the approved renderer and the current one in separate Chrome profiles.
// Only the first tab receives historical modules. No worktree files are replaced.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {boot,ev,stop} from './browser.mjs';

const revision='49ffbaf';
const git=(...args)=>execFileSync('git',args);
const assets=git('ls-tree','-r',revision,'assets').toString().trim().split('\n');
for (const entry of assets) {
  const [meta,path]=entry.split('\t'), data=readFileSync(path);
  const hash=createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');
  assert.equal(hash,meta.split(' ')[2],path);
}
console.log(assets.length,'approved assets match',revision);
const paths=['data/assets.json','data/lotus-poses.js','data/weapons.js','engine/aim.js',
  'engine/art.js','engine/lotus.js','engine/platforms.js','entities/fighter.js'].map(p=>'js/'+p);
const approved=Object.fromEntries(paths.map(path=>[path,git('show',revision+':'+path).toString('base64')]));

async function snapshots() {
  const {loadArt,drawHero}=await import('./js/engine/art.js');
  const {Fighter}=await import('./js/entities/fighter.js');
  const {ground,oneWay}=await import('./js/engine/platforms.js');
  const art=await loadArt(), canvas=document.createElement('canvas');
  canvas.width=320;canvas.height=320;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const deck=oneWay(220,407,522), world={width:1152,platforms:[deck],ground:ground(526)};
  const frames={};
  for (const [id,hero] of Object.entries(art.manifest.heroes)) for (const side of ['left','right']) {
    const clips=hero.facings[side].animations;
    for (const slot of 'DMSE') for (const level of [1,2]) {
      const actor=new Fighter(id,0,451,world);
      actor.equip(slot,level);
      actor.direction=side;
      const weapon=actor.getWeapon(hero);
      async function render(action,frame,aim=0,flash=-1,shift=0,ms=null) {
        ctx.clearRect(0,0,320,320);
        const muzzle=drawHero(ctx,art,id,160,201,action,frame,flash,side,shift,aim,weapon);
        const pixels=ctx.getImageData(0,0,320,320).data;
        const digest=await crypto.subtle.digest('SHA-256',pixels);
        const key=[id,side,slot+level,action,frame,aim].join(' ');
        frames[key]={muzzle,flash,ms,hash:Array.from(new Uint8Array(digest)).join('.')};
      }
      if (slot==='D' && level===1) {
        for (let i=0;i<clips.run.count;i++) await render('run',i,0,-1,side==='left'?-2:2);
      }
      for (const pose of [
        ['idle',0],['fire',0,0,0],['fire',1,-2,1],['crouch',1],['crouchFire',0,0,0],
        ['slide',3,0,1],['jump',0,-1,0],['fall',1,2,1],['fall',0,1,0],
        ['aimDiagonal',0,1,0],['aimRise',0,2,0],['aimReturn',0,1],
      ]) await render(...pose);

      // Start a real deck shot and record the first millisecond of every
      // recoil cel. This checks timing, face, grip, flash and launch geometry.
      actor.support=deck;actor.y=deck.y;
      const input={down:(_,action)=>action==='down' || action==='fire'};
      let next=0;
      for (let ms=0;ms<250 && next<clips.aimDown.count;ms++) {
        actor.update(.001,input,hero);
        const {frame,flash}=actor.sample(hero,art.manifest.effects.muzzle);
        if (actor.state==='aimDown' && frame===next) {
          await render(actor.state,frame,actor.aim,flash,0,ms);
          next++;
        }
      }
      if (next!==clips.aimDown.count) throw Error('Incomplete recoil '+[id,side,slot,level,next]);
    }
  }
  return frames;
}

async function inspect(overrides) {
  await boot(false,true,overrides);
  try { return await ev('('+snapshots.toString()+')()'); }
  finally { await stop(); }
}
const baseline=await inspect(approved), live=await inspect(null);
const keys=Object.keys(baseline);
assert.deepEqual(Object.keys(live),keys);
for (const key of keys) assert.deepEqual(live[key],baseline[key],key);
assert.equal(keys.filter(k=>k.includes(' run ')).length,48);
assert.equal(keys.filter(k=>k.startsWith('black-lotus ') && k.includes(' aimDown ')).length,80);
console.log(keys.length,'matching RGBA and muzzle samples, including 80 BL vertical recoil and 48 run frames');
