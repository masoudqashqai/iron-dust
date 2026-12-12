import {instrument25} from './audit.mjs';
import {boot,ev,stop,room,tap,keys,key,frame,tmp,capture} from './browser.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const h='KeyH',f='Numpad4', j='KeyJ', p='Numpad5';
const inspect=async(tag1,tag2,n=1)=>{
 const res=await ev('step('+n+');hud("'+tag1+'",0);hud("'+tag2+'",1);audit()');
 if(res.errors.length>0){
   console.log(JSON.stringify(res,null,2));await capture('coop-issue');throw Error('integration check failed');
 }
};
const prepare=async(name,tag1='D1',tag2='D1')=>ev('prepare("'+name+'","'+tag1+'",1000/60);dev("'+tag2+'",1)');
const change=async(tag,n)=>ev('dev("'+tag+'",'+n+')');
await boot();
try{
 await ev('('+instrument25+')()');
 for(const bl of [false,true]){
   await room(true,bl);
   await prepare('shared pickup tie');
   await key('ArrowLeft');await frame(bl?55:28);await key('KeyA');
   await inspect('D1','D1',bl?43:51);
   let pos=await ev('ps.map(v=>v.x)');
   assert.ok(pos[0]<(bl?293.5:304.5)&&pos[1]<(bl?304.5:293.5));
   await keys(['ArrowLeft','KeyA'],false);await inspect('M1','D1');await inspect('M1','D1',6);
   await prepare('sustained',bl?'M1':'D2',bl?'D2':'M1');
   await keys([h,f]);await inspect(bl?'M1':'D2',bl?'D2':'M1',120);
   assert.deepEqual(await ev('[0,1].map(n=>fired.filter(v=>v.k===n).length)'),bl?[30,32]:[32,30]);
   await change('E1',0);await change('E2',1);await inspect('E1','E2',120);
   assert.deepEqual(await ev('[0,1].map(n=>fired.filter(v=>v.k===n&&v.time>2.025).length)'),bl?[7,3]:[3,7]);
   assert.ok(await ev("document.querySelector('.range-stats').getBoundingClientRect().right < document.querySelector('.room-tools').getBoundingClientRect().left"),'co-op HUD overlaps tools');
   await capture('co-op-fire-'+bl);
   await keys([h,f],false);
   await prepare('slide','M2','E1');
   await keys(['ArrowDown',p,h,f]); await frame(4); await change('S2',0);await inspect('S2','E1',7);
   assert.equal(await ev('ps[1].s'),'slide');
   await keys(['ArrowDown',p,h,f],false);
   await prepare('decks','S1','M2');await tap(j);await frame(45);await tap(j);await frame(45);
   await keys([h,f,'KeyS']); await inspect('S1','M2',30);
   assert.deepEqual(await ev('ps.map(v=>v.y)'),[288,526]);assert.equal(await ev('ps[0].s'),'aimDown');
   await tap(j);await change('E2',1);await inspect('S1','E2',10);
   assert.equal(await ev('ps[0].s'),'fall');
   await inspect('S1','E2',28);
   assert.deepEqual(await ev('ps.map(v=>v.y)'),[407,526]);
   await keys([h,f,'KeyS'],false);
   await prepare('field upgrade','D2','D1');
   await tap(p);await frame(42);await keys([h,'ArrowLeft']);
   await frame(bl?110:86);
   await key('ArrowLeft',false);await inspect('D2','S1');
   await inspect('D2','S2',121);await capture('co-op-upgrade-'+bl);
   await inspect('D2','S2',121);
   await key(h,false);
   await prepare('machine gun','D1','E2');
   await keys(['KeyA',f,h]);await frame(bl?49:62);await key('KeyA',false);
   await inspect('M1','E2');await inspect('M2','E2',120);
   await keys([f,h],false);
   await tap('F8');await keys([h,f]);await frame(2);
   const diag=await ev('document.querySelector(".key-check").textContent');
   assert.ok(diag.includes('KeyH')&&diag.includes('Numpad4'));
   await keys([h,f],false);await tap('F8');await tap('KeyR');await inspect('D1','D1');
 }
 const metrics=await ev('({...audit(),counters})');
 fs.writeFileSync(tmp+'coop-result.json',JSON.stringify(metrics,null,2));
 console.log(metrics);
}finally{await stop()}
