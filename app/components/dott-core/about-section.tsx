"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { AboutContent } from "./about-content";
import { useAboutScroll } from "./about-scroll";
import styles from "./about.module.css";
import { useI18n } from "../../i18n/language-provider";

const AboutCanvas = dynamic(() => import("./about-canvas"), { ssr: false, loading: () => null });

export function AboutSection() {
  const { t } = useI18n();
  const { section, stage, progress } = useAboutScroll();
  const visual = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const onFailure = useCallback(() => { setReady(false); setFailed(true); }, []);
  useEffect(() => {
    if (!visual.current) return;
    if (!("IntersectionObserver" in window)) {
      const frame = requestAnimationFrame(() => setNear(true));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setNear(true); observer.disconnect(); }
    }, { rootMargin: "500px" });
    observer.observe(visual.current);
    return () => observer.disconnect();
  }, []);
  return (
    <section ref={section} id="about" className={styles.section} aria-label={t("about.aria")}>
      <span id="approach" className={styles.anchor} aria-hidden="true" />
      <div ref={stage} className={styles.stage}>
      <div className={`shell ${styles.layout}`}>
        <AboutContent />
        <div className={`${styles.visual} ${ready ? styles.ready : ""}`} ref={visual} aria-hidden="true">
          <div className={styles.fallback}>
            <svg viewBox="0 0 600 520" fill="none">
              <g stroke="#777" strokeWidth="1">
                <path d="M100 180 320 110 500 180 280 250Z M100 230 320 160 500 230 280 300Z M100 280 320 210 500 280 280 350Z M100 330 320 260 500 330 280 400Z" />
              </g>
            </svg>
            <Image src="/dott-symbol.png" alt="" width={362} height={375} className={styles.fallbackLogo} unoptimized />
          </div>
          {near && !failed && <AboutCanvas progress={progress} onReady={onReady} onFailure={onFailure} />}
          <div className={styles.caption}><span /> {t("about.core")}</div>
        </div>
      </div>
      </div>
    </section>
  );
}
