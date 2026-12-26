"use client";

import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import { createEnvironment, disposeScene, makeChrome, makeLogo, makeOrbit, makeParticles, updateOrbit } from "../universe/scene";
import { createServiceObjects } from "./service-objects";
import { sampleShowcase, type Playback } from "./timeline";
import styles from "./ecosystem.module.css";

const positions = [
  [-3.35,1.65,-.15], [3.45,1.65,-.45], [-4.1,-.15,.25],
  [4.1,-.15,.25], [-2.8,-1.75,.05], [2.95,-1.8,-.15],
].map(([x,y,z]) => new THREE.Vector3(x,y,z));

export default function EcosystemCanvas({ playback, onFocus, onReady, onFailure, onSelect }: {
  playback: RefObject<Playback>;
  onFocus: (index: number | null) => void;
  onReady: () => void;
  onFailure: () => void;
  onSelect: (index: number) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    } catch { onFailure(); return; }
    let compact = el.clientWidth / Math.max(1, el.clientHeight) < 1.05;
    let dpr = Math.min(devicePixelRatio || 1, compact ? 1.25 : 1.6);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x050505,0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38,1,.1,80);
    let environment: THREE.WebGLRenderTarget | undefined;
    try {
      environment = createEnvironment(renderer);
      scene.environment = environment.texture;
      scene.environmentIntensity = 1.6;
    } catch { /* Direct lights remain available. */ }
    const chrome = makeChrome();
    const logo = makeLogo(chrome);
    logo.scale.setScalar(.94);
    scene.add(logo);
    const models = createServiceObjects();
    models.forEach(({ group },i) => { group.userData.service = i; scene.add(group); });
    const orbits = [
      makeOrbit(2.05,1.3,[.55,-.3,-.3],.12,1.2),
      makeOrbit(2.45,1.45,[-.65,.36,.53],-.1,3.5),
    ];
    orbits.forEach(({ group }) => scene.add(group));
    const particles = makeParticles(compact ? 450 : 1400);
    scene.add(particles);
    const connectionGeometry = new THREE.BufferGeometry();
    const vertices = new THREE.BufferAttribute(new Float32Array(6*2*3),3).setUsage(THREE.DynamicDrawUsage);
    connectionGeometry.setAttribute("position",vertices);
    const connectionMaterial = new THREE.LineBasicMaterial({ color: 0xbfc1c5, transparent: true, opacity: .25, depthWrite: false });
    const connections = new THREE.LineSegments(connectionGeometry,connectionMaterial);
    connections.frustumCulled = false; scene.add(connections);
    const pulses = new THREE.InstancedMesh(new THREE.SphereGeometry(.028,8,6),new THREE.MeshBasicMaterial({ color: 0xffffff }),6);
    pulses.frustumCulled = false; scene.add(pulses);
    const matrix = new THREE.Matrix4(), pulsePosition = new THREE.Vector3();
    scene.add(new THREE.AmbientLight(0xffffff,.4));
    const key = new THREE.DirectionalLight(0xffffff,3);
    key.position.set(-3,4,5); scene.add(key);
    const rim = new THREE.DirectionalLight(0xffffff,3.5);
    rim.position.set(3,1,-3); scene.add(rim);
    const accent = new THREE.PointLight(0xffffff,12,12);
    scene.add(accent);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = new THREE.Vector2(), rayPoint = new THREE.Vector2();
    const raycaster = new THREE.Raycaster();
    const focusPoint = new THREE.Vector3(), target = new THREE.Vector3(), desired = new THREE.Vector3();
    const cameraTarget = new THREE.Vector3();
    let frame = 0, previous = 0, visible = false, disposed = false, ready = false;
    let focus = 0, focusIndex: number | null = null, reported: number | null = null;
    let samples = 0, frameTotal = 0;
    function schedule() {
      if (!frame && visible && !disposed && !document.hidden) frame = requestAnimationFrame(draw);
    }
    function stop() { cancelAnimationFrame(frame); frame = 0; previous = 0; }
    function place(i: number, out: THREE.Vector3) {
      if (compact) {
        const sign = positions[i].x < 0 ? -1 : 1;
        out.set(sign*2.15, positions[i].y*.38, positions[i].z);
      } else out.copy(positions[i]);
    }
    function draw(now: number) {
      frame = 0;
      if (disposed || !visible || document.hidden) { previous = 0; return; }
      const elapsedDelta = previous ? Math.min((now-previous)/1000,.25) : 0;
      const delta = Math.min(elapsedDelta,.05);
      if (previous && !reduced.matches) {
        frameTotal += now-previous;
        if (++samples >= 90) {
          el!.dataset.frameMs = (frameTotal/samples).toFixed(1);
          if (frameTotal/samples > 24 && dpr > .8) {
            dpr = Math.max(.8,dpr*.85); renderer.setPixelRatio(dpr);
          }
          samples = 0; frameTotal = 0;
        }
      }
      previous = now;
      const control = playback.current;
      if (!control.paused && !reduced.matches) control.time += elapsedDelta;
      const shot = sampleShowcase(control.time);
      const held = control.selection !== null && control.time < control.holdUntil;
      const selected = control.hover ?? (held ? control.selection : reduced.matches ? control.selection ?? 0 : shot.index);
      const strength = selected === null ? 0 : control.hover !== null || held || reduced.matches ? 1 : shot.focus;
      if (selected !== reported) { reported = selected; onFocus(selected); }
      if (selected !== null) focusIndex = selected;
      const blend = reduced.matches ? 1 : 1-Math.exp(-delta*5);
      focus += (strength-focus)*blend;
      const t = reduced.matches ? 0 : control.time;
      if (focusIndex !== null) place(focusIndex,focusPoint); else focusPoint.set(0,0,0);
      target.copy(focusPoint).multiplyScalar(focus*(compact ? .38 : .85));
      cameraTarget.lerp(target,blend);
      const fit = Math.max(1, (compact ? 1.05 : 1.75)/camera.aspect);
      desired.set(cameraTarget.x + focus*Math.sin(t*.45)*.4, cameraTarget.y + focus*.12,
        (11.5-focus*(compact ? 2.7 : 3.8))*fit);
      camera.position.lerp(desired,blend || 1);
      camera.lookAt(cameraTarget);
      logo.position.y = Math.sin(t*.8)*.045;
      logo.scale.setScalar(.94*(compact ? 1-focus*.2 : 1));
      logo.rotation.set(-.08,-.16+Math.sin(t*.36)*.045+pointer.x*.04,-.04);
      const connected = reduced.matches ? 1 : shot.connected;
      models.forEach(({ group, update },i) => {
        const active = i === focusIndex ? focus : 0;
        place(i,group.position);
        group.position.y += Math.sin(t*.65+i*1.7)*.065;
        group.rotation.set(.12+Math.sin(t*.35+i)*.06*(1-active*.65), (i%2 ? -.22 : .22)+Math.sin(t*.3+i)*.05*(1-active*.65), Math.cos(t*.3+i)*.035*(1-active*.65));
        group.scale.setScalar(i === focusIndex ? 1+active*.55 : 1-focus*.25);
        // On narrow screens, show the current model alongside the core.
        group.visible = !compact || (focus > .08 ? i === focusIndex : i === 0 || i === 5);
        update(t+i*.3,active);
        vertices.setXYZ(i*2,0,0,0);
        vertices.setXYZ(i*2+1,group.position.x,group.position.y,group.position.z);
        pulsePosition.copy(group.position).multiplyScalar((t*.2+i*.17)%1);
        matrix.makeTranslation(pulsePosition.x,pulsePosition.y,pulsePosition.z);
        pulses.setMatrixAt(i,matrix);
      });
      vertices.needsUpdate = true; pulses.instanceMatrix.needsUpdate = true;
      connectionMaterial.opacity = .24*connected;
      connections.visible = connected > .03 && !compact;
      pulses.visible = connected > .3 && !compact;
      orbits.forEach((orbit) => updateOrbit(orbit,t));
      accent.position.copy(focusPoint); accent.position.z += 2.4;
      accent.intensity = 8 + focus*12 + connected*2;
      particles.rotation.y = Math.sin(t*.08)*.025;
      renderer.render(scene,camera);
      if (!ready) { ready = true; onReady(); }
      if ((!control.paused && !reduced.matches) || Math.abs(strength-focus) > .001 || cameraTarget.distanceTo(target) > .001) schedule();
    }
    function resize() {
      const w = el!.clientWidth, h = el!.clientHeight;
      if (!w || !h) return;
      compact = w / h < 1.05;
      camera.aspect = w/h; camera.updateProjectionMatrix();
      renderer.setSize(w,h);
      if (!previous) { camera.position.set(0,0,11.5); cameraTarget.set(0,0,0); }
      schedule();
    }
    function hit(event: PointerEvent) {
      const rect = el!.getBoundingClientRect();
      rayPoint.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
      pointer.copy(rayPoint);
      raycaster.setFromCamera(rayPoint,camera);
      const hit = raycaster.intersectObjects(models.filter(({ group }) => group.visible).map(({ group }) => group),true)[0];
      if (!hit) return null;
      let object: THREE.Object3D | null = hit.object;
      while (object && object.userData.service === undefined) object = object.parent;
      return object ? object.userData.service as number : null;
    }
    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      const index = hit(event);
      playback.current.hover = index;
      el!.style.cursor = index === null ? "default" : "pointer";
      schedule();
    }
    function leave() { playback.current.hover = null; pointer.set(0,0); schedule(); }
    function click(event: PointerEvent) { const index = hit(event); if (index !== null) onSelect(index); }
    function visibility() { stop(); if (!document.hidden) schedule(); }
    function wake() { schedule(); }
    function lost(event: Event) { event.preventDefault(); onFailure(); }
    const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(el);
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; stop(); if (visible) schedule(); });
    observer.observe(el);
    el.addEventListener("pointermove",move); el.addEventListener("pointerleave",leave);
    el.addEventListener("click",click);
    document.addEventListener("visibilitychange",visibility);
    window.addEventListener("dott-ecosystem-update",wake);
    reduced.addEventListener("change",wake);
    renderer.domElement.addEventListener("webglcontextlost",lost);
    resize();
    return () => {
      disposed = true; stop(); resizeObserver.disconnect(); observer.disconnect();
      el.removeEventListener("pointermove",move); el.removeEventListener("pointerleave",leave); el.removeEventListener("click",click);
      document.removeEventListener("visibilitychange",visibility);
      window.removeEventListener("dott-ecosystem-update",wake); reduced.removeEventListener("change",wake);
      renderer.domElement.removeEventListener("webglcontextlost",lost);
      scene.traverse((object) => { if (object instanceof THREE.InstancedMesh) object.dispose(); });
      disposeScene(scene); environment?.dispose();
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
    };
  }, [playback,onFocus,onReady,onFailure,onSelect]);
  return <div className={styles.canvas} ref={host} aria-hidden="true" />;
}
