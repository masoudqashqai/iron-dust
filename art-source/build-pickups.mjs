// node art-source/build-pickups.mjs
// D M S E, 36 x 28 each. Row 0 is the resting frame. Rows 1-8 sweep
// a bright reflection across the enamel and the upper metal housing.
import { mkdirSync, writeFileSync } from 'node:fs';
import { png } from './png.mjs';

const steel = ['0b0815','211a32','39334b','62576a','897f89','b8b4b1','f2e7cb','fffceb'];
const enamel = [
  ['1a202f','333e53','627385','a5bacd','e9f9ff'],
  ['101339','17377a','155dcf','27b5ff','92faff'],
  ['071c25','0f503d','0c9064','32dd89','b6ffbc'],
  ['310d24','7e1232','c91638','ff4553','ffb886'],
];
const half = [
  '.......00000000000',
  '......067605343556',
  '.....0543202121432',
  '....05371000000000',
  '...0643015eddddddd',
  '..0641053cbbbbbbbb',
  '..052006cbaaaaaaaa',
  '.000110dbbaaaaaaaa',
  '0676400dbbaaaaaaaa',
  '0533200dbbaaaaaaaa',
  '0211100dbbaaaaaaaa',
  '00dcc10dbbaaaaaaaa',
  '00edc11dbbaaaaaaaa',
  '00dc400dbbaaaaaaaa',
  '00dcb00cbbaaaaaaaa',
  '00dcb11cbbaaaaaaaa',
  '00dcb00cbbaaaaaaaa',
  '00cbb10cbbaaaaaaaa',
  '0200000cbbaaaaaaaa',
  '0653200cbbaaaaaaaa',
  '0432100cbbaaaaaaaa',
  '.000100bcbaaaaaaaa',
  '..022003bccbbbbbbb',
  '..04210223cccccccc',
  '...032506400000000',
  '....02100105323232',
  '.....0321102111111',
  '......000000000000',
];
const letters = [
  ['#########...', '##########..', '###########.', '####....####', '####....####',
   '####....####', '####....####', '####....####', '####....####', '####....####',
   '####....####', '###########.', '##########..', '#########...'],
  ['###......###', '###......###', '####....####', '####....####', '#####..#####',
   '############', '###.####.###', '###.####.###', '###..##..###', '###......###',
   '###......###', '###......###', '###......###', '###......###'],
  ['..##########', '.###########', '############', '####........', '####........',
   '######......', '.#########..', '..#########.', '......######', '........####',
   '........####', '############', '###########.', '##########..'],
  ['############', '############', '############', '####........', '####........',
   '####........', '##########..', '##########..', '####........', '####........',
   '####........', '############', '############', '############'],
];
const cellW = 36, cellH = 28, width = 4 * cellW, height = 9 * cellH;
const stride = width*4, pixels = Buffer.alloc(stride*height);
for (const [col, glyph] of letters.entries()) {
  const [a,b,c,d,e] = enamel[col];
  const palette = { ...steel, a,b,c,d,e };
  for (let frame=0; frame<=8; frame++) {
    function pixel(x,y,ink) {
      pixels.writeUInt32BE(parseInt(ink+'ff',16),
        (frame*cellH+y)*stride+(col*cellW+x)*4);
    }
    for (const [y,row] of half.entries()) {
      if (row.length !== 18) throw Error('Bad casting on row '+y);
      for (let x=0; x<cellW; x++) {
        const key=row[Math.min(x,35-x)];
        if (key === '.') continue;
        const light = x + (y>>1) - frame*6;
        let ink = palette[key];
        if (x>=18 && key>=3) ink = steel[key-1];
        if (frame && light>=-2 && light<2) {
          if (key==='a') ink=b;
          if (key==='c') ink=e;
          if (key==='d' || key==='e' || key>=4) ink=steel[7];
        }
        pixel(x,y,ink);
      }
    }
    // Raised stencil with a shallow italic offset and a cast shadow.
    for (const shadow of [true,false]) {
      for (let y=0;y<14;y++) for (let x=0;x<12;x++) {
        if (glyph[y][x] !== '#') continue;
        const px=x+13-Math.floor(y/5);
        const ink = y<6 ? 'fffdeb' : y===6 ? 'c7ccdc' : y>11 ? e : 'fff6d8';
        pixel(px+Number(shadow),y+7+Number(shadow),shadow ? steel[0] : ink);
      }
    }
  }
}

const folder=new URL('../assets/pickups/',import.meta.url);
mkdirSync(folder,{recursive:true});
writeFileSync(new URL('tokens.png',folder),png(width,height,pixels));
