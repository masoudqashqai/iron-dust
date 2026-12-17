// Gain is relative to each peak-normalized take. Limits apply per cue and
// player. Larger priorities can displace less important voices at capacity.
const cue = (gain,priority,limit=1) => ({gain,priority,limit});
export const voiceLimit=20;
export function upgradeCue(id) {
  if (id==='heavy-shotgun' || id==='sawed-off') return 'slam';
  return id==='rail' ? 'charge' : 'boost';
}
export const sounds={
  gatling:cue(.33,4,2), rotor:cue(.095,4), 'spin-down':cue(.14,2),
  hmg:cue(.50,4,2), 'heavy-shotgun':cue(.57,4), rocket:cue(.46,4),
  magnum:cue(.46,4,2), smg:cue(.33,4,2), 'sawed-off':cue(.59,4), rail:cue(.51,4),
  boost:cue(.094,1), slam:cue(.22,1), charge:cue(.14,2),

  impact:cue(.16,1,2), 'heavy-hit':cue(.24,2,2), metal:cue(.16,1,2),
  armor:cue(.22,2,2), scatter:cue(.26,2), electric:cue(.25,2,2),
  pierce:cue(.30,3,2), explosion:cue(.45,5,2), destroy:cue(.32,3,2),

  health:cue(.32,4), life:cue(.34,4), pickup:cue(.29,3), upgrade:cue(.34,4),
  golden:cue(.37,5), crimson:cue(.41,5), inferno:cue(.45,5),
  nav:cue(.11,1), select:cue(.21,3), confirm:cue(.23,3), back:cue(.18,3),
  pause:cue(.21,4), resume:cue(.21,4), switch:cue(.19,3), notice:cue(.2,3),
  'game-over':cue(.44,6),
};
for (const hero of ['id','bl']) {
  const weight=hero==='id' ? 1 : .84;
  for (const [event,level] of Object.entries({step:.14,land:.26,jump:.22,slide:.24,drop:.17})) {
    sounds[hero+'-'+event]=cue(weight*level,event==='step' ? 1 : 2);
  }
  sounds[hero+'-hurt']=cue(.47,6);
  sounds[hero+'-death']=cue(.55,6);
  sounds[hero+'-respawn']=cue(.41,5);
}
