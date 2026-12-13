import {rate, sound, tau} from './synth.mjs';

// All timing is in seconds. Each variation gets a fresh noise field and a
// slightly different set of resonances. These are rendered offline, once.
const {sin, cos, exp, tanh} = Math;
const hard = p => tanh(1.7*sin(p)+.36*sin(2*p));
const torn = (p,t) => sin(p+1.4*exp(-88*t)*sin(2.74*p))+.3*sin(1.99*p);
const snap = {attack:.00025};

function takes(count,seed,length,render) {
  return Array.from({length:count},(_,i)=>{
    const s=sound(length,seed+i);
    render(s,1+(i-(count-1)/2)*.027);
    return s.data;
  });
}

// Inharmonic modes of a struck plate, with shorter-lived upper partials.
function plate(s,at,len,gain,modes) {
  s.noise(at,.013,gain*1.6,720,5100,snap);
  modes.forEach((f,i)=>{
    const hz=f*(.991+.018*s.random());
    s.tone(at,len,gain/(1+.53*i),hz*1.06,hz,{...snap,decay:4+i,bend:27});
  });
}

// A pressure pulse with a fast positive front and a slower rarefaction.
// The noisy leading edge is much shorter than the broad midrange wash.
function report(s,level,body,air,k) {
  const width=.0024/k, dirt=.95+.10*s.random();
  s.layer(0,width*4,level*1.6,t=>{
    const u=t/width;
    return (1-u)*exp(-1.6*u);
  },{attack:.00009,decay:0})
    .noise(0,.009,level*1.7,1400,air,{attack:.00012,decay:2.8})
    .noise(.0006,body,level*1.55,310*k,2200*dirt,{attack:.00035,decay:3.7})
    .noise(.001,body,level*1.75,105*k,680*k,{attack:.0014,decay:3.1});
  // Stagger the pressure peaks without retriggering the report.
  for(let i=0;i<4;i++) {
    const at=.001+i*.0022+s.random()*.0015;
    s.noise(at,body*.55,level*(.83-.11*i),610,air*(.8-.1*i),{attack:.0004,decay:4});
  }
}

// Diffuse early returns give the blast depth. Spread each return over
// several taps to avoid a second rhythmic attack in rapid bursts.
function room(s,delay,level) {
  const dry=s.data.slice();
  for(let j=0;j<16;j++) {
    const at=Math.round(delay*rate*(1+(j+s.random())*.19));
    const a=level*(j%2?-1:1)*exp(-j*.11), cut=.6-j*.025;
    let low=0;
    for(let i=at;i<dry.length;i++) {
      low+=cut*(dry[i-at]-low);
      s.data[i]+=low*a*Math.min(1,(dry.length-1-i)/240);
    }
  }
}

// Keep quiet variants from disappearing behind a single high noise peak.
// Shape only the new one-shots. The existing builder applies the final
// peak ceiling and the motor keeps its periodic seam.
function finish(s,drive=1) {
  const n=Math.min(s.data.length,.035*rate);
  let energy=0;
  for(let i=0;i<n;i++)energy+=s.data[i]**2;
  const gain=drive*.46/Math.sqrt(energy/n);
  let low=0;
  for(let i=0;i<s.data.length;i++) {
    const x=tanh(s.data[i]*gain);
    low+=.008*(x-low);
    s.data[i]=x-low;
  }
}

// Keep the low roll and the brighter double front. Excite the short
// housing resonance inside the blast, with no second strike in its tail.
function shotgun(s,k,heavy) {
  const length=heavy ? .198 : .157, pitch=(heavy ? 69 : 84)*k;
  report(s,1,length*.61,heavy?6800:7900,k);
  s.noise(.002,length,1.94,58,265*k,{attack:.003,decay:3.35})
    .tone(.001,length,.72,pitch*1.92,pitch,{bend:17,decay:4.8,attack:.0015,
      wave:p=>sin(p)+.42*sin(2*p+.34)+.18*sin(3*p)})
    .noise(.008,length,1.66,178,1050,{attack:.004,decay:4.4})
    .noise(.018,length,.94,510,3300,{attack:.004,decay:4.7});
  if(heavy) {
    s.noise(.006,.136,1.65,95,510,{attack:.003,decay:3.8})
      .noise(.034,.155,.86,250,1340,{decay:4.3,attack:.009})
      .tone(.009,.106,.12,518*k,518*k,{attack:.005,decay:5})
      .tone(.009,.071,.074,1281*k,1281*k,{attack:.004,decay:5});
  } else {
    s.noise(.008*k,.027,1.68,980,5900,{...snap,decay:2.9})
      .noise(.009*k,.108,1.57,160,1030,{attack:.001,decay:3.4})
      .tone(.008,.082,.105,891*k,891*k,{attack:.003,decay:5})
      .tone(.008,.06,.062,2117*k,2117*k,{attack:.002,decay:5});
  }
  room(s,heavy ? .014 : .009,.122);
  finish(s,heavy?1.12:1.15);
}
const heavyShotgun=takes(3,1301,.254,(s,k)=>shotgun(s,k,true));
const sawedOff=takes(3,1701,.194,(s,k)=>shotgun(s,k,false));

// The rapid bursts have dry gaps before the next L2 attack. The higher
// gear whine stays in the continuous motor rather than restarting per shot.
const gatling=takes(5,1101,.061,(s,k)=>{
  report(s,.91,.039,7100,k);
  s.noise(.001,.043,1.45,82,360,{decay:3.4})
    .tone(0,.044,.57,177*k,92*k,{bend:6,decay:3.8})
    .noise(.007,.03,.77,1350,4110,{decay:3.2});
  plate(s,.004*k,.029,.21,[1480,3210,4620]);
  plate(s,.026*k,.022,.15,[970,2450]);
  room(s,.005,.081);
  finish(s,.92);
});

// Every oscillator completes a whole number of cycles in half a second.
const rotor=Float32Array.from({length:rate/2},(_,i)=>{
  const t=tau*i/rate;
  const axle=16*t+.14*sin(4*t), teeth=1+.22*sin(axle)+.1*sin(3*axle);
  const motor=.59*sin(5*axle)+.34*sin(10*axle)+.22*sin(14*axle+.8*sin(7*axle));
  const mesh=.16*sin(38*axle+1.7*sin(11*axle))+.08*sin(81*axle+2*sin(17*axle));
  return teeth*(motor+mesh)+.19*sin(118*t+.5*sin(6*t))+.09*sin(510*t+sin(6*axle));
});

const spinDown=sound(.31,108)
  .tone(0,.26,.56,228,48,{bend:1.55,decay:2.1,wave:hard})
  .tone(0,.24,.21,947,105,{bend:1.4,decay:3,wave:(p,t)=>sin(p+2*sin(.24*p))})
  .noise(.008,.22,.45,210,1490,{decay:3});
for(const at of [.029,.068,.12,.20])plate(spinDown,at,.055,.16,[314,666,1834]);

const hmg=takes(4,1201,.172,(s,k)=>{
  report(s,1,.082,6550,k);
  s.tone(0,.103,.75,153*k,74,{bend:9,decay:4.1,wave:p=>sin(p)+.35*sin(2*p)})
    .noise(.003,.101,1.67,78,420,{decay:3.6})
    .noise(.011,.081,.91,625,2970,{decay:3.8});
  plate(s,.004,.046,.2,[926,2387,3812]);
  plate(s,.051*k,.049,.21,[596,1471,3390]);
  room(s,.009,.105);
  finish(s);
});

const smg=takes(5,1601,.053,(s,k)=>{
  report(s,.92,.032,7600,k*1.19);
  s.noise(.001,.036,1.2,111,510,{decay:3.1})
    .noise(.003,.022,1.02,1820,4620,{decay:3})
    .tone(.001,.037,.51,240*k,122,{decay:3.6,bend:6});
  plate(s,.013*k,.026,.26,[1151,2543,4005]);
  room(s,.0038,.073);
  finish(s,.93);
});

// An abrupt low impulse opens into an accelerating wash. Offset noise
// bands trade places during the rise, then lose treble as the jet recedes.
const rocket=takes(2,1401,.438,(s,k)=>{
  s.layer(0,.015,1.55,t=>(1-t*420)*exp(-t*530),{attack:.00016,decay:0})
    .noise(0,.071,1.62,255,3180,{...snap,decay:4.1})
    .noise(.001,.138,1.67,61,370,{decay:4})
    .tone(.001,.132,.79,159*k,63,{bend:12,decay:4.2})
    .noise(.012,.35,1.29,126,644,{attack:.025,decay:3.1})
    .noise(.023,.321,1.2,420,1630,{attack:.046,decay:3})
    .noise(.043,.185,.88,1310,4920,{attack:.04,decay:3.3})
    .noise(.092,.303,.73,230,1080,{attack:.044,decay:4})
    .tone(.021,.284,.154,184*k,1120,{attack:.064,bend:1.72,decay:2.7,
      wave:(p,t)=>sin(p+1.35*sin(.37*p))*(.77+.23*sin(tau*53*t))});
  room(s,.013,.072);
  finish(s,.92);
});

// Lotus .44. One abrupt pressure front over a wide low-mid bloom.
// 160 ms fits even the shortest four-frame interval at 25 Hz.
const magnum=takes(4,4401,.160,(s,k)=>{
  const width=.00182*k;
  s.layer(0,.009,2.1,t=>(1-t/width)*exp(-1.36*t/width),{attack:.00009,decay:0})
    .noise(0,.012,2.03,1610,6820,{attack:.00012,decay:3.3})
    .noise(.00045,.042,1.81,660,3610*k,{attack:.0003,decay:3.6})
    .noise(.001,.074,1.82,252,1310,{attack:.0006,decay:3.35});

  // Keep the chest of the sound audible on small speakers. The partials
  // fade into a rough band of pressure instead of a pitched drum tail.
  s.tone(.0007,.142,1.02,148*k,81*k,{attack:.00125,bend:12,decay:3.75,
      wave:(p,t)=>sin(p)+.51*sin(2*p+.38)+.36*exp(-20*t)*sin(3*p-.25)})
    .noise(.002,.145,2.04,65,344*k,{attack:.0028,decay:3.4})
    .noise(.005,.126,1.86,138,662,{attack:.004,decay:3.15})
    .noise(.008,.113,1.45,409,1920,{attack:.003,decay:3.6})
    .noise(.015,.104,1.12,208,1093,{attack:.007,decay:3.8})
    .noise(.026,.092,.68,851,3010,{attack:.008,decay:4.3});

  // A fixed alloy chord rings through the blast. Its upper modes die
  // first. The mechanism sits under the attack with no separate strike.
  const metal=1+(k-1)*.19;
  for(const [hz,gain,len] of [[718,.31,.130],[749,.19,.108],[1567,.21,.076],[2683,.135,.054]]) {
    s.tone(.0018,len,gain,hz*metal,hz*metal,{attack:.0007,decay:3.6});
  }
  s.noise(.004*k,.029,.87,1290,4210,{attack:.0007,decay:3.7})
    .noise(.012,.049,.79,482,1850,{attack:.002,decay:3.6});
  room(s,.009,.121);
  finish(s,1.09);
  // Taper the last diffuse returns smoothly to silence before the next shot.
  const tail=Math.round(rate*.036);
  for(let i=0;i<tail;i++)s.data[s.data.length-1-i]*=.5-.5*cos(Math.PI*i/tail);
});

const arc=(p,t)=>sin(p+2.8*exp(-22*t)*sin(2.37*p));
const rail=takes(2,1801,.269,(s,k)=>{
  s.tone(0,.015,.61,293,2130*k,{bend:0,attack:.01,decay:0,wave:arc})
    .noise(.004,.033,1.54,1750,6830,snap)
    .noise(.009,.106,1.5,121,1250,{decay:4})
    .tone(.009,.129,.73,287,86*k,{bend:13,decay:4.9})
    .tone(.01,.128,.64,2170*k,362,{bend:7,decay:4.6,wave:arc})
    .tone(.017,.218,.24,937,743,{bend:2,decay:3.9,
      wave:(p,t)=>sin(p+1.5*sin(1.441*p))*(.64+.36*cos(tau*53*t))});
  for(const t of [.027,.041,.065,.096,.141])s.noise(t,.018,.5,1190,5460,snap);
  room(s,.008,.102);
  finish(s,.87);
});

// Short upgrade layers. Mixed independently under the original report.
const boost=sound(.048,901).tone(0,.04,.62,264,96,{wave:hard});
plate(boost,.006,.035,.28,[591,1254,2209]);
const charge=sound(.146,902)
  .tone(0,.024,.41,397,1842,{wave:arc,attack:.009,decay:.9})
  .tone(.016,.123,.45,956,477,{wave:arc,decay:4})
  .noise(.017,.059,.92,1550,4710);

// Surface contacts, grouped scatter impacts and larger world events.
const impact=sound(.064,911).noise(0,.042,1.2,475,3340,snap)
  .tone(0,.046,.56,603,205,{wave:torn});
const heavy=sound(.115,912).noise(0,.075,1.21,97,780)
  .tone(0,.094,.72,307,74,{wave:hard});
plate(heavy,.008,.062,.17,[566,1005,2303]);
const metal=sound(.142,913);
plate(metal,0,.138,.5,[1067,1701,2794,4117]);
const armor=sound(.103,914).noise(.003,.055,.85,127,807);
plate(armor,0,.095,.54,[352,629,1284,1999]);
const scatter=sound(.13,915).noise(0,.094,.9,182,1540);
for(let i=0;i<6;i++)plate(scatter,i*.011*scatter.random(),.044,.18,[485+i*114,1925+i*146]);

const explosion=sound(.546,1916);
report(explosion,.95,.128,5330,.83);
explosion.noise(.004,.347,1.96,50,268,{decay:4.7})
  .noise(.023,.248,1.34,195,1260,{attack:.007,decay:4})
  .tone(.004,.31,.76,134,54,{bend:14,decay:5,wave:p=>sin(p)+.31*sin(2*p)})
  .noise(.074,.312,.92,72,413,{attack:.016,decay:4.7});
for(const t of [.042,.067,.109,.155,.216,.257,.361]) {
  explosion.noise(t,.078,.49*exp(-5*t),639,4110,snap);
}
room(explosion,.029,.147);
finish(explosion,1.06);
const electric=sound(.115,917)
  .tone(0,.088,.43,970,180,{wave:arc})
  .noise(0,.048,1.1,541,4702,snap)
  .tone(.009,.067,.4,231,96,{wave:hard});
const pierce=sound(.162,918)
  .tone(0,.079,.55,312,1571,{wave:arc,bend:1.7,decay:3})
  .noise(.004,.061,1.01,776,3830);
plate(pierce,.02,.111,.24,[971,2105,3172]);
const destroy=sound(.289,919)
  .tone(0,.17,.63,416,79,{wave:hard,bend:8})
  .noise(0,.121,1.32,170,2190);
for(const [i,t] of [.013,.043,.087,.148,.191].entries()){
  plate(destroy,t,.082,.34/(1+i*.36),[794-103*i,1374+81*i,2197]);
}

export const arsenal={
  gatling,hmg,'heavy-shotgun':heavyShotgun,rocket,magnum,smg,'sawed-off':sawedOff,rail,
  rotor,'spin-down':spinDown.data,boost:boost.data,charge:charge.data,
  impact:impact.data,'heavy-hit':heavy.data,metal:metal.data,armor:armor.data,scatter:scatter.data,
  explosion:explosion.data,electric:electric.data,pierce:pierce.data,destroy:destroy.data,
};
