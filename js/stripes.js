/* stripes.js: "A century in a hundred stripes" (index.html, section 2).
   Draws one coloured stripe per year of global temperature on a <canvas>,
   in the style of Ed Hawkins' warming stripes. As the reader scrolls, the
   stripes appear one year at a time and the year, temperature and caption update.

   Data: data/temperature.json, made from NASA GISTEMP v4 (see the "baseline" note in that file).
   Every caption is calculated from the data, so nothing here is typed in by hand. */
(function () {
  const canvas = document.getElementById('stripes-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const NE = document.documentElement.lang === 'ne'; // Nepali page (index-ne.html)
  const els = {
    year: document.getElementById('stripes-year'),
    value: document.getElementById('stripes-value'),
    caption: document.getElementById('stripes-caption'),
    toggle: document.getElementById('stripes-toggle'),
    tableWrap: document.getElementById('stripes-table-wrap'),
    tbody: document.getElementById('stripes-tbody'),
  };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Blue-to-red palette (ColorBrewer RdBu, the same family the original stripes use).
  const PALETTE = ['#08306b', '#08519c', '#2171b5', '#4292c6', '#6baed6', '#9ecae1', '#c6dbef', '#deebf7',
                   '#fee0d2', '#fcbba1', '#fc9272', '#fb6a4a', '#ef3b2c', '#cb181d', '#a50f15', '#67000d'];

  let years = [];      // [{ year, anomaly }]
  let centre = 0;      // the temperature drawn as the boundary between blue and red
  let shown = 1;       // how many stripes are currently drawn

  // Formats a temperature with a sign, e.g. +0.42 °C. Rounding happens first, so a tiny
  // negative like -0.002 shows as +0.00 °C rather than "−0.00 °C".
  const fmt = (v) => {
    const r = Math.round(v * 100) / 100 + 0; // "+ 0" turns -0 into 0
    return `${r >= 0 ? '+' : '−'}${Math.abs(r).toFixed(2)} °C`;
  };
  const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;

  // Picks a palette colour for a temperature: centre is white-ish, ±0.75 °C reaches the darkest blue or red.
  function colourFor(anomaly) {
    const t = Math.max(-1, Math.min(1, (anomaly - centre) / 0.75));   // -1 (cold) … 1 (hot)
    const i = Math.round(((t + 1) / 2) * (PALETTE.length - 1));
    return PALETTE[i];
  }

  // Matches the canvas's pixel size to its size on screen, so stripes stay crisp on any display.
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const box = canvas.getBoundingClientRect();
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(shown);
  }

  // Draws the first n stripes; the rest of the strip stays empty.
  function draw(n) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);
    const stripe = w / years.length;
    for (let i = 0; i < n && i < years.length; i++) {
      ctx.fillStyle = colourFor(years[i].anomaly);
      // +1 px overlap hides hairline gaps between stripes
      ctx.fillRect(Math.floor(i * stripe), 0, Math.ceil(stripe) + 1, h);
    }
  }

  // Builds the caption for a year from its decade's average, plus a closing line for the last decade.
  function captionFor(index) {
    const y = years[index].year;
    const decade = Math.floor(y / 10) * 10;
    const inDecade = years.filter((d) => d.year >= decade && d.year <= Math.min(y, decade + 9));
    const avg = mean(inDecade.map((d) => d.anomaly));
    let text = NE
      ? `<strong>${decade} को दशक:</strong> यस दशकमा अहिलेसम्म औसत ${fmt(avg)}, १८८०–१९०० को तुलनामा।`
      : `<strong>${decade}s:</strong> so far this decade, on average ${fmt(avg)} compared with 1880–1900.`;
    if (Math.abs(avg) < 0.1) text += NE ? ' १८०० को दशकको अन्त्यजस्तै।' : ' About the same as the late 1800s.';
    if (index === years.length - 1) {
      const hottest = years.reduce((a, b) => (b.anomaly > a.anomaly ? b : a));
      text += NE
        ? ` यो रेकर्डको सबैभन्दा तातो वर्ष <strong>${hottest.year} (${fmt(hottest.anomaly)})</strong> हो।`
        : ` The warmest year in this record is <strong>${hottest.year} (${fmt(hottest.anomaly)})</strong>.`;
      // The earliest year after which every year is at least 1 °C warmer than 1880–1900.
      let since = null;
      for (let i = years.length - 1; i >= 0 && years[i].anomaly >= 1; i--) since = years[i].year;
      if (since && since < y) text += NE ? ` सन् ${since} यता हरेक वर्ष कम्तीमा १ °C बढी तातो छ।` : ` Every year since ${since} has been at least 1 °C warmer.`;
    }
    return text;
  }

  // Shows year number `index` in the readout and draws the stripes up to it.
  function show(index) {
    index = Math.max(0, Math.min(years.length - 1, index));
    if (index + 1 === shown && els.year.textContent === String(years[index].year)) return;
    shown = index + 1;
    draw(shown);
    els.year.textContent = years[index].year;
    els.value.textContent = fmt(years[index].anomaly);
    els.caption.innerHTML = captionFor(index);
  }

  // Fills the accessible table version of the chart: one row per decade,
  // with the decade's average and its warmest year.
  function fillTable() {
    const decades = new Map();
    years.forEach((d) => {
      const dec = Math.floor(d.year / 10) * 10;
      if (!decades.has(dec)) decades.set(dec, []);
      decades.get(dec).push(d);
    });
    els.tbody.innerHTML = [...decades].map(([dec, list]) => {
      const warmest = list.reduce((a, b) => (b.anomaly > a.anomaly ? b : a));
      const note = list.length < 10 ? ` (${list[0].year}–${list[list.length - 1].year})` : '';
      return `<tr><td>${dec}${NE ? ' को दशक' : 's'}${note}</td><td>${fmt(mean(list.map((d) => d.anomaly)))}</td><td>${warmest.year} (${fmt(warmest.anomaly)})</td></tr>`;
    }).join('');
  }

  // "Show the data as a table" button.
  els.toggle.addEventListener('click', () => {
    const open = els.tableWrap.hidden;
    els.tableWrap.hidden = !open;
    els.toggle.setAttribute('aria-expanded', String(open));
    els.toggle.querySelector('.lbl').textContent = NE
      ? (open ? 'तथ्याङ्क लुकाउनुहोस्' : 'दशकअनुसार तथ्याङ्क हेर्नुहोस्')
      : (open ? 'Hide the data' : 'Show the data by decade');
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  });

  // Scroll animation: pin the section and move through the years as the reader scrolls.
  function animate() {
    if (reduced || !window.gsap || !window.ScrollTrigger) {
      show(years.length - 1); // no animation: show the whole century at once
      return;
    }
    show(0);
    ScrollTrigger.create({
      trigger: '.stripes-pin',
      start: 'top top',
      end: '+=180%',
      pin: true,
      scrub: true,
      // This pin is created after story.js has set up the sections below it (the data loads first).
      // A higher priority makes GSAP measure it first, so every later animation shifts down by the
      // pinned space instead of firing too early.
      refreshPriority: 1,
      onUpdate: (self) => show(Math.round(self.progress * (years.length - 1))),
    });
    ScrollTrigger.refresh();
  }

  // Load the data, then set everything up.
  fetch('data/temperature.json')
    .then((res) => { if (!res.ok) throw new Error(res.status); return res.json(); })
    .then((json) => {
      years = json.years.map((d) => ({ year: d.year, anomaly: d.anomaly === 0 ? 0 : d.anomaly }));
      // Blue/red boundary: the 1971–2000 average, as in the original warming stripes.
      centre = mean(years.filter((d) => d.year >= 1971 && d.year <= 2000).map((d) => d.anomaly));
      fillTable();
      resize();
      animate();
      let t;
      window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(resize, 150); });
    })
    .catch(() => {
      // Most likely the page was opened as a file (file://), where browsers block fetch.
      els.caption.textContent = NE
        ? 'तापक्रमको तथ्याङ्क लोड हुन सकेन। यो साइट वेब सर्भर (जस्तै VS Code Live Server) वा लाइभ लिङ्कबाट खोल्नुहोस्।'
        : 'The temperature data could not load. Open this site through a web server (for example VS Code Live Server) or the live link.';
      els.toggle.hidden = true;
    });
})();
