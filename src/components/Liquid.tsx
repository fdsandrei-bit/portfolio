/*
 * Liquid indicator for menus.
 *
 * Renders blobs behind the items of a container and runs them through an SVG
 * "goo" filter (blur + alpha threshold), so blobs that come close merge like
 * liquid:
 *  - active blob: sits under the selected item. When the selection changes,
 *    its leading edge moves first and the trailing edge catches up, while a
 *    droplet lags behind and is pulled back in.
 *  - hover blob: flows out of the active blob to the hovered/focused item and
 *    is absorbed back into it when the pointer leaves.
 *
 * Usage: render <Liquid activeIndex /> as a direct child of the menu container
 * (which needs `position: relative`), mark each item with `data-liquid-item`
 * and keep items above the layer (`position: relative; z-index: 1`).
 * Colours come from --liquid-on and --liquid-hover set on the container.
 * Pass `from` (an element outside the container, e.g. the button that opened
 * a menu) to have the active blob drip out of it when the layer mounts, and
 * `hover={false}` to keep only the active blob (no hover liquid).
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';

type Box = { l: number; t: number; r: number; b: number };
type Blob = Box & { tr: string };

const LEAD = '0.25s cubic-bezier(.3,.8,.4,1)';
const TRAIL = '0.45s cubic-bezier(.65,0,.25,1)';
const TAIL = '0.56s cubic-bezier(.65,0,.25,1) .03s';

/** Per-edge transitions: the edges facing the direction of travel lead. */
function flow(from: Box | null, to: Box, tail = false): string {
  if (!from) return 'none';
  if (tail) return ['left', 'right', 'top', 'bottom'].map((p) => `${p} ${TAIL}`).join(',');
  const right = to.l > from.l;
  const down = to.t > from.t;
  return [
    `left ${right ? TRAIL : LEAD}`,
    `right ${right ? LEAD : TRAIL}`,
    `top ${down ? TRAIL : LEAD}`,
    `bottom ${down ? LEAD : TRAIL}`,
  ].join(',');
}

const collapse = (b: Box): Box => {
  const cx = (b.l + b.r) / 2;
  const cy = (b.t + b.b) / 2;
  return { l: cx, r: cx, t: cy, b: cy };
};

export function Liquid({ activeIndex, from, hover: hoverEnabled = true }: { activeIndex: number; from?: RefObject<HTMLElement | null>; hover?: boolean }) {
  const filterId = `goo-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const layerRef = useRef<HTMLDivElement>(null);
  const containerOf = () => layerRef.current?.parentElement ?? null;
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [hover, setHover] = useState(-1);
  const [moving, setMoving] = useState(false);
  const prev = useRef<{ active: Box | null; hover: Box | null; tail: Box | null }>({ active: null, hover: null, tail: null });
  const movingTimer = useRef<number>(undefined);
  const [entering, setEntering] = useState(!!from);
  const source = useRef<Box | null>(null);

  // Measure item boxes relative to the container's padding box.
  const measure = useCallback(() => {
    const c = containerOf();
    if (!c) return;
    const cr = c.getBoundingClientRect();
    const rel = (el: Element): Box => {
      const r = el.getBoundingClientRect();
      const l = r.left - cr.left - c.clientLeft;
      const t = r.top - cr.top - c.clientTop;
      return { l, t, r: l + r.width, b: t + r.height };
    };
    if (from?.current && !source.current) source.current = rel(from.current);
    const items = [...c.querySelectorAll<HTMLElement>('[data-liquid-item]')];
    setSize({ w: c.clientWidth, h: c.clientHeight });
    setBoxes(items.map(rel));
  }, [from]);

  useLayoutEffect(() => {
    measure();
    const c = containerOf();
    if (!c) return;
    const ro = new ResizeObserver(measure);
    ro.observe(c);
    c.querySelectorAll('[data-liquid-item]').forEach((el) => ro.observe(el));
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro.disconnect();
  }, [measure]);

  // Track the hovered / keyboard-focused item (skipped with hover={false}).
  useEffect(() => {
    const c = containerOf();
    if (!c || !hoverEnabled) return;
    const indexOf = (target: EventTarget | null) => {
      const el = (target as HTMLElement | null)?.closest?.('[data-liquid-item]');
      return el ? [...c.querySelectorAll('[data-liquid-item]')].indexOf(el) : -1;
    };
    const over = (e: Event) => {
      const i = indexOf(e.target);
      if (i >= 0) setHover(i);
    };
    const leave = () => setHover(-1);
    const focusIn = (e: FocusEvent) => {
      if ((e.target as HTMLElement).matches(':focus-visible')) over(e);
    };
    const focusOut = (e: FocusEvent) => {
      if (!c.contains(e.relatedTarget as Node)) leave();
    };
    c.addEventListener('pointerover', over);
    c.addEventListener('pointerleave', leave);
    c.addEventListener('focusin', focusIn);
    c.addEventListener('focusout', focusOut);
    return () => {
      c.removeEventListener('pointerover', over);
      c.removeEventListener('pointerleave', leave);
      c.removeEventListener('focusin', focusIn);
      c.removeEventListener('focusout', focusOut);
    };
  }, [hoverEnabled]);

  // Thin the liquid briefly while the selection travels.
  const lastActive = useRef(activeIndex);
  useEffect(() => {
    if (lastActive.current === activeIndex) return;
    lastActive.current = activeIndex;
    setMoving(true);
    window.clearTimeout(movingTimer.current);
    movingTimer.current = window.setTimeout(() => setMoving(false), 270);
    return () => window.clearTimeout(movingTimer.current);
  }, [activeIndex]);

  // Entering: show the active blob on the source first, then let it flow in.
  useEffect(() => {
    if (!entering || !boxes.length) return;
    let id = requestAnimationFrame(() => (id = requestAnimationFrame(() => setEntering(false))));
    return () => cancelAnimationFrame(id);
  }, [entering, boxes.length]);

  const target = boxes[activeIndex] ?? null;
  const activeBox = entering && source.current && target ? source.current : target;
  const hoverTarget = boxes[hover] ?? null;
  // With no hover, the hover blob is absorbed into the active item (or vanishes in place).
  const hoverBox = hoverTarget ?? (activeBox ? collapse(activeBox) : prev.current.hover ? collapse(prev.current.hover) : null);

  const active: Blob | null = activeBox && { ...activeBox, tr: flow(prev.current.active, activeBox) + ', transform .22s ease' };
  const tail: Blob | null = activeBox && { ...activeBox, tr: flow(prev.current.tail, activeBox, true) };
  const hov: Blob | null = hoverBox && { ...hoverBox, tr: flow(prev.current.hover, hoverBox) };

  useEffect(() => {
    prev.current = { active: activeBox, hover: hoverBox, tail: activeBox };
  });

  const style = (b: Blob, extra?: CSSProperties): CSSProperties => ({
    left: b.l,
    top: b.t,
    right: size.w - b.r,
    bottom: size.h - b.b,
    transition: b.tr,
    ...extra,
  });

  return (
    <div ref={layerRef} aria-hidden="true" className="liquid" style={{ filter: `url(#${filterId})` }}>
      <svg width="0" height="0" style={{ position: 'absolute' }} focusable="false">
        <defs>
          <filter id={filterId} x="-20%" y="-60%" width="140%" height="220%" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="goo" />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>
      {hov && <span className="liquid__blob liquid__blob--hover" style={style(hov)} />}
      {tail && <span className="liquid__blob liquid__blob--tail" style={style(tail)} />}
      {active && <span className={`liquid__blob liquid__blob--on${moving ? ' is-moving' : ''}`} style={style(active)} />}
    </div>
  );
}
