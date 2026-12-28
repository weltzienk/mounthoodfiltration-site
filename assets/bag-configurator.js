/* Mount Hood Filtration — Filter Bag Configurator
   ---------------------------------------------------------------------------
   Renders a "Build Your Bag" builder into #bagBuilder: bag style, top,
   bottom, diameter, length, media, felt weight, wear cuff and quantity,
   with a live line drawing and a "Quote This Bag" button that opens the
   shared RFQ drawer (assets/rfq-wizard.js) in Bags mode with every spec
   pre-filled. All option text matches the drawer's own options exactly.
   No prices.
   --------------------------------------------------------------------------- */
(function () {
  'use strict';

  const root = document.getElementById('bagBuilder');
  if (!root) return;

  const STYLES = {
    'Pulse-Jet Bag':   { hint: 'Cage-supported · cleaned by air pulse', top: 'Stainless Snap-Band', bottom: 'Standard Sewn Disc Bottom', pockets: 1 },
    'Shaker Bag':      { hint: 'Hung from the top · shaken clean',     top: 'Loop / Strap / Grommet', bottom: 'Open / Beaded / Raw Edge', pockets: 1 },
    'Reverse-Air Bag': { hint: 'Large-diameter · anti-collapse rings', top: 'Steel Ring Top', bottom: 'Open / Beaded / Raw Edge', pockets: 1 },
    'Welded-Seam Bag': { hint: 'Heat-sealed seam · no needle holes',   top: 'Stainless Snap-Band', bottom: 'Standard Sewn Disc Bottom', pockets: 1, welded: true },
    'Two-Pocket Bag':  { hint: 'Two bags sewn to one cuff',            top: 'Raw Edge / Corded Cuff', bottom: 'Folded / Flat-Sewn Bottom', pockets: 2 },
    'Tri-Pocket Bag':  { hint: 'Three bags sewn to one cuff',          top: 'Raw Edge / Corded Cuff', bottom: 'Folded / Flat-Sewn Bottom', pockets: 3 }
  };
  const TOPS = ['Stainless Snap-Band', 'Rolled Flange Top', 'Steel Ring Top', 'Raw Edge / Corded Cuff', 'Loop / Strap / Grommet'];
  const BOTTOMS = ['Standard Sewn Disc Bottom', 'Folded / Flat-Sewn Bottom', 'Open / Beaded / Raw Edge'];
  const MEDIA = [
    'Polyester Felt 275°F', 'Polypropylene 190°F', 'Acrylic 260°F', 'Nomex® / Aramid 400°F', 'P84® Polyimide 500°F',
    'PPS / Ryton® 375°F', 'PTFE / Teflon® 500°F', 'Woven Fiberglass 500°F', 'Polyester Felt w/ ePTFE Membrane 275°F',
    'Nomex® / Aramid w/ ePTFE Membrane 400°F', 'PPS / Ryton® w/ ePTFE Membrane 375°F', 'No Clue — Help Me Pick for My Dust & Temp'
  ];
  const WEIGHTS = ['14 oz/sq. yd. (Standard Felt)', '16 oz/sq. yd. (Heavy-Duty Felt)', '14 oz + ePTFE Membrane Laminate', '16 oz + ePTFE Membrane Laminate', 'Not Sure / Match OEM Spec'];
  const DIAS = ['4.50', '4.75', '5.00', '5.75', '6.00', '6.25', '8.00', '11.50'];
  const LENS = ['96', '120', '144', '168', '192', '240'];
  const COMMON = [
    ['Pulse-Jet Bag', '4.50', '96'], ['Pulse-Jet Bag', '4.75', '120'], ['Pulse-Jet Bag', '5.00', '120'], ['Pulse-Jet Bag', '5.75', '120'],
    ['Pulse-Jet Bag', '6.00', '144'], ['Pulse-Jet Bag', '6.25', '168'], ['Pulse-Jet Bag', '6.00', '240'], ['Shaker Bag', '5.00', '96'],
    ['Reverse-Air Bag', '11.50', '240']
  ];

  const st = { style: 'Pulse-Jet Bag', top: 'Stainless Snap-Band', bottom: 'Standard Sewn Disc Bottom', dia: '6.00', len: '120', media: MEDIA[0], weight: WEIGHTS[0], cuff: 'No', qty: '' };

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const on = 'border-white bg-white text-black', off = 'border-line bg-pureBlack text-white hover:border-white/60';
  const btn = (group, val, label, sel, extra = '') =>
    `<button type="button" data-bb="${group}" data-val="${esc(val)}" class="rounded-md border px-3 py-2 font-mono text-xs transition ${sel ? on : off} ${extra}">${label}</button>`;
  const lab = (t) => `<span class="mb-1.5 block font-mono text-[11px] font-semibold tracking-wider text-muted uppercase">${t}</span>`;
  const sel = (id, list, cur) => `<select id="${id}" class="w-full rounded-md border border-line bg-pureBlack px-3 py-2.5 font-mono text-xs text-white focus:border-white focus:outline-none">${list.map((v) => `<option ${v === cur ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>`;

  /* ── Small icons for the style cards ──────────────────────────────────── */
  function icon(style) {
    const n = STYLES[style].pockets;
    if (n > 1) {
      const w = 26 / n;
      return `<path d="M5 6H35"/>` + [...Array(n)].map((_, i) => { const x = 7 + i * (w + 1.5); return `<rect x="${x.toFixed(1)}" y="8" width="${w.toFixed(1)}" height="27" rx="${(w / 2).toFixed(1)}"/>`; }).join('');
    }
    if (style === 'Shaker Bag') return '<path d="M20 2V6"/><circle cx="20" cy="7.5" r="1.8"/><rect x="13" y="10" width="14" height="27" rx="2"/>';
    if (style === 'Reverse-Air Bag') return '<rect x="9" y="5" width="22" height="32" rx="2"/><path d="M9 14H31M9 23H31M9 32H31" opacity=".6"/>';
    return `<path d="M12 6H28" stroke-width="2.4"/><rect x="14" y="7" width="12" height="29" rx="6"/><path d="M20 8V35" ${STYLES[style].welded ? '' : 'stroke-dasharray="2 2"'} opacity=".6"/>`;
  }

  /* ── Live drawing (bag hangs vertically) ─────────────────────────────── */
  function drawing() {
    const W = 640, H = 300, out = [];
    const P = (d, ex = '') => out.push(`<path d="${d}" ${ex}/>`);
    const T = (x, y, s, ex = '') => out.push(`<text x="${x}" y="${y}" font-size="12" fill="#fff" stroke="none" ${ex}>${esc(s)}</text>`);
    const S = STYLES[st.style], n = S.pockets;
    const dia = parseFloat(st.dia) || 6;
    const bw = Math.max(32, Math.min(92, dia * 8)) * (n > 1 ? 0.7 : 1);
    const gap = 8, totalW = n * bw + (n - 1) * gap;
    const x0 = 175 - totalW / 2, yt = 58, yb = 266;
    const topY = yt + 14;

    // top
    const t = st.top;
    if (t === 'Stainless Snap-Band') {
      P(`M${x0 - 10} ${yt}H${x0 + totalW + 10}`, 'stroke-width="2"');
      out.push(`<rect x="${x0 - 4}" y="${yt + 2}" width="${totalW + 8}" height="12" rx="6"/>`);
      T(x0 + totalW + 18, yt + 12, 'SNAP-BAND', 'opacity=".7"');
    } else if (t === 'Rolled Flange Top') {
      out.push(`<rect x="${x0 - 14}" y="${yt}" width="${totalW + 28}" height="8" rx="4"/>`);
      P(`M${x0} ${yt + 8}V${topY}M${x0 + totalW} ${yt + 8}V${topY}`);
      T(x0 + totalW + 22, yt + 8, 'ROLLED FLANGE', 'opacity=".7"');
    } else if (t === 'Steel Ring Top') {
      out.push(`<ellipse cx="${x0 + totalW / 2}" cy="${yt + 6}" rx="${totalW / 2 + 4}" ry="5" stroke-width="2"/>`);
      P(`M${x0} ${yt + 6}V${topY}M${x0 + totalW} ${yt + 6}V${topY}`);
      T(x0 + totalW + 18, yt + 10, 'STEEL RING', 'opacity=".7"');
    } else if (t === 'Raw Edge / Corded Cuff') {
      out.push(`<rect x="${x0 - 3}" y="${yt}" width="${totalW + 6}" height="14" rx="2"/>`);
      P(`M${x0 - 3} ${yt + 7}H${x0 + totalW + 3}`, 'stroke-dasharray="2 3" opacity=".7"');
      T(x0 + totalW + 14, yt + 11, 'CORDED CUFF', 'opacity=".7"');
    } else {
      const cx = x0 + totalW / 2;
      P(`M${cx} ${yt - 30}V${yt - 12}`); out.push(`<circle cx="${cx}" cy="${yt - 8}" r="4"/>`);
      P(`M${cx - 4} ${yt - 5}L${x0 + 4} ${yt + 2}M${cx + 4} ${yt - 5}L${x0 + totalW - 4} ${yt + 2}`, 'opacity=".7"');
      out.push(`<rect x="${x0}" y="${yt + 2}" width="${totalW}" height="12" rx="2"/>`);
      T(cx + 12, yt - 12, 'STRAP + GROMMET', 'opacity=".7"');
    }

    // bag body / pockets
    for (let i = 0; i < n; i++) {
      const bx = x0 + i * (bw + gap);
      const r = st.bottom === 'Standard Sewn Disc Bottom' ? Math.min(bw / 2, 14) : 2;
      if (st.bottom === 'Open / Beaded / Raw Edge') {
        P(`M${bx} ${topY}V${yb}M${bx + bw} ${topY}V${yb}`);
        out.push(`<rect x="${bx - 3}" y="${yb}" width="${bw + 6}" height="7" rx="3.5"/>`);
      } else {
        out.push(`<path d="M${bx} ${topY}V${yb - r}Q${bx} ${yb} ${bx + r} ${yb}H${bx + bw - r}Q${bx + bw} ${yb} ${bx + bw} ${yb - r}V${topY}"/>`);
        if (st.bottom === 'Folded / Flat-Sewn Bottom') P(`M${bx} ${yb - 8}H${bx + bw}`, 'stroke-dasharray="2 3" opacity=".7"');
      }
      // seam
      P(`M${bx + bw * 0.32} ${topY + 2}V${yb - 4}`, S.welded ? 'stroke-width="2" opacity=".7"' : 'stroke-dasharray="3 4" opacity=".55"');
      // reverse-air anti-collapse rings
      if (st.style === 'Reverse-Air Bag') for (let k = 1; k < 5; k++) { const y = topY + ((yb - topY) * k) / 5; P(`M${bx} ${y}H${bx + bw}`, 'opacity=".55"'); }
      // wear cuff
      if (st.cuff === 'Yes') {
        const cy0 = yb - 46;
        out.push(`<rect x="${bx - 2}" y="${cy0}" width="${bw + 4}" height="34" fill="url(#bbHatch)" stroke-dasharray="4 3"/>`);
      }
      // membrane hint
      if (/ePTFE|Membrane/.test(st.media + st.weight)) P(`M${bx + 4} ${topY + 6}V${yb - 10}`, 'opacity=".35" stroke-dasharray="1 4"');
    }
    if (st.cuff === 'Yes') T(x0 + totalW + 14, yb - 26, 'WEAR CUFF', 'opacity=".7"');
    T(x0 + totalW + 14, (topY + yb) / 2, (S.welded ? 'WELDED SEAM' : 'SEWN SEAM'), 'opacity=".55"');

    // length dimension
    const dx = x0 - 34;
    P(`M${dx - 6} ${yt}H${x0 - 12}M${dx - 6} ${yb}H${x0 - 12}`, 'opacity=".5"');
    P(`M${dx} ${yt + 4}V${yb - 4}`, 'marker-start="url(#bbA)" marker-end="url(#bbA)" opacity=".7"');
    out.push(`<text x="${dx - 10}" y="${(yt + yb) / 2}" font-size="12" fill="#fff" stroke="none" text-anchor="middle" transform="rotate(-90 ${dx - 10} ${(yt + yb) / 2})">${esc(st.len || '?')}" LENGTH</text>`);

    // end view + spec column
    const ex = 505, ey = 115, er = 52;
    for (let i = 0; i < n; i++) {
      const off2 = (i - (n - 1) / 2) * (er * 0.9);
      out.push(`<circle cx="${ex + off2}" cy="${ey}" r="${n > 1 ? er * 0.45 : er}"/>`);
    }
    if (n === 1) { P(`M${ex - er} ${ey}H${ex + er}`, 'marker-start="url(#bbA)" marker-end="url(#bbA)" opacity=".6"'); out.push(`<circle cx="${ex + er * 0.32}" cy="${ey - er + 1}" r="2.5" fill="#fff" stroke="none"/>`); }
    out.push(`<text x="${ex}" y="${ey + er + 24}" font-size="12" fill="#fff" stroke="none" text-anchor="middle">${esc(st.dia)}" ${n > 1 ? 'PER POCKET' : 'DIAMETER'}</text>`);
    out.push(`<text x="${ex}" y="20" font-size="12" fill="#fff" stroke="none" text-anchor="middle" opacity=".55">END VIEW</text>`);
    const mshort = st.media.replace(/®/g, '').replace(' w/ ', ' + ');
    out.push(`<text x="${ex}" y="${ey + er + 48}" font-size="12" fill="#fff" stroke="none" text-anchor="middle" opacity=".75">${esc((mshort.length > 30 ? mshort.slice(0, 28) + '…' : mshort).toUpperCase())}</text>`);
    out.push(`<text x="40" y="20" font-size="12" fill="#fff" stroke="none" opacity=".55">SIDE VIEW — ${esc(st.style.toUpperCase())}</text>`);

    return `<svg viewBox="0 0 ${W} ${H}" class="h-auto w-full" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" font-family="JetBrains Mono, ui-monospace, monospace" role="img" aria-label="Drawing of the configured filter bag">
      <defs><marker id="bbA" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10" fill="none" stroke="#fff" stroke-width="1.2"/></marker>
      <pattern id="bbHatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" stroke="#fff" stroke-width="1" opacity=".35"/></pattern>
      <pattern id="bbDots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#fff" stroke="none" opacity=".12"/></pattern></defs>
      <rect width="${W}" height="${H}" fill="url(#bbDots)" stroke="none"/>${out.join('')}</svg>`;
  }

  /* ── Spec text + quote attributes ─────────────────────────────────────── */
  function specLine() {
    return `${st.style} · ${st.dia}" dia × ${st.len || '?'}" L · ${st.media} · ${st.weight} · Top: ${st.top} · Bottom: ${st.bottom}` +
      (st.cuff === 'Yes' ? ' · Wear cuff' : '') + (st.qty ? ` · Qty ${st.qty}` : '');
  }
  function quoteAttrs() {
    return {
      'data-rfq-mode': 'bags',
      'data-rfq-bag-style': st.style,
      'data-rfq-diameter': `${st.dia}"`,
      'data-rfq-length': st.len ? `${st.len}"` : '',
      'data-rfq-media': st.media,
      'data-rfq-fabric-weight': st.weight,
      'data-rfq-bag-top': st.top,
      'data-rfq-bag-bottom': st.bottom,
      'data-rfq-wear-cuff': st.cuff,
      'data-rfq-note': `Bag builder: ${specLine()}.`
    };
  }
  const mailto = () => 'mailto:info@mounthoodfiltration.com?subject=' + encodeURIComponent('RFQ - Filter Bags: ' + specLine());

  /* ── Render ───────────────────────────────────────────────────────────── */
  function render() {
    const qa = Object.entries(quoteAttrs()).map(([k, v]) => `${k}="${esc(v)}"`).join(' ');
    root.innerHTML = `
      <div class="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div class="space-y-5">
          <div>${lab('1 · Bag style')}
            <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">${Object.entries(STYLES).map(([k, s]) =>
              `<button type="button" data-bb="style" data-val="${esc(k)}" class="rounded-lg border p-2.5 text-left transition ${st.style === k ? on : off}">
                 <span class="flex items-center gap-2"><svg viewBox="0 0 40 40" class="h-9 w-9 shrink-0" fill="none" stroke="currentColor" stroke-width="1.6">${icon(k)}</svg>
                 <span><span class="block text-xs font-bold leading-tight">${esc(k.replace(' Bag', ''))}</span><span class="mt-0.5 block text-[11px] leading-snug ${st.style === k ? 'text-black/60' : 'text-muted'}">${s.hint}</span></span></span></button>`).join('')}
            </div>
          </div>
          <div>${lab('2 · Diameter (inches)')}
            <div class="flex flex-wrap gap-1.5">${DIAS.map((d) => btn('dia', d, d + '"', st.dia === d)).join('')}
              <input id="bbDia" type="text" inputmode="decimal" value="${DIAS.includes(st.dia) ? '' : esc(st.dia)}" placeholder="Other" class="w-20 rounded-md border border-line bg-pureBlack px-2 py-2 font-mono text-xs text-white placeholder-muted/60 focus:border-white focus:outline-none" /></div>
          </div>
          <div>${lab('3 · Length (inches)')}
            <div class="flex flex-wrap gap-1.5">${LENS.map((l) => btn('len', l, l + '"', st.len === l)).join('')}
              <input id="bbLen" type="text" inputmode="decimal" value="${LENS.includes(st.len) ? '' : esc(st.len)}" placeholder="Other" class="w-20 rounded-md border border-line bg-pureBlack px-2 py-2 font-mono text-xs text-white placeholder-muted/60 focus:border-white focus:outline-none" /></div>
          </div>
          <div class="grid gap-5 sm:grid-cols-2">
            <div>${lab('4 · Media &amp; max temp')}${sel('bbMedia', MEDIA, st.media)}</div>
            <div>${lab('5 · Felt weight')}${sel('bbWeight', WEIGHTS, st.weight)}</div>
          </div>
          <div class="grid gap-5 sm:grid-cols-2">
            <div>${lab('6 · Top')}${sel('bbTop', TOPS, st.top)}</div>
            <div>${lab('7 · Bottom')}${sel('bbBottom', BOTTOMS, st.bottom)}</div>
          </div>
          <div>${lab('8 · Wear cuff (abrasion guard at bottom)')}
            <div class="flex max-w-xs gap-1.5">${btn('cuff', 'No', 'No', st.cuff === 'No', 'flex-1')}${btn('cuff', 'Yes', 'Yes', st.cuff === 'Yes', 'flex-1')}</div>
          </div>
        </div>

        <div class="flex flex-col rounded-xl border border-line bg-pureBlack p-4 sm:p-5 lg:sticky lg:top-24 lg:self-start">
          <div id="bbDraw" class="text-white">${drawing()}</div>
          <p id="bbSpec" class="mt-3 border-t border-line pt-3 font-mono text-xs leading-relaxed text-white">${esc(specLine())}</p>
          <div class="mt-4 flex flex-wrap items-end gap-2">
            <label class="block">${lab('Quantity')}<input id="bbQty" type="text" inputmode="numeric" value="${esc(st.qty)}" placeholder="e.g. 200" class="w-28 rounded-md border border-line bg-surface px-3 py-2.5 font-mono text-xs text-white placeholder-muted/60 focus:border-white focus:outline-none" /></label>
            <a id="bbQuote" href="${mailto()}" ${qa} class="flex-1 whitespace-nowrap rounded-md bg-white px-5 py-3 text-center text-xs font-bold tracking-wider text-black uppercase transition hover:bg-neutral-200">Quote This Bag &rarr;</a>
          </div>
          <p class="mt-2 font-mono text-[11px] text-zinc-500">Not sure on a spec? Pick your best guess &mdash; we confirm against your old bag or OEM spec before anything is sewn.</p>
        </div>
      </div>

      <div class="mt-10">
        ${lab('Common sizes')}
        <div class="flex flex-wrap gap-1.5">${COMMON.map(([s, d, l]) =>
          `<button type="button" data-bb-common="${esc(s)}|${d}|${l}" class="rounded-md border border-line bg-surface px-3 py-2 font-mono text-xs text-white transition hover:border-white">${d}" × ${l}"${s !== 'Pulse-Jet Bag' ? ' ' + s.replace(' Bag', '').toLowerCase() : ''}</button>`).join('')}
        </div>
      </div>`;
  }

  function refresh() {
    document.getElementById('bbDraw').innerHTML = drawing();
    document.getElementById('bbSpec').textContent = specLine();
    const q = document.getElementById('bbQuote');
    Object.entries(quoteAttrs()).forEach(([k, v]) => q.setAttribute(k, v));
    q.href = mailto();
    root.querySelectorAll('[data-bb="dia"],[data-bb="len"]').forEach((b) => {
      const isOn = st[b.dataset.bb] === b.dataset.val;
      b.className = b.className.replace(isOn ? off : on, isOn ? on : off);
    });
  }

  function setStyle(s) {
    st.style = s; st.top = STYLES[s].top; st.bottom = STYLES[s].bottom;
    if (s === 'Reverse-Air Bag' && parseFloat(st.dia) < 8) st.dia = '11.50';
    else if (s !== 'Reverse-Air Bag' && parseFloat(st.dia) >= 8) st.dia = '6.00';
  }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-bb]');
    if (b) {
      if (b.dataset.bb === 'style') setStyle(b.dataset.val); else st[b.dataset.bb] = b.dataset.val;
      render(); return;
    }
    const c = e.target.closest('[data-bb-common]');
    if (c) {
      const [s, d, l] = c.dataset.bbCommon.split('|');
      setStyle(s); st.dia = d; st.len = l; render();
      root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
  root.addEventListener('change', (e) => {
    const map = { bbMedia: 'media', bbWeight: 'weight', bbTop: 'top', bbBottom: 'bottom' };
    if (map[e.target.id]) { st[map[e.target.id]] = e.target.value; refresh(); }
  });
  root.addEventListener('input', (e) => {
    const map = { bbDia: 'dia', bbLen: 'len', bbQty: 'qty' };
    const k = map[e.target.id];
    if (!k) return;
    const v = e.target.value.trim().replace(/["”]/g, '');
    if (v || k === 'qty') st[k] = v;
    refresh();
  });

  render();
})();
