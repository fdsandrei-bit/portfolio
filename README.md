# Andrei Levandoski — Portfolio

Personal portfolio (EN / PT-BR), built with Vite + React + TypeScript.

```bash
npm install
npm run dev       # local dev server
npm run build     # type-check + production build in dist/
npm run preview   # serve the build
```

## Structure

- `src/content/cases.ts` — case-study data and copy. `ORDER` sets the order on Home, Work and "next case".
- `src/content/strings.ts` — UI copy for both languages, email and LinkedIn.
- `src/styles/tokens.css` — design tokens (Material 3 flavour, light + dark). All colours, type and shape live here.
- `src/styles/global.css` — component styles.
- `src/components/` — header (with the pull-cord theme switch), footer, case card, device mockups, lightbox, coffee mini-game.
- `src/pages/` — Home, Work, CaseStudy, About, Contact, NotFound.
- `public/assets/` — case screenshots (AVIF, 4:4:4, up to 2880px); `public/assets/thumbs/` — 1200px copies for the small device mockups. Add new images with `python3 scripts/optimize-images.py <file.png> [--thumb]`.

Routing is hash-based (`#/en/work/mypet`, `#/pt/trabalhos/mypet`), so the `dist/` folder can be deployed to any static host (GitHub Pages included) without rewrites. Theme and language preferences are kept in `localStorage`.
