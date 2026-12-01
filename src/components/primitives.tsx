import type { ReactNode } from 'react';
import { LINKEDIN } from '../content/strings';
import { useApp } from '../lib/app-context';

/** Screen-reader suffix for links that open a new tab. */
export function NewTab() {
  const { t } = useApp();
  return <span className="sr-only"> {t.newTab}</span>;
}

export function LinkedInButton() {
  return (
    <a className="btn btn--secondary" href={LINKEDIN} target="_blank" rel="noopener">
      LinkedIn
      <NewTab /> ↗
    </a>
  );
}

/** The bordered "in" mark used in the header. */
export function LinkedInIcon({ liquid }: { liquid?: boolean }) {
  const { t } = useApp();
  return (
    <a className="li-link" href={LINKEDIN} target="_blank" rel="noopener" aria-label={t.liLabel} data-liquid-item={liquid || undefined}>
      <span aria-hidden="true">in</span>
    </a>
  );
}

export function TagList({ tags, label }: { tags: string[]; label?: string }) {
  return (
    <ul className="tags" aria-label={label}>
      {tags.map((tg) => (
        <li key={tg} className="tag">
          {tg}
        </li>
      ))}
    </ul>
  );
}

export function ThemeToggle({ className }: { className: string }) {
  const { t, isDark, toggleTheme } = useApp();
  return (
    <button type="button" className={className} aria-pressed={isDark} onClick={toggleTheme}>
      <span aria-hidden="true" className="theme-dot" />
      {t.themeLabel}
    </button>
  );
}

export function Badge({ children }: { children: ReactNode }) {
  return <span className="badge">{children}</span>;
}
