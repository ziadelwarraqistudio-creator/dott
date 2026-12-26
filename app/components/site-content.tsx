"use client";

import { useI18n } from "../i18n/language-provider";
import { Brand, Icon } from "./graphics";
import { Navigation } from "./navigation";
import { DottUniverse } from "./universe/dott-universe";
import { MagneticLink, MotionEnhancements } from "./motion";
import { ProjectTerminal } from "./project-terminal/project-terminal";
import { AboutSection } from "./dott-core/about-section";
import { ServicesSection } from "./digital-ecosystem/services-section";

export function SiteContent({ linkedin, github }: { linkedin: string; github: string }) {
  const { t } = useI18n();
  return <>
    <a className="skip-link" href="#main">{t("nav.skip")}</a>
    <Navigation />
    <main id="main">
      <section id="home" className="hero universe-hero">
        <div className="shell hero-inner">
          <div className="hero-copy">
            <div className="eyebrow"><span className="status-dot" />{t("hero.label")}</div>
            <h1>{t("hero.line1")}<br /><span>{t("hero.line2")}</span></h1>
            <p>{t("hero.description")}</p>
            <div className="hero-actions">
              <MagneticLink href="#services" className="button button-light">{t("hero.explore")} <Icon name="arrow-right" /></MagneticLink>
              <MagneticLink href="#contact" className="button button-outline">{t("hero.contact")} <Icon name="arrow-up" /></MagneticLink>
            </div>
          </div>
          <DottUniverse />
        </div>
        <div className="shell hero-bottom">
          <a href="#about" className="scroll-cue"><Icon name="down" /> <span>{t("hero.scroll")}</span></a>
          <span className="page-index" dir="ltr"><span>01</span> / 04</span>
        </div>
      </section>
      <AboutSection />
      <ServicesSection />
      <ProjectTerminal>
        <footer className="shell footer">
          <a href="#home" className="brand-link" aria-label={t("footer.home")}><Brand /></a>
          <span>{t("footer.copyright")}</span>
          <div className="social-links">
            <a href={linkedin} target="_blank" rel="noopener noreferrer">{t("footer.linkedin")} <Icon name="arrow-up" /></a>
            <a href={github} target="_blank" rel="noopener noreferrer">{t("footer.github")} <Icon name="arrow-up" /></a>
          </div>
        </footer>
      </ProjectTerminal>
    </main>
    <MotionEnhancements />
  </>;
}
