import {writeFileSync} from 'node:fs';
import {png} from './png.mjs';

// Each crown is built in halves around the centre stone. Five overlapping
// feathers bank on a common hinge, with a different span for each rank.
const w=96,h=40,n=12, pixels=Buffer.alloc(w*n*h*3*4);
const palettes=[
  ['160f20','542026','9c4a24','df801a','ffc23d','ffec83','fffdda','46738d','bde8ed','e32845'],
  ['1a0b22','531333','8e1534','d71939','ff4854','ff9c81','fff6cf','b14760','ffa8a1','ffce4d'],
  ['260e19','740e1d','c62112','ff520e','ff9520','ffda39','ffffbf','ff6b0d','ffe563','ffffe6'],
];
function paint(tier,frame) {
  const colors=palettes[tier].map(v=>parseInt(v+'ff',16));
  const phase=frame*Math.PI*2/n;
  const sway=Math.cos(phase);
  const dot=(x,y,k)=>{
    if(Math.abs(x)>47 || y<0 || y>=h)throw Error([x,y,k]);
    pixels.writeUInt32BE(colors[k],4*(frame*w+47+x+w*n*(tier*h+y)));
  };
  const pair=(x,y,k)=>{dot(x,y,k);dot(-x,y,k)};
  // Outline and fill the longest vane last. Glints move root to tip.
  for(let i=4;i>=0;i--){
    const span=24+4*tier-i*3;
    for(let d=0;d<=span;d++){
      const t=d/span;
      const rise=(12-i*1.6+tier*2+sway*2)*t;
      const x=13+d,y=22+i*3-Math.round(rise+1.6*Math.sin(Math.PI*t));
      const size=d===span?2:Math.round((1-t)*2)+4;
      for(let j=0;j<size;j++){
        let k=j===0||j===size-1?0:j===1?8:j===2?7:tier===0?7:2;
        if(tier===0 && j===1)k=6;
        if(j && j<size-1 && (frame*4-d-i*2+48)%48<4)k=6;
        pair(x,y+j,k);
      }
    }
  }
  // Fire plumes on the last rank. Offset cycles keep their silhouettes
  // changing even while the wings pause at the top of a stroke.
  if(tier===2)for(const [x,y,len] of [[9,23,17],[16,23,11],[23,19,10],[32,15,7],[39,13,6]]){
    const a=phase*2+x, rise=Math.round(len+2*Math.cos(a));
    for(let j=0;j<rise;j++){
      const t=j/rise, b=Math.floor((1-t)*4);
      const ox=Math.round(2*t*Math.cos(a+6*t)+3*t);
      for(let k=-b;k<=b;k++)pair(x+ox+k,y-j,Math.abs(k)===b?2:Math.abs(k)>=b-1?3:t<.4?5:4);
    }
    pair(x+4,y-rise-2,4);
  }
  // Raised bezel, swept outer horns and two small enamel insets.
  const metal=[
    '0','060','0560','0640','06540','06530','054430','054440...........00',
    '0544430.........0640','0644430........06540','64544430......064430',
    '635544430....0644330','6335454430000654330','6323555446656544330',
    '6232345545444443320','0123233444333332210','661122333332231210',
    '696521223322396520','595432111122395430','59334443333344320',
    '64555444444455530','66666665666666530','23222222222222210',
    '45444344344434430','65444344344434430','0111111111111110','0000000000000000',
  ];
  for(const [j,row] of metal.entries())for(const [x,c] of [...row].entries()){
    if(c==='.')continue;
    const k=+c;
    for(const dir of [-1,1]){
      const gleam=(dir*x+20-frame*4+48)%48<3;
      dot(dir*x,8+j,gleam && k>=3 && k<=5?6:k);
    }
  }
  for(const [j,row] of ['0','060','0690','69930','99310','9320','620','0'].entries()){
    for(const [x,k] of [...row].entries())pair(x,22+j,Number(k));
  }
  pair(1,24,6);
  for(const [j,r] of ['6','65','54','3'].entries())for(const [x,k] of [...r].entries())pair(x,4+j,+k);
}
for(let tier=0;tier<3;tier++)for(let frame=0;frame<n;frame++)paint(tier,frame);
writeFileSync(new URL('../assets/effects/crowns.png',import.meta.url),png(w*n,h*3,pixels));
