/* data.js: loads and analyses river data for "The Warning".
   Case-study rivers: the rain-fed Bagmati and the glacier-fed Trishuli.
   Open-Meteo needs no API key, so nothing secret lives here. */

const RIVERS = {
  nepal: {
    key: 'nepal',
    river: TR('Bagmati River', 'बागमती नदी'),
    place: TR('Chobhar, south of Kathmandu, Nepal', 'चोभार, काठमाडौँको दक्षिण, नेपाल'),
    // GloFAS works on a 5 km grid. 27.70, 85.32 landed on a small stream (typical day about 1 m³/s,
    // no real peak in Sept 2024). This cell is the Bagmati at Chobhar and Khokana, where the
    // Kathmandu Valley drains out: typical day about 6 m³/s and a peak of about 705 m³/s on
    // 28 Sep 2024 (checked in the Open-Meteo flood API, 7 Dec 2026, data 2015 to 2024).
    lat: 27.675, lon: 85.275,
    landscape: 'lowland', // a city on the floor of the Kathmandu Valley
    season: TR('Floods here mostly come in the June to September monsoon, when heavy rain falls on steep mountain slopes.', 'यहाँ बाढी प्रायः जुनदेखि सेप्टेम्बरसम्मको मनसुनमा आउँछ, जब भिराला पहाडमा भारी वर्षा हुन्छ।'),
    official: { name: TR('Department of Hydrology and Meteorology, Nepal', 'जल तथा मौसम विज्ञान विभाग, नेपाल'), url: 'https://www.dhm.gov.np/' },
    // DHM river gauge in central Kathmandu, read through Nepal's BIPAD portal (checked 16 Nov 2026)
    dhm: { station: 97, name: TR('Bagmati River at Gaurighat', 'गौरीघाटमा बागमती नदी'), place: TR('Gaurighat', 'गौरीघाट') },
    samplePeakMonth: 7.5
  },
  trishuli: {
    key: 'trishuli',
    river: TR('Trishuli River', 'त्रिशूली नदी'),
    place: TR('Trishuli Bazar, Nuwakot, Nepal', 'त्रिशूली बजार, नुवाकोट, नेपाल'),
    // Checked on 16 Nov 2026: this GloFAS cell (27.925, 85.125) is on the main river,
    // with a median daily flow of about 57 m³/s and monsoon peaks near 900 m³/s (2015–2025).
    lat: 27.92, lon: 85.15,
    landscape: 'mountain',
    season: TR('Floods here come in the June to September monsoon, when rain adds to snow and glacier melt. Bursting glacial lakes and collapsing ice upstream can also send sudden floods with no rain at all, which this model cannot forecast.', 'यहाँ बाढी जुनदेखि सेप्टेम्बरसम्मको मनसुनमा आउँछ, जब हिउँ र हिमनदी पग्लिएको पानीमा वर्षा थपिन्छ। माथिल्लो भागमा हिमताल फुट्दा वा हिउँ खस्दा वर्षा नभई पनि अचानक बाढी आउन सक्छ, जसको पूर्वानुमान यो मोडलले गर्न सक्दैन।'),
    official: { name: TR('Department of Hydrology and Meteorology, Nepal', 'जल तथा मौसम विज्ञान विभाग, नेपाल'), url: 'https://www.dhm.gov.np/' },
    // DHM river gauge on the Trishuli below Nuwakot, read through BIPAD (checked 16 Nov 2026)
    dhm: { station: 67, name: TR('Trishuli River at Kali Khola', 'काली खोलामा त्रिशूली नदी'), place: TR('Kali Khola', 'काली खोला') },
    samplePeakMonth: 7.3
  }
};

const HISTORY_START = '1995-01-01';
const PAST_DAYS = 30;
const FORECAST_DAYS = 16;

const isoDate = d => d.toISOString().slice(0, 10);
const addDays = (d, n) => { const x = new Date(d); x.setUTCDate(x.getUTCDate() + n); return x; };

/* Fetches JSON, keeping a copy in sessionStorage for this browser tab.
   Switching rivers back and forth then reuses the copy instead of asking the API again.
   If storage is full or blocked, it simply fetches every time. */
async function getJSON(url) {
  try {
    const cached = sessionStorage.getItem(url);
    if (cached) return JSON.parse(cached);
  } catch (e) { /* storage unavailable: fetch instead */ }

  const res = await fetch(url);
  if (!res.ok) throw new Error(`${new URL(url).host} replied ${res.status}`);
  const json = await res.json();
  try { sessionStorage.setItem(url, JSON.stringify(json)); } catch (e) { /* too big or blocked: fine */ }
  return json;
}

/* Loads 30 years of history, the last 30 days plus forecast, and weather.
   If anything fails, falls back to clearly labelled sample data. */
async function loadRiver(key) {
  const r = RIVERS[key];
  const loc = `latitude=${r.lat}&longitude=${r.lon}`;
  const histEnd = isoDate(addDays(new Date(), -(PAST_DAYS + 5)));
  try {
    const [hist, recent, weather] = await Promise.all([
      getJSON(`https://flood-api.open-meteo.com/v1/flood?${loc}&daily=river_discharge&start_date=${HISTORY_START}&end_date=${histEnd}`),
      getJSON(`https://flood-api.open-meteo.com/v1/flood?${loc}&daily=river_discharge&past_days=${PAST_DAYS}&forecast_days=${FORECAST_DAYS}`),
      getJSON(`https://api.open-meteo.com/v1/forecast?${loc}&daily=precipitation_sum,wind_speed_10m_max&past_days=${PAST_DAYS}&forecast_days=${FORECAST_DAYS}&timezone=auto`)
    ]);
    return analyse(r, hist.daily, recent.daily, weather.daily, 'live');
  } catch (err) {
    const saved = fromSaved(key, r, err.message);
    if (saved) {
      console.warn(`Live data for ${r.river} unavailable, using the copy saved on ${saved.savedOn}.`, err);
      return saved;
    }
    console.warn(`Live data for ${r.river} unavailable and no saved copy, using sample data.`, err);
    const s = makeSample(r, histEnd);
    return analyse(r, s.hist, s.recent, s.weather, 'sample', err.message);
  }
}

/* Builds the same dataset shape as analyse() from data/saved-rivers.js, a real download
   kept in the repo. Returns null if that file is missing. */
function fromSaved(key, r, error) {
  const s = typeof window !== 'undefined' && window.SAVED_RIVERS && window.SAVED_RIVERS[key];
  if (!s) return null;
  const today = s.savedOn;
  return {
    river: r,
    stats: { ...s.stats, sorted: s.quant },
    days: s.days.map(([date, flow, rain, wind]) => ({ date, flow, rain, wind, forecast: date > today })),
    replay: s.replay.map(([date, flow]) => ({ date, flow, rain: null, wind: null, forecast: false })),
    today,
    savedOn: s.savedOn,
    source: 'saved',
    error,
    context: {
      ...s.context,
      bins: s.context.bins.map(b => ({ ...b, count: Math.round(b.share * s.n) }))
    }
  };
}

function analyse(r, histDaily, recentDaily, weatherDaily, source, error = null) {
  const times = histDaily.time;
  const flows = histDaily.river_discharge;
  const valid = [];
  let maxI = -1;
  flows.forEach((v, i) => {
    if (v == null) return;
    valid.push(v);
    if (maxI < 0 || v > flows[maxI]) maxI = i;
  });
  if (valid.length < 365) throw new Error('not enough river history at these coordinates');

  const sorted = valid.sort((a, b) => a - b);
  const at = p => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
  const stats = {
    p50: at(0.5), p95: at(0.95), p99: at(0.99),
    max: flows[maxI], maxDate: times[maxI],
    since: times[0].slice(0, 4), sorted
  };

  const weatherByDate = {};
  weatherDaily.time.forEach((t, i) => {
    weatherByDate[t] = { rain: weatherDaily.precipitation_sum[i], wind: weatherDaily.wind_speed_10m_max[i] };
  });

  const today = isoDate(new Date());
  const days = recentDaily.time
    .map((t, i) => ({
      date: t,
      flow: recentDaily.river_discharge[i],
      rain: weatherByDate[t] ? weatherByDate[t].rain : null,
      wind: weatherByDate[t] ? weatherByDate[t].wind : null,
      forecast: t > today
    }))
    .filter(d => d.flow != null);

  // Three weeks around the highest flow on record, for replay mode.
  const replay = [];
  for (let i = Math.max(0, maxI - 14); i < Math.min(times.length, maxI + 8); i++) {
    if (flows[i] != null) replay.push({ date: times[i], flow: flows[i], rain: null, wind: null, forecast: false });
  }

  return { river: r, stats, days, replay, today, source, error, context: buildContext(times, flows, stats) };
}

/* ---------- Thirty years of context, for the analysis charts ---------- */

/* ---------- Measured river level from DHM, through Nepal's BIPAD portal ----------
   BIPAD answers browser requests from any website and needs no key (tested 16 Nov 2026).
   DHM sets the warning and danger levels for each gauge; this site only displays them.
   Readings are never cached, so the page always shows the newest available. */
const BIPAD = 'https://bipadportal.gov.np/api/v1/river/';
const STALE_HOURS = 3; // older than this, the reading is not shown as current

async function loadDHM(dhm) {
  const res = await fetch(`${BIPAD}?format=json&station=${dhm.station}&ordering=-water_level_on&limit=300`);
  if (!res.ok) throw new Error(`BIPAD replied ${res.status}`);
  const json = await res.json();
  const rows = (json.results || [])
    .filter(r => r.waterLevel != null && r.waterLevelOn)
    .map(r => ({ t: new Date(r.waterLevelOn), level: r.waterLevel, warning: r.warningLevel, danger: r.dangerLevel, status: r.status, steady: r.steady }))
    .sort((a, b) => a.t - b.t);
  if (!rows.length) throw new Error('no readings for this station');
  const latest = rows[rows.length - 1];
  const from = latest.t - 48 * 3600e3;
  return {
    name: dhm.name,
    readings: rows.filter(r => r.t >= from),
    latest,
    warning: latest.warning,
    danger: latest.danger,
    ageHours: (Date.now() - latest.t) / 3600e3
  };
}

/* Value at percentile p (0 to 1) of an already sorted array. */
const quantile = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];

function buildContext(times, flows, stats) {
  // 1. Seasonal pattern: the 10th, 50th and 90th percentile of daily flow in each month
  const byMonth = Array.from({ length: 12 }, () => []);
  // 2. Biggest flow each year (complete years only, so a half-year never looks like a quiet year)
  const byYear = {};
  times.forEach((t, i) => {
    const v = flows[i];
    if (v == null) return;
    byMonth[+t.slice(5, 7) - 1].push(v);
    const y = t.slice(0, 4);
    const yr = byYear[y] || (byYear[y] = { year: +y, n: 0, max: -1, date: t });
    yr.n++;
    if (v > yr.max) { yr.max = v; yr.date = t; }
  });
  const seasonal = byMonth.map((vals, m) => {
    const s = vals.slice().sort((a, b) => a - b);
    return { month: m, p10: quantile(s, 0.1), p50: quantile(s, 0.5), p90: quantile(s, 0.9), n: s.length };
  });
  const annual = Object.values(byYear).filter(y => y.n >= 330).map(({ year, max, date }) => ({ year, max, date }));

  // 3. Distribution: share of days in bins of equal width on a log scale.
  // Days at or near zero go into the first bin, so nothing is dropped.
  const sorted = stats.sorted;
  const positive = sorted.filter(v => v > 0);
  const lo = Math.log10(Math.max(quantile(positive, 0.001), 0.01));
  const hi = Math.log10(sorted[sorted.length - 1]);
  const nBins = 28;
  const width = (hi - lo) / nBins;
  const bins = Array.from({ length: nBins }, (_, i) => ({ from: 10 ** (lo + i * width), to: 10 ** (lo + (i + 1) * width), count: 0 }));
  sorted.forEach(v => {
    const i = v <= 0 ? 0 : Math.min(nBins - 1, Math.max(0, Math.floor((Math.log10(v) - lo) / width)));
    bins[i].count++;
  });
  bins.forEach(b => { b.share = b.count / sorted.length; });

  return { seasonal, annual, bins, logRange: [lo, hi] };
}

/* Share of past days with flow at or below v (0 to 1). */
function percentRank(v, sorted) {
  let lo = 0, hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] <= v) lo = mid + 1; else hi = mid;
  }
  return lo / sorted.length;
}

/* 0 = normal, 1 = unusually high (top 5% of days), 2 = extreme (top 1%). */
function riskLevel(v, s) {
  return v >= s.p99 ? 2 : v >= s.p95 ? 1 : 0;
}

/* Maps flow to a 0–1 water height: 0 = a typical day, 1 = the record flood.
   A log scale keeps small rivers and big floods on the same visual range. */
function flowToLevel(v, s) {
  if (v <= s.p50) return Math.max(-0.15, (v / s.p50 - 1) * 0.3);
  return Math.min(1.15, Math.log(v / s.p50) / Math.log(s.max / s.p50));
}

/* The early warning: first forecast day that crosses a threshold, and the forecast peak. */
function forecastWarning(data) {
  const s = data.stats;
  const future = data.days.filter(d => d.forecast);
  const first = future.find(d => riskLevel(d.flow, s) > 0);
  if (!first) return null;
  const peak = future.reduce((a, b) => (b.flow > a.flow ? b : a));
  return { first, peak, level: riskLevel(peak.flow, s) };
}

/* Offline fallback: seasonal random flows so the site still works without the internet.
   The interface always says when this is being shown. */
function makeSample(r, histEnd) {
  let seed = r.key === 'nepal' ? 1234567 : 7654321;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const base = r.key === 'nepal' ? 35 : 60;
  let storm = 1;
  const flowFor = d => {
    const month = d.getUTCMonth() + d.getUTCDate() / 31;
    const season = Math.exp(1.1 * Math.cos(((month - r.samplePeakMonth) / 12) * 2 * Math.PI));
    storm = rnd() < 0.02 ? 2 + rnd() * 5 : 1 + (storm - 1) * 0.75;
    return +(base * season * storm * (0.85 + rnd() * 0.3)).toFixed(1);
  };
  const series = (start, end) => {
    const time = [], flow = [];
    for (let d = new Date(start + 'T00:00:00Z'); isoDate(d) <= end; d = addDays(d, 1)) {
      time.push(isoDate(d));
      flow.push(flowFor(d));
    }
    return { time, river_discharge: flow };
  };
  const now = new Date();
  const hist = series(HISTORY_START, histEnd);
  const recent = series(isoDate(addDays(now, -PAST_DAYS)), isoDate(addDays(now, FORECAST_DAYS - 1)));
  const weather = {
    time: recent.time,
    precipitation_sum: recent.river_discharge.map(f => +Math.max(0, (f / base - 1) * 12 + rnd() * 4 - 1).toFixed(1)),
    wind_speed_10m_max: recent.time.map(() => +(8 + rnd() * 30).toFixed(1))
  };
  return { hist, recent, weather };
}
