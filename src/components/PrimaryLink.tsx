/*
 * Primary button with an interactive liquid hover.
 *
 * While hovered, a drop follows the pointer with spring physics. The drop and
 * the button's pill run through an SVG goo filter, so the drop merges with the
 * edge and the surface bulges toward the pointer. Fast sideways movement
 * stretches the drop and skews the pill (sloshing); a gloss highlight tracks
 * the pointer. Mouse only, and off under prefers-reduced-motion.
 */
import { useEffect, useId, useRef, type AnchorHTMLAttributes, type PointerEvent } from 'react';

const SPRING = 0.14;
const DAMPING = 0.68;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

type Sim = { x: number; y: number; vx: number; vy: number; tx: number; ty: number; s: number; ts: number; raf: number };

export function PrimaryLink({ className, children, onPointerEnter, onPointerMove, onPointerLeave, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const filterId = `btn-goo-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const root = useRef<HTMLAnchorElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const drop = useRef<HTMLSpanElement>(null);
  const gloss = useRef<HTMLSpanElement>(null);
  const sim = useRef<Sim>({ x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, s: 0, ts: 0, raf: 0 });

  useEffect(() => () => cancelAnimationFrame(sim.current.raf), []);

  const tick = () => {
    const s = sim.current;
    s.vx = (s.vx + (s.tx - s.x) * SPRING) * DAMPING;
    s.vy = (s.vy + (s.ty - s.y) * SPRING) * DAMPING;
    s.x += s.vx;
    s.y += s.vy;
    s.s += (s.ts - s.s) * 0.16;

    const stretch = Math.min(0.45, Math.abs(s.vx) / 20);
    // The spring can overshoot; never draw the drop past the pill's ends.
    const w = root.current?.offsetWidth ?? 0;
    const h = root.current?.offsetHeight ?? 0;
    const dx = w ? clamp(s.x, h * 0.4, w - h * 0.4) : s.x;
    if (drop.current) {
      drop.current.style.transform = `translate(${dx}px, ${s.y}px) translate(-50%, -50%) scale(${s.s * (1 + stretch)}, ${s.s * (1 - stretch * 0.35)})`;
    }
    if (pill.current) {
      const squash = Math.min(0.05, Math.abs(s.vx) / 260);
      pill.current.style.transform = `scale(${1 + squash}, ${1 - squash}) skewX(${clamp(-s.vx * 0.3, -5, 5)}deg)`;
    }
    if (gloss.current) {
      gloss.current.style.setProperty('--gx', `${dx}px`);
      gloss.current.style.setProperty('--gy', `${s.y}px`);
      gloss.current.style.opacity = String(s.s);
    }

    const moving = Math.abs(s.vx) + Math.abs(s.vy) > 0.05 || Math.abs(s.ts - s.s) > 0.005;
    s.raf = moving ? requestAnimationFrame(tick) : 0;
  };
  const kick = () => {
    if (!sim.current.raf) sim.current.raf = requestAnimationFrame(tick);
  };

  const local = (e: PointerEvent<HTMLAnchorElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { px: e.clientX - r.left, py: e.clientY - r.top, w: r.width, h: r.height };
  };
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const aim = (e: PointerEvent<HTMLAnchorElement>) => {
    const { px, py, w, h } = local(e);
    const s = sim.current;
    // Keep the drop inside the pill so the bulge stays subtle at the ends.
    s.tx = clamp(px, h * 0.45, w - h * 0.45);
    // Pull the drop toward the pointer's edge so the surface bulges there.
    s.ty = h / 2 + clamp(py - h / 2, -h / 2, h / 2) * 0.45;
  };

  return (
    <a
      {...rest}
      ref={root}
      className={`btn btn--primary liquid-btn${className ? ' ' + className : ''}`}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        if (e.pointerType !== 'mouse' || reduced()) return;
        const { px, h } = local(e);
        const s = sim.current;
        s.x = px;
        s.y = h / 2;
        s.vx = s.vy = 0;
        s.ts = 1;
        if (drop.current) drop.current.style.setProperty('--d', `${h * 1.08}px`);
        aim(e);
        kick();
      }}
      onPointerMove={(e) => {
        onPointerMove?.(e);
        if (e.pointerType !== 'mouse' || reduced()) return;
        aim(e);
        kick();
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e);
        const s = sim.current;
        s.ts = 0;
        if (root.current) {
          s.tx = root.current.offsetWidth / 2;
          s.ty = root.current.offsetHeight / 2;
        }
        kick();
      }}
    >
      <span aria-hidden="true" className="liquid-btn__body" style={{ filter: `url(#${filterId})` }}>
        <svg width="0" height="0" style={{ position: 'absolute' }} focusable="false">
          <filter id={filterId} x="-20%" y="-60%" width="140%" height="220%" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" result="goo" />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </svg>
        <span ref={pill} className="liquid-btn__pill" />
        <span ref={drop} className="liquid-btn__drop" />
      </span>
      <span ref={gloss} aria-hidden="true" className="liquid-btn__gloss" />
      {children}
    </a>
  );
}
