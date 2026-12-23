# Dependencies and licences

The site is built from npm packages that run at build time only, apart from the
two font packages below, whose font files are part of the published pages.
Nobody redistributes this repository's tooling, so the licence rule is wider
than the one in the ledger.

Every package in `package-lock.json`, direct or transitive, must carry one of
these licences, and `npm test` fails otherwise (`scripts/licences.mjs`):

- `Apache-2.0`, `MIT`, `BSD-2-Clause`, `BSD-3-Clause`, `ISC`, `PostgreSQL`: the
  list the ledger uses.
- `0BSD`, `BlueOak-1.0.0`, `CC0-1.0`: permissive, and carried by small
  utilities the generator needs.
- `MPL-2.0` (the CSS build step) and `LGPL-3.0-or-later` (the image libraries
  that Astro installs as optional packages): copyleft on the library itself,
  used unmodified at build time and never shipped with the site.
- `OFL-1.1`: the SIL Open Font License, carried by the font packages. It is a
  licence for fonts, which this site serves to readers' browsers, and the fonts
  are used unmodified. This site is documentation and not a product that anyone
  redistributes, so its terms cost nothing here.

A new direct dependency needs a reason in the table below. A new licence needs
a line above and a reason in the pull request.

| Package | Why |
|---|---|
| `astro` | the static site generator, and the markdown renderer |
| `@astrojs/starlight` | the documentation theme: navigation, search, dark mode |
| `@fontsource-variable/geist` | the text font of the site, as a self-hosted variable font, so pages load no font from another host |
| `@fontsource-variable/geist-mono` | the code and figure font, from the same source |

`npm audit --audit-level=high` runs in every build. Moderate advisories in
build tooling that never sees untrusted input do not block it.

`package.json` overrides two dependencies of `svgo`, `css-select` and
`css-what`, with newer major versions than `svgo` declares, because the ones it
declares have advisories with no fix in their own major. Remove the override
once `svgo` depends on the newer versions.
