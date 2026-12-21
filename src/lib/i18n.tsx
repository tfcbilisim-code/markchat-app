import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { CATALOGS } from "./locales";

export const LANGUAGES = [
  { id: "tr", name: "Türkçe", format: "tr-TR" },
  { id: "en", name: "English", format: "en-US" },
  { id: "ru", name: "Русский", format: "ru-RU" },
  { id: "pt", name: "Português", format: "pt-PT" },
  { id: "pt-BR", name: "Português (Brasil)", format: "pt-BR" },
  { id: "id", name: "Bahasa Indonesia", format: "id-ID" },
] as const;
export type Locale = (typeof LANGUAGES)[number]["id"];
export const LANGUAGE_KEY = "markchat-language";
export function normalizeLocale(value: unknown): Locale {
  return LANGUAGES.find((language) => language.id === value)?.id ?? "tr";
}

/** Preserve whitespace and interpolate only explicitly supplied interface values. Turkish is the source; a missing entry stays Turkish. */
export function translate(locale: Locale, source: string, values: Record<string, string | number> = {}): string {
  const key = source.trim();
  const copy = CATALOGS[locale]?.[key] ?? key;
  const text = source.slice(0, source.indexOf(key)) + copy + source.slice(source.indexOf(key) + key.length);
  return text.replace(/\{(\w+)\}/g, (match, name: string) => String(values[name] ?? match));
}

/* Screens are written in Turkish; the visible page is translated in place, so every screen follows the chosen language.
   Anything inside translate="no" (player-written text, names) is left alone. */
const ATTRIBUTES = ["placeholder", "aria-label", "title", "alt"] as const;
type Swap = { source: string; shown: string };
const textSwaps = new WeakMap<Node, Swap>();
const attributeSwaps = new WeakMap<Element, Map<string, Swap>>();

/** The source to translate from: the remembered Turkish when the node still shows our last translation. */
function sourceOf(current: string, swap: Swap | undefined): string {
  return swap && swap.shown === current ? swap.source : current;
}
function skipped(element: Element | null): boolean {
  return !element || element.closest('[translate="no"], script, style, textarea, [contenteditable="true"]') !== null;
}
function translateText(node: Node, locale: Locale) {
  const current = node.nodeValue ?? "";
  if (!current.trim() || skipped(node.parentElement)) return;
  const source = sourceOf(current, textSwaps.get(node));
  const shown = translate(locale, source);
  if (shown !== current) node.nodeValue = shown;
  if (shown !== source) textSwaps.set(node, { source, shown }); else textSwaps.delete(node);
}
function translateAttributes(element: Element, locale: Locale) {
  if (skipped(element)) return;
  for (const name of ATTRIBUTES) {
    const current = element.getAttribute(name);
    if (!current) continue;
    const swaps = attributeSwaps.get(element) ?? new Map<string, Swap>();
    const source = sourceOf(current, swaps.get(name));
    const shown = translate(locale, source);
    if (shown !== current) element.setAttribute(name, shown);
    if (shown !== source) swaps.set(name, { source, shown }); else swaps.delete(name);
    attributeSwaps.set(element, swaps);
  }
}
function translateTree(root: Node, locale: Locale) {
  if (root.nodeType === Node.TEXT_NODE) return translateText(root, locale);
  if (!(root instanceof Element)) return;
  translateAttributes(root, locale);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === Node.TEXT_NODE) translateText(node, locale);
    else if (node instanceof Element) translateAttributes(node, locale);
  }
}
/** Translates the page now and keeps new and changed content translated; returns the stop function. */
function watchPage(locale: Locale): () => void {
  translateTree(document.body, locale);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "characterData") translateText(record.target, locale);
      else if (record.type === "attributes" && record.target instanceof Element) translateAttributes(record.target, locale);
      else record.addedNodes.forEach((node) => translateTree(node, locale));
    }
  });
  observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRIBUTES] });
  return () => observer.disconnect();
}

const defaultContext = { locale: "tr" as Locale, setLocale: (_locale: Locale) => {}, t: (source: string, values?: Record<string, string | number>) => translate("tr", source, values), formatLocale: "tr-TR" as string };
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
  useEffect(() => {
    document.documentElement.lang = locale;
    return watchPage(locale);
  }, [locale]);
  const value = useMemo(() => ({
    locale, setLocale,
    t: (source: string, values?: Record<string, string | number>) => translate(locale, source, values),
    formatLocale: LANGUAGES.find((language) => language.id === locale)?.format ?? "tr-TR",
  }), [locale, setLocale]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
export function useI18n() { return useContext(LanguageContext); }
