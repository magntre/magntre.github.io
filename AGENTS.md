# Magntre documentation site

Builds https://magntre.github.io/ from this repository and from the markdown
that other repositories in the `magntre` organisation publish. Apache-2.0. The
home page introduces the Magntre system as a whole, not one of its projects.
Apart from that the site has a section for each product, with guides for the
people who use it and pages for the people who run it. Developers of plugins
have a place in that structure and no pages of their own yet. A product with
nothing to read gets no section. Contributor docs, ADRs and domain docs stay in
their own repositories.

## Hard rules

- Public repository: never commit secrets, real personal data or
  private/customer details, in code, docs, tests, commit messages or PR text.
  That includes tool-generated identifiers such as session links.
- Run `npm` and every other Node tool only through `./dev`, never on the host.
- Do not add comments to code: names and structure should say it.
- New code is TypeScript, including the Astro component frontmatter and the
  site configuration. The existing `.mjs` scripts and tests stay as they are
  until they are converted in a pull request of their own.
- Only repositories in the `magntre` organisation are sources. A third-party
  plugin repository is never published here.
- Every action in a workflow is pinned to a full commit sha, every checkout
  sets `persist-credentials: false`, and only the deploy job has write
  permissions. `tests/workflow.test.mjs` enforces this.
- A new npm package needs a reason in `docs/dependencies.md`. Every package,
  direct or transitive, must carry a licence on the list there; `npm test`
  checks the lockfile.
- Keep PRs small. Ask before an architectural decision.

## Working here

- `./dev npm ci --ignore-scripts` installs, `./dev npm test` runs the tests,
  `./dev npm run build` builds into `dist/`, and `./dev preview` serves the site
  on http://127.0.0.1:4321. CI runs the same commands through `./dev`, so a
  local build predicts CI.
- `sources.json` lists the repositories whose pages are published, and
  `docs/page-contract.md` is the contract their pages keep. `./scripts/fetch-sources.sh`
  checks out the listed folders into `.sources/` (public repositories, shallow
  and sparse, no credentials), and every build and preview then copies the
  pages from there into `src/content/docs/<mount>/`. Those folders are
  generated and ignored: pages of this repository go directly in
  `src/content/docs/`. With no sources listed there is nothing to fetch.
- Any problem with a source fails the whole run and nothing is deployed.
  `promised-urls.txt` lists the URLs that released binaries print, and the build
  fails if one is missing.
- Tests use `node:test`, with no test packages.

## Design

- The home page is `src/content/docs/index.mdx`. It only places the components
  in `src/components/home/` (hero, features, boundary, projects, authors,
  operate), and each holds its own copy and data. The story is a decentralised
  and extensible system of plugins: calls go directly between plugins, a plugin
  can be replaced by another with the same contract, and the core keeps track of
  them and issues what the operator grants. It does not say that plugins decide
  who may call them, or that the core is only a registry. A claim is made only
  where the core's decisions (ADRs) or specifications state it, and nothing
  promises what is not built. A claim about the system changes there first.
  The page carries no command lists or versions, which go stale.
- `src/styles/theme.css` holds the palette, the fonts and the polish for every
  page, and `src/styles/home.css` holds the home page only. Both are listed in
  `customCss` in `astro.config.ts`. Colours come from the tokens at the top of
  `theme.css`, in the light and the dark theme, and the stylesheets set no
  literal colour of their own.
- Components of the home page sit inside a `not-content` wrapper, so the
  Starlight article styles do not reach them. A rule in `theme.css` that styles
  article content excludes `.not-content *`.
- The fonts are Geist and Geist Mono, from the `@fontsource-variable` packages
  (`docs/dependencies.md`). Pages load no font from another host.
- The home page keeps working at phone width and without motion: an animation
  stops under `prefers-reduced-motion`. Look at both themes and a phone width
  before a design change, in a browser that runs in a container, never on the
  host.
- The gate is a pull request with the `build` check passing. There is no review
  stamp here.

## Settings this repository relies on

These live in GitHub, not in the repository, so they are listed here to be
restored or checked:

- Pages: source "GitHub Actions".
- Environment `github-pages`: deployments only from `main`.
- A ruleset on `main` requiring a pull request and the `build` check.
- `.github/CODEOWNERS` covers every path.

## Operations

- The site is built on every push to `main`, daily, and by hand (Actions, "Site",
  "Run workflow"). GitHub disables scheduled workflows after about 60 days
  without repository activity, so a long quiet period needs a manual run.
- A failed build never deploys, so the last good site keeps serving. GitHub
  mails the failure to whoever last edited the schedule.
- To roll back a bad page, revert it in the repository that owns it and run the
  workflow by hand.
