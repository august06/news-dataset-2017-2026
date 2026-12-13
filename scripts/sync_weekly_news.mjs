import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const ROOT = process.cwd();
const WEEKS_DIR = path.join(ROOT, 'weeks');
const ALL_GZ_PATH = path.join(ROOT, 'red_news_all.json.gz');
const MANIFEST_PATH = path.join(ROOT, 'manifest.json');
const FF_URL = 'https://nfs.faireconomy.media/ff_calendar_thisweek.json';

function getIsoWeekInfoFromVNDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNum = dt.getUTCDay() || 7;
  const mon = new Date(dt.getTime() - (dayNum - 1) * 86400000);
  const sun = new Date(mon.getTime() + 6 * 86400000);
  const thu = new Date(dt.getTime() + (4 - dayNum) * 86400000);
  const yearStart = new Date(Date.UTC(thu.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((thu - yearStart) / 86400000) + 1) / 7);
  const fmt = (t) => `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
  return {
    weekKey: `${thu.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`,
    weekStart: fmt(mon),
    weekEnd: fmt(sun)
  };
}

function toVN(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  const ts = d.getTime();
  const vn = new Date(ts + 7 * 3600 * 1000);
  const date = `${vn.getUTCFullYear()}-${String(vn.getUTCMonth() + 1).padStart(2, '0')}-${String(vn.getUTCDate()).padStart(2, '0')}`;
  const time = `${String(vn.getUTCHours()).padStart(2, '0')}:${String(vn.getUTCMinutes()).padStart(2, '0')}`;
  return { ts, date, time, ...getIsoWeekInfoFromVNDate(date) };
}

async function main() {
  const res = await fetch(FF_URL, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`Forex Factory HTTP ${res.status}`);
  const raw = await res.json();
  const redItems = (Array.isArray(raw) ? raw : []).filter((x) => String(x?.impact || '').toLowerCase() === 'high');

  const existing = fs.existsSync(ALL_GZ_PATH)
    ? JSON.parse(zlib.gunzipSync(fs.readFileSync(ALL_GZ_PATH)).toString('utf8'))
    : { events: [] };

  const map = new Map();
  for (const e of (existing.events || [])) {
    const key = `${e.d}_${e.t}_${e.c}_${String(e.e || '').toLowerCase()}`;
    map.set(key, e);
  }

  let touchedWeeks = new Set();
  for (const item of redItems) {
    const vn = toVN(item.date);
    if (!vn) continue;
    const curr = String(item.country || 'USD').trim().toUpperCase();
    const title = String(item.title || '').trim();
    if (!title) continue;
    const key = `${vn.date}_${vn.time}_${curr}_${title.toLowerCase()}`;
    const prev = map.get(key);
    map.set(key, {
      d: vn.date,
      t: vn.time,
      ts: vn.ts,
      w: vn.weekKey,
      c: curr,
      e: title,
      a: String(item.actual || prev?.a || '').trim(),
      f: String(item.forecast || prev?.f || '').trim(),
      p: String(item.previous || prev?.p || '').trim()
    });
    touchedWeeks.add(vn.weekKey);
  }

  const allEvents = Array.from(map.values()).sort((a, b) => a.ts - b.ts || a.c.localeCompare(b.c));
  fs.mkdirSync(WEEKS_DIR, { recursive: true });

  for (const wk of touchedWeeks) {
    const wkEvents = allEvents.filter((e) => e.w === wk);
    if (wkEvents.length === 0) continue;
    const info = getIsoWeekInfoFromVNDate(wkEvents[0].d);
    const wObj = {
      weekKey: wk,
      weekStart: info.weekStart,
      weekEnd: info.weekEnd,
      impact: 'High',
      timezone: 'UTC+7 (Asia/Ho_Chi_Minh)',
      count: wkEvents.length,
      events: wkEvents.map((e) => ({
        date: e.d, time: e.t, ts: e.ts, curr: e.c, event: e.e, impact: 'High', actual: e.a, forecast: e.f, previous: e.p
      }))
    };
    fs.writeFileSync(path.join(WEEKS_DIR, `${wk}.json`), JSON.stringify(wObj, null, 2), 'utf8');
  }

  const gz = zlib.gzipSync(JSON.stringify({
    version: 1, impact: 'High', timezone: 'UTC+7', updatedAt: new Date().toISOString(), count: allEvents.length, events: allEvents
  }), { level: 9 });
  fs.writeFileSync(ALL_GZ_PATH, gz);

  const byYear = {};
  for (const e of allEvents) {
    const yr = e.d.slice(0, 4);
    if (!byYear[yr]) byYear[yr] = { weeks: new Set(), redEvents: 0, usdRedEvents: 0 };
    byYear[yr].weeks.add(e.w);
    byYear[yr].redEvents++;
    if (e.c === 'USD') byYear[yr].usdRedEvents++;
  }
  const byYearClean = {};
  for (const [yr, st] of Object.entries(byYear).sort((a, b) => b[0].localeCompare(a[0]))) {
    byYearClean[yr] = { weeks: st.weeks.size, redEvents: st.redEvents, usdRedEvents: st.usdRedEvents };
  }
  const manifest = {
    version: 1,
    source: 'Forex Factory (High Impact / Red News Only)',
    timezone: 'UTC+7 (Asia/Ho_Chi_Minh)',
    updatedAt: new Date().toISOString(),
    fromDate: allEvents[0]?.d || '',
    toDate: allEvents[allEvents.length - 1]?.d || '',
    totalWeeks: new Set(allEvents.map((e) => e.w)).size,
    totalRedEvents: allEvents.length,
    usdRedEvents: allEvents.filter((e) => e.c === 'USD').length,
    archiveGzipKB: Math.round(gz.length / 1024),
    byYear: byYearClean
  };
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`Synced ${redItems.length} red events across ${touchedWeeks.size} weeks (total: ${allEvents.length})`);
}

main().catch((err) => { console.error(err); process.exit(1); });
