// Checks the build. Run after scripts/build.mjs.
//   node scripts/check.mjs           the data, the built site, and that every file the site needs exists
//   node scripts/check.mjs --sync    also: the committed README.md and img/ match what the data builds
//                                    (CI runs this on pushes, so a hand edit or a forgotten rebuild fails)
//   node scripts/check.mjs --links   also: every link on the site and profile answers
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { loadData } from './data.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
process.chdir(root);
const args = process.argv.slice(2), problems = [], warnings = [];
const fail = m => problems.push(m), warn = m => warnings.push(m);

// ---- the data
const D = loadData();
for (const p of D.featured) {
  if (!p.line) fail(`${p.name}: no description (set one on GitHub, or "line" in src/content.js)`);
  if (!fs.existsSync('site/' + p.img)) fail(`${p.name}: site/${p.img} is missing`);
  if (!['jpg', 'png'].some(x => fs.existsSync(`assets/thumb/${p.id}.${x}`))) fail(`${p.name}: assets/thumb/${p.id}.jpg (or .png) is missing`);
  for (const [k, v] of p.badges) if (/^\{\w+\}$/.test(v)) fail(`${p.name}: badge ${k} has an unknown token ${v}`);
}
for (const k of Object.keys(D.ship)) if (!D.featured.some(p => p.name === k)) fail(`ship: "${k}" isn't a featured project's name`);
const age = (Date.now() - Date.parse(D.fetched)) / 864e5;
if (age > 3) warn(`data/live.json is ${age.toFixed(1)} days old: the nightly refresh may be failing`);

// ---- the built site
if (!fs.existsSync('dist/index.html')) fail('dist/ is missing: run node scripts/build.mjs first');
else {
  const html = fs.readFileSync('dist/index.html', 'utf8');
  if (html.includes('{{')) fail('dist/index.html still has a {{placeholder}}');
  for (const f of ['404.html', 'robots.txt', 'sitemap.xml', 'img/apple-touch-icon.png']) if (!fs.existsSync('dist/' + f)) fail(`dist/${f} is missing`);
  const nf = fs.existsSync('dist/404.html') ? fs.readFileSync('dist/404.html', 'utf8') : '';
  if (nf.includes('{{')) fail('dist/404.html still has a {{placeholder}}');
  [...nf.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach(m => { try { new vm.Script(m[1]); } catch (e) { fail(`dist/404.html inline script: ${e.message}`); } });
  [...nf.matchAll(/(?:src|href)="\/([^"#:]+?)"/g)].forEach(m => { if (!fs.existsSync('dist/' + m[1])) fail(`dist/404.html points at missing /${m[1]}`); });
  [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach((m, i) => { try { new vm.Script(m[1]); } catch (e) { fail(`dist/index.html inline script ${i + 1}: ${e.message}`); } });
  for (const f of ['art.js', 'data.js', 'snd/clips.js']) try { new vm.Script(fs.readFileSync('dist/' + f, 'utf8')); } catch (e) { fail(`dist/${f}: ${e.message}`); }
  const local = [...html.matchAll(/(?:src|href)="([^"#:]+?)"/g)].map(m => m[1]).filter(f => !f.includes('${')).concat(D.featured.map(p => p.img), ['snd/clips.js']);
  for (const f of new Set(local)) if (!fs.existsSync(path.join('dist', f))) fail(`dist/${f} is referenced but missing`);
}
const md = fs.readFileSync('README.md', 'utf8');
for (const m of md.matchAll(/(?:src|srcset)="(img\/[^"]+)"/g)) if (!fs.existsSync(m[1])) fail(`README.md uses ${m[1]}, which is missing`);

// ---- the committed profile matches the data (fonts aside: Google may encode the same subset differently)
if (args.includes('--sync')) {
  const norm = t => t.replace(/base64,[A-Za-z0-9+/=]+\)\}/g, 'FONT)}');
  const changed = execFileSync('git', ['status', '--porcelain', '--', 'README.md', 'img'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  for (const line of changed) {
    const f = line.slice(3), status = line.slice(0, 2);
    if (status.includes('?')) { fail(`${f} is built but not committed`); continue; }
    if (status.includes('D')) { fail(`${f} is committed but the build no longer makes it`); continue; }
    const before = execFileSync('git', ['show', 'HEAD:' + f], { encoding: 'utf8' });
    if (norm(before) !== norm(fs.readFileSync(f, 'utf8'))) fail(`${f} doesn't match the data: run node scripts/build.mjs and commit the result`);
  }
}

// ---- links
if (args.includes('--links')) {
  const urls = new Set([D.site, ...D.links.map(l => l.url), ...D.support.map(l => l.url), ...D.featured.map(p => p.url), ...D.more.map(m => m.url),
    ...D.featured.map(p => `https://github.com/${D.user}/${p.repo}`)]);
  await Promise.all([...urls].map(async u => {
    try {
      const r = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'Mozilla/5.0 (link check)' } });
      if (r.status >= 400) ([403, 429, 999].includes(r.status) ? warn : fail)(`${u} answered ${r.status}` + ([403, 429, 999].includes(r.status) ? ' (the site blocks bots; check it by hand now and then)' : ''));
    } catch (e) { fail(`${u}: ${e.cause?.code || e.message}`); }
  }));
}

for (const w of warnings) console.log('warning: ' + w);
for (const p of problems) console.log('PROBLEM: ' + p);
console.log(problems.length ? `${problems.length} problem(s).` : 'All checks passed.');
process.exit(problems.length ? 1 : 0);
