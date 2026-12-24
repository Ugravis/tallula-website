# Tallula

Website of a French short story: the full text to read online, the world around it, readers' words, and a small admin.

The repository holds no story. The manuscript, the text and everything about its author live in the git-ignored `private/` folder and in the database. Without them, the site runs on a short demo text.

## Stack

- Next.js (App Router), React, strict TypeScript, CSS modules
- SQLite through Node's own `node:sqlite`; no ORM, no external service, no cookie for readers
- WebGL and canvas written by hand for the cat, the scent map, the bottle and the roofs
- Vitest, Playwright and axe
- pnpm, Node 24

## Getting started

```bash
nvm use
pnpm install
cp .env.example .env.local      # fill the admin logins and passwords here
pnpm db:seed                    # story from private/, or the demo text
pnpm dev                        # http://localhost:3000
```

| Command | What it does |
|---|---|
| `pnpm verify` | private data check, types, lint, tests, build |
| `pnpm e2e` | browser tests on the build, desktop and mobile, with an accessibility scan of every page in both themes |
| `pnpm check:private` | fails if a private word or a passage of the story is in any commit or staged file |
| `pnpm db:backup` | copies the live database to `data/backups` |

## Where things are

| Folder | Content |
|---|---|
| `src/app` | routes: public pages in `(site)`, `admin`, `api` |
| `src/features` | one folder per page or function, with its styles |
| `src/content/texts.ts` | every sentence of the site, editable in the admin |
| `src/lib` | code shared with the browser: story format, moon, perfume, sound, preferences |
| `src/server` | database, accesses, comments, audience |
| `assets` | sources of the images (paper stained glass, drawn in code: `pnpm assets`) and of the sounds |

The story format, one paragraph per block, is described at the top of `src/lib/story.ts`. Blocks keep their id when edited, so comments follow their passage.

## Privacy

Audience figures use a mark that changes every day; no address is stored. The two admin accesses are set in the environment, never in the code. The policy shown to readers is `src/app/(site)/confidentialite/page.tsx`: change it with the code.

## Workflow

- Gitflow: branch from `develop` (`feature/*`, `fix/*`, `chore/*`), PR into `develop`. `main` is release only.
- Conventional Commits, checked on PR titles.
- `develop` and `main` need a PR and a passing CI.

Deployment: [`docs/deploy.md`](docs/deploy.md).
