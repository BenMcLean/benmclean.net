# [BenMcLean.net](https://benmclean.net/)

A static site built from markdown with [Eleventy](https://www.11ty.dev/), styled with
[TUI386.CSS](https://github.com/BenMcLean/tui386),
and published to [GitHub Pages](http://benmclean.github.io/benmclean.net).

## Preview

On Windows, double-click `preview.cmd`. It installs dependencies if they are missing, starts the
server and opens your browser. Close its window to stop. After dependencies change, run
`npm install`.

Or from a terminal:

```
npm install      # first time, and after dependencies change
npm start        # http://localhost:8080/, reloads as you save
```

## Write

| to | do this |
|---|---|
| add a page | create `src/about.md`; it is served at `/about/` |
| put it in the menu bar | add `{ "label": "About", "url": "/about/" }` to `nav` in `src/_data/site.json` |
| add an image or other file | put it in `src/images/` and link it from the root: `![Me](/images/me.png)` |
| change the page frame | edit `src/_includes/base.njk` |
| add your own CSS | edit `src/css/site.css` |

A page starts with a title, which names the browser tab. `description` is optional.

```markdown
---
title: About
description: Who I am.
---

# About
```

HTML works inside markdown, including TUI386's classes and your own from `site.css`. Text sits on
a grid of columns 8px wide and rows 16px tall, so size and space things in those steps. Wrap blocks
in `<div class="columns">` to set them side by side on wide screens. A blank line ends an HTML
block and markdown takes over, so keep them out of HTML you want left as it is.

Template syntax such as `{{ title }}` is not processed in markdown.

A `#` heading is shown as a cyan banner.

A quote is shown as a cyan window, and its first line is the window's title. A quote which starts with a
list, or which is only one line, has no title.

```markdown
> Contact
> - [Email](mailto:me@example.com)
```

The screen is blue, or black if the visitor's system is in dark mode. The toggle at the right of
the menu bar switches between them, and the browser remembers the choice. To change what visitors
see before they choose, add `data-theme="light"` (blue) or `data-theme="dark"` to `<html>` in
`base.njk`.

## Tabs

Indent with tabs everywhere except YAML (including front matter), which forbids them.
`.editorconfig` sets up your editor (VS Code needs the EditorConfig extension).

```
npm run lint             # report lines indented with spaces
npm run lint -- --fix    # convert them
```

Fenced code blocks and `<pre>` blocks are left alone. In markdown, runs of fewer than four spaces
are allowed, since they can't become tabs without changing what the line means.

## Publish

Push to `master`. `.github/workflows/pages.yml` checks indentation, builds the site and deploys it.
Pull requests are checked and built but not deployed.

## One-time setup

### GitHub

Create the repository, set Settings > Pages > Source to **GitHub Actions**, then push.
Do it in that order, or the first run fails (re-run it after changing the setting).

### Domain

1. Verify `benmclean.net` in your account's Settings > Pages, so nobody else can claim it.
2. In the repository's Settings > Pages, set the custom domain to `benmclean.net`.
3. In Cloudflare, remove the rule that redirects the domain to the GitHub profile, and replace the
   `@` and `www` DNS records with these, set to **DNS only**:

   | type | name | value |
   |---|---|---|
   | CNAME | `@` | `benmclean.github.io` |
   | CNAME | `www` | `benmclean.github.io` |

4. Once GitHub has issued the certificate, turn on **Enforce HTTPS** in Settings > Pages.
5. Run the `pages` workflow again (Actions > pages > Run workflow). Links are built for the address
   the site had at build time.

No `CNAME` file is needed: GitHub ignores it for sites deployed by Actions.
