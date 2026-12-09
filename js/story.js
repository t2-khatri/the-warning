/* story.js: scroll-driven story for index.html.
   Uses GSAP + ScrollTrigger for animation and Lenis for smooth scrolling.
   If the libraries fail to load, the page still shows all its content. */

(function () {
  if (!window.gsap || !window.ScrollTrigger) return; // content stays readable without JS animation
  document.documentElement.classList.add('js');
  gsap.registerPlugin(ScrollTrigger);

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const SVG = 'http://www.w3.org/2000/svg';
  // Labels drawn by this script follow the page language (index-ne.html sets lang="ne")
  const NE = document.documentElement.lang === 'ne';
  const T = (en, ne) => (NE ? ne : en);

  /* ---------- Smooth scrolling (skipped for reduced motion) ---------- */
  if (!reduced && window.Lenis) {
    const lenis = new Lenis({ lerp: 0.1 });
    window.__lenis = lenis; // lets other parts of the page (the step buttons) scroll smoothly too
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    // Make in-page links (#main, #sources, #top) use Lenis too.
    // Because this stops the browser's own jump, it must also move keyboard focus to the
    // target, otherwise the skip link scrolls but the next Tab starts from the top again.
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target);
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1'); // lets a section receive focus
      target.focus({ preventScroll: true });
    }));
  }

  /* ---------- Header: solid background after scrolling ---------- */
  ScrollTrigger.create({ start: 40, end: 'max', toggleClass: { targets: '#topbar', className: 'solid' } });

  /* ---------- Default reveal: fade + 30px up, once ---------- */
  const reveal = (targets, opts = {}) => {
    const els = gsap.utils.toArray(targets);
    if (!els.length) return;
    gsap.from(els, {
      opacity: 0,
      y: reduced ? 0 : 30,
      x: reduced ? 0 : (opts.x || 0),
      duration: 0.8,
      ease: 'power2.out',
      stagger: 0.08,
      scrollTrigger: { trigger: opts.trigger || els[0], start: 'top 85%', once: true }
    });
  };

  // Single items
  $$('.chapter .display:not(.hero-title), .subhead, .prose p, p.prose, .map-text, .number-text, .number-caption, .melting-text, .collage-text p, .closing-statement, .setup, .caption.center, .conclusion, .group-title, .gap-title, .findings-title, .honest')
    .filter(el => !el.closest('.reveal-name')) // the Warning section runs its own timeline
    .forEach(el => reveal(el));
  // Groups, staggered
  $$('.cards').forEach(g => reveal(g.children, { trigger: g }));
  reveal('.sdg-card', { trigger: '.sdg-cards' });
  reveal('.know-card', { trigger: '.knowing-grid' });
  reveal('.gap-row li', { trigger: '.gap-row', x: 40 });
  reveal('.panel-card', { trigger: '.evidence-panels' });
  reveal('.finding', { trigger: '.findings' });
  reveal('.ctas li', { trigger: '.ctas' });
  reveal('.alerts .alert', { trigger: '.alerts', x: 60 });

  /* ---------- 1. Hero ---------- */
  // The 2024 advisory arrives first, then a pause, then the 2026 alert: the gap between
  // "three days" and "thirty-eight minutes" is the point of the opening.
  const heroTl = gsap.timeline({ delay: 0.3 });
  heroTl
    .from('.hero-phone', { opacity: 0, y: reduced ? 0 : 40, duration: 0.9, ease: 'power2.out' })
    .from('#hero-bubble', { opacity: 0, y: reduced ? 0 : 40, scale: reduced ? 1 : 0.85, duration: 0.7, ease: 'back.out(1.6)' }, '+=0.4')
    .from('#hero-bubble-2', { opacity: 0, y: reduced ? 0 : 40, scale: reduced ? 1 : 0.85, duration: 0.7, ease: 'back.out(1.6)' }, '+=0.6')
    // After both messages: the screen dims, the danger symbol spins into the middle,
    // then "WARNING" rises in underneath it
    .from('#hero-warning', { autoAlpha: 0, duration: 0.5 }, '+=0.6')
    .from('#hero-symbol', { scale: reduced ? 1 : 0.2, rotation: reduced ? 0 : -90, duration: 0.8, ease: 'back.out(1.8)' }, '<0.1')
    .from('.warning-text', { opacity: 0, y: reduced ? 0 : 20, duration: 0.5, ease: 'power2.out' }, '-=0.3')
    .add(startWarningMotion)
    .from('.hero-line', { opacity: 0, y: reduced ? 0 : 40, duration: 0.7, stagger: 0.12, ease: 'power3.out' }, '-=0.2')
    .from('.intro .line', { opacity: 0, y: reduced ? 0 : 30, duration: 0.8, stagger: 0.15, ease: 'power2.out' }, '-=0.4');

  // Interactive motion for the danger symbol (skipped for reduced motion):
  // a siren-like ring keeps pulsing, the symbol leans towards the pointer or finger,
  // the phone keeps vibrating like an incoming alert, and a click or tap makes it buzz
  // again, shakes the symbol and flashes "WARNING". All of it is skipped for reduced motion.
  function startWarningMotion() {
    if (reduced) return;
    const pulse = gsap.fromTo('.symbol-pulse', { scale: 1, opacity: 0.8 },
      { scale: 1.7, opacity: 0, duration: 1.4, ease: 'power1.out', repeat: -1 });

    const phone = $('.hero-phone');

    // Vibrate like a real phone alert: a short buzz, a pause, another buzz, then a rest.
    // It only runs while the hero is on screen, so it stops once the reader scrolls on.
    const buzzOnce = () => gsap.timeline()
      .to(phone, { keyframes: [
        { x: -7, rotation: -2.5 }, { x: 7, rotation: 2.5 }, { x: -6, rotation: -2 }, { x: 6, rotation: 2 },
        { x: -4, rotation: -1.2 }, { x: 4, rotation: 1.2 }, { x: 0, rotation: 0 }
      ], duration: 0.42, ease: 'none' });
    const buzz = gsap.timeline({ repeat: -1, repeatDelay: 2.4 })
      .add(buzzOnce())
      .add(buzzOnce(), '+=0.18');
    ScrollTrigger.create({
      trigger: '.hero', start: 'top bottom', end: 'bottom top',
      onToggle: self => { self.isActive ? buzz.play() : buzz.pause(); self.isActive ? pulse.play() : pulse.pause(); } // both loops stop once the hero is off screen
    });

    const moveX = gsap.quickTo('#hero-symbol', 'x', { duration: 0.5, ease: 'power3' });
    const moveY = gsap.quickTo('#hero-symbol', 'y', { duration: 0.5, ease: 'power3' });
    const tilt = gsap.quickTo('#hero-symbol', 'rotation', { duration: 0.5, ease: 'power3' });
    phone.addEventListener('pointermove', e => {
      const box = phone.getBoundingClientRect();
      const dx = (e.clientX - box.left) / box.width - 0.5;  // -0.5 (left edge) to 0.5 (right edge)
      const dy = (e.clientY - box.top) / box.height - 0.5;
      moveX(dx * 30); moveY(dy * 30); tilt(dx * 20);
    });
    phone.addEventListener('pointerleave', () => { moveX(0); moveY(0); tilt(0); });
    phone.addEventListener('click', () => {
      buzzOnce(); // an extra buzz on click or tap
      gsap.fromTo('#hero-symbol', { rotation: -12 },
        { rotation: 0, duration: 0.6, ease: 'elastic.out(1, 0.3)' });
      gsap.fromTo('.warning-text', { opacity: 0.2 },
        { opacity: 1, duration: 0.15, repeat: 4, yoyo: true });  // even repeat count ends fully visible
    });
  }

  /* ---------- 2. Sticky phone: river cross-sections ---------- */
  // Each screen is a simple cross-section of the valley with the water at a given height.
  const screens = [
    // river: each river's colour (Bagmati magenta, Trishuli blue). colour: the risk scale (green normal, yellow high, red danger).
    { mountain: true, water: 318, title: T('Bagmati', 'बागमती'), status: T('Normal flow', 'सामान्य बहाव'), colour: '#00FF00', rain: false, river: '#F304FF' },
    { mountain: true, water: 262, title: T('Bagmati, 28 Sep 2024', 'बागमती, २८ सेप्टेम्बर २०२४'), status: T('2.2 m above danger mark', 'खतराको तहभन्दा २.२ मि. माथि'), colour: '#FFFF00', rain: true, river: '#F304FF' },
    // Trishuli: a gorge river below snow peaks (snow: true draws white caps on the valley sides).
    { mountain: true, water: 320, title: T('Trishuli', 'त्रिशूली'), status: T('Normal flow', 'सामान्य बहाव'), colour: '#00FF00', rain: false, river: '#0000FF', snow: true },
    { mountain: true, water: 248, title: T('Trishuli, July 2025', 'त्रिशूली, जुलाई २०२५'), status: T('Glacial lake burst upstream', 'माथि हिमताल फुट्यो'), colour: '#FF0000', rain: false, river: '#0000FF', snow: true }
  ];

  function screenSVG(s) {
    const top = s.mountain ? 120 : 235; // how high the valley sides rise
    const ground = `M0,420 L0,${top} L${s.mountain ? 45 : 30},${s.mountain ? 200 : 270} L60,282 L78,290 L92,330 L108,330 L122,290 L140,282 L${s.mountain ? 155 : 170},${s.mountain ? 210 : 272} L200,${top + (s.mountain ? 20 : 8)} L200,420 Z`;
    // Snow caps on the top of each valley side, for the glacier-fed river
    const snow = s.snow
      ? `<path d="M0,${top} L22,${top + 36} L12,${top + 34} L0,${top + 46} Z" fill="#eef1f2"/>
         <path d="M200,${top + 20} L172,${top + 62} L184,${top + 58} L200,${top + 70} Z" fill="#eef1f2"/>`
      : '';
    const rain = s.rain
      ? Array.from({ length: 26 }, (_, i) => {
          const x = (i * 37) % 200, y = 60 + ((i * 53) % 150);
          return `<line x1="${x}" y1="${y}" x2="${x - 4}" y2="${y + 12}" stroke="#BFBFBF" stroke-width="1.2" opacity="0.7"/>`;
        }).join('')
      : '';
    return `<svg viewBox="0 0 200 420" preserveAspectRatio="xMidYMid slice">
      <rect width="200" height="420" fill="${s.rain ? '#1A1A1A' : '#000000'}"/>
      ${rain}
      <rect x="0" y="${s.water}" width="200" height="${420 - s.water}" fill="${s.river}"/>
      <path d="${ground}" fill="${s.mountain ? '#2f4a35' : '#3d5a3a'}"/>
      ${snow}
      <line x1="40" y1="290" x2="160" y2="290" stroke="#0000FF" stroke-width="1.5" stroke-dasharray="5 4"/>
      <text x="162" y="286" fill="#0000FF" font-size="8" font-family="IBM Plex Sans, sans-serif" text-anchor="end">${T('danger mark', 'खतराको तह')}</text>
      <text x="16" y="44" fill="#FFFFFF" font-size="15" font-weight="600" font-family="IBM Plex Sans, sans-serif">${s.title}</text>
      <circle cx="21" cy="62" r="5" fill="${s.colour}"/>
      <text x="32" y="66" fill="#FFFFFF" font-size="11" font-family="IBM Plex Sans, sans-serif">${s.status}</text>
    </svg>`;
  }

  const screenBox = $('#story-screens');
  screenBox.innerHTML = screens.map((s, i) => `<div class="screen${i === 0 ? ' active' : ''}">${screenSVG(s)}</div>`).join('');
  const screenEls = $$('#story-screens .screen');
  const toggleBox = $('#river-toggle');
  const toggles = $$('#river-toggle button');

  function showScreen(i, side) {
    screenEls.forEach((el, j) => el.classList.toggle('active', j === i));
    toggles.forEach(t => {
      const on = t.dataset.side === side;
      t.classList.toggle('active', on);
      t.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    toggleBox.dataset.active = side;
  }
  // The two river buttons jump to the first card about that river (the phone follows)
  toggles.forEach(t => t.addEventListener('click', () => {
    const first = $(`.device-story .step[data-side="${t.dataset.side}"]`);
    showScreen(+first.dataset.screen, t.dataset.side);
    // On phones the switch and phone stick to the top, so stop the card just below them
    const narrow = window.matchMedia('(max-width: 899px)').matches;
    const offset = narrow ? $('.device-story .sticky-col').offsetHeight + 72 : window.innerHeight * 0.38;
    const y = first.getBoundingClientRect().top + window.scrollY - offset;
    if (window.__lenis) window.__lenis.scrollTo(y, { duration: 1 });
    else window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
  }));
  $$('.step').forEach(step => {
    ScrollTrigger.create({
      trigger: step, start: 'top 60%', end: 'bottom 60%', toggleClass: 'active',
      onToggle: self => self.isActive && showScreen(+step.dataset.screen, step.dataset.side)
    });
  });

  /* ---------- Big numbers: count up once (432 ppm and 322 mm) ---------- */
  // Each number counts from 0 to its data-target the first time its section scrolls into view.
  $$('.count-up').forEach(el => {
    if (reduced) return; // with reduced motion the final number is simply shown
    const target = +el.dataset.target;
    const obj = { v: 0 };
    el.textContent = '0';
    gsap.to(obj, {
      v: target, duration: 2, ease: 'power2.out',
      onUpdate: () => { el.textContent = Math.round(obj.v); },
      scrollTrigger: { trigger: el.closest('.big-number'), start: 'top 70%', once: true }
    });
  });

  /* ---------- 4. "Every flood is data first": signals burst from one point ---------- */
  // The cards fly out of a single point in the middle and bounce into place. While the
  // section is pinned, scrolling lights each card in turn with a line back to the middle,
  // then pulls every card back through that point and the headline comes out of it.
  // Scrolling back up plays it in reverse. Reduced motion keeps the still layout.
  (() => {
    const sec = $('.collage');
    if (!sec) return;
    const box = sec.querySelector('.fragments');
    const frags = Array.from(box.querySelectorAll('.frag'));
    if (reduced) { reveal('.frag', { trigger: '.collage' }); return; }

    sec.classList.add('is-burst');
    // Each card gets an outer wrapper for the burst and keeps its own transform for the scroll pull
    const wraps = frags.map(f => {
      const w = document.createElement('div');
      w.className = 'frag-pos';
      w.style.cssText = f.getAttribute('style') || '';
      f.removeAttribute('style');
      f.parentNode.insertBefore(w, f);
      const bob = document.createElement('div'); // the bounce when its line connects
      bob.className = 'frag-bob';
      w.appendChild(bob);
      bob.appendChild(f);
      return w;
    });
    const core = document.createElement('div');
    core.className = 'burst-core';
    core.innerHTML = '<span></span><span></span><span></span>';
    box.appendChild(core);
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'burst-lines');
    // Per card: a line that draws out from the middle, a marching dashed line on top of it,
    // and a dot that runs along the line to the card
    const mk = (tag, cls) => { const e = document.createElementNS(NS, tag); e.setAttribute('class', cls); svg.appendChild(e); return e; };
    const lines = frags.map(() => mk('line', 'bl-base'));
    const flows = frags.map(() => mk('line', 'bl-flow'));
    const dots = frags.map(() => { const c = mk('circle', 'bl-dot'); c.setAttribute('r', 6); return c; });
    const bobs = wraps.map(w => w.firstElementChild);
    box.prepend(svg);

    // Offset from each card's centre to the middle point, measured without transforms
    let off = [];
    const measure = () => {
      const cx = box.clientWidth / 2, cy = box.clientHeight / 2;
      // On phones there is no room for the scattered layout, so the visible cards sit in a ring
      const shown = wraps.filter(w => getComputedStyle(w).display !== 'none');
      if (box.clientWidth < 700) {
        shown.forEach((w, i) => {
          const a = -Math.PI / 2 + (i / shown.length) * Math.PI * 2;
          const x = cx + Math.cos(a) * box.clientWidth * 0.3, y = cy + Math.sin(a) * box.clientHeight * 0.36;
          w.style.left = `${Math.max(6, Math.min(box.clientWidth - w.offsetWidth - 6, x - w.offsetWidth / 2))}px`;
          w.style.top = `${y - w.offsetHeight / 2}px`;
        });
      } else {
        wraps.forEach(w => { w.style.left = ''; w.style.top = ''; });
      }
      svg.setAttribute('viewBox', `0 0 ${box.clientWidth} ${box.clientHeight}`);
      off = wraps.map((w, i) => {
        const x = w.offsetLeft + w.offsetWidth / 2, y = w.offsetTop + w.offsetHeight / 2;
        const l = lines[i], len = Math.hypot(x - cx, y - cy);
        l.setAttribute('x1', cx); l.setAttribute('y1', cy); l.setAttribute('x2', x); l.setAttribute('y2', y);
        l.style.strokeDasharray = len; l.dataset.len = len;
        l.style.display = shown.includes(w) ? '' : 'none';
        const fl = flows[i];
        fl.setAttribute('x1', cx); fl.setAttribute('y1', cy); fl.setAttribute('x2', x); fl.setAttribute('y2', y);
        fl.style.display = l.style.display; dots[i].style.display = l.style.display;
        dots[i].dataset.x0 = cx; dots[i].dataset.y0 = cy; dots[i].dataset.x1 = x; dots[i].dataset.y1 = y;
        return { x: cx - x, y: cy - y, len };
      });
    };
    measure();
    ScrollTrigger.addEventListener('refreshInit', measure);

    // 1. Burst: out of the middle point with a bounce, when the section comes into view
    gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top 65%', toggleActions: 'play none none reverse' } })
      .fromTo(core, { scale: 0 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' })
      .fromTo(wraps,
        { x: i => off[i].x, y: i => off[i].y, scale: 0.2, opacity: 0 },
        { x: 0, y: 0, scale: 1, opacity: 1, duration: 1.3, ease: 'elastic.out(1, 0.5)', stagger: { each: 0.05, from: 'random' } }, 0.15)
      .fromTo('.collage .contours', { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 0.45, duration: 1.4, ease: 'power3.out' }, 0);

    // 2. Pinned scroll: light each card, then pull them all back through the middle
    const n = frags.length;
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: sec, start: 'top top', end: () => `+=${window.innerHeight * 2.2}`, pin: true, scrub: 0.6, invalidateOnRefresh: true }
    });
    const bounce = i => gsap.fromTo(bobs[i], { scale: 1, y: 0 }, {
      keyframes: [
        { scale: 1.22, y: -16, duration: 0.16, ease: 'power2.out' },
        { scale: 0.92, y: 4, duration: 0.14, ease: 'power2.in' },
        { scale: 1.06, y: -5, duration: 0.14, ease: 'power2.out' },
        { scale: 1, y: 0, duration: 0.2, ease: 'power1.inOut' }
      ], overwrite: true
    });
    frags.forEach((f, i) => {
      const at = i * 0.6, hit = at + 0.4, d = dots[i];
      tl.fromTo(lines[i], { strokeDashoffset: () => +lines[i].dataset.len, opacity: 1 }, { strokeDashoffset: 0, duration: 0.4 }, at)
        .fromTo(d, { attr: { cx: () => +d.dataset.x0, cy: () => +d.dataset.y0 }, opacity: 1 },
                   { attr: { cx: () => +d.dataset.x1, cy: () => +d.dataset.y1 }, duration: 0.4 }, at)
        .call(() => bounce(i), null, hit)
        .to(f, { rotation: 0, borderColor: '#B00000', boxShadow: '0 0 0 3px #B00000, 0 24px 50px rgba(176,0,0,0.28)', zIndex: 3, duration: 0.12 }, hit)
        .to(flows[i], { opacity: 1, duration: 0.12 }, hit)
        .to(d, { attr: { r: 14 }, opacity: 0, duration: 0.25 }, hit)
        .to(f, { borderColor: '#D9D9D9', boxShadow: '0 18px 40px rgba(0,0,0,0.12)', zIndex: 1, duration: 0.25 }, hit + 0.45)
        .to(lines[i], { opacity: 0.3, duration: 0.25 }, hit + 0.45)
        .to(flows[i], { opacity: 0.55, duration: 0.25 }, hit + 0.45);
    });
    const pull = n * 0.6 + 0.6;
    tl.to(frags, {
        x: i => off[i].x, y: i => off[i].y, scale: 0.05, rotation: i => (i % 2 ? 90 : -90), opacity: 0,
        duration: 1.4, ease: 'power3.in', stagger: { each: 0.06, from: 'edges' }
      }, pull)
      .to([...lines, ...flows], { opacity: 0, duration: 0.8 }, pull + 0.4)
      .to('.collage .contours', { scale: 0.35, opacity: 0.2, duration: 2 }, pull)
      .to(core, { scale: 2.4, duration: 0.5, ease: 'power2.in' }, pull + 1.4)
      .to(core, { scale: 0, duration: 0.4, ease: 'power2.out' }, pull + 1.9)
      .fromTo('.collage-text', { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.8, ease: 'back.out(1.6)' }, pull + 1.85);
  })();

  /* ---------- 5. Name reveal: letters bounce in, the warning flashes, then water rises inside the word ---------- */
  (() => {
    const sec = $('.reveal-name');
    const fill = $('.name-fill'), outline = $('.name-outline');
    if (!sec || !fill) return;
    const word = fill.textContent;
    // Split into letters (graphemes, so Nepali vowel signs stay with their letter)
    const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(word)].map(x => x.segment) : [...word];
    fill.innerHTML = seg.map(ch => `<span class="nl">${ch}</span>`).join('') + `<span class="name-water" aria-hidden="true">${word}</span>`;
    const letters = $$('.name-fill > .nl');
    const water = $('.name-water');
    if (reduced) { water.style.setProperty('--level', 0.35); return; }

    gsap.set(water, { '--level': 0 });
    gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top 70%', toggleActions: 'play none none reverse' } })
      .from('.reveal-name .setup', { y: 30, opacity: 0, duration: 0.7, ease: 'power3.out' })
      .from(letters, { yPercent: 120, rotation: i => (i % 2 ? 12 : -12), opacity: 0, duration: 0.9, ease: 'back.out(2.2)', stagger: 0.07 }, 0.2)
      .from(outline, { x: -60, opacity: 0, duration: 0.9, ease: 'power3.out' }, 0.5)
      // the warning light: the yellow outline flashes three times and the word shudders
      .to(outline, { opacity: 0.15, duration: 0.12, repeat: 5, yoyo: true, ease: 'none' }, 1.2)
      .to(fill, { keyframes: { x: [0, -10, 9, -6, 4, 0] }, duration: 0.5, ease: 'none' }, 1.25)
      .from('.reveal-name .subhead', { y: 30, opacity: 0, duration: 0.7, ease: 'power3.out' }, 1.3)
      .from('.reveal-name .prose p', { y: 24, opacity: 0, duration: 0.6, stagger: 0.15, ease: 'power2.out' }, 1.5)
      .add(() => sec.classList.add('marked'), 1.9);

    // As you keep scrolling, flood water rises inside the letters and the outline drifts apart
    gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top 45%', end: 'top -5%', scrub: 0.8 } })
      .to(water, { '--level': 0.62, ease: 'none' }, 0)
      .fromTo(outline, { x: 0, y: 0 }, { x: 24, y: 18, ease: 'none' }, 0);
  })();

  /* ---------- 6. Map: two Nepali rivers, drawn as you scroll ---------- */
  // Simple equirectangular projection for central Nepal: longitudes 83.95..86.05, latitudes 28.4..27.0.
  // At this latitude, 1 degree of longitude is about 0.885 of a degree of latitude, which the
  // 1000 x 700 frame matches closely enough that the map is not visibly stretched.
  const W0 = 83.95, W1 = 86.05, N0 = 28.4, N1 = 27.0;
  const proj = (lat, lon) => [((lon - W0) / (W1 - W0)) * 1000, ((N0 - lat) / (N0 - N1)) * 700];
  const pathOf = pts => pts.map(([la, lo], i) => { const [x, y] = proj(la, lo); return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`; }).join(' ');
  const map = $('#map-svg');
  let grid = '';
  for (let lon = 84; lon <= 86; lon += 0.5) { const [x] = proj(N0, lon); grid += `<line x1="${x}" y1="0" x2="${x}" y2="700" stroke="#D9D9D9" stroke-opacity="0.6"/>`; }
  for (let lat = 27.5; lat <= 28; lat += 0.5) { const [, y] = proj(lat, W0); grid += `<line x1="0" y1="${y}" x2="1000" y2="${y}" stroke="#D9D9D9" stroke-opacity="0.6"/>`; }

  // Simplified river courses through towns along each river (approximate coordinates)
  const trishuli = [
    [28.27, 85.38], // Rasuwagadhi, where the river enters Nepal
    [28.16, 85.34], // Syaphrubesi, Rasuwa
    [27.97, 85.18], // Betrawati
    [27.92, 85.15], // Trishuli Bazar, Nuwakot
    [27.79, 84.88], // Galchhi
    [27.82, 84.77], // Benighat
    [27.86, 84.56], // Mugling
    [27.74, 84.43]  // Devghat: joins the Kali Gandaki to form the Narayani
  ];
  const bagmati = [
    [27.77, 85.43], // Sundarijal, the hills above Kathmandu
    [27.70, 85.32], // Kathmandu
    [27.63, 85.29], // Khokana
    [27.45, 85.33],
    [27.30, 85.42],
    [27.12, 85.48]  // Karmaiya
  ];
  const [kx, ky] = proj(27.70, 85.32);   // Kathmandu
  const [rx, ry] = proj(28.16, 85.34);   // Syaphrubesi, Rasuwa
  const [tx, ty] = proj(27.92, 85.15);   // Trishuli Bazar, Nuwakot
  const [dx, dy] = proj(27.74, 84.43);   // Devghat
  const [gx, gy] = proj(28.21, 85.43);   // the August 2026 glacier collapse (approximate)
  const [bx, by] = proj(27.38, 85.38);   // label point on the Bagmati
  const km50 = (50 / (111.32 * Math.cos(27.7 * Math.PI / 180))) / (W1 - W0) * 1000; // 50 km in map units
  const dot = (cls, x, y) => `<g class="map-point ${cls}"><circle class="map-halo" cx="${x}" cy="${y}" r="9"/><circle class="map-dot" cx="${x}" cy="${y}" r="5"/></g>`;

  map.innerHTML = `
    <defs><pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#D9D9D9"/></pattern></defs>
    <rect width="1000" height="700" fill="url(#dots)"/>
    ${grid}
    <text class="map-region" x="985" y="${proj(28.33, 85.62)[1]}" text-anchor="end">${T('TIBET (CHINA)', 'तिब्बत (चीन)')} &#8593;</text>
    <text class="map-region" x="${proj(27.18, 84.15)[0]}" y="${proj(27.18, 84.15)[1]}">${T('NEPAL', 'नेपाल')}</text>
    <path class="map-river tri" d="${pathOf(trishuli)}"/>
    <path class="map-river bag" d="${pathOf(bagmati)}"/>
    ${dot('tri', rx, ry)}${dot('tri', tx, ty)}${dot('tri', dx, dy)}${dot('np', kx, ky)}
    <g class="map-point"><rect class="map-collapse" x="${gx - 8}" y="${gy - 8}" width="16" height="16" transform="rotate(45 ${gx} ${gy})"/></g>
    <text class="map-alert" x="${gx + 16}" y="${gy - 20}"><tspan>${T('Glacier collapse', 'हिमनदी खस्यो')}</tspan><tspan x="${gx + 16}" dy="1.2em">${T('August 2026', 'अगस्ट २०२६')}</tspan></text>
    <text class="map-label" x="${rx + 16}" y="${ry + 24}">${T('Rasuwa', 'रसुवा')}</text>
    <text class="map-label" x="${tx - 16}" y="${ty + 5}" text-anchor="end">${T('Nuwakot', 'नुवाकोट')}</text>
    <text class="map-river-label rl-tri" x="${proj(27.98, 84.55)[0]}" y="${proj(27.98, 84.55)[1]}">${T('Trishuli River', 'त्रिशूली नदी')}</text>
    <text class="map-label" x="${dx + 14}" y="${dy + 32}">${T('Devghat', 'देवघाट')}</text>
    <text class="map-sub" x="${dx + 14}" y="${dy + 50}">${T('Joins the Kali Gandaki to form the Narayani', 'कालीगण्डकीसँग मिसिएर नारायणी बन्छ')}</text>
    <text class="map-label" x="${kx + 16}" y="${ky + 5}">${T('Kathmandu', 'काठमाडौं')}</text>
    <text class="map-river-label rl-bag" x="${bx + 16}" y="${by}">${T('Bagmati River', 'बागमती नदी')}</text>
    <g class="map-scale"><line x1="40" y1="660" x2="${40 + km50}" y2="660"/><line x1="40" y1="652" x2="40" y2="668"/><line x1="${40 + km50}" y1="652" x2="${40 + km50}" y2="668"/><text x="40" y="642">${T('50 km', '५० कि.मि.')}</text></g>`;

  // Rivers draw themselves from source to mouth, then the places and labels appear
  const rivers = $$('.map-river');
  rivers.forEach(r => { const l = r.getTotalLength(); r.style.strokeDasharray = l; r.style.strokeDashoffset = reduced ? 0 : l; });
  gsap.timeline({ scrollTrigger: { trigger: '.map-frame', start: 'top 75%', once: true } })
    .to(rivers, { strokeDashoffset: 0, duration: reduced ? 0.01 : 1.6, ease: 'power1.inOut', stagger: 0.3 })
    .from('#map-svg .map-point', { opacity: 0, scale: reduced ? 1 : 0, transformOrigin: 'center', duration: 0.5, stagger: 0.12, ease: 'back.out(2)' }, '-=0.6')
    .from('#map-svg .map-label, #map-svg .map-sub, #map-svg .map-river-label, #map-svg .map-alert', { opacity: 0, duration: 0.6, stagger: 0.08 }, '-=0.4');

  /* ---------- 6b. Map pop-ups: lives and property lost at each place ---------- */
  // Every place, the glacier collapse and each river name is a button. Selecting one opens a
  // small panel with the losses recorded there and links to where each number came from.
  const SRC = {
    ap2026: ['Associated Press via US News, 7 Oct 2026', 'https://www.usnews.com/news/world/articles/2026-10-07/nepal-ends-search-for-thousands-of-flood-victims-as-family-reactions-range-from-anger-to-relief'],
    kpAlert: ['Kathmandu Post, 2 Sep 2026', 'https://kathmandupost.com/national/2026/09/02/nepal-sent-its-disaster-alert-38-minutes-after-the-glacier-collapse-it-wasn-t-enough'],
    wiki2026: [T('2026 Nepal floods, Wikipedia (summary of government figures)', '२०२६ नेपाल बाढी, विकिपिडिया (सरकारी तथ्याङ्कको सार)'), 'https://en.wikipedia.org/wiki/2026_Nepal_floods'],
    kpRasuwa: ['Kathmandu Post, 10 Jul 2025', 'https://kathmandupost.com/visual-stories/2025/07/10/flood-from-tibet-leaves-trail-of-destruction-in-rasuwa'],
    kpGlof: ['Kathmandu Post, 11 Jul 2025', 'https://kathmandupost.com/province-no-3/2025/07/11/supraglacial-lake-outburst-in-tibet-caused-bhotekoshi-flooding'],
    bbc: ['BBC interview via Yahoo News, Aug 2026', 'https://ca.news.yahoo.com/head-teacher-evacuated-900-children-161117218.html'],
    adrc: ['IFRC via Asian Disaster Reduction Center', 'https://www.adrc.asia/view_disaster_en.php?Lang=en&Key=2718'],
    reuters: ['Reuters via The Star, 30 Sep 2024', 'https://www.thestar.com.my/news/world/2024/09/30/nepal-begins-to-assess-damage-after-deadly-rains-floods-kill-192'],
    kpLoss: ['Kathmandu Post, 8 Nov 2024 (government loss assessment)', 'https://kathmandupost.com/money/2024/11/08/late-september-rains-inflict-an-estimated-rs46-68-billion-loss-on-nepal'],
    cnn: ['CNN, 30 Sep 2024', 'https://www.cnn.com/2024/09/30/asia/nepal-floods-kathmandu-climate-intl-hnk'],
    dhm: ['DHM River Watch', 'https://www.dhm.gov.np/hydrology/river-watch'],
    bipad: ['BIPAD portal, Government of Nepal', 'https://bipadportal.gov.np/']
  };
  // kind: 'life' for people killed, missing or moved; 'property' for homes, money and infrastructure
  const PLACES = {
    collapse: {
      dash: 'event=2026',
      title: T('Glacier collapse above the Trishuli', 'त्रिशूलीमाथि हिमनदी खस्यो'), when: T('26 August 2026', '२६ अगस्ट २०२६'), x: gx, y: gy,
      stats: [['life', '1,455+', T('people killed', 'जनाको मृत्यु')], ['life', '5,285', T('still missing', 'अझै बेपत्ता')],
              ['property', '8,317', T('houses destroyed', 'घर पूर्ण क्षति')], ['property', 'Rs 400 bn+', T('damage', 'क्षति')]],
      notes: ['The ice fell at 08:37. Text alerts reached phones in Rasuwa, Nuwakot, Dhading and Chitwan at 09:15, 38 minutes later.',
              '13 hydropower plants were damaged and 33 bridges were judged beyond repair.'],
      asOf: 'Killed and missing as of 7 October 2026. Houses and damage are national totals as of September 2026.',
      sources: [SRC.ap2026, SRC.kpAlert, SRC.wiki2026]
    },
    rasuwa: {
      dash: 'event=2025',
      title: T('Rasuwa', 'रसुवा'), when: T('8 July 2025 and 26 August 2026', '८ जुलाई २०२५ र २६ अगस्ट २०२६'), x: rx, y: ry,
      stats: [['life', '9', T('killed, July 2025', 'मृत्यु, जुलाई २०२५')], ['life', '19', T('missing, July 2025', 'बेपत्ता, जुलाई २०२५')],
              ['property', '4', T('hydropower plants badly damaged, 2025', 'जलविद्युत् आयोजनामा ठूलो क्षति, २०२५')], ['life', '576+', T('workers missing at Upper Trishuli-1, 2026', 'माथिल्लो त्रिशूली-१ मा बेपत्ता कामदार, २०२६')]],
      notes: ['In July 2025 a glacial lake in Tibet burst. The flood swept away the Miteri (Friendship) Bridge to China and crippled the Rasuwagadhi dry port.',
              'In August 2026 the Rasuwagadhi customs office was destroyed.'],
      asOf: 'July 2025 figures a few days after the flood. The 2026 worker count is an early report.',
      sources: [SRC.kpRasuwa, SRC.kpGlof, SRC.wiki2026]
    },
    nuwakot: {
      dash: 'event=2026',
      title: T('Nuwakot', 'नुवाकोट'), when: T('26 August 2026', '२६ अगस्ट २०२६'), x: tx, y: ty,
      stats: [['life', '900', T('children evacuated from one school', 'एउटै विद्यालयबाट निकालिएका बालबालिका')], ['life', '10 min', T('before the water arrived', 'पानी आइपुग्नुअघि')],
              ['life', '3,761', T('people displaced in Rasuwa, Nuwakot and Dhading', 'रसुवा, नुवाकोट र धादिङमा विस्थापित')]],
      notes: ['A headteacher got four warnings from different people within a few minutes and moved the whole school uphill.',
              'A bridge to Trishuli Bazar was swept away.'],
      asOf: 'Displacement figure from the Kathmandu Post, 12 September 2026.',
      sources: [SRC.bbc, SRC.wiki2026]
    },
    devghat: {
      title: T('Devghat', 'देवघाट'), when: T('26 August 2026', '२६ अगस्ट २०२६'), x: dx, y: dy,
      stats: [],
      notes: ['The 2026 flood reached all the way to Devghat, where the Trishuli joins the Kali Gandaki to form the Narayani.',
              'Communities along the river in Chitwan were warned. No separate loss figures have been published for Devghat.'],
      sources: [SRC.wiki2026]
    },
    kathmandu: {
      dash: 'event=2024',
      title: T('Kathmandu and the Bagmati', 'काठमाडौं र बागमती'), when: T('27 to 29 September 2024', '२७ देखि २९ सेप्टेम्बर २०२४'), x: kx, y: ky,
      stats: [['life', '224', T('killed across Nepal', 'देशभर मृत्यु')], ['life', '56', T('killed in the Kathmandu Valley', 'काठमाडौं उपत्यकामा मृत्यु')],
              ['property', '5,996', T('houses destroyed, 13,049 damaged', 'घर पूर्ण क्षति, १३,०४९ आंशिक')], ['property', 'Rs 46.68 bn', T('economic loss', 'आर्थिक क्षति')]],
      notes: ['322.2 mm of rain fell in a day and the Bagmati rose 2.2 m above its danger level.',
              'More than 83% of the losses were roads, bridges and other structures.'],
      asOf: 'Kathmandu Valley deaths as of 30 September 2024. Houses and losses from the government\'s preliminary assessment, November 2024.',
      sources: [SRC.adrc, SRC.reuters, SRC.kpLoss, SRC.cnn]
    },
    tri: {
      dash: 'river=trishuli',
      title: T('Trishuli River', 'त्रिशूली नदी'), when: T('Fed by glaciers, snow and rain', 'हिमनदी, हिउँ र वर्षाले भरिने'), x: proj(27.98, 84.55)[0], y: proj(27.98, 84.55)[1],
      stats: [],
      notes: ['It starts in Tibet and enters Nepal at Rasuwagadhi. Two floods from the ice came down it in just over a year: July 2025 and August 2026.',
              'Select Rasuwa, Nuwakot, Devghat or the red diamond to see the losses at each place.'],
      sources: [SRC.dhm, SRC.bipad]
    },
    bag: {
      dash: 'river=nepal',
      title: T('Bagmati River', 'बागमती नदी'), when: T('Fed by monsoon rain', 'मनसुनी वर्षाले भरिने'), x: bx, y: by,
      stats: [],
      notes: ['It starts in the hills just above Kathmandu, so heavy rain reaches the city within hours.',
              'Select Kathmandu to see the losses from September 2024.'],
      sources: [SRC.dhm, SRC.bipad]
    }
  };

  const mapFrame = $('.map-frame');
  // Invisible, larger hit areas on top of each place (easier to tap than a 5 px dot)
  const hit = (key, x, y, r, label) =>
    `<g class="map-hit" data-place="${key}" role="button" tabindex="0" aria-label="${label}"><circle cx="${x}" cy="${y}" r="${r}"/></g>`;
  const lostLabel = name => T(`${name}: lives and property lost`, `${name}: मानवीय र भौतिक क्षति`);
  map.insertAdjacentHTML('beforeend', [
    hit('collapse', gx, gy, 30, lostLabel(T('Glacier collapse, August 2026', 'हिमनदी खस्यो, अगस्ट २०२६'))),
    hit('rasuwa', rx, ry, 30, lostLabel(T('Rasuwa', 'रसुवा'))),
    hit('nuwakot', tx, ty, 30, lostLabel(T('Nuwakot', 'नुवाकोट'))),
    hit('devghat', dx, dy, 30, lostLabel(T('Devghat', 'देवघाट'))),
    hit('kathmandu', kx, ky, 30, lostLabel(T('Kathmandu', 'काठमाडौं'))),
    hit('tri', proj(27.98, 84.55)[0] + 60, proj(27.98, 84.55)[1] - 6, 44, T('About the Trishuli River', 'त्रिशूली नदीबारे')),
    hit('bag', bx + 60, by - 6, 44, T('About the Bagmati River', 'बागमती नदीबारे'))
  ].join(''));

  const hint = document.createElement('p');
  hint.className = 'map-hint';
  hint.innerHTML = T('<strong>Select a place on the map</strong> to see the lives and property lost there, and where each number comes from.',
    '<strong>नक्सामा कुनै ठाउँ छान्नुहोस्</strong> र त्यहाँ भएको मानवीय तथा भौतिक क्षति र तथ्याङ्कको स्रोत हेर्नुहोस्।');
  mapFrame.before(hint);

  const pop = document.createElement('div');
  pop.className = 'map-pop';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-labelledby', 'map-pop-title');
  pop.hidden = true;
  mapFrame.appendChild(pop);
  let opener = null;

  const closePop = () => {
    if (pop.hidden) return;
    pop.hidden = true;
    $$('.map-hit.on').forEach(h => h.classList.remove('on'));
    if (opener) opener.focus();
  };
  const openPop = (key, trigger) => {
    const p = PLACES[key];
    opener = trigger;
    $$('.map-hit').forEach(h => h.classList.toggle('on', h === trigger));
    const lives = p.stats.filter(s => s[0] === 'life'), things = p.stats.filter(s => s[0] === 'property');
    const tiles = list => list.map(([kind, n, label]) => `<li class="pop-stat ${kind}"><b>${n}</b><span>${label}</span></li>`).join('');
    pop.innerHTML = `
      <button type="button" class="map-pop-close" aria-label="${T('Close', 'बन्द गर्नुहोस्')}">&times;</button>
      <p class="map-pop-when">${p.when}</p>
      <h3 id="map-pop-title" tabindex="-1">${p.title}</h3>
      ${lives.length ? `<p class="pop-group">${T('Lives', 'मानवीय क्षति')}</p><ul class="pop-stats">${tiles(lives)}</ul>` : ''}
      ${things.length ? `<p class="pop-group">${T('Property', 'भौतिक क्षति')}</p><ul class="pop-stats">${tiles(things)}</ul>` : ''}
      <ul class="pop-notes">${p.notes.map(n => `<li>${n}</li>`).join('')}</ul>
      ${p.asOf ? `<p class="pop-asof">${p.asOf}</p>` : ''}
      ${p.dash ? `<p class="pop-dash"><a href="${T('explore.html', 'explore-ne.html')}?${p.dash}">${p.dash.startsWith('event') ? T('Compare this flood on the dashboard', 'ड्यासबोर्डमा यो बाढी तुलना गर्नुहोस्') : T('See this river on the dashboard', 'ड्यासबोर्डमा यो नदी हेर्नुहोस्')} &rarr;</a></p>` : ''}
      <p class="pop-group">${T('Sources', 'स्रोत')}</p>
      <ul class="pop-sources">${p.sources.map(([name, url]) => `<li><a href="${url}" target="_blank" rel="noopener">${name}</a></li>`).join('')}</ul>`;
    // Place the panel beside the point; on phones CSS turns it into a sheet at the bottom
    const left = p.x / 1000 * 100, top = p.y / 700 * 100;
    const onRight = left < 55;
    pop.style.left = onRight ? `calc(${left}% + 22px)` : 'auto';
    pop.style.right = onRight ? 'auto' : `calc(${100 - left}% + 22px)`;
    pop.style.top = `clamp(0.75rem, calc(${top}% - 6rem), calc(100% - 0.75rem - var(--pop-h, 20rem)))`;
    pop.hidden = false;
    pop.style.setProperty('--pop-h', `${pop.offsetHeight}px`);
    pop.querySelector('.map-pop-close').addEventListener('click', closePop);
    gsap.fromTo(pop, { opacity: 0, y: reduced ? 0 : 10 }, { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out' });
    $('#map-pop-title').focus({ preventScroll: true });
  };
  $$('.map-hit').forEach(h => {
    h.addEventListener('click', e => { e.stopPropagation(); openPop(h.dataset.place, h); });
    h.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPop(h.dataset.place, h); }
    });
  });
  pop.addEventListener('click', e => e.stopPropagation());
  document.addEventListener('click', closePop);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closePop(); });

  /* ---------- Part 3: follow a river downhill (full-screen scroll scene) ---------- */
  // The stage pins for a few screens of scrolling. A "camera" moves down one river, from the
  // glacier to the valley, and each text card plays its own part of the drawing:
  // 0 snow and ice, 1 glacier shrinking, 2 lake grows and bursts, 3 places downstream, 4 monsoon flood.
  // With reduced motion the scene is not pinned: it shows the whole valley with every label,
  // and the five cards sit underneath as normal text.
  const jStage = $('.journey-split');
  const prof = $('#profile-svg');
  prof.setAttribute('viewBox', '0 0 1600 900');
  prof.setAttribute('preserveAspectRatio', 'xMidYMid slice');

  // Scene look (7 Dec 2026): natural colours, so the valley reads as a real Himalayan place.
  // Far snow peaks fade into haze, the hillside has forest and rice terraces, the glacier has
  // crevasses and the lake is glacial turquoise. Floodwater is muddy brown, as real floods are.
  // The site's palette stays for meaning: blue water, red badge edge, prayer-flag colours.
  const C = { navy: '#0B2540', muted: '#45607A', line: '#C5DCE8', blue: '#2C7DB8', snow: '#F7FBFF',
    pine: '#2F5A33', pine2: '#41703B', wall: '#F1E8D6', roof: '#B5462F', tin: '#5B7FA6',
    mud: '#7A5A3A', red: '#FF0000' };
  const STOPS = [ // camera focus (fx, fy) and zoom for each card
    { fx: 255, fy: 120, s: 2.3 },
    { fx: 335, fy: 205, s: 2.0 },
    { fx: 450, fy: 300, s: 1.75 },
    { fx: 1170, fy: 640, s: 1.7 },
    { fx: 820, fy: 470, s: 1.12 }
  ];
  const lab = (i, x, y, text, s, anchor = 'start') =>
    `<text class="j-lab" data-stop="${i}" x="${x}" y="${y}" text-anchor="${anchor}" font-size="${(30 / s).toFixed(1)}" stroke-width="${(6 / s).toFixed(1)}">${text}</text>`;

  // Repeatable "random" numbers, so the drawing is the same on every visit
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // The hillside's outline, left to right; surf(x) gives its height at any x
  const SURF = [[-400, 330], [0, 250], [140, 150], [250, 62], [330, 138], [400, 210], [470, 298], [560, 360],
    [700, 430], [860, 508], [1020, 578], [1180, 648], [1340, 706], [1480, 752], [2000, 800]];
  const surf = x => {
    for (let i = 1; i < SURF.length; i++) {
      const [x0, y0] = SURF[i - 1], [x1, y1] = SURF[i];
      if (x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
    }
    return 800;
  };
  const LAND = 'M' + SURF.map(p => p.join(',')).join(' L') + ' L2000,1300 L-400,1300 Z';
  // A jagged mountain range for the background
  const ridge = (base, amp, step, s) => {
    seed = s;
    let d = `M-500,${base}`;
    for (let x = -500, k = 0; x <= 2100; x += step, k++) {
      const y = base - amp * (0.3 + 0.7 * rnd()) * (k % 2 ? 0.5 : 1);
      d += ` L${x},${y.toFixed(0)}`;
    }
    return d + ' L2100,1400 L-500,1400 Z';
  };
  const R3 = ridge(330, 230, 70, 11), R2 = ridge(430, 130, 55, 23), R1 = ridge(530, 70, 45, 37);

  // Rice terraces: curved lines that follow the hillside
  let terraces = '';
  for (let k = 0; k < 16; k++) {
    let d = '';
    for (let x = 470; x <= 2000; x += 40) d += `${x === 470 ? 'M' : 'L'}${x},${(surf(x) + 70 + k * 22 + Math.sin(x / 70 + k) * 3).toFixed(0)} `;
    terraces += `<path d="${d}"/>`;
  }
  // Pine forest, drawn back to front
  const pine = (x, y, h, c) => `<path d="M${x.toFixed(0)},${(y - h).toFixed(0)} l${(h * 0.34).toFixed(1)},${(h * 0.62).toFixed(1)} l${(-h * 0.12).toFixed(1)},0 l${(h * 0.2).toFixed(1)},${(h * 0.38).toFixed(1)} l${(-h * 0.84).toFixed(1)},0 l${(h * 0.2).toFixed(1)},${(-h * 0.38).toFixed(1)} l${(-h * 0.12).toFixed(1)},0 Z" fill="${c}"/>`;
  seed = 42;
  const treeList = [];
  for (let i = 0; i < 85; i++) {
    const x = 140 + rnd() * 1450, y = surf(x) + 38 + rnd() * 340, h = 13 + rnd() * 15, c = rnd() < 0.5 ? C.pine : C.pine2;
    if (x < 540 && y < surf(x) + 120) continue;                 // keep clear of the glacier and lake
    if (x > 880 && x < 1420 && y < surf(x) + 70) continue;      // keep clear of the village and dam
    treeList.push([y, pine(x, y, h, c)]);
  }
  const trees = treeList.sort((a, b) => a[0] - b[0]).map(t => t[1]).join('');
  // Loose rock (moraine) around the glacier's snout
  seed = 5;
  let moraine = '';
  for (let i = 0; i < 40; i++) moraine += `<circle cx="${(380 + rnd() * 110).toFixed(0)}" cy="${(262 + rnd() * 50).toFixed(0)}" r="${(1.5 + rnd() * 2.5).toFixed(1)}"/>`;
  // Nepali village houses: cream walls, red clay or blue tin roofs, some two storeys
  const house = (x, y, i) => {
    const tall = i % 3 === 0, h = tall ? 24 : 16, roof = i % 2 ? C.tin : C.roof;
    return `<g class="j-house"><rect x="${x}" y="${y - h}" width="22" height="${h}" fill="${C.wall}" stroke="#8C7B6B" stroke-width="1"/>`
      + `<rect x="${x + 4}" y="${y - h + 5}" width="4" height="4" fill="#5A4636"/><rect x="${x + 13}" y="${y - h + 5}" width="4" height="4" fill="#5A4636"/>`
      + `<path d="M${x - 3},${y - h} L${x + 11},${y - h - 11} L${x + 25},${y - h} Z" fill="${roof}"/></g>`;
  };
  const flagColours = ['#0000FF', '#FFFFFF', '#FF0000', '#00FF00', '#FFFF00']; // real prayer-flag order: sky, air, fire, water, earth
  const flags = Array.from({ length: 10 }, (_, i) => {
    const x = 906 + i * 10.5, y = 506 + i * 1.6 + Math.sin(i / 3) * 3;
    return `<path d="M${x.toFixed(1)},${y.toFixed(1)} l7,0 l-3.5,8 Z" fill="${flagColours[i % 5]}" stroke="rgba(0,0,0,0.25)" stroke-width="0.4"/>`;
  }).join('');
  const rain = Array.from({ length: 46 }, (_, i) => {
    const x = 640 + i * 9 + (i % 4) * 3, y = 375 + (i % 5) * 14;
    return `<line x1="${x}" y1="${y}" x2="${x - 9}" y2="${y + 36}"/>`;
  }).join('');
  seed = 9;
  const sparks = Array.from({ length: 9 }, () => `<circle class="j-spark" cx="${(170 + rnd() * 150).toFixed(0)}" cy="${(80 + rnd() * 70).toFixed(0)}" r="1.6" fill="#FFFFFF"/>`).join('');
  const RIVER = 'M425,286 C470,318 520,350 580,372 S700,430 780,470 S940,545 1040,590 S1220,665 1320,705 S1500,770 1700,815';

  prof.innerHTML = `
    <defs>
      <linearGradient id="j-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E9BD1"/><stop offset="0.55" stop-color="#B9D6EA"/><stop offset="1" stop-color="#F3E7D3"/></linearGradient>
      <radialGradient id="j-sun"><stop offset="0" stop-color="#FFF8DC"/><stop offset="0.25" stop-color="#FFF1B8" stop-opacity="0.9"/><stop offset="1" stop-color="#FFF1B8" stop-opacity="0"/></radialGradient>
      <linearGradient id="j-land" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="#8E8276"/><stop offset="0.22" stop-color="#7F8A5C"/><stop offset="0.5" stop-color="#5F7F3E"/><stop offset="1" stop-color="#46672F"/></linearGradient>
      <linearGradient id="j-ice" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.6" stop-color="#D6ECF8"/><stop offset="1" stop-color="#9CC9E3"/></linearGradient>
      <linearGradient id="j-lakeg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#55C6D6"/><stop offset="1" stop-color="#1E7F9C"/></linearGradient>
      <linearGradient id="j-riverg" gradientUnits="userSpaceOnUse" x1="425" y1="286" x2="1700" y2="815"><stop offset="0" stop-color="#8FD3EE"/><stop offset="1" stop-color="#1E5F8C"/></linearGradient>
      <clipPath id="j-landclip"><path d="${LAND}"/></clipPath>
      <clipPath id="j-r3c"><path d="${R3}"/></clipPath>
      <clipPath id="j-r2c"><path d="${R2}"/></clipPath>
      <radialGradient id="j-cloudg"><stop offset="0.35" stop-color="#FFFFFF" stop-opacity="0.9"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>
      <radialGradient id="j-stormg"><stop offset="0.45" stop-color="#4A555F"/><stop offset="1" stop-color="#4A555F" stop-opacity="0"/></radialGradient>
    </defs>
    <rect x="-2000" y="-2000" width="6000" height="6000" fill="url(#j-sky)"/>
    <g id="j-far">
      <circle cx="1330" cy="150" r="130" fill="url(#j-sun)"/>
      <g>
        <path d="${R3}" fill="#A9BED2"/>
        <rect x="-500" y="-200" width="2600" height="440" fill="${C.snow}" clip-path="url(#j-r3c)" opacity="0.92"/>
        <path d="${R2}" fill="#8EA6BA"/>
        <rect x="-500" y="-200" width="2600" height="550" fill="${C.snow}" clip-path="url(#j-r2c)" opacity="0.8"/>
        <path d="${R1}" fill="#75916F"/>
      </g>
      <g class="j-cloud" fill="url(#j-cloudg)"><ellipse cx="200" cy="230" rx="120" ry="22"/><ellipse cx="760" cy="180" rx="160" ry="26"/><ellipse cx="1480" cy="260" rx="140" ry="22"/></g>
      <g class="j-birds" fill="none" stroke="#33414D" stroke-width="2" stroke-linecap="round"><path d="M200,120 q6,-6 12,0 q6,-6 12,0"/><path d="M232,104 q5,-5 10,0 q5,-5 10,0"/><path d="M180,98 q4,-4 8,0 q4,-4 8,0"/></g>
    </g>
    <g id="j-world">
      <path d="${LAND}" fill="url(#j-land)"/>
      <g clip-path="url(#j-landclip)">
        <g fill="none" stroke="#B7C579" stroke-width="2.5" opacity="0.55">${terraces}</g>
        <path d="M60,240 L150,175 M100,262 L190,200 M150,170 L215,120 M330,150 L380,205 M300,175 L350,232" stroke="#6E6258" stroke-width="2" opacity="0.5"/>
        <path d="M700,900 C900,820 1100,760 1340,740 S1700,800 2000,820 L2000,1300 L600,1300 Z" fill="#6E9A3E" opacity="0.45"/>
      </g>
      ${trees}
      <path d="M140,150 L250,62 L330,138 L305,150 L282,132 L258,160 L232,136 L202,166 L172,150 Z" fill="${C.snow}" stroke="#C9DDEA" stroke-width="1.5"/>
      ${sparks}
      <g fill="#9A9086">${moraine}</g>
      <path id="j-old-ice" d="M250,110 C300,200 380,280 470,330 L505,312 C412,250 322,168 268,104 Z" fill="none" stroke="${C.muted}" stroke-width="2.5" stroke-dasharray="7 6" opacity="0"/>
      <g id="j-glacier">
        <path d="M250,110 C282,170 330,225 395,282 L430,272 C362,212 304,150 268,104 Z" fill="url(#j-ice)" stroke="#B9D7EA" stroke-width="2"/>
        <path d="M282,150 l16,6 M296,174 l20,6 M316,198 l22,6 M340,226 l20,7 M362,250 l18,6" stroke="#86B4D2" stroke-width="2" stroke-linecap="round"/>
      </g>
      <ellipse id="j-lake" cx="430" cy="290" rx="24" ry="8" fill="url(#j-lakeg)" stroke="#16627A" stroke-width="1.5"/>
      <path id="j-flood" d="${RIVER}" fill="none" stroke="${C.mud}" stroke-width="60" stroke-linecap="round" opacity="0"/>
      <path id="j-river" d="${RIVER}" fill="none" stroke="url(#j-riverg)" stroke-width="7" stroke-linecap="round"/>
      <path id="j-flowhi" class="j-flowhi" d="${RIVER}" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0"/>
      <path id="j-surge" d="${RIVER}" fill="none" stroke="${C.mud}" stroke-width="10" stroke-linecap="round" opacity="0"/>
      <g id="j-town">
        <g class="j-flags"><path d="M904,522 L904,500 M1012,532 L1012,512" stroke="#6B5A48" stroke-width="2"/><path d="M904,504 Q958,522 1012,514" fill="none" stroke="#6B5A48" stroke-width="0.8"/>${flags}</g>
        ${[[930, 540], [958, 549], [986, 557], [1070, 584], [1098, 593], [1128, 603]].map(([x, y], i) => house(x, y, i)).join('')}
        <path d="M1182,650 L1182,622 M1258,662 L1258,632" stroke="#4A4F55" stroke-width="3"/>
        <path id="j-bridge" d="M1176,651 L1262,663 M1182,623 Q1220,656 1258,633" fill="none" stroke="#3A3F45" stroke-width="2.5" stroke-linecap="round"/>
        <g id="j-dam">
          <path d="M1318,690 L1342,690 L1350,724 L1312,724 Z" fill="#B9B4AC" stroke="#7D776F"/>
          <path d="M1346,700 L1372,712" stroke="#7D776F" stroke-width="3"/>
          <rect x="1370" y="700" width="30" height="18" fill="#D8D2C6" stroke="#7D776F"/><path d="M1368,700 L1385,692 L1402,700 Z" fill="${C.tin}"/>
          <path d="M1410,718 L1418,672 L1426,718 M1412,700 L1424,700 M1414,688 L1422,688" fill="none" stroke="#5A5F66" stroke-width="1.5"/>
        </g>
        <g id="j-farms"><rect x="1430" y="790" width="150" height="9" rx="2" fill="#9CC45A"/><rect x="1440" y="806" width="150" height="9" rx="2" fill="#C9C35C"/><rect x="1450" y="822" width="150" height="9" rx="2" fill="#8DBA4E"/></g>
      </g>
      <g id="j-storm" opacity="0">
        <g fill="url(#j-stormg)"><ellipse cx="760" cy="345" rx="115" ry="50"/><ellipse cx="850" cy="322" rx="105" ry="60"/><ellipse cx="940" cy="348" rx="100" ry="46"/><ellipse cx="1020" cy="340" rx="80" ry="38"/><ellipse cx="880" cy="364" rx="160" ry="30"/></g>
        <path class="j-bolt" d="M872,370 L858,402 L870,402 L852,442 L884,396 L872,396 L886,370 Z" fill="#FFF6B0"/>
        <g class="j-rain" stroke="#8FA7BB" stroke-width="2.5" stroke-linecap="round">${rain}</g>
      </g>
      <g id="j-badge" opacity="0">
        <rect x="300" y="122" width="150" height="58" rx="12" fill="#FFFFFF" stroke="${C.red}" stroke-width="2"/>
        <text x="375" y="153" text-anchor="middle" font-size="22" font-weight="700" fill="${C.navy}"><tspan id="j-count">0</tspan>% faster</text>
        <text x="375" y="170" text-anchor="middle" font-size="11" fill="${C.muted}">${T('ice loss, 2011 to 2020', 'हिउँ घटेको, २०११–२०२०')}</text>
      </g>
      ${lab(0, 250, 40, T('Snow and ice', 'हिउँ र बरफ'), STOPS[0].s, 'middle')}
      ${lab(1, 300, 322, T('Glacier shrinking', 'हिमनदी खुम्चिँदै'), STOPS[1].s)}
      ${lab(1, 300, 338, T('dashed line: where the ice once reached', 'धर्का: पहिले हिउँ पुग्ने ठाउँ'), STOPS[1].s * 1.6)}
      ${lab(2, 470, 330, T('Glacial lake', 'हिमताल'), STOPS[2].s)}
      ${lab(3, 1150, 530, T('Villages, bridges, hydropower, farms', 'गाउँ, पुल, जलविद्युत्, खेत'), STOPS[3].s, 'middle')}
      ${lab(4, 880, 280, T('Monsoon rain', 'मनसुनी वर्षा'), STOPS[4].s, 'middle')}
    </g>`;

  const world = $('#j-world'), far = $('#j-far'), river = $('#j-river'), surge = $('#j-surge');
  const jSteps = $$('.journey-step');
  const rLen = river.getTotalLength();
  const bLen = $('#j-bridge').getTotalLength();
  gsap.set(river, { strokeDasharray: rLen, strokeDashoffset: rLen * 0.92 });
  gsap.set(surge, { strokeDasharray: `140 ${rLen}`, strokeDashoffset: 0 });
  gsap.set('#j-bridge', { strokeDasharray: bLen, strokeDashoffset: bLen });
  gsap.set('#j-glacier', { transformOrigin: '0% 0%' });
  gsap.set('.j-house, #j-dam', { transformOrigin: '50% 100%', scale: 0 });
  gsap.set('#j-farms rect', { transformOrigin: '0% 50%', scaleX: 0 });
  gsap.set('#j-storm', { x: 500 });

  // Where the focused feature lands on screen: the right half on desktop (the card sits on
  // the left), the upper middle on phones (the card sits at the bottom).
  const small = () => window.matchMedia('(max-width: 899px)').matches;
  const cam = i => {
    const { fx, fy, s } = STOPS[i];
    const tx = (small() ? 800 : 1020) - fx * s, ty = (small() ? 360 : 460) - fy * s;
    return { x: tx, y: ty, scale: s };
  };
  // The camera is a plain object; every change is written straight to the SVG transform
  const view = { x: 0, y: 0, scale: 1 };
  const paint = () => {
    world.setAttribute('transform', `translate(${view.x} ${view.y}) scale(${view.scale})`);
    far.setAttribute('transform', `translate(${view.x * 0.35} ${view.y * 0.35}) scale(${1 + (view.scale - 1) * 0.35})`);
  };
  const count = { v: 0 };
  const countEl = $('#j-count');

  // Builds the scene's timeline. Each card owns one second of it, so time 2.4 means "card 2".
  const buildScene = withCards => {
    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' }, paused: true });
    tl.set(view, { x: () => cam(0).x, y: () => cam(0).y, scale: () => cam(0).scale, onUpdate: paint }, 0)
      .set('.j-lab', { autoAlpha: 0 }, 0)
      .set('.j-lab[data-stop="0"]', { autoAlpha: 1 }, 0)
      .to(river, { strokeDashoffset: rLen * 0.86, duration: 0.6 }, 0.1);
    if (withCards) tl.set(jSteps, { autoAlpha: 0, y: 0 }, 0).set(jSteps[0], { autoAlpha: 1 }, 0);

    for (let i = 1; i < STOPS.length; i++) {
      const at = i - 0.4;
      tl.to(view, { x: () => cam(i).x, y: () => cam(i).y, scale: () => cam(i).scale, duration: 0.6, onUpdate: paint }, at)
        .to(`.j-lab[data-stop="${i - 1}"]`, { autoAlpha: 0, duration: 0.2 }, at)
        .to(`.j-lab[data-stop="${i}"]`, { autoAlpha: 1, duration: 0.25 }, i);
      if (withCards) {
        tl.to(jSteps[i - 1], { autoAlpha: 0, y: -30, duration: 0.25 }, at)
          .fromTo(jSteps[i], { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: 'power2.out' }, i - 0.05);
      }
    }
    // 1: the glacier pulls back, its old reach stays as a dashed outline, the 65% counter runs
    tl.to('#j-glacier', { scale: 0.62, duration: 0.6 }, 1.05)
      .to('#j-old-ice', { opacity: 1, duration: 0.3 }, 1.05)
      .to(river, { strokeDashoffset: rLen * 0.78, duration: 0.5 }, 1.1)
      .to('#j-badge', { opacity: 1, duration: 0.2 }, 1.2)
      .to(count, { v: 65, duration: 0.5, ease: 'none', onUpdate: () => { countEl.textContent = Math.round(count.v); } }, 1.25)
      .to('#j-badge', { opacity: 0, duration: 0.2 }, 1.65);
    // 2: the lake fills, then the barrier gives way and a surge runs the whole river
    tl.to('#j-lake', { attr: { rx: 62, ry: 18 }, duration: 0.4 }, 2.05)
      .to('#j-lake', { x: -2, duration: 0.04, repeat: 5, yoyo: true, ease: 'none' }, 2.45)
      .to('#j-lake', { attr: { rx: 30, ry: 9 }, duration: 0.3 }, 2.62)
      .to(surge, { opacity: 1, duration: 0.05 }, 2.6)
      .to(river, { strokeDashoffset: 0, duration: 0.6, ease: 'power1.in' }, 2.6)
      .to(surge, { strokeDashoffset: -rLen, duration: 0.75, ease: 'power1.in' }, 2.6)
      .to(surge, { opacity: 0, duration: 0.05 }, 3.3)
      .to('#j-flowhi', { opacity: 0.55, duration: 0.4 }, 3.0); // the river shimmers once it is drawn
    // 3: the places in the river's path appear
    tl.to('.j-house', { scale: 1, duration: 0.3, stagger: 0.05, ease: 'back.out(2)' }, 3.05)
      .to('#j-bridge', { strokeDashoffset: 0, duration: 0.3 }, 3.25)
      .to('#j-dam', { scale: 1, duration: 0.3, ease: 'back.out(2)' }, 3.35)
      .to('#j-farms rect', { scaleX: 1, duration: 0.3, stagger: 0.06 }, 3.4);
    // 4: monsoon cloud rolls in, rain falls, the river swells over its banks
    tl.to('#j-storm', { x: 0, opacity: 1, duration: 0.45, ease: 'power2.out' }, 3.7)
      .to(river, { attr: { 'stroke-width': 16 }, duration: 0.5 }, 4.1)
      .to('#j-flood', { opacity: 0.22, duration: 0.5 }, 4.15)
      .to({}, { duration: 0.5 }, 4.6); // a short hold before the page moves on
    return tl;
  };

  if (!reduced) {
    $('.journey').classList.add('is-pinned');
    const names = [T('Source', 'मुहान'), T('Glacier', 'हिमनदी'), T('Lake', 'ताल'), T('Downstream', 'तल्लो भाग'), T('Monsoon', 'मनसुन')];
    const dots = document.createElement('nav');
    dots.className = 'journey-progress';
    dots.setAttribute('aria-label', T('Jump to a step', 'चरणमा जानुहोस्'));
    dots.innerHTML = names.map((n, i) => `<button type="button" data-step="${i}">${n}</button>`).join('');
    jStage.appendChild(dots);
    const dotItems = Array.from(dots.children);
    const tl = buildScene(true);
    let last = -1;
    const mark = () => {
      const i = Math.max(0, Math.min(4, Math.floor(tl.time() + 0.15)));
      if (i === last) return;
      last = i;
      dotItems.forEach((d, k) => { d.classList.toggle('active', k === i); d.setAttribute('aria-current', k === i ? 'step' : 'false'); });
      jSteps.forEach((s, k) => s.classList.toggle('active', k === i));
    };
    tl.eventCallback('onUpdate', mark);
    mark();
    const jST = ScrollTrigger.create({
      trigger: jStage, start: 'top top', end: () => '+=' + Math.round(window.innerHeight * 5),
      pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true, animation: tl,
      onToggle: self => jStage.classList.toggle('is-live', self.isActive) // clouds, birds and water move only while pinned
    });
    // Each step name is a button: it scrolls to the point where that card is fully shown
    dotItems.forEach((d, i) => d.addEventListener('click', () => {
      const t = i === 0 ? 0.05 : i + 0.3;
      const y = jST.start + (jST.end - jST.start) * Math.min(1, t / tl.duration());
      if (window.__lenis) window.__lenis.scrollTo(y, { duration: 1.2 });
      else window.scrollTo({ top: y, behavior: 'smooth' });
    }));
  } else {
    // Still picture: the whole valley with every part drawn and every label shown
    const tl = buildScene(false);
    tl.progress(1);
    gsap.set('.j-lab', { autoAlpha: 1 });
    Object.assign(view, { x: 0, y: 0, scale: 1 });
    paint();
    jSteps.forEach(s => s.classList.add('active'));
  }

  /* ---------- Part 4b. The first days: storyboard frames slide sideways ---------- */
  // On wide screens the section pins and the five frames move left as you scroll down.
  // On phones the frames are a swipeable row (CSS scroll-snap) and simply fade in.
  const sb = $('.storyboard');
  if (sb && !reduced) {
    const sbTrack = $('.sb-track'), sbView = $('.sb-viewport'), sbBar = $('.sb-progress span');
    const sbFrames = $$('.sb-frame');
    const mm = gsap.matchMedia();
    mm.add('(min-width: 900px)', () => {
      sb.classList.add('is-pinned');
      // How far the row must move so the last frame ends at the same gap as the first one starts
      const dist = () => {
        const cs = getComputedStyle(sbView);
        const inner = sbView.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        return Math.max(0, sbTrack.scrollWidth - inner);
      };
      gsap.to(sbTrack, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
          trigger: sb, start: 'top top', end: () => '+=' + Math.round(dist() * 1.1),
          pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true,
          onUpdate: self => { sbBar.style.transform = `scaleX(${self.progress})`; }
        }
      });
      gsap.from(sbFrames, {
        opacity: 0, y: 40, duration: 0.7, stagger: 0.12, ease: 'power2.out',
        scrollTrigger: { trigger: sb, start: 'top 70%', once: true }
      });
      return () => sb.classList.remove('is-pinned');
    });
    mm.add('(max-width: 899px)', () => {
      sbFrames.forEach(f => gsap.from(f.querySelectorAll('.sb-stat, .sb-body'), {
        opacity: 0, y: 24, duration: 0.6, stagger: 0.1, ease: 'power2.out',
        scrollTrigger: { trigger: sb, start: 'top 70%', once: true }
      }));
    });
  }

  /* ---------- 7. Laptop: one sentence at a time, chart builds with scroll ---------- */
  const chart = $('#laptop-chart');
  const flow = [150, 148, 146, 140, 128, 110, 86, 62, 48, 52, 70, 96]; // y values: lower = higher flow
  const xs = flow.map((_, i) => 30 + i * 32);
  const linePath = flow.map((y, i) => `${i ? 'L' : 'M'}${xs[i]},${y}`).join(' ');
  chart.innerHTML = `
    <text x="16" y="22" fill="#D9D9D9" font-size="11" font-family="IBM Plex Sans, sans-serif">${T('River flow forecast (demonstration)', 'नदी बहावको पूर्वानुमान (प्रदर्शन)')}</text>
    <line x1="24" y1="190" x2="390" y2="190" stroke="#4D4D4D"/>
    <g id="c-rain">${[0, 1, 2, 3, 4].map(i => `<rect x="${34 + i * 32}" y="${150 - i * 14}" width="14" height="${40 + i * 14}" fill="#4D4D4D" opacity="0.8"/>`).join('')}</g>
    <g id="c-gauges">${[0, 1, 2, 3, 4].map(i => `<circle cx="${41 + i * 32}" cy="${144 - i * 14}" r="3" fill="#FFFFFF"/>`).join('')}</g>
    <line id="c-threshold" x1="24" y1="75" x2="390" y2="75" stroke="#0000FF" stroke-width="1.5" stroke-dasharray="6 5"/>
    <text id="c-threshold-label" x="28" y="68" fill="#0000FF" font-size="10" font-family="IBM Plex Sans, sans-serif">${T('rarely reached', 'विरलै पुगिने')}</text>
    <path id="c-line" d="${linePath}" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linejoin="round"/>
    <g id="c-alert"><rect x="266" y="150" width="118" height="26" rx="13" fill="#FFFF00"/><text x="325" y="167" text-anchor="middle" fill="#000000" font-size="11" font-weight="600" font-family="IBM Plex Sans, sans-serif">${T('Alert sent', 'चेतावनी पठाइयो')}</text></g>`;

  const line = $('#c-line');
  const len = line.getTotalLength();
  line.style.strokeDasharray = len;
  const sentences = $$('#sentences li');
  const parts = {
    rain: $('#c-rain'), gauges: $('#c-gauges'), threshold: $('#c-threshold'),
    thresholdLabel: $('#c-threshold-label'), alert: $('#c-alert')
  };

  // Step counter and progress bar under the laptop
  const sentList = $('#sentences');
  const counter = document.createElement('div');
  counter.className = 'step-count';
  counter.setAttribute('aria-hidden', 'true');
  counter.innerHTML = `<span class="sc-num">01</span><span class="sc-bar">${sentences.map(() => '<i></i>').join('')}</span><span class="sc-of">/ ${String(sentences.length).padStart(2, '0')}</span>`;
  sentList.parentNode.insertBefore(counter, sentList);
  const ticks = [...counter.querySelectorAll('.sc-bar i')];

  function setStory(p) {
    const n = sentences.length;
    const step = Math.min(n - 1, Math.floor(p * n));
    const local = Math.min(1, (p * n) - step); // progress within the current step
    sentences.forEach((li, i) => {
      li.classList.toggle('active', i === step);
      li.classList.toggle('past', i < step);
    });
    parts.rain.style.opacity = step === 0 ? local : 1;
    parts.gauges.style.opacity = step < 1 ? 0 : 1;
    line.style.strokeDashoffset = step < 2 ? len : step === 2 ? len * (1 - local) : 0;
    parts.threshold.style.opacity = parts.thresholdLabel.style.opacity = step < 3 ? 0 : 1;
    parts.alert.style.opacity = step < 4 ? 0 : 1;
    counter.querySelector('.sc-num').textContent = String(step + 1).padStart(2, '0');
    ticks.forEach((t, i) => t.style.setProperty('--fill', i < step ? 1 : i === step ? local : 0));
  }
  setStory(0);
  ScrollTrigger.create({
    trigger: '#laptop-track', start: 'top top', end: 'bottom bottom',
    scrub: true, onUpdate: self => setStory(self.progress)
  });

  /* ---------- Part 4: the morning of 26 August 2026 ---------- */
  // Each time (08:37, 09:00, 09:10, 09:15) lights up as it reaches the middle of the screen.
  $$('.clock-step').forEach(step => {
    ScrollTrigger.create({ trigger: step, start: 'top 65%', end: 'bottom 35%', toggleClass: 'active' });
  });

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
