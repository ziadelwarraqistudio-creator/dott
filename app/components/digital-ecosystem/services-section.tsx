"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "../graphics";
import { services, serviceNumber } from "./services";
import type { Playback } from "./timeline";
import styles from "./ecosystem.module.css";
import { useI18n } from "../../i18n/language-provider";

const EcosystemCanvas = dynamic(() => import("./ecosystem-canvas"), { ssr: false, loading: () => null });

function wake() { window.dispatchEvent(new Event("dott-ecosystem-update")); }

function Overview() {
  return <div className={styles.fallback} aria-hidden="true">
    <svg viewBox="0 0 1000 440" preserveAspectRatio="xMidYMid meet" fill="none">
      <g stroke="#777a80" strokeWidth="1">
        <ellipse cx="500" cy="220" rx="164" ry="94" transform="rotate(-16 500 220)" />
        <ellipse cx="500" cy="220" rx="164" ry="94" transform="rotate(22 500 220)" />
        <path d="M500 220 245 100 M500 220 755 100 M500 220 155 220 M500 220 845 220 M500 220 260 345 M500 220 740 345" opacity=".45" />
        <g fill="#171719" stroke="#a0a2a8">
          <rect x="200" y="72" width="90" height="56" /><rect x="710" y="72" width="90" height="56" />
          <path d="M155 180 192 201 192 239 155 260 118 239 118 201Z" />
          <rect x="803" y="190" width="84" height="60" />
          <path d="M215 318 305 318 295 370 225 370Z M698 345 740 313 782 345 740 375Z" />
        </g>
      </g>
    </svg>
    <Image src="/dott-symbol.png" width={362} height={375} alt="" unoptimized />
  </div>;
}

export function ServicesSection() {
  const { t } = useI18n();
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const playback = useRef<Playback>({ paused: false, hover: null, selection: null, holdUntil: 0, time: 0 });
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const onFocus = useCallback((index: number | null) => setActive(index), []);
  const onReady = useCallback(() => setReady(true), []);
  const onFailure = useCallback(() => { setReady(false); setFailed(true); }, []);
  const select = useCallback((index: number) => {
    const control = playback.current;
    control.selection = index; control.holdUntil = control.time + 7;
    setActive(index); wake();
  }, []);
  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => { setReduced(preference.matches); wake(); };
    change(); preference.addEventListener("change",change);
    return () => preference.removeEventListener("change",change);
  }, []);
  useEffect(() => {
    if (!stage.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setNear(true); observer.disconnect(); }
    }, { rootMargin: "450px" });
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);
  function toggle() {
    const next = !playback.current.paused;
    playback.current.paused = next; setPaused(next); wake();
  }
  function hover(index: number | null) {
    playback.current.hover = index; wake();
  }
  const current = active === null ? null : services[active];
  return (
    <section ref={section} id="services" className={styles.section} aria-labelledby="services-heading">
      <div className={`shell ${styles.inner}`}>
        <header className={styles.intro}>
          <div>
            <div className={styles.label}><span /> {t("services.label")}</div>
            <h2 id="services-heading">{t("services.title")}<br /><em>{t("services.titleAccent")}</em></h2>
          </div>
          <p>{t("services.description")}</p>
        </header>
        <div className={styles.showcase}>
        <div className={`${styles.stage} ${ready ? styles.ready : ""}`} ref={stage}>
          <Overview />
          {near && !failed && <EcosystemCanvas playback={playback} onFocus={onFocus} onReady={onReady} onFailure={onFailure} onSelect={select} />}
          <div className={styles.sceneCaption} aria-hidden="true"><span /> {t("services.ecosystem")}</div>
        </div>
        <div className={styles.servicePanel}>
        <div className={styles.index} aria-label={t("services.explore")}>
          {services.map((service,index) => <button key={service.title} type="button"
            className={active === index ? styles.active : ""} aria-pressed={active === index}
            onPointerEnter={(event) => { if (event.pointerType === "mouse") hover(index); }}
            onPointerLeave={() => hover(null)}
            onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) hover(index); }}
            onBlur={() => hover(null)}
            onClick={() => select(index)}>
            <span>{serviceNumber(index)}</span>{t(service.title)}
          </button>)}
        </div>
        <div className={styles.details}>
          <div className={styles.current} key={active ?? "overview"}>
            <div className={styles.currentLabel}>{active === null ? t("services.core") : `${t("services.number")} / ${serviceNumber(active)}`}</div>
            <h3>{current ? t(current.title) : t("services.overview")}</h3>
            <p>{current ? t(current.description) : t("services.overviewDescription")}</p>
          </div>
          <div className={styles.actions}>
            <a href="#contact" className={styles.explore}>{current ? t("services.discuss") : t("nav.start")} <Icon name="arrow-right" /></a>
            {!reduced && !failed && <button type="button" className={styles.playback} onClick={toggle} aria-label={paused ? t("services.play") : t("services.pause")}>
              {paused ? <svg viewBox="0 0 16 16" fill="currentColor"><path d="M5 3l8 5-8 5z" /></svg> : <svg viewBox="0 0 16 16" fill="currentColor"><path d="M5 3h2v10H5zm4 0h2v10H9z" /></svg>}
            </button>}
          </div>
        </div>
        </div>
        </div>
      </div>
    </section>
  );
}
