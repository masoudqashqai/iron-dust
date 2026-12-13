import {sound,tau} from './synth.mjs';

// Common materials. The housing has inharmonic modes that die away from
// the top down. The pulse has a bright FM attack and a round, warm tail.
function plate(s,at,hz,level,length=.1) {
  s.noise(at,.018,level,720,5100);
  for (const [ratio,amp,decay] of [[1,.66,5],[1.61,.39,6],[2.72,.23,8],[4.09,.12,11]]) {
    s.tone(at,length,amp*level,hz*ratio,hz*ratio*.993,{decay,phase:s.random()*tau});
  }
}
function pulse(s,at,length,level,hz,end=hz,attack=.002) {
  s.tone(at,length,level,hz,end,{attack,decay:3.8,bend:2,
    wave:(p,t)=>Math.sin(p+1.65*Math.exp(-32*t)*Math.sin(2.013*p))+.19*Math.sin(2*p)});
}
function thud(s,at,hz,level,length) {
  s.noise(at,length,level*.87,60,hz*4.2,{decay:6});
  s.tone(at,length,level*.72,hz*2.7,hz,{bend:9,decay:4});
}
function latch(s,at,hz,level) {
  plate(s,at,hz,level,.056);
  s.noise(at+.006,.032,level*.62,330,2180);
  plate(s,at+.019,hz*.57,level*.56,.049);
}

// ID's heel seats a metal plate, then a smaller locking pin. Lotus has
// a cushioned sole with a short toe scuff. Vary timing as well as pitch.
function step(heavy,variant,landing=false) {
  const s=sound((heavy ? .149 : .103)+(landing ? .098 : 0),711+variant);
  const pitch=[1,.94,1.05][variant]*(landing ? .79 : 1);
  const toe=[.026,.018,.032][variant];
  if (heavy) {
    thud(s,0,108*pitch,.84,.127);
    plate(s,.002,425*pitch,.43,.139);
    latch(s,toe,1023*pitch,.19);
    s.noise(toe,.079,.24,310,1600,{attack:.007});
  } else {
    s.noise(0,.053,.87,390,3100);
    thud(s,.003,158*pitch,.64,.084);
    s.noise(toe,.065,.51,680,4030,{attack:.005});
    plate(s,toe,726*pitch,.12,.064);
  }
  if (landing) {
    const at=heavy ? .044 : .033;
    thud(s,at,heavy ? 69 : 108,.69,heavy ? .2 : .15);
    plate(s,at,heavy ? 294 : 612,heavy ? .43 : .19,.15);
    s.noise(at+.011,.136,.4,530,3200,{attack:.009});
  }
  return s.data;
}

function lift(heavy,drop) {
  const s=sound(heavy ? .218 : .161,drop ? 309 : 313);
  if (heavy) {
    latch(s,0,552,.45);
    thud(s,.004,drop ? 138 : 81,drop ? .29 : .69,.142);
    pulse(s,.018,.177,.23,drop ? 532 : 127,drop ? 115 : 486,.013);
  } else {
    s.noise(0,.037,.66,370,2480);
    pulse(s,.009,.143,.16,drop ? 635 : 261,drop ? 218 : 778,.009);
  }
  s.noise(.007,heavy ? .209 : .15,.46,390,drop ? 1800 : 3300,{attack:.021,decay:3});
  return s.data;
}

function slide(heavy) {
  const duration=heavy ? .414 : .316;
  const s=sound(duration,heavy ? 910 : 825);
  thud(s,0,heavy ? 81 : 155,.68,.118);
  s.noise(0,duration,.58,heavy ? 155 : 550,heavy ? 1990 : 3200,{decay:2.4,attack:.009});
  // A slowing train of irregular contacts breaks up the friction noise.
  for (let t=.008;t<duration-.042;t+=.011+s.random()*.013+.036*t) {
    const weight=(1-t/duration)*(.36+.48*s.random());
    s.noise(t,.039,weight,1150,4150);
    if (heavy) plate(s,t,738-850*t,.34*weight,.041);
  }
  return s.data;
}

function damage(heavy,death) {
  const s=sound(death ? .91 : .2,heavy ? 202 : 307);
  thud(s,0,heavy ? 72 : 113,.83,.188);
  s.noise(.003,.128,.86,140,3920);
  if (heavy) {
    plate(s,.001,358,.57,.188);
    plate(s,.048,546,.35,.135);
    s.tone(.012,.183,.36,176,49,{wave:'tri',decay:2});
  } else {
    // Two short, detuned electrical arcs from the cybernetic arm.
    pulse(s,.004,.137,.42,723,171);
    pulse(s,.033,.146,.26,649,142);
    s.noise(.045,.088,.48,1310,4900);
  }
  if (death) {
    // Power failure, knee contact, collapse and the last arcing sparks.
    s.tone(.062,.532,.35,heavy ? 254 : 494,46,{bend:1,decay:2,
      wave:(p,t)=>Math.tanh(2*Math.sin(p)+.66*Math.sin(3.08*p))*(.64+.36*Math.cos(tau*24*t))});
    thud(s,.38,115,.51,.165);
    if (heavy) plate(s,.386,331,.39,.148);
    thud(s,.59,heavy ? 61 : 84,.73,.302);
    s.noise(.595,.238,.48,240,2350);
    for (const t of [.616,.638,.701,.775]) {
      s.noise(t,.034,.32,2100,5900);
      pulse(s,t,.048,.12,750+640*s.random(),246);
    }
  }
  return s.data;
}

function reboot(heavy) {
  const s=sound(.36,heavy ? 344 : 741);
  s.noise(0,.299,.36,515,4170,{attack:.046,decay:2});
  pulse(s,0,.284,.32,heavy ? 92 : 161,heavy ? 550 : 881,.024);
  for (let i=0;i<4;i++) plate(s,.034+i*.049,330+i*171,.16,.092);
  latch(s,.222,heavy ? 564 : 982,.38);
  pulse(s,.23,.128,.32,heavy ? 220 : 440);
  return s.data;
}

// Compact switches and passes of the same relay in opposite directions.
function control(length,hz,from,to,delay=.008) {
  const s=sound(length,hz);
  latch(s,0,hz,.46);
  pulse(s,delay,length-delay,.35,from,to);
  return s.data;
}
function recovery(life) {
  const s=sound(life ? .407 : .241,480);
  s.noise(0,.14,.29,642,3380,{attack:.013});
  pulse(s,0,.123,.36,life ? 220 : 330,440);
  pulse(s,.059,.18,.46,life ? 659 : 554);
  if (life) {
    pulse(s,.123,.282,.37,880);
    pulse(s,.123,.239,.31,440);
  }
  return s.data;
}
function equipment(upgrade) {
  const s=sound(upgrade ? .318 : .19,433);
  latch(s,0,605,.51);
  s.noise(.015,.083,.44,472,3208,{attack:.016});
  plate(s,.052,369,.48,.12);
  pulse(s,.053,.133,.28,134,upgrade ? 554 : 330);
  if (upgrade) {
    latch(s,.106,812,.32);
    pulse(s,.108,.208,.38,659);
  }
  return s.data;
}

// The same wing catch opens into a broader stack of ringing steel at
// each rank. All harmonics bloom together, leaving room for gunfire.
function crown(tier) {
  const length=.28+.101*tier;
  const s=sound(length,432+tier);
  latch(s,0,829,.49);
  s.noise(.012,length*.67,.46,460,3270,{attack:.042,decay:3});
  const root=[0,294,330,392][tier];
  pulse(s,.017,.127,.21,root*.5,root*2,.011);
  thud(s,.062,126-19*tier,.34+tier*.093,length*.64);
  plate(s,.067,root*2,.25,length-.072);
  pulse(s,.066,length-.067,.35,root);
  pulse(s,.073,length-.074,.29,root*1.5);
  if (tier>=2) {
    pulse(s,.081,length-.082,.24,root*2);
    s.tone(.065,.306,.23,root*.51,root*.5,{wave:'tri'});
  }
  if (tier===3) {
    s.noise(.092,.391,.46,110,832,{attack:.024});
    for (let i=0;i<5;i++) plate(s,.105+.027*i,736+140*i,.139,.174);
    pulse(s,.089,.42,.18,root*3);
  }
  return s.data;
}
function gameOver() {
  const s=sound(.74,42);
  latch(s,0,651,.41);
  pulse(s,.005,.432,.44,294,73);
  pulse(s,.011,.445,.28,440,110);
  s.noise(.043,.59,.28,145,1920,{attack:.043,decay:2.8});
  thud(s,.296,62,.68,.433);
  plate(s,.301,216,.34,.411);
  return s.data;
}

export const feedback={
  health:recovery(false), life:recovery(true),
  pickup:equipment(false), upgrade:equipment(true),
  golden:crown(1), crimson:crown(2), inferno:crown(3),
  nav:control(.072,935,320,253), select:control(.141,766,201,415),
  confirm:control(.159,604,330,660,.034), back:control(.116,560,395,137),
  pause:control(.195,443,440,99), resume:control(.174,576,110,441),
  switch:control(.105,774,162,94,.032), notice:control(.157,1045,440,443),
  'game-over':gameOver(),
};
for (const [prefix,heavy] of [['id',true],['bl',false]]) {
  feedback[prefix+'-step']=[0,1,2].map(n=>step(heavy,n));
  feedback[prefix+'-land']=step(heavy,0,true);
  feedback[prefix+'-jump']=lift(heavy,false);
  feedback[prefix+'-drop']=lift(heavy,true);
  feedback[prefix+'-slide']=slide(heavy);
  feedback[prefix+'-hurt']=damage(heavy,false);
  feedback[prefix+'-death']=damage(heavy,true);
  feedback[prefix+'-respawn']=reboot(heavy);
}
