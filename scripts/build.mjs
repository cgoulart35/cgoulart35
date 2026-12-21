// Builds everything from src/content.js + data/live.json:
//   dist/                  the website (deployed to GitHub Pages; not committed)
//   README.md, img/        the GitHub profile (committed: GitHub shows them from the repo)
//   preview.html           a GitHub-like preview of the profile (not committed)
// Usage: node scripts/build.mjs           (needs the internet once per run, for font subsets from Google Fonts)
import fs from 'node:fs';
import path from 'node:path';
import { loadData } from './data.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
process.chdir(root);
const DATA = loadData();
globalThis.DATA = DATA;
await import('../src/art.js');

// ---- the website
fs.rmSync('dist', { recursive: true, force: true });
fs.cpSync('site', 'dist', { recursive: true });
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
for (const page of ['index.html', '404.html']) {   // 404.html: GitHub Pages serves it for any missing page
  const html = fs.readFileSync(`site/${page}`, 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => {
    if (!(k in DATA)) throw new Error(`site/${page} uses {{${k}}}, which isn't in the data`);
    return esc(DATA[k]);
  });
  fs.writeFileSync(`dist/${page}`, html);
}
// for search engines: one page, refreshed when the data is
fs.writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${DATA.site}/sitemap.xml\n`);
fs.writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${DATA.site}/</loc><lastmod>${(DATA.fetched || new Date().toISOString()).slice(0, 10)}</lastmod></url></urlset>\n`);
fs.copyFileSync('src/art.js', 'dist/art.js');
fs.writeFileSync('dist/data.js', '// Built by scripts/build.mjs from src/content.js and data/live.json. Do not edit.\nglobalThis.DATA = ' + JSON.stringify(DATA) + ';\n');
// sound clips inlined into one script: it loads only when someone turns sound on, and also works from file://
const clips = { close: ['thunder-close'], far: ['thunder-far', 'thunder-far2'], zap: ['zap-1', 'zap-2'] };
fs.writeFileSync('dist/snd/clips.js', 'globalThis.CLIPS=' + JSON.stringify(Object.fromEntries(Object.entries(clips).map(([k, list]) =>
  [k, list.map(f => fs.readFileSync(`site/snd/${f}.m4a`).toString('base64'))]))) + ';\n');
fs.writeFileSync('dist/.nojekyll', '');

// ---- the profile
await import('./profile.mjs');

const kb = d => Math.round(fs.readdirSync(d, { recursive: true }).map(f => path.join(d, f)).filter(f => fs.statSync(f).isFile()).reduce((a, f) => a + fs.statSync(f).size, 0) / 1024);
console.log(`Built dist/ (${kb('dist')} KB) and the profile: README.md + img/ (${kb('img')} KB). Data fetched ${DATA.fetched}.`);
