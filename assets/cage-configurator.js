/* Mount Hood Filtration — Cage Configurator
   ---------------------------------------------------------------------------
   Renders an interactive filter-cage builder into #cageBuilder:
   type, diameter, length, wire count, material, construction, top, venturi
   and quantity, with a live line drawing (side + end view) and a
   "Quote This Cage" button that opens the shared RFQ drawer
   (assets/rfq-wizard.js) in Cages mode with every spec pre-filled.
   No prices.
   --------------------------------------------------------------------------- */
(function () {
  'use strict';

  const root = document.getElementById('cageBuilder');
  if (!root) return;

  const TYPES = {
    round:    { label: 'Round',                 hint: 'Pulse-jet standard · top-load or snap-band', style: 'One-Piece Pulse-Jet Cage' },
    star:     { label: 'Star Ring',             hint: 'Star-profile support rings',                 style: 'One-Piece Pulse-Jet Cage' },
    oval:     { label: 'Oval',                  hint: 'Asphalt & low-headroom collectors',          style: 'One-Piece Pulse-Jet Cage' },
    envelope: { label: 'Envelope / Flat Panel', hint: 'Flat bags · side-access collectors',         style: 'One-Piece Pulse-Jet Cage' }
  };
  const DIAS = ['4.50', '4.75', '5.00', '5.50', '5.75', '6.00', '6.25'];
  const LENS = ['96', '120', '144', '168', '192', '240'];
  const COMMON = [
    ['round', '4.50', '96'], ['round', '4.50', '120'], ['round', '5.00', '120'], ['round', '5.75', '120'],
    ['round', '6.00', '120'], ['round', '6.00', '144'], ['star', '6.00', '120'], ['round', '6.25', '168'],
    ['round', '6.00', '192'], ['round', '6.25', '240']
  ];
  const MATERIALS = ['Galvanized Steel (Standard)', 'Carbon / Basic Steel', '304 Stainless Steel', '316 Stainless Steel'];
  const BUILDS = [
    ['1', '1-Piece', '1-Piece — Turned Flange Top / Welded Cup'],
    ['2', '2-Piece Twist-Lock', '2-Piece Split — Twist-Lok'],
    ['3', '3-Piece Twist-Lock', '3-Piece Split — Asphalt / Multi-Pocket']
  ];
  const RTOPS = ['Turned-Down Flange', 'Roll-Formed Flange', 'Split Collar', 'Snap-Band (Flat Top)'];
  const TOPS = { round: RTOPS, star: RTOPS, oval: ['Oval Flange Plate', 'Oval Split Collar'], envelope: ['Flat Flange Plate'] };
  const VENTURIS = ['None', 'Spun Aluminum', 'Basic Steel', 'Galvanized Steel', 'Stainless Steel'];
  const ICONS = {
    round: '<circle cx="20" cy="20" r="14"/><circle cx="20" cy="20" r="17" opacity=".4"/>' + [...Array(10)].map((_, i) => { const t = i / 10 * 6.283; return `<circle cx="${(20 + Math.cos(t) * 14).toFixed(1)}" cy="${(20 + Math.sin(t) * 14).toFixed(1)}" r="1.6" fill="currentColor" stroke="none"/>`; }).join(''),
    star: '<path d="' + [...Array(16)].map((_, i) => { const t = i / 16 * 6.283 - 1.571, r = i % 2 ? 10 : 16; return `${i ? 'L' : 'M'}${(20 + Math.cos(t) * r).toFixed(1)} ${(20 + Math.sin(t) * r).toFixed(1)}`; }).join('') + 'Z"/>',
    oval: '<rect x="11" y="4" width="18" height="32" rx="9"/>',
    envelope: '<rect x="13" y="3" width="14" height="34" rx="3"/><path d="M17 6V34M23 6V34" opacity=".5"/>'
  };

  const st = { type: 'round', dia: '6.00', len: '120', wires: '12', mat: MATERIALS[0], build: '1', top: 'Turned-Down Flange', venturi: 'None', qty: '', oval: '' };

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const btn = (group, val, label, on, extra = '') =>
    `<button type="button" data-cb="${group}" data-val="${esc(val)}" class="rounded-md border px-3 py-2 font-mono text-[11px] transition ${on ? 'border-white bg-white text-black' : 'border-line bg-pureBlack text-white hover:border-white/60'} ${extra}">${label}</button>`;
  const lab = (t) => `<span class="mb-1.5 block font-mono text-[10px] font-semibold tracking-wider text-muted uppercase">${t}</span>`;

  /* ── Live drawing ─────────────────────────────────────────────────────── */
  function drawing() {
    const W = 760, H = 250;
    const len = Math.max(24, Math.min(400, parseFloat(st.len) || 120));
    const dia = parseFloat(st.dia) || 6;
    const flat = st.type === 'oval' || st.type === 'envelope';
    const x0 = 70, x1 = 520, L = x1 - x0;
    const h = Math.max(34, Math.min(86, dia * 12)) * (st.type === 'envelope' ? 1.25 : 1);
    const cy = 112, yt = cy - h / 2, yb = cy + h / 2;
    const out = [];
    const P = (d, extra = '') => out.push(`<path d="${d}" ${extra}/>`);

    // vertical wires (side view shows roughly half of them)
    const nW = parseInt(st.wires, 10);
    const vis = Math.max(3, Math.round(nW / 2));
    for (let i = 0; i < vis; i++) {
      const y = yt + (h * i) / (vis - 1);
      P(`M${x0} ${y.toFixed(1)}H${x1}`, `opacity="${i === 0 || i === vis - 1 ? 1 : 0.55}"`);
    }
    // support rings every ~8"
    const nRings = Math.max(2, Math.round(len / 8));
    for (let i = 1; i < nRings; i++) {
      const x = x0 + (L * i) / nRings;
      P(`M${x.toFixed(1)} ${yt}V${yb}`, 'opacity=".45"');
    }
    // split joints
    const pieces = parseInt(st.build, 10);
    for (let i = 1; i < pieces; i++) {
      const x = x0 + (L * i) / pieces;
      out.push(`<rect x="${(x - 6).toFixed(1)}" y="${yt - 5}" width="12" height="${h + 10}" rx="2" fill="#000"/>`);
      P(`M${(x - 6).toFixed(1)} ${yt - 5}V${yb + 5}M${(x + 6).toFixed(1)} ${yt - 5}V${yb + 5}`);
      out.push(`<text x="${x.toFixed(1)}" y="${yb + 22}" text-anchor="middle" font-size="9" fill="#fff" stroke="none" opacity=".6">SPLIT</text>`);
    }
    // top (left) flange / collar
    if (st.top.startsWith('Snap')) {
      P(`M${x0} ${yt - 3}V${yb + 3}`, 'stroke-width="3"');
    } else if (st.top.includes('Collar')) {
      out.push(`<rect x="${x0 - 14}" y="${yt - 6}" width="18" height="${h + 12}" rx="3"/>`);
      P(`M${x0 - 5} ${yt - 6}V${yt + 6}`, 'opacity=".6"');
    } else {
      P(`M${x0} ${yt - 12}V${yb + 12}`, 'stroke-width="3"');
      P(`M${x0 - 8} ${yt - 12}H${x0}M${x0 - 8} ${yb + 12}H${x0}`);
    }
    // venturi
    if (st.venturi !== 'None') {
      const vl = 46;
      P(`M${x0} ${yt + 4}Q${x0 + vl * 0.55} ${cy - h * 0.18} ${x0 + vl} ${cy - h * 0.2}M${x0} ${yb - 4}Q${x0 + vl * 0.55} ${cy + h * 0.18} ${x0 + vl} ${cy + h * 0.2}`, 'stroke-dasharray="4 3"');
      out.push(`<text x="${x0 + vl + 8}" y="${cy + 3}" font-size="9" fill="#fff" stroke="none" opacity=".7">VENTURI</text>`);
    }
    // bottom (right) cup / pan
    out.push(`<path d="M${x1} ${yt}H${x1 + 8}Q${x1 + 16} ${yt} ${x1 + 16} ${yt + 8}V${yb - 8}Q${x1 + 16} ${yb} ${x1 + 8} ${yb}H${x1}"/>`);

    // dimensions
    const dy = yb + 42;
    P(`M${x0} ${yb + 30}V${dy + 6}M${x1 + 16} ${yb + 30}V${dy + 6}`, 'opacity=".5"');
    P(`M${x0 + 4} ${dy}H${x1 + 12}`, 'marker-start="url(#cbA)" marker-end="url(#cbA)" opacity=".7"');
    out.push(`<text x="${(x0 + x1) / 2}" y="${dy - 6}" text-anchor="middle" font-size="11" fill="#fff" stroke="none">${esc(st.len || '?')}" OVERALL LENGTH</text>`);

    // end view
    const ex = 650, ey = 112;
    const odLabel = flat ? (st.oval || 'Oval size TBD') : `${st.dia}" OD`;
    if (flat) {
      const rw = st.type === 'envelope' ? 34 : 44, rh = st.type === 'envelope' ? 74 : 62;
      out.push(`<rect x="${ex - rw}" y="${ey - rh}" width="${rw * 2}" height="${rh * 2}" rx="${st.type === 'envelope' ? 8 : rw}"/>`);
      for (let i = 0; i < nW; i++) {
        const t = (i / nW) * Math.PI * 2;
        const px = ex + Math.cos(t) * (rw - 1), py = ey + Math.sin(t) * (rh - 1);
        out.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2.6" fill="#fff" stroke="none"/>`);
      }
    } else if (st.type === 'star') {
      const pts = nW, ro = 66, ri = 50;
      out.push('<path d="' + [...Array(pts * 2)].map((_, i) => { const t = (i / (pts * 2)) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? ri : ro; return `${i ? 'L' : 'M'}${(ex + Math.cos(t) * r).toFixed(1)} ${(ey + Math.sin(t) * r).toFixed(1)}`; }).join('') + 'Z"/>');
      if (!st.top.startsWith('Snap')) out.push(`<circle cx="${ex}" cy="${ey}" r="${ro + 9}" opacity=".45"/>`);
      for (let i = 0; i < pts; i++) {
        const t = (i / pts) * Math.PI * 2 - Math.PI / 2;
        out.push(`<circle cx="${(ex + Math.cos(t) * ro).toFixed(1)}" cy="${(ey + Math.sin(t) * ro).toFixed(1)}" r="2.8" fill="#fff" stroke="none"/>`);
      }
    } else {
      const r = 66;
      out.push(`<circle cx="${ex}" cy="${ey}" r="${r}"/>`);
      if (!st.top.startsWith('Snap')) out.push(`<circle cx="${ex}" cy="${ey}" r="${r + 9}" opacity=".45"/>`);
      if (st.venturi !== 'None') out.push(`<circle cx="${ex}" cy="${ey}" r="${r * 0.55}" stroke-dasharray="4 3"/>`);
      for (let i = 0; i < nW; i++) {
        const t = (i / nW) * Math.PI * 2 - Math.PI / 2;
        out.push(`<circle cx="${(ex + Math.cos(t) * r).toFixed(1)}" cy="${(ey + Math.sin(t) * r).toFixed(1)}" r="2.8" fill="#fff" stroke="none"/>`);
      }
    }
    out.push(`<text x="${ex}" y="${ey + 100}" text-anchor="middle" font-size="11" fill="#fff" stroke="none">${esc(odLabel)} · ${nW} WIRES</text>`);
    out.push(`<text x="${ex}" y="20" text-anchor="middle" font-size="9" fill="#fff" stroke="none" opacity=".55">END VIEW</text>`);
    out.push(`<text x="${x0}" y="20" font-size="9" fill="#fff" stroke="none" opacity=".55">SIDE VIEW — ${esc(TYPES[st.type].label.toUpperCase())}</text>`);

    return `<svg viewBox="0 0 ${W} ${H}" class="h-auto w-full" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" font-family="JetBrains Mono, ui-monospace, monospace" role="img" aria-label="Drawing of the configured cage">
      <defs><marker id="cbA" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10" fill="none" stroke="#fff" stroke-width="1.2"/></marker>
      <pattern id="cbDots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#fff" stroke="none" opacity=".12"/></pattern></defs>
      <rect width="${W}" height="${H}" fill="url(#cbDots)" stroke="none"/>${out.join('')}</svg>`;
  }

  /* ── Spec text + quote button ─────────────────────────────────────────── */
  function size() { return (st.type === 'oval' || st.type === 'envelope') ? (st.oval || 'size TBD') : `${st.dia}" OD`; }
  function specLine() {
    const b = BUILDS.find((x) => x[0] === st.build)[1];
    return `${TYPES[st.type].label} cage · ${size()} × ${st.len || '?'}" L · ${st.wires} wires · ${st.mat.replace(' (Standard)', '')} · ${b} · ${st.top}` +
      (st.venturi !== 'None' ? ` · ${st.venturi} venturi` : '') + (st.qty ? ` · Qty ${st.qty}` : '');
  }
  function quoteAttrs() {
    const b = BUILDS.find((x) => x[0] === st.build);
    let build = b[2];
    if (st.build === '1' && st.top.includes('Collar')) build = 'Split Collar Top';
    const wire = `${st.wires} Vertical Wires ${st.venturi !== 'None' ? '+ Spun Venturi' : '(No Venturi)'}`;
    const note = `Cage configurator: ${specLine()}.`;
    const flat = st.type === 'oval' || st.type === 'envelope';
    return {
      'data-rfq-mode': 'cages',
      'data-rfq-cage-style': st.build === '1' ? TYPES[st.type].style : (st.build === '2' ? 'Two-Piece Twist-Lock Cage' : '3-Piece Multi-Pocket Retainer Cage'),
      'data-rfq-diameter': flat ? (st.oval || '') : `${st.dia}"`,
      'data-rfq-length': st.len ? `${st.len}"` : '',
      'data-rfq-cage-material': st.mat,
      'data-rfq-cage-construction': build,
      'data-rfq-cage-wire': wire,
      'data-rfq-note': note
    };
  }

  /* ── Render ───────────────────────────────────────────────────────────── */
  function render() {
    const flat = st.type === 'oval' || st.type === 'envelope';
    if (!TOPS[st.type].includes(st.top)) st.top = TOPS[st.type][0];
    const q = quoteAttrs();
    const qa = Object.entries(q).map(([k, v]) => `${k}="${esc(v)}"`).join(' ');

    root.innerHTML = `
      <div class="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
        <div class="space-y-5">
          <div>${lab('1 · Cage type')}
            <div class="grid grid-cols-2 gap-2">${Object.entries(TYPES).map(([k, t]) =>
              `<button type="button" data-cb="type" data-val="${k}" class="rounded-lg border p-3 text-left transition ${st.type === k ? 'border-white bg-white text-black' : 'border-line bg-pureBlack text-white hover:border-white/60'}">
                 <span class="flex items-center gap-2.5"><svg viewBox="0 0 40 40" class="h-9 w-9 shrink-0" fill="none" stroke="currentColor" stroke-width="1.6">${ICONS[k]}</svg><span><span class="block text-xs font-bold">${t.label}</span><span class="mt-0.5 block text-[10px] ${st.type === k ? 'text-black/60' : 'text-muted'}">${t.hint}</span></span></span></button>`).join('')}
            </div>
          </div>
          <div>${lab(flat ? '2 · Cage size (W × D)' : '2 · Diameter (OD)')}
            ${flat
              ? `<input id="cbOval" type="text" value="${esc(st.oval)}" placeholder='e.g. 3.5" × 8" or "match my old cage"' class="w-full rounded-md border border-line bg-pureBlack px-3 py-2 font-mono text-xs text-white placeholder-muted/60 focus:border-white focus:outline-none" />`
              : `<div class="flex flex-wrap gap-1.5">${DIAS.map((d) => btn('dia', d, d + '"', st.dia === d)).join('')}
                 <input id="cbDia" type="text" inputmode="decimal" value="${DIAS.includes(st.dia) ? '' : esc(st.dia)}" placeholder="Other" class="w-20 rounded-md border border-line bg-pureBlack px-2 py-2 font-mono text-[11px] text-white placeholder-muted/60 focus:border-white focus:outline-none" /></div>`}
          </div>
          <div>${lab('3 · Overall length (inches)')}
            <div class="flex flex-wrap gap-1.5">${LENS.map((l) => btn('len', l, l + '"', st.len === l)).join('')}
              <input id="cbLen" type="text" inputmode="decimal" value="${LENS.includes(st.len) ? '' : esc(st.len)}" placeholder="Other" class="w-20 rounded-md border border-line bg-pureBlack px-2 py-2 font-mono text-[11px] text-white placeholder-muted/60 focus:border-white focus:outline-none" /></div>
          </div>
          <div class="grid gap-5 sm:grid-cols-2">
            <div>${lab('4 · Vertical wires')}<div class="flex gap-1.5">${['10', '12', '20'].map((w) => btn('wires', w, w, st.wires === w, 'flex-1')).join('')}</div></div>
            <div>${lab('5 · Construction')}<div class="flex gap-1.5">${BUILDS.map((b) => btn('build', b[0], b[1].replace('-Piece Twist-Lock', '-Pc Twist'), st.build === b[0], 'flex-1')).join('')}</div></div>
          </div>
          <div>${lab('6 · Material')}<div class="grid grid-cols-2 gap-1.5">${MATERIALS.map((m) => btn('mat', m, m.replace(' (Standard)', ' (std)'), st.mat === m)).join('')}</div></div>
          <div class="grid gap-5 sm:grid-cols-2">
            <div>${lab('7 · Top')}<select id="cbTop" class="w-full rounded-md border border-line bg-pureBlack px-3 py-2 font-mono text-xs text-white focus:border-white focus:outline-none">${TOPS[st.type].map((t) => `<option ${t === st.top ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
            <div>${lab('8 · Venturi')}<select id="cbVen" class="w-full rounded-md border border-line bg-pureBlack px-3 py-2 font-mono text-xs text-white focus:border-white focus:outline-none">${VENTURIS.map((v) => `<option ${v === st.venturi ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
          </div>
        </div>

        <div class="flex flex-col rounded-xl border border-line bg-pureBlack p-4 sm:p-5 lg:sticky lg:top-24 lg:self-start">
          <div id="cbDraw" class="text-white">${drawing()}</div>
          <p id="cbSpec" class="mt-3 border-t border-line pt-3 font-mono text-[11px] leading-relaxed text-white">${esc(specLine())}</p>
          <div class="mt-4 flex flex-wrap items-end gap-2">
            <label class="block">${lab('Quantity')}<input id="cbQty" type="text" inputmode="numeric" value="${esc(st.qty)}" placeholder="e.g. 250" class="w-28 rounded-md border border-line bg-surface px-3 py-2.5 font-mono text-xs text-white placeholder-muted/60 focus:border-white focus:outline-none" /></label>
            <a id="cbQuote" href="mailto:info@mounthoodfiltration.com?subject=${encodeURIComponent('RFQ - Cages: ' + specLine())}" ${qa} class="flex-1 whitespace-nowrap rounded-md bg-white px-5 py-3 text-center text-xs font-bold tracking-wider text-black uppercase transition hover:bg-neutral-200">Quote This Cage &rarr;</a>
          </div>
          <p class="mt-2 font-mono text-[10px] text-zinc-600">Not sure on a spec? Pick your best guess &mdash; we confirm against your old cage or bag before building.</p>
        </div>
      </div>

      <div class="mt-10">
        ${lab('Common pulse-jet cage sizes')}
        <div class="flex flex-wrap gap-1.5">${COMMON.map(([t, d, l]) =>
          `<button type="button" data-cb-common="${t}|${d}|${l}" class="rounded-md border border-line bg-surface px-3 py-2 font-mono text-[11px] text-white transition hover:border-white">${d}" × ${l}"${t === 'star' ? ' star ring' : ''}</button>`).join('')}
        </div>
      </div>

      <div class="mt-8 flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 sm:flex-row sm:items-center">
        <svg viewBox="0 0 120 60" class="h-14 w-28 shrink-0 text-white" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 10V50M6 14Q40 22 70 26H114M6 46Q40 38 70 34H114" /><path d="M70 26V34" opacity=".5"/><path d="M2 10H10M2 50H10" /></svg>
        <div class="flex-1"><p class="text-sm font-bold text-white">Venturis only?</p><p class="mt-0.5 text-xs text-muted">Spun aluminum, basic, galvanized and stainless steel venturis &mdash; standard styles or built to your print.</p></div>
        <a href="mailto:info@mounthoodfiltration.com?subject=RFQ%20-%20Venturis" data-rfq-mode="cages" data-rfq-cage-style="Spun Venturis" data-rfq-note="Venturis only — please quote. Material / size / quantity:" class="whitespace-nowrap rounded-md border border-white px-4 py-2.5 text-center text-xs font-bold tracking-wider text-white uppercase transition hover:bg-white hover:text-black">Quote Venturis</a>
      </div>`;
  }

  function set(k, v) { st[k] = v; render(); }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cb]');
    if (b) { set(b.dataset.cb, b.dataset.val); return; }
    const c = e.target.closest('[data-cb-common]');
    if (c) {
      const [t, d, l] = c.dataset.cbCommon.split('|');
      st.type = t; st.dia = d; st.len = l; render();
      root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
  // Free-text inputs: update state without stealing focus on every keystroke
  root.addEventListener('change', (e) => {
    const id = e.target.id;
    if (id === 'cbTop') set('top', e.target.value);
    if (id === 'cbVen') set('venturi', e.target.value);
  });
  // Free-text inputs: refresh only the drawing, spec line and quote link (inputs keep focus)
  function refresh() {
    document.getElementById('cbDraw').innerHTML = drawing();
    document.getElementById('cbSpec').textContent = specLine();
    const q = document.getElementById('cbQuote');
    Object.entries(quoteAttrs()).forEach(([k, v]) => q.setAttribute(k, v));
    q.href = 'mailto:info@mounthoodfiltration.com?subject=' + encodeURIComponent('RFQ - Cages: ' + specLine());
    root.querySelectorAll('[data-cb="dia"],[data-cb="len"]').forEach((b) => {
      const on = st[b.dataset.cb] === b.dataset.val;
      b.className = b.className.replace(on ? /border-line bg-pureBlack text-white hover:border-white\/60/ : /border-white bg-white text-black/, on ? 'border-white bg-white text-black' : 'border-line bg-pureBlack text-white hover:border-white/60');
    });
  }
  root.addEventListener('input', (e) => {
    const map = { cbDia: 'dia', cbLen: 'len', cbQty: 'qty', cbOval: 'oval' };
    const k = map[e.target.id];
    if (!k) return;
    const v = e.target.value.trim().replace(/["”]/g, '');
    if (v || k === 'qty' || k === 'oval') st[k] = v;
    refresh();
  });

  render();
})();
