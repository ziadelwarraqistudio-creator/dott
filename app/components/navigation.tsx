"use client";

import { useEffect, useState } from "react";
import { Brand, Icon } from "./graphics";
import { useI18n } from "../i18n/language-provider";
import { LanguageSwitcher } from "./language-switcher";

const destinations = ["home", "about", "services", "contact"] as const;

export function Navigation() {
  const { t } = useI18n();
  const [active, setActive] = useState("home");
  useEffect(() => {
    const sections = destinations.map((name) => document.getElementById(name)).filter((el): el is HTMLElement => !!el);
    const update = () => {
      const threshold = window.scrollY + window.innerHeight * 0.35;
      let current = "home";
      for (const section of sections) if (section.offsetTop <= threshold) current = section.id;
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) current = "contact";
      setActive(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, []);
  return (
    <header className="site-header">
      <div className="header-inner shell">
        <a href="#home" className="brand-link" aria-label={t("nav.brand")}><Brand /></a>
        <nav aria-label={t("nav.main")} className="main-nav">
          {destinations.map((name) => <a key={name} href={`#${name}`} className={active === name ? "active" : ""} aria-current={active === name ? "location" : undefined}>{t(`nav.${name}`)}</a>)}
        </nav>
        <div className="header-actions">
          <LanguageSwitcher />
          <a href="#contact" className="header-cta">{t("nav.start")} <Icon name="arrow-up" /></a>
        </div>
      </div>
    </header>
  );
}
