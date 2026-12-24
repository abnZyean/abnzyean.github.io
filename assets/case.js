/* case.js — interactive drawings for case-study pages on abnzyean.github.io.
   Reads window.CASE from case-data.js. No libraries. Every drawing is plain SVG,
   so it stays sharp, prints, and can be replaced by your own images. */
{
const C = window.CASE;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => t < .5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
const lerp = (a, b, t) => a + (b - a) * t;
const txt = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
const on = (sel, ev, fn) => $(sel)?.addEventListener(ev, fn);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fx = (n, d = 2) => { const t = n.toFixed(d); return S.lang === 'de' ? t.replace('.', ',') : t; };
const m = (n, d = 2) => fx(n, d) + ' m';
const pct = x => Math.round(x * 100) + '%';

/* ---------- state and the one rule everything uses ---------- */
const B = C.bay;
const soffit = B.floor - B.slab;           // underside of the slab above, from floor level
const gap = soffit - B.head;               // soffit to window head
const glaz = B.head - B.sill;              // glazing height
const drop = (d, alt) => d * Math.tan(alt * Math.PI / 180);
const shade = (d, alt) => clamp((drop(d, alt) - gap) / glaz);
const V = id => C.variants.find(v => v.id === id);
const S = { lang: 'en', v: C.decision.id, d: V(C.decision.id).depth, t: C.judgeAt, zone: 'live', layer: 'upper', explode: reduce || innerWidth <= 820 ? .55 : 0, manual: false };
const T = (en, de) => S.lang === 'de' && de ? de : en;
const vname = v => T(v.name, v.de);
const fill = (tpl, map) => tpl.replace(/\{(\w+)\}/g, (_, k) => map[k] ?? '');
const ink = 'var(--ink)', ink2 = 'var(--ink-2)', line = 'var(--line)', acc = 'var(--accent)', pap = 'var(--paper)', pap2 = 'var(--paper-2)', glass = 'var(--glass)';

/* ---------- section through one bay (viewBox 0 0 380 310) ---------- */
function section(d, alt, mini) {
  const k = 62, x0 = 150, y0 = 280;
  const X = v => x0 + v * k, Y = v => y0 - v * k;
  const dr = drop(d, alt), sh = clamp(dr - gap, 0, glaz);
  const tan = Math.tan(alt * Math.PI / 180);
  let o = `<rect width="380" height="310" fill="${pap}"/>`;
  // slabs: this floor and the one above, both with a balcony of depth d
  o += `<rect x="0" y="${Y(0)}" width="${X(d)}" height="${B.slab * k}" fill="${pap2}" stroke="${ink}"/>`;
  o += `<rect x="0" y="${Y(B.floor)}" width="${X(d)}" height="${B.slab * k}" fill="${pap2}" stroke="${ink}"/>`;
  // walls below the sill and above the head
  o += `<rect x="${X(-.2)}" y="${Y(B.sill)}" width="${.2 * k}" height="${B.sill * k}" fill="${pap2}" stroke="${ink}"/>`;
  o += `<rect x="${X(-.2)}" y="${Y(soffit)}" width="${.2 * k}" height="${gap * k}" fill="${pap2}" stroke="${ink}"/>`;
  // glazing: sunlit part in accent, shaded part dark
  o += `<rect x="${X(-.13)}" y="${Y(B.head)}" width="${.06 * k}" height="${glaz * k}" fill="${acc}" opacity=".85"/>`;
  if (sh > 0) o += `<rect x="${X(-.13)}" y="${Y(B.head)}" width="${.06 * k}" height="${sh * k}" fill="${ink}"/>`;
  // railings
  for (const lv of [0, B.floor]) o += `<line x1="${X(d) - 2}" y1="${Y(lv)}" x2="${X(d) - 2}" y2="${Y(lv + 1)}" stroke="${ink}" stroke-width="2"/>`;
  // sun rays: the one past the balcony edge decides the shadow line
  const tx = X(d), ty = Y(soffit), L = 400 - tx;
  for (const off of [0, 38, 76]) {
    const sx = tx + L, sy = ty - L * tan + off;
    const ex = X(0), ey = sy + (sx - ex) * tan;
    o += `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${acc}" stroke-width="${off ? 1 : 1.6}" stroke-dasharray="${off ? '4 4' : ''}" opacity="${off ? .55 : 1}"/>`;
  }
  if (!mini) {
    const yd = Y(B.floor) - 14;
    o += `<g stroke="${ink}" stroke-width="1"><line x1="${X(0)}" y1="${yd}" x2="${X(d)}" y2="${yd}"/><line x1="${X(0)}" y1="${yd - 5}" x2="${X(0)}" y2="${yd + 5}"/><line x1="${X(d)}" y1="${yd - 5}" x2="${X(d)}" y2="${yd + 5}"/></g>`;
    o += `<text x="${(X(0) + X(d)) / 2}" y="${yd - 8}" text-anchor="middle" font-size="12" fill="${ink}">d ${fx(d, 2)} m</text>`;
    o += `<text x="372" y="${Math.max(16, ty - (372 - tx) * tan) + 18}" text-anchor="end" font-size="12" fill="${acc}">α ${Math.round(alt)}°</text>`;
    o += `<text x="${X(-1.1)}" y="${Y(1.4)}" text-anchor="middle" font-size="11" fill="${ink2}">${T('inside', 'innen')}</text>`;
    o += `<text x="372" y="302" text-anchor="end" font-size="11" fill="${ink2}">${T('west', 'Westen')} →</text>`;
    o += `<text x="${X(-.3)}" y="${Y(B.head) + sh * k / 2 + 4}" text-anchor="end" font-size="11" fill="${ink}">${pct(sh / glaz)}</text>`;
  }
  return o;
}
const drawSection = (svg, d, alt, mini) => { svg.setAttribute('viewBox', '0 0 380 310'); svg.innerHTML = section(d, alt, mini); };

/* ---------- zoom stage: site plan and elevation ---------- */
function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const T1 = { x: 610, y: 268 }, T2 = { x: 465, y: 300 };
function sitePlan() {
  const r = rng(11); let o = `<rect width="1000" height="620" fill="${pap}"/>`;
  for (let c = 0; c < 10; c++) for (let w = 0; w < 5; w++) {
    const bx = 18 + c * 98, by = 18 + w * 98, bw = 82, bh = 82;
    if (c === 6 && w === 2) continue;
    if (r() < .1) { o += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="${pap2}" stroke="${line}"/>`; continue; }
    let x = bx; while (x < bx + bw - 14) {
      const w2 = Math.min(bx + bw - x, 14 + r() * 26), h2 = 30 + r() * 46;
      o += `<rect x="${x}" y="${by + (r() < .5 ? 0 : bh - h2)}" width="${w2 - 4}" height="${h2}" fill="${pap2}" stroke="${ink}" stroke-width=".8"/>`;
      x += w2;
    }
  }
  // the project's block, the building in accent
  o += `<rect x="606" y="214" width="82" height="82" fill="none" stroke="${line}"/>`;
  o += `<rect x="${T1.x - 14}" y="${T1.y - 26}" width="28" height="52" fill="${acc}"/>`;
  o += `<rect x="640" y="230" width="40" height="34" fill="${pap2}" stroke="${ink}" stroke-width=".8"/>`;
  o += `<path d="M0 535 C 240 488 520 600 1000 548 L1000 620 L0 620Z" fill="${glass}"/>`;
  o += `<g font-size="13" fill="${ink}"><text x="${T1.x - 22}" y="${T1.y - 34}" text-anchor="end">S.P.L. Europa</text><line x1="${T1.x - 20}" y1="${T1.y - 30}" x2="${T1.x - 14}" y2="${T1.y - 22}" stroke="${ink}"/>`;
  o += `<text x="960" y="44" text-anchor="middle">N</text><path d="M960 52 l8 22 l-8 -6 l-8 6z" fill="${ink}"/>`;
  o += `<line x1="30" y1="600" x2="128" y2="600" stroke="${ink}" stroke-width="3"/><text x="30" y="590">100 m</text></g>`;
  return o;
}
function elevation() {
  let o = `<rect width="1000" height="620" fill="${pap}"/>`;
  o += `<rect x="60" y="250" width="200" height="320" fill="${pap2}" stroke="${line}"/><rect x="740" y="190" width="220" height="380" fill="${pap2}" stroke="${line}"/>`;
  const x0 = 290, top = 120, bw = 70, fh = 50;
  o += `<rect x="${x0}" y="${top}" width="${6 * bw}" height="${9 * fh}" fill="${pap}" stroke="${ink}" stroke-width="1.4"/>`;
  for (let f = 0; f < 9; f++) for (let b = 0; b < 6; b++) {
    const x = x0 + b * bw, y = top + f * fh;
    o += `<rect x="${x + 10}" y="${y + 8}" width="${bw - 20}" height="${fh - 22}" fill="${glass}" stroke="${ink}" stroke-width=".7"/>`;
  }
  for (let f = 1; f <= 9; f++) o += `<rect x="${x0 - 6}" y="${top + f * fh - 10}" width="${6 * bw + 12}" height="6" fill="${pap2}" stroke="${ink}" stroke-width=".8"/>`;
  o += `<rect x="${T2.x - bw / 2}" y="${T2.y - fh / 2}" width="${bw}" height="${fh}" fill="none" stroke="${acc}" stroke-width="3"/>`;
  o += `<line x1="0" y1="570" x2="1000" y2="570" stroke="${ink}" stroke-width="2"/>`;
  o += `<text x="${x0}" y="600" font-size="13" fill="${ink}">${T('West elevation', 'Westansicht')}</text>`;
  return o;
}

/* ---------- process figures ---------- */
function sunDiagram() {
  const fx = 90, fy = 270, R = 230; let o = '';
  o += `<line x1="20" y1="${fy}" x2="400" y2="${fy}" stroke="${ink}" stroke-width="1.5"/><rect x="${fx - 16}" y="60" width="16" height="${fy - 60}" fill="${pap2}" stroke="${ink}"/>`;
  o += `<path d="M${fx + R} ${fy} A ${R} ${R} 0 0 0 ${fx} ${fy - R}" fill="none" stroke="${line}" stroke-dasharray="3 5"/>`;
  for (const s of C.sun) {
    const a = s.alt * Math.PI / 180, x = fx + R * Math.cos(a), y = fy - R * Math.sin(a);
    o += `<line x1="${fx}" y1="${fy}" x2="${x}" y2="${y}" stroke="${acc}" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="9" fill="${acc}"/>`;
    o += `<text x="${x + 14}" y="${y + 4}" font-size="12" fill="${ink}">${s.label} · ${s.alt}°</text>`;
  }
  o += `<text x="${fx + 6}" y="300" font-size="11" fill="${ink2}">${T('west façade', 'Westfassade')} · ${esc(T(C.date, C.dateDe))}</text>`;
  return o;
}
function ruleDiagram() {
  const box = (x, y, w, t, s, hot) => `<rect x="${x}" y="${y}" width="${w}" height="44" fill="${hot ? acc : pap}" stroke="${ink}"/><text x="${x + 10}" y="${y + 19}" font-size="12" fill="${hot ? '#fff' : ink}">${t}</text><text x="${x + 10}" y="${y + 35}" font-size="10" fill="${hot ? '#fff' : ink2}">${s}</text>`;
  const wire = (x1, y1, x2, y2) => { const c = (x2 - x1) / 2; return `<path d="M${x1} ${y1} C ${x1 + c} ${y1}, ${x2 - c} ${y2}, ${x2} ${y2}" fill="none" stroke="${ink}"/>`; };
  let o = '';
  o += box(10, 30, 112, 'd', T('balcony depth', 'Balkontiefe')) + box(10, 110, 112, 'α', T('sun angle', 'Sonnenwinkel')) + box(10, 210, 112, T('gap, h', 'a, h'), T('head, glazing', 'Sturz, Glas'));
  o += box(170, 70, 116, T('d · tan α', 's = d · tan α'), T('shadow drop', 'Schattentiefe')) + box(170, 170, 116, T('(drop−gap)/h', '(s − a)/h'), T('kept 0 to 1', '0 bis 1'));
  o += box(390, 170, 104, T('shaded', 'Schatten'), T('share of glass', 'Anteil Glas'), true);
  o += wire(122, 52, 170, 86) + wire(122, 132, 170, 98) + wire(122, 232, 170, 198) + wire(286, 192, 390, 192);
  o += `<path d="M286 92 C 336 92, 336 142, 228 142 S 130 186, 170 186" fill="none" stroke="${ink}"/>`; // drop feeds the next step
  o += `<text x="10" y="290" font-size="11" fill="${ink2}">${T('The rule, drawn as the definition runs', 'Die Regel, so wie die Definition läuft')}</text>`;
  return o;
}
function lineupMarkup(alt) {
  return C.variants.map((v, i) => `<svg x="${8 + i * 136}" y="40" width="130" height="106" viewBox="0 0 380 310">${section(v.depth, alt, true)}</svg>
    <text x="${8 + i * 136}" y="168" font-size="12" fill="${ink}">${esc(vname(v))}</text><text x="${8 + i * 136}" y="186" font-size="12" fill="${acc}">${pct(shade(v.depth, alt))}</text>`).join('')
    + `<text x="8" y="24" font-size="12" fill="${ink2}">${C.sun[C.judgeAt].label} · α ${C.sun[C.judgeAt].alt}°</text>`;
}

/* ---------- exploded axonometric ---------- */
const W = B.width, D = B.depth, sAx = 34;
const iso = (x, y, z) => [(x - y) * 0.866 * sAx, (x + y) * 0.5 * sAx - z * sAx];
const LAYERS = () => [
  { id: 'slab', name: 'Floor slab', de: 'Geschossdecke', note: `${Math.round(B.slab * 1000)} mm`, boxes: [[0, 0, 0, W, D, B.slab]] },
  { id: 'wall', name: 'Sill and lintel', de: 'Brüstung und Sturz', note: `${m(B.sill)} · ${m(gap)}`, boxes: [[0.3, D - 0.2, B.slab, W - 0.6, 0.2, B.sill], [0.3, D - 0.2, B.slab + B.head, W - 0.6, 0.2, gap]] },
  { id: 'glass', name: 'Glazing', de: 'Verglasung', note: T(`${m(glaz, 1)} high`, `${m(glaz, 1)} hoch`), boxes: [[0.3, D - 0.12, B.slab + B.sill, W - 0.6, 0.06, glaz]], glass: true },
  { id: 'cols', name: 'Columns', de: 'Stützen', note: '300 × 300 mm', boxes: [[0, D - 0.3, B.slab, 0.3, 0.3, soffit], [W - 0.3, D - 0.3, B.slab, 0.3, 0.3, soffit]] },
  { id: 'upper', name: 'Slab and balcony', de: 'Decke und Balkon', note: `d = ${m(S.d)}`, boxes: [[0, 0, B.slab + soffit, W, D + S.d, B.slab]] },
  { id: 'rail', name: 'Railing', de: 'Geländer', note: m(1, 2), boxes: [[0, D + S.d - 0.05, 2 * B.slab + soffit, W, 0.05, 1]] }
];
function boxPolys(b, dz) {
  const [x, y, z0, dx, dy, dh] = b, z = z0 + dz, x1 = x + dx, y1 = y + dy, z1 = z + dh;
  const P = pts => pts.map(p => iso(...p));
  return [P([[x1, y, z], [x1, y1, z], [x1, y1, z1], [x1, y, z1]]), P([[x, y1, z], [x1, y1, z], [x1, y1, z1], [x, y1, z1]]), P([[x, y, z1], [x1, y, z1], [x1, y1, z1], [x, y1, z1]])];
}
let axoBox = null;
function axoBounds() {
  const keep = S.d; let mnx = 1e9, mny = 1e9, mxx = -1e9, mxy = -1e9;
  for (const d of [0.3, 2.2]) for (const e of [0, 1]) { S.d = d; LAYERS().forEach((l, i) => l.boxes.forEach(b => boxPolys(b, e * i * .9).flat().forEach(([px, py]) => { mnx = Math.min(mnx, px); mny = Math.min(mny, py); mxx = Math.max(mxx, px); mxy = Math.max(mxy, py); }))); }
  S.d = keep; return [mnx - 12, mny - 12, mxx - mnx + 70, mxy - mny + 24];
}
function drawAxo() {
  const svg = $('#axo'); if (!svg) return;
  axoBox = axoBox || axoBounds();
  svg.setAttribute('viewBox', axoBox.join(' '));
  const e = ease(clamp(S.explode)), L = LAYERS();
  const pp = p => p.map(q => q.map(n => n.toFixed(1)).join(',')).join(' ');
  let o = '', marks = [];
  L.forEach((l, i) => {
    const on = l.id === S.layer, dz = e * i * .9;
    const fills = l.glass ? [glass, glass, glass] : [pap2, '#ddd6c6', pap];
    let mx = -1e9, ys = [];
    [...l.boxes].sort((a, b) => (a[0] + a[1]) - (b[0] + b[1])).forEach(b => boxPolys(b, dz).forEach((poly, f) => {
      o += `<polygon points="${pp(poly)}" fill="${on ? (f === 2 ? '#f6d9c9' : '#eebda4') : fills[f]}" stroke="${on ? acc : ink}" stroke-width="${on ? 1.4 : .8}" data-l="${l.id}" style="cursor:pointer"/>`;
      poly.forEach(([px, py]) => { if (px > mx) mx = px; ys.push(py); });
    }));
    marks.push({ i, id: l.id, ax: mx, ay: (Math.min(...ys) + Math.max(...ys)) / 2 });
  });
  marks.sort((a, b) => a.ay - b.ay);
  for (let j = 1; j < marks.length; j++) marks[j].my = Math.max(marks[j].ay, (marks[j - 1].my ?? marks[j - 1].ay) + 24);
  marks[0].my = marks[0].ay;
  const lx = axoBox[0] + axoBox[2] - 24;
  marks.forEach(k => {
    const on = k.id === S.layer;
    o += `<polyline points="${k.ax + 4},${k.ay} ${lx - 22},${k.my} ${lx - 12},${k.my}" fill="none" stroke="${on ? acc : ink2}" stroke-width=".8"/>`;
    o += `<circle cx="${lx}" cy="${k.my}" r="11" fill="${on ? acc : pap}" stroke="${on ? acc : ink}"/><text x="${lx}" y="${k.my + 4}" text-anchor="middle" font-size="11" fill="${on ? '#fff' : ink}">${k.i + 1}</text>`;
  });
  svg.innerHTML = o;
  if ($('#legend')) $('#legend').innerHTML = L.map((l, i) => `<li><button type="button" data-l="${l.id}" aria-pressed="${l.id === S.layer}"><i>${i + 1}</i><span>${esc(T(l.name, l.de))}<small>${esc(l.note)}</small></span></button></li>`).join('');
}

/* ---------- plan explorer ---------- */
function drawPlan() {
  const svg = $('#plansvg'); if (!svg) return;
  const k = 40, ox = 20, oy = 30, Lx = C.plan.length, maxD = 2.2;
  svg.setAttribute('viewBox', `0 0 ${ox * 2 + (Lx + maxD) * k + 40} ${oy + C.plan.width * k + 30}`);
  let o = '';
  C.zones.forEach(z => {
    const [x, y, w0, h] = z.r, w = w0 === 'd' ? S.d : w0, on = z.id === S.zone;
    o += `<rect data-z="${z.id}" x="${ox + x * k}" y="${oy + y * k}" width="${w * k}" height="${h * k}" fill="${on ? '#f2c9b4' : z.balcony ? pap2 : pap}" stroke="${on ? acc : ink}" stroke-width="${on ? 2 : 1}"/>`;
    const cx = ox + (x + w / 2) * k, cy = oy + (y + h / 2) * k;
    o += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="11" fill="${ink}" pointer-events="none"${z.balcony ? ` transform="rotate(-90 ${cx} ${cy})"` : ''}>${esc(T(z.name, z.de)).replace(/ and .*| und .*/, '')}</text>`;
  });
  o += `<line x1="${ox + Lx * k}" y1="${oy}" x2="${ox + Lx * k}" y2="${oy + C.plan.width * k}" stroke="${glass}" stroke-width="5"/>`;
  o += `<line x1="${ox + Lx * k}" y1="${oy}" x2="${ox + Lx * k}" y2="${oy + C.plan.width * k}" stroke="${ink}" stroke-width="1"/>`;
  o += `<text x="${ox + (Lx + maxD) * k + 30}" y="${oy + C.plan.width * k / 2}" font-size="12" fill="${ink2}" text-anchor="middle" transform="rotate(90 ${ox + (Lx + maxD) * k + 30} ${oy + C.plan.width * k / 2})">${T('WEST', 'WESTEN')}</text>`;
  o += `<text x="${ox}" y="18" font-size="11" fill="${ink2}">${T('Plan', 'Grundriss')} 1:200 · ${T('balcony', 'Balkon')} d = ${m(S.d)}</text>`;
  svg.innerHTML = o;
  $('#zones').innerHTML = C.zones.map(z => `<button type="button" class="chip" role="radio" data-z="${z.id}" aria-checked="${z.id === S.zone}" tabindex="${z.id === S.zone ? 0 : -1}">${esc(T(z.name, z.de))}</button>`).join('');
  const z = C.zones.find(q => q.id === S.zone), w = z.r[2] === 'd' ? S.d : z.r[2], west = z.balcony || z.r[0] + w >= Lx - 0.01;
  $('#zpanel').innerHTML = `<h3>${esc(T(z.name, z.de))}</h3><dl><dt>${T('Area', 'Fläche')}</dt><dd>${fx((w * z.r[3]), 1)} m²</dd><dt>${T('In the study', 'In der Studie')}</dt><dd>${west ? T('Yes, faces west', 'Ja, nach Westen') : T('No', 'Nein')}</dd><dt>${T('Rule', 'Regel')}</dt><dd>${esc(T(z.rule, z.ruleDe))}</dd></dl>`;
}

/* ---------- variant viewer ---------- */
function drawVariants() {
  if (!$('#vsec')) return;
  const alt = C.sun[S.t].alt, s = shade(S.d, alt);
  drawSection($('#vsec'), S.d, alt, false);
  $('#vchips').innerHTML = C.variants.map(v => `<button type="button" class="chip" role="radio" data-v="${v.id}" aria-checked="${v.id === S.v}" tabindex="${v.id === S.v || (!S.v && v === C.variants[0]) ? 0 : -1}">${esc(vname(v))}<small>d ${fx(v.depth, 2)} m</small></button>`).join('');
  $('#tchips').innerHTML = C.sun.map((u, i) => `<button type="button" class="chip" role="radio" data-t="${i}" aria-checked="${i === S.t}" tabindex="${i === S.t ? 0 : -1}">${u.label}<small>α ${u.alt}°</small></button>`).join('');
  $('#depth').value = S.d; $('#dout').textContent = m(S.d);
  $('#vpct').textContent = pct(s);
  $('#vtxt').textContent = T(`of the glazing in shade at ${C.sun[S.t].label}. Shadow drops ${m(drop(S.d, alt))} below the slab.`, `der Verglasung um ${C.sun[S.t].label} verschattet. Der Schatten fällt ${m(drop(S.d, alt))} unter die Decke.`);
  $('#lineup').innerHTML = C.variants.map(v => `<button type="button" data-v="${v.id}" aria-pressed="${v.id === S.v}"><svg viewBox="0 0 380 310" aria-hidden="true">${section(v.depth, alt, true)}</svg><span>${esc(vname(v))} · ${pct(shade(v.depth, alt))}</span></button>`).join('');
  const dec = C.decision;
  $('#vtab').innerHTML = `<thead><tr><th>${T('Option', 'Variante')}</th><th>d (m)</th>${C.sun.map(u => `<th>${u.label}</th>`).join('')}<th>${T('Balcony per bay', 'Balkon je Feld')} (m²)</th></tr></thead><tbody>` +
    C.variants.map(v => `<tr class="${v.id === dec.id ? 'pick' : v.id === dec.rejected ? 'rej' : ''}"><td>${esc(vname(v))}</td><td>${fx(v.depth, 2)}</td>${C.sun.map(u => `<td>${pct(shade(v.depth, u.alt))}</td>`).join('')}<td>${fx((v.depth * W), 2)}</td></tr>`).join('') + '</tbody>';
}

/* ---------- decision text, filled from the numbers ---------- */
function drawDecision() {
  const dec = C.decision, p = V(dec.id), r = V(dec.rejected), b = C.variants[0], u = C.sun[C.judgeAt];
  const map = { time: u.label, pick: pct(shade(p.depth, u.alt)), base: pct(shade(b.depth, u.alt)), rej: pct(shade(r.depth, u.alt)), area: fx((p.depth * W), 1) + ' m²', gain: Math.round((shade(r.depth, u.alt) - shade(p.depth, u.alt)) * 100) + T(' points', ' Punkte'), extra: fx((r.depth - p.depth) * W, 1) + ' m²', pickName: vname(p) };
  txt('keepH', `${vname(p)}: d = ${m(p.depth)}`);
  txt('keepP', fill(T(dec.why, dec.whyDe), map));
  txt('rejH', T(`Rejected: ${vname(r)}`, `Verworfen: ${vname(r)}`));
  txt('rejP', fill(T(dec.whyNot, dec.whyNotDe), map));
  txt('stepDecision', `${vname(p)}, d = ${m(p.depth)}. ` + fill(T(dec.why, dec.whyDe), map));
  txt('factResult', T(`${map.pick} of the west glazing shaded at ${u.label}, d = ${m(p.depth)}`, `${map.pick} der Westverglasung um ${u.label} verschattet, d = ${m(p.depth)}`));
  const f4 = $('#f4'); if (f4) drawSection(f4, p.depth, u.alt, false);
}

/* ---------- drawing against site ---------- */
function drawWipe() {
  const d = $('#wdraw'), ph = $('#wphoto'); if (!d) return;
  let o = `<rect width="1600" height="900" fill="${pap}"/><defs><pattern id="hc" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="14" stroke="${ink}" stroke-width="1"/></pattern></defs>`;
  o += `<rect x="200" y="360" width="1050" height="120" fill="url(#hc)" stroke="${ink}" stroke-width="3"/>`;
  o += `<rect x="1250" y="360" width="22" height="120" fill="${pap2}" stroke="${ink}" stroke-width="2"/><path d="M1180 480 v18 h-16 v-18" fill="none" stroke="${ink}" stroke-width="3"/>`;
  o += `<rect x="1226" y="140" width="14" height="220" fill="${ink}"/><rect x="1180" y="130" width="110" height="18" fill="${ink}"/>`;
  o += `<g stroke="${ink}" stroke-width="2" fill="none"><line x1="200" y1="560" x2="1272" y2="560"/><line x1="200" y1="545" x2="200" y2="575"/><line x1="1272" y1="545" x2="1272" y2="575"/><line x1="1340" y1="360" x2="1340" y2="480"/><line x1="1325" y1="360" x2="1355" y2="360"/><line x1="1325" y1="480" x2="1355" y2="480"/></g>`;
  o += `<g font-size="30" fill="${ink}"><text x="736" y="610" text-anchor="middle">d = ${m(S.d)}</text><text x="1370" y="430">${Math.round(B.slab * 1000)}</text><text x="1060" y="540">${T('drip groove', 'Tropfkante')}</text><text x="1300" y="120">${T('railing post', 'Geländerpfosten')}</text></g>`;
  d.innerHTML = o;
  ph.innerHTML = `<defs><pattern id="hp" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="22" height="22" fill="${pap2}"/><line x1="0" y1="0" x2="0" y2="22" stroke="${line}" stroke-width="2"/></pattern></defs><rect width="1600" height="900" fill="url(#hp)"/><text x="1150" y="440" text-anchor="middle" font-size="40" fill="${ink}">${T('Site photo', 'Baustellenfoto')}</text><text x="1150" y="490" text-anchor="middle" font-size="26" fill="${ink2}">${T('same junction · date · photographer', 'gleiche Stelle · Datum · Fotograf')}</text>`;
}

/* ---------- chapter list ---------- */
function thumb(kind, big) {
  const sw = big ? 1.4 : 1; let o = `<svg viewBox="0 0 400 300" aria-hidden="true"><rect width="400" height="300" fill="${pap}"/>`;
  if (kind === 'plan') o += [[40, 40, 140, 110], [180, 40, 180, 110], [40, 150, 200, 110], [240, 150, 120, 110]].map(r => `<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" fill="none" stroke="${ink}" stroke-width="${sw}"/>`).join('') + `<line x1="40" y1="280" x2="360" y2="280" stroke="${acc}" stroke-width="3"/>`;
  if (kind === 'axo') for (let i = 0; i < 4; i++) { const y = 200 - i * 42; o += `<polygon points="200,${y - 40} 320,${y + 20} 200,${y + 80} 80,${y + 20}" fill="${i === 2 ? acc : pap2}" fill-opacity="${i === 2 ? .8 : 1}" stroke="${ink}" stroke-width="${sw}"/>`; }
  if (kind === 'grid') for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) o += `<rect x="${30 + c * 50}" y="${30 + r * 50}" width="40" height="40" fill="${(r * 7 + c) % 6 === 2 ? acc : pap2}" stroke="${ink}" stroke-width="${sw * .6}"/>`;
  return o + '</svg>';
}
function drawChapters() {
  const ol = $('#chap'); if (!ol) return;
  ol.innerHTML = C.more.map((c, i) => `<li><a href="${esc(c.href)}" data-k="${c.kind}"><span>0${i + 1}</span><b>${esc(T(c.name, c.de))}</b><i class="mono">→</i>${thumb(c.kind)}</a></li>`).join('');
  $('#prev').innerHTML = thumb(C.more[0].kind, true);
}

/* ---------- scroll-driven stages ---------- */
const z1 = $('#z1'), z2 = $('#z2'), z3 = $('#z3'), zfig = $('#zfig');
function origin(el, t) { // transform-origin for a viewBox point under preserveAspectRatio slice
  if (!el || !zfig) return;
  const w = zfig.clientWidth, h = zfig.clientHeight, s = Math.max(w / 1000, h / 620);
  el.style.transformOrigin = `${(w - 1000 * s) / 2 + t.x * s}px ${(h - 620 * s) / 2 + t.y * s}px`;
}
const tm = u => { const [h, mm] = u.label.split(':').map(Number); return h * 60 + mm; };
const altAt = mins => { // sun angle between the sampled times, interpolated piece by piece
  const u = C.sun; if (mins <= tm(u[0])) return u[0].alt;
  for (let i = 0; i < u.length - 1; i++) { const a = tm(u[i]), b = tm(u[i + 1]); if (mins <= b) return lerp(u[i].alt, u[i + 1].alt, (mins - a) / (b - a)); }
  return u[u.length - 1].alt;
};
let lastMins = null, lastZone = -1;
function onScroll() {
  ticking = false;
  if (reduce) return;
  const ztr = $('#ztrack');
  const tr = ztr ? ztr.getBoundingClientRect() : { top: 1e9, bottom: -1, height: 1 }, p = clamp(-tr.top / (tr.height - innerHeight)), seg = p * 3;
  if (ztr && tr.bottom > 0 && tr.top < innerHeight) {
    z1.style.transform = `scale(${1 + 5 * ease(clamp(seg))})`;
    z1.style.opacity = 1 - clamp((seg - .75) / .25);
    z2.style.opacity = clamp((seg - .75) / .25) * (1 - clamp((seg - 1.75) / .25));
    z2.style.transform = `scale(${lerp(.7, 1, clamp((seg - .75) / .25)) * (1 + 3.5 * ease(clamp(seg - 1)))})`;
    z3.style.opacity = clamp((seg - 1.75) / .25);
    const u = C.sun, mins = Math.round(lerp(tm(u[0]), tm(u[u.length - 1]), clamp(seg - 2)));
    if (mins !== lastMins) { lastMins = mins; heroRead(mins); }
    const zi = seg < .85 ? 0 : seg < 1.85 ? 1 : seg < 2.15 ? 2 : 3;
    if (zi !== lastZone) { lastZone = zi; $$('#zcaps li').forEach((li, i) => li.classList.toggle('on', i === zi)); }
  }
  const atr = $('#atrack'); if (!atr) return;
  const at = atr.getBoundingClientRect();
  if (!S.manual && at.bottom > 0 && at.top < innerHeight && innerWidth > 820) {
    const e = clamp((-at.top) / (at.height - innerHeight) * 1.3);
    if (Math.abs(e - S.explode) > .005) { S.explode = e; if ($('#explode')) $('#explode').value = e; drawAxo(); }
  }
  if (at.bottom < 0 || at.top > innerHeight) S.manual = false;
}
function heroRead(mins) {
  if (!$('#zsec')) return;
  const a = altAt(mins), r5 = Math.round(mins / 5) * 5;
  drawSection($('#zsec'), S.d, a, false);
  $('#zpct').textContent = pct(shade(S.d, a));
  $('#ztime').textContent = `${T('shaded at', 'verschattet um')} ${String(Math.floor(r5 / 60)).padStart(2, '0')}:${String(r5 % 60).padStart(2, '0')} · d ${m(S.d)}`;
}
let ticking = false;
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
addEventListener('resize', () => { origin(z1, T1); origin(z2, T2); onScroll(); });

/* process steps: the step in the middle of the screen picks the figure */
const steps = $$('#steps .step'), figs = $$('#pfig > div');
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const i = steps.indexOf(e.target); steps.forEach((s, j) => s.classList.toggle('on', j === i)); figs.forEach((f, j) => f.classList.toggle('on', j === i)); } }), { rootMargin: '-45% 0px -45% 0px' });
steps.forEach(s => io.observe(s));
steps[0]?.classList.add('on'); figs[0]?.classList.add('on');

/* ---------- events ---------- */
const radioKeys = (group, attr, pick) => on(group, 'keydown', e => {
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
  const bs = $$(`${group} [${attr}]`), i = bs.indexOf(document.activeElement); if (i < 0) return;
  e.preventDefault(); const n = bs[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length];
  pick(n.getAttribute(attr)); $(`${group} [${attr}="${n.getAttribute(attr)}"]`).focus();
});
const pickV = id => { S.v = id; S.d = V(id).depth; renderLive(); };
const pickT = i => { S.t = +i; renderLive(); };
const pickZ = id => { S.zone = id; drawPlan(); };
on('#vchips', 'click', e => { const b = e.target.closest('[data-v]'); if (b) pickV(b.dataset.v); });
on('#lineup', 'click', e => { const b = e.target.closest('[data-v]'); if (b) pickV(b.dataset.v); });
on('#tchips', 'click', e => { const b = e.target.closest('[data-t]'); if (b) pickT(b.dataset.t); });
radioKeys('#vchips', 'data-v', pickV); radioKeys('#tchips', 'data-t', pickT); radioKeys('#zones', 'data-z', pickZ);
on('#depth', 'input', e => { S.d = +e.target.value; const v = C.variants.find(q => Math.abs(q.depth - S.d) < .001); S.v = v ? v.id : null; renderLive(); });
on('#zones', 'click', e => { const b = e.target.closest('[data-z]'); if (b) pickZ(b.dataset.z); });
on('#plansvg', 'click', e => { const r = e.target.closest('[data-z]'); if (r) pickZ(r.dataset.z); });
on('#legend', 'click', e => { const b = e.target.closest('[data-l]'); if (b) { S.layer = b.dataset.l; drawAxo(); } });
on('#axo', 'click', e => { const p = e.target.closest('[data-l]'); if (p) { S.layer = p.dataset.l; drawAxo(); } });
on('#explode', 'input', e => { S.manual = true; S.explode = +e.target.value; drawAxo(); });
on('#cut', 'input', e => $('#wipe').style.setProperty('--cut', e.target.value + '%'));
on('#chap', 'pointerover', e => { const a = e.target.closest('[data-k]'); if (a) $('#prev').innerHTML = thumb(a.dataset.k, true); });
on('#chap', 'focusin', e => { const a = e.target.closest('[data-k]'); if (a) $('#prev').innerHTML = thumb(a.dataset.k, true); });

/* ---------- attributes: [data-de-alt], [data-de-aria-label], [data-de-title] ---------- */
function swapAttrs(l){['alt','aria-label','title'].forEach(a=>document.querySelectorAll('[data-de-'+a+']').forEach(el=>{if(!el.hasAttribute('data-en-'+a))el.setAttribute('data-en-'+a,el.getAttribute(a)||'');el.setAttribute(a,el.getAttribute((l==='de'?'data-de-':'data-en-')+a))}))}

/* ---------- language ---------- */
function setLang(l) {
  S.lang = l; document.documentElement.lang = l;
  swapAttrs(l);
  $$('[data-de]').forEach(el => { if (el.dataset.en == null) el.dataset.en = el.innerHTML; el.innerHTML = l === 'de' ? el.dataset.de : el.dataset.en; });
  $$('.lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === l));
  renderAll();
}
$$('.lang button').forEach(b => b.addEventListener('click', () => { setLang(b.dataset.lang); try { localStorage.setItem('lang', b.dataset.lang); } catch (e) { } }));

/* ---------- render ---------- */
function renderLive() { drawVariants(); drawAxo(); drawPlan(); drawWipe(); heroRead(lastMins ?? tm(C.sun[C.judgeAt])); }
function renderAll() {
  if (z1 && z2) { z1.innerHTML = sitePlan(); z2.innerHTML = elevation(); z1.setAttribute('preserveAspectRatio', 'xMidYMid slice'); z2.setAttribute('preserveAspectRatio', 'xMidYMid slice'); }
  const f1 = $('#f1'), f2 = $('#f2'), f3 = $('#f3');
  if (f1) f1.innerHTML = sunDiagram();
  if (f2) { f2.innerHTML = ruleDiagram(); f2.setAttribute('viewBox', '0 0 510 300'); }
  if (f3) { f3.innerHTML = lineupMarkup(C.sun[C.judgeAt].alt); f3.setAttribute('viewBox', '0 0 420 200'); }
  drawDecision(); drawChapters(); renderLive();
  origin(z1, T1); origin(z2, T2);
  if (reduce && z1 && z2) { z1.setAttribute('preserveAspectRatio', 'xMidYMid meet'); z2.setAttribute('preserveAspectRatio', 'xMidYMid meet'); heroRead(tm(C.sun[C.judgeAt])); }
  onScroll();
}
if (!C.sample) $('#sample')?.remove();
let saved = 'de'; try { saved = localStorage.getItem('lang') || ((navigator.language || '').toLowerCase().startsWith('en') ? 'en' : 'de'); } catch (e) { }
if (saved === 'de') setLang('de'); else renderAll();
}
