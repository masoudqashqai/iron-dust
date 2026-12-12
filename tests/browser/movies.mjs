import {boot,ev,stop,tmp,room,tap,keys,frame} from './browser.mjs';
import fs from 'node:fs'
import {crc32,deflateSync,inflateSync} from 'node:zlib'
import assert from 'node:assert/strict'
function ints(...nums){
 const b=Buffer.alloc(4*nums.length)
 nums.forEach((v,i)=>b.writeUInt32BE(v,i*4));return b
}
function chunk(t,...body){
 const data=Buffer.concat([Buffer.from(t),...body])
 return Buffer.concat([ints(data.length-4),data,ints(crc32(data))])
}
function apng(name,frames){
 let seq=0,all=[],seconds=0
 for(const [i,{x,y,w,h,d,png}] of frames.entries()){
   const file=Buffer.from(png,'base64'), parts=[]
   for(let p=8;p<file.length;){
     const n=file.readUInt32BE(p),t=file.toString('ascii',p+4,p+8),b=file.subarray(p+8,p+8+n)
     if(t==='IHDR'){
       assert.equal(b.readUInt32BE(0),w);assert.equal(b.readUInt32BE(4),h);assert.equal(b[9],6)
       if(!i)all.push(file.subarray(0,8),chunk('IHDR',b),chunk('acTL',ints(frames.length,0)))
     }
     if(t==='IDAT')parts.push(b)
     p+=12+n
   }
   seconds+=d/60
   const compressed=deflateSync(inflateSync(Buffer.concat(parts)),{level:8})
   all.push(chunk('fcTL',ints(seq++,w,h,x,y,d*65536+60),Buffer.alloc(2)))
   all.push(i?chunk('fdAT',ints(seq++),compressed):chunk('IDAT',compressed))
 }
 all.push(chunk('IEND'))
 const data=Buffer.concat(all)
 fs.writeFileSync('previews/arsenal-'+name+'.png',data)
 console.log(name,frames.length,seconds.toFixed(2)+'s',data.length)
}
function recorder(crop,stride,grid=false){
 const src=document.querySelector('#room-canvas')
 const [x,y,w,h,z]=[...crop,1]
 function ctx(ww,hh){
  const c=document.createElement('canvas');c.width=ww;c.height=hh
  const p=c.getContext('2d',{willReadFrequently:true});p.imageSmoothingEnabled=false;return p
 }
 const raw=ctx(w,h), tile=ctx(w*z,h*z),cols=w>640?2:3,strip=ctx((w+1)*cols,(h+1)*(w>640?6:4))
 window.movie=[];window.shots=[];window.seen=new Set()
 let last=null,tick=0,selected=0
 window.record=(ticks,marks)=>{
  for(let i=0;i<ticks;i++){
   if(grid){
     // Four synchronized sessions, each recorded at native game scale.
     raw.fillStyle='#111924';raw.fillRect(0,0,w,h);
     raw.font='bold 12px Consolas, monospace';raw.textAlign='center';
     for(const [index,track] of tracks.entries()){
       raw.drawImage(track.frames[tick],index*140+1,23);
       raw.fillStyle=tick<76?'#ffbf6a':'#83e3ee';
       raw.fillText(track.label+'  /  L'+(tick<76?1:2),index*140+70,16);
     }
   }else{
     step(stride);
     raw.drawImage(src,x,y,w,h,0,0,w,h);
   }
   tick+=stride;
   const q=new Uint32Array(raw.getImageData(0,0,w,h).data.buffer)
   for(let p of ps)seen.add(p.id+' '+p.dir+' '+(p.action||p.s))
   if(marks.includes(i)){
     strip.drawImage(raw.canvas,(w+1)*(selected%cols),(h+1)*Math.floor(selected/cols))
     shots.push(ps.map(p=>[p.x,p.y,p.action||p.s].join(' ')))
     selected++
   }
   let l=0,r=w-1,u=0,b=h-1
   if(last){
    l=w;r=-1;u=h;b=-1
    for(let k=0;k<q.length;k++)if(q[k]!==last[k]){
      let xx=k%w,yy=Math.floor(k/w)
      if(xx<l)l=xx;if(xx>r)r=xx;if(yy<u)u=yy;if(yy>b)b=yy
    }
    if(r<0){movie.at(-1).d+=stride;continue}
   }
   const ww=(r-l+1)*z,hh=(b-u+1)*z
   tile.canvas.width=ww;tile.canvas.height=hh;tile.imageSmoothingEnabled=false
   tile.drawImage(raw.canvas,l,u,ww/z,hh/z,0,0,ww,hh)
   movie.push({x:l*z,y:u*z,w:ww,h:hh,d:stride,png:tile.canvas.toDataURL().split(',')[1]})
   last=q
  }
 }
 window.strip=()=>strip.canvas.toDataURL().split(',')[1]
}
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
