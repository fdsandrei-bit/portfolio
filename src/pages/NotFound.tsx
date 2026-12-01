import { useApp } from '../lib/app-context';
import { href } from '../lib/router';

export function NotFound() {
  const { t, lang } = useApp();
  return (
    <div className="container not-found">
      <p className="label">404</p>
      <h1 className="page-title">{t.nf.title}</h1>
      <p className="lead">{t.nf.text}</p>
      <div className="btn-row">
        <a className="btn btn--primary" href={href(lang, 'home')}>
          {t.nf.home}
        </a>
        <a className="btn btn--secondary" href={href(lang, 'work')}>
          {t.nav.work}
        </a>
      </div>
    </div>
  );
}
