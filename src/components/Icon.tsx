/*
 * Material Symbols (Material Design 3), outlined, weight 400, inlined as SVG
 * so no icon font has to load. Paths are for the 0 -960 960 960 viewBox.
 */
const PATHS = {
  chevron_left: 'M560-240 320-480l240-240 56 56-184 184 184 184-56 56Z',
  chevron_right: 'M504-480 320-664l56-56 240 240-240 240-56-56 184-184Z',
} as const;

export type IconName = keyof typeof PATHS;

/** Decorative icon (aria-hidden); size follows `--icon-size` (default 18px, M3 button icon). */
export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg className={`icon${className ? ' ' + className : ''}`} viewBox="0 -960 960 960" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}
