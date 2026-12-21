# CLAUDE.md — cgoulart35 (stormerg.com + GitHub profile)

This repo is two things built from one set of data:

- **The website**, stormerg.com: `site/` → built into `dist/` → deployed to GitHub Pages by Actions.
- **The GitHub profile README**: `README.md` + `img/` at the root (GitHub shows them from the repo, so they're committed).

## Layout

| Path | What | Edited by |
| --- | --- | --- |
| `src/content.js` | Everything said by hand: projects, links, bio, tools, how-it-ships steps | hand |
| `data/live.json` | Everything that changes: contributions, repos, releases, stars, CI, versions | `scripts/fetch-live.mjs` (nightly) |
| `scripts/data.mjs` | Merges the two into `DATA`, the object both outputs use | hand |
| `src/art.js` | Drawing shared by site and profile (storm calendar, terrain, MA radar, icons) | hand |
| `site/` | The site: `index.html` (`{{bio}}`-style placeholders filled from DATA), `img/`, `snd/` | hand |
| `assets/thumb/` | Project pictures for the profile cards (`<id>.jpg` or `.png`, ~340 px) | hand |
| `scripts/profile.mjs` | Draws README.md and every `img/*.svg` | hand |
| `README.md`, `img/` | The profile | **built — never edit by hand** |
| `dist/`, `preview.html`, `.qa/` | Build output, profile preview, QA screenshots | built, not committed |

## Rules

- **Nothing hand-written may go stale.** No counts, versions, stars or dates in `src/content.js`, `site/` or
  `scripts/profile.mjs` text. Anything that changes comes from `data/live.json`: a badge token (`{ci}`, `{release}`,
  `{stars}`, `{version}`) or the repo's GitHub description (a project's line is its first sentence unless `line` is set).
  Fixed facts are fine ("100% coverage" is enforced by GBot's CI; "opens Oct 1" is the event's rule).
- **Never edit `README.md` or `img/` by hand.** Change the data or the drawing code, then rebuild. CI fails a push whose
  committed profile doesn't match what the data builds (`check.mjs --sync`).
- **Site and profile stay consistent.** A change to one (a section, a color, an effect, wording) gets made in the
  other too, as far as GitHub allows: profile images are SVGs with CSS/SMIL animation but no script, no sound,
  no hover. Both always dark.
- **Live data is plain code.** The nightly refresh calls GitHub's API; no AI runs in it.
- **Sound clips** are CC0 (credits in `site/snd/CREDITS.md`). New sounds must be CC0 or similarly free, and get a line there.
- Commit or push only when asked. Pushing to `main` deploys the site.

## Commands

```sh
GITHUB_TOKEN=$(gh auth token) node scripts/fetch-live.mjs   # refresh data/live.json (CI does this nightly)
node scripts/build.mjs                                       # build dist/, README.md, img/, preview.html
node scripts/check.mjs [--sync] [--links]                    # data, site and file checks; --sync: profile matches data
node scripts/qa.mjs                                          # headless Chrome: desktop + phone, interactions, screenshots
open dist/index.html preview.html                            # look at both
```

Build needs the internet (font subsets from Google Fonts). Node 22+; no npm dependencies.

## Deploy

`.github/workflows/build.yml`: push to `main` → build, `check --sync`, deploy to Pages. Nightly (and the
"Run workflow" button): fetch live data → build → commit the refreshed profile → deploy; a separate job checks links.
Pages source is "GitHub Actions"; the custom domain stormerg.com is set in the repo's Pages settings (DNS in
Cloudflare, DNS-only, like gbot.stormerg.com).

## Skills

`.claude/skills/`: **add-project** (feature or list a project), **update-profile** (bio, links, tools, ship steps,
sections), **qa** (full check before pushing).

## Easter eggs (keep them working)

Terminal (`` ` `` or the `>_` button): help, whoami, ls, open, cat about, neofetch, links, play riff (Trivium's "Crown
In The Grave" opening, bars 1–4), storm (a burst of strikes), sound on|off, sudo, rm, clear, exit. Logo: five clicks
cracks it. Jump list: ⌘K. Headings decode like a hack. Random lightning strikes elements on both site and profile. Konami code (↑↑↓↓←→←→ B A, or swipes then two taps on a phone) sets off a storm. Missing pages get site/404.html ("Struck by lightning").
