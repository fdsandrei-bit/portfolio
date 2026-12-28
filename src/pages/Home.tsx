import { useRef, useState, type PointerEvent } from 'react';
import { CaseGrid } from '../components/CaseCard';
import { HeroCarousel } from '../components/HeroCarousel';
import { LinkedInButton } from '../components/primitives';
import { EMAIL } from '../content/strings';
import { useApp } from '../lib/app-context';
import { allCases } from '../lib/case-card';
import { useReducedMotion, useWide } from '../lib/hooks';
import { href } from '../lib/router';
import { Icon } from '../components/Icon';

const FEATURED_COUNT = 6;

export function Home() {
  const { t, lang, copyEmail, copyLabel } = useApp();
  const wide = useWide();
  const cases = allCases(lang);

  // Hovering the profile enlarges it and shrinks the headline (CSS). Pin the
  // box height while that happens, so the box keeps its size.
  const unlockTimer = useRef<number>(undefined);
  const lockBox = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.closest<HTMLElement>('.hero__box');
    window.clearTimeout(unlockTimer.current);
    if (box && !box.style.minHeight) box.style.minHeight = `${box.offsetHeight}px`;
  };
  const unlockBox = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.closest<HTMLElement>('.hero__box');
    unlockTimer.current = window.setTimeout(() => box && (box.style.minHeight = ''), 500);
  };

  return (
    <div className="container">
      <section aria-labelledby="hero-title" className="hero">
        <div className="hero__box">
          <div className="profile" onPointerEnter={lockBox} onPointerLeave={unlockBox}>
            <img className="profile__avatar" src="assets/avatar-v2.avif" alt="" width="48" height="48" />
            <p className="profile__text">
              <span className="profile__name">{t.hero.name}</span>
              <span className="profile__role">{t.hero.role}</span>
            </p>
          </div>
          <h1 id="hero-title" className="hero__title">
            {t.hero.h1}
          </h1>
          <p className="hero__sub">{t.hero.sub}</p>
          <div className="btn-row">
            <a className="btn btn--primary" href={href(lang, 'work')}>
              {t.hero.cta}
              <Icon name="chevron_right" />
            </a>
            <LinkedInButton />
          </div>
        </div>
        {wide && <HeroCarousel cases={cases} />}
      </section>

      <section aria-labelledby="hl-title" className="highlights">
        <h2 id="hl-title" className="section-label">
          {t.hlTitle}
        </h2>
        <dl className="stat-grid">
          {t.hl.map(([v, l]) => (
            <div key={l} className="stat">
              <dt>{l}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="feat-title" className="featured">
        <div className="featured__head">
          <div>
            <p className="label">{t.thread}</p>
            <h2 id="feat-title" className="h2">
              {t.featTitle}
            </h2>
          </div>
          <a className="text-link" href={href(lang, 'work')}>
            {t.allWork}
            <Icon name="chevron_right" />
          </a>
        </div>
        <CaseGrid as="ol" cases={cases.slice(0, FEATURED_COUNT)} />
      </section>

      <ExperimentalZone />

      <section aria-labelledby="hc-title" className="contact-block">
        <div>
          <h2 id="hc-title" className="h2">
            {t.contactBlock.title}
          </h2>
          <p className="lead">{t.openTo}</p>
        </div>
        <div className="btn-row">
          <a className="btn btn--primary" href={`mailto:${EMAIL}`}>
            {EMAIL}
          </a>
          <button type="button" className="btn btn--secondary" onClick={copyEmail}>
            {copyLabel}
          </button>
          <LinkedInButton />
        </div>
      </section>
    </div>
  );
}

/** Swappable module for motion experiments; nothing essential lives here. */
function ExperimentalZone() {
  const { t } = useApp();
  const reduced = useReducedMotion();
  const [motion, setMotion] = useState(true);
  const running = motion && !reduced;

  return (
    <section aria-labelledby="exp-title" className="exp">
      <div className="exp__copy">
        <p className="eyebrow" style={{ fontSize: 'var(--fs-sm)' }}>
          {t.exp.label}
        </p>
        <h2 id="exp-title" className="h3">
          {t.exp.title}
        </h2>
        <p className="muted">{t.exp.desc}</p>
        <p className="muted" style={{ fontSize: 'var(--fs-sm)' }}>
          <strong style={{ color: 'var(--ink)', fontWeight: 'var(--w-med)' }}>{t.exp.staticLbl}</strong> {t.exp.static}
        </p>
      </div>
      <div className="exp__aside">
        <div className="exp__viz">
          <div aria-hidden="true" className={`exp__squares${running ? '' : ' is-paused'}`}>
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <span key={k} style={{ animationDelay: `${k * 0.16}s` }} />
            ))}
          </div>
        </div>
        {reduced ? (
          <p className="label" style={{ fontSize: 'var(--fs-sm)' }}>
            {t.exp.reducedNote}
          </p>
        ) : (
          <button type="button" className="btn btn--secondary btn--label" aria-pressed={!motion} onClick={() => setMotion((m) => !m)}>
            {motion ? t.exp.pauseOn : t.exp.pauseOff}
          </button>
        )}
      </div>
    </section>
  );
}
