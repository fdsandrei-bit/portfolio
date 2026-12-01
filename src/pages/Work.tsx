import { useEffect, useState } from 'react';
import { CaseGrid } from '../components/CaseCard';
import { Liquid } from '../components/Liquid';
import type { TagKey, Track } from '../content/cases';
import { TAGS } from '../content/strings';
import { useApp } from '../lib/app-context';
import { allCases } from '../lib/case-card';

const TRACKS: Track[] = ['leadership', 'operational'];

export function Work() {
  const { t, lang, announce } = useApp();
  const [tag, setTag] = useState<TagKey | null>(null);
  const cases = allCases(lang);
  const shown = tag ? cases.filter((c) => c.tagKeys.includes(tag)) : cases;

  useEffect(() => setTag(null), [lang]);

  const choose = (k: TagKey | null) => {
    setTag(k);
    announce(t.work.count(k ? cases.filter((c) => c.tagKeys.includes(k)).length : cases.length));
  };

  const filters: { key: TagKey | null; label: string }[] = [
    { key: null, label: t.work.all },
    ...(Object.keys(TAGS) as TagKey[]).map((k) => ({ key: k, label: TAGS[k][lang] })),
  ];

  return (
    <div className="container page-top">
      <div className="page-intro">
        <h1 className="page-title">{t.work.title}</h1>
        <p className="lead">{t.work.intro}</p>
      </div>

      <div role="group" aria-labelledby="filter-lbl" className="filter-bar">
        <Liquid activeIndex={filters.findIndex((f) => f.key === tag)} />
        <span id="filter-lbl" className="filter-bar__label">
          {t.work.filter}
        </span>
        {filters.map((f) => (
          <button key={f.label} type="button" className="chip" data-liquid-item aria-pressed={tag === f.key} onClick={() => choose(f.key)}>
            {f.label}
          </button>
        ))}
        <span className="filter-bar__count">{t.work.count(shown.length)}</span>
      </div>

      {TRACKS.map((tr) => {
        const inTrack = shown.filter((c) => c.track === tr);
        if (!inTrack.length) return null;
        const [label, desc] = t.tracks[tr];
        return (
          <section key={tr} aria-labelledby={`track-${tr}`} className="track">
            <div className="track__head">
              <h2 id={`track-${tr}`} className="h2">
                {label}
              </h2>
              <span className="filter-bar__label">{desc}</span>
            </div>
            <CaseGrid cases={inTrack} />
          </section>
        );
      })}
    </div>
  );
}
