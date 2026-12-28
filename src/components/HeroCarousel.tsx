/*
 * Hero carousel: one case at a time. Cards slide left every 2.8s; the
 * outgoing card shrinks and fades as the next one slides in. Pauses on hover/focus, via its button, and when
 * the user prefers reduced motion.
 */
import { useEffect, useRef, useState } from 'react';
import { useApp } from '../lib/app-context';
import type { CaseCardData } from '../lib/case-card';
import { useReducedMotion } from '../lib/hooks';
import { Device } from './Device';
import { Badge } from './primitives';

const INTERVAL = 2800;
const SETTLE = 750;

export function HeroCarousel({ cases }: { cases: CaseCardData[] }) {
  const { t } = useApp();
  const reduced = useReducedMotion();
  const [idx, setIdx] = useState(0);
  const [settled, setSettled] = useState(true);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const settleTimer = useRef<number>(undefined);
  const n = cases.length;

  useEffect(() => {
    if (paused || hover || reduced) return;
    const id = window.setInterval(() => {
      setIdx((i) => (i + 1) % n);
      setSettled(false);
      window.clearTimeout(settleTimer.current);
      settleTimer.current = window.setTimeout(() => setSettled(true), SETTLE);
    }, INTERVAL);
    return () => window.clearInterval(id);
  }, [paused, hover, reduced, n]);

  useEffect(() => () => window.clearTimeout(settleTimer.current), []);

  return (
    <div
      className="carousel"
      aria-roledescription="carousel"
      aria-label={t.car.label}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
    >
      {cases.map((c, i) => {
        const p = (i - idx + n) % n;
        const leaving = p === n - 1 && !settled;
        return (
          <a
            key={c.slug}
            href={c.href}
            aria-label={`${c.name} — ${c.client}`}
            className="carousel__item zoom-on-hover"
            style={{
              transform: leaving ? 'translateX(-24px) scale(0.82)' : `translateX(calc(${p} * 100%)) scale(1)`,
              opacity: leaving ? 0 : 1,
              transition: p === n - 1 && settled ? 'none' : 'transform .7s cubic-bezier(.2,0,0,1), opacity .5s ease',
              zIndex: leaving ? 0 : n - p,
            }}
          >
            <span className="carousel__meta">
              <span>{c.client}</span>
              {c.hasBadge && <Badge>{c.status}</Badge>}
            </span>
            <span className="carousel__name">{c.name}</span>
            <span aria-hidden="true" className="carousel__stage" style={{ background: c.tone }}>
              <Device kind={c.kind} src={c.device} mockup={c.mockup} mockupWidth={c.mockupWidth} size="carousel" />
            </span>
          </a>
        );
      })}
      {!reduced && (
        <button
          type="button"
          className="carousel__toggle"
          onClick={() => setPaused((v) => !v)}
          aria-pressed={paused}
          aria-label={paused ? t.car.play : t.car.pause}
        >
          {paused ? '▶' : '❚❚'}
        </button>
      )}
    </div>
  );
}
