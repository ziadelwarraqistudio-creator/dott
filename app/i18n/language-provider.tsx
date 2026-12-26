"use client";

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { en, type TranslationKey } from "./en";
import { ar } from "./ar";

export type Language = "en" | "ar";
const storageKey = "dott-language";
const eventName = "dott-language-change";
let fallback: Language = "en";
function snapshot(): Language {
  try {
    const stored = localStorage.getItem(storageKey);
    return stored === "ar" || stored === "en" ? stored : fallback;
  } catch { return fallback; }
}
function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(eventName, notify);
  return () => { window.removeEventListener("storage", notify); window.removeEventListener(eventName, notify); };
}
function setLanguage(language: Language) {
  fallback = language;
  try { localStorage.setItem(storageKey, language); } catch { /* Storage may be disabled. */ }
  window.dispatchEvent(new Event(eventName));
}
type I18n = { language: Language; setLanguage: (language: Language) => void; t: (key: TranslationKey) => string };
const Context = createContext<I18n | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const language = useSyncExternalStore(subscribe, snapshot, () => "en" as const);
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);
  const value = useMemo<I18n>(() => {
    const dictionary = language === "ar" ? ar : en;
    return { language, setLanguage, t: (key) => dictionary[key] };
  }, [language]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useI18n() {
  const context = useContext(Context);
  if (!context) throw new Error("useI18n requires LanguageProvider");
  return context;
}
