// Rebuild the comparison boards from the live renderer and the preserved
// Phase 2.5 snapshot. No second checkout, server or old gameplay assets needed.
import {loadPrevious} from './previous.mjs';
import {boot,ev,stop} from './browser.mjs';
import {writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const fromGit=path=>execFileSync('git',['show','9718882:'+path],{maxBuffer:10e6});
const moduleURL=src=>'data:text/javascript;base64,'+Buffer.from(src).toString('base64');
const weapons=moduleURL(fromGit('js/data/weapons.js'));
const art=moduleURL(fromGit('js/engine/art.js').toString()
  .replace('./aim.js',moduleURL(fromGit('js/engine/aim.js')))
  .replace('../data/weapons.js',weapons).replace('import.meta.url','location.href'));
const combat=moduleURL(fromGit('js/scenes/range-art.js').toString()
  .replace('../entities/sandbox.js','http://127.0.0.1:8073/js/entities/sandbox.js')
  .replace('./arsenal-fx.js',moduleURL(fromGit('js/scenes/arsenal-fx.js'))));
const files=execFileSync('git',['diff','--name-only','9718882','--','assets']).toString()
  .split(/\r?\n/).filter(path=>path.endsWith('.png'));
const original=new Set(execFileSync('git',['ls-tree','-r','--name-only','9718882','assets']).toString().split(/\r?\n/));
const pngs=Object.fromEntries(files.filter(path=>original.has(path)).map(path=>[path,fromGit(path).toString('base64')]));
await boot();
try {
  await ev(`(async()=>{
    window.review=await import('./art-source/arsenal-review.js');
    const before={manifest:${fromGit('js/data/assets.json')},images:new Map((await (await import('./js/engine/art.js')).loadArt()).images)};
    for(const [path,data] of Object.entries(${JSON.stringify(pngs)})){
      const img=new Image();
      img.src='data:image/png;base64,'+data;
      await img.decode();before.images.set(path,img);
    }
    window.old={art:before,drawHero:(await import('${art}')).drawHero,
      weaponFor:(await import('${weapons}')).weaponFor,paintCombat:(await import('${combat}')).paintCombat};
  })()`);
  await ev(loadPrevious);
  const boards={identity:'identity(prior)',front:'frontPoses()',revision:'compareGrips(prior,true,true)',native:'master(1)',masters:'master(6)',holding:'handling()',lineup:'lineup()',
    downward:'compareGrips(old,true)',grips:'compareGrips(old,false)',rail:'rail()',
    shotguns:'shotguns(old)',range:'reach(old)'};
  for(const [key,id] of [['id','id-01'],['bl','black-lotus']])for(const face of ['left','right'])for(const level of [1,2]){
    boards[key+'-'+face+'-'+level]="angles('"+id+"','"+face+"',"+level+")";
  }
  for(const [key,method] of Object.entries(boards)){
    if(process.argv.length>2 && !process.argv.slice(2).includes(key)) continue;
    const image=await ev('(async()=>(await review.'+method+').toDataURL().split(",")[1])()');
    writeFileSync('previews/arsenal-'+key+'.png',Buffer.from(image,'base64'));
    console.log(key);
  }
} finally {await stop()}
