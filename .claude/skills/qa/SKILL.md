---
name: qa
description: Full check of stormerg.com and the GitHub profile before pushing — build, data and sync checks, links, headless-Chrome checks at desktop and phone size, and a look at the screenshots. Use before any push, after a change to the site or profile, or when the user asks whether everything still works.
---

# QA

Run all of it; report failures with their output, and don't call it passing if any step was skipped.

1. **Build**: `node scripts/build.mjs` (needs the internet for fonts).
2. **Checks**: `node scripts/check.mjs --links`. Warnings about sites that block bots (403/429/999) are normal;
   open those links by hand if they matter. A stale-data warning means the nightly refresh is failing: look at the
   latest Actions run (`gh run list --workflow build.yml -L 5`).
3. **Sync** (only if you're about to commit): build, commit nothing yet, and confirm `git status` shows the rebuilt
   `README.md`/`img/` as the only profile changes, all coming from the data or code you changed.
4. **Browser**: `node scripts/qa.mjs`. It checks images, sideways scrolling, script errors, the terminal, the jump
   list and the logo crack on the site and the profile preview at 1440 and 390 px, and saves `.qa/*.png`.
5. **Look**: read every screenshot in `.qa/`. Check text isn't cut off or overlapping, cards line up, the phone
   layouts stack, and both match each other in content and style.
6. **Sound** (if audio changed): `node scripts/qa.mjs` can't hear. Render with an OfflineAudioContext in the page
   (peak under 1.0, no silence where sound should be) and ask the user to listen; never claim it sounds right.

Summarize: what passed, what failed (with output), what wasn't checked.
