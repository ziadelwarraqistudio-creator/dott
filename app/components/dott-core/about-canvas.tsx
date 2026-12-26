"use client";

import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import { createEnvironment, disposeScene, makeChrome, makeLogo, makeOrbit, makeParticles, updateOrbit } from "../universe/scene";
import { makeArchitecture, makeGlassLayers, makeNetwork } from "./core-scene";
import { sampleCinematicTimeline } from "./cinematic-timeline";
import styles from "./about.module.css";
import { useI18n } from "../../i18n/language-provider";

export default function AboutCanvas({ onReady, onFailure, progress }: {
  progress: RefObject<number>;
  onReady: () => void; onFailure: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const { t, language } = useI18n();
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const mobile = matchMedia("(max-width: 680px)").matches;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !mobile, powerPreference: "high-performance" });
    } catch { onFailure(); return; }
    let dpr = Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.6);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x050505, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, .1, 80);
    const cameraPosition = new THREE.Vector3(), focus = new THREE.Vector3();
    let environment: THREE.WebGLRenderTarget | undefined;
    try {
      environment = createEnvironment(renderer);
      scene.environment = environment.texture;
      scene.environmentIntensity = 1.6;
    } catch { /* Direct lighting remains available. */ }

    const world = new THREE.Group();
    scene.add(world);
    const chrome = makeChrome();
    chrome.transparent = true;
    const logo = makeLogo(chrome);
    world.add(logo);
    const glass = makeGlassLayers();
    const architecture = makeArchitecture([
      t("architecture.frontend"), t("architecture.backend"), t("architecture.database"), t("architecture.infrastructure"),
    ], language === "ar");
    const network = makeNetwork(mobile ? 30 : 56);
    const dust = makeParticles(mobile ? 260 : 650);
    const orbits = [
      makeOrbit(2.35, 1.5, [.55,-.3,-.3], .19, 1.2),
      makeOrbit(2.05, 1.35, [-.65,.36,.53], -.15, 3.5),
      makeOrbit(2.2, 1.05, [.9,.16,-.72], .13, .2),
    ];
    const orbitMaterials: { material: THREE.Material; opacity: number }[] = [];
    orbits.forEach(({ group }) => {
      world.add(group);
      group.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
          const material = object.material as THREE.Material;
          orbitMaterials.push({ material, opacity: material.opacity });
          material.transparent = true;
        }
      });
    });
    world.add(glass.group, architecture.group, network.group, dust);
    const ambient = new THREE.AmbientLight(0xffffff, .4);
    const key = new THREE.DirectionalLight(0xffffff, 3);
    key.position.set(-3,4,5);
    const rim = new THREE.DirectionalLight(0xffffff, 3.5);
    rim.position.set(3,1,-3);
    const glow = new THREE.PointLight(0xffffff, 12, 15);
    glow.position.set(-2,-1,3);
    scene.add(ambient, key, rim, glow);

    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = new THREE.Vector2(), cursor = new THREE.Vector2();
    let frame = 0, previous = 0, elapsed = 0, visible = false, disposed = false, ready = false;
    let samples = 0, frameTotal = 0, story = progress.current;
    function schedule() {
      if (!frame && !disposed && visible && !document.hidden) frame = requestAnimationFrame(draw);
    }
    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
    }
    function draw(now: number) {
      frame = 0;
      if (disposed || !visible || document.hidden) { previous = 0; return; }
      const frameSeconds = previous ? Math.max(0, (now-previous)/1000) : 0;
      const dt = Math.min(frameSeconds, .05);
      if (previous && !reduced.matches && now-previous < 100) {
        frameTotal += now-previous;
        if (++samples >= 90) {
          if (frameTotal/samples > 21 && dpr > .7) {
            dpr = Math.max(.7, dpr*.85);
            renderer.setPixelRatio(dpr);
          }
          samples = 0; frameTotal = 0;
        }
      }
      previous = now;
      if (!reduced.matches) elapsed += Math.min(frameSeconds, 1);
      const time = reduced.matches ? 14 : elapsed;
      story += (progress.current-story)*(reduced.matches ? 1 : 1-Math.exp(-dt*8));
      const shot = sampleCinematicTimeline(story, cameraPosition, focus);
      if (!reduced.matches) cursor.lerp(pointer, 1-Math.exp(-dt*5));
      const fit = 1/Math.min(1, camera.aspect);
      camera.position.copy(cameraPosition);
      camera.position.z *= fit * (mobile ? .87 : 1);
      camera.position.x += cursor.x*.22;
      camera.position.y += cursor.y*.15;
      camera.lookAt(focus);
      logo.scale.setScalar(1.1 * (.88+.12*shot.core));
      logo.rotation.set(-.08 + Math.sin(time*.32)*.025, -.16 + Math.sin(time*.26)*.04, -.04);
      chrome.opacity = shot.core;
      glass.layers.forEach((layer, i) => {
        layer.position.set((i-1)*.12*shot.spread,
          Math.sin(time*.35+i)*.045+(i-1)*.18*shot.spread, (i-1)*(.2+.24*shot.spread));
        layer.rotation.set(.45+i*.38+Math.sin(time*.22+i)*.08, -.2+i*.25+shot.spread*.22, i*.5+time*(.025+i*.008));
        layer.scale.setScalar(1 + shot.spread*.14 - shot.unified*.08);
      });
      glass.glass.opacity = .12*shot.core;
      glass.edge.opacity = .48*shot.core;
      orbitMaterials.forEach(({ material, opacity }) => { material.opacity = opacity*shot.core; });
      orbits.forEach((orbit) => updateOrbit(orbit, time));
      architecture.update(shot.spread, shot.network, time);
      network.group.visible = shot.network > .005;
      if (network.group.visible) network.update(shot.network, time, cursor, shot.unified);
      (dust.material as THREE.PointsMaterial).opacity = .55*shot.core;
      glow.intensity = 10 + shot.network*5 + shot.unified*14;
      key.intensity = 2 + shot.core + shot.unified*.7;
      renderer.render(scene, camera);
      if (!ready) { ready = true; onReady(); }
      if (!reduced.matches) schedule();
    }
    function resize() {
      const w = el!.clientWidth, h = el!.clientHeight;
      if (!w || !h) return;
      camera.aspect = w/h;
      camera.updateProjectionMatrix();
      renderer.setSize(w,h);
      schedule();
    }
    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse" || reduced.matches || !visible) return;
      const r = el!.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) {
        pointer.set(0,0); return;
      }
      pointer.set((event.clientX-r.left)/r.width*2-1, 1-(event.clientY-r.top)/r.height*2);
    }
    function reset() { pointer.set(0,0); }
    function visibility() {
      stop();
      if (!document.hidden) schedule();
    }
    function motionChange() {
      stop(); reset(); cursor.set(0,0); schedule();
    }
    function lost(event: Event) { event.preventDefault(); onFailure(); }
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(el);
    const intersection = "IntersectionObserver" in window ? new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      stop();
      if (visible) schedule();
    }) : null;
    if (intersection) intersection.observe(el);
    else visible = true;
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("blur", reset);
    document.documentElement.addEventListener("pointerleave", reset);
    document.addEventListener("visibilitychange", visibility);
    reduced.addEventListener("change", motionChange);
    renderer.domElement.addEventListener("webglcontextlost", lost);
    resize(); schedule();
    return () => {
      disposed = true; stop();
      resizeObserver.disconnect(); intersection?.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("blur", reset);
      document.documentElement.removeEventListener("pointerleave", reset);
      document.removeEventListener("visibilitychange", visibility);
      reduced.removeEventListener("change", motionChange);
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      network.dispose(); architecture.textures.forEach((texture) => texture.dispose());
      disposeScene(scene); environment?.dispose();
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
    };
  }, [onReady, onFailure, progress, t, language]);
  return <div ref={host} className={styles.canvas} />;
}


