// The made-up sample, and reading a visitor's own CSV file.
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], TRAFFIC = ['Low', 'Medium', 'High'], TYPES = ['Motorcycle', 'Sedan', 'SUV', 'Van'], MAX_ROWS = 2000;
const pad = n => String(n).padStart(2, '0'), weekday = (y, m, d) => (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
export const isRush = r => r.day < 5 && [7, 8, 17, 18, 19].includes(r.hour);
export function random(seed) { let s = seed | 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---- sample ---- 650 rides in an invented city, over ten full weeks. The rules below decide the patterns. */
const WORK = [2, 1, 1, 1, 1, 3, 9, 18, 17, 9, 7, 8, 11, 10, 8, 8, 11, 18, 20, 15, 11, 9, 7, 4], REST = [8, 6, 4, 2, 1, 1, 2, 4, 6, 9, 12, 14, 15, 14, 14, 14, 14, 14, 15, 16, 15, 14, 13, 11];
export function sample(count = 650, seed = 20250) {
  const r = random(seed), bell = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r()), pick = w => { let k = r() * w.reduce((a, b) => a + b); return w.findIndex(x => (k -= x) < 0); };
  return Array.from({ length: count }, (_, id) => {
    const day = pick([15, 15, 15, 16, 19, 17, 13]), date = new Date(Date.UTC(2026, 0, 5 + day + 7 * Math.floor(r() * 10))).toISOString().slice(0, 10), hour = pick(day > 4 ? REST : WORK), min = Math.floor(r() * 60), k = pick([27, 42, 21, 10]), rush = isRush({ day, hour });
    let km; do km = Math.round(Math.exp((k ? 2.05 : 1.55) + bell() * .62) * 10) / 10; while (km < 1 || km > 40); // most rides are short
    const traffic = pick(rush ? [8, 30, 62] : hour < 6 || hour > 21 ? [80, 17, 3] : [36, 45, 19]); // rush hour brings heavy traffic
    const fare = Math.round(([2, 4, 6, 8][k] + km * [.9, 1.35, 1.85, 2.2][k]) * (rush ? 1.3 : 1) * (1 + bell() * .06) * 10) / 10; // start price, price per km, 30% more in rush hour
    const rating = Math.max(1, Math.min(5, Math.round(4.75 - (traffic * 3 + bell() * 1.8) * .24 + bell() * .55))); // slow traffic lowers the rating
    return { id, date, day, hour, min, km, fare, type: TYPES[k], traffic, rating, stated: day };
  });
}
export const toCsv = rides => 'Request time,Day of week,Distance,Fare,Vehicle type,Traffic,Rating\r\n' + rides.map(r => [`${r.date} ${pad(r.hour)}:${pad(r.min)}`, DAYS[r.stated], r.km, r.fare.toFixed(2), r.type, TRAFFIC[r.traffic], r.rating].join()).join('\r\n') + '\r\n';

/* ---- CSV ---- */
export function parseCsv(text) {
  text = text.replace(/^\ufeff/, ''); const head = text.split(/\r?\n/, 1)[0].replace(/"[^"]*"/g, ''), cut = [',', ';', '\t'].map(c => [head.split(c).length, c]).sort((a, b) => b[0] - a[0])[0][1];
  const rows = []; let row = [], cell = '', quoted = false; const end = () => { row.push(cell.trim()); cell = ''; }, line = () => { end(); if (row.some(Boolean)) rows.push(row); row = []; };
  for (let i = 0; i < text.length; i++) { const c = text[i]; if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += c; i++; } else quoted = false; } else if (c === '"' && !cell.trim()) { quoted = true; cell = ''; } else if (c === cut) end(); else if (c === '\n') line(); else if (c !== '\r') cell += c; }
  line(); return rows;
}
export function number(text) {
  let t = String(text ?? '').replace(/[^\d.,-]/g, ''); if (!/\d/.test(t)) return null;
  if (t.includes(',') && t.includes('.')) t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, ''); else if (/^-?\d+,\d{1,2}$/.test(t)) t = t.replace(',', '.'); else t = t.replace(/,/g, '');
  const n = Number(t); return Number.isFinite(n) ? n : null;
}
// Reads 2026-01-31 18:05, 31/1/2026 6:05 PM and similar. A time is required.
export function moment(text, monthFirst = false) {
  const m = String(text ?? '').trim().match(/^(\d{1,4})[-/.](\d{1,2})[-/.](\d{2,4})[T ,]+(\d{1,2})[:.](\d{2})(?:[:.]\d{2}(?:\.\d+)?)?\s*([ap]\.?m\.?)?(?:Z|[+-]\d{2}:?\d{2})?$/i); if (!m) return null;
  let [y, mo, d] = m[1].length === 4 ? [+m[1], +m[2], +m[3]] : monthFirst ? [+m[3], +m[1], +m[2]] : [+m[3], +m[2], +m[1]], h = +m[4]; if (y < 100) y += 2000; const min = +m[5];
  if (m[6]) { if (h < 1 || h > 12) return null; h = h % 12 + (/^p/i.test(m[6]) ? 12 : 0); }
  const t = new Date(Date.UTC(y, mo - 1, d)); if (h > 23 || min > 59 || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) return null;
  return { date: `${y}-${pad(mo)}-${pad(d)}`, day: weekday(y, mo, d), hour: h, min };
}
// In dates like 3/14/2026 the second part is above 12, so the month must come first.
export const monthFirst = values => { let a = 0, b = 0; for (const v of values) { const m = String(v).match(/^(\d{1,2})[-/.](\d{1,2})[-/.]\d/); if (m) { a = Math.max(a, +m[1]); b = Math.max(b, +m[2]); } } return b > 12 && a <= 12; };

export const FIELDS = { time: ['Date and time', /time|date|when|request|pickup.?at|start/i, true], km: ['Distance', /dist|miles|\bkm\b|kilomet/i, true], fare: ['Fare', /fare|price|amount|cost|total/i, true], type: ['Vehicle type', /vehicle|\bcar\b|type/i], traffic: ['Traffic', /traffic/i], rating: ['Rating', /rating|stars|score/i], stated: ['Day of week', /day.?of.?week|weekday|^day$/i] };
export function guess(head) { const used = new Set(), out = {}; for (const k of ['stated', 'km', 'fare', 'traffic', 'rating', 'type', 'time']) { const i = head.findIndex((h, j) => !used.has(j) && FIELDS[k][1].test(h)); out[k] = i; if (i >= 0) used.add(i); } return out; }
const level = t => /^(l|light|1$)/i.test(t) ? 0 : /^(m|mod|2$)/i.test(t) ? 1 : /^(h|heavy|3$)/i.test(t) ? 2 : null, dayOf = t => { const i = t ? DAYS.findIndex(d => t.length > 1 && d.toLowerCase().startsWith(t.toLowerCase().slice(0, 3))) : -1; return i < 0 ? null : i; };
// Turns rows into rides. Rows without a readable time, distance or fare are only counted.
export function build(rows, cols, us = monthFirst(rows.slice(1).map(r => r[cols.time]))) {
  let list = rows.slice(1), total = list.length, skipped = 0; const get = (r, k) => cols[k] >= 0 ? (r[cols[k]] ?? '').trim() : '';
  if (total > MAX_ROWS) { const r = random(1), keep = list.map((_, i) => [r(), i]).sort((a, b) => a[0] - b[0]).slice(0, MAX_ROWS).map(x => x[1]).sort((a, b) => a - b); list = keep.map(i => list[i]); }
  const rides = [], names = new Map();
  for (const row of list) {
    const t = moment(get(row, 'time'), us), km = number(get(row, 'km')), fare = number(get(row, 'fare')); if (!t || km == null || fare == null) { skipped++; continue; }
    const rate = number(get(row, 'rating')), type = get(row, 'type').slice(0, 24) || null; if (type) names.set(type, (names.get(type) || 0) + 1);
    rides.push({ id: rides.length, ...t, km, fare, type, traffic: level(get(row, 'traffic')), rating: rate != null && rate >= .5 && rate <= 5 ? Math.max(1, Math.round(rate)) : null, stated: dayOf(get(row, 'stated')) });
  }
  const top = [...names].sort((a, b) => b[1] - a[1]).map(x => x[0]); if (top.length > 6) for (const r of rides) if (r.type && top.indexOf(r.type) > 4) r.type = 'Other';
  return { rides, skipped, total };
}
