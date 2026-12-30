// Places every ride as a dot and moves the dots between questions.
const GAP = 2.35;
// The largest dot size with which all groups fit: how many dots side by side, and their radius.
export function pack(counts, width, height, largest = 7) {
  const most = Math.max(1, ...counts), slot = width / counts.length * .86; let best = { across: 1, r: 0 };
  for (let across = 1; across <= most; across++) { const r = Math.min(largest, slot / (across * GAP), height / (Math.ceil(most / across) * GAP)); if (r > best.r + .01) best = { across, r }; if (slot / (across * GAP) < best.r) break; }
  return best;
}
// Round steps for an axis, such as 0, 10, 20, 30.
export function ticks(max, want = 4) { if (!(max > 0)) return [0, 1]; const raw = max / want, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(k => k * p).find(s => s >= raw * .999); const out = []; for (let v = 0; ; v += step) { out.push(+v.toFixed(6)); if (v >= max * .999) return out; } }

export function createDots(canvas, tip, still) {
  const x = canvas.getContext('2d'), css = getComputedStyle(document.documentElement), color = n => css.getPropertyValue(n).trim(), HOT = color('--hot'), REST = '#cdbccb', INK = color('--ink'), SOFT = color('--soft'), LINE = color('--line');
  let w = 0, h = 0, r = 5, dots = [], marks = [], start = 0, frame = 0, picked = -1, describe = null;
  const text = (t, px, py, font, fill, align = 'center') => { x.font = `${font} Hanken`; x.fillStyle = fill; x.textAlign = align; if (align === 'center') { const half = x.measureText(t).width / 2; px = Math.max(half, Math.min(w - half, px)); } x.fillText(t, px, py); };
  function paint(now) {
    let busy = false; x.clearRect(0, 0, w, h); for (const m of marks) if (m.line) { x.strokeStyle = LINE; x.beginPath(); x.moveTo(...m.line[0]); x.lineTo(...m.line[1]); x.stroke(); }
    const T = still.matches ? 0 : 700; for (const d of dots) { const k = T ? Math.max(0, Math.min(1, (now - start - d.wait) / T)) : 1, e = 1 - (1 - k) ** 3; if (k < 1) busy = true; d.x = d.fx + (d.tx - d.fx) * e; d.y = d.fy + (d.ty - d.fy) * e; }
    for (const hot of [false, true]) { x.fillStyle = hot ? HOT : REST; x.beginPath(); for (const d of dots) if (d.hot === hot && !d.gone) { x.moveTo(d.x + r, d.y); x.arc(d.x, d.y, r, 0, 6.2832); } x.fill(); }
    if (dots[picked]) { const d = dots[picked]; x.strokeStyle = INK; x.lineWidth = 2.5; x.beginPath(); x.arc(d.x, d.y, r + 2.5, 0, 6.2832); x.stroke(); x.lineWidth = 1; }
    for (const m of marks) if (m.t) { text(m.t, m.x, m.y, `640 ${m.size || 14}px`, INK, m.align); if (m.s) text(m.s, m.x, m.y + 18, '500 14px', SOFT); }
    frame = busy ? requestAnimationFrame(paint) : 0; canvas.dataset.still = busy ? '' : 'yes';
  }
  const redraw = () => { if (!frame) frame = requestAnimationFrame(paint); };
  function size() { const b = canvas.getBoundingClientRect(), k = Math.min(3, devicePixelRatio || 1); w = b.width; h = b.height; canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); x.setTransform(k, 0, 0, k, 0, 0); }
  // items: [{ key, hot, group }] or [{ key, hot, px, py }] for a scatter plot. Dots with the same key keep their identity.
  function show(items, view, say, instant) {
    size(); describe = say; choose(-1); const old = new Map(dots.map(d => [d.key, d])); marks = [];
    let place;
    if (view.scatter) {
      const tx = ticks(Math.max(...items.map(i => i.px), 0), w < 500 ? 3 : 5), ty = ticks(Math.max(...items.map(i => i.py), 0), h < 260 ? 3 : 4), mx = tx.at(-1), my = ty.at(-1), L = (x.font = '640 13px Hanken', Math.max(...ty.map(v => x.measureText(view.fy(v)).width)) + 14), B = h - 34, R = w - 20, T = 16; r = Math.max(2, Math.min(w < 500 ? 3.6 : 5.5, 5.5 * Math.sqrt(900 / Math.max(900, items.length))));
      tx.forEach(v => marks.push({ t: view.fx(v), x: L + (R - L) * v / mx, y: h - 8, size: 13, align: v === mx ? 'right' : 'center' })); ty.forEach(v => { const y = B - (B - T) * v / my; marks.push({ line: [[L, y], [R, y]] }); if (v) marks.push({ t: view.fy(v), x: L - 10, y: y + 5, size: 13, align: 'right' }); });
      place = i => [L + (R - L) * Math.max(0, i.px) / mx, B - (B - T) * Math.max(0, i.py) / my];
    } else {
      const n = Math.max(1, view.labels.length), counts = Array(n).fill(0), slot = w / n, foot = view.counts ? 46 : 28; items.forEach(i => counts[i.group]++); const p = pack(counts, w, h - foot - 8, w < 500 ? 6 : w > 1800 ? 11 : 7.5); r = p.r; const gap = r * GAP, base = h - foot, at = Array(n).fill(0), narrow = slot < 92, names = narrow && view.short ? view.short : view.labels;
      names.forEach((t, g) => { if (view.sparse && g % (slot < 22 ? view.sparse * 2 : view.sparse)) return; const max = view.sparse ? 99 : Math.floor(slot / 7.2); marks.push({ t: t.length > max ? t.slice(0, Math.max(1, max - 1)) + '…' : t, s: view.counts ? view.counts[g].toLocaleString('en') : '', x: slot * (g + .5), y: base + 22, size: slot < 60 ? 13 : 15 }); });
      place = i => { const k = at[i.group]++; return [slot * (i.group + .5) + (k % p.across - (Math.min(p.across, counts[i.group]) - 1) / 2) * gap, base - (Math.floor(k / p.across) + .5) * gap]; };
    }
    dots = items.map((i, n) => { const [tx, ty] = place(i), o = old.get(i.key); return { ...i, tx, ty, fx: instant ? tx : o ? o.x : tx, fy: instant ? ty : o ? o.y : -20 - (n % 40) * 4, x: 0, y: 0, wait: instant ? -9999 : (n % 50) * 6 }; });
    start = performance.now(); cancelAnimationFrame(frame); canvas.dataset.still = ''; frame = requestAnimationFrame(paint);
  }
  function choose(i) {
    picked = i; const d = dots[i]; tip.hidden = !d || !describe; if (d && describe) { const [a, b] = describe(d); tip.replaceChildren(Object.assign(document.createElement('b'), { textContent: a }), b); const tw = tip.offsetWidth, th = tip.offsetHeight; tip.style.left = Math.max(0, Math.min(w - tw, d.x - tw / 2)) + 'px'; tip.style.top = (d.y - r - th - 8 < 0 ? d.y + r + 8 : d.y - r - th - 8) + 'px'; } redraw(); return d;
  }
  const near = e => { const b = canvas.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top; let best = -1, m = Math.max(14, r * 1.6) ** 2; dots.forEach((d, i) => { const q = (d.x - px) ** 2 + (d.y - py) ** 2; if (q < m) { m = q; best = i; } }); return best; };
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const i = near(e); if (i !== picked) choose(i); } }); canvas.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') choose(near(e)); }); canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') choose(-1); }); canvas.addEventListener('blur', () => choose(-1));
  return { show, choose, get count() { return dots.length; }, get picked() { return picked; }, get radius() { return r; }, dots: () => dots };
}
