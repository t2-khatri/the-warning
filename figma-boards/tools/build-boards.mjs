// Builds the design boards (HTML) and exports each one as a PNG for Figma.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { BOARDS, GLOSSARY, FILES } from './boards-content.mjs';
import { launch } from './cdp.mjs';

const SITE = '/Users/jeewan/Documents/UWE Learning/Creative Physical Computing/Two Rivers/v4/';
const OUT = SITE + 'figma-boards/';
const TOTAL = BOARDS.length + 2; // cover + boards + glossary

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Pulls `n` lines from a real file, starting at the first line containing `marker`.
function snip([file, marker, n]) {
  const lines = readFileSync(SITE + file, 'utf8').split('\n');
  const i = lines.findIndex((l) => l.includes(marker));
  if (i < 0) throw new Error(`Marker not found in ${file}: ${marker}`);
  const part = lines.slice(i, i + n);
  const indent = Math.min(...part.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  const body = part.map((l, k) => {
    let t = l.slice(indent);
    if (t.length > 150) t = t.slice(0, 147) + '…';
    return `<span class="l"><span class="ln">${i + k + 1}</span>${esc(t) || ' '}</span>`;
  }).join('');
  return { file, line: i + 1, body };
}

const TYPE = (f) => f.endsWith('.html') ? ['HTML', 'structure'] : f.endsWith('.css') ? ['CSS', 'looks'] : f.endsWith('.json') ? ['DATA', 'numbers'] : ['JS', 'behaviour'];

function header(num, page) {
  return `<header class="bh">
    <div class="bh-left"><span class="chip">${esc(page)}</span><span class="count">Board ${num} of ${String(TOTAL - 1).padStart(2, '0')}</span></div>
    <div class="bh-right"><b>Two Rivers,</b> <span>One Climate</span> · How the website is built</div>
  </header>`;
}

function shotHTML(s) {
  const pins = (s.pins || []).map(([x, y, n]) => `<span class="pin" style="left:${x}%;top:${y}%">${n}</span>`).join('');
  return `<figure class="shot ${s.phone ? 'phone' : ''}"><div class="bar"><i></i><i></i><i></i></div><div class="img"><img src="screens/${s.src}">${pins}</div></figure>`;
}

function cardHTML(c) {
  const sn = snip(c.snip);
  const [t, role] = TYPE(sn.file);
  const read = c.read.map(([code, plain]) => `<li><code>${esc(code)}</code><span>${esc(plain)}</span></li>`).join('');
  return `<article class="card">
    <div class="card-h"><span class="num">${c.n}</span><h3>${esc(c.title)}</h3></div>
    <p class="what">${esc(c.what)}</p>
    <p class="where"><span class="ft ft-${t.toLowerCase()}">${t}</span><span class="fname">${esc(sn.file)}</span><span class="lnum">line ${sn.line}</span><span class="role">${role}</span></p>
    <pre>${sn.body}</pre>
    <p class="read-h">Read it like this</p>
    <ul class="read">${read}</ul>
  </article>`;
}

const PALETTE = [
  ['Warm paper', '#F6F4EF', 'Page background'], ['Deep ink', '#16232E', 'Text and headings'], ['Slate', '#5A6B78', 'Captions and labels'], ['Mist', '#D5DCE1', 'Lines and borders'],
  ['Atlantic blue', '#1F6FB2', 'River Avon'], ['Monsoon silt', '#C8691C', 'Bagmati lines and fills'], ['Dark silt', '#A0521A', 'Bagmati text'],
  ['Risk: Low', '#EDE7F6', ''], ['Risk: Moderate', '#B39DDB', ''], ['Risk: High', '#7E57C2', ''], ['Risk: Severe', '#4527A0', ''], ['Night river', '#0F1A22', '3D background, device screens'],
];

function paletteHTML() {
  return `<section class="extra"><h4>Your colour palette (from two-rivers-colour-palette.xlsx)</h4>
    <div class="swatches">${PALETTE.map(([n, h, u]) => `<div class="sw"><span style="background:${h}"></span><b>${n}</b><code>${h}</code><small>${u}</small></div>`).join('')}</div>
    <h4>Fonts</h4>
    <div class="fonts"><div><span class="anton">Anton</span><small>Big headlines. Tall and narrow, like a newspaper.</small></div><div><span class="plex">IBM Plex Sans</span><small>All other text. Clear and calm.</small></div></div>
    <p class="note">Each river always has its own colour (blue Avon, orange Bagmati), and risk always uses purple, so the two never get mixed up. This blue and orange pair is also safe for colour-blind visitors.</p></section>`;
}

function boardHTML(b) {
  const shots = b.phones
    ? `<div class="phones">${b.shots.map(shotHTML).join('')}</div>`
    : b.shots.map(shotHTML).join('');
  return `<section class="board" id="b${b.id}">
    ${header(b.id, b.page)}
    <div class="title"><span class="big-n">${b.id}</span><div><h2>${esc(b.title)}</h2><p>${esc(b.intro)}</p></div></div>
    <div class="body ${b.phones ? 'phones-body' : ''}">
      <div class="left">${shots}${b.special === 'palette' ? paletteHTML() : ''}<p class="pin-help"><span class="pin static">1</span> Numbers on the screenshots match the numbered cards.</p></div>
      <div class="right">${b.cards.map(cardHTML).join('')}</div>
    </div>
    <footer class="bf"><span>Words on this board:</span>${b.words.map((w) => `<em>${esc(w)}</em>`).join('')}<span class="see">→ meanings on board ${String(TOTAL - 1).padStart(2, '0')}</span></footer>
  </section>`;
}

function coverHTML() {
  const files = FILES.map(([f, t, job, boards]) => `<tr><td><span class="ft ft-${t.toLowerCase()}">${t}</span></td><td class="fname">${f}</td><td>${esc(job)}</td><td class="bn">${boards}</td></tr>`).join('');
  const toc = [['Every page', ['01 Colours, fonts and the top menu']],
    ['Story page', ['02 The opening', '03 Warming stripes', '04 Two rivers', '05 Big number & data collage', '06 "Warning" & the map', '07 How a warning is made', '08 Open data, side by side, two floods', '09 Goals, ending & sources']],
    ['Explore page', ['10 The 3D valley', '11 Panel & timeline', '12 Where the numbers come from']],
    ['Check page', ['13 System check']], ['Phone', ['14 The phone version']], ['Help', [`${String(TOTAL - 1).padStart(2, '0')} Words to know`]]];
  return `<section class="board cover" id="b00">
    ${header('00', 'Start here')}
    <div class="cover-top">
      <div><p class="kicker">Creative &amp; Physical Computing · UWE Bristol · 2026–27</p>
      <h1>Two Rivers,<br><span>One Climate</span></h1>
      <p class="lead">How the website is built, explained page by page for someone who does not code. Each board shows a part of the site, numbers its pieces, and shows the real code behind each piece in plain English.</p></div>
      <div class="cover-pages">
        <figure><img src="screens/story-01-hero.png"><figcaption><b>Story</b> index.html<br>A scrolling story</figcaption></figure>
        <figure><img src="screens/explore-01-bagmati.png"><figcaption><b>Explore</b> explore.html<br>A live 3D river model</figcaption></figure>
        <figure><img src="screens/check-01.png"><figcaption><b>Check</b> check.html<br>Tests for you</figcaption></figure>
      </div>
    </div>
    <h3 class="sec">A website is like a house</h3>
    <div class="house">
      <div><span class="ft ft-html">HTML</span><h4>The walls and rooms</h4><p>What is on the page: headings, paragraphs, pictures, buttons. Files ending in <code>.html</code>.</p><pre>&lt;h2&gt;Side by side&lt;/h2&gt;</pre></div>
      <div><span class="ft ft-css">CSS</span><h4>The paint and furniture</h4><p>How it looks: colours, fonts, sizes, spacing, layout. Files ending in <code>.css</code>.</p><pre>color: #16232E;</pre></div>
      <div><span class="ft ft-js">JS</span><h4>The electricity</h4><p>What moves and reacts: animations, buttons, loading live data. Files ending in <code>.js</code>.</p><pre>button.addEventListener('click', …)</pre></div>
      <div><span class="ft ft-data">DATA</span><h4>The shopping</h4><p>Numbers brought in from outside: NASA temperatures, live river flow, rain and wind.</p><pre>{ "year": 2024, "anomaly": 1.5 }</pre></div>
    </div>
    <div class="cover-bottom">
      <div><h3 class="sec">Every file, and what it does</h3><table class="files"><thead><tr><th>Type</th><th>File</th><th>What it does</th><th>Boards</th></tr></thead><tbody>${files}</tbody></table></div>
      <div><h3 class="sec">The boards</h3>${toc.map(([g, items]) => `<div class="toc"><b>${g}</b>${items.map((i) => `<span>${i}</span>`).join('')}</div>`).join('')}
        <h3 class="sec">Three tips for reading code</h3>
        <ol class="tips"><li><b>Grey lines starting with <code>//</code> or <code>/*</code> are notes</b> for humans. The computer ignores them. Read them first.</li><li><b>Line numbers</b> on each board tell you where the code is. In VS Code, open the file, press <code>Ctrl+G</code> (Mac and Windows) and type the number.</li><li><b>You don't need to understand every symbol.</b> Read the "Read it like this" list under each snippet.</li></ol></div>
    </div>
  </section>`;
}

function glossaryHTML() {
  const n = String(TOTAL - 1).padStart(2, '0');
  return `<section class="board" id="b${n}">
    ${header(n, 'Help')}
    <div class="title"><span class="big-n">${n}</span><div><h2>Words to know</h2><p>Every coding word used on these boards, in plain English, with a real example from your site.</p></div></div>
    <div class="gloss">${GLOSSARY.map(([w, m, e]) => `<div class="g"><h3>${esc(w)}</h3><p>${esc(m)}</p><code>${esc(e)}</code></div>`).join('')}</div>
  </section>`;
}

const CSS = `
:root{--paper:#F6F4EF;--ink:#16232E;--slate:#5A6B78;--mist:#D5DCE1;--avon:#1F6FB2;--bag:#C8691C;--bagt:#A0521A;--low:#EDE7F6;--mod:#B39DDB;--high:#7E57C2;--sev:#4527A0;--night:#0F1A22}
*{box-sizing:border-box}body{margin:0;background:#E9E6DF;font-family:"IBM Plex Sans",system-ui,sans-serif;color:var(--ink);-webkit-font-smoothing:antialiased}
.board{width:1920px;background:var(--paper);padding:48px 64px 40px;margin:0 auto 80px;position:relative}
.bh{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--mist);padding-bottom:18px;margin-bottom:36px}
.bh-left{display:flex;gap:16px;align-items:center}.chip{background:var(--ink);color:var(--paper);font-weight:600;font-size:17px;padding:8px 18px;border-radius:999px}
.count{color:var(--slate);font-size:17px}.bh-right{font-size:18px;color:var(--slate)}.bh-right b{font-family:Anton,sans-serif;font-weight:400;color:var(--ink);font-size:22px}.bh-right span{font-family:Anton,sans-serif;font-size:22px}
.title{display:flex;gap:32px;align-items:flex-start;margin-bottom:40px}.big-n{font-family:Anton,sans-serif;font-size:128px;line-height:.8;color:var(--mist)}
.title h2{font-family:Anton,sans-serif;font-weight:400;font-size:72px;line-height:1;margin:0 0 14px}.title p{font-size:24px;line-height:1.45;color:var(--slate);margin:0;max-width:1300px}
.body{display:grid;grid-template-columns:900px minmax(0,1fr);gap:48px;align-items:start}.phones-body{grid-template-columns:900px minmax(0,1fr)}
.left{display:flex;flex-direction:column;gap:28px;position:sticky;top:0}
.shot{margin:0;border-radius:16px;overflow:hidden;background:#fff;box-shadow:0 2px 0 var(--mist),0 24px 50px rgba(22,35,46,.12);border:1px solid var(--mist)}
.shot .bar{height:34px;background:#EEEBE4;display:flex;gap:8px;align-items:center;padding:0 14px;border-bottom:1px solid var(--mist)}.shot .bar i{width:11px;height:11px;border-radius:50%;background:var(--mist)}
.shot .img{position:relative}.shot img{display:block;width:100%}
.phones{display:grid;grid-template-columns:repeat(4,1fr);gap:20px}.shot.phone{border-radius:28px}.shot.phone .bar{height:22px}
.pin{position:absolute;transform:translate(-50%,-50%);width:46px;height:46px;border-radius:50%;background:var(--high);color:#fff;font-weight:700;font-size:22px;display:grid;place-items:center;border:4px solid #fff;box-shadow:0 6px 16px rgba(22,35,46,.35)}
.pin.static{position:static;transform:none;display:inline-grid;width:32px;height:32px;font-size:16px;border-width:3px;margin-right:8px;vertical-align:middle}
.pin-help{font-size:17px;color:var(--slate);margin:0}
.right{display:flex;flex-direction:column;gap:22px;min-width:0}
.card{min-width:0;background:#fff;border:1px solid var(--mist);border-radius:18px;padding:24px 26px}
.card-h{display:flex;gap:14px;align-items:center;margin-bottom:8px}.num{flex:none;width:40px;height:40px;border-radius:50%;background:var(--high);color:#fff;font-weight:700;font-size:20px;display:grid;place-items:center}
.card h3{margin:0;font-size:26px;line-height:1.2}.what{font-size:19px;line-height:1.5;margin:0 0 14px}
.where{display:flex;gap:10px;align-items:center;margin:0 0 10px;font-size:15px;flex-wrap:wrap}
.ft{display:inline-block;font-size:13px;font-weight:700;letter-spacing:.06em;padding:4px 9px;border-radius:6px;color:#fff}
.ft-html{background:var(--bagt)}.ft-css{background:var(--avon)}.ft-js{background:var(--sev)}.ft-data{background:var(--slate)}
.fname{font-family:"IBM Plex Mono",monospace;font-weight:600}.lnum{color:var(--slate)}.role{margin-left:auto;color:var(--slate);font-style:italic}
pre{margin:0;background:var(--night);color:#E7EBEE;border-radius:12px;padding:16px 18px;font-family:"IBM Plex Mono",monospace;font-size:15px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}
pre .l{display:block;padding-left:46px;text-indent:-46px}
pre .ln{display:inline-block;width:46px;text-indent:0;color:#5A6B78;user-select:none}
.read-h{margin:16px 0 8px;font-size:14px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--slate)}
.read{list-style:none;margin:0;padding:0;display:grid;gap:8px}.read li{display:grid;grid-template-columns:minmax(150px,max-content) 1fr;gap:14px;font-size:17px;line-height:1.4;align-items:baseline}
.read code{font-family:"IBM Plex Mono",monospace;font-size:14.5px;background:var(--low);color:var(--sev);padding:3px 8px;border-radius:6px;max-width:330px;overflow-wrap:anywhere}
.bf{margin-top:40px;padding-top:18px;border-top:1px solid var(--mist);display:flex;gap:12px;align-items:center;flex-wrap:wrap;font-size:17px;color:var(--slate)}
.bf em{font-style:normal;background:#fff;border:1px solid var(--mist);border-radius:999px;padding:5px 14px;color:var(--ink)}.bf .see{margin-left:auto}
.extra{background:#fff;border:1px solid var(--mist);border-radius:18px;padding:24px 26px}.extra h4{margin:0 0 14px;font-size:20px}.extra h4+*{margin-bottom:22px}
.swatches{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}.sw{display:flex;flex-direction:column;gap:2px;font-size:15px}.sw span{height:64px;border-radius:10px;border:1px solid var(--mist);margin-bottom:6px}.sw code{font-family:"IBM Plex Mono",monospace;color:var(--slate)}.sw small{color:var(--slate)}
.fonts{display:grid;grid-template-columns:1fr 1fr;gap:20px}.fonts div{display:flex;flex-direction:column;gap:4px}.anton{font-family:Anton,sans-serif;font-size:56px;line-height:1}.plex{font-size:44px;font-weight:600;line-height:1.1}.fonts small{color:var(--slate);font-size:16px}
.note{font-size:17px;line-height:1.5;margin:0;color:var(--ink)}
/* cover */
.cover-top{display:grid;grid-template-columns:720px 1fr;gap:56px;align-items:center;margin-bottom:56px}
.kicker{color:var(--slate);font-size:20px;margin:0 0 18px}.cover h1{font-family:Anton,sans-serif;font-weight:400;font-size:150px;line-height:.92;margin:0 0 28px}.cover h1 span{color:var(--slate)}
.lead{font-size:26px;line-height:1.5;margin:0}
.cover-pages{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}.cover-pages figure{margin:0}.cover-pages img{width:100%;border-radius:12px;border:1px solid var(--mist);box-shadow:0 20px 40px rgba(22,35,46,.12)}
.cover-pages figcaption{font-size:17px;margin-top:12px;color:var(--slate);line-height:1.4}.cover-pages b{font-family:Anton,sans-serif;font-weight:400;font-size:26px;color:var(--ink);margin-right:8px}
.sec{font-family:Anton,sans-serif;font-weight:400;font-size:40px;margin:0 0 20px}
.house{display:grid;grid-template-columns:repeat(4,1fr);gap:20px;margin-bottom:56px}.house>div{background:#fff;border:1px solid var(--mist);border-radius:18px;padding:24px}
.house h4{font-size:26px;margin:14px 0 8px}.house p{font-size:18px;line-height:1.5;margin:0 0 14px}.house code{font-family:"IBM Plex Mono",monospace;background:var(--low);color:var(--sev);padding:1px 6px;border-radius:5px}
.cover-bottom{display:grid;grid-template-columns:1fr 620px;gap:56px}
.files{width:100%;border-collapse:collapse;background:#fff;border:1px solid var(--mist);border-radius:18px;overflow:hidden;font-size:18px}.files th{text-align:left;font-size:14px;letter-spacing:.06em;text-transform:uppercase;color:var(--slate);padding:14px 16px;border-bottom:1px solid var(--mist)}
.files td{padding:12px 16px;border-bottom:1px solid var(--mist);vertical-align:middle}.files .bn{color:var(--slate);white-space:nowrap}
.toc{display:flex;flex-direction:column;gap:4px;margin-bottom:16px;font-size:19px}.toc b{font-size:15px;letter-spacing:.06em;text-transform:uppercase;color:var(--slate)}
.tips{margin:0;padding-left:24px;font-size:18px;line-height:1.5;display:grid;gap:10px}.tips code{font-family:"IBM Plex Mono",monospace;background:var(--low);color:var(--sev);padding:1px 6px;border-radius:5px}
/* glossary */
.gloss{display:grid;grid-template-columns:repeat(4,1fr);gap:20px}.g{background:#fff;border:1px solid var(--mist);border-radius:18px;padding:22px 24px}
.g h3{margin:0 0 8px;font-size:24px}.g p{font-size:17px;line-height:1.5;margin:0 0 12px}.g code{display:block;font-family:"IBM Plex Mono",monospace;font-size:14.5px;background:var(--night);color:#E7EBEE;padding:10px 12px;border-radius:8px;overflow-wrap:anywhere}
`;

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Two Rivers, One Climate: design boards</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Anton&family=IBM+Plex+Mono:wght@400;600&family=IBM+Plex+Sans:wght@400;600;700&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body>
${coverHTML()}
${BOARDS.map(boardHTML).join('\n')}
${glossaryHTML()}
</body></html>`;

mkdirSync(OUT + 'png', { recursive: true });
writeFileSync(OUT + 'boards.html', html);
console.log('boards.html written');

// ---------- Export each board as a PNG ----------
if (process.argv.includes('--png')) {
  const b = await launch(9334);
  await b.viewport(2048, 1200, 1);
  await b.goto('http://localhost:8124/figma-boards/boards.html', 3000);
  await b.eval('document.fonts.ready.then(() => true)');
  const boxes = await b.eval(`[...document.querySelectorAll('.board')].map(el => { const r = el.getBoundingClientRect(); return { id: el.id, x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; })`);
  const names = { b00: 'cover' };
  BOARDS.forEach((bd) => { names['b' + bd.id] = bd.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40); });
  names['b' + String(TOTAL - 1).padStart(2, '0')] = 'words-to-know';
  for (const box of boxes) {
    // Figma shrinks images over 4096 px, so pick the sharpest scale that fits.
    const scale = Math.min(2, 4096 / box.w, 4096 / box.h);
    const r = await b.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: box.x, y: box.y, width: box.w, height: box.h, scale } });
    const file = `${OUT}png/${box.id.slice(1)}-${names[box.id]}.png`;
    writeFileSync(file, Buffer.from(r.data, 'base64'));
    console.log(file.split('/').pop(), Math.round(box.w * scale) + '×' + Math.round(box.h * scale));
  }
  b.close();
}
