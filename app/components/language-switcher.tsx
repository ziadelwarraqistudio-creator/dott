"use client";

import { useI18n } from "../i18n/language-provider";

export function LanguageSwitcher() {
  const { t, language, setLanguage } = useI18n();
  return <div className="language-switch" role="group" aria-label={t("nav.language")} dir="ltr">
    <button type="button" lang="en" aria-pressed={language === "en"} onClick={() => setLanguage("en")}>EN</button>
    <button type="button" lang="ar" aria-pressed={language === "ar"} onClick={() => setLanguage("ar")}>AR</button>
  </div>;
}
