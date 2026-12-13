import {boot,ev,stop,call,wait,capture} from './browser.mjs';
import assert from 'node:assert/strict';
await boot(true);
try{
  await call('Page.navigate',{url:'http://127.0.0.1:8073/previews/survival.html#return'});
  for(let i=0;i<80;i++){
    if(await ev("document.querySelector('#size')?.textContent.length>0"))break;
    await wait(50);
  }
  const names=await ev("[...document.querySelector('select').options].map(o=>o.value)");
  assert.equal(names.length,17);
  await capture('review');
  for(const [index,name] of names.entries()){
    const show=async id=>{
      const s=document.querySelector('select');
      s.value=id;s.dispatchEvent(new Event('change'));
      const img=document.querySelector('img');
      while(!img.src.endsWith('/survival-'+id+'.png'))await new Promise(r=>requestAnimationFrame(r));
      await img.decode();
      return img.naturalWidth;
    };
    const width=await ev('('+show+')('+JSON.stringify(name)+')');
    assert(width>0);
    for(const scale of [1,2]){
      const rect=await ev(`(()=>{
        document.querySelector('[data-zoom="${scale}"]').click();
        const b=document.querySelector('img').getBoundingClientRect();
        return {x:b.x,y:b.y,width:b.width,height:b.height};
      })()`);
      assert.equal(rect.width,width*scale);
      if(index<8){
        const clip={...rect,width:Math.min(rect.width,1152),height:Math.min(rect.height,455),scale:1};
        const shot=async()=>(await call('Page.captureScreenshot',{format:'png',clip})).data;
        const before=await shot();
        await wait(name==='last'?1250:480);
        assert.notEqual(await shot()===before,true,name+' frozen at '+scale+'×');
        if(index<2){
          await wait(450);await capture(name+'-hold-'+scale);
          await wait(630);await capture(name+'-reboot-'+scale);
          await wait(1000);
        }
      }
    }
    console.log(name,width);
  }
}finally{await stop()}
