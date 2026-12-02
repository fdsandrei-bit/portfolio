/*
 * App-wide state: language + copy, route, theme, the polite live region
 * and the shared "copy email" action.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { EMAIL, STRINGS, type Lang, type Strings } from '../content/strings';
import { store } from './storage';
import type { Route } from './router';

type AppState = {
  route: Route;
  lang: Lang;
  t: Strings;
  isDark: boolean;
  toggleTheme: () => void;
  announce: (msg: string) => void;
  copyEmail: () => void;
  copyLabel: string;
};

const Ctx = createContext<AppState | null>(null);

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside <AppProvider>');
  return v;
}

export function AppProvider({ route, children }: { route: Route; children: ReactNode }) {
  const lang = route.lang;
  const t = STRINGS[lang];
  const [isDark, setDark] = useState(() => document.documentElement.getAttribute('data-theme') === 'dark');
  const [live, setLive] = useState('');
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number>(undefined);

  const toggleTheme = useCallback(() => {
    setDark((d) => {
      const next = !d;
      document.documentElement.setAttribute('data-theme', next ? 'dark' : 'light');
      store.set('al.theme', next ? 'dark' : 'light');
      return next;
    });
  }, []);

  const announce = useCallback((msg: string) => {
    setLive('');
    window.setTimeout(() => setLive(msg), 60);
  }, []);

  const copyEmail = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = EMAIL;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch {
        /* ignore */
      }
      ta.remove();
    }
    setCopied(true);
    announce(t.copiedLive);
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 2500);
  }, [announce, t]);

  useEffect(() => {
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
    // The site has its own EN/PT copy; keep browsers from auto-translating it.
    document.documentElement.setAttribute('translate', 'no');
    document.documentElement.classList.add('notranslate');
  }, [lang]);

  const value = useMemo<AppState>(
    () => ({ route, lang, t, isDark, toggleTheme, announce, copyEmail, copyLabel: copied ? t.copied : t.copy }),
    [route, lang, t, isDark, toggleTheme, announce, copyEmail, copied],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <p role="status" aria-live="polite" className="sr-only">
        {live}
      </p>
    </Ctx.Provider>
  );
}
