import { Vector3 } from "three";

const shots = [
  { at: 0, camera: [0,.15,10.2], target: [0,0,0], core: .4, spread: 0, network: 0, unified: 0 },
  { at: .1, camera: [.65,.3,9.1], target: [0,0,0], core: 1, spread: 0, network: 0, unified: 0 },
  { at: .3, camera: [1.8,.85,10.2], target: [.2,.12,0], core: 1, spread: 1, network: .15, unified: 0 },
  { at: .5, camera: [2.1,.4,11.2], target: [0,0,-.2], core: 1, spread: 1, network: 1, unified: 0 },
  { at: .66, camera: [-1.8,-.85,10.5], target: [0,0,0], core: 1, spread: .75, network: 1, unified: .35 },
  { at: .82, camera: [-1.1,-.3,9.4], target: [0,0,0], core: 1, spread: 0, network: .35, unified: 1 },
  { at: 1, camera: [-.35,.1,11.8], target: [0,0,0], core: .15, spread: 0, network: 0, unified: .2 },
];

export function sampleCinematicTimeline(progress: number, camera: Vector3, target: Vector3) {
  const p = Math.max(0, Math.min(1, progress));
  let i = 0;
  while (i < shots.length-2 && p > shots[i+1].at) i++;
  const a = shots[i], b = shots[i+1];
  const t = (p-a.at)/(b.at-a.at);
  const blend = t*t*(3-2*t);
  const mix = (x: number, y: number) => x+(y-x)*blend;
  for (let axis=0;axis<3;axis++) {
    camera.setComponent(axis,mix(a.camera[axis],b.camera[axis]));
    target.setComponent(axis,mix(a.target[axis],b.target[axis]));
  }
  return { core: mix(a.core,b.core), spread: mix(a.spread,b.spread),
    network: mix(a.network,b.network), unified: mix(a.unified,b.unified) };
}
