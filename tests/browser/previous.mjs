// Restore the renderer and changed atlases in memory. Keep the worktree and
// the game served on the review port untouched while comparing two revisions.
import {execFileSync} from 'node:child_process';
const fromGit=path=>execFileSync('git',['show','ea5d440:'+path],{maxBuffer:10e6});
const moduleURL=src=>'data:text/javascript;base64,'+Buffer.from(src).toString('base64');
const poses=moduleURL(fromGit('js/data/lotus-poses.js'));
const lotus=moduleURL(fromGit('js/engine/lotus.js').toString().replace('../data/lotus-poses.js',poses));
const previous=moduleURL(fromGit('js/engine/art.js').toString()
  .replace('./lotus.js',lotus).replace('../data/lotus-poses.js',poses)
  .replace('./aim.js',moduleURL(fromGit('js/engine/aim.js')))
  .replace('../data/weapons.js',moduleURL(fromGit('js/data/weapons.js')))
  .replace('import.meta.url','location.href'));
const atlas='assets/characters/black-lotus/center-down.png';
export const loadPrevious=`(async()=>{
  const {drawHero}=await import('${previous}');
  const current=await import('./js/engine/art.js');
  const live=await current.loadArt();
  const art={manifest:${fromGit('js/data/assets.json')},images:new Map(live.images)};
  const sprite=new Image();
  sprite.src='data:image/png;base64,${fromGit(atlas).toString('base64')}';
  await sprite.decode();
  art.images.set('${atlas}',sprite);
  window.prior={art,drawHero,weaponFor:(await import('./js/data/weapons.js')).weaponFor};
})()`;
