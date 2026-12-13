import {overhead,overheadGrip} from '../js/data/lotus-poses.js';
import {drawStudy} from './phase-265/lineup.js';

// Whole native pixels below the settled pose. The shoulders travel
// independently of the chest. The belt, hips and boots never move.
// Curl selects a drawing of the free locks, flex opens the elbows.
function pose(chest,far,near,head,curl=0,flex=0){
  return {chest,far,near,head,curl,flex};
}
const rest=pose(0,0,0,0);
const enter=pose(0,1,1,0,-1);
const reactions={
  // Impact, deepest compression, recovery, follow-through, rest,
  // entry without a shot and entry on the first frame of a shot.
  D:[pose(1,1,2,1,-1,1),pose(1,1,1,1),pose(0,0,0,1,1),pose(0,0,0,0,1),
     rest,enter,pose(1,1,2,0,-1,1)],
  // A small pulse. Keep the hair quiet at the shortest repeat interval.
  M:[pose(1,1,1,0),pose(1,0,1,1),pose(0,0,1,0),rest,
     rest,pose(0,1,1,0),pose(1,1,1,0,-1)],
  S:[pose(1,2,3,1,-1,1),pose(2,3,3,3,-1,1),pose(1,1,2,2,1,1),pose(0,0,1,1,1),
     rest,enter,pose(1,1,2,1,-1,1)],
  E:[pose(1,2,2,1,-1),pose(2,2,2,2,-1),pose(1,1,2,2),pose(1,0,1,1,1),
     rest,enter,pose(1,1,2,1,-1)],
};

export function overheadPose(body,front,category,frame,anchor){
  const travel=overhead.grips[category].kick[frame];
  const motion={...reactions[category][frame],travel};
  const [x,y]=drawStudy(body,front,category,motion);
  const [dx,dy]=overheadGrip(category,frame);
  if(x!==anchor+dx || y!==dy)throw Error('Pose registration differs for '+category+' frame '+frame);
}
