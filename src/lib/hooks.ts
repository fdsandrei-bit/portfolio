import { useEffect, useState } from 'react';

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return matches;
}

export const useReducedMotion = () => useMediaQuery('(prefers-reduced-motion: reduce)');
/** ≥ 640px: full header nav + hero carousel. */
export const useWide = () => useMediaQuery('(min-width: 640px)');
/** ≥ 1024px: sticky table of contents on case pages. */
export const useDesktop = () => useMediaQuery('(min-width: 1024px)');
