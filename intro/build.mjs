// Draws the profile intro. Edit the words below, then run: node intro/build.mjs
// The tree is thousands of leaves, too many to redraw every frame, so it is baked to WebP once (needs Edge or Chrome, and Python with Pillow).
// If only the words change, the baked trees are reused. To redraw them, delete intro/tree-*.webp.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync, readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { generateTree, rng } from './tree.mjs';

const run = promisify(execFile);

const name = 'Saad Akhtar';
const role = 'Full-stack developer and AI student.';
const about = 'I like making things, so I learned how.';
const facts = [
  ['Building', 'Full-stack products in React and Node.js'],
  ['Learning', 'Machine learning, one experiment at a time'],
  ['Studying', 'BS Artificial Intelligence at UMT, 2024–2028'],
  ['Aiming for', 'A career in AI and ML engineering'],
  ['Open to', 'Freelance work, internships and research'],
];
const tech = [
  ['Languages', ['JavaScript', 'TypeScript', 'Python', 'HTML, CSS']],
  ['Frontend', ['React', 'Next.js', 'Tailwind CSS']],
  ['Backend', ['Node.js, Express', 'MongoDB', 'Firebase', 'Supabase']],
  ['Tools', ['Git', 'VS Code', 'Figma']],
];

const themes = {
  dark: { ink: '#f6eee6', soft: '#bfb0a3', label: '#eba452', leaves: ['#f7c65c', '#efa23f', '#e27a30', '#c9532a', '#9c3522', '#74301f'],
    bark: d => mix([74, 50, 40], [150, 104, 78], (d / 8) ** 0.85), shade: 'rgba(8,4,3,.45)', rim: 'rgba(255,190,120,.28)', glow: 0.16 },
  light: { ink: '#2a1b12', soft: '#6b5748', label: '#a3441a', leaves: ['#f0ad2e', '#e78a22', '#d9641c', '#bd4218', '#93291a', '#6f2417'],
    bark: d => mix([66, 43, 33], [128, 86, 64], (d / 8) ** 0.85), shade: 'rgba(25,10,5,.32)', rim: 'rgba(255,200,140,.35)', glow: 0 },
};
const layouts = {
  wide: { w: 880, h: 940, tree: { baseX: 542, baseY: 754, size: 505 }, falling: 30 },
  narrow: { w: 400, h: 1162, tree: { baseX: 206, baseY: 536, size: 268, density: 0.8 }, falling: 16 },
};

const mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k))})`;
const n = v => +v.toFixed(1);
const esc = s => s.replace(/&/g, '&amp;');
const LEAF = 'M0-5.5C3.4-3 3.6 1.6 0 5.5C-3.6 1.6-3.4-3 0-5.5Z';

function wrap(text, max) {
  const lines = [''];
  for (const word of text.split(' ')) (lines.at(-1) + word).length > max ? lines.push(word + ' ') : lines[lines.length - 1] += word + ' ';
  return lines.map(l => l.trim());
}

function drawTree(tree, t) {
  const thin = {}, dots = {};
  let limbs = '';
  for (const s of tree.segments) {
    const c = t.bark(s.depth);
    if (s.w0 < 2.4) { (thin[`${c}|${Math.max(0.6, Math.round(s.w0 * 2) / 2)}`] ??= []).push(`M${n(s.x1)} ${n(s.y1)}L${n(s.x2)} ${n(s.y2)}`); continue; }
    const L = Math.hypot(s.x2 - s.x1, s.y2 - s.y1) || 1;
    let nx = -(s.y2 - s.y1) / L, ny = (s.x2 - s.x1) / L;
    if (ny > 0) { nx = -nx; ny = -ny; }
    const p = (x, y, w, k) => `${n(x + nx * w * k)} ${n(y + ny * w * k)}`;
    limbs += `<path fill="${c}" d="M${p(s.x1, s.y1, s.w0, 0.5)}L${p(s.x2, s.y2, s.w1, 0.5)}L${p(s.x2, s.y2, s.w1, -0.5)}L${p(s.x1, s.y1, s.w0, -0.5)}Z"/><circle fill="${c}" cx="${n(s.x2)}" cy="${n(s.y2)}" r="${n(s.w1 / 2)}"/>`
      + [[-0.27, 0.42, t.shade], [0.31, 0.16, t.rim]].map(([k, w, col]) => `<path stroke="${col}" stroke-linecap="butt" stroke-width="${n((s.w0 + s.w1) / 2 * w)}" d="M${p(s.x1, s.y1, s.w0, k)}L${p(s.x2, s.y2, s.w1, k)}"/>`).join('');
  }
  for (const o of tree.dots) (dots[`${o.c}|${Math.max(1, Math.round(o.r * 2.3 * 2) / 2)}`] ??= []).push(`M${n(o.x)} ${n(o.y)}h0`);
  const strokes = (groups, colour) => groups.map(([k, d]) => { const [c, w] = k.split('|'); return `<path stroke="${colour(c)}" stroke-width="${w}" d="${d.join('')}"/>`; }).join('');
  return limbs + strokes(Object.entries(thin), c => c) + strokes(Object.entries(dots).sort(([a], [z]) => z[0] - a[0]), c => t.leaves[c]);
}

async function bake(file, art, w, h) {
  if (!existsSync(file)) {
    const dir = mkdtempSync(join(tmpdir(), 'tree-')), page = join(dir, 'tree.html'), png = join(dir, 'tree.png');
    writeFileSync(page, `<style>body{margin:0;background:transparent}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" fill="none" stroke-linecap="round">${art}</svg>`);
    const browser = [process.env.BROWSER_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find(p => p && existsSync(p));
    await run(browser, ['--headless', '--disable-gpu', `--user-data-dir=${join(dir, 'profile')}`, '--hide-scrollbars', '--force-device-scale-factor=2', '--default-background-color=00000000', `--window-size=${w},${h}`, `--screenshot=${png}`, pathToFileURL(page).href]);
    await run('python', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).save(sys.argv[2],quality=82,method=6)', png, file]);
  }
  return readFileSync(file).toString('base64');
}

async function draw(themeName, layoutName) {
  const t = themes[themeName], { w, h, tree: place, falling } = layouts[layoutName], wide = layoutName === 'wide';
  const tree = generateTree(place), r = rng(7), ground = place.baseY;
  const leaf = (x, y, s, rot, sx, c) => `<path fill="${t.leaves[c]}" transform="translate(${n(x)} ${n(y)})rotate(${Math.round(rot)})scale(${sx.toFixed(2)} ${s.toFixed(2)})" d="${LEAF}"/>`;

  // Bigger single leaves catch the light at the edge of the crown, so it reads as foliage, not blossom.
  const crown = tree.dots.filter(() => r() < 0.075).map(o => leaf(o.x, o.y, 0.65 + r() * 0.5, r() * 360, 0.5 + r() * 0.5, o.c)).join('');
  // Fallen leaves thicken towards the trunk.
  const litter = Array.from({ length: wide ? 300 : 150 }, () => {
    const spread = (r() + r() + r()) / 1.5 - 1, x = place.baseX + spread * w * 0.72, near = 1 - Math.abs(spread);
    return x > 6 && x < w - 6 ? leaf(x, ground - r() ** 2 * 13 * near + r() * 5, 0.7 + r() * 0.5, 60 + r() * 60, 0.45 + r() * 0.5, Math.floor(r() * 6)) : '';
  }).join('');
  const fall = Array.from({ length: falling }, (_, i) => {
    const o = tree.dots[Math.floor(r() * tree.dots.length)], dur = 7 + r() * 6, x1 = Math.max(12, o.x - 40 - r() * w * 0.3);
    return `<g class="f" style="--a:${n(o.x)}px,${n(o.y)}px;--b:${n(x1)}px,${n(ground - r() * 6)}px;animation-duration:${n(dur)}s;animation-delay:${n(1.6 + i * (wide ? 1.1 : 1.9) + r())}s"><g class="s" style="animation-duration:${n(1.5 + r())}s;animation-delay:${n(-r() * 2)}s">${leaf(0, 0, 0.9 + r() * 0.45, r() * 360, 0.7 + r() * 0.4, Math.floor(r() * 4))}</g></g>`;
  }).join('');

  const text = (x, y, size, weight, fill, s, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}"${extra}>${esc(s)}</text>`;
  const out = [], pad = wide ? 8 : 6;
  let y = wide ? 92 : 62;
  out.push(text(wide ? 3 : 3, y, wide ? 96 : 66, 280, t.ink, name, ' letter-spacing="-.04em"'));
  y += wide ? 46 : 38;
  for (const l of wrap(role, 40)) { out.push(text(pad, y, wide ? 24 : 21, 450, t.ink, l, ' letter-spacing="-.01em"')); y += 27; }
  y += wide ? 15 : 12;
  for (const l of wrap(about, wide ? 48 : 42)) { out.push(text(pad, y, wide ? 19 : 18, 400, t.soft, l)); y += 28; }
  y = wide ? 590 : ground + 56;
  for (const [k, v] of facts) {
    out.push(text(pad, y, wide ? 18 : 16, 600, t.label, k));
    if (wide) { out.push(text(pad + 104, y, 18, 420, t.ink, v)); y += 32; } else { out.push(text(pad, y + 23, 17, 420, t.ink, v)); y += 60; }
  }
  tech.forEach(([k, items], i) => {
    const x = wide ? pad + i * 222 : pad + (i % 2) * 200, y0 = wide ? 820 : ground + 374 + Math.floor(i / 2) * 140;
    out.push(text(x, y0, wide ? 18 : 16, 600, t.label, k));
    items.forEach((s, j) => out.push(text(x, y0 + 28 + j * 26, 18, 420, t.ink, s)));
  });

  const S = place.size, glow = t.glow ? `<radialGradient id="l"><stop stop-color="#e8842f" stop-opacity="${t.glow}"/><stop offset="1" stop-color="#e8842f" stop-opacity="0"/></radialGradient><ellipse fill="url(#l)" cx="${place.baseX - S * 0.02}" cy="${ground - S * 0.72}" rx="${n(S * 0.62)}" ry="${n(S * 0.46)}"/>` : '';
  const treeH = ground + 10, file = fileURLToPath(new URL(`./tree-${themeName}-${layoutName}.webp`, import.meta.url));
  const tree64 = await bake(file, drawTree(tree, t) + crown + litter, w, treeH);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none">
<title>${name}. ${role}</title>
<style>@font-face{font-family:B;font-weight:280 600;src:url(data:font/woff2;base64,${font}) format("woff2")}
text{font-family:B,system-ui,sans-serif}.f{transform:translate(var(--b))}
@media (prefers-reduced-motion:no-preference){
.t{animation:grow 2.4s cubic-bezier(.3,.7,.2,1) backwards}
.f{animation:fall linear both}.s{animation:sway ease-in-out 40 alternate}
@keyframes grow{from{clip-path:circle(18% at ${n(place.baseX / w * 100)}% 100%)}to{clip-path:circle(120% at ${n(place.baseX / w * 100)}% 100%)}}
@keyframes fall{from{transform:translate(var(--a));opacity:0}6%{opacity:1}to{transform:translate(var(--b))}}
@keyframes sway{from{transform:translateX(-9px) rotate(-38deg)}to{transform:translateX(9px) rotate(42deg)}}}</style>
${glow}<image class="t" width="${w}" height="${treeH}" href="data:image/webp;base64,${tree64}"/>
${fall}
${out.join('\n')}
</svg>`;
}

const font = readFileSync(new URL('./font.woff2', import.meta.url)).toString('base64');
await Promise.all(Object.keys(themes).flatMap(theme => Object.keys(layouts).map(async layout => {
  const svg = await draw(theme, layout);
  writeFileSync(new URL(`./${theme}-${layout}.svg`, import.meta.url), svg);
  console.log(theme, layout, Math.round(svg.length / 1024) + ' KB');
})));
