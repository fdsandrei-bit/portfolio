/*
 * Primary button with a jelly hover.
 *
 * The button itself wobbles like jelly: entering it sets off a damped
 * squash-and-stretch, moving the pointer over it adds a wobble and a lean in
 * proportion to the pointer's speed, and leaving gives a last small bounce.
 * It always settles back to its exact shape. Off under prefers-reduced-motion.
 */
import { useEffect, useRef, type AnchorHTMLAttributes, type PointerEvent } from 'react';

const STIFFNESS = 0.2;
const DAMPING = 0.8;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** e: stretch (scaleX 1+e, scaleY 1-e); k: lean in degrees. */
type Sim = { e: number; ve: number; k: number; vk: number; lastX: number | null; raf: number };

export function PrimaryLink({ className, children, onPointerEnter, onPointerMove, onPointerLeave, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const root = useRef<HTMLAnchorElement>(null);
  const sim = useRef<Sim>({ e: 0, ve: 0, k: 0, vk: 0, lastX: null, raf: 0 });

  useEffect(() => () => cancelAnimationFrame(sim.current.raf), []);

  const tick = () => {
    const s = sim.current;
    s.ve = (s.ve - s.e * STIFFNESS) * DAMPING;
    s.e = clamp(s.e + s.ve, -0.12, 0.12);
    s.vk = (s.vk - s.k * STIFFNESS) * DAMPING;
    s.k = clamp(s.k + s.vk, -8, 8);

    const settled = Math.abs(s.e) + Math.abs(s.ve) < 0.0004 && Math.abs(s.k) + Math.abs(s.vk) < 0.02;
    if (root.current) root.current.style.transform = settled ? '' : `scale(${1 + s.e}, ${1 - s.e}) skewX(${s.k}deg)`;
    s.raf = settled ? 0 : requestAnimationFrame(tick);
  };
  const kick = () => {
    if (!sim.current.raf) sim.current.raf = requestAnimationFrame(tick);
  };
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return (
    <a
      {...rest}
      ref={root}
      className={`btn btn--primary${className ? ' ' + className : ''}`}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        if (reduced()) return;
        const s = sim.current;
        s.lastX = e.clientX;
        s.ve += 0.05;
        kick();
      }}
      onPointerMove={(e: PointerEvent<HTMLAnchorElement>) => {
        onPointerMove?.(e);
        if (reduced()) return;
        const s = sim.current;
        const dx = s.lastX === null ? 0 : e.clientX - s.lastX;
        s.lastX = e.clientX;
        s.ve += Math.min(Math.abs(dx) * 0.0012, 0.012);
        s.vk += clamp(-dx * 0.12, -1.2, 1.2);
        kick();
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e);
        if (reduced()) return;
        const s = sim.current;
        s.lastX = null;
        s.ve -= 0.03;
        kick();
      }}
    >
      {children}
    </a>
  );
}
