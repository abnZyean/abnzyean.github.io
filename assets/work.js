/* work.js — interactions for the computational cases and the work index on abnzyean.github.io.
   No libraries. Each part runs only if its element is on the page, so any section can be deleted.
   Data for a page sits in <script type="application/json"> blocks inside that page. */
{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const json = id => { const el = document.getElementById(id); if (!el) return null; try { return JSON.parse(el.textContent); } catch (e) { return null; } };
let lang = 'en';
const T = (en, de) => (lang === 'de' && de) ? de : en;
const nf = (n, d = 1) => Number(n).toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB', { maximumFractionDigits: d });
const renders = [];

/* ---------- attributes: [data-de-alt], [data-de-aria-label], [data-de-title] ---------- */
function swapAttrs(l){['alt','aria-label','title'].forEach(a=>document.querySelectorAll('[data-de-'+a+']').forEach(el=>{if(!el.hasAttribute('data-en-'+a))el.setAttribute('data-en-'+a,el.getAttribute(a)||'');el.setAttribute(a,el.getAttribute((l==='de'?'data-de-':'data-en-')+a))}))}

/* ---------- language: every [data-de] element swaps its HTML ---------- */
function setLang(l) {
  lang = l; document.documentElement.lang = l;
  swapAttrs(l);
  $$('[data-de]').forEach(el => { if (el.dataset.en == null) el.dataset.en = el.innerHTML; el.innerHTML = l === 'de' ? el.dataset.de : el.dataset.en; });
  $$('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  renders.forEach(f => f());
}
$$('.lang button').forEach(b => b.addEventListener('click', () => { setLang(b.dataset.lang); try { localStorage.setItem('lang', b.dataset.lang); } catch (e) { } }));

/* ---------- lightbox for drawings and sheets ---------- */
const lb = document.createElement('dialog');
lb.className = 'lb';
lb.innerHTML = '<div class="sc"><button type="button" class="btn x" data-de="Schließen">Close</button><img alt=""></div>';
document.body.append(lb);
lb.querySelector('.x').addEventListener('click', () => lb.close());
lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
document.addEventListener('click', e => {
  const b = e.target.closest('button.zoomable'); if (!b) return;
  const img = lb.querySelector('img'); img.src = b.dataset.full || b.querySelector('img')?.src || ''; img.alt = b.querySelector('img')?.alt || '';
  lb.querySelector('.x').textContent = T('Close', 'Schließen');
  if (lb.showModal) lb.showModal();
});

/* ---------- filter chips (work index, findings table) ---------- */
function chips(box, items, cur, pick) {
  box.innerHTML = items.map(it => `<button type="button" class="chip" role="radio" aria-checked="${it.id === cur}" data-id="${esc(it.id)}">${esc(it.label)}${it.n != null ? ` <small>${it.n}</small>` : ''}</button>`).join('');
}
function radioKeys(box, pick) {
  box.addEventListener('click', e => { const b = e.target.closest('[role=radio]'); if (b) pick(b.dataset.id); });
  box.addEventListener('keydown', e => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
    const bs = $$('[role=radio]', box), i = bs.findIndex(b => b.getAttribute('aria-checked') === 'true');
    const n = bs[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length];
    e.preventDefault(); pick(n.dataset.id); $(`[data-id="${n.dataset.id}"]`, box)?.focus();
  });
}

/* work index */
const wf = $('#wfilter'), wl = $('#wl');
if (wf && wl) {
  let cur = 'all';
  const items = () => [
    { id: 'all', label: T('All', 'Alle') },
    { id: 'comp', label: T('Computational', 'Computational') },
    { id: 'teach', label: T('Teaching and tools', 'Lehre und Werkzeuge') },
    { id: 'arch', label: T('Architecture', 'Architektur') }];
  const draw = () => {
    chips(wf, items().map(it => ({ ...it, n: it.id === 'all' ? null : $$(`#wl > li[data-tags~="${it.id}"]`).length })), cur);
    $$('#wl > li').forEach(li => li.hidden = cur !== 'all' && !li.dataset.tags.split(' ').includes(cur));
  };
  radioKeys(wf, id => { cur = id; draw(); });
  renders.push(draw);
}

/* ---------- definition reader: the canvas image pans to each group ---------- */
const rd = $('#reader');
if (rd) {
  const frame = $('.frame', rd), img = $('img', frame), lab = $('.lab', frame), steps = $$('.rstep', rd);
  const W = +img.dataset.w || img.naturalWidth || 1;
  let cur = 0;
  const show = i => {
    cur = i; const st = steps[i]; if (!st) return;
    steps.forEach((s, j) => s.classList.toggle('on', j === i));
    if (lab) lab.textContent = T(st.dataset.label, st.dataset.labelDe) || '';
    if (reduce) return;
    const fw = frame.clientWidth, fh = frame.clientHeight, k = fw / W;
    const y0 = +st.dataset.y0, y1 = +st.dataset.y1, bh = (y1 - y0) * k;
    const s = Math.min(1.8, (fh * .9) / bh);
    const tx = s < 1 ? (fw - fw * s) / 2 : 0;
    const ty = Math.min(0, -(y0 * k * s) + (fh - bh * s) / 2);
    img.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${s.toFixed(3)})`;
  };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) show(steps.indexOf(e.target)); }), { rootMargin: '-45% 0px -45% 0px' });
  steps.forEach(s => io.observe(s));
  const again = () => show(cur);
  img.complete ? again() : img.addEventListener('load', again);
  const ro = new ResizeObserver(again); ro.observe(frame);
  renders.push(again);
}

/* ---------- bake gate: 7 clearance checks and 7 counts into one AND ---------- */
const G = json('gateData');
if (G && $('#gate')) {
  const failed = new Set(); let force = false;
  const logw = m => clamp(Math.log10(Math.max(m, .1) / .1) / Math.log10(1e4 / .1));
  const tight = Math.min(...G.checks.map(c => c.m));
  const list = () => {
    $('#chkC').innerHTML = G.checks.map((c, i) => `<li class="${c.m === tight ? 'tight' : ''}"><button type="button" aria-pressed="${failed.has('c' + i)}" data-k="c${i}">
      <i aria-hidden="true"></i><span class="nm">${esc(T(c.en, c.de))}</span><span class="v">+${nf(c.m)} mm</span>
      <span class="bar" aria-hidden="true"><span style="width:${(logw(c.m) * 100).toFixed(1)}%"></span></span>
      <span class="d">${esc(T(c.d, c.dd))}</span></button></li>`).join('');
    $('#chkN').innerHTML = G.counts.map((c, i) => `<li><button type="button" aria-pressed="${failed.has('n' + i)}" data-k="n${i}">
      <i aria-hidden="true"></i><span class="nm">${esc(T(c.en, c.de))}</span><span class="v">${esc(T(c.f, c.fd))} = ${nf(c.v)}</span></button></li>`).join('');
  };
  const svg = () => {
    const A = 'var(--accent)', I = 'var(--ink)', L = 'var(--line)';
    const cy = i => 24 + i * 17, ny = i => 168 + i * 17;
    const cFail = G.checks.some((c, i) => failed.has('c' + i));
    const blocked = failed.size > 0 && !force;
    let o = '';
    G.checks.forEach((c, i) => { const f = failed.has('c' + i); o += `<line x1="20" y1="${cy(i)}" x2="92" y2="${cy(i)}" stroke="${f ? A : I}" stroke-width="${f ? 2 : 1}" ${f ? 'stroke-dasharray="4 3"' : ''}/><circle cx="16" cy="${cy(i)}" r="5" fill="${f ? A : I}"/>`; });
    o += `<rect x="92" y="14" width="74" height="122" fill="var(--paper)" stroke="${cFail ? A : I}" stroke-width="1.5"/><text x="129" y="70" text-anchor="middle" font-size="10" fill="${I}">C#</text><text x="129" y="84" text-anchor="middle" font-size="9" fill="var(--ink-2)">CHECKS</text>`;
    o += `<path d="M166 75 H196 V156 H214" fill="none" stroke="${cFail ? A : I}" stroke-width="${cFail ? 2 : 1.2}"/>`;
    G.counts.forEach((c, i) => { const f = failed.has('n' + i); const y = ny(i), ey = 160 + i * 6; o += `<path d="M20 ${y} H150 L196 ${ey} H214" fill="none" stroke="${f ? A : I}" stroke-width="${f ? 2 : 1}" ${f ? 'stroke-dasharray="4 3"' : ''}/><circle cx="16" cy="${y}" r="5" fill="${f ? A : I}"/>`; });
    o += `<path d="M214 148 H236 A48 48 0 0 1 236 214 H214 Z" fill="var(--paper)" stroke="${blocked ? A : I}" stroke-width="2"/><text x="238" y="185" text-anchor="middle" font-size="11" font-weight="600" fill="${I}">AND</text>`;
    o += `<line x1="249" y1="181" x2="300" y2="181" stroke="${blocked ? A : I}" stroke-width="2"/>`;
    o += `<rect x="252" y="236" width="68" height="34" fill="${blocked ? 'var(--paper)' : I}" stroke="${blocked ? A : I}" stroke-width="2"/><text x="286" y="257" text-anchor="middle" font-size="11" font-weight="700" fill="${blocked ? A : 'var(--paper)'}">BAKE</text>`;
    o += `<path d="M300 181 V236" fill="none" stroke="${blocked ? A : I}" stroke-width="2" ${blocked ? 'stroke-dasharray="3 4"' : ''}/>`;
    if (force && failed.size) o += `<text x="286" y="290" text-anchor="middle" font-size="9" fill="${A}">FORCED</text>`;
    o += `<text x="16" y="8" font-size="9" fill="var(--ink-2)">${esc(T('7 clearances', '7 Abstände'))}</text><text x="16" y="152" font-size="9" fill="var(--ink-2)">${esc(T('7 counts', '7 Zählungen'))}</text>`;
    $('#gsvg').innerHTML = o;
    const names = [...failed].map(k => { const c = k[0] === 'c' ? G.checks[+k.slice(1)] : G.counts[+k.slice(1)]; return T(c.en, c.de); });
    const st = $('#gstate');
    st.className = 'gstate' + (blocked ? ' no' : '');
    st.innerHTML = !failed.size
      ? `<b>${esc(T('Bake allowed', 'Bake freigegeben'))}</b><p>${esc(T(`All 14 pass. Writes ${nf(G.objects)} objects to GH_R12_PARAMETRIC.`, `Alle 14 bestanden. Schreibt ${nf(G.objects)} Objekte nach GH_R12_PARAMETRIC.`))}</p>`
      : force
        ? `<b>${esc(T('Bake forced', 'Bake erzwungen'))}</b><p>${esc(T(`The bypass toggle overrides ${failed.size} failing: `, `Der Schalter übergeht ${failed.size} nicht bestandene: `))}${esc(names.join(', '))}</p>`
        : `<b>${esc(T('Bake blocked', 'Bake gesperrt'))}</b><p>${esc(T(`${failed.size} failing: `, `${failed.size} nicht bestanden: `))}${esc(names.join(', '))}</p>`;
  };
  const draw = () => { list(); svg(); };
  $('#gate').addEventListener('click', e => {
    const b = e.target.closest('button[data-k]'); if (!b) return;
    const k = b.dataset.k; failed.has(k) ? failed.delete(k) : failed.add(k);
    b.setAttribute('aria-pressed', String(failed.has(k))); svg();
  });
  $('#greset')?.addEventListener('click', () => { failed.clear(); draw(); });
  $('#gforce')?.addEventListener('change', e => { force = e.target.checked; svg(); });
  renders.push(draw);
}

/* ---------- wipe between two images (drag on the image or use the slider) ---------- */
function wipe(stage, input) {
  const set = v => { stage.style.setProperty('--cut', v + '%'); if (input) input.value = v; };
  input?.addEventListener('input', () => set(input.value));
  let drag = false;
  const at = e => { const r = stage.getBoundingClientRect(); set(Math.round(clamp((e.clientX - r.left) / r.width) * 100)); };
  stage.addEventListener('pointerdown', e => { if (stage.dataset.mode && stage.dataset.mode !== 'compare') return; drag = true; stage.setPointerCapture(e.pointerId); at(e); });
  stage.addEventListener('pointermove', e => { if (drag) at(e); });
  stage.addEventListener('pointerup', () => drag = false);
  stage.addEventListener('pointercancel', () => drag = false);
}
$$('[data-wipe]').forEach(st => wipe(st, document.getElementById(st.dataset.wipe)));

/* ---------- source / rebuild / deviation viewer ---------- */
const V = json('viewData');
if (V && $('#stage')) {
  const st = $('#stage'), [sc, rb, dv] = ['.sc', '.rb', '.dv'].map(s => $(s, st));
  let view = V.views[0].id, mode = 'compare';
  const modes = () => [{ id: 'compare', label: T('Compare', 'Vergleich') }, { id: 'source', label: T('Source', 'Quelle') }, { id: 'rebuild', label: T('Rebuild', 'Nachbau') }, { id: 'deviation', label: T('Deviation', 'Abweichung') }];
  const draw = () => {
    const v = V.views.find(x => x.id === view);
    chips($('#vtabs'), V.views.map(x => ({ id: x.id, label: T(x.en, x.de) })), view);
    chips($('#vmodes'), modes(), mode);
    sc.src = `${V.base}${view}-source.webp`; rb.src = `${V.base}${view}-rebuild.webp`; dv.src = `${V.base}${view}-deviation.webp`;
    sc.alt = T(`Source model, ${v.en} view`, `Quellmodell, Ansicht ${v.de}`); rb.alt = T(`Grasshopper rebuild, ${v.en} view`, `Grasshopper-Nachbau, Ansicht ${v.de}`); dv.alt = T(`Deviation map, ${v.en} view`, `Abweichungskarte, Ansicht ${v.de}`);
    st.dataset.mode = mode;
    sc.classList.toggle('on', mode === 'compare' || mode === 'source');
    rb.classList.toggle('on', mode === 'compare' || mode === 'rebuild');
    dv.classList.toggle('on', mode === 'deviation');
    $('#vcutw').hidden = mode !== 'compare';
    $('#vpct').textContent = v.fit != null ? v.fit + '%' : '—';
    $('#vtxt').textContent = v.fit != null ? T('of this view lies within 0.3 m of the source', 'dieser Ansicht liegen innerhalb von 0,3 m zur Quelle') : T('not measured for this view; see the five orthographic views', 'für diese Ansicht nicht gemessen; siehe die fünf Orthogonalansichten');
    $$('#fitbars li').forEach(li => li.classList.toggle('hi', li.dataset.v === view));
  };
  radioKeys($('#vtabs'), id => { view = id; draw(); });
  radioKeys($('#vmodes'), id => { mode = id; draw(); });
  $('#fitbars')?.addEventListener('click', e => { const li = e.target.closest('[data-v]'); if (li) { view = li.dataset.v; draw(); st.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); } });
  renders.push(draw);
  V.views.forEach(x => ['source', 'rebuild', 'deviation'].forEach(k => { const i = new Image(); i.src = `${V.base}${x.id}-${k}.webp`; }));
}

/* ---------- lean diagram: angle follows floor height and shift per floor ---------- */
const LN = json('leanData');
if (LN && $('#leansvg')) {
  const inp = $('#leanIn');
  const draw = () => {
    const s = +inp.value, h = LN.floorH, w = LN.width, k = 3.1;
    const ang = s === 0 ? 90 : Math.atan(h / s) * 180 / Math.PI;
    const W0 = 20 + 4 * 4.6 * k + w * k + 20, H0 = (LN.base + LN.lean + LN.shaft) * h * k + 26 + 40;
    let o = '', y = H0 - 26, x = 20 + 4 * 4.6 * k;
    const fl = (x0, y0, x1, y1, lean) => `<path d="M${x0} ${y0} L${x0 + w * k} ${y0} L${x1 + w * k} ${y1} L${x1} ${y1} Z" fill="${lean ? 'var(--paper-2)' : 'var(--paper)'}" stroke="var(--ink)" stroke-width="1"/>`;
    o += `<line x1="8" y1="${y}" x2="${W0 - 8}" y2="${y}" stroke="var(--ink)" stroke-width="1.5"/>`;
    for (let i = 0; i < LN.base; i++) { o += fl(x, y, x, y - h * k, false); y -= h * k; }
    const ly0 = y, lx0 = x;
    for (let i = 0; i < LN.lean; i++) { o += fl(x, y, x - s * k, y - h * k, true); x -= s * k; y -= h * k; }
    for (let i = 0; i < LN.shaft; i++) { o += fl(x, y, x, y - h * k, false); y -= h * k; }
    o += `<path d="M${x} ${y} L${x + w * k} ${y} L${x + w * k} ${y - w * k * Math.tan(LN.crown * Math.PI / 180)} Z" fill="var(--ink)"/>`;
    if (s > 0) { o += `<path d="M${lx0} ${ly0} A 34 34 0 0 0 ${lx0 - 34 * Math.cos(ang * Math.PI / 180)} ${ly0 - 34 * Math.sin(ang * Math.PI / 180)}" fill="none" stroke="var(--accent)" stroke-width="2"/><line x1="${lx0}" y1="${ly0}" x2="${lx0 - 60}" y2="${ly0}" stroke="var(--accent)" stroke-dasharray="3 3"/>`; }
    o += `<text x="10" y="${H0 - 8}" font-size="10" fill="var(--ink-2)">W</text><text x="${W0 - 18}" y="${H0 - 8}" font-size="10" fill="var(--ink-2)">${T('E', 'O')}</text>`;
    const svg = $('#leansvg'); svg.setAttribute('viewBox', `0 0 ${W0.toFixed(0)} ${H0.toFixed(0)}`); svg.innerHTML = o;
    $('#leanOut').textContent = nf(s, 3) + ' m';
    $('#leanAng').textContent = nf(ang, 2) + '°';
    $('#leanTot').textContent = T(`${nf(4 * s, 2)} m over the ${LN.lean} leaning floors`, `${nf(4 * s, 2)} m über die ${LN.lean} geneigten Geschosse`);
  };
  inp.addEventListener('input', draw);
  $('#leanReset')?.addEventListener('click', () => { inp.value = LN.shift; draw(); });
  renders.push(draw);
}

/* ---------- review findings, filterable by Astra's rating ---------- */
const F = json('findData');
if (F && $('#ftab')) {
  let cur = 'all';
  const draw = () => {
    const n = r => F.rows.filter(x => x.s === r).length;
    chips($('#ffilter'), [{ id: 'all', label: T('All', 'Alle'), n: F.rows.length }, { id: 'High', label: T('High', 'Hoch'), n: n('High') }, { id: 'Medium', label: T('Medium', 'Mittel'), n: n('Medium') }, { id: 'Low', label: T('Low', 'Niedrig'), n: n('Low') }], cur);
    const H = [T('#', 'Nr.'), T('Rating', 'Stufe'), T('Where', 'Ort'), T('Finding', 'Befund'), T('Verdict', 'Bewertung'), T('Fix in v2', 'Korrektur in v2')];
    $('#ftab').innerHTML = `<thead><tr>${H.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>` + F.rows.map(r =>
      `<tr ${cur !== 'all' && r.s !== cur ? 'hidden' : ''}><td data-l="${esc(H[0])}">${r.n}</td><td data-l="${esc(H[1])}"><span class="sev ${r.s === 'High' ? 'h' : ''}">${esc(T(r.s, { High: 'Hoch', Medium: 'Mittel', Low: 'Niedrig' }[r.s]))}</span></td><td data-l="${esc(H[2])}">${esc(T(r.w, r.wd))}</td><td data-l="${esc(H[3])}">${esc(T(r.f, r.fd))}</td><td data-l="${esc(H[4])}"><span class="verd ${r.v.startsWith('Confirmed') ? 'c' : ''}">${esc(T(r.v, r.vd))}</span></td><td data-l="${esc(H[5])}">${esc(T(r.x, r.xd))}</td></tr>`).join('') + '</tbody>';
    const shown = cur === 'all' ? F.rows.length : n(cur);
    $('#fcount').textContent = T(`Showing ${shown} of ${F.rows.length}. ${F.rows.filter(r => r.v.startsWith('Confirmed')).length} were confirmed by a check in Rhino or in the code; all 21 are fixed, warned or reported in v2.`, `${shown} von ${F.rows.length} angezeigt. ${F.rows.filter(r => r.v.startsWith('Confirmed')).length} wurden durch eine Prüfung in Rhino oder im Code bestätigt; alle 21 sind in v2 korrigiert, gewarnt oder gemeldet.`);
  };
  radioKeys($('#ffilter'), id => { cur = id; draw(); });
  renders.push(draw);
}

/* ---------- start ---------- */
let saved = 'de'; try { saved = localStorage.getItem('lang') || ((navigator.language || '').toLowerCase().startsWith('en') ? 'en' : 'de'); } catch (e) { }
setLang(saved === 'de' ? 'de' : 'en');
}
