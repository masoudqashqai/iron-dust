import {boot,ev,stop,call,wait,capture,tmp} from './browser.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict'
await boot(true)
try{
await call('Page.navigate',{url:'http://127.0.0.1:8073/previews/arsenal.html#rail'});
await wait(400)
await ev("document.fonts.ready.then(()=>true)")
assert.equal(await ev("document.querySelector('select').value"),'rail')
const options=await ev("[...document.querySelectorAll('option')].map(o=>[o.value,o.parentNode.label])")
assert.equal(options.length,31)
for(const [name,section] of options){
 const go=async()=>await ev(`(async()=>{const c=document.querySelector('select');c.value='${name}';c.onchange();const f=document.querySelector('img');await f.decode();return [f.naturalWidth,f.naturalHeight]})()`)
 const [w,h]=await go()
 assert(w>0&&h>0)
 assert.equal(await ev("location.hash"),'#'+name)
 assert.ok(await ev("document.querySelector('img').alt.length>20"))
 console.log(name,w,h)
 if(['reaction','reaction-detail','face','identity','front','continuity','transition','recoil','sandbox'].includes(name))await capture('viewer-'+name)
 const mat=async z=>await ev(`(async()=>{document.querySelector('[data-zoom="${z}"]').click();const f=document.querySelector('img');await f.decode();return f.width})()`)
 assert.equal(await mat(1),w)
 if(['bl','id'].includes(name)){
  for(const lvl of [1,2])for(const d of ['left','right']){
    const valid=await ev(`(async()=>{document.querySelector('[data-level="${lvl}"]').click();document.querySelector('[data-face="${d}"]').click();const f=document.querySelector('img');await f.decode();return f.src.includes('${name}-${d}-${lvl}.png')})()`)
    assert(valid)
  }
 }
 if(section==='Combat footage'||['reaction','reaction-detail','continuity','recoil','transition'].includes(name)){
  for(const z of [1,2]){
    assert.equal(await mat(z),w*z)
    const panel=await ev("(()=>{const v=document.querySelector('#viewer');v.scrollLeft=(v.scrollWidth-v.clientWidth)/2; v.scrollTop=v.scrollHeight;const f=document.querySelector('img'),r=f.getBoundingClientRect();return {x:Math.max(28,r.x),y:Math.max(140,r.y),width:Math.min(r.width,1200),height:Math.min(r.height,550),scale:1}})()")
    const snap=async()=> (await call('Page.captureScreenshot',{format:'png',clip:panel})).data;
    const a=await snap();await wait(520);const b=await snap()
    assert(a!==b,'no playback '+name+' '+z)
    fs.writeFileSync(tmp+'play-'+name+z+'.png',Buffer.from(b,'base64'))
  }
 }
}
}finally{await stop()}
