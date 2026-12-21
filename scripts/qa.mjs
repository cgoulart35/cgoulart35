// Looks at the built site and the profile preview in headless Chrome, at desktop and phone sizes:
// script errors, broken images, sideways scrolling, and the main interactions (terminal, jump list, logo crack).
// Saves screenshots to .qa/ (not committed). Run after scripts/build.mjs. Needs Google Chrome (CHROME=path to override).
// Usage: node scripts/qa.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CHROME = process.env.CHROME || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'google-chrome');
const PORT = 9400 + Math.floor(Math.random() * 400), profile = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-chrome-'));
fs.mkdirSync(path.join(root, '.qa'), { recursive: true });
const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
const z = ms => new Promise(r => setTimeout(r, ms));
let target; for (let i = 0; i < 60 && !target; i++) { await z(250); target = await fetch(`http://127.0.0.1:${PORT}/json`).then(r => r.json()).then(a => a.find(x => x.type === 'page')).catch(() => null); }
if (!target) { console.error('Chrome did not start (set CHROME to its path).'); process.exit(2); }
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let n = 0; const wait = {}, errors = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) wait[m.id](m); else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
const cdp = (method, params = {}) => new Promise(r => { wait[++n] = r; ws.send(JSON.stringify({ id: n, method, params })); });
const ev = async expr => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) errors.push(expr.slice(0, 60) + ': ' + JSON.stringify(r.result.exceptionDetails.exception?.description)); return r.result?.result?.value; };
const shot = async name => fs.writeFileSync(path.join(root, '.qa', name + '.png'), Buffer.from((await cdp('Page.captureScreenshot', { captureBeyondViewport: false })).result.data, 'base64'));
await cdp('Runtime.enable'); await cdp('Page.enable');

const results = [];
const ok = (name, pass, detail = '') => results.push([pass ? 'ok  ' : 'FAIL', name, detail]);
const layout = async label => {
  const r = await ev(`(async()=>{await document.fonts.ready;const imgs=[...document.images];await Promise.all(imgs.map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})));
    return {broken:imgs.filter(i=>!i.naturalWidth).map(i=>i.getAttribute('src')),overflow:document.documentElement.scrollWidth-innerWidth}})()`);
  ok(`${label}: images load`, !r.broken.length, r.broken.join(', '));
  ok(`${label}: no sideways scrolling`, r.overflow <= 0, r.overflow > 0 ? r.overflow + 'px too wide' : '');
};

for (const [w, h, mobile, tag] of [[1440, 900, false, 'desktop'], [390, 844, true, 'phone']]) {
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  // the site
  errors.length = 0;
  await cdp('Page.navigate', { url: 'file://' + path.join(root, 'dist/index.html') }); await z(1800);
  await layout(`site ${tag}`); await shot(`site-${tag}`);
  const term = await ev(`(async()=>{term(true);const run=c=>{$('ti').value=c;$('ti').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))};
    run('help');run('whoami');run('ls');run('neofetch');await new Promise(r=>setTimeout(r,200));const out=$('to').textContent;run('exit');await new Promise(r=>setTimeout(r,200));
    return {help:out.includes('Commands'),ls:out.includes(DATA.featured[0].name),closed:$('tw').hidden}})()`);
  ok(`site ${tag}: terminal`, term?.help && term?.ls && term?.closed, JSON.stringify(term));
  const jump = await ev(`(async()=>{pal();await new Promise(r=>setTimeout(r,100));$('q').value='activity';$('q').dispatchEvent(new Event('input'));
    $('q').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await new Promise(r=>setTimeout(r,900));return Math.abs(document.getElementById('activity').getBoundingClientRect().top)<200})()`);
  ok(`site ${tag}: jump list goes to Activity`, jump);
  const crack = await ev(`(async()=>{scrollTo(0,0);await new Promise(r=>setTimeout(r,300));crack();await new Promise(r=>setTimeout(r,120));return {cracked:$('lw').classList.contains('cracked'),zapped:document.querySelectorAll('.zap').length}})()`);
  ok(`site ${tag}: logo crack`, crack?.cracked && crack?.zapped > 0, JSON.stringify(crack));
  ok(`site ${tag}: no script errors`, !errors.length, errors.join(' | '));
  // the profile preview
  errors.length = 0;
  await cdp('Page.navigate', { url: 'file://' + path.join(root, 'preview.html') }); await z(1500);
  await layout(`profile ${tag}`); await shot(`profile-${tag}`);
  ok(`profile ${tag}: no script errors`, !errors.length, errors.join(' | '));
}
await new Promise(r => { ch.on('exit', r); ch.kill(); }); fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
for (const [s, name, d] of results) console.log(`${s} ${name}${d ? '  (' + d + ')' : ''}`);
console.log(`Screenshots in .qa/. ${results.filter(r => r[0] === 'FAIL').length} failed.`);
process.exit(results.some(r => r[0] === 'FAIL') ? 1 : 0);
