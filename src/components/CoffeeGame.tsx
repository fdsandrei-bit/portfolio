/*
 * "Fill me, if you can" coffee mini game (public/fill-me/, see docs/fill-me.md).
 * Self-contained web component: loading the script mounts the floating
 * "Want some coffee?" button. It follows <html data-theme> and <html lang>.
 */
import { useEffect } from 'react';

const SRC = 'fill-me/fill-me.js';

export function CoffeeGame() {
  useEffect(() => {
    if (document.querySelector(`script[data-fill-me]`)) return; // StrictMode / remounts
    const s = document.createElement('script');
    s.src = SRC;
    s.defer = true;
    s.dataset.fillMe = '';
    s.dataset.assets = 'fill-me/assets/';
    document.body.appendChild(s);
  }, []);
  return null;
}
