import { Icon } from "../graphics";
import styles from "./about.module.css";

export function AboutContent() {
  return (
    <div className={styles.content}>
      <div className={styles.label}><span /> 02 / ABOUT DOTT</div>
      <h2>Engineering<br /><span>A Better Tomorrow.</span></h2>
      <p>Dott Technology is a software engineering company focused on creating powerful, scalable, and high-performance digital experiences.</p>
      <span className={styles.srOnly}>Our architecture connects frontend, backend, database, and infrastructure layers.</span>
      <a className={styles.approach} href="#approach">Discover Our Approach <Icon name="arrow-right" /></a>
      <div id="approach" className={styles.principles}>
        <span>Innovation.</span><span>Precision.</span><span>Performance.</span>
      </div>
    </div>
  );
}


