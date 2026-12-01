/*
 * About — layout is final; the copy is still placeholder (grey bars) until
 * the blueprint text for summary, AI, skills, tools, education and languages
 * is written.
 */
import { LinkedInButton } from '../components/primitives';
import { CASES, type Slug } from '../content/cases';
import { useApp } from '../lib/app-context';
import { href } from '../lib/router';
import { Icon } from '../components/Icon';
import { PrimaryLink } from '../components/PrimaryLink';

const AI_CASES: Slug[] = ['xis-design-system', 'discovery-dashboard'];
const SECTIONS = ['skills', 'tools', 'education', 'languages'] as const;

function PlaceholderLines({ widths }: { widths: string[] }) {
  return (
    <div aria-hidden="true" className="ph-lines">
      {widths.map((w, i) => (
        <span key={i} style={{ width: w }} />
      ))}
    </div>
  );
}

export function About() {
  const { t, lang } = useApp();
  return (
    <div className="container page-top">
      <div className="about-head">
        <div>
          <h1 className="page-title">{t.about.title}</h1>
          <p style={{ margin: 0, fontSize: 'var(--fs-lead)' }}>{t.hero.sub}</p>
          <p className="label" style={{ fontSize: 'var(--fs-sm)' }}>
            {t.ph.copy} · {t.about.summary}
          </p>
          <PlaceholderLines widths={['100%', '92%', '66%']} />
          <div className="btn-row">
            <LinkedInButton />
            <PrimaryLink href={href(lang, 'contact')}>
              {t.nav.contact}
              <Icon name="chevron_right" />
            </PrimaryLink>
            <button type="button" className="btn btn--disabled" aria-disabled="true">
              {t.about.cv}
            </button>
          </div>
        </div>
        <div aria-hidden="true" className="about-photo">
          {t.about.photo}
        </div>
      </div>

      <section aria-labelledby="ai-title" className="about-row about-row--ai">
        <div style={{ gap: 8 }}>
          <h2 id="ai-title" className="h2">
            {t.about.ai}
          </h2>
        </div>
        <div style={{ gap: 14 }}>
          <p className="label" style={{ fontSize: 'var(--fs-sm)' }}>
            {t.ph.copy} · {t.about.ai}
          </p>
          <PlaceholderLines widths={['100%', '80%']} />
          <p className="muted" style={{ margin: '6px 0 0' }}>
            {t.about.aiSee}
          </p>
          <ul className="list-reset link-list">
            {AI_CASES.map((s) => (
              <li key={s}>
                <a href={href(lang, 'case', s)}>
                  {CASES[s].name}
                  <Icon name="chevron_right" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {SECTIONS.map((k) => (
        <section key={k} aria-labelledby={`about-${k}`} className="about-row">
          <h2 id={`about-${k}`} className="h3">
            {t.about[k]}
          </h2>
          <div>
            <p className="label" style={{ fontSize: 'var(--fs-sm)' }}>
              {t.ph.copy} · {t.about[k]}
            </p>
            <div aria-hidden="true" className="ph-pills">
              {[120, 90, 140, 100].map((w) => (
                <span key={w} style={{ width: w }} />
              ))}
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
