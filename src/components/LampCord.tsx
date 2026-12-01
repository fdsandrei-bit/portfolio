/*
 * Theme switch drawn as a lamp pull-cord: click it, or drag it down ≥ 24px.
 */
import { useRef, useState, type PointerEvent } from 'react';
import { useApp } from '../lib/app-context';

export function LampCord() {
  const { t, isDark, toggleTheme } = useApp();
  const [pull, setPull] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ y: number; moved: boolean } | null>(null);
  const skipClick = useRef(false);
  const clickTimer = useRef<number>(undefined);

  const onDown = (e: PointerEvent<HTMLButtonElement>) => {
    drag.current = { y: e.clientY, moved: false };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    setPull(0);
    setDragging(true);
  };
  const onMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (!drag.current) return;
    const dy = Math.max(0, e.clientY - drag.current.y);
    if (dy > 3) drag.current.moved = true;
    setPull(dy < 36 ? dy : Math.min(60, 36 + (dy - 36) * 0.35));
  };
  const onUp = () => {
    if (!drag.current) return;
    const moved = drag.current.moved;
    drag.current = null;
    if (pull >= 24) {
      toggleTheme();
      skipClick.current = true;
    } else if (moved) skipClick.current = true;
    setPull(0);
    setDragging(false);
  };
  const onClick = () => {
    if (skipClick.current) {
      skipClick.current = false;
      return;
    }
    setPull(22);
    setDragging(false);
    window.clearTimeout(clickTimer.current);
    clickTimer.current = window.setTimeout(() => {
      toggleTheme();
      setPull(0);
    }, 170);
  };

  const len = `${30 + pull}px`;
  return (
    <>
      <span aria-hidden="true" className="cord-quip">
        {isDark ? t.quipDark : t.quipLight}
      </span>
      <button
        type="button"
        className={`cord${dragging ? ' is-dragging' : ''}`}
        aria-pressed={isDark}
        aria-label={t.themeLabel}
        title={isDark ? t.cordOn : t.cordOff}
        onClick={onClick}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <span aria-hidden="true" className="cord__string" style={{ height: len }} />
        <span aria-hidden="true" className="cord__pull" style={{ top: len }} />
      </button>
    </>
  );
}
