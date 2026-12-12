import {boot,ev,stop} from './browser.mjs';
import {writeFileSync} from 'node:fs';
await boot(false,true);
try{
  const png=await ev(`(async()=>{
    const {buildCenter}=await import('./art-source/build-center.js');
    return buildCenter();
  })()`);
  writeFileSync('assets/characters/black-lotus/center-down.png',Buffer.from(png,'base64'));
}finally{await stop()}
