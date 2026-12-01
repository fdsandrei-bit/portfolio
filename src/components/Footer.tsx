import { EMAIL, LINKEDIN } from '../content/strings';
import { useApp } from '../lib/app-context';
import { href } from '../lib/router';
import { LangSwitch } from './LangSwitch';
import { NewTab, ThemeToggle } from './primitives';

export function Footer() {
  const { t, lang, copyEmail, copyLabel } = useApp();
  return (
    <footer className="site-footer">
      <div className="container site-footer__grid">
        <div className="site-footer__col">
          <p className="eyebrow">{t.footer.talk}</p>
          <a className="site-footer__email" href={`mailto:${EMAIL}`}>
            {EMAIL}
          </a>
          <button type="button" className="site-footer__copy-btn" onClick={copyEmail}>
            {copyLabel}
          </button>
        </div>
        <nav aria-label={t.footer.navLabel}>
          <ul className="list-reset">
            <li>
              <a href={href(lang, 'work')}>{t.nav.work}</a>
            </li>
            <li>
              <a href={href(lang, 'about')}>{t.nav.about}</a>
            </li>
            <li>
              <a href={LINKEDIN} target="_blank" rel="noopener">
                LinkedIn
                <NewTab /> ↗
              </a>
            </li>
          </ul>
        </nav>
        <div className="site-footer__col" style={{ gap: 8 }}>
          <p className="eyebrow">{t.footer.prefs}</p>
          <LangSwitch className="lang-link" />
          <ThemeToggle className="site-footer__theme" />
        </div>
      </div>
      <div className="container site-footer__legal">© 2026 Andrei Levandoski</div>
    </footer>
  );
}
