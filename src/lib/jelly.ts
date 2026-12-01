/*
 * Jelly hover for buttons.
 *
 * One delegated listener drives every element matching JELLY_SELECTOR: on
 * hover it sets off a damped squash-and-stretch, pointer movement adds a
 * wobble and a lean in proportion to its speed, and leaving gives a last
 * small bounce. Elements always settle back to their exact shape (the inline
 * transform is cleared). Off under prefers-reduced-motion.
 */

export const JELLY_SELECTOR = [
  '.btn:not(.btn--disabled)',
  '.menu-btn',
  '.btn-quiet',
  '.chip',
  '.site-footer__copy-btn',
  '.carousel__toggle',
  '.lightbox__arrow',
].join(',');

const STIFFNESS = 0.2;
const DAMPING = 0.8;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** e: stretch (scaleX 1+e, scaleY 1-e); k: lean in degrees. */
type Sim = { e: number; ve: number; k: number; vk: number; lastX: number | null; raf: number };

const sims = new WeakMap<HTMLElement, Sim>();
const simOf = (el: HTMLElement) => {
  let s = sims.get(el);
  if (!s) sims.set(el, (s = { e: 0, ve: 0, k: 0, vk: 0, lastX: null, raf: 0 }));
  return s;
};

function run(el: HTMLElement) {
  const s = simOf(el);
  if (s.raf) return;
  const tick = () => {
    s.ve = (s.ve - s.e * STIFFNESS) * DAMPING;
    s.e = clamp(s.e + s.ve, -0.12, 0.12);
    s.vk = (s.vk - s.k * STIFFNESS) * DAMPING;
    s.k = clamp(s.k + s.vk, -8, 8);
    const settled = Math.abs(s.e) + Math.abs(s.ve) < 0.0004 && Math.abs(s.k) + Math.abs(s.vk) < 0.02;
    el.style.transform = settled || !el.isConnected ? '' : `scale(${1 + s.e}, ${1 - s.e}) skewX(${s.k}deg)`;
    s.raf = settled || !el.isConnected ? 0 : requestAnimationFrame(tick);
  };
  s.raf = requestAnimationFrame(tick);
}

export function installJelly(root: Document = document) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current: HTMLElement | null = null;
  const find = (t: EventTarget | null) => (t instanceof Element ? (t.closest(JELLY_SELECTOR) as HTMLElement | null) : null);

  const leave = (el: HTMLElement) => {
    const s = simOf(el);
    s.lastX = null;
    s.ve -= 0.03;
    run(el);
  };

  const onOver = (e: PointerEvent) => {
    if (reduced.matches) return;
    const el = find(e.target);
    if (el === current) return;
    if (current) leave(current);
    current = el;
    if (!el) return;
    const s = simOf(el);
    s.lastX = e.clientX;
    s.ve += 0.05;
    run(el);
  };
  const onMove = (e: PointerEvent) => {
    if (reduced.matches || !current) return;
    const s = simOf(current);
    const dx = s.lastX === null ? 0 : e.clientX - s.lastX;
    s.lastX = e.clientX;
    s.ve += Math.min(Math.abs(dx) * 0.0012, 0.012);
    s.vk += clamp(-dx * 0.12, -1.2, 1.2);
    run(current);
  };
  const onOut = (e: PointerEvent) => {
    if (!current) return;
    const to = e.relatedTarget instanceof Node ? e.relatedTarget : null;
    if (to && current.contains(to)) return;
    if (!reduced.matches) leave(current);
    current = find(to);
  };

  root.addEventListener('pointerover', onOver);
  root.addEventListener('pointermove', onMove, { passive: true });
  root.addEventListener('pointerout', onOut);
  return () => {
    root.removeEventListener('pointerover', onOver);
    root.removeEventListener('pointermove', onMove);
    root.removeEventListener('pointerout', onOut);
  };
}
