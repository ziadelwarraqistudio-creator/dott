import sharp from "sharp";
import { writeFileSync } from "node:fs";

// Trace the supplied mark's alpha silhouette for the extruded scene geometry.
const symbol = await sharp("public/dott-logo.png")
  .extract({ left: 2, top: 0, width: 362, height: 375 }).png().toBuffer();
await sharp(symbol).toFile("public/dott-symbol.png");
const { data, info } = await sharp(symbol).resize({ width: 250 }).ensureAlpha()
  .raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;
const filled = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y*w+x)*4+3] > 127;
const edges = new Map();
const key = (x,y) => `${x},${y}`;
function edge(x,y,a,b) {
  const k = key(x,y);
  if (!edges.has(k)) edges.set(k, []);
  edges.get(k).push([a,b]);
}
for (let y=0;y<h;y++) for (let x=0;x<w;x++) if (filled(x,y)) {
  if (!filled(x,y-1)) edge(x,y,x+1,y);
  if (!filled(x+1,y)) edge(x+1,y,x+1,y+1);
  if (!filled(x,y+1)) edge(x+1,y+1,x,y+1);
  if (!filled(x-1,y)) edge(x,y+1,x,y);
}
const loops = [];
while (edges.size) {
  const start = edges.keys().next().value;
  let current = start, loop = [];
  do {
    loop.push(current.split(",").map(Number));
    const choices = edges.get(current);
    if (!choices?.length) break;
    const next = choices.pop();
    if (!choices.length) edges.delete(current);
    current = key(...next);
  } while (current !== start);
  if (loop.length > 20) loops.push(loop);
}
loops.sort((a,b) => b.length-a.length);
function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const [ax,ay] = points[0], [bx,by] = points.at(-1);
  const dx = bx-ax, dy = by-ay, length = dx*dx+dy*dy;
  let max = 0, index = 0;
  for (let i=1;i<points.length-1;i++) {
    const [x,y] = points[i];
    const t = length ? Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/length)) : 0;
    const d = Math.hypot(x-ax-t*dx,y-ay-t*dy);
    if (d > max) { max = d; index = i; }
  }
  if (max <= tolerance) return [points[0], points.at(-1)];
  return [...simplify(points.slice(0,index+1),tolerance).slice(0,-1), ...simplify(points.slice(index),tolerance)];
}
const contour = loops[0];
const middle = Math.floor(contour.length/2);
const points = [...simplify(contour.slice(0,middle+1),1.35).slice(0,-1),
  ...simplify([...contour.slice(middle),contour[0]],1.35).slice(0,-1)];
writeFileSync("app/components/universe/symbol.json", JSON.stringify(points.map(([x,y]) =>
  [Number(((x-w/2)/h*2.05).toFixed(5)), Number(((h/2-y)/h*2.05).toFixed(5))])));
console.log(`Traced ${points.length} points from the supplied logo.`);
