import { Brand, Icon } from "./components/graphics";
import { Navigation } from "./components/navigation";
import { DottUniverse } from "./components/universe/dott-universe";
import { MagneticLink, MotionEnhancements } from "./components/motion";
import { ProjectTerminal } from "./components/project-terminal/project-terminal";
import { AboutSection } from "./components/dott-core/about-section";
import { ServicesSection } from "./components/digital-ecosystem/services-section";

const email = process.env.CONTACT_EMAIL || "hello@dotttechnology.com";
const linkedin = process.env.LINKEDIN_URL || "https://www.linkedin.com/search/results/companies/?keywords=Dott%20Technology";
const github = process.env.GITHUB_URL || "https://github.com/search?q=Dott+Technology&type=organizations";

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Navigation />
      <main id="main">
        <section id="home" className="hero universe-hero">
          <div className="shell hero-inner">
            <div className="hero-copy">
              <div className="eyebrow"><span className="status-dot" /> ENGINEERING DIGITAL EXPERIENCES</div>
              <h1>We build<br /><span>what’s next.</span></h1>
              <p>We build powerful digital products through technology, design, and engineering.</p>
              <div className="hero-actions">
                <MagneticLink href="#services" className="button button-light">Explore our services <Icon name="arrow-right" /></MagneticLink>
                <MagneticLink href="#contact" className="button button-outline">Get in touch <Icon name="arrow-up" /></MagneticLink>
              </div>
            </div>
            <DottUniverse />
          </div>
          <div className="shell hero-bottom">
            <a href="#about" className="scroll-cue"><Icon name="down" /> <span>Scroll to explore</span></a>
            <span className="page-index"><span>01</span> / 04</span>
          </div>
        </section>

        <AboutSection />

        <ServicesSection />

        <ProjectTerminal email={email}>
          <footer className="shell footer">
            <a href="#home" className="brand-link" aria-label="Dott Technology home"><Brand /></a>
            <span>© Dott Technology</span>
            <div className="social-links">
              <a href={linkedin} target="_blank" rel="noopener noreferrer">LinkedIn <Icon name="arrow-up" /></a>
              <a href={github} target="_blank" rel="noopener noreferrer">GitHub <Icon name="arrow-up" /></a>
            </div>
          </footer>
        </ProjectTerminal>
      </main>
      <MotionEnhancements />
    </>
  );
}

