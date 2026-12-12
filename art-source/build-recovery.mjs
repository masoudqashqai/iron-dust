// node art-source/build-recovery.mjs
// Each 36 × 28 token has a rest cel and eight frames of travelling light,
// registered to the same floor and clock as the weapon tokens.
import { writeFileSync } from 'node:fs';
import { png } from './png.mjs';

const steel = ['090918','19172b','343349','605971','938d9d','c4c0bf','f4e3bf','fffce7'];
const repair = {
  enamel:['062328','084846','008169','0ad8a4','82ffcc','dcfff3'],
  // Half a hinged repair case, with twin charge cells and a folding handle.
  casting:[
    '...........0000000',
    '..........05466766',
    '.........061002222',
    '...000000520000000',
    '..0676566456544ddd',
    '.06522205010327766',
    '.05143024004210000',
    '.0212106012deeeeee',
    '.00000021edcbbaaaa',
    '.05221001dcbaaaaaa',
    '.06eb4001cbaaaaaaa',
    '.05dd1001cbaaaaaaa',
    '.05cc1001cbaaaaaaa',
    '.05ed1001cbaaaaaaa',
    '.04dd1001cbaaaaaaa',
    '.04cc1001cbaaaaaaa',
    '.04ed1001cbaaaaaaa',
    '.04dd1001cbaaaaaaa',
    '.04cc1001cbaaaaaaa',
    '.03532001cbaaaaaaa',
    '.00000011cbaaaaaaa',
    '.05431022ccbbaaaaa',
    '.0414303501ccccccc',
    '.03221024000000000',
    '..0322132343234343',
    '...000000000000000',
    '....053220........',
    '....000000........',
  ],
  glyph:[
    '####....####',
    '####....####',
    '####....####',
    '####....####',
    '############',
    '############',
    '############',
    '####....####',
    '####....####',
    '####....####',
    '####....####',
    '####....####',
  ],
  top:9,
};
const life = {
  enamel:['30112a','691d26','b84812','f79415','ffda50','ffffa4'],
  // Bevelled gold medal. Layered vanes echo the three points of the insignia.
  casting:[
    '..............0000',
    '............00f7ff',
    '..........00f6eddd',
    '........00f6edc777',
    '000000007fedc2fede',
    '0ffffee567cbc20000',
    '.0edddf5301b20fedc',
    '..0bc2216b2bbaaaaa',
    '0000fe52b2baaaaaaa',
    '0fffe520baaaaaaaaa',
    '.0eed10baaaaaaaaaa',
    '..0c210baaaaaaaaaa',
    '..0c120baaaaaaaaaa',
    '.0fe210baaaaaaaaaa',
    '.0ed110baaaaaaaaaa',
    '.0dc110baaaaaaaaaa',
    '.0dc210baaaaaaaaaa',
    '..0c301baaaaaaaaaa',
    '..0be31baaaaaaaaaa',
    '...0cd10baaaaaaaaa',
    '..0ebc521baaaaaaaa',
    '.0dc61efec22222222',
    '..000ddbbbfef66666',
    '.....00000bcdddede',
    '..........00bcccdb',
    '............00bcce',
    '..............00bc',
    '................00',
  ],
  glyph:[
    '..##.##...##.######.',
    '.###.##...##.#######',
    '####.##...##.##...##',
    '..##.##...##.##...##',
    '..##.##...##.##...##',
    '..##.##...##.#######',
    '..##.##...##.######.',
    '..##.##...##.##.....',
    '..##.###.###.##.....',
    '..##.#######.##.....',
    '..##..#####..##.....',
  ],
  top:9,
};

const width=72, height=28*9, pixels=Buffer.alloc(width*height*4);
for (const [col,master] of [repair,life].entries()) {
  const { casting, glyph, enamel, top } = master;
  const [a,b,c,d,e,f] = enamel;
  const palette = { ...steel, a,b,c,d,e,f };
  for (let frame=0;frame<=8;frame++) {
    function pixel(x,y,ink) {
      pixels.writeUInt32BE(parseInt(ink+'ff',16),4*((frame*28+y)*width+col*36+x));
    }
    for (const [y,row] of casting.entries()) {
      if (row.length!==18) throw Error('Bad casting on row '+y);
      for (let x=0;x<36;x++) {
        const key=row[Math.min(x,35-x)];
        if (key==='.') continue;
        if (!palette[key]) throw Error('Unknown metal '+key);
        const light=x+(y>>1)-frame*6;
        let ink=palette[key];
        if (x>=18 && key>=3) ink=steel[key-1];
        if (frame && light>=-2 && light<2) {
          if (key==='a') ink=b;
          if (key==='c') ink=e;
          if (key==='d' || key==='e' || key==='f' || key>=4) ink=steel[7];
        }
        pixel(x,y,ink);
      }
    }
    for (const shadow of [1,0]) for (const [y,row] of glyph.entries()) {
      const start=Math.ceil((36-row.length)/2)+1-Math.floor(y/5);
      for (let x=0;x<row.length;x++) {
        if (row[x]!== '#') continue;
        const ink = y<5 ? steel[7] : y===5 ? e : y<9 ? f : e;
        pixel(start+x+shadow,y+top+shadow,shadow ? steel[0] : ink);
      }
    }
  }
}
writeFileSync(new URL('../assets/pickups/recovery.png',import.meta.url),png(width,height,pixels));
