# AGENTS.md

Shared guidance for coding agents working in this repository.

## Response style

- **Read `CONTEXT.md` and use its ubiquitous language.** Refer to domain concepts by their canonical terms (Shot, Track, Render Track…), never a synonym.
- **End coding tasks with a summary**: files changed, what was modified (one line per file), files intentionally not touched, follow-up needed.
- **Repeat every finding in the closing summary.** Anything found along the way that the user would act on — a second bug, a wrong assumption in the plan, a decision taken on their behalf — goes under a **Findings** heading, one line each, marked fixed here / filed separately / left alone. A mention buried mid-task is easy to miss.

## Working principles

1. **Ask, don't assume.** If intent, architecture or requirements are unclear, ask before writing code.
2. **Simplest solution first.** No abstractions or flexibility that weren't asked for.
3. **Don't touch unrelated code**, even if you think it could be improved.
4. **Flag uncertainty explicitly.** Never fill gaps with plausible-sounding information.
5. **Never defer fixes.** No `test.fixme`, `test.skip` or TODO-for-later. If a fix is out of scope, ask.
6. **Fix root causes, not symptoms.** Never silence errors or warnings to make CI or logs pass.
7. **Lock scope before editing.** When a bug spans model variants, confirm every affected model up front and fix them all. Never change an unrelated feature without confirmation.
8. **Suggest better approaches when it matters** — to avoid serious risk, tech debt or wasted work, not for style preferences.

## Verification

- **Verify UI and styling changes visually** (running app or screenshot) before claiming done.
- **Check git history early when diagnosing a regression.** `git log` and `git blame` on the affected file are usually the fastest path to its origin.

## Development

- **`npm run dev`** starts the desktop app in development, with `next dev` as its renderer.
- **Tailwind theme and tokens** live in `src/app/styles/tailwind-theme.css`.
- **Never commit on `main`.** Run `git branch --show-current` before every commit and push.
- **Pre-push hook.** `.githooks/pre-push` runs `npm run lint`, `npm run type-check` and `npm run test`. Enable it once with `node scripts/installGitHooks.mjs`, which sets `core.hooksPath` to `.githooks`. Edit the committed file, never `.git/hooks/`.

### Tests

- **`*.test.ts` runs in plain Node, with no setup file.** A `.ts` test that needs a browser (`renderHook`, `<canvas>`, `<video>`, `localStorage`…) is named `*.dom.test.ts`. `*.test.tsx` always runs in jsdom.

### Before saying a task is done

Run `npm run format`, `npm run lint` and `npm run type-check`, and fix all new errors. Pre-existing warnings can stay.

- **`oxfmt` formats Markdown too.** A Markdown-only change still has to pass `npm run format:check`. To avoid repo-wide churn, format one file: `npx oxfmt --write path/to/file.md`.
- **`npm run lint` is type-aware** (oxlint with `oxlint-tsgolint`), so it catches type-informed bugs `tsc` allows:
  - **Mark intentionally unawaited promises `void`** — `void queryClient.invalidateQueries(...)`. If a rejection would leave user-visible state wrong, await it or handle it instead.
  - **Never interpolate a possibly-object value into a string.** `VideoSettings` values include objects and arrays, so `${settings[key]}` can render `[object Object]`. Narrow first (`typeof value === "string"`) or serialize explicitly.
- **Local lint rules** live in `oxlint-rules/`: no arbitrary z-index values, no imports of another domain's internals, and no boolean named without its subject.

## Code style

- **No explanatory comments.** Names and control flow carry the intent. Tooling pragmas (`oxlint-disable` with a reason, `@ts-expect-error`) are allowed.
- **Name conditions.** Extract a non-trivial boolean into a named const instead of commenting the `if`.
- **Long, descriptive names over abbreviations.** A boolean carries its subject: `modelHasTimeBasedDurationLimits`, not `isTimeBased`.
- **Guard clauses first**, happy path last. Avoid deep nesting.

## Architecture

Next.js 16 App Router, fully client-side. **Never add `"use client"` directives**; they are unnecessary.

- **Domains.** `src/domains/` is layered: Root hooks → Data → API → Utils. Each layer imports only from lower layers in the same domain. Cross-domain imports use full paths like `@domains/track/data/useGetTracksById`. Every `utils/` function has a `.test.ts`.

### Components

- **One component, hook or utility per file.** Components in CamelCase `.tsx`, hooks in `hooks/`, utilities in `utils/`. No hooks or utilities inside component files.
- **React Aria Components** for new UI.
- **Reuse first.** Check `src/components/` before writing custom buttons, toggles and the like.
- **Never use raw `<span>`, `<p>`, `<h1>`–`<h4>` or `<div>` for text.** Use `Text` from `@components/Text`.
- **Colors** use the Tailwind CSS variable tokens (`text-glyph-primary`, `bg-surface-bg-300`). Ask before adding a token or using a hex value.
- **Hover effects** use `group` / `group-hover:`.

### Hooks and effects

- **No direct `useEffect`.** Use `useMountEffect()` from `@hooks/useMountEffect` for mount-only work. For legitimate external sync, add `oxlint-disable` with a reason.
- **Check `usehooks-ts` first** for common browser APIs (`useResizeObserver`, `useLocalStorage`, `useMediaQuery`…).
- **Forms** use React Hook Form at component level, not in contexts.

### i18n

- **No hardcoded user-facing text.** Use `t()` from `useTranslation` (react-i18next). Each language has one catalog, `src/app/config/locales/<language>.json`. Add every new key to each catalog. `src/app/config/i18n.test.ts` fails when a catalog's keys or placeholders drift from `en.json`.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
