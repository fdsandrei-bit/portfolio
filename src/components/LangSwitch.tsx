import { STRINGS } from '../content/strings';
import { useApp } from '../lib/app-context';
import { href, LANG_KEY } from '../lib/router';
import { store } from '../lib/storage';

/** Link to the same page in the other language. */
export function LangSwitch({ className }: { className: string }) {
  const { route, lang } = useApp();
  const other = lang === 'en' ? 'pt' : 'en';
  return (
    <a
      className={className}
      href={href(other, route.page, route.slug)}
      hrefLang={other}
      lang={other}
      onClick={() => store.set(LANG_KEY, other)}
    >
      {STRINGS[other].langName}
    </a>
  );
}
