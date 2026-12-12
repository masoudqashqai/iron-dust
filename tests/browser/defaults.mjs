import {boot,ev,stop} from './browser.mjs';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const old=p=>execFileSync('git',['show','389f03f:'+p],{maxBuffer:15e6})
let files=0
for(const path of execFileSync('git',['ls-tree','-r','--name-only','389f03f','assets']).toString().trim().split('\n')){
 assert.deepEqual(old(path),fs.readFileSync(path),path);files++
}
console.log(files,'unchanged original assets')
const a=old('js/engine/aim.js').toString('base64')
const body=old('js/engine/art.js').toString().replace('./aim.js','data:application/javascript;base64,'+a).replace('import.meta.url','location.href');
const base='data:application/javascript;base64,'+Buffer.from(body).toString('base64')
const back=old('js/scenes/range-art.js').toString().replace('../entities/sandbox.js','http://127.0.0.1:8073/js/entities/sandbox.js');
const fx='data:application/javascript;base64,'+Buffer.from(back).toString('base64')
await boot()
try{
const checks=await ev(`(async()=>{
const approved=await import('${base}'), live=await import('./js/engine/art.js');
const oldfx=await import('${fx}'), newfx=await import('./js/scenes/range-art.js')
const {weaponFor}=await import('./js/data/weapons.js')
const art=await live.loadArt(), baseline={...art,manifest:${old('js/data/assets.json')}};
let count=0,effects=0,centered=0,releases=0,issues=[]
const [p,q]=[1,2].map(()=>{const c=document.createElement('canvas');c.width=226;c.height=190;const p=c.getContext('2d',{willReadFrequently:true});p.imageSmoothingEnabled=false;return p})
function same(...description){
 const [before,after]=[p,q].map(c=>{const pixels=new Uint32Array(c.getImageData(0,0,226,190).data.buffer);c.clearRect(0,0,226,190);return pixels})
 if(before.some((v,i)=>v!==after[i]))issues.push(description)
}
for (const [id,hero] of Object.entries(baseline.manifest.heroes)){
 for(const [facing,dir] of Object.entries(hero.facings)){
  for(const [action,clip] of Object.entries(dir.animations)){
   if(action.startsWith('air'))continue;
   for(let frame=0;frame<clip.count;frame++) for(const flash of [-1,0,1,2]) {
    const aims=['fall','jump'].includes(action)?[-2,-1,0,1,2]:['run','fire','idle'].includes(action)?[0,-2,-1]:[clip.aim||0]
    for(const aim of aims){
      const params=[id,113,144,action,frame,flash,facing,action==='run'?2:0,aim]
      const release=id==='black-lotus'&&action==='aimReturn';
      const source=release?[...params]:params;
      if(release){source[3]='aimDiagonal';source[4]=2}
      const a=approved.drawHero(p,baseline,...source),b=live.drawHero(q,art,...params)
      // The requested centered stance intentionally changes only these BL frames.
      if(id==='black-lotus' && ['aimDown','aimRise'].includes(action)){
        if(b.x!==113 || Math.abs(b.dx)>1e-8 || b.dy!==1 || a.x===b.x)issues.push(['centerline',...params]);
        p.clearRect(0,0,226,190);q.clearRect(0,0,226,190);
        centered++;
        continue;
      }
      if(JSON.stringify(a)!==JSON.stringify(b))issues.push(['muzzle',...params]);
      same(...params);if(release)releases++;else count++
    }
   }
  }
 }
 for(const c of [p,q]){c.fillText=c.strokeText=()=>{}}; for(const age of [0,.03,.05,.075,.1,.135,.18])for(let i=0;i<8;i++){
   const angle=i*Math.PI/4;
   function sample(w){
     const projectile=w.projectile
     const hits=[{x:116,y:88,age,index:1,projectile,weapon:w,angle,player:0,center:100,top:-10,target:{}}]
     return {shots:[{x:57,y:60,distance:age*480,weapon:w,projectile,vx:Math.cos(angle),vy:Math.sin(angle)}],blasts:[],discharges:[],hits}
   }
   oldfx.paintCombat(p,sample(hero.weapon));newfx.paintCombat(q,sample(weaponFor(art.manifest.heroes[id])),art);same('effect',id,age,angle);effects++
 }
}
return {count,effects,centered,releases,issues:issues.slice(0,10),fail:issues.length}
})()`)
console.log(checks);assert.equal(checks.fail,0);assert.equal(checks.centered,32);assert.equal(checks.count,1576);assert.equal(checks.releases,8)
}finally {await stop()}
