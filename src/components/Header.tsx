import { useEffect, useRef, useState } from 'react';
import { useApp } from '../lib/app-context';
import { useWide } from '../lib/hooks';
import { href, type Page } from '../lib/router';
import { Icon, type IconName } from './Icon';
import { LampCord } from './LampCord';
import { LangSwitch } from './LangSwitch';
import { Liquid } from './Liquid';
import { LinkedInIcon, ThemeToggle } from './primitives';

const NAV: Page[] = ['home', 'work', 'about', 'contact'];
/** Material Symbols Rounded icon per nav item (filled on the current page). */
const NAV_ICON: Record<string, 'home' | 'work' | 'person' | 'mail'> = { home: 'home', work: 'work', about: 'person', contact: 'mail' };

export function Header() {
  const { t, lang, route } = useApp();
  const wide = useWide();
  const [menu, setMenu] = useState(false);
  const current = route.page === 'case' ? 'work' : route.page;
  const menuBtn = useRef<HTMLButtonElement>(null);

  // Close the menu on navigation, on Escape, and when the layout widens.
  useEffect(() => setMenu(false), [route, wide]);
  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menu]);

  const items = NAV.map((k) => (
    <li key={k}>
      <a href={href(lang, k)} aria-current={current === k ? 'page' : undefined} data-liquid-item>
        <Icon name={`${NAV_ICON[k]}_rounded${current === k ? '_fill' : ''}` as IconName} className="nav-icon" />
        <span className="nav-label">{t.nav[k as keyof typeof t.nav]}</span>
      </a>
    </li>
  ));

  return (
    <header className="site-header">
      <div className={`site-header__bar${menu && !wide ? ' is-open' : ''}`}>
        <div className="site-header__row">
          {wide ? (
            <>
              <nav aria-label={t.navLabel} className="site-nav">
                <Liquid activeIndex={NAV.indexOf(current)} />
                <ul className="list-reset">{items}</ul>
              </nav>
              <span aria-hidden="true" className="site-header__divider" />
              <LangSwitch className="lang-link" />
              <LinkedInIcon />
              <LampCord />
            </>
          ) : (
            <div className={`site-header__compact${menu ? ' is-open' : ''}`}>
              <Liquid activeIndex={menu ? 2 : route.page === 'home' ? 0 : -1} hover={false} />
              <a
                className="site-header__home"
                href={href(lang, 'home')}
                aria-current={route.page === 'home' ? 'page' : undefined}
                data-liquid-item
              >
                {t.nav.home}
              </a>
              <LinkedInIcon liquid />
              <button
                ref={menuBtn}
                type="button"
                className="menu-btn"
                data-liquid-item
                aria-expanded={menu}
                aria-controls="mobile-menu"
                onClick={() => setMenu((m) => !m)}
              >
                {menu ? t.close : t.menu}
              </button>
            </div>
          )}
        </div>
        {!wide && menu && (
          <div id="mobile-menu" className="mobile-menu">
            <nav aria-label={t.navLabel} className="mobile-menu__nav">
              <Liquid activeIndex={NAV.indexOf(current)} from={menuBtn} hover={false} />
              <ul className="list-reset">{items}</ul>
            </nav>
            <div className="mobile-menu__prefs">
              <LangSwitch className="btn-quiet" />
              <ThemeToggle className="btn-quiet" />
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
