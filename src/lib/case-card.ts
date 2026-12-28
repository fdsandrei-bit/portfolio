import { CASES, CONTENT, ORDER, type Slug } from '../content/cases';
import { STRINGS, TAGS, type Lang } from '../content/strings';
import { href } from './router';

export type CaseCardData = ReturnType<typeof caseCard>;

export function caseCard(slug: Slug, lang: Lang) {
  const c = CASES[slug];
  const d = CONTENT[slug][lang];
  const i = ORDER.indexOf(slug);
  return {
    slug,
    name: c.name,
    href: href(lang, 'case', slug),
    client: c.client,
    status: STRINGS[lang].status[c.status],
    hasBadge: c.status !== 'launched',
    keyValue: d.key[0],
    keyLabel: d.key[1],
    snap: d.snap,
    tags: c.tags.map((x) => TAGS[x][lang]),
    tagKeys: c.tags,
    track: c.track,
    device: c.device,
    mockup: c.mockup?.card,
    mockupWidth: c.mockup?.cardWidth,
    mockupTop: c.mockup?.cardTop,
    kind: c.kind,
    tone: `var(--tone-${i % 6})`,
  };
}

export const allCases = (lang: Lang) => ORDER.map((s) => caseCard(s, lang));

/** Cases shown in the Home hero carousel, in this order. */
export const CAROUSEL: readonly Slug[] = ['mapp365', 'mypet', 'xis-design-system'];
export const carouselCases = (lang: Lang) => CAROUSEL.map((s) => caseCard(s, lang));
