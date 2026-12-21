// Builds the GitHub profile: README.md and its images in img/ (desktop and phone versions), plus preview.html,
// a GitHub-like preview that isn't committed. Run by scripts/build.mjs, which sets globalThis.DATA (the same data
// the site gets) and loads src/art.js first. Never edit README.md or img/ by hand: they are rebuilt from the data.
import fs from 'node:fs';
const D = globalThis.DATA, img = f => fs.readFileSync('assets/' + f).toString('base64');
fs.mkdirSync('img', { recursive: true });
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const HEADS = ['Projects', 'Activity', 'How it ships', 'Off the clock'];
const EXTRA = 'Latest Built with';

// ---- fonts: only the characters we use, embedded so the images look the same everywhere
const chars = [...new Set(JSON.stringify(D) + HEADS.join('') + EXTRA + 'StormerG Christopher Goulart software engineer in Massachusetts 0123456789%·→…–—’ ' +
  OFF.join(' ') + 'Greater Boston ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%&*+<>/=')].join('');
// Each image is drawn with the fonts for every character in the profile, then trimmed: its fonts are swapped for
// subsets of just the characters it shows (a heading needs one word, not the whole alphabet).
const FAMILY = { D: ['Grenze+Gotisch', 700], B: ['Barlow', 400], B6: ['Barlow', 600], M: ['Martian+Mono', 400] }, subsets = {}, pending = [];
const unesc = t => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
async function subset(svgText) {
  const shown = [...new Set(unesc(svgText.replace(/<style>[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '')))].sort().join('') + ' ';
  const faces = [...svgText.matchAll(/@font-face\{font-family:(\w+);src:url\(data:font\/woff2;base64,[A-Za-z0-9+/=]+\)\}/g)];
  for (const [whole, name] of faces) { const [fam, w] = FAMILY[name], key = name + shown;
    subsets[key] ??= font(fam, w, name, shown);
    svgText = svgText.replace(whole, await subsets[key]); }
  return svgText;
}
async function font(fam, w, name, text = chars) {
  const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${fam}:wght@${w}&text=${encodeURIComponent(text)}`, { headers: { 'User-Agent': 'Mozilla/5.0 Chrome/130.0' } })).text();
  const u = css.match(/url\((.+?)\)/)[1];
  return `@font-face{font-family:${name};src:url(data:font/woff2;base64,${Buffer.from(await (await fetch(u)).arrayBuffer()).toString('base64')})}`;
}
const [fD, fB, fB6, fM] = await Promise.all([font('Grenze+Gotisch', 700, 'D'), font('Barlow', 400, 'B'), font('Barlow', 600, 'B6'), font('Martian+Mono', 400, 'M')]);
const still = '@media(prefers-reduced-motion:reduce){*{animation:none!important}.b{opacity:0!important}.nz{display:none}}';
const svg = (w, h, label, fonts, style, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}"><style>${fonts}${style}${still}</style>${body}</svg>`;
// ---- strikes on the profile, like the site's random ones. A profile image can't talk to the others, so each box
// (a card, a tile, the stats...) carries its own: a bolt in from its top edge, a flickering glow along its border and
// arcs crawling on its edges. Every box repeats on its own long, odd period from its own start, so strikes land at
// what look like random moments all down the page.
const FLICK = [[0, 0], [.02, 1], [.12, .2], [.2, 1], [.3, .4], [.42, .85], [.6, 0]];
function strikeFX(boxes, seedBase = 1) {
  let q = seedBase * 7919 + 13; const rr = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const anim = (T, b, vals) => `<animate attributeName="opacity" dur="${T}s" begin="${b}s" repeatCount="indefinite" values="${vals.map(v => v[1]).join(';')};0" keyTimes="${vals.map(v => (v[0] / T).toFixed(5)).join(';')};1"/>`;
  const alt = k => FLICK.map(([t], i) => [t, i === 0 || i === FLICK.length - 1 ? 0 : (i + k) % 2]);   // two arc sets take turns
  const jag = (pts, amp) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${(x + (i && i < pts.length - 1 ? (rr() - .5) * amp : 0)).toFixed(1)} ${(y + (i && i < pts.length - 1 ? (rr() - .5) * amp : 0)).toFixed(1)}`).join('');
  const edgeArc = ({ x, y, w, h }) => { const L = 2 * (w + h), st = rr(), len = .06 + rr() * .12, P = t => { t = (t % 1 + 1) % 1; const d = t * L; return d < w ? [x + d, y] : d < w + h ? [x + w, y + d - w] : d < 2 * w + h ? [x + w - (d - w - h), y + h] : [x, y + h - (d - 2 * w - h)]; };
    return jag(Array.from({ length: 9 }, (_, i) => P(st + len * i / 8)), 9); };
  return `<defs><filter id="zg" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><style>@media(prefers-reduced-motion:reduce){.zz{display:none}}</style>` +
    boxes.map(bx => { const { x, y, w, h, T, b, bolt = true, glow = true } = bx, tx = x + w * (.2 + rr() * .6), ty = y + h * (.3 + rr() * .3), x0 = tx + (rr() - .5) * Math.min(160, w * .5);
      const bp = bolt ? jag(Array.from({ length: 8 }, (_, i) => [x0 + (tx - x0) * i / 7, y - 2 + (ty - y + 2) * i / 7]), 26) : '';
      return `<g class="zz" fill="none" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">` +
        (glow ? `<g opacity="0">${anim(T, b, FLICK)}<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#cfe8ff" opacity=".16" style="mix-blend-mode:screen"/><rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${h - 4}" rx="10" stroke="#b7e84b" stroke-width="6" opacity=".8" filter="url(#zg)"/><rect x="${x + 1.5}" y="${y + 1.5}" width="${w - 3}" height="${h - 3}" rx="10" stroke="#eaffc4" stroke-width="1.6"/></g>` : '') +
        (bolt ? `<g opacity="0">${anim(T, b, FLICK)}<path d="${bp}" stroke="#8cc4e6" stroke-width="9" opacity=".4" filter="url(#zg)"/><path d="${bp}" stroke="#f4fbff" stroke-width="2.6"/></g>` : '') +
        [0, 1].map(k => `<g opacity="0" filter="url(#zg)">${anim(T, b, alt(k))}${Array.from({ length: w > 300 ? 7 : 5 }, (_, i) => `<path d="${edgeArc(bx)}" stroke="${i % 3 ? '#d8f7a0' : '#bfe3fa'}" stroke-width="${1.6 + (i % 2) * 1}"/>`).join('')}</g>`).join('') + '</g>';
    }).join('');
}
// which boxes strike, and how often: [x, y, w, h, period s, first strike s]. Periods are long and don't share factors.
const ZAPS = {
  'stats': [[0, 0, 840, 60, 17, 2.5]], 'stats-m': [[0, 0, 400, 128, 17, 2.5]],
  'latest': [[0, 0, 840, 173, 19, 4]], 'latest-m': [[0, 0, 400, 284, 19, 4]],
  'ship': [[0, 0, 840, 196, 23, 3]], 'ship-m': [[0, 0, 400, 454, 23, 3]],
  'off': [[0, 0, 272, 196, 13, 2], [284, 0, 272, 196, 19, 6.5], [568, 0, 272, 196, 23, 10]],
  'off-m': [[0, 0, 400, 196, 13, 2], [0, 208, 400, 196, 19, 6.5], [0, 416, 400, 196, 23, 10]],
};
const CARD_ZAP = [[17, 1.5], [23, 5], [19, 8.5], [29, 3.5]];
const out = (f, s) => { const k = f.replace(/\.svg$/, ''), z = ZAPS[k] || (k.startsWith('card-') && (() => { const i = D.featured.findIndex(p => 'card-' + p.id === k), [T, b] = CARD_ZAP[i % CARD_ZAP.length]; return [[0, 0, 410, 170, T, b]]; })());
  if (z) { const [, , , , T, b] = z[0], kt = FLICK.map(v => (v[0] / T).toFixed(5)).join(';') + ';1', fx = strikeFX(z.map(([x, y, w, h, T, b]) => ({ x, y, w, h, T, b })), k.length + k.charCodeAt(0));
    s = z.length > 1 ? s.replace(/<\/svg>$/, fx + '</svg>')   // several tiles: each one lights up on its own, no shared shake
      : s.replace(/(<\/style>)/, `$1<g class="zz-shake"><animateTransform attributeName="transform" type="translate" dur="${T}s" begin="${b}s" repeatCount="indefinite" calcMode="discrete" values="0 0;2 -1;-2 1;1 1;-1 0;1 -1;0 0;0 0" keyTimes="${kt}"/>`).replace(/<\/svg>$/, '</g>' + fx + '</svg>'); }
  pending.push(subset(s).then(t => fs.writeFileSync('img/' + f, t))); };
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * t + parseInt(b.slice(i, i + 2), 16) * (1 - t)).toString(16).padStart(2, '0')).join('');
const wrap = (s, n) => s.split(' ').reduce((a, w) => { const t = (a.at(-1) + ' ' + w).trim(); t.length > n ? a.push(w) : (a[a.length - 1] = t); return a; }, ['']);

// pill: the same "label | value" badge the site draws
const CW = 6.9; // Martian Mono advance at 10.5px
function pills(list, x0, y, maxX, accent) {
  let x = x0, s = '';
  for (const [l, v] of list) {
    const lw = l.length * CW + 14, vw = v ? v.length * CW + 14 : 0;
    if (x + lw + vw > maxX && x > x0) { x = x0; y += 28; }
    s += `<rect x="${x}" y="${y}" width="${lw + vw}" height="22" rx="4" fill="#1c2746"/>`;
    if (v) s += `<path d="M${x + lw} ${y}h${vw - 4}a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4h-${vw - 4}z" fill="${mix(accent, '#121a31', .22)}"/><text x="${x + lw + vw / 2}" y="${y + 15}" text-anchor="middle" font-family="M" font-size="10.5" fill="${accent}">${esc(v)}</text>`;
    s += `<text x="${x + lw / 2}" y="${y + 15}" text-anchor="middle" font-family="M" font-size="10.5" fill="#98a5c2">${esc(l)}</text>`;
    x += lw + vw + 7;
  }
  return [s, y + 22];
}

// ---- banner: the same storm and orbiting projects as the site's opening
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// ---- decoding text: noise frames in volt, then the real text. Each one loops on its own odd period from its own
// start, so they drift apart and one decodes every few seconds, like random (a profile image can't see scrolling).
const GL = 'ABCDEFGHJKLMNPQRSTUVXZ0123456789#$%&*+<>/=';
function decode(h, attrs, final, T, begin, F = 7, step = .07) {
  let r = 11 + h.length; const rr = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const frames = Array.from({ length: F }, (_, f) => [...h].map((c, i) => c === ' ' || i / h.length < f / F ? c : GL[rr() * GL.length | 0]).join(''));
  const kt = k => (k * step / T).toFixed(4), an = `dur="${T}s" begin="${begin}s" repeatCount="indefinite" calcMode="discrete"`;
  return frames.map((t, f) => `<text ${attrs} class="nz" fill="#b7e84b" opacity="0"><animate attributeName="opacity" ${an} values="0;1;0;0" keyTimes="0;${kt(f)};${kt(f + 1)};1"/>${esc(t)}</text>`).join('') +
    `<text ${attrs} fill="${final}"><animate attributeName="opacity" ${an} values="0;1" keyTimes="0;${kt(F)}"/>${esc(h)}</text>`;
}
// the name, electrified: a glowing double that flickers and jitters, with arcs crawling along its edges (two sets, swapped)
function electric(x, y, size, cls = ['el', 'a1', 'a2'], defs = true) { const w = size * 3.75, top = y - size * .72, bot = y + size * .08; let q = 3;
  const rr = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const arc = (x0, y0, x1, y1) => { let d = `M${x0.toFixed(1)} ${y0.toFixed(1)}`; for (let k = 1; k <= 8; k++) d += `L${(x0 + (x1 - x0) * k / 8 + (rr() - .5) * 12).toFixed(1)} ${(y0 + (y1 - y0) * k / 8 + (rr() - .5) * 12).toFixed(1)}`; return d; };
  const set = n => Array.from({ length: n }, () => { const side = rr() * 4 | 0, t = rr() * .8, l = .1 + rr() * .15;
    return side === 0 ? arc(x + w * t, top, x + w * (t + l), top) : side === 1 ? arc(x + w * t, bot, x + w * (t + l), bot) : side === 2 ? arc(x - 4, top + (bot - top) * t * .6, x - 4, top + (bot - top) * (t * .6 + .4)) : arc(x + w + 4, top + (bot - top) * t * .6, x + w + 4, top + (bot - top) * (t * .6 + .4)); });
  const paths = (cls, list) => `<g class="${cls}" fill="none" stroke-linejoin="round" stroke-linecap="round" filter="url(#eg)">${list.map((d, i) => `<path d="${d}" stroke="${i % 3 ? '#d8f7a0' : '#bfe3fa'}" stroke-width="${1.5 + (i % 2)}"/>`).join('')}</g>`;
  return (defs ? `<defs><filter id="eg" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>` : '') +
    `<text class="${cls[0]}" x="${x}" y="${y}" font-family="D" font-size="${size}" fill="#f4ffe0" stroke="#b7e84b" stroke-width="2" filter="url(#eg)">StormerG</text>` + paths(cls[1], set(5)) + paths(cls[2], set(5));
}
function banner(W, H, cx, cy, R, textAt, phone) {
  seed = 7;
  const ring = (lo, hi, n) => Array.from({ length: n }, (_, i) => { const r = lo + rnd() * (hi - lo), a = (i % 3) * 2.094 - Math.log(r) * 2.3 + (rnd() - .5) * (.3 + r * .5); return `<circle cx="${(Math.cos(a) * r * R).toFixed(1)}" cy="${(Math.sin(a) * r * R).toFixed(1)}" r="${(1 + rnd() * 1.4).toFixed(1)}" opacity="${(.35 + rnd() * .6).toFixed(2)}"/>`; }).join('');
  const TILT = .46, orbit = r => `M${cx + r * R} ${cy}A${r * R} ${r * R * TILT} 0 1 1 ${cx - r * R} ${cy}A${r * R} ${r * R * TILT} 0 1 1 ${cx + r * R} ${cy}`;
  const radii = [.62, .9, .72, .97], dur = 80;
  const nodes = D.featured.map((p, i) => `<path d="${orbit(radii[i])}" fill="none" stroke="#8cc4e6" stroke-opacity=".13"/>`).join('') +
    D.featured.map((p, i) => `<g><animateMotion dur="${dur}s" begin="-${(i * .25 + .07) * dur}s" repeatCount="indefinite" path="${orbit(radii[i])}"/><circle r="12" fill="${p.accent}" opacity=".18"/><circle r="5.5" fill="${p.accent}"/><text x="12" y="5.5" font-family="B6" font-size="${phone ? 17 : 15}" fill="#dfe5ee" stroke="#0b1020" stroke-width="4" paint-order="stroke">${esc(p.name)}</text></g>`).join('');
  const bolts = [[0, -R * .55, -R * .05], [3, R * .5, R * .1], [6, -R * .2, R * .28]].map(([t, x, y]) => {
    let d = `M${cx} ${cy}`; for (let k = 1; k <= 5; k++) d += `L${(cx + x * k / 5 + (k < 5 ? (rnd() - .5) * 30 : 0)).toFixed(1)} ${(cy + y * k / 5 + (k < 5 ? (rnd() - .5) * 16 : 0)).toFixed(1)}`;
    return `<g class="b" style="animation-delay:${t}s" fill="none" stroke-linejoin="round"><path d="${d}" stroke="#8cc4e6" stroke-width="8" opacity=".3"/><path d="${d}" stroke="#f1f8ff" stroke-width="2"/></g>`;
  }).join('');
  const burst = Array.from({ length: 7 }, (_, k) => { const a = rnd() * Math.PI * 2, rr2 = .35 + rnd() * .6, x = Math.cos(a) * R * rr2, y = Math.sin(a) * R * rr2 * TILT;
    let d = `M${cx + (rnd() - .5) * 40} ${cy - R * .9}`; for (let q = 1; q <= 6; q++) d += `L${(cx + x * q / 6 + (q < 6 ? (rnd() - .5) * 34 : 0)).toFixed(1)} ${(cy - R * .9 + (R * .9 + y) * q / 6 + (q < 6 ? (rnd() - .5) * 18 : 0)).toFixed(1)}`;
    return `<g class="bb" style="animation-delay:${(20 + k * .42 + rnd() * .15).toFixed(2)}s" fill="none" stroke-linejoin="round"><path d="${d}" stroke="#8cc4e6" stroke-width="8" opacity=".3"/><path d="${d}" stroke="#f1f8ff" stroke-width="2"/></g>`; }).join('');
  const [tx, ty, size, L] = textAt;
  return svg(W, H, `${D.handle}. ${D.name}, ${D.role.charAt(0).toLowerCase() + D.role.slice(1)}.`, fD + fB + fB6 + fM,
    `.o{transform-box:view-box;animation:o 90s linear infinite}.m{animation-duration:55s}.i{animation-duration:28s}@keyframes o{to{transform:rotate(360deg)}}.b{opacity:0;animation:z 9s ease-out infinite}@keyframes z{0%{opacity:0}1%{opacity:1}9%,100%{opacity:0}}.fl{opacity:0;animation:fl 3s linear infinite}@keyframes fl{0%{opacity:0}2%{opacity:.07}4%{opacity:0}6%{opacity:.045}9%,100%{opacity:0}}.el{opacity:0;animation:el 9s linear infinite}@keyframes el{0%{opacity:0}1%{opacity:1;transform:translate(2px,-1px)}2.2%{opacity:.25;transform:translate(-2px,1px)}3.4%{opacity:1;transform:translate(1px,1px)}4.6%{opacity:.4;transform:translate(-1px,0)}5.8%{opacity:.85;transform:none}8%,100%{opacity:0;transform:none}}.a1,.a2{opacity:0;animation:a1 9s steps(1) infinite}.a2{animation-name:a2}@keyframes a1{0%{opacity:0}1%{opacity:1}2.2%{opacity:0}3.4%{opacity:1}4.6%,100%{opacity:0}}@keyframes a2{0%{opacity:0}2.2%{opacity:1}3.4%{opacity:0}4.6%{opacity:1}6.4%,100%{opacity:0}}.bb{opacity:0;animation:zb 45s ease-out infinite}@keyframes zb{0%{opacity:0}.15%{opacity:1}.5%{opacity:.3}.8%{opacity:1}1.7%,100%{opacity:0}}.fb{opacity:0;animation:fb 45s linear 20s infinite}@keyframes fb{0%{opacity:0}.3%{opacity:.1}.8%{opacity:0}1.6%{opacity:.08}2.2%{opacity:0}3.4%{opacity:.12}4%{opacity:0}5.2%{opacity:.07}6%,100%{opacity:0}}.elb{opacity:0;animation:elb 45s linear 20s infinite}@keyframes elb{0%{opacity:0}.4%{opacity:1}1%{opacity:.3}1.6%{opacity:1}2.4%{opacity:.4}3.2%{opacity:1}4.2%{opacity:.5}5.4%{opacity:.9}6.7%,100%{opacity:0}}.b1,.b2{opacity:0;animation:b1 45s steps(1) 20s infinite}.b2{animation-name:b2}@keyframes b1{0%{opacity:0}.4%{opacity:1}1%{opacity:0}1.6%{opacity:1}2.4%{opacity:0}3.2%{opacity:1}4.2%{opacity:0}5.4%{opacity:1}6.7%,100%{opacity:0}}@keyframes b2{0%{opacity:0}1%{opacity:1}1.6%{opacity:0}2.4%{opacity:1}3.2%{opacity:0}4.2%{opacity:1}5.4%{opacity:0}6.7%,100%{opacity:0}}`,
    `<defs><radialGradient id="g" cx="${cx / W}" cy="${cy / H}" r=".7"><stop stop-color="#1e2d5c"/><stop offset="1" stop-color="#0b1020"/></radialGradient><radialGradient id="e"><stop stop-color="#b7e84b" stop-opacity=".22"/><stop offset=".35" stop-color="#8cc4e6" stop-opacity=".12"/><stop offset="1" stop-color="#8cc4e6" stop-opacity="0"/></radialGradient><clipPath id="lc"><rect x="${tx}" y="${ty - size * .95 - L - 18}" width="${L}" height="${L}" rx="14"/></clipPath></defs>
<rect width="${W}" height="${H}" rx="12" fill="url(#g)"/><ellipse cx="${cx}" cy="${cy}" rx="${R * .75}" ry="${R * .75 * TILT}" fill="url(#e)"/>
<g transform="translate(${cx} ${cy}) scale(1 ${TILT})"><g class="o" fill="#8cc4e6">${ring(.5, 1, 330)}</g><g class="o m" fill="#a9cfa0">${ring(.24, .5, 170)}</g><g class="o i" fill="#d9f59a">${ring(.08, .24, 80)}</g></g>${bolts}${burst}${nodes}
<image href="data:image/jpeg;base64,${img('thumb/logo.jpg')}" x="${tx}" y="${ty - size * .95 - L - 18}" width="${L}" height="${L}" clip-path="url(#lc)"/>
${decode('StormerG', `x="${tx - 3}" y="${ty}" font-family="D" font-size="${size}"`, '#dfe5ee', 19, 1.5, 9, .08)}${electric(tx - 3, ty, size)}${electric(tx - 3, ty, size, ['elb', 'b1', 'b2'], false)}<rect class="fl" width="${W}" height="${H}" fill="#e8f4ff"/><rect class="fb" width="${W}" height="${H}" fill="#e8f4ff"/><text x="${tx}" y="${ty + 40}" font-family="B6" font-size="20" fill="#b7e84b">${esc(D.name)}</text><text x="${tx}" y="${ty + 68}" font-family="B" font-size="20" fill="#98a5c2">${esc(D.role)}</text>`);
}
out('banner.svg', banner(1200, 460, 860, 230, 330, [52, 330, 104, 150], false));
out('banner-m.svg', banner(600, 760, 300, 590, 260, [36, 308, 104, 170], true));

const PERIODS = [9, 11, 13, 17], HZ = [[19, 6], [23, 2], [29, 9], [31, 4]];   // HZ: when each heading gets struck
HEADS.forEach((h, i) => { const w = Math.round(h.length * 14.2 + 8);
  out(`h-${h.toLowerCase().replace(/ /g, '-')}.svg`, svg(w, 46, h, fD, '@media(prefers-reduced-motion:reduce){.nz{display:none}}',
    decode(h, 'x="2" y="34" font-family="D" font-size="33"', '#dfe5ee', PERIODS[i % PERIODS.length], (.4 + i * .9).toFixed(1)) +
    `<g class="zz" opacity="0"><animate attributeName="opacity" dur="${HZ[i][0]}s" begin="${HZ[i][1]}s" repeatCount="indefinite" values="${FLICK.map(v => v[1]).join(';')};0" keyTimes="${FLICK.map(v => (v[0] / HZ[i][0]).toFixed(5)).join(';')};1"/><text x="2" y="34" font-family="D" font-size="33" fill="#f4ffe0" stroke="#b7e84b" stroke-width="1.2" filter="url(#zg)">${esc(h)}</text></g>` +
    strikeFX([{ x: 1, y: 8, w: w - 4, h: 34, T: HZ[i][0], b: HZ[i][1], bolt: false, glow: false }], i + 3))); });

// ---- stats strip (site: the band under the opening)
const statsSVG = phone => { const W = phone ? 400 : 840, H = phone ? 128 : 60;
  return svg(W, H, D.stats.map(s => s.join(' ')).join(', '), fB + fB6, '', `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="10" fill="#121a31" stroke="#243154"/>` +
    (() => { const ws = D.stats.map(([n, l]) => (n.length + l.length + 1) * 7.3), gap = (W - 52 - ws.reduce((a, b) => a + b)) / 3; let acc = 26; return D.stats.map(([n, l], i) => { const x = phone ? 22 + (i % 2) * 190 : (acc += i ? ws[i - 1] + gap : 0), y = phone ? 50 + Math.floor(i / 2) * 50 : 37;
      return phone ? `<text x="${x}" y="${y - 6}" font-family="B6" font-size="19" fill="#dfe5ee">${esc(n)}</text><text x="${x}" y="${y + 14}" font-family="B" font-size="13" fill="#98a5c2">${esc(l)}</text>`
        : `<text x="${x}" y="${y}" font-family="B" font-size="15" fill="#98a5c2"><tspan font-family="B6" fill="#dfe5ee">${esc(n)}</tspan> ${esc(l)}</text>`; }).join(''); })()); };
out('stats.svg', statsSVG(false)); out('stats-m.svg', statsSVG(true));

// ---- project cards: same picture, text, badges and running edge as the site's cards
const art = { gbot: ['thumb/gbot.jpg', 'jpeg', 'xMidYMid meet', '#0a0b0b', 8], zipplepop: ['thumb/zipplepop.jpg', 'jpeg', 'xMaxYMid slice', '#2a1650', 0],
  longnight: ['thumb/longnight.png', 'png', 'xMidYMid meet', 'url(#ln)', 18], promptcraft: ['thumb/promptcraft.jpg', 'jpeg', 'xMidYMid slice', '#0a0b0b', 0] };
const CARD_W = 410, PIC = 118;
const cardH = Math.max(...D.featured.map(p => { const lines = wrap(p.line, 38); return pills(p.badges, PIC + 18, 62 + lines.length * 20, CARD_W - 12, p.accent)[1] + 18; }));
D.featured.forEach((p, i) => { const [file, type, fit, bg, pad] = art[p.id], lines = wrap(p.line, 38), [pl] = pills(p.badges, PIC + 18, 62 + lines.length * 20, CARD_W - 12, p.accent), H = cardH, per = 2 * (CARD_W + H);
  out(`card-${p.id}.svg`, svg(CARD_W, H + 10, `${p.name}: ${p.line}`, fD + fB + fM,
    `.s{stroke-dasharray:170 ${per - 170};animation:s 9s linear infinite;animation-delay:-${i * 2.2}s}@keyframes s{to{stroke-dashoffset:-${per}}}`,
    `<defs><clipPath id="c"><rect x="1" y="1" width="${CARD_W - 2}" height="${H - 2}" rx="9"/></clipPath><radialGradient id="ln"><stop stop-color="#5c2a08"/><stop offset="1" stop-color="#170d1c"/></radialGradient></defs>
<rect x="1" y="1" width="${CARD_W - 2}" height="${H - 2}" rx="9" fill="#121a31"/><g clip-path="url(#c)"><rect width="${PIC}" height="${H}" fill="${bg}"/><image href="data:image/${type};base64,${img(file)}" x="${pad}" y="${pad}" width="${PIC - pad * 2}" height="${H - pad * 2}" preserveAspectRatio="${fit}"/></g>
<rect x="1" y="1" width="${CARD_W - 2}" height="${H - 2}" rx="9" fill="none" stroke="#243154"/><filter id="sg" x="-5%" y="-10%" width="110%" height="120%"><feGaussianBlur stdDeviation="3"/></filter><rect class="s" x="1" y="1" width="${CARD_W - 2}" height="${H - 2}" rx="9" fill="none" stroke="${p.accent}" stroke-width="5" opacity=".75" filter="url(#sg)"/><rect class="s" x="1" y="1" width="${CARD_W - 2}" height="${H - 2}" rx="9" fill="none" stroke="${p.accent}" stroke-width="2.5"/>
<text x="${PIC + 18}" y="40" font-family="D" font-size="27" fill="#dfe5ee">${esc(p.name)}</text>${lines.map((l, k) => `<text x="${PIC + 18}" y="${66 + k * 20}" font-family="B" font-size="14.5" fill="#c2cbdd">${esc(l)}</text>`).join('')}${pl}`)); });

// ---- activity: the exact storm calendar the site shows, plus a phone version with the last 26 weeks
out('storm.svg', stormSVG(D, fB)); out('storm-m.svg', stormSVG(recent(D), fB));
const latestSVG = phone => { const W = phone ? 400 : 840, col = phone ? 22 : 452; let y = 70;
  const rows = D.feed.map(([d, t]) => { const s = `<text x="22" y="${y}" font-family="B" font-size="14.5" fill="#98a5c2">${esc(d)}</text><text x="84" y="${y}" font-family="B" font-size="14.5" fill="#dfe5ee">${esc(t)}</text>`; y += 27; return s; }).join('');
  const ty = phone ? y + 20 : 38, [pl, end] = pills(D.tools.map(t => [t]), col, phone ? ty + 14 : 56, W - 16, '#b7e84b'), H = Math.max(y - 5, end + 22);
  return svg(W, H, 'Latest: ' + D.feed.map(f => f.join(' ')).join('; ') + '. Built with ' + D.tools.join(', '), fD + fB + fM, '',
    `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="10" fill="#121a31" stroke="#243154"/><text x="22" y="38" font-family="D" font-size="25" fill="#dfe5ee">Latest</text>${rows}<text x="${col}" y="${ty}" font-family="D" font-size="${phone ? 21 : 25}" fill="#dfe5ee">Built with</text>${pl}`); };
out('latest.svg', latestSVG(false)); out('latest-m.svg', latestSVG(true));

// ---- how it ships: each project's pipeline plays through in turn, like the site's tabs do by themselves.
// Every project gets the same slot (one pass of its steps); its group shows only during its slot.
// each project's title comes from content.js (D.shipTitle)
const shipSVG = phone => { const names = Object.keys(D.ship), P = names.length, W = phone ? 400 : 840, slot = 2.6 * 5, T = slot * P;
  const pos = (n, i) => phone ? [36, 92 + i * 76] : [84 + i * 168, 100];
  const Hs = names.map(nm => { const st = D.ship[nm]; return phone ? 92 + st.length * 76 - 18 + Math.max(0, ...st.map(([, t]) => wrap(t, 42).length - 2)) * 17 : 196; }), H = Math.max(...Hs);
  const show = k => `<animate attributeName="opacity" dur="${T}s" repeatCount="indefinite" calcMode="discrete" values="${k ? '0;1;0' : '1;0'}" keyTimes="${k ? `0;${(k / P).toFixed(4)};${((k + 1) / P).toFixed(4)}` : `0;${(1 / P).toFixed(4)}`}"/>`;
  const tabs = names.map((nm, k) => { const x = phone ? 22 + k * 118 : W - 22 - (P - k) * 132 + 10;
    return `<g><rect x="${x}" y="${phone ? 46 : 18}" width="${phone ? 110 : 124}" height="26" rx="13" fill="#b7e84b" opacity="0">${show(k).replace('attributeName="opacity"', 'attributeName="opacity"').replace(/values="([^"]*)"/, (_, v) => `values="${v.replace(/1/g, '.16')}"`)}</rect><text x="${x + (phone ? 55 : 62)}" y="${phone ? 64 : 36}" text-anchor="middle" font-family="B6" font-size="13" fill="#98a5c2">${esc(nm)}</text></g>`; }).join('');
  const groups = names.map((nm, k) => { const steps = D.ship[nm], n = steps.length, begin = `${(k * slot).toFixed(2)}s`, an = `dur="${slot}s" begin="${begin}" repeatCount="indefinite"`;
    const win = i => { const a = i / n, b = (i + 1) / n; return i === n - 1 ? `values="0;0;1;1" keyTimes="0;${a.toFixed(3)};${(a + .001).toFixed(3)};1"` : `values="0;0;1;1;0;0" keyTimes="0;${a.toFixed(3)};${(a + .001).toFixed(3)};${b.toFixed(3)};${(b + .001).toFixed(3)};1"`; };   // the last step holds to the end of the loop
    const [x0, y0] = pos(n, 0), [x1, y1] = pos(n, n - 1);
    return `<g opacity="${k ? 0 : 1}">${show(k)}<text x="22" y="${phone ? 34 : 36}" font-family="B6" font-size="15" fill="#dfe5ee">${esc(D.shipTitle[nm] || nm)}</text>
<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="#243154" stroke-width="2"/><line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y0}" stroke="#b7e84b" stroke-width="2"><animate attributeName="${phone ? 'y2' : 'x2'}" ${an} values="${phone ? y0 : x0};${phone ? y1 : x1};${phone ? y1 : x1}" keyTimes="0;${((n - 1) / n).toFixed(3)};1"/></line>` +
    steps.map(([name, text], i) => { const [x, y] = pos(n, i);
      return `<circle cx="${x}" cy="${y}" r="11" fill="#0b1020" stroke="#b7e84b" stroke-width="2"><animate attributeName="fill" ${an} values="#0b1020;#0b1020;#b7e84b;#b7e84b" keyTimes="0;${(i / n).toFixed(3)};${(i / n + .001).toFixed(3)};1"/></circle>` +
        (phone ? `<text x="${x + 26}" y="${y - 4}" font-family="B6" font-size="16" fill="#dfe5ee">${esc(name)}</text>${wrap(text, 42).map((l, q) => `<text x="${x + 26}" y="${y + 16 + q * 17}" font-family="B" font-size="13.5" fill="#98a5c2">${esc(l)}</text>`).join('')}`
          : `<text x="${x}" y="${y + 34}" text-anchor="middle" font-family="B6" font-size="15" fill="#dfe5ee">${esc(name)}</text><text x="22" y="${H - 22}" font-family="B" font-size="15.5" fill="#dfe5ee" opacity="0"><animate attributeName="opacity" ${an} ${win(i)}/>${esc(text)}</text>`);
    }).join('') + '</g>'; }).join('');
  return svg(W, H, 'How GBot, The Long Night and Zipplepop ship: ' + names.map(nm => D.shipTitle[nm] + ': ' + D.ship[nm].map(s => s.join(': ')).join(' ')).join(' '), fB + fB6 + fD, '',
    `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="10" fill="#121a31" stroke="#243154"/>` + (phone ? '' : tabs) + groups); };
out('ship.svg', shipSVG(false)); out('ship-m.svg', shipSVG(true));

// ---- off the clock: the same three tiles as the site
const offSVG = phone => { const tw = phone ? 400 : 272, th = 196, W = phone ? 400 : 840, H = phone ? th * 3 + 24 : th;
  const strings = Array.from({ length: 7 }, (_, i) => { const y = 20 + i * 16, w = (a) => { let s = ''; for (let x = 0; x <= tw; x += 8) s += (x ? 'L' : 'M') + x + ' ' + (y + a * Math.sin(Math.PI * x / tw)).toFixed(1); return s; };
    return `<path d="${w(0)}" fill="none" stroke="#6c7aa3" stroke-width="${.9 + i * .45}"><animate attributeName="d" dur="6s" begin="${i * .07}s" repeatCount="indefinite" values="${[0, 6, -5, 4, -3, 2, -1, 0, 0].map(w).join(';')}" keyTimes="0;.02;.05;.08;.11;.14;.17;.2;1"/><animate attributeName="stroke" dur="6s" begin="${i * .07}s" repeatCount="indefinite" values="#6c7aa3;#b7e84b;#6c7aa3;#6c7aa3" keyTimes="0;.02;.25;1"/></path>`; }).join('');
  const tiles = [[`<svg viewBox="0 0 330 150" width="${tw}" height="136" preserveAspectRatio="xMidYMid meet">${isoArt()}</svg>`, OFF[0]],
    [`<svg viewBox="0 0 ${tw} 136" width="${tw}" height="136">${strings}</svg>`, OFF[1]],
    [`<svg viewBox="-60 -10 760 400" width="${tw}" height="136" preserveAspectRatio="xMidYMid meet">${radarArt('m')}</svg>`, OFF[2]]];
  return svg(W, H, 'Off the clock: gaming, guitar and Massachusetts.', fB + fB6, '',
    tiles.map(([a, t], i) => { const x = phone ? 0 : i * (tw + 12), y = phone ? i * (th + 12) : 0;
      return `<g transform="translate(${x} ${y})"><clipPath id="t${i}"><rect x="1" y="1" width="${tw - 2}" height="${th - 2}" rx="10"/></clipPath><rect x="1" y="1" width="${tw - 2}" height="${th - 2}" rx="10" fill="#121a31"/><g clip-path="url(#t${i})"><rect width="${tw}" height="136" fill="#0e1529"/>${a}</g><rect x="1" y="1" width="${tw - 2}" height="${th - 2}" rx="10" fill="none" stroke="#243154"/><text x="18" y="171" font-family="B" font-size="14.5" fill="#dfe5ee">${esc(t)}</text></g>`; }).join('')); };
out('off.svg', offSVG(false)); out('off-m.svg', offSVG(true));

// ---- link buttons: the site's buttons, icon and all
const btnW = n => Math.round(n.length * 8.1 + 62);
for (const l of [...D.links, ...D.support]) { const w = btnW(l.name);
  out(`btn-${l.name.toLowerCase().replace(/ /g, '-')}.svg`, svg(w, 50, l.name, fB6, '', `<rect x="1" y="1" width="${w - 2}" height="38" rx="6" fill="#121a31" stroke="#243154"/><svg x="15" y="11" width="18" height="18" viewBox="0 0 24 24"><path d="${ICONS[l.name]}" fill="#dfe5ee"/></svg><text x="42" y="25" font-family="B6" font-size="15" fill="#dfe5ee">${esc(l.name)}</text>`)); }
const buttons = list => list.map(l => `<a href="${l.url}"><img src="img/btn-${l.name.toLowerCase().replace(/ /g, '-')}.svg" alt="${l.name}" height="50"></a>`).join('\n');

// ---- README.md
const pic = (f, alt, w) => `<picture><source media="(max-width: 600px)" srcset="img/${f}-m.svg"><img src="img/${f}.svg" alt="${esc(alt)}"${w ? ` width="${w}"` : ''}></picture>`;
const head = h => `<img src="img/h-${h.toLowerCase().replace(/ /g, '-')}.svg" alt="${h}" height="46">`;
const views = 'https://komarev.com/ghpvc/?username=cgoulart35&style=flat-square&color=b7e84b&label=profile%20views';
const md = `${pic('banner', `${D.handle}. ${D.name}, ${D.role.charAt(0).toLowerCase() + D.role.slice(1)}.`, '100%')}

${D.bio.split(/(?<=\.)\s+/).slice(1).join(' ')} See it all at **[stormerg.com](https://stormerg.com)**.

${buttons(D.links)}

${pic('stats', D.stats.map(s => s.join(' ')).join(', '), '100%')}

<img src="${views}" alt="Profile views">

${head('Projects')}

${D.featured.map(p => `<a href="${p.url}"><img src="img/card-${p.id}.svg" alt="${esc(p.name + ': ' + p.line)}" width="${CARD_W}"></a>`).join('\n')}

${D.more.map(p => `- **[${p.name}](${p.url})**: ${p.line}`).join('\n')}

${head('Activity')}

${pic('storm', `${D.total} contributions in 12 months, with lightning on the busiest days`, '100%')}

${pic('latest', 'Latest: ' + D.feed.map(f => f.join(' ')).join('; ') + '. Built with ' + D.tools.join(', '), '100%')}

${head('How it ships')}

${pic('ship', 'How GBot, The Long Night and Zipplepop ship, step by step', '100%')}

${head('Off the clock')}

${pic('off', 'Gaming, guitar and Massachusetts', '100%')}

${buttons(D.links)}

Found something useful? Help fund the next one.

${buttons(D.support)}
`;
await Promise.all(pending);
fs.writeFileSync('README.md', md);

// ---- preview.html: what GitHub will show (always dark here), rendered from README.md the way GitHub does
const html = md.replace(/^- \*\*\[(.+?)\]\((.+?)\)\*\*: (.+)$/gm, '<li><b><a href="$2">$1</a></b>: $3</li>').replace(/((?:<li>.*<\/li>\n?)+)/, '<ul>$1</ul>')
  .replace(/\*\*\[(.+?)\]\((.+?)\)\*\*/g, '<b><a href="$2">$1</a></b>').replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>')
  .replace(views, '#" data-views="1').replace('<img src="#" data-views="1"', '<img src="https://img.shields.io/badge/profile%20views-counting%20from%20launch-b7e84b?style=flat-square"')
  .split(/\n{2,}/).map(b => /^<(picture|ul)/.test(b) ? b : `<p>${b}</p>`).join('\n').replace('https://stormerg.com"', 'dist/index.html"');
fs.writeFileSync('preview.html', `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>GitHub profile preview</title>
<style>body{margin:0;background:#0d1117;color:#f0f6fc;font:16px/1.5 -apple-system,"Segoe UI","Noto Sans",Helvetica,Arial,sans-serif}main{max-width:894px;margin:24px auto;border:1px solid #3d444d;border-radius:6px;padding:24px;box-sizing:border-box}
p,ul{margin:0 0 16px}img{max-width:100%;vertical-align:middle;box-sizing:content-box}a{color:#4493f8;text-decoration:none}picture{display:block;margin-bottom:16px}
@media(max-width:600px){main{margin:0;border:0;padding:16px}}</style><main>${html}</main></html>`);
