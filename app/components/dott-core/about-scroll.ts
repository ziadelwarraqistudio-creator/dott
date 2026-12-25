"use client";

import { useEffect, useRef } from "react";

export function useAboutScroll() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const progress = useRef(.1);

  useEffect(() => {
    const root = section.current, sticky = stage.current;
    if (!root || !sticky) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    function update() {
      frame = 0;
      const rect = root!.getBoundingClientRect();
      const distance = root!.offsetHeight - sticky!.offsetHeight;
      const top = parseFloat(getComputedStyle(sticky!).top) || 0;
      const p = reduced.matches || distance < 100 ? .82 : Math.max(0, Math.min(1, (top-rect.top)/distance));
      progress.current = p;
      const reveal = Math.max(0, Math.min(1, (p-.66)/.16));
      root!.style.setProperty("--principles", String(reveal));
      root!.style.setProperty("--principles-y", `${(1-reveal)*12}px`);
    }
    function request() { if (!frame) frame = requestAnimationFrame(update); }
    const observer = new ResizeObserver(request);
    observer.observe(root); observer.observe(sticky);
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    reduced.addEventListener("change", request);
    update();
    return () => {
      cancelAnimationFrame(frame); observer.disconnect();
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      reduced.removeEventListener("change", request);
    };
  }, []);
  return { section, stage, progress };
}
