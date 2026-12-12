import {instrument25} from './audit.mjs';
import {boot,ev,stop,room,tap,keys,key,frame,tmp,capture} from './browser.mjs';
import fs from 'node:fs';
const F='KeyW',J='KeyE',U='ArrowUp',D='ArrowDown',L='ArrowLeft',R='ArrowRight';
const quick=process.argv.includes('quick');
const centered=process.argv.includes('centered');
const totals=[];
await boot();
try{
 await ev('('+instrument25+')()');
 for(const bl of centered?[true]:[false,true]){
  await room(false,bl);
  for(const hz of quick?[25]:[25,30,60,120,144]){
   const ms=1000/hz;
   for(const dir of ['right','left']){
    const X=dir==='right'?R:L;
    for(const category of 'DMSE') for(const level of [1,2]){
     const tag=category+level,label=[bl?'BL':'ID',tag,hz,dir].join(' ');
     async function fresh(scenario){
       await ev('prepare('+JSON.stringify(label+' '+scenario)+',"'+tag+'",'+ms+')');
       if(dir==='left'){await key(L);await frame(1,ms);await key(L,false)}
     }
     async function fire(state,aim,input=[],n=3,cadence=false){
       const held=[...input,F];
       await keys(held);
       await ev('act("'+tag+'","'+dir+'","'+state+'",'+aim+','+n+','+ms+','+cadence+')');
       await keys(held,false);
     }
     if(!centered){
      await fresh('steady');await fire('fire',0,[],hz*2,true);
      await fresh('run');await fire('run',0,[X]);
      await fresh('up');await fire('fire',-2,[U]);
      await fresh('diagonal up');await fire('run',-1,[X,U]);
      await fresh('crouch');await fire('crouchFire',0,[D]);
      await fresh('slide');await fire('slide',0,[D,J]);
      await fresh('jump');await fire('jump',0,[J]);
      await fresh('air down');await tap(J);await frame(1,ms);await fire('jump',2,[D]);
      await fresh('air diagonal');await tap(J);await frame(1,ms);await fire('jump',1,[D,X]);
      await fresh('fall');await tap(J);await frame(Math.floor(hz*.51),ms);await fire('fall',0);
     }
     await fresh('deck down');await tap(J);await frame(Math.ceil(hz*.7),ms);await fire('aimDown',2,[D]);
     await fresh('deck diagonal');await tap(J);await frame(Math.ceil(hz*.7),ms);await fire('aimDiagonal',1,[D,X]);
     await fresh('drop');await tap(J);await frame(Math.ceil(hz*.7),ms);await fire('fall',2,[D,J]);
     const res=await ev('audit()');
     if(res.errors.length>0){
      console.log(JSON.stringify(res,null,2));await capture('issue');throw Error('integration check failed');
     }
    }
    const progress=await ev('audit()');
    totals.push({bl,hz,dir,...progress.result});
    fs.writeFileSync(tmp+'progress.json',JSON.stringify(totals,null,2));
    console.log(bl?'BL':'ID',hz,dir,progress.result);
   }
  }
 }
 const metrics=await ev('({...audit(),counters})');
 fs.writeFileSync(tmp+'result.json',JSON.stringify(metrics,null,2));
 console.log(metrics);
}finally{await stop()}
