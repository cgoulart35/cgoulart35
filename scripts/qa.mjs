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
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 });
  // the site
  errors.length = 0;
  await cdp('Page.navigate', { url: 'file://' + path.join(root, 'dist/index.html') }); await z(1800);
  await layout(`site ${tag}`); await shot(`site-${tag}`);
  const term = await ev(`(async()=>{term(true);const run=c=>{$('ti').value=c;$('ti').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))};
    run('help');run('whoami');run('ls');run('neofetch');await new Promise(r=>setTimeout(r,200));const out=$('to').textContent;run('exit');await new Promise(r=>setTimeout(r,200));
    return {help:out.includes('Commands'),ls:out.includes(DATA.featured[0].name),closed:$('tw').hidden}})()`);
  ok(`site ${tag}: terminal`, term?.help && term?.ls && term?.closed, JSON.stringify(term));
  // closing the terminal keeps your place; play riff scrolls to the guitar and leaves the amp as it was
  const stay = await ev(`(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),run=c=>{$('ti').value=c;$('ti').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))};
    scrollTo({top:1500,behavior:'instant'});await w(100);const y=scrollY,moved={};
    for(const how of ['exit','quit','close','x']){term(true);await w(50);if(how==='x')$('tx').click();else run(how);await w(250);moved[how]=scrollY-y}
    const amp=()=>$('amp').getAttribute('aria-pressed'),riff=async()=>{scrollTo({top:0,behavior:'instant'});term(true);run('play riff');await w(1500);const b=$('off').getBoundingClientRect();run('exit');await w(100);return b.top<innerHeight&&b.bottom>0};
    const off0=amp(),seenOff=await riff(),off1=amp();$('amp').click();const seenOn=await riff(),on1=amp();$('amp').click();
    return {moved,off:[off0,off1],on:on1,seen:seenOff&&seenOn}})()`);
  ok(`site ${tag}: closing the terminal keeps the scroll position`, stay && Object.values(stay.moved).every(v => v === 0), JSON.stringify(stay?.moved));
  ok(`site ${tag}: play riff scrolls to the guitar, amp left as it was`, stay?.seen && stay.off.join() === 'false,false' && stay.on === 'true', JSON.stringify(stay));
  const jump = await ev(`(async()=>{pal();await new Promise(r=>setTimeout(r,100));$('q').value='activity';$('q').dispatchEvent(new Event('input'));
    $('q').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await new Promise(r=>setTimeout(r,900));return Math.abs(document.getElementById('activity').getBoundingClientRect().top)<200})()`);
  ok(`site ${tag}: jump list goes to Activity`, jump);
  const crack = await ev(`(async()=>{scrollTo({top:0,behavior:'instant'});await new Promise(r=>setTimeout(r,300));let zapped=0;const mo=new MutationObserver(()=>{zapped=Math.max(zapped,document.querySelectorAll('.zap').length)});mo.observe(document.body,{subtree:true,attributes:true,attributeFilter:['class']});crack();await new Promise(r=>setTimeout(r,400));mo.disconnect();return {cracked:$('lw').classList.contains('cracked'),zapped}})()`);
  ok(`site ${tag}: logo crack`, crack?.cracked && crack?.zapped > 0, JSON.stringify(crack));
  if (mobile) {
    // a real finger: strum the strings with the amp on (page must not scroll), slide along the chart, sound button in sync
    const touch = async (pts) => { const t = (type, [x, y]) => cdp('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      await t('touchStart', pts[0]); for (const p of pts.slice(1)) { await t('touchMove', p); await z(16); } await t('touchEnd', pts.at(-1)); await z(150); };
    const box = id => ev(`(async()=>{const e=$('${id}');e.scrollIntoView({block:'center',behavior:'instant'});await new Promise(r=>setTimeout(r,500));const b=e.getBoundingClientRect();return {x:b.left,y:b.top,w:b.width,h:b.height,sy:scrollY}})()`);
    await ev(`$('amp').getAttribute('aria-pressed')==='true'||$('amp').click();window.__ch=0;chug=()=>window.__ch++`);
    const g = await box('gt'); await touch(Array.from({ length: 12 }, (_, i) => [g.x + g.w / 2, g.y + 4 + i * 12]));
    const st = await ev(`({chugs:window.__ch,scrolled:scrollY})`);
    ok(`site ${tag}: strum the strings by touch`, st.chugs >= 5 && Math.abs(st.scrolled - g.sy) < 2, JSON.stringify({ ...st, before: g.sy }));
    const c = await box('storm'); const cell = await ev(`(()=>{const r=[...$('storm').querySelectorAll('[data-i]')].map(e=>e.getBoundingClientRect()).filter(b=>b.width);const b=r[Math.floor(r.length/2)];return {x:b.left+b.width/2,y:b.top+b.height/2}})()`);
    await touch([[cell.x, cell.y]]); const cap1 = await ev(`$('cap').textContent`);
    await touch(Array.from({ length: 8 }, (_, i) => [cell.x + i * 9, cell.y])); const cap2 = await ev(`$('cap').textContent`);
    ok(`site ${tag}: point at a day by touch`, /contribution/.test(cap1) && !/Point at/.test(cap1) && /contribution/.test(cap2) && cap1 !== cap2, JSON.stringify([cap1, cap2]));
    const s1 = await ev(`(async()=>{await new Promise(r=>setTimeout(r,300));return {pressed:sfx(),wait:$('snd').classList.contains('wait'),state:ac?.state,label:$('snd').textContent}})()`);
    const b = await ev(`(()=>{const e=$('snd');e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
    await touch([[b.x, b.y]]); await z(300);
    const s2 = await ev(`({pressed:sfx(),label:$('snd').textContent,green:getComputedStyle($('snd')).borderColor===getComputedStyle(document.documentElement).getPropertyValue('--volt').trim()||getComputedStyle($('snd')).color==='rgb(183, 232, 75)'})`);
    ok(`site ${tag}: sound on by default, button matches the audio`, s1.pressed && (s1.wait === (s1.state !== 'running')) && /Sound on/.test(s1.label) === (s1.state === 'running'), JSON.stringify(s1));
    const amp = async () => { const r = await ev(`(()=>{const e=$('amp');e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`); await touch([[r.x, r.y]]); await z(300);
      return ev(`({on:$('amp').getAttribute('aria-pressed')==='true',label:$('amp').textContent,green:getComputedStyle($('amp')).color==='rgb(183, 232, 75)',state:ac?.state})`); };
    const a1 = await amp(), a2 = await amp();   // the strum test left it on: off, then on again
    ok(`site ${tag}: amp button by tap matches its state`, !a1.on && !a1.green && /off/.test(a1.label) && a2.on && a2.green && a2.state === 'running', JSON.stringify([a1, a2]));
    ok(`site ${tag}: sound off by tap, button not green`, !s2.pressed && /Sound off/.test(s2.label) && !s2.green, JSON.stringify(s2));
  }
  // Konami code: keys on a computer, swipes + two taps on a phone
  await ev(`scrollTo({top:0,behavior:'instant'})`);
  if (!mobile) for (const key of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'])
    for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key, code: key.length > 1 ? key : 'Key' + key.toUpperCase(), windowsVirtualKeyCode: { ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, b: 66, a: 65 }[key] });
  else { const t = (type, x, y) => cdp('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    // gestures start on plain page (no link, button or canvas under the finger), so the taps don't open anything
    const [px, py] = await ev(`(()=>{for(let y=200;y<innerHeight-120;y+=20)for(let x=60;x<innerWidth-60;x+=15){const e=document.elementFromPoint(x,y);if(e&&!e.closest('a,button,canvas,input,svg,img,.card'))return [x,y]}return [195,420]})()`);
    for (const [dx, dy] of [[0, -90], [0, -90], [0, 90], [0, 90], [-90, 0], [90, 0], [-90, 0], [90, 0], [0, 0], [0, 0]]) { await t('touchStart', px, py); if (dx || dy) await t('touchMove', px + dx, py + dy); await t('touchEnd', px + dx, py + dy); await z(60); } }
  ok(`site ${tag}: Konami code sets off a storm`, await ev(`bursting`), '');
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
