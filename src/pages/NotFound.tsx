import { useApp } from '../lib/app-context';
import { href } from '../lib/router';
import { PrimaryLink } from '../components/PrimaryLink';

export function NotFound() {
  const { t, lang } = useApp();
  return (
    <div className="container not-found">
      <p className="label">404</p>
      <h1 className="page-title">{t.nf.title}</h1>
      <p className="lead">{t.nf.text}</p>
      <div className="btn-row">
        <PrimaryLink href={href(lang, 'home')}>
          {t.nf.home}
        </PrimaryLink>
        <a className="btn btn--secondary" href={href(lang, 'work')}>
          {t.nav.work}
        </a>
      </div>
    </div>
  );
}
