import { Icon } from "../graphics";
import styles from "./about.module.css";
import { useI18n } from "../../i18n/language-provider";

export function AboutContent() {
  const { t } = useI18n();
  return (
    <div className={styles.content}>
      <div className={styles.label}><span /> {t("about.label")}</div>
      <h2>{t("about.title")}<br /><span>{t("about.titleAccent")}</span></h2>
      <p>{t("about.description")}</p>
      <span className={styles.srOnly}>{t("about.architecture")}</span>
      <a className={styles.approach} href="#approach">{t("about.approach")} <Icon name="arrow-right" /></a>
      <div className={styles.principles}>
        <span>{t("about.innovation")}</span><span>{t("about.precision")}</span><span>{t("about.performance")}</span>
      </div>
    </div>
  );
}


