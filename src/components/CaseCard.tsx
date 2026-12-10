import { useApp } from '../lib/app-context';
import type { CaseCardData } from '../lib/case-card';
import { Device } from './Device';
import { Badge, TagList } from './primitives';

export function CaseCard({ c }: { c: CaseCardData }) {
  const { t } = useApp();
  return (
    <article className="case-card zoom-on-hover">
      <div className="thumb" aria-hidden="true" style={{ background: c.tone }}>
        <Device kind={c.kind} src={c.device} mockup={c.mockup} mockupWidth={c.mockupWidth} mockupTop={c.mockupTop} />
      </div>
      <div className="case-card__body">
        <div className="case-card__meta">
          <span>{c.client}</span>
          {c.hasBadge && <Badge>{c.status}</Badge>}
        </div>
        <h3 className="case-card__title">
          <a href={c.href}>{c.name}</a>
        </h3>
        <p className="case-card__snap">{c.snap}</p>
        <div className="case-card__key">
          <p className="eyebrow">{t.card.key}</p>
          <p style={{ marginTop: 2 }}>
            <strong>{c.keyValue}</strong> <span className="muted">{c.keyLabel}</span>
          </p>
        </div>
        <TagList tags={c.tags} />
      </div>
    </article>
  );
}

export function CaseGrid({ cases, as: Tag = 'ul' }: { cases: CaseCardData[]; as?: 'ul' | 'ol' }) {
  return (
    <Tag className="card-grid">
      {cases.map((c) => (
        <li key={c.slug}>
          <CaseCard c={c} />
        </li>
      ))}
    </Tag>
  );
}
