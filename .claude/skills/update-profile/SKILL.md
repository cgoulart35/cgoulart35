---
name: update-profile
description: Change what stormerg.com and the GitHub profile say or show — bio, role, links, support buttons, tools, how-it-ships steps, a section, wording, colors or effects — keeping the site and profile consistent. Use for any edit to the site or profile that isn't adding or removing a project (that's add-project).
---

# Update the site and profile

## Where things live

| Change | Edit |
| --- | --- |
| Bio, role, name, links, support buttons, tools, ship steps | `src/content.js` (both outputs use it) |
| A project's one-line description | its GitHub repo description (`gh repo edit cgoulart35/<repo> --description …`, ask first: it's public) |
| Site layout, sections, effects, terminal | `site/index.html` |
| Profile images and README layout | `scripts/profile.mjs` |
| Shared drawings (calendar storm, terrain, radar, icons) | `src/art.js` |
| Live numbers | nothing: `data/live.json` refreshes nightly; run `scripts/fetch-live.mjs` to refresh now |

## Rules

- **Consistent**: a change to one output is made in the other as far as GitHub allows (profile images: SVG with
  CSS/SMIL animation, no script, no sound, no hover; always dark). If something can't carry over, say so.
- **Nothing stale**: no counts, versions, stars or dates in hand-written text; they come from live data.
- **Mobile**: the site at 390 px and the profile's phone images (`*-m.svg`, swapped in under 600 px) must look right.
- **Reduced motion**: new animation stops under `prefers-reduced-motion` (site CSS media query; profile images
  have the `still` rule and the `.zz` / `.nz` classes).
- Never edit `README.md` or `img/` by hand.

## Rebuild and check

```sh
node scripts/build.mjs && node scripts/check.mjs && node scripts/qa.mjs
open dist/index.html preview.html
```

Read the `.qa/` screenshots for anything visual. Report what changed and ask before committing; pushing deploys.
