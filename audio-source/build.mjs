import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {rate} from './synth.mjs';
import {arsenal} from './arsenal.mjs';
import {feedback} from './feedback.mjs';
import {sounds} from '../js/data/sounds.js';

// One self-contained bank. Encode each take independently to preserve exact
// sample boundaries, including the seamless end of the rotor.
const directory=new URL('../assets/audio/',import.meta.url);
const clips={...arsenal,...feedback}, index={};
assert.deepEqual(Object.keys(clips).sort(),Object.keys(sounds).sort());
let total=0;
for (const [name,value] of Object.entries(clips)) {
  const takes=Array.isArray(value) ? value : [value];
  index[name]=takes.map(samples=>{
    const n=samples.length, block=Buffer.alloc(n*2);
    let sum=0, peak=0;
    for (const x of samples) sum+=x;
    const mean=sum/n;
    for (const x of samples) peak=Math.max(peak,Math.abs(x-mean));
    assert.ok(peak>.001 && Number.isFinite(peak),name);
    for(let i=0;i<n;i++) {
      const edge=name==='rotor' ? 1 : Math.min(1,i/6,(n-1-i)/32);
      const x=(samples[i]-mean)/peak;
      block.writeInt16LE(Math.round(32767*.88*edge*Math.tanh(x)/Math.tanh(1)),i*2);
    }
    total++;
    return block.toString('base64');
  });
}
mkdirSync(directory,{recursive:true});
const json=JSON.stringify({rate,index},null,2)+'\n';
writeFileSync(new URL('effects.json',directory),json);
console.log(Object.keys(index).length,'cues,',total,'takes,',json.length,'bytes');
