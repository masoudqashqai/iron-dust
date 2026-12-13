import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {rate} from './synth.mjs';
import {arsenal} from './arsenal.mjs';
import {feedback} from './feedback.mjs';
import {sounds} from '../js/data/sounds.js';

// One PCM download for all cues. Keep the index in integer sample frames,
// including the exact seam of the motor loop. No codec delay or padding.
const directory=new URL('../assets/audio/',import.meta.url);
const clips={...arsenal,...feedback}, index={};
assert.deepEqual(Object.keys(clips).sort(),Object.keys(sounds).sort());
const blocks=[];
let frames=0;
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
    blocks.push(block);
    frames+=n;
    return [frames-n,n];
  });
}
const header=Buffer.alloc(44);
header.write('RIFF');
header.writeUInt32LE(36+frames*2,4);
header.write('WAVEfmt ',8);
header.writeUInt32LE(16,16);
header.writeUInt16LE(1,20);
header.writeUInt16LE(1,22);
header.writeUInt32LE(rate,24);
header.writeUInt32LE(rate*2,28);
header.writeUInt16LE(2,32);
header.writeUInt16LE(16,34);
header.write('data',36);
header.writeUInt32LE(frames*2,40);
mkdirSync(directory,{recursive:true});
writeFileSync(new URL('effects.wav',directory),Buffer.concat([header,...blocks]));
writeFileSync(new URL('effects.json',directory),JSON.stringify({rate,index},null,2)+'\n');
console.log(Object.keys(index).length,'cues,',blocks.length,'takes,',frames*2+44,'bytes');
