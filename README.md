# Reporting Demo

React 18 and Vite 8 demo for governed Quill reporting with a reporting workspace and an assistant chat.

## Quickstart

Prerequisites: Node 24 (see `.node-version`) and npm.

```sh
cp .env.example .env.local
npm ci
npm run dev
```

Open the URL printed by Vite. Environment values prefixed with `VITE_` are public browser configuration, so never put secrets in them.

## Scripts

- `npm run dev` — start the development server.
- `npm run preview` — serve the production build locally.
- `npm run build` — typecheck and build production assets.
- `npm run typecheck` — typecheck source, tests, and tool configs.
- `npm run lint` / `lint:fix` — check or fix ESLint issues.
- `npm run format` / `format:check` — write or verify Prettier formatting.
- `npm run test` / `test:watch` — run unit/component tests once or in watch mode.
- `npm run test:coverage` — run unit tests with V8 coverage.
- `npm run test:e2e` — run Playwright smoke tests (requires Chromium).
- `npm run check` — run formatting, lint, typecheck, unit tests, and build.

## Architecture and boundaries

```text
src/
├── app/             # Router, providers, and application shell
├── routes/          # Thin route composition
├── features/
│   ├── chat/        # Chat UI, state, and markdown parsing
│   └── reporting/   # Report builder and preview behavior
├── integrations/
│   └── quill/       # Quill config, client, SSE parsing, and API types
├── components/
│   └── ui/          # Shared primitives generated/adapted from shadcn
├── hooks/           # Cross-feature React hooks
└── lib/             # Framework-neutral shared helpers
```

Keep route files thin. Feature code may depend on shared components, hooks, `lib`, and integrations; shared layers must not import feature modules. Keep transport parsing and vendor API details in `integrations/quill`, not in components. UI primitives should stay generic and contain no product-specific state.

## Adding shadcn components

The aliases and Tailwind paths are defined in `components.json`.

```sh
npx shadcn@latest add <component>
npm run format
npm run check
```

Review generated files before committing. Keep reusable primitives in `src/components/ui`; compose product behavior in a feature.

## Environment

Copy `.env.example` to `.env.local`. It documents all Quill settings consumed by `src/integrations/quill/config.ts`: query, stream, and AI endpoints; public/client IDs; dashboard and tenant scope; and model. The app has development defaults, but deployments should provide explicit values.

## Testing

Vitest uses jsdom and Testing Library for parser, integration, and component behavior. Tests live under `tests/` and shared setup is in `tests/setup.ts`. Playwright smoke tests cover direct routes, sidebar navigation, and theme switching; its config starts Vite automatically.

Install a local browser only when you intend to run E2E:

```sh
npx playwright install chromium
npm run test:e2e
```

CI runs the aggregate check on Node 24 and installs Chromium in a separate E2E job.

## Tooling rationale

ESLint's flat config applies TypeScript, Hooks, and Vite Fast Refresh rules. Prettier is the single formatting authority and its Tailwind plugin normalizes utility ordering. Unit tests stay fast and deterministic in jsdom, while Playwright verifies only critical browser wiring. E2E remains outside `npm run check` so local and CI quality checks do not require browser binaries.
