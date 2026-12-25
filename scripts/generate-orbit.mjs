import { writeFileSync } from 'node:fs';

// Project a lit, dotted surface into a compact, resolution-independent SVG.
function rotate(x, y, z) {
  let c = Math.cos(0.72), s = Math.sin(0.72);
  [y, z] = [y*c-z*s, y*s+z*c];
  c = Math.cos(-0.43); s = Math.sin(-0.43);
  [x, z] = [x*c+z*s, -x*s+z*c];
  c = Math.cos(-0.47); s = Math.sin(-0.47);
  return [x*c-y*s, x*s+y*c, z];
}
function surface(u, v) {
  const radius = 173 + 17*Math.sin(3*u+0.4);
  const tube = 60 + 9*Math.cos(2*u-0.5);
  const twist = v + 1.1*Math.sin(2*u);
  return rotate((radius+tube*Math.cos(twist))*Math.cos(u),
    (radius+tube*Math.cos(twist))*Math.sin(u),
    tube*0.82*Math.sin(twist)+13*Math.sin(2*u));
}
const bins = Array.from({length: 12}, () => []);
for (let i = 0; i < 285; i++) {
  const u = 2*Math.PI*i/285;
  for (let j = 0; j < 45; j++) {
    const v = 2*Math.PI*(j+(i%2)*0.5)/45;
    const [x,y,z] = surface(u,v), a = surface(u+0.001,v), b = surface(u,v+0.001);
    const p = a.map((t,k) => t-[x,y,z][k]), q = b.map((t,k) => t-[x,y,z][k]);
    const n = [p[1]*q[2]-p[2]*q[1], p[2]*q[0]-p[0]*q[2], p[0]*q[1]-p[1]*q[0]];
    const length = Math.hypot(...n) || 1;
    const light = Math.abs((-0.42*n[0]-0.55*n[1]+0.72*n[2])/length);
    const brightness = Math.max(0, Math.min(11, Math.floor((0.14+0.72*light**1.8+0.14*(z+110)/220)*11)));
    const perspective = 650/(650-z);
    const sx = 310+x*perspective*1.08, sy = 295+y*perspective*1.08;
    bins[brightness].push(`M${sx.toFixed(1)} ${sy.toFixed(1)}h${(0.64+brightness*0.034).toFixed(1)}`);
  }
}
const paths = bins.map((dots,i) => {
  const gray = 47+i*18;
  return `<path d="${dots.join(' ')}" stroke="rgb(${gray},${gray},${gray})" stroke-width="1.35" stroke-linecap="round"/>`;
});
writeFileSync(new URL('../public/orbital-mesh.svg', import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 590" fill="none">${paths.join('')}</svg>`);
