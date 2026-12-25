"use client";

import { useEffect } from "react";

export function MotionEnhancements() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const elements = document.querySelectorAll<HTMLElement>("[data-reveal]");
    if (reduced.matches || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("revealed");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    elements.forEach((element) => { element.classList.add("will-reveal"); observer.observe(element); });
    return () => { observer.disconnect(); elements.forEach((element) => element.classList.remove("will-reveal", "revealed")); };
  }, []);
  return null;
}

export function MagneticLink({ href, children, className }: { href: string; children: React.ReactNode; className: string }) {
  function move(event: React.PointerEvent<HTMLAnchorElement>) {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--mx", `${(event.clientX-rect.left-rect.width/2)*0.12}px`);
    event.currentTarget.style.setProperty("--my", `${(event.clientY-rect.top-rect.height/2)*0.18}px`);
  }
  function reset(event: React.PointerEvent<HTMLAnchorElement>) {
    event.currentTarget.style.setProperty("--mx", "0px");
    event.currentTarget.style.setProperty("--my", "0px");
  }
  return <a href={href} className={`magnetic ${className}`} onPointerMove={move} onPointerLeave={reset}>{children}</a>;
}
