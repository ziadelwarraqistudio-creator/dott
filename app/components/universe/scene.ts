import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import outline from "./symbol.json";

type Orbit = { group: THREE.Group; marker: THREE.Mesh; trail: THREE.Line; rx: number; ry: number; speed: number; phase: number };
type Floater = { group: THREE.Group; base: THREE.Vector3; phase: number };

export function createEnvironment(renderer: THREE.WebGLRenderer) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024; canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#151515"; ctx.fillRect(0, 0, 1024, 512);
  // Neutral studio strips reflected in the metal.
  for (const [x,y,w,h,brightness,blur] of [
    [80,65,210,34,245,18], [365,95,90,185,200,12], [680,120,260,20,255,12],
    [760,260,120,70,130,24], [40,335,310,18,195,16], [490,360,180,45,75,22],
  ]) {
    ctx.save();
    ctx.shadowColor = `rgb(${brightness},${brightness},${brightness})`;
    ctx.shadowBlur = blur;
    ctx.fillStyle = ctx.shadowColor;
    ctx.fillRect(x,y,w,h);
    ctx.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromEquirectangular(texture);
  texture.dispose(); pmrem.dispose();
  return target;
}

export function makeLogo(material: THREE.Material) {
  const shape = new THREE.Shape();
  shape.moveTo(outline[0][0], outline[0][1]);
  shape.lineTo(outline[1][0], outline[1][1]);
  // Smooth the traced outer curve while preserving the angular cutout.
  const curve = new THREE.CatmullRomCurve3(outline.slice(1,15).map(([x,y]) => new THREE.Vector3(x,y,0)));
  curve.getPoints(64).slice(1).forEach((p) => shape.lineTo(p.x,p.y));
  outline.slice(15).forEach(([x,y]) => shape.lineTo(x,y));
  shape.closePath();
  const raw = new THREE.ExtrudeGeometry(shape, {
    depth: .3, bevelEnabled: true, bevelThickness: .045, bevelSize: .025, bevelSegments: 5, steps: 1,
  });
  raw.translate(0,0,-.15);
  const geometry = toCreasedNormals(raw, Math.PI/3);
  const positions = geometry.getAttribute("position");
  const normals = geometry.getAttribute("normal");
  // Keep the broad faces planar while retaining smooth bevel normals.
  for (let i=0;i<positions.count;i++) {
    const z = positions.getZ(i);
    if (z > .1949) normals.setXYZ(i,0,0,1);
    else if (z < -.1949) normals.setXYZ(i,0,0,-1);
  }
  normals.needsUpdate = true;
  return new THREE.Mesh(geometry, material);
}

export function makeChrome() {
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xc8cbd0, metalness: 1, roughness: .15, envMapIntensity: 1.8,
  });
  // A broad studio reflection gives the flat face a readable chrome finish.
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLogoPosition;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLogoPosition = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLogoPosition;")
      .replace("#include <opaque_fragment>", `
        float sweep = vLogoPosition.y + .52 * vLogoPosition.x + .16 * normalize(vViewPosition).x;
        float strip = smoothstep(-.72, -.40, sweep) - smoothstep(-.10, .18, sweep);
        float edgeLight = smoothstep(.10, .22, sweep) - smoothstep(.27, .48, sweep);
        outgoingLight = outgoingLight * (.48 + 1.25 * strip + .35 * edgeLight)
          + vec3(.075 * strip + .025 * edgeLight);
        #include <opaque_fragment>
      `);
  };
  material.customProgramCacheKey = () => "dott-studio-chrome";
  return material;
}

export function makeOrbit(rx: number, ry: number, rotation: [number,number,number], speed: number, phase: number): Orbit {
  const group = new THREE.Group();
  group.rotation.set(...rotation);
  const vertices: number[] = [], colors: number[] = [];
  for (let i=0;i<=256;i++) {
    const a = i/256*Math.PI*2;
    vertices.push(rx*Math.cos(a), ry*Math.sin(a), 0);
    const v = .035 + .19 * Math.pow(Math.max(0,Math.cos(a-1.1)), 12);
    colors.push(v,v,v);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors,3));
  group.add(new THREE.Line(geometry, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .85 })));
  const marker = new THREE.Mesh(new THREE.SphereGeometry(.028, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  group.add(marker);
  const trailGeometry = new THREE.BufferGeometry();
  trailGeometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(25*3),3));
  const trailColors = new Float32Array(25*3);
  for (let i=0;i<25;i++) trailColors.fill(.015 + .55*(i/24)**2, i*3, i*3+3);
  trailGeometry.setAttribute("color", new THREE.BufferAttribute(trailColors,3));
  const trail = new THREE.Line(trailGeometry, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .8 }));
  group.add(trail);
  return { group, marker, trail, rx, ry, speed, phase };
}

export function updateOrbit(orbit: Orbit, time: number) {
  const angle = orbit.phase + time*orbit.speed;
  orbit.marker.position.set(orbit.rx*Math.cos(angle), orbit.ry*Math.sin(angle), 0);
  const pos = orbit.trail.geometry.getAttribute("position");
  for (let i=0;i<25;i++) {
    const a = angle - Math.sign(orbit.speed)*(24-i)*.009;
    pos.setXYZ(i, orbit.rx*Math.cos(a), orbit.ry*Math.sin(a), 0);
  }
  pos.needsUpdate = true;
  orbit.trail.geometry.computeBoundingSphere();
}

export function makeParticles(count: number) {
  let seed = 42;
  const random = () => { seed = (seed*16807)%2147483647; return (seed-1)/2147483646; };
  const positions = new Float32Array(count*3), colors = new Float32Array(count*3);
  for (let i=0;i<count;i++) {
    positions[i*3] = (random()-.5)*12;
    positions[i*3+1] = (random()-.5)*9;
    positions[i*3+2] = -random()*6-1;
    const c = .025 + random()**3*.32;
    colors.fill(c, i*3, i*3+3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions,3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors,3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ size: .022, vertexColors: true, transparent: true, opacity: .72, depthWrite: false }));
}

export function makeFloaters(material: THREE.Material): Floater[] {
  const rod = (group: THREE.Group, a: number[], b: number[], radius = .022) => {
    const start = new THREE.Vector3(a[0],a[1],a[2]), end = new THREE.Vector3(b[0],b[1],b[2]);
    const direction = end.clone().sub(start);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,direction.length(),8), material);
    mesh.position.copy(start).addScaledVector(direction,.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
    group.add(mesh);
  };
  const code = new THREE.Group();
  rod(code,[-.13,.23,0],[-.4,0,0]); rod(code,[-.4,0,0],[-.13,-.23,0]);
  rod(code,[.13,.23,0],[.4,0,0]); rod(code,[.4,0,0],[.13,-.23,0]);
  rod(code,[.08,.29,0],[-.08,-.29,0]);
  const browser = new THREE.Group();
  const corners = [[-.38,-.26,0],[.38,-.26,0],[.38,.26,0],[-.38,.26,0]];
  corners.forEach((a,i) => rod(browser,a,corners[(i+1)%4],.014));
  rod(browser,[-.38,.13,0],[.38,.13,0],.012);
  for (let i=0;i<3;i++) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(.024,8,6),material);
    dot.position.set(-.27+i*.09,.195,0); browser.add(dot);
  }
  const database = new THREE.Group();
  for (let i=0;i<3;i++) {
    const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(.26,.26,.12,28), material);
    cylinder.position.y = (i-1)*.17;
    database.add(cylinder);
  }
  const nodes = new THREE.Group();
  const cloudPath = new THREE.CatmullRomCurve3([
    [-.35,-.19],[-.44,-.07],[-.4,.08],[-.26,.15],[-.13,.31],
    [.04,.34],[.2,.23],[.28,.14],[.4,.09],[.43,-.06],[.32,-.19],[0,-.2],
  ].map(([x,y]) => new THREE.Vector3(x,y,0)), true);
  nodes.add(new THREE.Mesh(new THREE.TubeGeometry(cloudPath,64,.018,8,true),material));
  const positions = [[-.19,-.02,0],[.16,-.02,0],[0,.14,.02]];
  positions.forEach((p) => {
    const node = new THREE.Mesh(new THREE.IcosahedronGeometry(.043,1),material);
    node.position.set(p[0],p[1],p[2]); nodes.add(node);
  });
  for (let i=0;i<3;i++) rod(nodes,positions[i],positions[(i+1)%3],.009);
  return [
    { group: code, base: new THREE.Vector3(-2.25,1.55,.2), phase: 0 },
    { group: browser, base: new THREE.Vector3(2.35,1.1,-.25), phase: 1.7 },
    { group: database, base: new THREE.Vector3(1.75,-1.9,.45), phase: 3.1 },
    { group: nodes, base: new THREE.Vector3(-2.05,-1.65,-.5), phase: 4.4 },
  ];
}

export function disposeScene(scene: THREE.Scene) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  scene.traverse((object) => {
    if (object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Points) {
      geometries.add(object.geometry);
      const list = Array.isArray(object.material) ? object.material : [object.material];
      list.forEach((material) => materials.add(material));
    }
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
}
