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

// Two dark, offset early reflections add width in mono. Feed each from
// the dry signal only, so neither the tail nor the level can accumulate.
function walls(s,delay,mix) {
  const dry=s.data.slice();
  for(const [seconds,level] of [[delay,mix],[delay*1.63,-mix*.62]]) {
    let low=0;
    for(let i=0,j=Math.round(seconds*rate);j<dry.length;j++,i++) {
      low+=.35*(dry[i]-low);
      s.data[j]+=level*low*Math.min(1,(dry.length-j-1)/160);
    }
  }
}

// ID-01. Short, uneven metal contacts against a continuous driven rotor.
// The 60 ms report fits between even the upgraded Gatling's 16 shots/s.
const gatling=takes(3,101,.060,(s,k)=>{
  s.noise(0,.026,1.08,430,3300,snap)
    .tone(0,.046,.64,398*k,110,{wave:hard,bend:9})
    .noise(.002,.043,.9,94,550,{decay:4});
  plate(s,.009,.023,.24,[583,1163,2640]);
  plate(s,.033*k,.021,.19,[371,890,1770]);
});

// Every oscillator completes a whole number of cycles in half a second.
// Gear chatter and motor flutter are phase-locked, including at the seam.
const rotor=Float32Array.from({length:rate/2},(_,i)=>{
  const t=tau*i/rate;
  const axle=16*t+.14*sin(4*t), teeth=1+.22*sin(axle)+.1*sin(3*axle);
  const motor=.56*sin(5*axle)+.26*sin(10*axle)+.18*sin(14*axle+.8*sin(7*axle));
  const mesh=.18*sin(38*axle+1.7*sin(11*axle))+.09*sin(81*axle+2*sin(17*axle));
  return teeth*(motor+mesh)+.13*sin(118*t+.5*sin(6*t));
});

const spinDown=sound(.31,108)
  .tone(0,.26,.56,228,48,{bend:1.55,decay:2.1,wave:hard})
  .tone(0,.24,.21,947,105,{bend:1.4,decay:3,wave:(p,t)=>sin(p+2*sin(.24*p))})
  .noise(.008,.22,.45,210,1490,{decay:3});
for(const at of [.029,.068,.12,.20])plate(spinDown,at,.055,.16,[314,666,1834]);

const hmg=takes(3,201,.19,(s,k)=>{
  s.noise(0,.035,1.55,300,4500,snap)
    .tone(0,.125,.95,245*k,65,{wave:hard,bend:15,decay:4.7})
    .noise(.002,.117,1.35,55,390,{decay:4})
    .tone(.004,.072,.46,486,138*k,{wave:torn,bend:8})
    .noise(.014,.092,.69,427,1230);
  plate(s,.059*k,.045,.29,[365,711,1954]);
  plate(s,.096,.073,.19,[215,493,942]);
  walls(s,.024,.19);
});

const heavyShotgun=takes(2,301,.339,(s,k)=>{
  // Broad ragged shock front, then a separate double clack in the decay.
  s.noise(0,.047,1.7,480,5700,snap)
    .tone(.001,.183,.97,248*k,53,{bend:12,wave:torn,decay:4.7})
    .noise(.004,.159,1.73,44,274,{decay:3.9})
    .noise(.006,.137,1.16,209,1110,{decay:3.8})
    .tone(.028,.116,.48,131,64*k,{wave:hard});
  for(let i=0;i<7;i++)s.noise(.004+i*.006*s.random(),.073,.50,330,3030);
  plate(s,.133*k,.097,.30,[237,543,1328,2451]);
  s.noise(.119,.095,.49,395,1950,{attack:.026,decay:2});
  plate(s,.205,.068,.21,[403,869,1615]);
  walls(s,.036,.24);
});

const rocket=takes(2,401,.391,(s,k)=>{
  plate(s,0,.069,.51,[243,615,1508]);
  s.tone(.006,.14,.95,387,61*k,{wave:hard,bend:11})
    .noise(.008,.094,1.24,64,912)
    .noise(.019,.311,1.15,87,495,{attack:.025,decay:3.8})
    .noise(.026,.245,.90,610,2310,{attack:.016,decay:3})
    .tone(.028,.294,.31,148*k,716,{attack:.014,bend:1.2,decay:3,
      wave:(p,t)=>sin(p+2.6*sin(.27*p))*(.8+.2*sin(tau*57*t))});
  walls(s,.031,.18);
});

// Black Lotus. A hard low-mid snap, bright alloy ring and dry return.
const magnum=takes(2,501,.154,(s,k)=>{
  s.noise(0,.026,1.77,942,6350,snap)
    .tone(0,.091,.82,535*k,139,{wave:torn,bend:11,decay:4})
    .noise(.001,.075,1.22,163,808)
    .tone(.003,.052,.43,294,194*k,{wave:hard})
    .noise(.009,.058,.81,560,2700);
  plate(s,.005,.107,.24,[923,1595,2753]);
  plate(s,.067*k,.043,.18,[598,1372,2320]);
  walls(s,.017,.24);
});

// High, tight double tick with a dry gap before the next 18 Hz shot.
const smg=takes(3,601,.048,(s,k)=>{
  s.tone(0,.03,.64,720*k,214,{wave:torn,bend:7,...snap})
    .noise(0,.018,1.29,1350,5480,snap)
    .noise(.002,.031,1.03,375,1500,{decay:4});
  plate(s,.017*k,.023,.26,[770,1557,3050]);
});

const sawedOff=takes(2,701,.218,(s,k)=>{
  // Two close pressure peaks and a short, gritty midrange wash.
  s.noise(0,.042,1.79,640,6170,snap)
    .tone(.001,.093,.82,427*k,106,{wave:hard,bend:9})
    .noise(.002,.104,1.7,106,660,{decay:4})
    .noise(.009*k,.043,1.25,1370,4390,snap)
    .tone(.01,.109,.68,264,83*k,{wave:torn,bend:10})
    .noise(.015,.114,1.23,416,1510,{decay:3.7});
  plate(s,.081,.066,.23,[403,745,2190]);
  walls(s,.021,.26);
});

const arc=(p,t)=>sin(p+2.8*exp(-22*t)*sin(2.37*p));
const rail=takes(2,801,.266,(s,k)=>{
  // Strike immediately. The induction rise fits inside the first 16 ms.
  plate(s,0,.028,.25,[711,1666,2519]);
  s.tone(0,.019,.45,201,1410*k,{bend:0,attack:.011,decay:0,wave:arc})
    .noise(.012,.036,1.5,1180,6300,snap)
    .tone(.014,.118,.85,518,89*k,{wave:hard,bend:14})
    .tone(.014,.147,.60,1340*k,285,{bend:8,decay:5,wave:arc})
    .noise(.015,.102,.94,118,1627)
    .tone(.028,.21,.23,761,697,{bend:2,decay:3.6,
      wave:(p,t)=>sin(p+1.4*sin(1.441*p))*(.64+.36*cos(tau*47*t))});
  for(const t of [.042,.064,.10,.157])s.noise(t,.019,.31,794,4720,snap);
  walls(s,.027,.19);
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

const explosion=sound(.508,916)
  .noise(0,.071,1.35,243,3760,snap)
  .tone(0,.298,.99,181,48,{wave:hard,bend:16,decay:5.7})
  .noise(.003,.287,1.56,48,319,{decay:4.2})
  .noise(.018,.19,.91,214,1050)
  .tone(.057,.253,.5,90,51,{wave:torn});
for(const at of [.068,.094,.139,.223,.326])explosion.noise(at,.05,.28,440,2310);
walls(explosion,.056,.26);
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
