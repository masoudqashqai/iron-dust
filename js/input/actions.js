// Both human and CPU presses arrive here before Fighter.update. Continuous
// movement, aim and trigger holds are read through input.down(player,action).
export function press(actor, action, input) {
  if (!actor.vitals.active || actor.preview) return;
  const p = actor.player;
  if (action==='jump' || action==='alternate') {
    // Preserve even a brief Down overlap, in either order, until simulation.
    actor.jumpPressed = actor.jumpPressed || input.down(p,'down');
  } else if (action==='down' && actor.jumpPressed===false &&
      (input.down(p,'jump') || input.down(p,'alternate'))) {
    actor.jumpPressed = true;
  } else if (action==='slide') actor.slidePressed = true;
  else if (action==='fire') actor.firePressed = true;
}
