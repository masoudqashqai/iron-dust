// node art-source/build-effects.mjs
// Game sprites authored at 1:1. One character in a cel is one opaque pixel.
import { writeFileSync } from 'node:fs';
import { png } from './png.mjs';

function sheet(w, h) {
  const data = Buffer.alloc(4*w*h);
  const dot = (x,y,color) => {
    x = Math.round(x); y = Math.round(y);
    if (x>=0 && x<w && y>=0 && y<h && color) {
      data.writeUInt32BE(0x100*parseInt(color,16)+255, 4*(y*w+x));
    }
  };
  function cel(palette, x, y, drawing) {
    drawing.trim().split('\n').forEach((line,j) => {
      [...line.trim()].forEach((key,i) => {
        if (key === '.') return;
        if (!palette[key]) throw Error('Missing color '+key);
        dot(x+i,y+j,palette[key]);
      });
    });
  }
  function save(name) {
    if (process.argv.includes('--ordnance-only') && name!=='ordnance') return;
    writeFileSync(new URL('../assets/effects/'+name+'.png',import.meta.url), png(w,h,data));
  }
  return {dot,cel,save};
}

// Skin, flame, corona, center, peak and cool cinders.
const amber = {x:'aa311e',r:'f46b22',o:'ffac29',y:'ffdf55',h:'fff9b3',w:'ffffed',
  a:'372534',b:'685263',c:'ad8780',d:'e4bc96'};
const scarlet = {x:'941337',r:'ff1844',o:'ff5379',y:'ffadc0',h:'fff3e1',w:'ffffff',
  a:'322334',b:'655067',c:'ad839b',d:'f3c5c8'};

// Left edge is 3 px behind the muzzle. Air vents and sparks can break this plane.
function burst(id,palette,...frames) {
  const atlas=sheet(120,30);
  frames.forEach(([x,y,drawing],i) => atlas.cel(palette,40*i+3+x,15+y,drawing));
  atlas.save(id+'-flash');
}
burst('hmg', amber,
  [-2,-10,`
    ...r....................o
    ...ro..................o
    ...xyo..........r
    ....oho........oyo
    ....ryho.....oyyr........oo
    ....rohhho.oyhhr...ooyyor
    .....oywhhhwhyooyyyhr
    .....rywwwwwwwwhhyo
    ..rrroywwwwwwwyyyyyyyyooo
    .oyyhhwwwwwwwwwwwwwwwwhhyyyo....o
    yhhwwwwwwwwwwwwwwwwwwwwwwwhhhhhyyyro
    .ryyhhhhwwwwwwwwwwhhyyoooo
    ....oohwwwwwwwhhyyro
    .....ywwwwhhyyo..oyyyro
    ....ohwwyo.ryhhyo.....rr
    ....ywhyo....rohhhyo
    ...ohhyo........rooyyo
    ...oyo...............o
    ..or.........o
    ..r`],
  [0,-9,`
    ......o..........y
    .......r..............r
    .......oy..........oo
    .......ryo.......oyo
    ........oyyo..ryyr
    .........yyyrhy.........oo
    ..rr......hhhhyrroyyyy
    ....oyyyhhwwwhhhhyro
    .oyyyhhwwwwwwwwwhhyyyoo
    ohwwwwwwwwwwhhhhyyyyooooo.....o
    ..oohhhwwwyyor
    ....rohhyo..ryhyo
    .....yyo.......royyo.....o
    ....oy............rr
    ....r......o.........
    .......................r
    ..o`],
  [1,-8,`
    .............o
    ..x
    ......................r
    ........r
    .........o......oo
    .....bc...o
    ...cdccb......ro
    .dydcb..b
    .hhyo....orr...o
    .oro
    ..x......ro
    ...........or
    ....o
    ...................o
    ..r..........r`]);

burst('heavy-shotgun', {...amber,o:'ff9932',y:'ffca46',h:'ffefa8',w:'fffffb'},
  [-2,-14,`
    ........r............o
    .........y............o
    .........ro.................o
    ..........ry......o....oy
    ....r......oyo....yr..oy
    .....oy....ryho..yy..oyr...o....r
    .....ryyo...ohhyyyyoohy..oyy
    ......ryhhyroywhhhyyhyyyhhy...o
    .......ryhwhhwwwwwhhwwhhhyor
    .....r..ohwwwwwwwwwwwwhhyyyyooyyhyo
    .....rooyhwwwwwwwwwwwyyyhhhhhyro
    ......oyyhwwwwwwwwwwwwwwwhyoo
    ...rroyhwwwwwwwwwwwwhwwwhyyhyyyyro
    ..oyhwwwwwwwwwwwwwwwwwwwwwwwwoo
    .oywwwwwwwwwwwwwwwwwhhhhyyyyyhyyyyroo
    ..oyhhwwwwwwwwwwwwwwwwwyyro
    ....oyyhwwwwwwwwwwwwwwhhyyyyyho
    ......oywhwwwwwwwwhhhwhhhhyo..o
    ....royhhwwwwwwwwwwyyhwwwwhyyro
    ....oyyr.ohwwwhwwwwhhyoooyhhyyyyo
    ...ro....oyhhyywhyyhwwhhyo...ror
    ........ryhyo.yhhyroyhhhyyo
    ........oyo...ryhyo..royyhyo...o
    .......oyr.....ryyy.....royyy
    ......ro........oy..........oy
    ......r.........ro.....r......r
    ..................o
    ............o`],
  [0,-14,`
    ...............o........r
    ...........r.............o
    .....o............r
    ......ro..........yo
    .......oy.......ryyo...ro.....oyr
    ........oyo...oyhyyr..ohho...oy
    .........ryhoyhhyyo...oyyroyyo
    .........oyhwhhyo....oyhyyhr
    ....or...ryhwyo...oyhhyy......oorr
    ......oyyhhwhyyyyhwhho
    ...rroyhhwwwwwwwwwyo...oyhyyyyro
    .....ryyyhhwwwwwhhyyhhyyyor
    .......oyhhwwwwwyoooyhyo
    .oyyyhhhhwwwwwwwwwhhhyyyyyyyyoo....o
    ohhwwwwwwwwwwwhyo...ooyyyo
    ..royyhhwwwwwhhhhyo........ro
    ......oyyhhwwwyoyyyhhhhho
    ......royyywhho....oyyyhhhhyo...o
    ......oyyhoohhhyoo.....ryyro
    ....oyyo...royyhhhhyoo.........r
    ...ro.......ro..royyhyo...oy
    ............o.......oyy....oyyo
    ...........ro....o...ro.......r
    ...........r......r
    ....o......................y
    .......................r
    ........r...............o`],
  [0,-14,`
    ..................r
    .........o
    ..........r.............o
    ..........................r
    .......dcccb...r.....o
    ......cd..bcb.................o
    ............b
    ...........dcdcb....oyo
    .........bccdccbb..oyr....o
    ........bcdc..ccbr
    ......ccc......b..r......rr
    .......bc...ro
    .......o.......oyr....o
    ....ooyyyyr
    .ryyyyhyo.....rr....oo
    ....oro......................r
    .....ro....o
    .............r......yo
    .....r...cdc..........r.....o
    .......bcccbb..r
    ........b...b
    .................o.......r
    ..........o...............o
    .........rr......r
    ....r
    .......................x
    ............r`]);

burst('rocket', amber,
  [-2,-11,`
    ......r....r
    .....oyo...oyo....r
    ....royyo...ohyo...oo
    ....oyhhyyo..yhhyo.oyo
    ...oyhyooyhhhywhhyryyyoo
    ...ohy...royhwwwwhhhyyo
    ..oyyo.....oyhwwwhhyyooyhyo
    ..oyy..rrooyhwwwwwhhhhhyyo
    ..yhhyyyhhhwwwwwwwho
    .ryhwwwwwwwwwhwwwwhhhyyo
    .oywwwwwwwhhhwwwwwwwwwwhyyyoo
    .oywwwwwhhwwwwwwwwwwhhhhyyro
    .ryhwwwwwhhhwwwwwwhyo
    ..ohhyyyhhhhwwwwwhhhyyyyro
    ..roy..rooyhhwwwhyo....rr
    ...oyo.....ohwhhhyyho
    ...ohyo...yyhwhhhyooyyo
    ....ohyyoyhhhyoohho..ro
    ....royyhhhyro..oyyo
    ......oyyhyo......or
    .......royyo..r
    .........oro`],
  [0,-11,`
    ....dcccbb......r
    ...dccddcccb.....oy
    ..dcc....bccc...oyo
    ..ccb....ryydc.oy
    ...b....ohhyydo
    .......oyhyooyho..ro
    .......oyy...oyhhyy
    ......oyyr...rywhyo
    .....oyy.....oyhyoo....o
    ...rroyy.....oyhyyyo
    ..oyyyhhy...oywwhhhyyoo
    .oyhhhwwwhhhwwwwhyo
    ..oryyhyyyooyhhyro
    ......oyo...oyhhyyo
    ......oyo...oyy..ro
    ......ryyo.oyyo....r
    .......oyyyyyro
    .....cdoyhhyc
    ....dddcdyydcb.....o
    ....dc..cddccb
    .....bbcccbb
    .......bb........r`],
  [1,-12,`
    .........cddccb
    .......cccdccbbc
    ......bc.......ccb
    .......b.......bcd
    .............ccddc...r
    ...........cddcccb
    ..........cdcbb..bb
    ..........cb.....bc
    ..........cc......c....o
    ........cdccb....r
    .......cdc..b....oo
    .......cc........r
    .......bb.....o
    .........bb.....r
    ..........bc....r
    ..........bc....cb
    ..........bccc.ccc
    ..........cddccccb
    .........ccb.bbbb....o
    ..........b.....cb
    ..........bcccbb
    ...........bbb`]);


burst('smg',scarlet,
  [-1,-6,`
    ...............r
    .........r...ro
    .......r..roy
    ....ro..ryyyr
    .....ryhwwhy...or
    .royhwwwwwhyyyooooorr
    rhwwwwwwwwwhhhhhyyyro
    .ryywwwhyyrr
    ....orywwyyo
    .......rryhyyr
    ..........rr..ro
    ...............r`],
  [0,-5,`
    .............r
    ...........or
    .......r.orr
    ......oyyr
    ...roywhyyyyo....r
    yhwwwwhyyro
    ...oryhyo
    ......roooo
    ............r
    .............r`],
  [0,-3,`
    ..........r
    .......r
    ....roy
    .yyo.....oor
    .....r
    ..........ro`]);
burst('sawed-off',{...scarlet,x:'700b35',o:'ff1b50',y:'ff7396',h:'ffecf6'},
  [-2,-13,`
    ...............r.........r
    ................o.......ro
    ......r.........ro.....or
    .......oo...r....yo..roy....ror
    ........ryy..oo..yyroyy..royyo
    .........ryyroyyoyyhhhyoyhyo....ro
    ......r...ryhhwwhwwwhhwhyyyoooryyo
    .......royhwwwwwwwwwyyhhhhyyr
    .....rooyhwwwwwwwwwwwhyyyoo
    ....ryyyyywwwwwwwwwhhhhhhyyyyyooooor
    ..ryhwwwwwwwwwhhyyyoo
    .rywwwwwwwhhhyyoooooryyo
    .rwwwwwhhyyyoo....rr
    rwhwwwwwyyyrr
    .rhwwwwwwhhyyyoorryyyoooo
    .ryhwwwwwwwwwyyyyo
    ...royyhwwwwwwwwwwhhhhyyyoo
    ......royywwwwwwwwwwwwwwhhyyoo
    .......royhwwwhwwwwwwwhyyyyyyyhyyoor
    ........oyhhyooyhhhywwhhhyo.....rr
    ......royyyo...royyroyyyhhhhoo
    .....ryyo......ryyoo..rrooyhyyo
    ....ro.........or.rrr......royyyo
    ..............or................or
    ........r....r.........r
    .......................ro`],
  [0,-13,`
    .....................r
    ..........r...............r
    ..........oy............ro
    ...........ro.........roy
    ....r......ryo......royor.....r
    .....oo.....ryyo..royyhyo...oy
    ......ryo...oywhyyyhhyoo
    .......royyohwwhhhhyro...ooyyoo
    .........yhwwwhyyyoooyhhyyyo
    ......oyyhwwwwwyoooyyyor
    ...oyyhwwwwhyyyo....r
    .oywwwwhyyo...rr
    .ywwwhhyor
    rywwhhyo
    .rywwhhyyoo...rr
    ...oyhhwwhyyo...royyhyoo
    .....ryyhwwhhhyyyyyhhhyyooooor
    ......oyyywwwhhyyo...ryyyo
    ....royyohwwhhyyyo
    ...roo...ohwhyooyyyhyo...oo
    ...r.....oyhyo..royyyoo....r
    .........ryo.......rooo
    ........ror...........r
    .......ro.......r............o
    ......r
    ....................r`],
  [2,-11,`
    .....r.........o
    .........................ro
    .............o
    ......yr..........royy
    .......oy........oor.........o
    ........yro..rr
    ......or..............rr
    ....oyo.....oy
    ..yyyor......r
    .oro
    ...rr.....o
    .................rr
    .oro
    ..ryyo....r
    ......royryyo..o.......orr
    ..........oryo
    .......ro......oy
    .......r........ryo
    ..........ro..............r
    ..........r
    ...o................r
    ...............r`]);
burst('rail',{...scarlet,m:'ec1179',p:'ff83ce'},
  [-3,-11,`
    ..........m
    .........mp..............m
    .........pw............pm
    ..m.....mpw..........pm
    ...pr...mwh........pm
    .....pmpwhp......pm..rr
    .rr...pwwpm...mpppr
    mppphwwwwwwhhhprr
    ....mmwwwwwpm.............m
    ......mwwwwwwhhppppppmm
    ...mpwwwwwwwwwwwwwwwwhhhhppppmmm
    .phwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwppm
    ...mpwwwwwwwwwwwwhhhhppppmmm
    .....mpwwwwphhhpppm
    ..mppwwwwwwhpr..........r
    mmr..pppwwp..mppr
    ....mr..pwpr....mpr
    ...p.....pwm.......mm
    .m........pr.........m
    ..........m
    ..........m`],
  [-2,-12,`
    ...............p
    ..............p
    ..............wp....m
    ..m..........pw....p
    ...p........mpw...p
    .........r..pwm..r
    ....r......pw.............m
    ......p..mpw...mmpppm
    .......mhwwpmm
    .rrphwwwwhp................m
    .mpprm..pwh........p
    .........whppmm
    ..mpwwwwwwwwwwwwwhhhhpppppmmmm.....m
    .........hhppr
    ..mpr...pwm
    ....mppwwhp...pppppm
    ...m....hwwp........mm
    ..........pwm..........m
    ....p......pw
    ...r........pr
    ............mp....r
    .............p
    .............r
    ..............m`],
  [0,-12,`
    ...................m
    ..................r
    .....r............p
    .................ph
    .................p........r
    ................m
    ...............r
    .......m......................m
    ...rp...........m
    m..........phpr
    ...........p
    .........mr
    .mpppm.....pppppr............pr
    .........r
    ..........hp
    ...mp.......ppr
    .r.............r
    .......................p
    ................mp........m
    ........r........p
    ..................pm
    ...................m`]);

// 48 × 16 cells, right-aligned on the impact pixel, centerline on row 8.
// Rows 8 and 9 are rocket exhaust. The wider flashes and tails have their own L2 rows.
const metal = {k:'181422',g:'40374e',s:'836e7b',p:'d9c2ad',m:'fff7e2',l:'fffefc',
  b:'8e431d',o:'ec7827',y:'ffbd41',h:'ffe976',r:'c42533',t:'ff5434',x:'6b0d35',
  f:'fc1b55',u:'ff80a3',n:'ffe0f0',z:'ee179a',q:'ff87db'};
const projectiles = sheet(48,16*13);
function round(row, y, sprite) {
  const width=Math.max(...sprite.trim().split('\n').map(s=>s.trim().length));
  projectiles.cel(metal,48-width,16*row+8+y,sprite);
}
round(0,-3,`
  .....................kkkkkkk
  ...................oyhhmmppmmmk
  .....h...oyhhmlllllhhomlllllllmyk
  oy..oyhhhmmmlllllllllllllllllllmhy
  .........ooyoyyyyyhhboyhhhyyybobk
  .................bb..kkkkkkkkk
  .......................or`);
// Twin-hot rails and a bevelled, jacketed slug. Slot the tracer at the heel.
round(1,-3,`
  .....................kkkk
  ...............b..okpmmllpk
  .....o..oyyyyhhhyykgsmlllmhk
  o.oyyhhhmmllllllllhmllllllly
  ...........booooookbomhyyyb
  ....................kkkkk
  ................o`);
round(10,-3,`
  ..................oo......gppg
  ..............oyhhhhho..kpmllmmk
  ...o..oyyyyyhhmmmhhhhyokssmllllmh
  y.yyhmmmmlllllllllllllllllllllllh
  ........oyhhhhyyyyoyyyokbhhmyyyb
  ..............oo........kggbbb
  .....................o`);
round(2,-2,`
  .............kkk
  .........xfnlllllk
  f..ffuullllllllllnn
  .........xffnpppk
  ..............xx`);
// BL's shards have a swept, open chevron tail and a faceted white point.
round(3,-3,`
  ...........f
  ............uf..xxx
  ....ff...fffnllluuff
  x.fffuunnnlllllllllllu
  .........fffnuuffxxx
  ............uf
  ...........f`);
round(11,-4,`
  ...........f
  ............u.....ff
  .............uf....uff
  .....f..fffuunlllnnnnnuff
  x.fffuuunnlllllllllllllllln
  ........fffuunlllnnuuuff
  .............uf....uff
  ............u.....ff
  ...........f`);
// The three plumes share a fixed core and the same contact pixel at (47,8).
// Dark fins bracket a cyan throat. A white bevel separates the amber
// nose from the steel casing against both light and shadowed backgrounds.
const jet={...metal,c:'39d7ff',i:'bcfcff',j:'20648c',v:'52647b',d:'a2b9c9',
  a:'ff4815',e:'ff8421',w:'fffefa',u:'ffcf45'};
const shell=`
  .kkkk
  .kaeekkk
  ..kudvvkkkkkkkkkkkk
  ..kvdmmkmmmmmmkuyyekk
  .kkgkkdkdddddpkyeewookk
  kcvkkivkssvkkvkueooheekk
  kiwwkcckvmwccvkyeoooyymwwk
  kcjkkjvkggvjjvkobbbbboekk
  .kkgkgvkvvvvvgkbbrbbkkk
  ..kkvddkggggggkkkkkk
  ..kebvgkkkkkkkk
  .krbbkk
  .kkkk`;
for (const [i,fire] of [
  `
    ..................aeea
    ...........a..aeeeuuhh
    ......e......eeuhmmwwm
    .......aeeuuhhmmwwwwww
    a.aaeuuhmmwwwwwwwwwiwi
    .........aeeuhmmwwwwww
    .......a...aeeuhhhmmwm
    ................aaeuuh
    .............e.....aae`,
  `
    ...............a....ae
    .............a...aeeuh
    ........a...aeeuuummmw
    ..........eeuhmmwwwwww
    ...aeeuuhhmwwwwwwwwiwi
    ....a...eeuuuhmmwwwwww
    ..............aeuhhmwm
    ...........e..a...aeuh
    ....................ae`,
  `
    ...........a.....aaeea
    ..............aeuuuhhu
    .........aeeuuuhmmwwww
    ....e..aauuhmmmmwwwwww
    .aeuuhhmmwwwwwwwwwwiwi
    .......aeeuuhhmmwwwwww
    ......e......eeuhhmmwm
    ..............aeeuuhhh
    ..................aaee`,
].entries()) {
  projectiles.cel(jet,0,(i+4)*16+4,fire);
  projectiles.cel(jet,22,(i+4)*16+2,shell);
}
// Split the outside ribbons from the white pulse. Each point ends at the contact pixel.
round(7,-5,`
  ............................z
  ...................f...f.....qzz
  ...........z...........ff....qllqqzf
  ..............ffffuuuuuqqnnnqnnllllnqzzff
  ...ff...fffuuunnnnlllllllllllllllllllllllnnf
  z..zzuuunnnllllllllllllllllllllllllllllllllllq
  .............ffzzzqqnnnllllllllllllllllllqzf
  .........................fzqqnnllllqqzff
  .........................f...qllqqzf
  .................z...........qzz
  ............................z`);
round(12,-6,`
  ..............................f
  .............z.........f.......qz
  ...................f....zzz....qlqzz
  .........z...........zzqqqnnnnnllllqqzzz
  ...............zzqqnnnnllllllllllllllllnnqz
  .....ff...ffuuunnllllllllllllllllllllllllllnz
  z.zuunnnnllllllllllllllllllllllllllllllllllllllq
  ........fffuuunnnllllllllllllllllllllllllllnz
  ..................zzzqqnnnnlllllllllllllnqz
  ..........zz............zzzqqnnllllqqzzz
  ....................f..........qlqzz
  ..............f...........z....qz
  ..............................f`);
round(8,-4,`
  ...sspp
  ..ppmmpss
  ..spmpgssp
  .psspppggs
  .spsgggggg
  ..sggkkgg
  ...ggkg
  ....gg`);
round(9,-3,`
  ...sp
  ..psspp
  .sspsgg
  ..ggggg
  ...gg`);
projectiles.save('ordnance');

// Fifteen exposures for each impact. The smoke lobes separate from the
// center as the light goes out. Each lobe has its own drift and cooling time.
const blasts=sheet(112*15,112);
const pi=Math.PI;
const flame=['402032','7e2132','ce3221','f4571e','ff8c1f','ffbe2d','ffec5d','fffcab','ffffd9'];
const soot=['221c2e','35293b','483548','634656','815b5a','b87b63'];
const {cos,sin,hypot}=Math;
for (let i=0; i<15; i++) {
  const heat = flame, smoke=soot;
  const stride=112*i+56, horizon=56;
  function paint(x,y,c) {
    if (x>=-56 && x<56 && y>=-56 && y<56) blasts.dot(stride+x,horizon+y,c);
  }
  function star(theta,len,width,hot) {
    const dx=cos(theta), dy=sin(theta);
    // Sample in image space so diagonals have no pinholes.
    const b=Math.ceil(len);
    for(let y=-b;y<=b;y++) for(let x=-b;x<=b;x++) {
      const d=x*dx+y*dy, j=Math.abs(y*dx-x*dy);
      if (d<0 || d>len) continue;
      const w=width*(1-d/len)**1.5+.48;
      if(j>w) continue;
      const c=hot-(d/len)**2*5-2*j/w;
      paint(x,y,heat[Math.max(1,Math.round(c))]);
    }
  }
  function plume(x,y,size,phase,light,tilt) {
    const b=Math.ceil(size*1.35);
    // Keep broad, moving masses. Secondary ripples break their contours.
    for(let j=-b; j<=b; j++) for(let k=-b; k<=b; k++) {
      const u=k/size, v=j/size;
      const a=Math.atan2(v,u);
      const eddy=sin(5*a+phase)*.07+cos(9*a-phase*.7)*.036+sin(2*a+phase)*.1;
      const r=hypot(u,v)+eddy;
      if(r>1) continue;
      const side=hypot(u-tilt*.23,v+.27)+eddy;
      const value=side + sin(5*u+phase*.6)*.12 - cos(4*v-phase)*.09;
      let c=smoke[r>.9?0:value>1?1:value>.66?2:value>.32?3:4];
      if (light>0) {
        const molten=light-.84*value + .16*sin(u*6+phase)*cos(v*5-phase);
        if(molten>0) c=heat[Math.min(8,Math.floor(molten*7)+1)];
        else if(r<.91 && molten>-.2) c=smoke[5];
      }
      paint(x+k,y+j,c);
    }
  }
  if(i<5) {
    const count=13;
    for(let j=0; j<count; j++) {
      const a=2*pi*j/count+.19*sin(j*12.7)+.13;
      const peak=[.72,1,.97,.94,.87][i];
      star(a,(42+11*sin(j*9.1))*peak,j%3===0?11:5,8-i*.8);
    }
  }
  for (const [j,[angle,span,size]] of [
    [-2.4,28,12],[-.55,26,13],[1.38,23,10],[2.43,27,11],
    [-1.6,29,12],[.36,26,14],[-2.99,23,12],[.86,21,12],
    [-2,15,14],[-.4,13,12],[1.95,12,12],[-.93,19,15],
  ].entries()) {
    const age=i+.7*cos(j*2.7);
    if (age<.8) continue;
    const grow=Math.min(1,age/(3.5+j%3));
    const a=angle;
    const reach=span*(1-Math.exp(-age/3));
    const x=Math.round(reach*cos(a)+2*sin(j+age*.4));
    const y=Math.round(reach*sin(a)-Math.max(0,age-4)*(1.2+sin(j*3.1)*.6));
    const shrink=Math.min(1,(14.9-j%4-age)/6);
    const scale=size*grow*shrink;
    if(scale<1.6) continue;
    const temp=1.84-age*.24+.18*sin(3.2*j+age*.66);
    plume(x,y,scale,j*3+age*.38,temp,-cos(a));
  }
  if (i<9) {
    const core=[10,16,19,22,22,19,15,10,5][i];
    plume(0,-Math.max(0,i-3),core,i*.54,2.4-i*.29,-.5);
  }
  if(i<3) {
    const n=6;
    for(let k=0; k<n; k++) star(2*pi*k/n,
      [40,45,34][i]*(k%2?1:.86),[6,9,6][i],8);
    plume(0,0,9+i*3,i,3,-.5);
  }
}
blasts.save('blasts');
