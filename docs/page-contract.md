# Page contract

A repository that publishes pages here puts them in one folder (for example
`docs/operations` in the ledger) and keeps these rules. The build checks every page
(`scripts/contract.mjs`) and fails the whole run on a breach, so a bad page
stops the deploy and the last good site keeps serving. A source repository
should run the same rules in its own tests, so the breach shows in its pull
request and not in this repository's daily build.

- The first line is `# Title`. There is no front matter. The title is the page
  title, the sidebar entry and the page heading.
- There is no raw HTML, and no `<` followed by a letter, outside code. Write
  `<name>` in backticks. Use fenced code blocks: an indented block is not
  recognised as code.
- Links are relative, or are `https:` or `mailto:` links, or `#fragment` links.
  An absolute path or any other scheme is refused. A relative link leads to a
  page (`.md`) or an image in the same folder, or to another file of the same
  repository, which must exist. The site rewrites a link to a page to its site
  URL, and a link to another file to that file on GitHub at the commit the page
  was built from, so a page works in both places.
- Images are `.png`, `.jpg`, `.jpeg`, `.gif` or `.webp`, in the same folder.
- File and folder names are lowercase letters, digits and hyphens, so the page's
  URL is its file name. `README.md` is the page of its folder.
- The sidebar shows the `README.md` of a folder first, then the pages it links
  to in the order of the links, then any others by file name.
- No symbolic links anywhere in the folder.
- No email address and no home directory path (`/Users/...`). Addresses at
  `example.com`, `example.org`, `example.net`, `.example`, `.invalid`, `.test`
  and `.localhost`, and `noreply@...`, are fine.
- The folder holds at least one page.

A URL that a released binary prints goes in `promised-urls.txt`, and the build
fails if the site no longer has it. A page that is renamed or moved needs a
`redirects.json` entry from the old URL to the new one.

## Adding a source

Add an entry to `sources.json` in a pull request: `repo` (`magntre/<name>`),
`folder` (relative to the repository), `mount` (the URL path, for example
`ledger/operations`), `product` (the sidebar group, for example `Ledger`) and
`label` (the heading within it, for example `Operations`). Products appear in the
order in which the list first names them. Only repositories in the `magntre`
organisation can be listed.

An entry may also have `pages`, a list of page files such as `README.md`, for a
folder of which only some pages are ready. Only those are published, with every
image; a link to another page of the folder leads to it on GitHub. Without the
list the whole folder is published.
