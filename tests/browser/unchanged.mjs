import {boot,ev,stop} from './browser.mjs';
import {loadPrevious} from './previous.mjs';
import assert from 'node:assert/strict';
async function compare(){
  const {loadArt,drawHero}=await import('./js/engine/art.js'),art=await loadArt();
  const {weaponFor}=await import('./js/data/weapons.js');
  const [a,b]=[0,1].map(()=>{
    const c=document.createElement('canvas');
    c.width=272;c.height=224;
    return c.getContext('2d',{willReadFrequently:true});
  });
  const errors=[],results={};
  let releases=0;
  for(const [id,hero] of Object.entries(art.manifest.heroes)){
    let matches=0;
    for(const [side,dir] of Object.entries(hero.facings)){
      for(const [action,clip] of Object.entries(dir.animations)){
        if(action.startsWith('air')||action.endsWith('Wide')||clip.front)continue;
        const aims=['jump','fall'].includes(action)?[-2,-1,0,1,2]:
          ['idle','run','fire'].includes(action)?[0,-2,-1]:[clip.aim||0];
        for(let f=0;f<clip.count;f++)for(const aim of aims)for(const flash of [-1,0,1,2]){
          for(const key of 'DMSE')for(const level of [1,2]){
            const params=[id,136,166,action,f,flash,side,action==='run'?2:0,aim,weaponFor(hero,key,level)];
            // The one non-firing release cel now uses the approved upright
            // diagonal body. Compare it to that exact saved frame separately.
            const returning=id==='black-lotus' && action==='aimReturn';
            const reference=returning?[...params]:params;
            if(returning){reference[3]='aimDiagonal';reference[4]=2}
            const left=prior.drawHero(a,prior.art,...reference),right=drawHero(b,art,...params);
            const [p,q]=[a,b].map(ctx=>{
              const data=new Uint32Array(ctx.getImageData(0,0,272,224).data.buffer);
              ctx.clearRect(0,0,272,224);return data;
            });
            let i=0;
            while(i<p.length && p[i]===q[i])i++;
            if(i!==p.length||JSON.stringify(left)!==JSON.stringify(right)){
              errors.push([id,side,action,f,aim,flash,key,level]);
              if(errors.length>=8)return {results,errors};
            }else if(returning)releases++;
            else matches++;
          }
        }
      }
    }
    results[id]=matches;
  }
  return {results,releases,errors};
}
await boot();
try{
  await ev(loadPrevious);
  const proof=await ev('('+compare.toString()+')()');
  console.log(proof);
  assert.deepEqual(proof.errors,[]);
  assert.deepEqual(proof.results,{'id-01':5696,'black-lotus':6912});
  assert.equal(proof.releases,64);
}finally{await stop()}
