# Contentful: Client and Case Study migration (AWK-94)

Adds the `client` and `caseStudy` content types next to the old ones, then copies the old Work entries and the 18 Client logos into them. The old `work`, `agents` and `process` types and entries are not changed, so the Gatsby site keeps working.

- `content-types/`: contentful-migration scripts that create the two content types.
- `migrate-work/`: the content migration. `transform.ts` is the pure planner (unit tested), `space.ts` reads a space export or the live space into its input, `migrate.ts` is the writer, `logos/` holds the 18 logo files plus `logos.json`, which names each logo's Client.

## What you need

- A Contentful **Management** (CMA) token: Contentful → Settings → CMA tokens. This is not the delivery token the site uses.
- The space ID (the same value as `CONTENTFUL_SPACE_ID` in Netlify).

Set them in your shell only. Never put them in a committed file.

```sh
export CONTENTFUL_SPACE_ID=xxxxxxxx
export CONTENTFUL_MANAGEMENT_TOKEN=CFPAT-xxxxxxxx
export CONTENTFUL_ENVIRONMENT=master   # optional; defaults to master
bun install
```

The scripts assume the space's default locale is `en-US`.

Try it first in a sandbox environment if you like: create one in Contentful (Settings → Environments, cloned from master) and set `CONTENTFUL_ENVIRONMENT` to its name.

## 1. Create the content types

```sh
bun run contentful:types
```

This runs `0001-create-client.cjs`, `0002-create-case-study.cjs`, `0003-create-photo.cjs`, then `0004-create-testimonial.cjs`. Each one prints its plan and asks you to confirm before it changes anything. Run this once: a second run stops with an error because the types already exist, and nothing is changed.

`0003-create-photo.cjs` (AWK-98) creates the `photo` type (image, alt, kind studio/atmosphere, optional credit name and link; the usage rules are in the field help text) and adds an optional `headerPhoto` link to the existing `process` (Pillar) type. If 0001 and 0002 are already applied, run it on its own:

```sh
npx contentful-migration --space-id "$CONTENTFUL_SPACE_ID" --environment-id "${CONTENTFUL_ENVIRONMENT:-master}" --access-token "$CONTENTFUL_MANAGEMENT_TOKEN" contentful/content-types/0003-create-photo.cjs
```

`0004-create-testimonial.cjs` (AWK-101) creates the `testimonial` type: quote, person's name and role (all required), a required Client and an optional Case Study. The homepage shows Testimonials only once at least three are published. Until the type exists, the site builds with no Testimonials section. If 0001 to 0003 are already applied, run it on its own the same way:

```sh
npx contentful-migration --space-id "$CONTENTFUL_SPACE_ID" --environment-id "${CONTENTFUL_ENVIRONMENT:-master}" --access-token "$CONTENTFUL_MANAGEMENT_TOKEN" contentful/content-types/0004-create-testimonial.cjs
```

## 2. Dry run the content migration

```sh
bun run contentful:migrate-work
```

This only reads from the space. It prints every logo asset, Client and Case Study it would create, any Work entries it skips (unpublished ones), and warnings. Check that:

- each Work Client name has its logo. A Client listed with "no logo" whose logo is in `logos/` needs its Work spelling added to that logo's `aliases` in `logos/logos.json`. Then dry run again.
- the Case Study slugs (`/work/<slug>`) look right.

To see the output without credentials, run it against a space export (or the sample fixture):

```sh
bun run contentful:migrate-work --export contentful/migrate-work/fixtures/work-export.json
# or, with a real export made by `npx contentful-cli space export`:
bun run contentful:migrate-work --export path/to/export.json
```

## 3. Real run

```sh
bun run contentful:migrate-work --apply
```

This creates and publishes, in order: the 18 logo assets, the Clients, then one Case Study per published Work entry. IDs are fixed (`clientLogo-<name>`, `client-<name>`, `caseStudy-<work entry id>`), so you can trace every Case Study back to its Work entry.

How the old Work fields map to a Case Study:

| Work | Case Study |
| --- | --- |
| clientName | client (one Client per distinct name, case and spacing ignored) |
| description | summary (if empty: the title, with a warning) |
| examples | gallery |
| category | title and capabilities |
| order | sortOrder |
| — | slug: client name plus title, made unique with `-2`, `-3`… |
| — | featured: false. heroMedia and body: empty. Set these in Contentful. |

## 4. Re-run

Run the dry run again (step 2). It should say "Nothing to create". Running `--apply` again is safe: it creates only what is missing, so if a run stops halfway (network error, rate limit), just run it again. If an earlier run stopped between creating and publishing an entry, the dry run warns about it. Publish that entry in Contentful by hand.

## Troubleshooting

- **Publishing a Case Study fails on `gallery`**: one of its Work examples is not an image or video. Remove it from the Case Study draft in Contentful, publish, and re-run.
- **A Client was created twice under two spellings**: add the alias to `logos/logos.json` before the real run. After it, merge them by hand in Contentful.

## Tests

`bun run test` runs the transform and planning tests (`migrate-work/*.test.ts`). They use fixtures only and need no credentials.
