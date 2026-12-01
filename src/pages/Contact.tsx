import { NewTab } from '../components/primitives';
import { EMAIL, LINKEDIN } from '../content/strings';
import { useApp } from '../lib/app-context';

export function Contact() {
  const { t, copyEmail, copyLabel } = useApp();
  return (
    <div className="container page-top contact-page">
      <div className="page-intro">
        <h1 className="page-title">{t.nav.contact}</h1>
        <p className="lead">{t.openTo}</p>
      </div>
      <dl className="contact-list">
        <div>
          <dt>E-mail</dt>
          <dd>
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
            <button type="button" className="btn btn--secondary" onClick={copyEmail}>
              {copyLabel}
            </button>
          </dd>
        </div>
        <div>
          <dt>LinkedIn</dt>
          <dd>
            <a href={LINKEDIN} target="_blank" rel="noopener">
              linkedin.com/in/ferreiraandrei
              <NewTab /> ↗
            </a>
          </dd>
        </div>
      </dl>
      <p className="label">{t.contact.noForm}</p>
    </div>
  );
}
