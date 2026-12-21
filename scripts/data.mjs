// Merges src/content.js (hand-written) with data/live.json (fetched from GitHub) into the DATA object the site
// and the profile both use.
import fs from 'node:fs';
import content from '../src/content.js';

export function loadData() {
  const live = JSON.parse(fs.readFileSync(new URL('../data/live.json', import.meta.url), 'utf8'));
  const C = content, repo = name => live.repos[name] || { description: '', stars: 0, releases: [], languages: {}, pushed: null };
  const display = Object.fromEntries(C.featured.map(p => [p.repo, p.name]));
  const day = iso => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/New_York' });

  // a repo description's first sentence, without a leading "Name: "
  const firstSentence = (d, name) => { let s = (d || '').replace(new RegExp('^' + name + ':\\s*', 'i'), '').trim(); s = (s.match(/^.*?[.!?](?=\s|$)/) || [s])[0]; return s.charAt(0).toUpperCase() + s.slice(1); };

  const tokens = r => ({ ci: live.ci[r], release: repo(r).releases[0]?.tag, stars: String(repo(r).stars), version: live.version[r] });
  const featured = C.featured.map(p => ({
    id: p.id, name: p.name, repo: p.repo, accent: p.accent, img: p.img, url: p.url, tech: p.tech,
    line: p.line || firstSentence(repo(p.repo).description, p.name),
    badges: p.badges.map(([k, v]) => { const m = /^\{(\w+)\}$/.exec(v); return [k, m ? tokens(p.repo)[m[1]] : v]; }).filter(([, v]) => v),
  }));
  const more = C.more.map(m => ({ name: m.repo, line: m.line || firstSentence(repo(m.repo).description, m.repo),
    tech: Object.keys(repo(m.repo).languages)[0] || '', url: `https://github.com/${C.user}/${m.repo}` }));

  // languages across every public repo of mine, by size: the top four, then everything else
  const bytes = {};
  for (const r of Object.values(live.repos)) if (!r.archived) for (const [l, n] of Object.entries(r.languages)) if (!C.ignoreLanguages.includes(l)) bytes[l] = (bytes[l] || 0) + n;
  const total = Object.values(bytes).reduce((a, b) => a + b, 0) || 1, ranked = Object.entries(bytes).sort((a, b) => b[1] - a[1]);
  const colors = ['#b7e84b', '#8cc4e6', '#8f9cf0', '#f3c567'];
  const langs = ranked.slice(0, 4).map(([l, n], i) => [l, Math.round(100 * n / total), colors[i]]);
  langs.push(['Other', 100 - langs.reduce((a, l) => a + l[1], 0), '#52618c']);

  // latest: releases from any repo, and updates to the featured ones (a release beats an update the same day)
  const releases = Object.entries(live.repos).flatMap(([n, r]) => r.releases.map(x => ({ date: x.date, text: `${display[n] || n} ${x.tag} released`, repo: n, tag: x.tag, kind: 'release' })));
  const updates = C.featured.filter(p => repo(p.repo).pushed).map(p => ({ date: repo(p.repo).pushed, repo: p.repo, kind: 'update',
    text: `${p.name} updated` + (live.ci[p.repo] === 'passing' ? ', CI passing' : '') }));
  const events = [...releases, ...updates].sort((a, b) => b.date.localeCompare(a.date))
    .filter((e, i, all) => e.kind === 'release' || !all.some(o => o.kind === 'release' && o.repo === e.repo && day(o.date) === day(e.date)));
  // keep it varied: one entry per project per day, two per project at most
  const seenDay = new Set(), perRepo = {};
  const feed = events.filter(e => { const k = e.repo + day(e.date); if (seenDay.has(k) || (perRepo[e.repo] || 0) >= 2) return false; seenDay.add(k); perRepo[e.repo] = (perRepo[e.repo] || 0) + 1; return true; })
    .slice(0, 4).map(e => [day(e.date), e.text]);

  const newest = releases.sort((a, b) => b.date.localeCompare(a.date))[0];
  const stats = [[String(live.contributions), 'contributions in the last year'], [String(live.publicRepos), 'public repos of my own']];
  if (newest) stats.push([newest.tag, `latest release (${display[newest.repo] || newest.repo})`]);
  stats.push([String(C.featured.length), 'projects live']);

  return {
    name: C.name, handle: C.handle, role: C.role, bio: C.bio, site: C.site, user: C.user,
    total: live.contributions, repos: live.publicRepos, fetched: live.fetched,
    stats, tools: C.tools, featured, more, links: C.links, support: C.support, langs, feed,
    ship: Object.fromEntries(Object.entries(C.ship).map(([k, v]) => [k, v.steps])),
    shipTitle: Object.fromEntries(Object.entries(C.ship).map(([k, v]) => [k, v.title])),
    days: live.days,
  };
}
