/*
 * Hash router: #/en/, #/en/work, #/en/work/<slug>, #/pt/trabalhos/<slug>…
 * Hash URLs keep the site deployable to any static host without rewrites.
 */
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { isSlug, type Slug } from '../content/cases';
import type { Lang } from '../content/strings';
import { store } from './storage';

export type Page = 'home' | 'work' | 'case' | 'about' | 'contact' | '404';
export type Route = { lang: Lang; page: Page; slug?: Slug };

type Section = 'work' | 'about' | 'contact';
const SEG: Record<Lang, Record<Section, string>> = {
  en: { work: 'work', about: 'about', contact: 'contact' },
  pt: { work: 'trabalhos', about: 'sobre', contact: 'contato' },
};

export const LANG_KEY = 'al.lang';

/** Language of the device/browser: Portuguese if it is set to any pt variant, otherwise English. */
export const deviceLang = (): Lang => {
  const primary = (navigator.languages && navigator.languages[0]) || navigator.language || '';
  return /^pt\b/i.test(primary) ? 'pt' : 'en';
};

/**
 * The language a visitor should see: the one they picked with the site's
 * language switch (remembered), otherwise their device's language.
 */
export const detectLang = (): Lang => {
  const saved = store.get(LANG_KEY);
  return saved === 'pt' || saved === 'en' ? saved : deviceLang();
};

export function href(lang: Lang, page: Page, slug?: string): string {
  if (page === 'home') return `#/${lang}/`;
  if (page === '404') return `#/${lang}/404`;
  if (page === 'case') return `#/${lang}/${SEG[lang].work}/${slug}`;
  return `#/${lang}/${SEG[lang][page]}`;
}

export function parse(hash: string): Route & { redirect?: boolean } {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (!parts.length) return { lang: detectLang(), page: 'home', redirect: true };
  const lang = parts[0];
  if (lang !== 'en' && lang !== 'pt') return { lang: detectLang(), page: '404' };
  if (!parts[1]) return { lang, page: 'home' };
  const page = (Object.keys(SEG[lang]) as Section[]).find((k) => SEG[lang][k] === parts[1]);
  if (!page) return { lang, page: '404' };
  if (page === 'work' && parts[2]) return isSlug(parts[2]) ? { lang, page: 'case', slug: parts[2] } : { lang, page: '404' };
  return { lang, page };
}

/** Current route; re-renders on hash change. Redirects the bare URL to the detected language. */
export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => {
    // On arrival, show the visitor's language even if the link says otherwise
    // (e.g. a shared #/en/ link opened on a Portuguese phone): same page, their language.
    const parsed = parse(location.hash);
    const lang = detectLang();
    const r: Route = { ...parsed, lang };
    if (parsed.redirect || parsed.lang !== lang) {
      try {
        history.replaceState(null, '', href(lang, r.page, r.slug));
      } catch {
        /* sandboxed iframes may block this; the route still renders */
      }
    }
    return { lang: r.lang, page: r.page, slug: r.slug };
  });
  useEffect(() => {
    // Page change: the old page is snapshotted and animated out by the View
    // Transitions API where supported (see styles: ::view-transition-*); the
    // new page's blocks animate in with CSS (.page).
    const onHash = () => {
      const next = parse(location.hash);
      const update = () => {
        window.scrollTo(0, 0);
        flushSync(() => setRoute(next));
      };
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (document.startViewTransition && !reduced) document.startViewTransition(update);
      else update();
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return route;
}
