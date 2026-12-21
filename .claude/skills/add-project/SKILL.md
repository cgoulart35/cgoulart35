---
name: add-project
description: Add a project to stormerg.com and the GitHub profile — featured (orbiting in the storm, a card, badges, optionally a how-it-ships pipeline) or in the "more" list — or change or remove one. Use when the user has a new project to show, renamed one, or wants one taken off.
---

# Add a project

Everything comes from `src/content.js` plus live GitHub data, so adding a project is a data change and a rebuild.
Never edit `README.md` or `img/` by hand.

## 1. Ask (only what you can't find)

- Featured or "more"? Featured projects are few (the storm has room for about four or five); "more" is a list.
- The repo name (`gh repo view cgoulart35/<repo>` confirms it exists and is public; private repos can't be shown).
- Featured only: display name, the link (its own site if it has one, else the repo), an accent color that differs
  from the others, a picture, and which badges make sense.

## 2. Make the change

**Featured** — add an entry to `featured` in `src/content.js`:

```js
{ id: 'kebab-id', name: 'Display Name', repo: 'RepoName', accent: '#rrggbb', img: 'img/<file>', url: 'https://…', tech: 'Python',
  ci: { workflow: 'ci.yml', branch: 'main' },          // only if the repo has a CI workflow
  badges: [['CI', '{ci}'], ['release', '{release}']] }  // tokens: {ci} {release} {stars} {version}; plain strings stay as written
```

- **No stale numbers**: never write counts, versions or stars into `line` or badges; use a token. Leave `line` out so
  the repo's GitHub description (first sentence) is used; if that reads badly, suggest improving the description on
  GitHub first, and only then set `line`.
- Pictures: the site's in `site/img/` (any size, shown cropped at about 118×172), the profile card's at
  `assets/thumb/<id>.jpg` or `.png` (about 340 px tall; resize with `sips -Z 340`). Use the project's own art.
- Optional pipeline: add `ship['Display Name'] = { title: '…, from X to Y', steps: [[name, text], …5 steps] }`.
- The orbit, cards, jump list, terminal (`ls`, `open`), profile cards and strikes all pick it up. Check the profile's
  `CARD_ZAP` in `scripts/profile.mjs` has a timing entry for each card (it cycles; add one if there are more cards
  than entries, with a period that shares no factor with the others).

**More list** — add `{ repo: 'RepoName' }` to `more` (add `line` only if the description reads badly).

## 3. Rebuild and check

```sh
GITHUB_TOKEN=$(gh auth token) node scripts/fetch-live.mjs   # so live.json knows the new repo
node scripts/build.mjs && node scripts/check.mjs && node scripts/qa.mjs
open dist/index.html preview.html
```

Look at the new card on both, at desktop and phone width (`.qa/` has screenshots). Then tell the user what changed
and ask before committing; pushing to `main` deploys.
