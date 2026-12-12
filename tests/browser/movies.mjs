import {boot,ev,stop,tmp,room,tap,keys,frame} from './browser.mjs';
import fs from 'node:fs'
import {apng,recorder} from './record.mjs'
import assert from 'node:assert/strict'
const D='ArrowDown',L='ArrowLeft',R='ArrowRight',F='KeyW',G='Numpad4',H='KeyH',J='KeyJ',U='ArrowUp',B='Numpad5';
await boot()
try{
const names=['continuity','recoil','transition','crossfire','rail-run','rail-drop','center','experimental','run','slide','pickup','sawed'];
for(const name of process.argv.length>2?process.argv.slice(2):names){
 assert.ok(names.includes(name));
 const coop=['crossfire','experimental','slide'].includes(name);
 const bl=['continuity','recoil','transition','pickup','rail-run','rail-drop','center','sawed'].includes(name);
 await room(coop,bl)
 async function equip(p,c,l){
  await ev(`(()=>{const pick=t=>document.querySelector('.test-kit [data-player="${p}"][data-'+t+']').click();pick('category="${c}"');pick('level="${l}"')})()`)
 }
 let held=[]
 async function act(ticks,next,marks=[],press=null){
  await keys(held.filter(k=>!next.includes(k)),false);await keys(next.filter(k=>!held.includes(k)))
  held=next
  if(press)await tap(press)
  await ev('record('+ticks+','+JSON.stringify(marks)+')')
 }
 async function wait(n,h=[]){await keys(h);await frame(n);await keys(h,false)}
 async function rec(crop,stride=2){await ev('('+recorder+')('+JSON.stringify(crop)+','+stride+')')}
 async function top(){
  for(let n=0;n<2;n++){ if(coop){await tap(J);await tap(B)}else await tap('KeyE');await frame(45)}
 }
 if(name==='pickup'){
  await rec([38,298,492,250])
  await act(24,[L],[3,15,21,23])
  await act(26,[F],[0,6,20])
  await act(31,[],[8,28])
  await act(15,[F],[1,8])
  await act(26,[F,R],[14])
  await act(10,[])
 }
 if(name==='run'){
  await top()
  await equip(0,'S',2)
  await rec([383,99,617,210])
  await act(24,[R],[2,20])
  await act(26,[R,F],[0,4,7,16,19,23])
  await act(17,[F],[7,13])
  await act(10,[R,F],[6])
  await act(19,[],[12])
 }
 if(name==='crossfire'){
  await top()
  await equip(0,'M',2);await equip(1,'S',2)
  await wait(15,[R])
  await rec([385,111,620,437])
  await act(5,[],[1])
  await act(18,[H,D,G],[0,3,7,15])
  await act(23,[H,D,G],[4,14],B)
  await act(16,['KeyD','KeyS',H,G],[1,10])
  await act(22,['KeyS',H,G],[6,19],J)
  await act(16,[],[8])
 }
 if(name==='rail-run'){
  await top()
  await equip(0,'E',1)
  await rec([383,108,633,200],1)
  await act(7,[],[5])
  await act(29,[R,F],[0,9,13,22])
  await equip(0,'E',2)
  await act(40,[R,F],[6,13,21,30])
  await act(29,[F],[4,21])
  await act(18,[],[14])
 }
 if(name==='recoil'){
   await ev('window.tracks=[]');
   for(const [category,label] of Object.entries({D:'MAGNUM',M:'SMG',S:'SAWED-OFF',E:'CRIMSON RAIL'})){
     await ev("document.querySelector('.reset').click();clearLog();step(2)");
     await top();
     await wait(57,[R]);
     await equip(0,category,1);
     await ev(`(()=>{
       const frames=[],src=document.querySelector('#room-canvas');
       tracks.push({label:'${label}',frames});
       window.track=n=>{for(let i=0;i<n;i++){
         step();
         const c=document.createElement('canvas');
         c.width=138;c.height=178;
         c.getContext('2d').drawImage(src,Math.round(ps[0].x)-69,165,138,178,0,0,138,178);
         frames.push(c);
       }};
     })()`);
     await keys([D,F]);
     await ev('track(76)');
     await equip(0,category,2);
     await ev('track(86)');
     await keys([D,F],false);
   }
   await ev('('+recorder+')([0,0,560,201,2],1,true);record(162,[0,3,7,10,31,42,76,80,85,96,112,140])');
 }
 if(name==='continuity'){
   await top()
   await wait(35,[R])
   await rec([487,163,305,278,2],1)
   await act(15,[],[10])
   await act(22,[R],[16])
   await act(45,[D,F],[0,9,38])
   await act(19,[],[1,8])
   await act(18,[F],[9])
   await act(30,[D,F],[7])
   await act(18,[D,F,L],[5])
   await act(23,[D,F],[12])
   await act(19,[L,F],[6])
   await act(16,[],[])
   await act(21,[D,F],[5])
   await act(11,[D,F],[],'KeyE')
   await act(17,[D,F,R],[6])
   await act(24,[D,F],[])
   await act(17,[],[])
 }
 if(name==='transition'){
   await top()
   await equip(0,'E',2)
   await wait(53,[R])
   await rec([498,166,290,184,2],1)
   await act(7,[R],[5])
   await act(18,[D],[15])
   await act(40,[D,F],[0,2,9,38])
   await act(15,[],[0,3])
   await act(16,[L],[6])
   await act(30,[D,F],[0])
   await act(18,[D,F,L],[6])
   await act(22,[D,F],[])
   await act(15,[D],[1])
   await act(18,[],[])
 }
 if(name==='center'){
  await top()
  await wait(57,[R])
  await rec([528,161,264,266],2)
  await act(7,[],[])
  for(const [i,c] of [...'DMSE'].entries()){
    await equip(0,c,i===0?1:2)
    if(i)await act(2,[i%2?L:R])
    await act(6,[D])
    await act(33,[D,F],[0,9,20])
    await act(5,[])
  }
 }
 if(name==='rail-drop'){
  await top()
  await equip(0,'E',2)
  await wait(57,[R])
  await rec([430,155,451,395])
  await act(5,[],[3])
  await act(17,[D,F],[1,8,15])
  await act(8,[D,L,F],[2])
  await act(9,[D,F],[2,8])
  await act(18,[D,F],[2,10,15],'KeyE')
  await act(12,[D,R,F],[4])
  await act(16,[D,F],[],'KeyE')
  await act(14,[],[8])
 }
 if(name==='sawed'){
  await top()
  await equip(0,'S',1)
  await rec([375,96,639,213])
  await act(15,[R],[3,12])
  await act(19,[R,F],[0,4,8,15])
  await equip(0,'S',2)
  await act(12,[R,F],[7,11])
  await act(24,[F],[2,6,16])
  await act(16,[],[8])
 }
 if(name==='experimental'){
  await equip(0,'E',2);await equip(1,'E',1)
  await rec([383,305,769,249])
  await act(3,[],[0])
  await act(25,[G,H],[0,4,9,13,21])
  await equip(1,'E',2)
  await act(33,[H,G],[1,6,12,16,24,29])
  await act(25,[])
 }
 if(name==='slide'){
  await equip(0,'D',2);await equip(1,'M',1)
  await rec([388,282,764,274])
  await act(14,[H,G,R],[1,9])
  await act(15,['KeyD',H,G,R],[2,12])
  await act(14,['KeyS',H,G],[0,6,11],J)
  await act(10,['KeyS',H,G],[5])
  await act(12,[H,D,G],[0,6,11],B)
  await act(15,[],[6])
 }
 await keys(held,false)
 const count=await ev('movie.length'),frames=[]
 for(let i=0;i<count;i+=15) frames.push(...await ev('movie.slice('+i+','+(i+15)+')'))
 fs.writeFileSync(tmp+name+'-strip.png',Buffer.from(await ev('strip()'),'base64'))
 console.log(name,await ev("({actions:[...seen],hits:impacts.map(r=>r.slice(0,3)),kit:[...document.querySelectorAll('.range-stats>div')].map(e=>e.dataset.weapon)})"))
 apng(name,frames)
}
} finally {await stop()}
