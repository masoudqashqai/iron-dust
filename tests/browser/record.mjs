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
export function apng(name,frames,prefix='arsenal'){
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
 fs.writeFileSync('previews/'+prefix+'-'+name+'.png',data)
 console.log(name,frames.length,seconds.toFixed(2)+'s',data.length)
}
export function recorder(crop,stride,grid=false){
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
   if(grid==='comparison'){
     compose(raw,tick);
   }else if(grid){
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
