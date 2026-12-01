/* charts.js: the dashboard's charts, drawn in SVG with plain JavaScript (no chart library).
   Rules followed (from a data-visualisation checklist):
   - one y-axis per chart: flow and rain are separate charts that share the same days;
   - thin marks: 2px lines, bars at most 24px wide with 4px rounded tops, area fills at 10%;
   - gridlines are solid hairlines; dashed lines are only used for thresholds and forecasts;
   - text stays in ink or slate, never the series colour; colour is carried by the mark beside it;
   - every chart has a hover tooltip, and every value is also in the data table below the page. */

const Charts = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* ---------- Small helpers ---------- */
  function el(tag, attrs = {}, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function text(parent, x, y, str, attrs = {}) {
    const t = el('text', { x, y, ...attrs }, parent);
    t.textContent = str; // textContent, never innerHTML: labels may come from an API
    return t;
  }
  const cssVar = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  /* Clears the SVG and returns a plotting group inside the margins. */
  function frame(svg, m) {
    svg.replaceChildren();
    const W = svg.clientWidth, H = svg.clientHeight;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const g = el('g', { transform: `translate(${m.l},${m.t})` }, svg);
    return { g, w: Math.max(10, W - m.l - m.r), h: Math.max(10, H - m.t - m.b), W, H };
  }

  /* Round tick values: 0, 50, 100, 150 ... reaching at least max. */
  function niceTicks(max, count = 4) {
    if (!(max > 0)) return [0, 1];
    const raw = max / count, p = 10 ** Math.floor(Math.log10(raw)), n = raw / p;
    const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
    const ticks = [];
    for (let v = 0; v < max + step * 0.999; v += step) ticks.push(+v.toPrecision(12));
    return ticks;
  }

  /* Numbers: full under 10,000, compact above; fewer decimals as values grow. */
  function num(v) {
    if (v == null || Number.isNaN(v)) return '–';
    if (v === 0) return '0';
    const a = Math.abs(v);
    if (a >= 10000) return `${(v / 1000).toFixed(0)}K`;
    if (a >= 100) return Math.round(v).toLocaleString('en-GB');
    if (a >= 10) return v.toFixed(0);
    if (a >= 1) return v.toFixed(1);
    return v.toFixed(2);
  }
  const shortDate = (s, year = false) => new Date(s + 'T12:00:00Z').toLocaleDateString('en-GB',
    year ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' });
  const longDate = s => new Date(s + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });

  /* Column with a 4px rounded top and a square base. */
  function barPath(x, y, w, h, r = 4) {
    if (h <= 0) return '';
    r = Math.min(r, w / 2, h);
    return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
  }

  function yAxis(g, ticks, y, w, fmt = num) {
    const grid = el('g', { class: 'grid' }, g);
    ticks.forEach(t => {
      el('line', { x1: 0, x2: w, y1: y(t), y2: y(t) }, grid);
      text(g, -8, y(t) + 4, fmt(t), { 'text-anchor': 'end', class: 'tick' });
    });
  }

  /* ---------- Tooltip (one shared element; values lead, labels follow) ---------- */
  const tip = document.getElementById('tooltip');
  function showTip(evt, head, rows) {
    tip.replaceChildren();
    const h = document.createElement('p');
    h.className = 'tt-head';
    h.textContent = head;
    tip.append(h);
    rows.forEach(r => {
      const row = document.createElement('p');
      row.className = 'tt-row';
      if (r.colour) {
        const k = document.createElement('span');
        k.className = 'tt-key';
        k.style.borderColor = r.colour;
        row.append(k);
      }
      const b = document.createElement('b');
      b.textContent = r.value;
      const s = document.createElement('span');
      s.textContent = r.label;
      row.append(b, s);
      tip.append(row);
    });
    tip.hidden = false;
    placeTip(evt);
  }
  function placeTip(evt) {
    // evt can be a pointer event or a box from getBoundingClientRect (keyboard focus)
    const x = evt.clientX ?? evt.left + evt.width / 2;
    const y = evt.clientY ?? evt.top;
    const r = tip.getBoundingClientRect();
    let left = x + 14, top = y + 14;
    if (left + r.width > innerWidth - 8) left = x - r.width - 14;
    if (top + r.height > innerHeight - 8) top = y - r.height - 14;
    tip.style.left = `${Math.max(8, left)}px`;
    tip.style.top = `${Math.max(8, top)}px`;
  }
  const hideTip = () => { tip.hidden = true; };

  /* Gives a bar or column its own hover and keyboard tooltip. */
  function hoverable(node, head, rows) {
    node.setAttribute('tabindex', '0');
    node.addEventListener('pointermove', e => showTip(e, head, rows));
    node.addEventListener('pointerleave', hideTip);
    node.addEventListener('focus', () => showTip(node.getBoundingClientRect(), head, rows));
    node.addEventListener('blur', hideTip);
  }

  /* Labels for the two threshold lines, kept at least 26px apart so they never overlap. */
  function ruleLabels(g, rules, x0) {
    const placed = [];
    rules.slice().sort((a, b) => b.y - a.y).forEach(r => { // bottom (lower value) first
      let ly = r.y;
      const prev = placed[placed.length - 1];
      if (prev !== undefined && prev - ly < 26) ly = prev - 26;
      placed.push(ly);
      text(g, x0, ly - 2, r.name, { class: 'rule-label' });
      text(g, x0, ly + 11, r.value, { class: 'axis-label' });
    });
  }

  /* ---------- 1. River flow over time ---------- */
  function flow(svg, { days, stats, sel, today, mode, onPick }) {
    const narrow = svg.clientWidth < 520; // phones: less room for the threshold labels
    const m = { t: 24, r: narrow ? 64 : 116, b: 28, l: narrow ? 40 : 52 };
    const { g, w, h } = frame(svg, m);
    const n = days.length;
    const step = w / n;
    const x = i => step / 2 + i * step; // half a day of padding at each end
    const top = Math.max(stats.p99 * 1.12, ...days.map(d => d.flow)) * 1.05;
    const ticks = niceTicks(top, 4);
    const ymax = ticks[ticks.length - 1];
    const y = v => h - (v / ymax) * h;
    const colour = cssVar('--river');

    yAxis(g, ticks, y, w);
    text(g, -m.l + 2, -10, 'm³/s', { class: 'axis-label' });

    // Forecast region
    const f = days.findIndex(d => d.forecast);
    if (f >= 0) {
      const fx = Math.max(0, x(f) - step / 2);
      el('rect', { x: fx, y: 0, width: w - fx, height: h, class: 'forecast-bg' }, g);
      text(g, fx + 6, -8, 'Forecast', { class: 'forecast-label' });
    }

    // Threshold lines (dashed: they are thresholds, not gridlines)
    const rules = [];
    [[stats.p95, 'rule-high', narrow ? 'High' : 'Unusually high'], [stats.p99, 'rule-extreme', 'Extreme']].forEach(([v, cls, name]) => {
      if (v > ymax) return;
      el('line', { x1: 0, x2: w, y1: y(v), y2: y(v), class: cls }, g);
      rules.push({ y: y(v), name, value: narrow ? num(v) : `${num(v)} m³/s` });
    });
    ruleLabels(g, rules, w + 8);

    // Area wash and the line: solid where observed, dashed where forecast
    const pts = days.map((d, i) => [x(i), y(d.flow)]);
    const line = p => p.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`).join('');
    el('path', { d: `${line(pts)}L${x(n - 1)},${h}L${x(0)},${h}Z`, class: 'series-area', fill: colour }, g);
    const split = f >= 0 ? f : n;
    el('path', { d: line(pts.slice(0, split)), class: 'series-line', stroke: colour }, g);
    if (f >= 0) el('path', { d: line(pts.slice(Math.max(0, split - 1))), class: 'series-line', stroke: colour, 'stroke-dasharray': '5 4' }, g);
    el('line', { x1: 0, x2: w, y1: h, y2: h, class: 'baseline' }, g);

    // X-axis dates, about one label every 80px
    const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(w / 80))));
    days.forEach((d, i) => {
      if (i % every) return;
      text(g, x(i), h + 18, shortDate(d.date, mode === 'replay' && i === 0), { 'text-anchor': 'middle', class: 'tick' });
    });

    // Today and the selected day
    const ti = days.findIndex(d => d.date === today);
    if (ti >= 0 && mode === 'live') {
      el('line', { x1: x(ti), x2: x(ti), y1: 0, y2: h, class: 'today-line' }, g);
      text(g, x(ti) - 4, 10, 'Today', { 'text-anchor': 'end', class: 'axis-label' });
    }
    el('line', { x1: x(sel), x2: x(sel), y1: 0, y2: h, class: 'sel-line' }, g);
    el('circle', { cx: x(sel), cy: y(days[sel].flow), r: 5, class: 'dot', fill: cssVar('--mark') }, g);

    // Hover crosshair, click or arrow keys to choose a day
    const cross = el('line', { y1: 0, y2: h, class: 'cross', visibility: 'hidden' }, g);
    const hit = el('rect', { x: 0, y: 0, width: w, height: h, class: 'hit' }, g);
    const idxAt = e => {
      const r = svg.getBoundingClientRect();
      return Math.max(0, Math.min(n - 1, Math.floor((e.clientX - r.left - m.l) / step)));
    };
    hit.addEventListener('pointermove', e => {
      const i = idxAt(e), d = days[i];
      cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
      const tag = d.date === today ? ' (today)' : d.forecast ? ' (forecast)' : '';
      showTip(e, longDate(d.date) + tag, [
        { value: `${num(d.flow)} m³/s`, label: 'river flow', colour },
        ...(d.rain != null ? [{ value: `${num(d.rain)} mm`, label: 'rain' }] : []),
        { value: levelName(d.flow, stats), label: '' }
      ]);
    });
    hit.addEventListener('pointerleave', () => { cross.setAttribute('visibility', 'hidden'); hideTip(); });
    hit.addEventListener('click', e => onPick(idxAt(e)));
    svg.setAttribute('tabindex', '0');
    svg.onkeydown = e => {
      if (e.key === 'ArrowRight') { onPick(Math.min(n - 1, sel + 1)); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { onPick(Math.max(0, sel - 1)); e.preventDefault(); }
    };

    const peak = days.reduce((a, b) => (b.flow > a.flow ? b : a));
    svg.setAttribute('aria-label', `River flow from ${longDate(days[0].date)} to ${longDate(days[n - 1].date)}. ` +
      `Highest ${num(peak.flow)} cubic metres per second on ${longDate(peak.date)}. Unusually high from ${num(stats.p95)}, extreme from ${num(stats.p99)}. ` +
      'Use the left and right arrow keys to choose a day. All values are in the data table below.');
  }

  function levelName(v, s) {
    return v >= s.p99 ? 'Extreme' : v >= s.p95 ? 'Unusually high' : 'Normal flow';
  }

  /* ---------- 2. Daily rain (same days and margins as the flow chart, its own axis) ---------- */
  function rain(svg, { days, sel, today, mode }) {
    const narrow = svg.clientWidth < 520;
    const m = { t: 10, r: narrow ? 64 : 116, b: 22, l: narrow ? 40 : 52 }; // same margins as the flow chart
    const { g, w, h } = frame(svg, m);
    const n = days.length;
    const step = w / n;
    const x = i => step / 2 + i * step; // same positions as the flow chart
    const vals = days.map(d => d.rain);
    if (mode === 'replay' || vals.every(v => v == null)) {
      text(g, w / 2, h / 2 + 4, 'Rain is not available for past events in this data.', { 'text-anchor': 'middle', class: 'empty-note' });
      svg.setAttribute('aria-label', 'No rain data for this period.');
      return;
    }
    const ticks = niceTicks(Math.max(5, ...vals.filter(v => v != null)), 2);
    const ymax = ticks[ticks.length - 1];
    const y = v => h - (v / ymax) * h;
    yAxis(g, ticks, y, w);
    const f = days.findIndex(d => d.forecast);
    if (f >= 0) el('rect', { x: Math.max(0, x(f) - step / 2), y: 0, width: w - Math.max(0, x(f) - step / 2), height: h, class: 'forecast-bg' }, g);
    const bw = Math.min(24, Math.max(2, step - 2)); // never wider than 24px; a 2px gap between bars
    days.forEach((d, i) => {
      if (d.rain == null) return;
      const isSel = i === sel;
      const bar = el('path', {
        d: barPath(x(i) - bw / 2, y(d.rain), bw, h - y(d.rain)),
        class: 'bar', fill: isSel ? cssVar('--mark') : cssVar('--neutral'), opacity: d.forecast && !isSel ? 0.6 : 1
      }, g);
      if (!bar.getAttribute('d')) return;
      const tag = d.date === today ? ' (today)' : d.forecast ? ' (forecast)' : '';
      hoverable(bar, longDate(d.date) + tag, [{ value: `${num(d.rain)} mm`, label: 'rain' }]);
    });
    el('line', { x1: 0, x2: w, y1: h, y2: h, class: 'baseline' }, g);
    const total = vals.reduce((a, v) => a + (v || 0), 0);
    svg.setAttribute('aria-label', `Daily rain for the same days, ${num(total)} millimetres in total. All values are in the data table below.`);
  }

  /* ---------- 3. Seasonal pattern: median line inside a 10th-90th percentile band ---------- */
  function seasonal(svg, { seasonal: s, recent, since }) {
    const m = { t: 24, r: 16, b: 28, l: 52 };
    const { g, w, h } = frame(svg, m);
    const bandW = w / 12;
    const x = i => bandW * i + bandW / 2;
    const top = Math.max(...s.map(d => d.p90), recent ? recent.mean : 0) * 1.08;
    const ticks = niceTicks(top, 4);
    const ymax = ticks[ticks.length - 1];
    const y = v => h - (v / ymax) * h;
    const colour = cssVar('--river');
    yAxis(g, ticks, y, w);
    text(g, -m.l + 2, -12, 'm³/s', { class: 'axis-label' });
    const upper = s.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d.p90)}`).join('');
    const lower = s.slice().reverse().map((d, j) => `L${x(11 - j)},${y(d.p10)}`).join('');
    el('path', { d: `${upper}${lower}Z`, fill: colour, opacity: 0.16 }, g);
    el('path', { d: s.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d.p50)}`).join(''), class: 'series-line', stroke: colour }, g);
    el('line', { x1: 0, x2: w, y1: h, y2: h, class: 'baseline' }, g);
    s.forEach((d, i) => text(g, x(i), h + 18, MONTHS[i].charAt(0) + (w > 420 ? MONTHS[i].slice(1) : ''), { 'text-anchor': 'middle', class: 'tick' }));

    if (recent) {
      const cx = x(recent.month), cy = y(recent.mean);
      el('circle', { cx, cy, r: 5, class: 'dot', fill: cssVar('--mark') }, g);
      const right = recent.month < 8;
      text(g, cx + (right ? 10 : -10), cy - 8, 'Last 30 days', { class: 'end-label', 'text-anchor': right ? 'start' : 'end' });
    }
    // One hover column per month
    s.forEach((d, i) => {
      const col = el('rect', { x: bandW * i, y: 0, width: bandW, height: h, class: 'hit' }, g);
      const rows = [
        { value: `${num(d.p50)} m³/s`, label: 'middle day', colour },
        { value: `${num(d.p10)}–${num(d.p90)}`, label: '8 in 10 days' }
      ];
      if (recent && recent.month === i) rows.push({ value: `${num(recent.mean)} m³/s`, label: 'last 30 days', colour: cssVar('--mark') });
      hoverable(col, `${MONTHS[i]}, ${since} to now`, rows);
    });
    const wettest = s.reduce((a, b) => (b.p50 > a.p50 ? b : a));
    const driest = s.reduce((a, b) => (b.p50 < a.p50 ? b : a));
    svg.setAttribute('aria-label', `Seasonal pattern since ${since}. Flow is highest in ${MONTHS[wettest.month]}, with a middle day of ${num(wettest.p50)} cubic metres per second, and lowest in ${MONTHS[driest.month]} at ${num(driest.p50)}.` +
      (recent ? ` The last 30 days averaged ${num(recent.mean)}.` : ''));
  }

  /* ---------- 4. Distribution of daily flow (log scale), with the selected day ---------- */
  function distribution(svg, { bins, logRange, value, stats, since }) {
    const m = { t: 30, r: 16, b: 28, l: 44 };
    const { g, w, h } = frame(svg, m);
    const [lo, hi] = logRange;
    const x = v => ((Math.log10(Math.max(v, 10 ** lo)) - lo) / (hi - lo)) * w;
    const top = Math.max(...bins.map(b => b.share)) * 100 * 1.1;
    const ticks = niceTicks(top, 3);
    const ymax = ticks[ticks.length - 1];
    const y = v => h - (v / ymax) * h;
    const colour = cssVar('--river');
    yAxis(g, ticks, y, w, t => `${num(t)}%`);

    const selBin = bins.findIndex(b => value >= b.from && value < b.to);
    const selIdx = selBin >= 0 ? selBin : (value >= bins[bins.length - 1].from ? bins.length - 1 : 0);
    bins.forEach((b, i) => {
      const x0 = x(b.from) + 1, bw = Math.min(24, x(b.to) - x(b.from) - 2);
      const bar = el('path', { d: barPath(x0 + (x(b.to) - x(b.from) - 2 - bw) / 2, y(b.share * 100), bw, h - y(b.share * 100)), class: 'bar', fill: i === selIdx ? colour : cssVar('--neutral') }, g);
      if (!bar.getAttribute('d')) return;
      hoverable(bar, `${num(b.from)} to ${num(b.to)} m³/s`, [{ value: `${(b.share * 100).toFixed(1)}%`, label: 'of days' }]);
    });
    el('line', { x1: 0, x2: w, y1: h, y2: h, class: 'baseline' }, g);

    // Thresholds and the selected day, labelled above the plot
    [[stats.p95, 'rule-high', 'Top 5%'], [stats.p99, 'rule-extreme', 'Top 1%']].forEach(([v, cls, name], k) => {
      el('line', { x1: x(v), x2: x(v), y1: -6, y2: h, class: cls }, g);
      text(g, x(v) + 4, k ? -10 : 4, name, { class: 'rule-label' });
    });
    const sx = x(Math.max(value, 10 ** lo));
    el('path', { d: `M${sx - 5},${-22}L${sx + 5},${-22}L${sx},${-14}Z`, fill: cssVar('--mark') }, g);
    text(g, sx + (sx > w * 0.6 ? -8 : 8), -16, 'Selected day', { class: 'end-label', 'text-anchor': sx > w * 0.6 ? 'end' : 'start' });

    // Powers of ten along the bottom
    const mults = hi - lo < 3.2 ? [1, 2, 5] : [1];
    for (let p = Math.floor(lo); p <= Math.ceil(hi); p++) {
      mults.forEach(k => {
        const v = k * 10 ** p, lv = Math.log10(v);
        if (lv < lo || lv > hi || x(v) > w - 34) return; // keep clear of the unit label
        text(g, x(v), h + 18, num(v), { 'text-anchor': 'middle', class: 'tick' });
      });
    }
    text(g, w, h + 18, 'm³/s', { 'text-anchor': 'end', class: 'axis-label' });
    svg.setAttribute('aria-label', `Distribution of daily flow since ${since}. The selected day, ${num(value)} cubic metres per second, is in the highlighted bar. Top 5% of days start at ${num(stats.p95)}, top 1% at ${num(stats.p99)}.`);
  }

  /* ---------- 5. Biggest flow each year (record year highlighted) ---------- */
  function annual(svg, { annual: years, record }) {
    const m = { t: 22, r: 12, b: 28, l: 52 };
    const { g, w, h } = frame(svg, m);
    if (!years.length) { text(g, w / 2, h / 2, 'Not enough complete years.', { 'text-anchor': 'middle', class: 'empty-note' }); return; }
    const band = w / years.length;
    const ticks = niceTicks(Math.max(...years.map(d => d.max)) * 1.08, 4);
    const ymax = ticks[ticks.length - 1];
    const y = v => h - (v / ymax) * h;
    yAxis(g, ticks, y, w);
    text(g, -m.l + 2, -10, 'm³/s', { class: 'axis-label' });
    const bw = Math.min(24, band - 2);
    const colour = cssVar('--river');
    const best = years.reduce((a, b) => (b.max > a.max ? b : a));
    years.forEach((d, i) => {
      const isRec = d.year === best.year;
      const bx = band * i + (band - bw) / 2;
      const bar = el('path', { d: barPath(bx, y(d.max), bw, h - y(d.max)), class: 'bar', fill: isRec ? colour : cssVar('--neutral') }, g);
      hoverable(bar, String(d.year), [{ value: `${num(d.max)} m³/s`, label: `on ${shortDate(d.date)}`, colour: isRec ? colour : undefined }]);
      if (isRec) text(g, bx + bw / 2, y(d.max) - 6, num(d.max), { 'text-anchor': 'middle', class: 'end-label' });
      if (d.year % 5 === 0) text(g, bx + bw / 2, h + 18, String(d.year), { 'text-anchor': 'middle', class: 'tick' });
    });
    el('line', { x1: 0, x2: w, y1: h, y2: h, class: 'baseline' }, g);
    svg.setAttribute('aria-label', `Highest flow in each complete year from ${years[0].year} to ${years[years.length - 1].year}. The biggest was ${num(best.max)} cubic metres per second in ${best.year}.`);
  }

  /* ---------- 6. Case-study rivers compared, each divided by its own typical day (log scale) ---------- */
  function compare(svg, { series, today, sel }) {
    // series: [{ name, colour, days, median }] sharing the same dates
    const narrow = svg.clientWidth < 520;
    const m = { t: 18, r: narrow ? 76 : 96, b: 28, l: narrow ? 40 : 52 };
    const { g, w, h } = frame(svg, m);
    const base = series[0].days;
    const n = base.length;
    const step = w / n;
    const x = i => step / 2 + i * step;
    const ratio = (d, med) => Math.max(0.01, d.flow / med);
    const all = series.flatMap(s => s.days.map(d => ratio(d, s.median)));
    const lo = Math.floor(Math.log10(Math.min(...all, 0.5)));
    const hi = Math.ceil(Math.log10(Math.max(...all, 2)));
    const y = v => h - ((Math.log10(v) - lo) / (hi - lo)) * h;
    const grid = el('g', { class: 'grid' }, g);
    for (let p = lo; p <= hi; p++) {
      el('line', { x1: 0, x2: w, y1: y(10 ** p), y2: y(10 ** p) }, grid);
      text(g, -8, y(10 ** p) + 4, `${+(10 ** p).toPrecision(1)}×`, { 'text-anchor': 'end', class: 'tick' });
    }
    el('line', { x1: 0, x2: w, y1: y(1), y2: y(1), class: 'baseline' }, g);
    const f = base.findIndex(d => d.forecast);
    if (f >= 0) {
      const fx = Math.max(0, x(f) - step / 2);
      el('rect', { x: fx, y: 0, width: w - fx, height: h, class: 'forecast-bg' }, g);
      text(g, fx + 6, -6, 'Forecast', { class: 'forecast-label' });
    }
    const ends = [];
    series.forEach(s => {
      const byDate = Object.fromEntries(s.days.map(d => [d.date, d]));
      const pts = base.map((b, i) => (byDate[b.date] ? [x(i), y(ratio(byDate[b.date], s.median))] : null));
      let d = '', pen = false;
      pts.forEach(p => { if (!p) { pen = false; return; } d += `${pen ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`; pen = true; });
      el('path', { d, class: 'series-line', stroke: s.colour }, g);
      const last = pts.filter(Boolean).pop();
      if (last) {
        el('circle', { cx: last[0], cy: last[1], r: 4, class: 'dot', fill: s.colour }, g);
        ends.push({ y: last[1], name: s.name, v: ratio(byDate[base[n - 1].date] || s.days[s.days.length - 1], s.median) });
      }
    });
    // End labels only when they are clearly apart; otherwise the legend and tooltip carry identity
    if (ends.length < 2 || Math.abs(ends[0].y - ends[1].y) >= 16) {
      ends.forEach(e => text(g, w + 10, e.y + 4, narrow ? `${num(e.v)}×` : `${e.name} ${num(e.v)}×`, { class: 'end-label' }));
    }
    base.forEach((d, i) => {
      const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(w / 80))));
      if (i % every === 0) text(g, x(i), h + 18, shortDate(d.date), { 'text-anchor': 'middle', class: 'tick' });
    });
    const ti = base.findIndex(d => d.date === today);
    if (ti >= 0) {
      el('line', { x1: x(ti), x2: x(ti), y1: 0, y2: h, class: 'today-line' }, g);
      text(g, x(ti) - 4, 10, 'Today', { 'text-anchor': 'end', class: 'axis-label' });
    }
    const cross = el('line', { y1: 0, y2: h, class: 'cross', visibility: 'hidden' }, g);
    const hit = el('rect', { x: 0, y: 0, width: w, height: h, class: 'hit' }, g);
    hit.addEventListener('pointermove', e => {
      const r = svg.getBoundingClientRect();
      const i = Math.max(0, Math.min(n - 1, Math.floor((e.clientX - r.left - m.l) / step)));
      cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
      const rows = series.map(s => {
        const d = s.days.find(dd => dd.date === base[i].date);
        return { value: d ? `${num(ratio(d, s.median))}×` : '–', label: d ? `${s.name}, ${num(d.flow)} m³/s` : s.name, colour: s.colour };
      });
      showTip(e, longDate(base[i].date) + (base[i].forecast ? ' (forecast)' : ''), rows);
    });
    hit.addEventListener('pointerleave', () => { cross.setAttribute('visibility', 'hidden'); hideTip(); });
    svg.setAttribute('aria-label', 'Both rivers, each shown as a multiple of its own typical day, on a scale that grows by ten at each step. ' +
      ends.map(e => `${e.name} ends at ${num(e.v)} times its typical day.`).join(' '));
  }

  /* ---------- 7. Measured river level at a DHM gauge, with DHM's own lines ---------- */
  function gauge(svg, { readings, warning, danger, stale }) {
    const narrow = svg.clientWidth < 520;
    const m = { t: 20, r: narrow ? 64 : 116, b: 28, l: narrow ? 40 : 52 };
    const { g, w, h } = frame(svg, m);
    if (!readings || readings.length < 2) {
      text(g, w / 2, h / 2, 'Live river data unavailable.', { 'text-anchor': 'middle', class: 'empty-note' });
      svg.setAttribute('aria-label', 'Live river data unavailable.');
      return;
    }
    const t0 = +readings[0].t, t1 = +readings[readings.length - 1].t;
    const x = t => ((+t - t0) / Math.max(1, t1 - t0)) * w;
    const levels = readings.map(r => r.level);
    const lines = [warning, danger].filter(v => v != null);
    let lo = Math.min(...levels, ...lines), hi = Math.max(...levels, ...lines);
    const pad = (hi - lo || 1) * 0.12;
    lo -= pad; hi += pad;
    // round tick values across the range (a water level need not start at zero)
    const span = hi - lo, p10 = 10 ** Math.floor(Math.log10(span / 4)), raw = span / 4 / p10;
    const stepV = (raw <= 1 ? 1 : raw <= 2 ? 2 : raw <= 5 ? 5 : 10) * p10;
    const ticks = [];
    for (let v = Math.ceil(lo / stepV) * stepV; v <= hi; v += stepV) ticks.push(+v.toPrecision(10));
    const y = v => h - ((v - lo) / (hi - lo)) * h;
    yAxis(g, ticks, y, w, v => v.toFixed(stepV < 1 ? (stepV < 0.1 ? 2 : 1) : 0));
    text(g, -m.l + 2, -8, 'metres', { class: 'axis-label' });

    const rules = [];
    [[warning, 'rule-high', narrow ? 'Warning' : 'DHM warning'], [danger, 'rule-extreme', narrow ? 'Danger' : 'DHM danger']].forEach(([v, cls, name]) => {
      if (v == null) return;
      el('line', { x1: 0, x2: w, y1: y(v), y2: y(v), class: cls }, g);
      rules.push({ y: y(v), name, value: `${v} m` });
    });
    ruleLabels(g, rules, w + 8);

    // A gap of more than 2 hours between readings is drawn as a break, not joined up
    const colour = cssVar('--river');
    let d = '';
    readings.forEach((r, i) => {
      const gap = i && (r.t - readings[i - 1].t) > 2 * 3600e3;
      d += `${!i || gap ? 'M' : 'L'}${x(r.t).toFixed(1)},${y(r.level).toFixed(1)}`;
    });
    el('path', { d, class: 'series-line', stroke: stale ? cssVar('--muted') : colour }, g);
    const last = readings[readings.length - 1];
    el('circle', { cx: x(last.t), cy: y(last.level), r: 5, class: 'dot', fill: stale ? cssVar('--muted') : cssVar('--mark') }, g);
    text(g, x(last.t) - 8, y(last.level) - 10, `${last.level.toFixed(2)} m`, { 'text-anchor': 'end', class: 'end-label' });

    // Time axis: one label every 6 hours, in Nepal time
    const npt = t => new Date(+t + (5 * 60 + 45) * 60e3); // Nepal is UTC+5:45
    const first = Math.ceil((t0 + 5.75 * 3600e3) / (6 * 3600e3)) * 6 * 3600e3 - 5.75 * 3600e3;
    for (let t = first; t <= t1; t += 6 * 3600e3) {
      const n = npt(t), hh = n.getUTCHours();
      const label = hh === 0 ? n.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' }) : `${String(hh).padStart(2, '0')}:00`;
      if (x(t) < 14 || x(t) > w - 14) continue;
      el('line', { x1: x(t), x2: x(t), y1: h, y2: h + 4, class: 'baseline' }, g);
      text(g, x(t), h + 18, label, { 'text-anchor': 'middle', class: 'tick' });
    }
    text(g, w, h + 18, 'Nepal time', { 'text-anchor': 'end', class: 'axis-label', dy: 0, x: w + (narrow ? 60 : 108) });

    const cross = el('line', { y1: 0, y2: h, class: 'cross', visibility: 'hidden' }, g);
    const hit = el('rect', { x: 0, y: 0, width: w, height: h, class: 'hit' }, g);
    hit.addEventListener('pointermove', e => {
      const rr = svg.getBoundingClientRect();
      const tt = t0 + ((e.clientX - rr.left - m.l) / w) * (t1 - t0);
      const r = readings.reduce((a, b) => (Math.abs(b.t - tt) < Math.abs(a.t - tt) ? b : a));
      cross.setAttribute('x1', x(r.t)); cross.setAttribute('x2', x(r.t)); cross.setAttribute('visibility', 'visible');
      const n = npt(r.t);
      showTip(e, `${n.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })}, ${String(n.getUTCHours()).padStart(2, '0')}:${String(n.getUTCMinutes()).padStart(2, '0')} Nepal time`,
        [{ value: `${r.level.toFixed(2)} m`, label: 'measured level', colour }]);
    });
    hit.addEventListener('pointerleave', () => { cross.setAttribute('visibility', 'hidden'); hideTip(); });
    svg.setAttribute('aria-label', `Measured water level over the last 48 hours, from ${Math.min(...levels).toFixed(2)} to ${Math.max(...levels).toFixed(2)} metres. ` +
      (warning != null ? `DHM warning level ${warning} metres. ` : '') + (danger != null ? `DHM danger level ${danger} metres.` : ''));
  }

  return { flow, rain, seasonal, distribution, annual, compare, gauge, num, hideTip };
})();
