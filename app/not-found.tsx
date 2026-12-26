"use client";

import { Brand, Icon } from "./components/graphics";
import Link from "next/link";
import { LanguageSwitcher } from "./components/language-switcher";
import { useI18n } from "./i18n/language-provider";

export default function NotFound() {
  const { t } = useI18n();
  return <>
    <header className="site-header">
      <div className="header-inner shell">
        <Link href="/" className="brand-link" aria-label={t("nav.brand")}><Brand /></Link>
        <LanguageSwitcher />
      </div>
    </header>
    <main className="shell missing-page">
      <h1>{t("missing.title")}</h1>
      <p>{t("missing.description")}</p>
      <Link href="/" className="button button-light">{t("missing.home")} <Icon name="arrow-right" /></Link>
    </main>
  </>;
}
