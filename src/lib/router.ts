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

export const detectLang = (): Lang =>
  (store.get(LANG_KEY) as Lang | null) ?? (/^pt/i.test(navigator.language || '') ? 'pt' : 'en');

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
    const r = parse(location.hash);
    if (r.redirect) {
      try {
        history.replaceState(null, '', href(r.lang, 'home'));
      } catch {
        /* sandboxed iframes may block this; the route still renders */
      }
    }
    return r;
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
