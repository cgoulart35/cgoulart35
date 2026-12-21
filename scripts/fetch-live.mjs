// Fetches everything that changes from GitHub and writes data/live.json: the contribution calendar, public
// repos with their descriptions, stars, releases and languages, CI results and README versions.
// Plain API calls, no AI. Runs every night in GitHub Actions; locally: GITHUB_TOKEN=$(gh auth token) node scripts/fetch-live.mjs
// If GitHub can't be reached, it exits with an error and leaves the old live.json alone.
import fs from 'node:fs';
import content from '../src/content.js';

const token = process.env.GITHUB_TOKEN;
if (!token) { console.error('GITHUB_TOKEN is not set. Locally: GITHUB_TOKEN=$(gh auth token) node scripts/fetch-live.mjs'); process.exit(1); }
const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'profile-build' };

async function gql(query, variables = {}) {
  const r = await fetch('https://api.github.com/graphql', { method: 'POST', headers, body: JSON.stringify({ query, variables }) });
  const j = await r.json();
  if (!r.ok || j.errors) throw new Error('GraphQL: ' + JSON.stringify(j.errors || j).slice(0, 400));
  return j.data;
}
async function rest(path) {
  const r = await fetch('https://api.github.com/' + path, { headers });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`GET ${path}: ${r.status}`);
  return r.json();
}

const { user } = await gql(`query($login: String!) { user(login: $login) {
  contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } } }
  repositories(ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false, first: 100, orderBy: { field: PUSHED_AT, direction: DESC }) {
    totalCount
    nodes { name description stargazerCount pushedAt isArchived
      languages(first: 15, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name } } }
      releases(first: 5, orderBy: { field: CREATED_AT, direction: DESC }) { nodes { tagName publishedAt isDraft isPrerelease } } } } } }`, { login: content.user });

const cal = user.contributionsCollection.contributionCalendar;
const repos = {};
for (const r of user.repositories.nodes) {
  repos[r.name] = {
    description: r.description || '', stars: r.stargazerCount, pushed: r.pushedAt, archived: r.isArchived,
    languages: Object.fromEntries(r.languages.edges.map(e => [e.node.name, e.size])),
    releases: r.releases.nodes.filter(x => !x.isDraft && !x.isPrerelease && x.publishedAt).map(x => ({ tag: x.tagName, date: x.publishedAt })),
  };
}

// CI: the latest finished run of each featured project's workflow on its branch
const ci = {};
for (const p of content.featured.filter(p => p.ci)) {
  const runs = await rest(`repos/${content.user}/${p.repo}/actions/workflows/${p.ci.workflow}/runs?branch=${encodeURIComponent(p.ci.branch)}&status=completed&per_page=1`);
  const c = runs?.workflow_runs?.[0]?.conclusion;
  ci[p.repo] = c === 'success' ? 'passing' : c === 'failure' ? 'failing' : c || null;
}

// versions named in a README's title, for projects without releases ("# GBot 8.3", "<h1 ...>GBot 8.3</h1>")
const version = {};
for (const p of content.featured.filter(p => p.badges.some(([, v]) => v === '{version}'))) {
  const r = await rest(`repos/${content.user}/${p.repo}/readme`);
  const text = r ? Buffer.from(r.content, 'base64').toString('utf8') : '';
  const m = text.match(/^#\s.*?(\d+(?:\.\d+)+)/m) || text.match(/<h1[^>]*>[^<]*?(\d+(?:\.\d+)+)/i);
  version[p.repo] = m ? m[1] : null;
}

const live = {
  fetched: new Date().toISOString(),
  contributions: cal.totalContributions,
  days: cal.weeks.flatMap(w => w.contributionDays.map(d => [d.date, d.contributionCount])),
  publicRepos: user.repositories.totalCount,
  repos, ci, version,
};
fs.writeFileSync(new URL('../data/live.json', import.meta.url), JSON.stringify(live, null, 1) + '\n');
console.log(`live.json: ${live.contributions} contributions, ${live.publicRepos} repos, CI ${JSON.stringify(ci)}, versions ${JSON.stringify(version)}`);
