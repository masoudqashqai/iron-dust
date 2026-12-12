import {boot,ev,stop} from './browser.mjs';
import {writeFileSync} from 'node:fs';
await boot(false,true);
try{
  const assets=await ev(`(async()=>{
    const {buildCenter}=await import('./art-source/build-center.js');
    return buildCenter();
  })()`);
  for(const [path,png] of Object.entries(assets)) writeFileSync(path,Buffer.from(png,'base64'));
}finally{await stop()}
