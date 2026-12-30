import { sample, toCsv, parseCsv, guess, build, monthFirst, FIELDS, DAYS, TRAFFIC, MAX_ROWS } from './data.js';
import { question, available, kinds, check, VIEWS, CHECKS, ORIGINAL, plural } from './stats.js';
import { createDots } from './dots.js';

const $ = id => document.getElementById(id), KEY = 'ride-sharing-v1', still = matchMedia('(prefers-reduced-motion: reduce)'), esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), pad = n => String(n).padStart(2, '0');
const SAMPLE = { own: false, name: 'Made-up sample', rides: sample(), skipped: 0, total: 650, cur: 'RM', unit: 'km' }, NONE = { days: '', type: '', traffic: '' };
const read = (s, k) => { try { return JSON.parse(window[s].getItem(k)); } catch { return null; } }, write = (s, k, v) => { try { v == null ? window[s].removeItem(k) : window[s].setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

// The visitor's own rides stay in this tab. Everything else that is saved is only which page part was open.
let D = restore() || SAMPLE, prefs = { view: 'time', check: 'missing', ...read('localStorage', KEY) }, filter = { ...NONE }, original = !D.own, page = '', file = null, shown = null;
if (!VIEWS[prefs.view]) prefs.view = 'time'; if (!CHECKS[prefs.check]) prefs.check = 'missing';
function restore() { const o = read('sessionStorage', KEY); if (!o || typeof o.text !== 'string' || !o.cols) return null; try { const rows = parseCsv(o.text), b = build(rows, o.cols, o.us); return b.rides.length ? { own: true, name: String(o.name), cur: String(o.cur).slice(0, 4), unit: o.unit === 'miles' ? 'miles' : 'km', ...b } : null; } catch { return null; } }
const keep = () => write('localStorage', KEY, { view: prefs.view, check: prefs.check });
let timer; const toast = t => { $('toast').textContent = t; clearTimeout(timer); timer = setTimeout(() => { $('toast').textContent = ''; }, 5000); };
const dots = createDots($('dots'), $('tip'), still), units = () => ({ cur: D.cur, unit: D.unit }), money = v => `${D.cur}${v.toFixed(2)}`;
const passes = r => (!filter.days || (r.day > 4) === (filter.days === 'weekend')) && (!filter.type || r.type === filter.type) && (!filter.traffic || r.traffic === +filter.traffic), active = () => Object.values(filter).filter(Boolean).length;
const about = d => { const r = d.ride; return [`${DAYS[r.day]} ${r.hour}:${pad(r.min)}`, [r.type, `${r.km} ${D.unit}`, money(r.fare), r.rating && plural(r.rating, 'star'), r.traffic != null && `${TRAFFIC[r.traffic].toLowerCase()} traffic`].filter(Boolean).join(', ')]; };
const pills = (list, now, label) => { $('pills').setAttribute('aria-label', label); $('pills').innerHTML = Object.entries(list).map(([k, t]) => `<button data-pill="${k}" aria-pressed="${k === now}">${t}</button>`).join(''); };

/* ---- explore ---- */
function renderExplore(instant) {
  const views = available(D.rides); if (!views.includes(prefs.view)) prefs.view = views[0]; const rides = D.rides.filter(passes), n = active();
  pills(Object.fromEntries(views.map(v => [v, VIEWS[v]])), prefs.view, 'Questions'); $('tools').innerHTML = `<button class="chip${n ? ' on' : ''}" id="filter">${n ? `Filter: ${n} on` : 'Filter'}</button><button class="chip" id="numbers"${rides.length ? '' : ' hidden'}>Show the numbers</button><span class="tag">${esc(D.name)}, ${n ? `${rides.length.toLocaleString('en')} of ${D.rides.length.toLocaleString('en')} rides` : plural(D.rides.length, 'ride')}</span>`;
  $('none').hidden = rides.length > 0; if (!rides.length) { shown = null; $('q').textContent = 'No rides match'; $('a').textContent = 'Try fewer filters.'; $('none').innerHTML = '<button class="main" id="clear">Clear the filters</button>'; dots.show([], { labels: [''] }, null, instant); return; }
  const v = shown = question(prefs.view, rides, units()), list = v.only ? rides.filter(v.only) : rides; $('q').textContent = v.q; $('a').textContent = v.a; $('dots').setAttribute('aria-label', `${plural(list.length, 'dot')}, one for each ride. ${v.a} Use the arrow keys to read single rides.`);
  const items = list.map(r => ({ key: r.id, ride: r, hot: !!v.hot(r), group: v.group?.(r), px: r.km, py: r.fare })).sort((a, b) => b.hot - a.hot || a.key - b.key);
  dots.show(items, { ...v, fx: t => `${t} ${D.unit}`, fy: t => `${D.cur}${t}` }, about, instant);
}
/* ---- data check ---- */
function renderCheck(instant) {
  const c = original ? ORIGINAL[prefs.check] : check(prefs.check, D, units()); shown = null; $('none').hidden = true; pills(CHECKS, prefs.check, 'Checks'); $('q').textContent = c.q; $('a').textContent = c.a;
  $('tools').innerHTML = `<div class="switch" role="group" aria-label="Which data"><button data-src="1" aria-pressed="${original}">Original project</button><button data-src="0" aria-pressed="${!original}">${D.own ? 'My data' : 'New sample'}</button></div><button class="chip" id="why">Why check?</button>`;
  const flags = c.flags || Array.from({ length: c.n }, (_, i) => i < c.bad), bad = flags.filter(Boolean).length, items = flags.map((f, i) => ({ key: i, hot: f, group: f ? 1 : 0 })); if (!flags.length) { $('none').hidden = false; $('none').textContent = 'Nothing to show for this check.'; }
  $('dots').setAttribute('aria-label', `${plural(flags.length, 'dot')}. ${c.names[0]}: ${flags.length - bad}. ${c.names[1]}: ${bad}.`); dots.show(items, flags.length ? { labels: c.names, counts: [flags.length - bad, bad] } : { labels: [''] }, null, instant);
}
/* ---- dialogs ---- */
const dialog = $('dialog'), openDialog = (title, body) => { $('dBody').innerHTML = `<div class="top"><h2 id="dTitle">${title}</h2><button class="plain" data-close>Close</button></div>${body}`; dialog.showModal(); }; dialog.onclick = e => { if (e.target === dialog || e.target.closest('[data-close]')) dialog.close(); };
const table = ([head, ...rows]) => `<table>${head[1] ? `<thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
const strength = v => Math.abs(v) < .1 ? 'None' : Math.abs(v) < .3 ? 'Weak' : Math.abs(v) < .6 ? 'Medium' : 'Strong';
function numbers() { const v = shown; if (!v) return; openDialog(v.q, table(v.table) + (v.links?.length ? `<h3>What moves with the fare</h3><p class="hint">1 means both always rise together. 0 means no straight-line link.</p><table><tbody>${v.links.map(([n, c]) => `<tr><th scope="row">${n}</th><td>${strength(c)}, ${c.toFixed(2)}<svg class="bar" aria-hidden="true"><rect height="8" rx="4" width="${Math.abs(c) * 100}%"/></svg></td></tr>`).join('')}</tbody></table>` : '')); }
function filters() {
  const types = kinds(D.rides).sort(), traffic = D.rides.some(r => r.traffic != null), sel = (k, name, all, list) => `<label>${name}<select data-f="${k}"><option value="">${all}</option>${list.map(([v, t]) => `<option value="${esc(v)}"${String(filter[k]) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  openDialog('Filter the rides', `<div class="fields">${sel('days', 'Days', 'All days', [['weekday', 'Weekdays'], ['weekend', 'Weekends']])}${types.length ? sel('type', 'Vehicle', 'All vehicles', types.map(t => [t, t])) : ''}${traffic ? sel('traffic', 'Traffic', 'Any traffic', TRAFFIC.map((t, i) => [i, t])) : ''}</div><div class="acts"><button class="main" data-close>Show rides</button><button class="plain" id="clear">Clear the filters</button></div>`);
}
dialog.onchange = e => { const k = e.target.dataset.f; if (k) { filter[k] = e.target.value; renderExplore(); } };
const clear = () => { filter = { ...NONE }; dialog.close(); renderExplore(); };
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const { pill, src } = b.dataset;
  if (pill) { if (page === 'check') { prefs.check = pill; renderCheck(); } else { prefs.view = pill; renderExplore(); } keep(); $('pills').querySelector(`[data-pill=${pill}]`).focus({ preventScroll: true }); }
  else if (src) { original = src === '1'; renderCheck(); $('tools').querySelector(`[data-src="${src}"]`).focus({ preventScroll: true }); }
  else if (b.id === 'filter') filters(); else if (b.id === 'numbers') numbers(); else if (b.id === 'clear') clear();
  else if (b.id === 'why') openDialog('Why check the data?', '<p>A chart can look right even when its data means nothing. The original project drew charts of fares, distances and ratings. Its spreadsheet still holds the formulas that filled it in with random numbers.</p><p class="gap">So those charts say nothing about real passengers. These five checks would have shown it.</p><p class="hint gap">Only totals from the original spreadsheet are used here.</p>'); });
$('dots').onkeydown = e => { const s = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!s || page !== 'explore' || !dots.count) return; e.preventDefault(); const d = dots.choose((dots.picked + s + dots.count) % dots.count); $('dots').setAttribute('aria-label', about(d).join('. ')); };

/* ---- my data ---- */
function renderData() {
  $('v-data').innerHTML = `<h1>Explore your own rides</h1><p class="lead">Open a CSV file. It is read in this browser and never uploaded.</p>
  <div class="box drop" id="drop"><strong>Drop a CSV file here</strong><button class="main" id="pick">Choose a file</button><input type="file" id="file" accept=".csv,.txt,.tsv,text/csv" hidden><p class="hint">It needs a date with a time, a distance and a fare. Please remove names and other personal details first.</p></div><p class="error" id="fileError" role="alert"></p><div id="map"></div>
  ${D.own ? `<div class="box"><h2>${esc(D.name)} is open</h2><p>${plural(D.rides.length, 'ride')}${D.skipped ? `, and ${plural(D.skipped, 'row')} left out` : ''}. It is forgotten when you close this tab.</p><div class="acts"><a class="main" href="#/">Explore it</a><button class="plain" data-do="sample">Back to the sample</button></div></div>` : ''}
  <div class="box"><h2>No file at hand?</h2><p>Save the sample as a CSV file and change it in a spreadsheet.</p><div class="acts"><button class="plain" data-do="save">Save the sample</button></div></div>`; if (file) renderMap();
  const drop = $('drop'), input = $('file'); $('pick').onclick = () => input.click(); input.onchange = () => { open(input.files[0]); input.value = ''; }; drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = () => drop.classList.remove('over'); drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); open(e.dataTransfer.files[0]); };
}
const fail = t => { $('fileError').textContent = t; };
async function open(f) {
  if (!f) return; fail(''); file = null; $('map').innerHTML = ''; if (/\.(xlsx?|ods|numbers)$/i.test(f.name)) return fail('This is a spreadsheet file. Please save it as CSV first, then open that file.'); if (f.size > 8e6) return fail('This file is larger than 8 MB. Please use a smaller one.');
  let text; try { text = await f.text(); } catch { return fail('This file could not be read.'); } if (text.includes('\0')) return fail('This is not a CSV text file.'); const rows = parseCsv(text); if (rows.length < 2 || rows[0].length < 3) return fail('No rides found. The first row needs column names, with one ride in each row below.');
  file = { name: f.name.slice(0, 60), text, rows, cols: guess(rows[0]), us: monthFirst(rows.slice(1).map(r => r[guess(rows[0]).time])), unit: rows[0].some(h => /mile/i.test(h)) ? 'miles' : 'km', cur: rows[0].join().match(/\$|€|£|¥|RM/)?.[0] || '' }; renderMap(); $('map').querySelector('h2').scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
}
function renderMap() {
  const h = file.rows[0]; $('map').innerHTML = `<div class="box"><h2>Check the columns of ${esc(file.name)}</h2><p>${plural(file.rows.length - 1, 'row')} found.${file.rows.length - 1 > MAX_ROWS ? ` ${MAX_ROWS.toLocaleString('en')} of them, chosen at random, will be shown.` : ''}</p><div class="fields">${Object.entries(FIELDS).map(([k, [n, , need]]) => `<label><span>${n}${need ? '' : ' <small>optional</small>'}</span><select data-col="${k}"><option value="-1">${need ? 'Choose a column' : 'Not in this file'}</option>${h.map((t, i) => `<option value="${i}"${file.cols[k] === i ? ' selected' : ''}>${esc(t || `Column ${i + 1}`)}</option>`).join('')}</select></label>`).join('')}<label>Date order<select id="us"><option value="0">Day, then month</option><option value="1"${file.us ? ' selected' : ''}>Month, then day</option></select></label><label>Distance unit<select id="unit"><option>km</option><option${file.unit === 'miles' ? ' selected' : ''}>miles</option></select></label><label>Currency<input type="text" id="cur" maxlength="4" value="${esc(file.cur)}" autocomplete="off"></label></div><p class="error" id="mapError" role="alert"></p><div class="acts"><button class="main" data-do="use">Explore these rides</button><button class="plain" data-do="cancel">Cancel</button></div></div>`;
}
$('v-data').addEventListener('change', e => { const t = e.target; if (!file) return; if (t.dataset.col) { file.cols[t.dataset.col] = +t.value; if (t.dataset.col === 'time') { file.us = monthFirst(file.rows.slice(1).map(r => r[+t.value])); $('us').value = +file.us; } } else if (t.id === 'us') file.us = t.value === '1'; else if (t.id === 'unit') file.unit = t.value; }); $('v-data').addEventListener('input', e => { if (e.target.id === 'cur' && file) file.cur = e.target.value; });
function use() {
  const say = t => { $('mapError').textContent = t; }, miss = Object.entries(FIELDS).filter(([k, f]) => f[2] && file.cols[k] < 0).map(([, f]) => f[0].toLowerCase()); if (miss.length) return say(`Please choose a column for: ${miss.join(', ')}.`); const b = build(file.rows, file.cols, file.us); if (!b.rides.length) return say('No row has a readable date with a time, a distance and a fare. Please check the columns and the date order.');
  const { name, text, cols, us, cur, unit } = file; D = { own: true, name, cur: cur.trim(), unit, ...b }; const saved = write('sessionStorage', KEY, { name, text, cols, us, cur: cur.trim(), unit }); if (!saved) write('sessionStorage', KEY, null); file = null; filter = { ...NONE }; original = false; location.hash = '#/'; toast(b.skipped ? `${plural(b.rides.length, 'ride')} opened, ${plural(b.skipped, 'row')} left out.` : `${plural(b.rides.length, 'ride')} opened.`);
}
function toSample() { D = SAMPLE; file = null; filter = { ...NONE }; original = true; write('sessionStorage', KEY, null); }
const DO = { use, cancel() { file = null; renderData(); }, sample() { toSample(); location.hash = '#/'; toast('The sample is back.'); }, reset() { toSample(); prefs = { view: 'time', check: 'missing' }; write('localStorage', KEY, null); location.hash = '#/'; toast('Sample data is back.'); },
  save() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + toCsv(SAMPLE.rides)], { type: 'text/csv' })); a.download = 'sample-rides.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); } };
$('main').addEventListener('click', e => DO[e.target.closest('[data-do]')?.dataset.do]?.());

/* ---- more ---- */
const renderMore = () => { $('v-more').innerHTML = `<h1>More</h1>
  <div class="box"><h2>How to read the dots</h2><p>Every dot is one ride. When you choose another question, the same dots move to their new place.</p><p>The app shows what goes together in the data. It does not prove that one thing causes another.</p></div>
  <div class="box"><h2>About the sample</h2><p>The 650 rides, the city and the prices are made up. Simple rules created them, such as higher fares in rush hour, so the patterns are there on purpose. They say nothing about real passengers.</p><div class="acts"><button class="plain" data-do="reset">Reset sample data</button></div></div>
  <div class="box"><h2>About this project</h2><p>Improved version, built in 2026. The original was an Undergraduate group project completed in March 2025.</p><p><a href="https://github.com/Scarlet-Rave/Ride-Sharing-Exploratory-Analysis">See the code on GitHub</a></p></div>`; };

/* ---- pages ---- */
const PAGES = { explore: ['', renderExplore], check: ['Data check', renderCheck], data: ['My data', renderData], more: ['More', renderMore] };
function show() {
  const next = location.hash.replace(/^#\/?/, '') || 'explore', name = PAGES[next] ? next : 'explore', moved = page && page !== name, chart = name === 'explore' || name === 'check'; page = name; if (dialog.open) dialog.close(); $('v-dots').hidden = !chart; $('v-data').hidden = name !== 'data'; $('v-more').hidden = name !== 'more'; document.body.dataset.page = name;
  document.querySelectorAll('nav a').forEach(a => a.dataset.nav === name ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); document.title = (PAGES[name][0] ? PAGES[name][0] + ' | ' : '') + 'Ride-Sharing Exploratory Analysis'; PAGES[name][1](); if (moved) { scrollTo(0, 0); $('main').focus({ preventScroll: true }); }
}
document.querySelector('.skip').onclick = e => { e.preventDefault(); $('main').focus(); }; addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => e.preventDefault());
let last = ''; new ResizeObserver(() => { const b = $('dots').getBoundingClientRect(), k = `${Math.round(b.width)}x${Math.round(b.height)}`; if (!b.width || k === last) return; const first = !last; last = k; if (!first && page && !$('v-dots').hidden) PAGES[page][1](true); }).observe($('dots'));
addEventListener('hashchange', show); document.fonts.load('640 15px Hanken').finally(() => { show(); document.body.classList.add('ready'); });
