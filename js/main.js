/* main.js: connects the data, the 3D scene, the charts and the dashboard interface. */

const $ = id => document.getElementById(id);
const els = {
  status: $('status'), statusTitle: $('status-title'), statusText: $('status-text'),
  flow: $('flow'), rain: $('rain'), wind: $('wind'), buildings: $('buildings'),
  outlook: $('outlook'), outlookText: $('outlook-text'), outlookJump: $('outlook-jump'),
  gaugeInfo: $('gauge-info'),
  record: $('record'), season: $('season'), official: $('official'), source: $('source'),
  scrub: $('scrub'), day: $('day'), play: $('play'),
  loading: $('loading'), table: $('table-body'), caption: $('table-caption'),
  info: $('info'), infoText: $('info-text'), infoClose: $('info-close'),
  // KPI tiles
  kFlowLabel: $('kpi-flow-label'), kFlow: $('kpi-flow'), kFlowDelta: $('kpi-flow-delta'),
  kRank: $('kpi-rank'), kMeter: $('kpi-meter'), kRankNote: $('kpi-rank-note'),
  kPeakLabel: $('kpi-peak-label'), kPeak: $('kpi-peak'), kPeakNote: $('kpi-peak-note'),
  kRain: $('kpi-rain'), kRainNote: $('kpi-rain-note'), kRecordNote: $('kpi-record-note'),
  flowTitle: $('flow-title'), flowSub: $('flow-sub'),
  // charts
  cFlow: $('chart-flow'), cRain: $('chart-rain'), cSeason: $('chart-season'),
  cDist: $('chart-dist'), cAnnual: $('chart-annual'), cCompare: $('chart-compare')
};

const LEVELS = [
  { name: 'Normal flow', cls: 'normal' },
  { name: 'Unusually high', cls: 'high' },
  { name: 'Extreme', cls: 'extreme' }
];
const RIVER_COLOURS = { nepal: '#F304FF', trishuli: '#0000FF' }; // validated pair (see style.css)
const SHORT_NAMES = { nepal: 'Bagmati', trishuli: 'Trishuli' };

// The 3D valley was taken off the dashboard (7 Dec 2026). This stand-in keeps the rest of the code
// working unchanged; if a #scene canvas and scene.js come back, the real scene is used again.
const NO_SCENE = { houses: [], setLandscape() {}, setRiverColour() {}, setThresholds() {}, setState() {}, yFor: () => 0, floodedAt: () => 0 };
const scene3d = $('scene') && typeof RiverScene !== 'undefined' ? new RiverScene($('scene'), showInfo) : NO_SCENE;
const cache = {};
const state = { key: null, data: null, mode: 'live', idx: 0, timer: null };

const fmt = (n, dp = 0) =>
  n == null ? '–' : n.toLocaleString('en-GB', { minimumFractionDigits: dp, maximumFractionDigits: dp });
const fmtDate = (s, opts = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(s + 'T12:00:00Z').toLocaleDateString('en-GB', opts);
const LONG_DATE = { day: 'numeric', month: 'long', year: 'numeric' };
const pct = rank => `${Math.min(99.9, rank * 100).toFixed(rank >= 0.99 ? 1 : 0)}%`;
const series = () => (state.mode === 'replay' ? state.data.replay : state.data.days);
const getRiver = key => cache[key] || (cache[key] = loadRiver(key)); // cache the promise, so each river loads once

/* ---------- River selection ---------- */

async function selectRiver(key) {
  if (key === state.key) return;
  stop();
  state.key = key;
  document.documentElement.dataset.river = key; // switches --river in style.css (orange Bagmati, teal Trishuli)
  document.querySelectorAll('button[data-river]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.river === key)));
  els.loading.hidden = false;
  document.querySelector('.dash').classList.add('refreshing');

  const data = await getRiver(key);
  if (state.key !== key) return; // the user switched again while loading

  state.data = data;
  scene3d.setLandscape(data.river.landscape);
  scene3d.setRiverColour(RIVER_COLOURS[key]);
  const s = data.stats;
  scene3d.setThresholds(scene3d.yFor(flowToLevel(s.p95, s)), scene3d.yFor(flowToLevel(s.p99, s)));
  els.loading.hidden = true;
  document.querySelector('.dash').classList.remove('refreshing');
  fillRiverDetails();
  setMode(state.mode);
  drawContextCharts();
  drawCompare();
  refreshGauge();
}

function fillRiverDetails() {
  const { river, stats, source, error } = state.data;
  els.season.textContent = river.season;
  els.official.href = river.official.url;
  els.official.textContent = river.official.name;
  els.record.innerHTML = `${fmt(stats.max)}<small>m³/s</small>`;
  els.kRecordNote.textContent = `on ${fmtDate(stats.maxDate, LONG_DATE)}`;
  document.querySelectorAll('#kpi-since, #kpi-since-2, .since').forEach(n => { n.textContent = stats.since; });
  els.source.textContent = source === 'live'
    ? `River flow: GloFAS model via Open-Meteo, compared with daily flows since ${stats.since}. Rain and wind: Open-Meteo forecast.`
    : `Live data could not load (${error}), so this dashboard shows generated sample data. These numbers are not real.`;
  els.source.classList.toggle('warn', source !== 'live');
}

/* ---------- Live and record-flood modes (the time-range filter) ---------- */

function setMode(mode) {
  stop();
  state.mode = mode;
  document.querySelectorAll('button[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  const s = series();
  els.scrub.max = s.length - 1;
  if (mode === 'live') {
    const t = s.findIndex(d => d.date === state.data.today);
    state.idx = t >= 0 ? t : Math.max(0, s.filter(d => !d.forecast).length - 1);
  } else {
    state.idx = Math.max(0, s.findIndex(d => d.date === state.data.stats.maxDate));
  }
  els.scrub.value = state.idx;
  els.flowTitle.textContent = mode === 'live' ? 'River flow: last 30 days and 16-day forecast' : 'River flow: three weeks around the record';
  els.flowSub.textContent = mode === 'live'
    ? 'Daily flow in cubic metres per second. Select a day on the chart, or use the slider, to update the whole dashboard.'
    : `Daily flow around the highest day since ${state.data.stats.since}. Select a day to update the whole dashboard.`;
  fillTable();
  update(true);
}

/* ---------- Main update: runs whenever the chosen day changes ---------- */

function update(instant = false) {
  const d = series()[state.idx];
  const st = state.data.stats;
  const level = riskLevel(d.flow, st);
  const rank = percentRank(d.flow, st.sorted);
  const L = LEVELS[level];
  const waterLevel = flowToLevel(d.flow, st);

  scene3d.setState({ level: waterLevel, risk: level, rain: d.rain, wind: d.wind }, instant);

  els.status.className = `status ${L.cls}`;
  els.statusTitle.textContent = L.name;
  els.statusText.textContent =
    d.flow >= st.max ? `This is the highest flow since ${st.since}. A real warning service would alert people at this level.`
    : level === 2 ? `Flow is higher than ${pct(rank)} of days since ${st.since}. A real warning service would alert people at this level.`
    : level === 1 ? `Flow is higher than ${pct(rank)} of days since ${st.since}. Worth watching closely.`
    : rank < 0.5 ? `Flow is below the middle of its usual range since ${st.since}.`
    : `Flow is higher than ${pct(rank)} of days since ${st.since}, which is within the usual range.`;

  els.flow.textContent = `${fmt(d.flow, d.flow < 10 ? 1 : 0)} m³/s`;
  els.rain.textContent = d.rain == null ? '–' : `${fmt(d.rain, 1)} mm`;
  els.wind.textContent = d.wind == null ? '–' : `${fmt(d.wind)} km/h`;

  const n = scene3d.floodedAt(waterLevel);
  els.buildings.textContent = scene3d.houses.length ? `In the model, water reaches ${n} of ${scene3d.houses.length} buildings.` : '';

  const when = d.date === state.data.today ? ' (today)' : d.forecast ? ' (forecast)' : '';
  const dayOpts = state.mode === 'replay'
    ? { day: 'numeric', month: 'short', year: 'numeric' }
    : { weekday: 'short', day: 'numeric', month: 'short' };
  els.day.textContent = fmtDate(d.date, dayOpts) + when;
  els.scrub.setAttribute('aria-valuetext', `${fmtDate(d.date, LONG_DATE)}${when}: ${L.name}, ${fmt(d.flow)} cubic metres per second`);

  updateKPIs(d, rank, level, when);
  updateOutlook();
  drawDayCharts();
  // The distribution chart marks the selected day, so it follows the selection too
  Charts.distribution(els.cDist, { ...state.data.context, value: d.flow, stats: st, since: st.since });
}

/* ---------- KPI tiles ---------- */

function updateKPIs(d, rank, level, when) {
  const st = state.data.stats;
  const L = LEVELS[level];
  els.kFlowLabel.textContent = `River flow, ${fmtDate(d.date, { day: 'numeric', month: 'short' })}${when}`;
  els.kFlow.innerHTML = `${Charts.num(d.flow)}<small>m³/s</small>`;
  const times = d.flow / st.p50;
  els.kFlowDelta.innerHTML = times >= 1.05
    ? `<strong>${Charts.num(times)}×</strong> a typical day (${Charts.num(st.p50)} m³/s)`
    : times <= 0.95
      ? `<strong>${Math.round((1 - times) * 100)}% below</strong> a typical day (${Charts.num(st.p50)} m³/s)`
      : `About a typical day (${Charts.num(st.p50)} m³/s)`;

  els.kRank.textContent = rank >= 0.5 ? `Top ${Math.max(0.1, (1 - rank) * 100).toFixed(rank >= 0.99 ? 1 : 0)}%` : `Bottom ${Math.max(1, Math.round(rank * 100))}%`;
  els.kMeter.style.width = `${Math.min(100, rank * 100)}%`;
  els.kMeter.className = `meter-fill ${L.cls}`;
  els.kRankNote.innerHTML = `<span class="lvl ${L.cls}">${L.name}</span>. Higher than ${pct(rank)} of days.`;

  if (state.mode === 'replay') {
    els.kPeakLabel.textContent = 'Record day';
    els.kPeak.innerHTML = `${Charts.num(st.max)}<small>m³/s</small>`;
    els.kPeakNote.textContent = `${fmtDate(st.maxDate, LONG_DATE)}, the highest since ${st.since}`;
  } else {
    const future = state.data.days.filter(x => x.forecast);
    const peak = future.length ? future.reduce((a, b) => (b.flow > a.flow ? b : a)) : null;
    els.kPeakLabel.textContent = 'Forecast peak, next 16 days';
    if (peak) {
      const pl = LEVELS[riskLevel(peak.flow, st)];
      els.kPeak.innerHTML = `${Charts.num(peak.flow)}<small>m³/s</small>`;
      els.kPeakNote.innerHTML = `${fmtDate(peak.date)} · <span class="lvl ${pl.cls}">${pl.name}</span>`;
    } else {
      els.kPeak.textContent = '–';
      els.kPeakNote.textContent = 'No forecast available';
    }
  }

  // Rain over the 7 days up to and including the selected day
  const s = series();
  const last7 = s.slice(Math.max(0, state.idx - 6), state.idx + 1).filter(x => x.rain != null);
  if (!last7.length) {
    els.kRain.textContent = '–';
    els.kRainNote.textContent = 'Rain is not available for past events';
  } else {
    const total = last7.reduce((a, x) => a + x.rain, 0);
    const wettest = last7.reduce((a, b) => (b.rain > a.rain ? b : a));
    els.kRain.innerHTML = `${Charts.num(total)}<small>mm</small>`;
    els.kRainNote.innerHTML = `Wettest: <strong>${Charts.num(wettest.rain)} mm</strong> on ${fmtDate(wettest.date, { weekday: 'short', day: 'numeric' })}`;
  }
}

function updateOutlook() {
  const st = state.data.stats;
  els.outlookJump.hidden = true;
  if (state.mode === 'replay') {
    els.outlook.className = 'outlook';
    els.outlookText.textContent = `Showing three weeks around the highest flow since ${st.since}, on ${fmtDate(st.maxDate, LONG_DATE)}. Rain and wind are not shown for past events.`;
    return;
  }
  const w = forecastWarning(state.data);
  if (!w) {
    els.outlook.className = 'outlook calm';
    els.outlookText.textContent = `No unusually high flow in the ${FORECAST_DAYS}-day forecast.`;
    return;
  }
  const days = Math.round((new Date(w.first.date) - new Date(state.data.today)) / 864e5);
  els.outlook.className = 'outlook warn';
  els.outlookText.textContent =
    `Early warning: forecast flow becomes unusually high on ${fmtDate(w.first.date)}, in ${days} day${days === 1 ? '' : 's'}. ` +
    `Forecast peak: ${fmt(w.peak.flow)} m³/s on ${fmtDate(w.peak.date)} (${LEVELS[w.level].name.toLowerCase()}).`;
  els.outlookJump.hidden = false;
  els.outlookJump.onclick = () => goTo(series().indexOf(w.first));
}

/* ---------- Charts ---------- */

function drawDayCharts() {
  const opts = { days: series(), stats: state.data.stats, sel: state.idx, today: state.data.today, mode: state.mode, onPick: goTo };
  Charts.flow(els.cFlow, opts);
  Charts.rain(els.cRain, opts);
}

function drawContextCharts() {
  const { context, stats, days } = state.data;
  // Average of the observed (not forecast) days in the last 30, placed in the current month
  const observed = days.filter(d => !d.forecast);
  const recent = observed.length
    ? { month: new Date(observed[observed.length - 1].date + 'T12:00:00Z').getUTCMonth(), mean: observed.reduce((a, d) => a + d.flow, 0) / observed.length }
    : null;
  Charts.seasonal(els.cSeason, { seasonal: context.seasonal, recent, since: stats.since });
  Charts.annual(els.cAnnual, { annual: context.annual });
}

async function drawCompare() {
  // Load the other river in the background; colours follow the river, never its position
  const keys = ['nepal', 'trishuli'];
  const [a, b] = await Promise.all(keys.map(getRiver));
  Charts.compare(els.cCompare, {
    today: state.data.today,
    series: [a, b].map((d, i) => ({ name: SHORT_NAMES[keys[i]], colour: RIVER_COLOURS[keys[i]], days: d.days, median: d.stats.p50 }))
  });
}

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (!state.data) return;
    drawDayCharts();
    drawContextCharts();
    drawCompare();
    Charts.distribution(els.cDist, { ...state.data.context, value: series()[state.idx].flow, stats: state.data.stats, since: state.data.stats.since });
    drawGauge();
  }, 150);
});

/* ---------- Measured level at the DHM gauge (refreshed every 10 minutes) ---------- */

const gaugeEls = { name: $('gauge-name'), status: $('gauge-status'), chart: $('chart-gauge') };
let gaugeData = null, gaugeTimer = null;

async function refreshGauge() {
  const key = state.key;
  const dhm = state.data.river.dhm;
  gaugeEls.name.textContent = dhm.name;
  clearTimeout(gaugeTimer);
  gaugeTimer = setTimeout(refreshGauge, 10 * 60e3);
  try {
    const g = await loadDHM(dhm);
    if (state.key !== key) return;
    gaugeData = g;
  } catch (err) {
    if (state.key !== key) return;
    console.warn('DHM gauge unavailable', err);
    gaugeData = null;
  }
  drawGauge();
}

function drawGauge() {
  const g = gaugeData;
  const el = gaugeEls.status;
  if (!g) {
    el.className = 'gauge-status stale';
    el.textContent = 'Live river data unavailable. Check DHM River Watch for current readings.';
    Charts.gauge(gaugeEls.chart, {});
    return;
  }
  const L = g.latest;
  const place = g.name.split(' at ').pop();
  const npt = new Date(+L.t + 5.75 * 3600e3);
  const time = `${String(npt.getUTCHours()).padStart(2, '0')}:${String(npt.getUTCMinutes()).padStart(2, '0')} Nepal time`;
  const age = g.ageHours < 1 ? `${Math.max(1, Math.round(g.ageHours * 60))} minutes ago` : `${g.ageHours.toFixed(1)} hours ago`;
  const stale = g.ageHours > STALE_HOURS;
  if (stale) {
    el.className = 'gauge-status stale';
    el.textContent = `Live river data unavailable: the newest reading at ${place} is ${age}. It is shown in grey and is not current.`;
  } else {
    const cls = g.danger != null && L.level >= g.danger ? 'extreme' : g.warning != null && L.level >= g.warning ? 'high' : 'normal';
    const words = cls === 'extreme' ? 'Above DHM danger level' : cls === 'high' ? 'Above DHM warning level' : 'Below DHM warning level';
    const trend = L.steady ? ` DHM marks it ${L.steady.toLowerCase()}.` : '';
    el.className = 'gauge-status';
    el.innerHTML = '';
    const lvl = document.createElement('span');
    lvl.className = `lvl ${cls}`;
    lvl.textContent = `${words} at ${place}.`;
    el.append(lvl, document.createTextNode(` ${L.level.toFixed(2)} m at ${time} (${age}).${trend}`));
  }
  Charts.gauge(gaugeEls.chart, { readings: g.readings, warning: g.warning, danger: g.danger, stale });
}

/* ---------- Timeline ---------- */

function goTo(i) {
  stop();
  state.idx = Math.max(0, Math.min(series().length - 1, i));
  els.scrub.value = state.idx;
  update();
}

function play() {
  if (state.timer) return stop();
  if (state.idx >= +els.scrub.max) state.idx = 0;
  els.play.textContent = 'Pause';
  state.timer = setInterval(() => {
    if (state.idx >= +els.scrub.max) return stop();
    state.idx++;
    els.scrub.value = state.idx;
    update();
  }, 650);
}

function stop() {
  clearInterval(state.timer);
  state.timer = null;
  els.play.textContent = 'Play';
}

/* ---------- Accessible data table ---------- */

function fillTable() {
  const { river, stats: st, today } = state.data;
  els.caption.textContent = `${river.river}, ${river.place}: ${state.mode === 'replay' ? 'days around the record flow' : `the last ${PAST_DAYS} days and the ${FORECAST_DAYS}-day forecast`}. Unusually high from ${fmt(st.p95)} m³/s; extreme from ${fmt(st.p99)} m³/s.`;
  els.table.innerHTML = series().map(d => `
    <tr${d.date === today ? ' class="today"' : ''}>
      <td>${fmtDate(d.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}${d.forecast ? ' <span class="tag">forecast</span>' : ''}${d.date === today ? ' <span class="tag">today</span>' : ''}</td>
      <td>${fmt(d.flow, 1)}</td>
      <td>${d.rain == null ? '–' : fmt(d.rain, 1)}</td>
      <td>${d.wind == null ? '–' : fmt(d.wind)}</td>
      <td>${LEVELS[riskLevel(d.flow, st)].name}</td>
    </tr>`).join('');
}

/* ---------- Details popover ---------- */

function showInfo(obj) {
  if (!state.data) return;
  const st = state.data.stats;
  els.infoText.textContent = obj.type === 'gauge'
    ? `This post stands in for a river gauge. The amber ring marks flow higher than 95% of days since ${st.since} (${fmt(st.p95)} m³/s). The red ring marks 99% (${fmt(st.p99)} m³/s).`
    : obj.flooded
      ? 'At the selected flow, water reaches this building in the model. The buildings are illustrations, not real addresses.'
      : 'At the selected flow, this building stays above the water in the model. The buildings are illustrations, not real addresses.';
  state.lastFocus = document.activeElement; // so focus can return when the popup closes
  els.info.hidden = false;
  els.infoClose.focus();
}

function hideInfo() {
  if (els.info.hidden) return;
  els.info.hidden = true;
  if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus();
}

/* ---------- Events ---------- */

document.querySelectorAll('button[data-river]').forEach(b => b.addEventListener('click', () => selectRiver(b.dataset.river)));
document.querySelectorAll('button[data-mode]').forEach(b => b.addEventListener('click', () => state.data && b.dataset.mode !== state.mode && setMode(b.dataset.mode)));
els.scrub.addEventListener('input', () => { stop(); state.idx = +els.scrub.value; update(); });
els.play.addEventListener('click', play);
if (els.gaugeInfo) els.gaugeInfo.addEventListener('click', () => showInfo({ type: 'gauge' }));
els.infoClose.addEventListener('click', hideInfo);
document.addEventListener('keydown', e => { if (e.key === 'Escape') { hideInfo(); Charts.hideTip(); } });

// On touch screens, explain the two-finger gesture instead of the mouse controls.
if (window.matchMedia('(pointer: coarse)').matches) {
  document.querySelector('.hint').textContent = 'Use two fingers to turn and zoom the 3D view. Tap a house or the gauge post for details.';
}

selectRiver('nepal');
