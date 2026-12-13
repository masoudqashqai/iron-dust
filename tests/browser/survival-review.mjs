// Capture the real simulation in Chrome, then encode frame deltas using the
// existing APNG writer. No actor, input, HUD or environment substitutions.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {boot,ev,stop,room,tap,keys,frame,call,tmp} from './browser.mjs';
import {apng,recorder} from './record.mjs';
const arg=process.argv.slice(2);
const want=s=>!arg.length||arg.includes(s);
const save=(name,data)=>writeFileSync('previews/survival-'+name+'.png',Buffer.from(data,'base64'));
const click=s=>ev('document.querySelector('+JSON.stringify(s)+').click()');
async function dev(...names) {
  await click('.survival-toggle');
  for(const name of names)await click('[data-test='+name+']');
  if(!names.includes('over'))await click('.survival-toggle');
}
async function held(ticks,...codes) {
  await keys(codes);await frame(ticks);await keys(codes,false);
}
async function equip(n,slot) {
  const selector='.test-kit [data-player="'+n+'"]';
  await click(selector+'[data-category='+slot+']');
  await click(selector+'[data-level="2"]');
}
async function capture(clip) {
  return (await call('Page.captureScreenshot',{format:'png',clip})).data;
}
const rect=(x,y,width,height)=>({x,y,width,height,scale:1});
async function hp(...expected) {
  assert.deepEqual(await ev("Array.from(document.querySelectorAll('.health strong'),s=>s.textContent)"),expected);
}
const start=(crop,stride=1)=>ev('('+recorder+')('+JSON.stringify(crop)+','+stride+')');
async function run(n,marks=[],...held) {
  await keys(held);
  await ev('record('+n+','+JSON.stringify(marks)+')');
  await keys(held,false);
}
async function finish(name) {
  const frames=await ev('movie');
  assert.ok(frames.length>4);
  apng(name,frames,'survival');
  writeFileSync(tmp+name+'.png',Buffer.from(await ev('strip()'),'base64'));
}

await boot();
try{
  await call('Emulation.setDeviceMetricsOverride',{width:1152,height:692,deviceScaleFactor:1,mobile:false});
  await ev("document.body.classList.add('calm')");
  for(const name of ['return','left'])if(want(name)){
    const left=name==='left';
    await room(true);
    if(left) {
      await equip(0,'E');await equip(1,'E');
      await held(1,'KeyA','ArrowLeft');
    }
    await start([344,375,338,163]);
    await run(25,[3]);
    await dev('p1','death','p2','death');
    await run(125,[3,12,20,25,32,42,55,89,95,107,117]);
    await hp('12/12','10/10');
    await finish(name);
  }
  for(const name of ['hits','avoid'])if(want(name)){
    const dodge=name==='avoid';
    await room(true);
    await held(52,'ArrowRight');
    await start([674,248,415,307],2);
    await run(42,[6,19,24,28,34],...(dodge?['ArrowDown']:[]));
    await run(26,[6,19]);
    if(dodge)await tap('Numpad5');
    await run(43,[4,10,14,18,31]);
    await hp('12/12',dodge?'10/10':'7/10');
    await finish(name);
  }
  if(want('recovery')){
    await room(false,true);
    await dev('heavy');
    await start([308,71,333,464],2);
    await run(9,[1,5,8],'ArrowLeft');
    await run(28,[6,24]);
    await hp('10/10');
    await run(18,[10],'ArrowRight');
    await tap('KeyE');await run(23,[8,17]);
    await tap('KeyE');await run(53,[6,15,28,41]);
    assert.equal(await ev("document.querySelector('.lives strong').textContent"),'4');
    await finish('recovery');
  }
  if(want('coop')){
    await room(true);
    await equip(1,'E');
    await start([358,251,574,289],2);
    await run(15,[5],'Numpad4');
    await dev('death');
    await run(17,[2,6,12],'Numpad4');
    await tap('Numpad5');
    await run(36,[1,6,12,19,24,28,31,34],'Numpad4');
    await run(18,[],'Numpad4','KeyH');
    await hp('12/12','10/10');
    await finish('coop');
  }
  if(want('crowns')){
    await room(false,true);
    await start([327,319,254,217],3);
    for(const max of [12,14,17]){
      await dev('tier');
      await run(62,[0,9,29,53]);
      await hp(max+'/'+max);
    }
    await finish('crowns');
  }
  if(want('last')){
    await room(true);
    await held(56,'KeyH','Numpad4');
    await dev('p1','less','less','p2','less','less');
    // Record the full DOM here so the life counters, menu and return
    // to the initial lineup are part of the animation.
    await ev('('+recorder+')([0,0,1152,648],1,"comparison")');
    const snapshot=async duration=>{
      const data=await capture(rect(0,0,1152,648));
      await ev(`(async()=>{
        const img=new Image();
        img.src='data:image/png;base64,${data}';
        await img.decode();
        window.compose=p=>p.drawImage(img,0,0);
        record(1,[]);
        movie.at(-1).d+=${duration-1};
      })()`);
    };
    for(let i=0;i<10;i++){await frame(3);await snapshot(3)}
    await dev('over');
    for(let i=0;i<23;i++){await frame(3);await snapshot(3)}
    assert.ok(await ev("!!document.querySelector('.game-over')"));
    await snapshot(60);
    await tap('Enter');
    await frame(3);
    await hp('12/12','10/10');
    await snapshot(42);
    await finish('last');
  }
  if(want('hud')){
    await room(true);
    await frame(12);
    const field=rect(0,0,1152,648),bar=rect(0,557,748,91);
    save('live',await capture(field));
    const states=[];
    const row=async()=>states.push(await capture(bar));
    await row();
    await dev('heavy','less','p2','critical');
    await frame(74);await row();
    await equip(0,'S');await equip(1,'E');
    await dev('p2','tier','p1','tier','tier','tier');
    await frame(23);await row();
    save('pair',await capture(field));
    await dev('p2','death');await frame(30);await row();
    await frame(63);await row();
    await dev('p2','less','death');await held(75,'KeyH');await row();
    await click('.survival-toggle');
    save('tools',await capture(field));
    await click('[data-test=over]');await frame(73);
    assert.ok(await ev("!!document.querySelector('.game-over')"));
    save('end',await capture(field));
    const stack=async images=>{
      const c=document.createElement('canvas'),p=c.getContext('2d');
      c.width=748;c.height=91*images.length;
      for(const [i,image] of images.entries()){
        const img=new Image();img.src='data:image/png;base64,'+image;
        await img.decode();p.drawImage(img,0,i*91);
      }
      return c.toDataURL().split(',')[1];
    };
    save('hud',await ev('('+stack+')('+JSON.stringify(states)+')'));
  }
}finally{await stop()}
