# Dependencies and licences

The site is built from npm packages that run at build time only. None of them
is part of the published pages, and nobody redistributes this repository's
tooling, so the licence rule is wider than the one in core.

Every package in `package-lock.json`, direct or transitive, must carry one of
these licences, and `npm test` fails otherwise (`scripts/licences.mjs`):

- `Apache-2.0`, `MIT`, `BSD-2-Clause`, `BSD-3-Clause`, `ISC`, `PostgreSQL`: the
  list core uses.
- `0BSD`, `BlueOak-1.0.0`, `CC0-1.0`: permissive, and carried by small
  utilities the generator needs.
- `MPL-2.0` (the CSS build step) and `LGPL-3.0-or-later` (the image libraries
  that Astro installs as optional packages): copyleft on the library itself,
  used unmodified at build time and never shipped with the site.

A new direct dependency needs a reason in the table below. A new licence needs
a line above and a reason in the pull request.

| Package | Why |
|---|---|
| `astro` | the static site generator, and the markdown renderer |
| `@astrojs/starlight` | the documentation theme: navigation, search, dark mode |

`npm audit --audit-level=high` runs in every build. Moderate advisories in
build tooling that never sees untrusted input do not block it.
