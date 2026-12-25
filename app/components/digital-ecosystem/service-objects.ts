import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type Part = { object: THREE.Object3D; position: THREE.Vector3; delay: number };
export type ServiceObject = { group: THREE.Group; update: (time: number, focus: number) => void };

const ease = (n: number) => { const t = THREE.MathUtils.clamp(n, 0, 1); return t*t*(3-2*t); };

// Shared geometry and finishes keep the six models coherent and inexpensive to draw.
export function createServiceObjects() {
  const box = new THREE.BoxGeometry(1, 1, 1);
  const edgePieces: THREE.BufferGeometry[] = [];
  for (const a of [-.5,.5]) for (const b of [-.5,.5]) {
    edgePieces.push(box.clone().scale(1,.012,.012).translate(0,a,b));
    edgePieces.push(box.clone().scale(.012,1,.012).translate(a,0,b));
    edgePieces.push(box.clone().scale(.012,.012,1).translate(a,b,0));
  }
  const edges = mergeGeometries(edgePieces)!;
  edgePieces.forEach((geometry) => geometry.dispose());
  const sphere = new THREE.SphereGeometry(1, 14, 10);
  const metal = new THREE.MeshStandardMaterial({ color: 0xaeb1b7, metalness: .85, roughness: .26 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x292b30, metalness: .65, roughness: .3 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x9da1aa, metalness: .3, roughness: .2, transparent: true, opacity: .16, depthWrite: false });
  const light = new THREE.MeshStandardMaterial({ color: 0xd9dce1, emissive: 0x34363a, metalness: .5, roughness: .25 });
  const outline = new THREE.MeshBasicMaterial({ color: 0x858991 });
  const wire = new THREE.LineBasicMaterial({ color: 0x969aa2, transparent: true, opacity: .65 });

  function model(index: number): ServiceObject {
    const group = new THREE.Group();
    const parts: Part[] = [];
    const moving: THREE.Object3D[] = [];
    function add(object: THREE.Object3D, x: number, y: number, z: number, delay = 0) {
      object.position.set(x,y,z); group.add(object);
      parts.push({ object, position: object.position.clone(), delay });
      return object;
    }
    function slab(x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material, delay = 0, rim = false) {
      const item = new THREE.Group();
      const mesh = new THREE.Mesh(box, material); mesh.scale.set(w,h,d); item.add(mesh);
      if (rim) {
        const line = new THREE.Mesh(edges,outline); line.scale.set(w,h,d); item.add(line);
      }
      return add(item,x,y,z,delay);
    }
    function ball(x: number,y: number,z: number,r: number,delay = 0) {
      const mesh = new THREE.Mesh(sphere,light); mesh.scale.setScalar(r);
      return add(mesh,x,y,z,delay);
    }
    function line(a: number[], b: number[]) {
      const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a),new THREE.Vector3(...b)]);
      const object = new THREE.Line(geo,wire); group.add(object);
    }
    function windowFrame() {
      slab(0,0,0,1.65,1.08,.09,dark,0,true);
      slab(0,0,.055,1.57,1,.025,glass,.05,true);
      slab(0,.32,.09,1.48,.025,.025,metal,.1);
      for (let i=0;i<3;i++) ball(-.64+i*.1,.425,.1,.026,.12+i*.04);
    }
    if (index === 0) {
      windowFrame();
      slab(-.36,-.03,.105,.62,.37,.025,metal,.22);
      for (let i=0;i<3;i++) slab(.35,.1-i*.14,.11,.58-i*.06,.035,.025,light,.3+i*.07);
      const cursor = slab(-.08,-.27,.16,.075,.13,.035,light,.55); cursor.rotation.z = -.55; moving.push(cursor);
    } else if (index === 1) {
      windowFrame();
      slab(-.51,-.1,.11,.22,.65,.04,metal,.15);
      slab(.1,-.13,.10,.91,.59,.025,glass,.18,true);
      for (let i=0;i<5;i++) {
        const bar = slab(-.26+i*.18,-.35,.14,.095,.19+(i%3)*.11,.045,light,.2+i*.06);
        moving.push(bar);
      }
      slab(.61,.02,.12,.15,.39,.06,metal,.36);
    } else if (index === 2) {
      const coords = [[-.45,.25,-.08],[.35,.34,-.12],[-.2,-.35,.12],[.48,-.26,.15]];
      coords.forEach(([x,y,z],i) => slab(x,y,z,.43,.39,.34, i%2 ? metal : dark,i*.12,true));
      [[0,1],[0,2],[1,3],[2,3]].forEach(([a,b]) => line(coords[a],coords[b]));
      moving.push(ball(0,0,.25,.045,.4));
    } else if (index === 3) {
      slab(-.1,.06,-.14,1.45,.94,.045,glass,0,true);
      slab(.03,-.01,.03,1.45,.94,.045,dark,.1,true);
      slab(-.34,.11,.08,.54,.47,.03,metal,.2);
      for (let i=0;i<3;i++) slab(.33,.25-i*.16,.09,.49,.045,.03,light,.26+i*.06);
      slab(-.2,-.32,.09,.74,.1,.035,glass,.45,true);
      slab(.5,-.32,.09,.22,.1,.035,metal,.5);
    } else if (index === 4) {
      slab(0,-.48,0,1.5,.09,.75,metal,0,true);
      slab(0,.02,-.28,1.48,.95,.055,dark,.06,true);
      slab(0,.49,0,1.55,.075,.68,metal,.12,true);
      for (let i=0;i<3;i++) {
        const x = -.49+i*.49;
        slab(x,-.32,.04,.39,.13,.47,glass,.2+i*.1,true);
        const product = new THREE.Mesh(i===1 ? new THREE.OctahedronGeometry(.19) : new THREE.IcosahedronGeometry(.18,1),metal);
        add(product,x,-.05,.04,.28+i*.1); moving.push(product);
      }
    } else {
      const nodes = [[-.63,.1,0],[-.13,.45,-.17],[.54,.25,.04],[.48,-.4,-.08],[-.25,-.38,.15],[0,0,.12]];
      const links = [[0,1],[0,4],[0,5],[1,2],[1,5],[2,3],[2,5],[3,4],[3,5],[4,5]];
      nodes.forEach(([x,y,z],i) => ball(x,y,z,i===5 ? .115 : .075,i*.06));
      links.forEach(([a,b]) => line(nodes[a],nodes[b]));
      moving.push(ball(0,0,0,.04,.3));
    }
    // Batch repeated pieces by geometry and material while retaining their individual transforms.
    const batches = new Map<string, { geometry: THREE.BufferGeometry; material: THREE.Material; sources: THREE.Mesh[] }>();
    group.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const material = object.material as THREE.Material;
      const key = `${object.geometry.uuid}:${material.uuid}`;
      const batch: { geometry: THREE.BufferGeometry; material: THREE.Material; sources: THREE.Mesh[] } =
        batches.get(key) ?? { geometry: object.geometry, material, sources: [] };
      batch.sources.push(object); batches.set(key,batch);
      object.visible = false;
    });
    const instances = Array.from(batches.values(), ({ geometry, material, sources }) => {
      const mesh = new THREE.InstancedMesh(geometry,material,sources.length);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false; group.add(mesh);
      return { mesh, sources };
    });
    const inverse = new THREE.Matrix4(), transform = new THREE.Matrix4();
    return { group, update(time, focus) {
      parts.forEach(({ object, position, delay }) => {
        const amount = ease((focus-delay*.45)/.55);
        // The assembly repeats only inside the focused model, with a soft entry.
        object.position.copy(position);
        object.position.z += (1-amount)*focus*.36;
      });
      moving.forEach((object, i) => {
        if (index === 1) object.scale.y = .94 + .06*Math.sin(time*2+i);
        else if (index === 4) object.rotation.y = time*.35+i;
        else if (index === 0) object.position.x = -.08 + Math.sin(time*1.6)*.09*focus;
        else if (index === 5) {
          const a = (time*.5)%1;
          object.position.set(-.63 + 1.17*a,.1+.15*a,.04);
        } else object.position.y = Math.sin(time*1.7)*.08;
      });
      group.updateWorldMatrix(true,true);
      inverse.copy(group.matrixWorld).invert();
      instances.forEach(({ mesh, sources }) => {
        sources.forEach((source,i) => {
          transform.multiplyMatrices(inverse,source.matrixWorld);
          mesh.setMatrixAt(i,transform);
        });
        mesh.instanceMatrix.needsUpdate = true;
      });
    } };
  }
  return Array.from({ length: 6 }, (_, index) => model(index));
}
