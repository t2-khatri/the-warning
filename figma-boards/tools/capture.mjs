// Takes screenshots of every part of the v4 website for the Figma design boards.
import { launch } from './cdp.mjs';
import { mkdirSync } from 'node:fs';

const OUT = process.argv[2];
mkdirSync(OUT, { recursive: true });
const BASE = 'http://localhost:8124/';
const b = await launch();

// Scroll so that `sel` sits `off` px from the top (or to a fraction through a pinned trigger).
const scrollTo = (js) => b.eval(`(async()=>{ ${js}; await new Promise(r=>setTimeout(r,1800)); return scrollY; })()`);
const toSel = (sel, off = 0) => scrollTo(`const el=document.querySelector(${JSON.stringify(sel)}); window.scrollTo(0, el.getBoundingClientRect().top + scrollY + ${off})`);
const toPin = (cls, f) => scrollTo(`const st=ScrollTrigger.getAll().find(t=>t.trigger&&t.trigger.classList&&t.trigger.classList.contains(${JSON.stringify(cls)})); window.scrollTo(0, st.start+(st.end-st.start)*${f})`);

// ---------- Story page, desktop ----------
await b.viewport(1440, 900);
await b.goto(BASE + 'index.html', 4500);
await b.shot(`${OUT}/story-01-hero.png`);
await toSel('.hero-title', -110); await b.shot(`${OUT}/story-02-headline.png`);
await toPin('stripes-pin', 0.4); await b.shot(`${OUT}/story-03-stripes-mid.png`);
await toPin('stripes-pin', 0.999); await b.shot(`${OUT}/story-04-stripes-end.png`);
// Scroll there in two moves, so the scroll animation registers each step and switches the phone screen.
await toSel('.step[data-screen="0"]', -250); await toSel('.step[data-screen="1"]', -250); await b.shot(`${OUT}/story-05-rivers-bagmati.png`);
await toSel('.step[data-screen="2"]', -250); await toSel('.step[data-screen="3"]', -250); await b.shot(`${OUT}/story-06-rivers-avon.png`);
await toSel('.big-number', 40); await b.sleep(1500); await b.shot(`${OUT}/story-07-big-number.png`);
await toSel('.collage', 450); await b.shot(`${OUT}/story-08-collage.png`);
await toSel('.reveal-name', -40); await b.sleep(800); await b.shot(`${OUT}/story-09-warning.png`);
await toSel('.map', 40); await b.shot(`${OUT}/story-10-map.png`);
await scrollTo(`const t=document.getElementById('laptop-track'); window.scrollTo(0, t.getBoundingClientRect().top+scrollY+t.offsetHeight*0.45)`); await b.shot(`${OUT}/story-11-laptop-mid.png`);
await scrollTo(`const t=document.getElementById('laptop-track'); window.scrollTo(0, t.getBoundingClientRect().top+scrollY+t.offsetHeight*0.7)`); await b.shot(`${OUT}/story-12-laptop-end.png`);
await toSel('.alerts', -420); await b.shot(`${OUT}/story-13-alerts.png`);
await toSel('.statement', 40); await b.shot(`${OUT}/story-14-statement.png`);
await toSel('.grid-section', 60); await b.shot(`${OUT}/story-15-side-by-side.png`);
await toSel('.cases', 60); await b.shot(`${OUT}/story-16-cases.png`);
await toSel('.sdgs', 60); await b.shot(`${OUT}/story-17-sdgs.png`);
await toSel('.closing', 60); await b.shot(`${OUT}/story-18-closing.png`);
await toSel('.footer', -20); await b.shot(`${OUT}/story-19-footer.png`);

// ---------- Explore page, desktop ----------
await b.goto(BASE + 'explore.html', 9000);
await b.shot(`${OUT}/explore-01-bagmati.png`);
await b.eval(`(async()=>{document.querySelector('[data-river="uk"]').click(); await new Promise(r=>setTimeout(r,8000));})()`);
await b.shot(`${OUT}/explore-02-avon.png`);
await b.eval(`(async()=>{document.getElementById('replay').click(); await new Promise(r=>setTimeout(r,2500));})()`);
await b.shot(`${OUT}/explore-03-replay.png`);
await toSel('#data', -20); await b.shot(`${OUT}/explore-04-data-table.png`);

// ---------- Check page ----------
await b.goto(BASE + 'check.html', 9000);
await b.shot(`${OUT}/check-01.png`);

// ---------- Phone ----------
await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await b.goto(BASE + 'index.html', 4500);
await b.shot(`${OUT}/phone-01-hero.png`);
await b.eval(`document.querySelector('.menu-btn').click()`); await b.sleep(400);
await b.shot(`${OUT}/phone-02-menu.png`);
await b.eval(`document.querySelector('.menu-btn').click()`);
await toPin('stripes-pin', 0.999); await b.shot(`${OUT}/phone-03-stripes.png`);
await b.goto(BASE + 'explore.html', 9000);
await b.shot(`${OUT}/phone-04-explore.png`);

b.close();
console.log('done');
