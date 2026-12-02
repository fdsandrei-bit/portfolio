/*
 * Full-bleed illustration behind the Home hero. It covers the page from the
 * top down to just below the hero, blends into the background at its bottom
 * edge, and fades out as the page scrolls (gone once ~60% of its height has
 * scrolled past), so the sections below never sit on top of it.
 */
import { useEffect, useRef } from 'react';

const FADE = 0.6; // fraction of the backdrop height scrolled until fully faded
const BELOW_HERO = 48; // px the backdrop extends below the hero
const IMAGE = 'assets/hero-backdrop-v2.webp';

export function HeroBackdrop() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    let height = window.innerHeight;
    const size = () => {
      const hero = document.querySelector('.hero');
      if (hero && ref.current) {
        height = hero.getBoundingClientRect().bottom + window.scrollY + BELOW_HERO;
        ref.current.style.height = `${height}px`;
      }
    };
    const fade = () => {
      raf = 0;
      const o = Math.max(0, 1 - window.scrollY / (height * FADE));
      if (ref.current) {
        ref.current.style.opacity = o.toFixed(3);
        ref.current.style.visibility = o === 0 ? 'hidden' : '';
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(fade);
    };
    const onResize = () => {
      size();
      onScroll();
    };
    size();
    fade();
    const hero = document.querySelector('.hero');
    const ro = new ResizeObserver(onResize);
    if (hero) ro.observe(hero);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return <div ref={ref} className="hero-backdrop" aria-hidden="true" style={{ backgroundImage: `url("${IMAGE}")` }} />;
}
