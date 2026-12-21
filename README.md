# magntre.github.io

The source of https://magntre.github.io/, the website and documentation for the
Magntre projects: a home page that introduces the product and its features, and
the operator pages that the projects publish from their own repositories. See
`AGENTS.md` for how it is built and the rules for changing it.

```
./dev npm ci --ignore-scripts
./dev preview
```

The preview serves the site on http://127.0.0.1:4321. Node runs only in
containers, through `./dev`.

- `src/content/docs/index.mdx` and `src/components/home/`: the home page.
- `src/styles/`: the theme and the home page styles.
- `sources.json` and `docs/page-contract.md`: the repositories whose pages are
  published here, and the rules their pages keep.
- `docs/dependencies.md`: the packages and licences the site may use.
