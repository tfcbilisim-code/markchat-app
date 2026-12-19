import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ENGLISH } from "./translations";

export const LANGUAGES = [{ id: "tr", name: "Türkçe" }, { id: "en", name: "English" }] as const;
export type Locale = (typeof LANGUAGES)[number]["id"];
export const LANGUAGE_KEY = "markchat-language";
export function normalizeLocale(value: unknown): Locale {
  return LANGUAGES.find((language) => language.id === value)?.id ?? "tr";
}

/** Preserve whitespace and interpolate only explicitly supplied interface values. */
export function translate(locale: Locale, source: string, values: Record<string, string | number> = {}): string {
  const key = source.trim();
  const copy = locale === "en" ? ENGLISH[key] ?? key : key;
  const text = source.slice(0, source.indexOf(key)) + copy + source.slice(source.indexOf(key) + key.length);
  return text.replace(/\{(\w+)\}/g, (match, name: string) => String(values[name] ?? match));
}
const defaultContext = { locale: "tr" as Locale, setLocale: (_locale: Locale) => {}, t: (source: string, values?: Record<string, string | number>) => translate("tr", source, values), formatLocale: "tr-TR" };
const LanguageContext = createContext(defaultContext);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, updateLocale] = useState<Locale>("tr");
  useEffect(() => {
    try { updateLocale(normalizeLocale(window.localStorage.getItem(LANGUAGE_KEY))); } catch { /* The default works in private mode. */ }
  }, []);
  const setLocale = useCallback((next: Locale) => {
    updateLocale(next);
    try { window.localStorage.setItem(LANGUAGE_KEY, next); } catch { /* Selection still works for this visit. */ }
  }, []);
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  const value = useMemo(() => ({ locale, setLocale, t: (source: string, values?: Record<string, string | number>) => translate(locale, source, values), formatLocale: locale === "en" ? "en-US" : "tr-TR" }), [locale, setLocale]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
export function useI18n() { return useContext(LanguageContext); }
