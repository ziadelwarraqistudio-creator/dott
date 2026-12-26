import * as THREE from "three";

export const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x-a)/(b-a)));
  return t*t*(3-2*t);
};

export function makeGlassLayers() {
  const group = new THREE.Group();
  const layers: THREE.Group[] = [];
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xbfc1c5, metalness: .28, roughness: .15, transparent: true,
    opacity: .13, side: THREE.DoubleSide, depthWrite: false,
  });
  const edge = new THREE.LineBasicMaterial({ color: 0xbfc1c5, transparent: true, opacity: .48, depthWrite: false });
  for (let i=0;i<3;i++) {
    const layer = new THREE.Group();
    const radius = 1.42+i*.21;
    const surface = new THREE.Mesh(new THREE.RingGeometry(radius, radius+.13, 96), glass);
    layer.add(surface);
    for (const r of [radius, radius+.13]) {
      const points = Array.from({length: 97}, (_,n) => new THREE.Vector3(r*Math.cos(n/96*Math.PI*2),r*Math.sin(n/96*Math.PI*2),0));
      layer.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),edge));
    }
    layers.push(layer); group.add(layer);
  }
  return { group, layers, glass, edge };
}

function panelDrawing(index: number, name: string, rtl: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 290;
  const ctx = canvas.getContext("2d")!;
  ctx.strokeStyle = "rgba(224,224,228,.78)";
  ctx.fillStyle = "rgba(232,232,235,.9)";
  ctx.lineWidth = 3;
  const line = (points: number[][]) => {
    ctx.beginPath(); points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y)); ctx.stroke();
  };
  if (index === 0) {
    ctx.strokeRect(148,38,215,120); line([[148,65],[363,65]]);
    for (let i=0;i<3;i++) { ctx.beginPath(); ctx.arc(164+i*15,51,3,0,Math.PI*2); ctx.fill(); }
    line([[204,91],[183,109],[204,127]]); line([[307,91],[328,109],[307,127]]);
    line([[267,82],[242,139]]);
  } else if (index === 1) {
    for (let i=0;i<3;i++) {
      const y=38+i*43; ctx.strokeRect(151,y,210,32);
      line([[170,y+16],[184,y+16]]); line([[309,y+16],[340,y+16]]);
    }
  } else if (index === 2) {
    for (let i=0;i<3;i++) {
      ctx.beginPath(); ctx.ellipse(256,49+i*42,88,19,0,0,Math.PI*2); ctx.stroke();
    }
    line([[168,49],[168,133]]); line([[344,49],[344,133]]);
  } else {
    const pts = [[256,38],[167,125],[345,125],[256,99]];
    pts.slice(0,3).forEach(([x,y]) => line([[x,y],pts[3]]));
    pts.forEach(([x,y]) => { ctx.beginPath(); ctx.arc(x,y,13,0,Math.PI*2); ctx.stroke(); });
  }
  line([[26,194],[486,194]]);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  function drawLabel() {
    ctx!.clearRect(0, 204, 512, 86);
    ctx!.font = rtl ? "500 31px 'Dott Arabic', Arial" : "500 31px monospace";
    ctx!.direction = rtl ? "rtl" : "ltr";
    ctx!.textAlign = rtl ? "right" : "left";
    ctx!.fillText(name, rtl ? 486 : 26, 247);
    texture.needsUpdate = true;
  }
  drawLabel();
  if (rtl && document.fonts) void document.fonts.load("500 31px 'Dott Arabic'", name).then(drawLabel).catch(() => {});
  return texture;
}

export function makeArchitecture(names: readonly string[], rtl: boolean) {
  const group = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xc8c8ca, metalness: .15, roughness: .18, transparent: true,
    opacity: .055, side: THREE.DoubleSide, depthWrite: false,
  });
  const border = new THREE.LineBasicMaterial({ color: 0xc5c5c8, transparent: true, opacity: .52, depthWrite: false });
  const textures: THREE.CanvasTexture[] = [];
  const panels = names.map((_,i) => {
    const panel = new THREE.Group();
    const w=1.48, h=.84, r=.06;
    const shape = new THREE.Shape();
    shape.moveTo(-w/2+r,-h/2); shape.lineTo(w/2-r,-h/2);
    shape.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);
    shape.lineTo(w/2,h/2-r); shape.quadraticCurveTo(w/2,h/2,w/2-r,h/2);
    shape.lineTo(-w/2+r,h/2); shape.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);
    shape.lineTo(-w/2,-h/2+r); shape.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);
    panel.add(new THREE.Mesh(new THREE.ShapeGeometry(shape),glass));
    const points = shape.getPoints(12).map((p) => new THREE.Vector3(p.x,p.y,.008));
    panel.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),border));
    const texture = panelDrawing(i, names[i], rtl); textures.push(texture);
    const ink = new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const drawing = new THREE.Mesh(new THREE.PlaneGeometry(w*.92,h*.92),ink);
    drawing.position.z = .012; panel.add(drawing);
    const back = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),border);
    back.position.z = -.045; panel.add(back);
    const seams: THREE.Vector3[] = [];
    for (const [x,y] of [[-w/2+r,-h/2],[w/2-r,-h/2],[-w/2+r,h/2],[w/2-r,h/2]]) {
      seams.push(new THREE.Vector3(x,y,.008),new THREE.Vector3(x,y,-.045));
    }
    panel.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seams),border));
    group.add(panel);
    return panel;
  });
  const positions = [
    new THREE.Vector3(-2.05,1.42,-.7), new THREE.Vector3(2.05,1.42,-1),
    new THREE.Vector3(-2.05,-1.36,-.9), new THREE.Vector3(2.05,-1.36,-.6),
  ];
  const connectionGeometry = new THREE.BufferGeometry();
  const connectionPositions = new THREE.BufferAttribute(new Float32Array(4*6),3).setUsage(THREE.DynamicDrawUsage);
  connectionGeometry.setAttribute("position",connectionPositions);
  const connectionMaterial = new THREE.LineBasicMaterial({ color: 0xc4c4c8, transparent: true, opacity: 0, depthWrite: false });
  const connections = new THREE.LineSegments(connectionGeometry,connectionMaterial);
  connections.frustumCulled = false; group.add(connections);
  const pulseGeometry = new THREE.SphereGeometry(.025,8,6);
  const pulseMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
  const pulses = panels.map(() => {
    const pulse = new THREE.Mesh(pulseGeometry,pulseMaterial);
    group.add(pulse); return pulse;
  });
  const start = new THREE.Vector3(), end = new THREE.Vector3();
  function update(spread: number, connected: number, time: number) {
    panels.forEach((panel,i) => {
      const target = positions[i];
      panel.position.set(target.x*(.28+.72*spread),target.y*(.3+.7*spread),target.z-1.1*(1-spread));
      panel.position.y += Math.sin(time*.55+i*1.8)*.035;
      panel.rotation.set(.48 + .07*Math.sin(time*.4+i), (i%2 ? -.5 : .5)*spread, (i%2 ? -.08 : .08)*spread);
      panel.scale.setScalar(.72+.28*spread);
      panel.visible = spread > .015;
      end.copy(panel.position);
      start.copy(end).normalize().multiplyScalar(1.2);
      connectionPositions.setXYZ(i*2,start.x,start.y,start.z);
      connectionPositions.setXYZ(i*2+1,end.x,end.y,end.z);
      pulses[i].position.copy(start).lerp(end,(time*.2+i*.23)%1);
    });
    connectionPositions.needsUpdate = true;
    connectionMaterial.opacity = .32*connected;
    pulseMaterial.opacity = connected;
    connections.visible = connected > .01;
    pulses.forEach((pulse) => { pulse.visible = connected > .01; });
    glass.opacity = .055*spread;
    border.opacity = .48*spread;
    panels.forEach((panel) => {
      const drawing = panel.children[2] as THREE.Mesh<THREE.PlaneGeometry,THREE.MeshBasicMaterial>;
      drawing.material.opacity = .85*spread;
    });
  }
  return { group, panels, textures, update };
}

export function makeNetwork(count: number) {
  let seed = 9137;
  const random = () => { seed = seed*16807%2147483647; return (seed-1)/2147483646; };
  const base = Array.from({length:count}, () => {
    const a = random()*Math.PI*2, r = 1.25+random()*2.1;
    return new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*r*.72,(random()-.5)*3);
  });
  const positions = base.map((p) => p.clone());
  const sizes = base.map(() => .55+random()*.8);
  const nodes = new THREE.InstancedMesh(
    new THREE.SphereGeometry(.022,8,6),
    new THREE.MeshBasicMaterial({ color: 0xe0e0e2, transparent: true, opacity: .7 }),
    count,
  );
  nodes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const maxEdges = count*3;
  const lineGeometry = new THREE.BufferGeometry();
  const linePos = new THREE.BufferAttribute(new Float32Array(maxEdges*6),3).setUsage(THREE.DynamicDrawUsage);
  lineGeometry.setAttribute("position",linePos);
  const lines = new THREE.LineSegments(lineGeometry,new THREE.LineBasicMaterial({
    color: 0xaeb0b4, transparent: true, opacity: .25, depthWrite: false,
  }));
  lines.frustumCulled = false;
  const pulses = new THREE.InstancedMesh(
    new THREE.SphereGeometry(.034,8,6), new THREE.MeshBasicMaterial({ color: 0xffffff }), 4,
  );
  pulses.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const group = new THREE.Group(); group.add(nodes,lines,pulses);
  const matrix = new THREE.Matrix4(), temp = new THREE.Vector3();
  const edges: [number,number][] = [];
  let tick = 0;
  function update(active: number, time: number, pointer: THREE.Vector2, disperse = 0) {
    base.forEach((v,i) => {
      const a = time*.12+i*1.7;
      const pos = positions[i].copy(v).multiplyScalar(1+disperse*.28);
      pos.x += Math.sin(a)*.11; pos.y += Math.cos(a*.83)*.1;
      const distance = Math.hypot(pos.x-pointer.x*2,pos.y-pointer.y*2);
      const push = Math.max(0,1-distance)*.12;
      pos.x += pointer.x*push; pos.y += pointer.y*push;
      matrix.makeScale(sizes[i],sizes[i],sizes[i]); matrix.setPosition(pos);
      nodes.setMatrixAt(i,matrix);
    });
    nodes.instanceMatrix.needsUpdate = true;
    if (tick++%2 === 0) {
      edges.length = 0;
      for (let i=0;i<count && edges.length<maxEdges;i++) for (let j=i+1;j<count && edges.length<maxEdges;j++) {
        if (positions[i].distanceToSquared(positions[j]) < .88**2) {
          const n = edges.length*2;
          linePos.setXYZ(n,positions[i].x,positions[i].y,positions[i].z);
          linePos.setXYZ(n+1,positions[j].x,positions[j].y,positions[j].z);
          edges.push([i,j]);
        }
      }
      linePos.needsUpdate = true;
      lineGeometry.setDrawRange(0,edges.length*2);
    }
    (lines.material as THREE.LineBasicMaterial).opacity = .28*active;
    lines.visible = active > .01;
    pulses.visible = active > .25 && edges.length > 0;
    for (let i=0;i<4;i++) {
      if (!edges.length) break;
      const [a,b] = edges[(i*13+3)%edges.length];
      temp.copy(positions[a]).lerp(positions[b],(time*.24+i*.27)%1);
      matrix.makeScale(active,active,active); matrix.setPosition(temp); pulses.setMatrixAt(i,matrix);
    }
    pulses.instanceMatrix.needsUpdate = true;
    (nodes.material as THREE.MeshBasicMaterial).opacity = .36+.36*active;
    nodes.frustumCulled = pulses.frustumCulled = false;
  }
  return { group, update, dispose: () => { nodes.dispose(); pulses.dispose(); } };
}


