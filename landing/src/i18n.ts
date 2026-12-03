import { createContext, useContext } from 'react'

export type Lang = 'de' | 'en'

/** A text in both languages. */
export type L<T = string> = Record<Lang, T>

/** Remembered choice of the DE / EN switch (UI settings of this project live under raci-editor/ui/…). */
export const LANG_STORAGE_KEY = 'raci-editor/ui/landing-lang'

const isLang = (value: unknown): value is Lang => value === 'de' || value === 'en'

/**
 * Language on load: `?lang=` in the address (for sharing a link), then the remembered choice, then
 * the first German or English language of the browser, else German – the language of the app.
 */
export function initialLang(
  search: string = location.search,
  languages: readonly string[] = navigator.languages?.length ? navigator.languages : [navigator.language],
): Lang {
  const param = new URLSearchParams(search).get('lang')
  if (isLang(param)) return param
  try {
    const stored = localStorage.getItem(LANG_STORAGE_KEY)
    if (isLang(stored)) return stored
  } catch {
    // Storage blocked: fall through to the browser.
  }
  for (const language of languages) {
    const base = language.toLowerCase().split('-')[0]
    if (isLang(base)) return base
  }
  return 'de'
}

export function rememberLang(lang: Lang): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang)
  } catch {
    // The choice just isn't remembered.
  }
}

export const LangContext = createContext<Lang>('de')

export const useLang = () => useContext(LangContext)
