"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { Component, useCallback, useState, type ReactNode } from "react";
import { useI18n } from "../../i18n/language-provider";

const UniverseCanvas = dynamic(() => import("./universe-canvas"), { ssr: false, loading: () => null });

class SceneBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export function DottUniverse() {
  const { t } = useI18n();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const onFailure = useCallback(() => { setReady(false); setFailed(true); }, []);
  return (
    <div className={`universe-stage${ready ? " scene-ready" : ""}`} aria-hidden="true">
      <div className="universe-fallback">
        <svg viewBox="0 0 600 550" fill="none" className="fallback-orbits">
          <ellipse cx="300" cy="275" rx="256" ry="155" transform="rotate(-21 300 275)" />
          <ellipse cx="300" cy="275" rx="233" ry="135" transform="rotate(32 300 275)" />
          <ellipse cx="300" cy="275" rx="249" ry="103" transform="rotate(-46 300 275)" />
          <circle cx="522" cy="187" r="3" fill="#d4d4d4" />
          <circle cx="104" cy="371" r="2.5" fill="#d4d4d4" />
        </svg>
        <Image src="/dott-symbol.png" alt="" width={362} height={375} className="fallback-symbol" unoptimized />
      </div>
      {!failed && <SceneBoundary onFailure={onFailure}><UniverseCanvas onReady={onReady} onFailure={onFailure} /></SceneBoundary>}
      <div className="universe-caption"><span /> {t("hero.universe")}</div>
    </div>
  );
}
