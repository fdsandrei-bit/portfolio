import { useMemo, useState, type CSSProperties, type MouseEvent } from 'react';
import { HeroDevice } from '../components/HeroDevice';
import { Lightbox, type LightboxImage } from '../components/Lightbox';
import { Badge, TagList } from '../components/primitives';
import { CASES, CONTENT, ORDER, type PairItem, type Slug } from '../content/cases';
import { useApp } from '../lib/app-context';
import { useDesktop, useReducedMotion } from '../lib/hooks';
import { href } from '../lib/router';
import { Icon } from '../components/Icon';
import { Liquid } from '../components/Liquid';
import { frameSizes, srcSetFor } from '../lib/img-sizes';

/** "Title: body" → bold title + body (only when the colon comes early). */
const splitStep = (s: string): [string, string] => {
  const i = s.indexOf(': ');
  return i > 0 && i < 48 ? [s.slice(0, i + 1), s.slice(i + 2)] : ['', s];
};

type VisualItem = LightboxImage & { tag?: string; enlarge: string };

export function CaseStudy({ slug }: { slug: Slug }) {
  const { t, lang } = useApp();
  const desktop = useDesktop();
  const reduced = useReducedMotion();
  const [lb, setLb] = useState<number | null>(null);

  const c = CASES[slug];
  const d = CONTENT[slug][lang];
  const i = ORDER.indexOf(slug);
  const prev = ORDER[(i - 1 + ORDER.length) % ORDER.length];
  const next = ORDER[(i + 1) % ORDER.length];

  const words = [d.problem, d.retro, ...d.change].join(' ').split(/\s+/).length;
  const readTime = `${Math.max(1, Math.round(words / 200))} ${t.cs.minRead}`;
  const outcomes = d.results.filter((r) => r[2] === 'result');
  const volumes = d.results.filter((r) => r[2] === 'volume');

  const meta: [keyof typeof t.cs.meta, string][] = [
    ['track', t.tracks[c.track][0]],
    ['client', d.client],
    ['period', d.period],
    ['team', d.team],
    ['scope', d.scope],
    ['role', d.role],
  ];

  // Visual sets (strings in the content are image slots not supplied yet; skip them).
  const visuals = useMemo(() => {
    let n = 0;
    return d.visuals.flatMap((v) => {
      if (typeof v === 'string') return [];
      const cap = v.cap;
      const alt = `${c.name} — ${cap}`;
      const items: PairItem[] = v.pair ?? (v.ba ? [[v.ba[0], t.cs.before], [v.ba[1], t.cs.after]] : v.img ? [[v.img]] : []);
      const set: (VisualItem & { index: number })[] = items.map(([src, tag]) => ({
        src,
        tag,
        alt: tag ? `${alt} (${tag.toLowerCase()})` : alt,
        caption: tag ? `${cap} · ${tag}` : cap,
        enlarge: `${t.cs.enlarge}: ${tag || cap}`,
        index: n++,
      }));
      // Case image grid: 1, 2 or 3 columns by image count (4 → 2 × 2); frame height by size.
      const count = set.length;
      const cols = count === 4 ? 2 : Math.min(count, 3);
      return [{ cap, set, cols, size: v.size ?? 'l' }];
    });
  }, [d, c.name, t]);
  const images = visuals.flatMap((v) => v.set);

  const toc: [string, string][] = [
    ['results', t.cs.results],
    ['problem', t.cs.problem],
    ['change', t.cs.change],
    ['retro', t.cs.retro],
  ];
  const jump = (id: string) => (e: MouseEvent) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (!el) return;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 88, behavior: reduced ? 'auto' : 'smooth' });
    el.focus({ preventScroll: true });
  };
  const tocItems = (cls?: string) =>
    toc.map(([id, label]) => (
      <li key={id} className={cls}>
        <a href={`#${id}`} onClick={jump(id)} data-liquid-item>
          {label}
        </a>
      </li>
    ));

  return (
    <div className="container" style={{ paddingTop: 24 }}>
      <nav aria-label={t.cs.crumbLabel}>
        <ol className="list-reset crumbs">
          <li>
            <a href={href(lang, 'work')}>{t.nav.work}</a>
          </li>
          <li aria-hidden="true">›</li>
          <li aria-current="page">{c.name}</li>
        </ol>
      </nav>

      <header className="cs-header">
        <div className="cs-header__top">
          <div className="cs-header__copy">
            <div className="cs-header__meta">
              <span>{t.tracks[c.track][0]}</span>
              <span aria-hidden="true">·</span>
              <span>{c.client}</span>
              <Badge>{t.status[c.status]}</Badge>
              <span>{readTime}</span>
            </div>
            <h1 className="page-title">{c.name}</h1>
            <p className="cs-header__snap">{d.snap}</p>
            <TagList tags={d.tags} label={t.cs.tagsLabel} />
          </div>
          <HeroDevice kind={c.kind} src={c.device} mockup={c.mockup?.hero} alt={c.name + t.cs.on[c.kind]} />
        </div>
        <dl className="meta-grid">
          {meta.map(([k, v]) => (
            <div key={k} className={k === 'role' ? 'is-wide' : undefined}>
              <dt>{t.cs.meta[k]}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </header>

      <div className="cs-layout">
        <aside className="cs-aside">
          {desktop ? (
            <nav aria-labelledby="toc-title" className="toc">
              <h2 id="toc-title">{t.cs.toc}</h2>
              <ol className="list-reset">{tocItems()}</ol>
            </nav>
          ) : (
            <details className="toc-details">
              <summary>{t.cs.toc}</summary>
              <div className="toc-details__list">
                <Liquid activeIndex={-1} />
                <ol className="list-reset">{tocItems()}</ol>
              </div>
            </details>
          )}
        </aside>

        <div className="cs-main">
          <section aria-labelledby="results">
            <h2 id="results" tabIndex={-1} className="cs-section-title" style={{ marginBottom: 20 }}>
              {t.cs.results}
            </h2>
            {outcomes.length > 0 && (
              <>
                <p className="cs-sublabel">{t.cs.outcomes}</p>
                <dl className="outcomes">
                  {outcomes.map(([v, l]) => (
                    <div key={l} className="outcome">
                      <dt>{l}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
            {volumes.length > 0 && (
              <>
                <p className="cs-sublabel">{t.cs.volumes}</p>
                <dl className="volumes">
                  {volumes.map(([v, l]) => (
                    <div key={l}>
                      <dt>{l}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </section>

          <section aria-labelledby="problem">
            <h2 id="problem" tabIndex={-1} className="cs-section-title">
              {t.cs.problem}
            </h2>
            <p className="cs-body">{d.problem}</p>
          </section>

          <section aria-labelledby="change">
            <h2 id="change" tabIndex={-1} className="cs-section-title" style={{ marginBottom: 24 }}>
              {t.cs.change}
            </h2>
            <ol className="list-reset steps">
              {d.change.map((s, k) => {
                const [title, body] = splitStep(s);
                return (
                  <li key={k}>
                    <span className="steps__num">{String(k + 1).padStart(2, '0')}</span>
                    <p>
                      <strong>{title}</strong> {body}
                    </p>
                  </li>
                );
              })}
            </ol>
            {visuals.length > 0 && (
              <div className="visuals">
                {visuals.map((v) => (
                  <figure key={v.cap} className="visual">
                    <div className={`visual__set visual__set--${v.size}`} style={{ '--cols': v.cols } as CSSProperties}>
                      {v.set.map((p) => (
                        <div key={p.src} className="visual__item">
                          {p.tag && <span className="eyebrow">{p.tag}</span>}
                          <button type="button" className="visual__zoom" aria-label={p.enlarge} onClick={() => setLb(p.index)}>
                            <img src={p.src} srcSet={srcSetFor(p.src)} sizes={frameSizes(v.cols)} alt={p.alt} loading="lazy" />
                          </button>
                        </div>
                      ))}
                    </div>
                    <figcaption>{v.cap}</figcaption>
                  </figure>
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="retro">
            <h2 id="retro" tabIndex={-1} className="cs-section-title">
              {t.cs.retro}
            </h2>
            <p className="cs-body">{d.retro}</p>
          </section>

          <nav aria-label={t.cs.caseNav} className="case-nav">
            <a href={href(lang, 'case', prev)}>
              <span className="eyebrow case-nav__dir">
                <Icon name="chevron_left" />
                {t.cs.prev}
              </span>
              <span>{CASES[prev].name}</span>
            </a>
            <a href={href(lang, 'case', next)}>
              <span className="eyebrow case-nav__dir">
                {t.cs.next}
                <Icon name="chevron_right" />
              </span>
              <span>{CASES[next].name}</span>
            </a>
          </nav>
          <a className="back-link" href={href(lang, 'work')}>
            <Icon name="chevron_left" />
            {t.cs.back}
          </a>
        </div>
      </div>

      {lb !== null && <Lightbox images={images} index={lb} onIndex={setLb} onClose={() => setLb(null)} />}
    </div>
  );
}
