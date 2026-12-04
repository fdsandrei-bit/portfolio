import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { IMG_AR } from '../content/cases';
import { useApp } from '../lib/app-context';
import { Icon } from './Icon';

export type LightboxImage = { src: string; alt: string; caption: string };

type Props = {
  images: LightboxImage[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
};

/** Modal image viewer. ←/→ step through the case's images, Esc closes. */
export function Lightbox({ images, index, onIndex, onClose }: Props) {
  const { t } = useApp();
  const closeRef = useRef<HTMLButtonElement>(null);
  const img = images[index];
  const multi = images.length > 1;
  const step = (d: number) => onIndex((index + d + images.length) % images.length);

  useEffect(() => {
    const returnTo = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    // Hide the floating coffee button while open: it sits above everything and
    // would cover the pager arrows (see .lightbox-open in global.css).
    document.documentElement.classList.add('lightbox-open');
    return () => {
      document.documentElement.classList.remove('lightbox-open');
      returnTo?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (multi && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        e.preventDefault();
        step(e.key === 'ArrowRight' ? 1 : -1);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  // Rendered into <body> so it sits above the sticky header, the coffee widget
  // and any stacking context the page content creates.
  return createPortal(
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lb-cap"
      onClick={onClose}
      onKeyDown={(e) => {
        // Keep focus inside the dialog.
        if (e.key === 'Tab' && !(e.target as HTMLElement).closest('figcaption')) {
          e.preventDefault();
          closeRef.current?.focus();
        }
      }}
    >
      <figure onClick={(e) => e.stopPropagation()}>
        <div
          className="lightbox__img"
          role="img"
          aria-label={img.alt}
          style={{ aspectRatio: IMG_AR[img.src] ?? '16 / 9', backgroundImage: `url("${img.src}")` }}
        />
        <figcaption>
          <span id="lb-cap" className="lightbox__caption">
            {img.caption}
          </span>
          {multi && (
            <span className="lightbox__pager">
              <button type="button" className="lightbox__arrow" onClick={() => step(-1)} aria-label={t.lightbox.prev} title="←">
                <Icon name="chevron_left" className="icon--lg" />
              </button>
              <span aria-live="polite" className="lightbox__pos">
                {index + 1} / {images.length}
              </span>
              <button type="button" className="lightbox__arrow" onClick={() => step(1)} aria-label={t.lightbox.next} title="→">
                <Icon name="chevron_right" className="icon--lg" />
              </button>
            </span>
          )}
          <button ref={closeRef} type="button" className="btn btn--secondary btn--label" onClick={onClose}>
            {t.close} ✕
          </button>
        </figcaption>
      </figure>
    </div>,
    document.body,
  );
}
