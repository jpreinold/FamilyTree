# Family Tree Explorer

Offline-first Progressive Web App for building, exploring, and understanding family relationships.

## Features

- Installable PWA powered by `vite-plugin-pwa`, offline shell caching, and auto-updating service worker.
- Local storage persistence with undo/redo history, tab-to-tab sync hooks, and modular storage adapter.
- Zustand state layer with Immer mutations for people, relationships, and focus management.
- Responsive layout with Tailwind CSS, zoomable canvas placeholder, sidebar builder, and detail panel.
- Mobile edge tabs with animated slide-in overlays for builder and relationship insights.
- Person form with autosuggest, relationship linking scaffolding, and interactive person cards.
- Relationship explorer stub to preview future kinship insights.
- Vitest + Testing Library setup with sample store tests and non-watch `npm test`.

## Getting Started

```bash
npm install
npm run dev
```

The dev server runs on `http://localhost:5173/`. The PWA service worker only registers in production builds.

## Available Scripts

- `npm run dev` – start Vite dev server.
- `npm run build` – type-check and build production bundle.
- `npm run preview` – preview the production build locally.
- `npm run lint` – run ESLint across the project.
- `npm test` – execute Vitest in run mode (no watch, exits automatically).
- `npm run test:watch` – run Vitest in watch mode.
- `npm run test:ci` – run Vitest with basic reporter and coverage.

## Testing

Vitest is configured via `vite.config.ts` with a JSDOM environment and a setup file at `src/test/setup.ts` that loads `@testing-library/jest-dom`. Sample tests live in `src/state/store.test.ts`. Extend coverage with component tests in `src/components/**`.

Run tests once:

```bash
npm test
```

Run in watch mode:

```bash
npm run test:watch
```

## Project Structure

```
src/
  components/        # Canvas, layout, forms, and explorer UI
  state/             # Zustand store, hooks, tests
  storage/           # Local storage adapter
  types/             # Domain models
  pwa/               # Service worker registration helper
  test/              # Vitest setup
```

## Roadmap Highlights

- Interactive canvas rendering (zoom/pan, kinship highlights, branch collapsing).
- Relationship intelligence engine with kinship path calculation.
- Advanced edit flows (bulk relationship management, timeline mode, tagging).
- Import/export enhancements and future cloud sync driver.
- Accessibility refinements and onboarding tour.
