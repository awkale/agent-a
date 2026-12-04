[![Netlify Status](https://api.netlify.com/api/v1/badges/008ba340-d1cd-4b97-b4b9-63c1777882c1/deploy-status)](https://app.netlify.com/sites/cranky-shannon-2dd22b/deploys)

# Agent A

The site for [agent-a-ny.com](https://www.agent-a-ny.com): Astro (static), Tailwind v4, content from Contentful. See `GLOSSARY.md` and `docs/adr/`.

## Setup

Node version is in `.nvmrc` (`nvm use`). Then `bun install`.

## Commands

| Command                  | What it does                                                         |
| ------------------------ | -------------------------------------------------------------------- |
| `bun run dev`            | Dev server. Needs Contentful env vars, or `CONTENT_SOURCE=fixtures`. |
| `bun run build`          | Build to `dist/` from Contentful (what Netlify runs).                |
| `bun run build:fixtures` | Build from fixture content, no credentials needed.                   |
| `bun run test`               | Build with fixtures, then run every test (Vitest).                   |
| `bun run check`          | Type-check `.astro` and `.ts` files.                                 |

## Content

`src/lib/content/` is the only code that talks to Contentful. Pages import reads such as `getAgents()` from `src/lib/content` and get domain types back.

- `CONTENT_SOURCE=fixtures` uses `src/lib/content/fixtures/`.
- Otherwise it reads Contentful with `CONTENTFUL_SPACE_ID` and `CONTENTFUL_ACCESS_TOKEN` (see `.env.example`).
