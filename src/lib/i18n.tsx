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

type Catalog = Readonly<Record<string, string>>;
type Pattern = { test: RegExp; copy: string };
/* The full catalogs are large, so each language loads on demand in the browser; the small hand-written ones in locales.ts are always there. */
const LOADERS: Record<Exclude<Locale, "tr">, () => Promise<{ default: Catalog }>> = {
  en: () => import("./i18n-catalogs/en"),
  ru: () => import("./i18n-catalogs/ru"),
  pt: () => import("./i18n-catalogs/pt"),
  "pt-BR": () => import("./i18n-catalogs/pt-BR"),
  id: () => import("./i18n-catalogs/id"),
};
const loaded = new Map<string, Catalog>();
const patterns = new Map<string, Pattern[]>();
const patternHits = new Map<string, Map<string, string | null>>();
const literal = (key: string) => key.replace(/\{\d\}/g, "");

/** Adds a language's full catalog. Keys with {0} {1} placeholders also match text built around a number or a name ("12 jeton"). */
export function registerCatalog(locale: Locale, entries: Catalog): void {
  loaded.set(locale, entries);
  patternHits.delete(locale);
  patterns.set(locale, Object.entries(entries)
    .filter(([key]) => /\{\d\}/.test(key) && /\p{L}/u.test(literal(key)))
    .sort((a, b) => literal(b[0]).length - literal(a[0]).length)
    .map(([key, copy]) => ({ copy, test: new RegExp("^" + key.split(/(\{\d\})/).map((part) => (/^\{\d\}$/.test(part) ? "([\\s\\S]+?)" : part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))).join("") + "$") })));
}
const exact = (locale: Locale, key: string): string | undefined => CATALOGS[locale]?.[key] ?? loaded.get(locale)?.[key];
function fromPattern(locale: Locale, key: string): string | null {
  const list = patterns.get(locale);
  if (!list || key.length > 300) return null;
  let hits = patternHits.get(locale);
  if (!hits || hits.size > 3000) patternHits.set(locale, (hits = new Map()));
  const known = hits.get(key);
  if (known !== undefined) return known;
  let result: string | null = null;
  for (const { test, copy } of list) {
    const match = test.exec(key);
    if (!match) continue;
    // Placeholders are numbered in the order they appear in the Turkish source.
    result = copy.replace(/\{(\d)\}/g, (_, n: string) => { const value = match[Number(n) + 1] ?? ""; return exact(locale, value) ?? value; });
    break;
  }
  hits.set(key, result);
  return result;
}

/** Preserve whitespace and interpolate only explicitly supplied interface values. Turkish is the source; a missing entry stays Turkish. */
export function translate(locale: Locale, source: string, values: Record<string, string | number> = {}): string {
  const key = source.trim();
  const copy = locale === "tr" ? key : exact(locale, key) ?? fromPattern(locale, key) ?? key;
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
  const [catalogs, setCatalogs] = useState(0);
  useEffect(() => {
    if (locale === "tr" || loaded.has(locale)) return;
    let live = true;
    void LOADERS[locale]().then((module) => { registerCatalog(locale, module.default); if (live) setCatalogs((n) => n + 1); }).catch(() => { /* The short built-in catalog still applies. */ });
    return () => { live = false; };
  }, [locale]);
  useEffect(() => {
    document.documentElement.lang = locale;
    return watchPage(locale);
  }, [locale, catalogs]);
  const value = useMemo(() => ({
    locale, setLocale,
    t: (source: string, values?: Record<string, string | number>) => translate(locale, source, values),
    formatLocale: LANGUAGES.find((language) => language.id === locale)?.format ?? "tr-TR",
    // catalogs: screens that call t() re-render once the full catalog arrives.
  }), [locale, setLocale, catalogs]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
export function useI18n() { return useContext(LanguageContext); }
