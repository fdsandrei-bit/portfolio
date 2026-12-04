import { IMG_AR } from '../content/cases';
import { IMG_SIZES } from '../content/img-sizes';

/**
 * srcset for a case image: the resized copies made by scripts/make-sizes.py
 * plus the original (its width read from IMG_AR). Undefined when the image
 * has no copies, so the plain src is used.
 */
export function srcSetFor(src: string): string | undefined {
  const widths = IMG_SIZES[src];
  if (!widths) return undefined;
  const stem = src.replace(/^.*\//, '').replace(/\.[a-z]+$/, '');
  const list = widths.map((w) => `assets/sized/${stem}-${w}.avif ${w}w`);
  const full = Number(IMG_AR[src]?.split('/')[0]);
  if (full) list.push(`${src} ${full}w`);
  return list.join(', ');
}

/**
 * sizes for a frame in an image set of `cols` columns. The set is at most
 * 868 px wide; between 800 and 1200 px it is about 70% of the viewport (side
 * navigation), and below that the full width minus the gutters.
 */
export const frameSizes = (cols: number) =>
  `(min-width: 1200px) ${Math.round(868 / cols)}px, (min-width: 800px) ${Math.round(70 / cols)}vw, calc((100vw - 32px) / ${cols})`;
