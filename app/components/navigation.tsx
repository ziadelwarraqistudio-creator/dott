"use client";

import { useEffect, useState } from "react";
import { Brand, Icon } from "./graphics";

const destinations = ["Home", "About", "Services", "Contact"] as const;

export function Navigation() {
  const [active, setActive] = useState("home");
  useEffect(() => {
    const sections = destinations.map((name) => document.getElementById(name.toLowerCase())).filter((el): el is HTMLElement => !!el);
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
        <a href="#home" className="brand-link" aria-label="Dott Technology home"><Brand /></a>
        <nav aria-label="Main navigation" className="main-nav">
          {destinations.map((name) => <a key={name} href={`#${name.toLowerCase()}`} className={active === name.toLowerCase() ? "active" : ""} aria-current={active === name.toLowerCase() ? "location" : undefined}>{name}</a>)}
        </nav>
        <a href="#contact" className="header-cta">Start a project <Icon name="arrow-up" /></a>
      </div>
    </header>
  );
}
