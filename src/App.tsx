import { useEffect, useRef, type MouseEvent } from 'react';
import { CoffeeGame } from './components/CoffeeGame';
import { Footer } from './components/Footer';
import { HeroBackdrop } from './components/HeroBackdrop';
import { Header } from './components/Header';
import { CASES } from './content/cases';
import { STRINGS } from './content/strings';
import { AppProvider } from './lib/app-context';
import { useRoute, type Route } from './lib/router';
import { About } from './pages/About';
import { CaseStudy } from './pages/CaseStudy';
import { Contact } from './pages/Contact';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { Work } from './pages/Work';

function pageTitle({ lang, page, slug }: Route): string {
  if (page === 'home') return STRINGS[lang].titles.home;
  const name = page === 'case' && slug ? CASES[slug].name : STRINGS[lang].titles[page as Exclude<typeof page, 'case'>];
  return `${name} — Andrei Levandoski`;
}

function PageFor({ route }: { route: Route }) {
  switch (route.page) {
    case 'home':
      return <Home />;
    case 'work':
      return <Work />;
    case 'case':
      return <CaseStudy slug={route.slug!} />;
    case 'about':
      return <About />;
    case 'contact':
      return <Contact />;
    default:
      return <NotFound />;
  }
}

export function App() {
  const route = useRoute();
  const mainRef = useRef<HTMLElement>(null);
  const first = useRef(true);

  // On navigation: update the title, scroll to top and move focus to <main>.
  useEffect(() => {
    document.title = pageTitle(route);
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [route]);

  const skipToMain = (e: MouseEvent) => {
    e.preventDefault();
    mainRef.current?.focus();
  };

  return (
    <AppProvider route={route}>
      <div className="app">
        <a href="#main" className="skip-link" onClick={skipToMain}>
          {STRINGS[route.lang].skip}
        </a>
        {route.page === 'home' && <HeroBackdrop />}
        <Header />
        <main id="main" tabIndex={-1} ref={mainRef} className="main">
          {/* Keyed so each navigation remounts and replays the entrance. */}
          <div className="page" key={`${route.lang}/${route.page}/${route.slug ?? ''}`}>
            <PageFor route={route} />
          </div>
        </main>
        <Footer />
        <CoffeeGame />
      </div>
    </AppProvider>
  );
}
