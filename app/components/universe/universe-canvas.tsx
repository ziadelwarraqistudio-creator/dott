"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { createEnvironment, disposeScene, makeChrome, makeFloaters, makeLogo, makeOrbit, makeParticles, updateOrbit } from "./scene";

export default function UniverseCanvas({ onReady, onFailure }: { onReady: () => void; onFailure: () => void }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    } catch {
      onFailure();
      return;
    }
    renderer.setClearColor(0x050505, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    const mobile = window.matchMedia("(max-width: 680px)").matches;
    let dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.6);
    renderer.setPixelRatio(dpr);
    element.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, .1, 60);
    camera.position.set(0,0,9.5);
    let environment: THREE.WebGLRenderTarget | undefined;
    try {
      environment = createEnvironment(renderer);
      scene.environment = environment.texture;
      scene.environmentIntensity = 1.6;
    } catch {
      // Direct lights still provide a usable metallic surface.
    }
    const world = new THREE.Group();
    scene.add(world);
    const chrome = makeChrome();
    chrome.transparent = true;
    const logo = makeLogo(chrome);
    logo.scale.setScalar(1.18);
    logo.rotation.set(-.08,-.16,-.055);
    world.add(logo);
    const metal = new THREE.MeshStandardMaterial({ color: 0xa7a9ad, metalness: .8, roughness: .28 });
    metal.transparent = true;
    const floaters = makeFloaters(metal);
    floaters.forEach(({ group }) => world.add(group));
    const orbits = [
      makeOrbit(3.05, 2.15, [.62,-.32,-.32], .12, 1.2),
      makeOrbit(2.65, 1.55, [-.65,.36,.53], -.15, 3.5),
      makeOrbit(2.9, 1.15, [.9,.16,-.72], .095, .2),
      makeOrbit(2.27, 2.27, [.36, .85, .15], -.08, 2.2),
    ];
    const orbitAngles = orbits.map(({ group }) => group.rotation.z);
    const orbitMaterials = orbits.flatMap(({ group }) => {
      const materials: { material: THREE.Material; opacity: number }[] = [];
      group.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
          const material = object.material as THREE.Material;
          materials.push({ material, opacity: material.opacity });
          material.transparent = true;
        }
      });
      return materials;
    });
    orbits.forEach(({ group }) => world.add(group));
    const particles = makeParticles(mobile ? 700 : 2200);
    scene.add(particles);
    scene.add(new THREE.AmbientLight(0xffffff, .35));
    const key = new THREE.DirectionalLight(0xffffff, 3);
    key.position.set(-3,4,5); scene.add(key);
    const rim = new THREE.DirectionalLight(0xffffff, 3.5);
    rim.position.set(3,1,-3); scene.add(rim);
    const fill = new THREE.PointLight(0xffffff, 15, 15);
    fill.position.set(-3,-2,3); scene.add(fill);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = new THREE.Vector2();
    const smoothPointer = new THREE.Vector2();
    let scroll = 0, smoothScroll = 0, visible = true, ready = false, disposed = false;
    let frame = 0, elapsed = 0, previous = 0, samples = 0, frameTotal = 0;
    const hero = element.closest("section");
    function pointerMove(event: PointerEvent) {
      if (event.pointerType !== "mouse" || reduced.matches || !hero) return;
      const r = hero.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      pointer.set(THREE.MathUtils.clamp((event.clientX-r.left)/r.width*2-1,-1,1),
        THREE.MathUtils.clamp((event.clientY-r.top)/r.height*2-1,-1,1));
    }
    function resetPointer() { pointer.set(0,0); }
    function onScroll() {
      if (hero) scroll = THREE.MathUtils.clamp(-hero.getBoundingClientRect().top / hero.clientHeight, 0, 1);
    }
    function resize() {
      const width = element!.clientWidth, height = element!.clientHeight;
      if (!width || !height) return;
      camera.aspect = width/height;
      camera.position.z = 9.5 / Math.min(1, camera.aspect);
      camera.updateProjectionMatrix();
      renderer.setSize(width,height);
      schedule();
    }
    function draw(now: number) {
      frame = 0;
      if (disposed || !visible || document.hidden) { previous = 0; return; }
      const delta = previous ? Math.min((now-previous)/1000, .05) : 0;
      if (previous && !reduced.matches) {
        frameTotal += now-previous; samples++;
        if (samples >= 90) {
          element!.dataset.frameMs = (frameTotal/samples).toFixed(1);
          if (frameTotal/samples > 26 && dpr > 1) {
            dpr = 1; renderer.setPixelRatio(dpr);
            particles.geometry.setDrawRange(0, mobile ? 450 : 1100);
          }
          samples = 0; frameTotal = 0;
        }
      }
      previous = now;
      elapsed += delta;
      const reveal = (start: number, duration: number) => {
        const t = reduced.matches ? 1 : THREE.MathUtils.clamp((elapsed-start)/duration,0,1);
        return t*t*(3-2*t);
      };
      const logoReveal = reveal(.12,.65), orbitReveal = reveal(.28,.65), floatReveal = reveal(.46,.55);
      logo.visible = logoReveal > 0;
      chrome.opacity = logoReveal;
      metal.opacity = floatReveal;
      orbitMaterials.forEach(({ material, opacity }) => { material.opacity = opacity*orbitReveal; });
      logo.scale.setScalar(1.18*(.91+.09*logoReveal));
      orbits.forEach(({ group }) => { group.visible = orbitReveal > 0; group.scale.setScalar(.92+.08*orbitReveal); });
      floaters.forEach(({ group }) => { group.visible = floatReveal > 0; group.scale.setScalar(.88+.12*floatReveal); });
      (particles.material as THREE.PointsMaterial).opacity = .72*reveal(0,.35);
      const ease = reduced.matches ? 1 : .065;
      smoothPointer.lerp(pointer,ease);
      smoothScroll += (scroll-smoothScroll)*ease;
      world.rotation.y = smoothPointer.x*.09;
      world.rotation.x = smoothPointer.y*.065;
      world.position.y = -smoothScroll*.32;
      world.scale.setScalar(1-smoothScroll*.09);
      logo.position.y = reduced.matches ? 0 : Math.sin(elapsed*.8)*.055;
      logo.rotation.y = -.16 + smoothPointer.x*.12 + Math.sin(elapsed*.45)*.045;
      logo.rotation.z = -.055 + Math.sin(elapsed*.4)*.025;
      orbits.forEach((orbit,i) => {
        updateOrbit(orbit,elapsed);
        orbit.group.rotation.z = orbitAngles[i] + Math.sin(elapsed*.22+i)*.025;
      });
      floaters.forEach(({ group, base, phase }) => {
        group.position.copy(base);
        group.position.y += Math.sin(elapsed*.7+phase)*.09;
        group.rotation.set(.16*Math.sin(elapsed*.4+phase), -.25+Math.sin(elapsed*.5+phase)*.16, Math.cos(elapsed*.35+phase)*.1);
      });
      particles.rotation.y = Math.sin(elapsed*.08)*.035 + smoothPointer.x*.025;
      particles.position.y = Math.sin(elapsed*.13)*.08 - smoothScroll*.22;
      fill.intensity = 15 + Math.sin(elapsed*.7)*1.5;
      renderer.render(scene,camera);
      if (!ready) { ready = true; onReady(); }
      if (!reduced.matches) schedule();
    }
    function schedule() {
      if (!frame && !disposed && visible && !document.hidden) frame = requestAnimationFrame(draw);
    }
    function visibility() {
      previous = 0;
      if (document.hidden) { cancelAnimationFrame(frame); frame = 0; }
      else schedule();
    }
    function contextLost(event: Event) {
      event.preventDefault();
      onFailure();
    }
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(element);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      previous = 0;
      if (visible) schedule();
      else { cancelAnimationFrame(frame); frame = 0; }
    });
    intersection.observe(element);
    window.addEventListener("pointermove", pointerMove, { passive: true });
    window.addEventListener("blur", resetPointer);
    document.documentElement.addEventListener("pointerleave", resetPointer);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", visibility);
    reduced.addEventListener("change", visibility);
    renderer.domElement.addEventListener("webglcontextlost", contextLost);
    resize(); onScroll(); schedule();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect(); intersection.disconnect();
      window.removeEventListener("pointermove", pointerMove);
      window.removeEventListener("blur", resetPointer);
      document.documentElement.removeEventListener("pointerleave", resetPointer);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", visibility);
      reduced.removeEventListener("change", visibility);
      renderer.domElement.removeEventListener("webglcontextlost", contextLost);
      disposeScene(scene); environment?.dispose();
      renderer.dispose(); renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [onReady, onFailure]);

  return <div className="universe-canvas" ref={host} />;
}
