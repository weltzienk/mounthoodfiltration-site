/* Mount Hood Filtration — Cartridge Cross-Reference Lookup
   ---------------------------------------------------------------------------
   Renders a searchable OEM cartridge cross-reference into #cartCatalog.
   Data: assets/data/cartridge-catalog.json  ({cols, caps, rows})
     row = [brand, part, od, id, len, capCode, mediaAreaSqFt, flange]
   Every row has a "Quote" button wired to the shared RFQ drawer through the
   data-rfq-* hooks (assets/rfq-wizard.js), so no prices are shown anywhere.
   --------------------------------------------------------------------------- */
(function () {
  'use strict';

  const root = document.getElementById('cartCatalog');
  if (!root) return;

  const PAGE = 25;
  let DATA = null;
  let CAPS = {};
  let results = [];
  let shown = 0;

  const $ = (sel) => root.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const inch = (v) => (v ? `${v}"` : '—');

  function capLabel(code) { return CAPS[code] || 'Confirm on quote'; }

  function fillSelect(sel, values, allLabel) {
    sel.innerHTML = `<option value="">${esc(allLabel)}</option>` +
      values.map((v) => `<option value="${esc(v.value)}">${esc(v.label)}</option>`).join('');
  }

  function buildFilters() {
    const brandCount = new Map();
    const ods = new Set();
    DATA.forEach((r) => {
      brandCount.set(r[0], (brandCount.get(r[0]) || 0) + 1);
      if (r[2]) ods.add(r[2]);
    });
    fillSelect($('#ccBrand'),
      [...brandCount.entries()].sort((a, b) => a[0].localeCompare(b[0]))
        .map(([b, n]) => ({ value: b, label: `${b} (${n})` })),
      'All brands');
    fillSelect($('#ccCap'),
      Object.entries(CAPS).map(([k, v]) => ({ value: k, label: v })),
      'All end caps');
    fillSelect($('#ccOd'),
      [...ods].sort((a, b) => parseFloat(a) - parseFloat(b)).map((v) => ({ value: v, label: `${v}" OD` })),
      'All diameters');
  }

  function parseSize(q) {
    const m = q.match(/(\d+(?:\.\d+)?)\s*"?\s*(?:x|×|by)\s*(\d+(?:\.\d+)?)/i);
    return m ? { od: parseFloat(m[1]), len: parseFloat(m[2]) } : null;
  }

  function filter() {
    const q = $('#ccSearch').value.trim();
    const brand = $('#ccBrand').value;
    const cap = $('#ccCap').value;
    const od = $('#ccOd').value;
    const size = parseSize(q);
    const nq = norm(q);

    results = DATA.filter((r) => {
      if (brand && r[0] !== brand) return false;
      if (cap && r[5] !== cap) return false;
      if (od && r[2] !== od) return false;
      if (!q) return true;
      if (size) {
        return Math.abs(parseFloat(r[2]) - size.od) < 0.06 && Math.abs(parseFloat(r[4]) - size.len) < 0.06;
      }
      return norm(r[1]).includes(nq) || norm(r[0] + r[1]).includes(nq);
    });

    if (nq && !size) {
      // Exact / prefix part-number matches first
      const rank = (r) => { const p = norm(r[1]); return p === nq ? 0 : p.startsWith(nq) ? 1 : 2; };
      results.sort((a, b) => rank(a) - rank(b));
    }
    shown = 0;
    render(true);
  }

  function quoteAttrs(r) {
    const [brand, part, odv, idv, len, cap, , flange] = r;
    const note = `Cross-reference: ${brand} ${part} — ${odv}" OD × ${idv || '?'}" ID × ${len}" L, ${capLabel(cap)}${flange ? ', ' + flange : ''}. Please confirm fit and quote.`;
    const subject = encodeURIComponent(`RFQ - Cartridge ${brand} ${part}`);
    return `href="mailto:info@mounthoodfiltration.com?subject=${subject}"
      data-rfq-mode="cartridges" data-rfq-oem="${esc(brand)}" data-rfq-part-num="${esc(part)}"
      data-rfq-diameter="${esc(odv)}&quot;" data-rfq-length="${esc(len)}&quot;"
      ${CAPS[cap] ? `data-rfq-end-cap="${esc(CAPS[cap])}"` : ''} data-rfq-note="${esc(note)}"`;
  }

  function rowHtml(r) {
    const [brand, part, odv, idv, len, cap, area, flange] = r;
    return `
      <div class="grid grid-cols-2 items-center gap-x-3 gap-y-1 border-b border-line px-4 py-3 text-xs sm:grid-cols-[1.1fr_1.2fr_0.6fr_0.6fr_0.6fr_1.3fr_0.6fr_auto] sm:px-5">
        <span class="font-semibold text-white">${esc(brand)}</span>
        <span class="text-right font-mono font-bold text-white sm:text-left">${esc(part)}</span>
        <span class="font-mono text-muted"><span class="text-zinc-600 sm:hidden">OD </span>${esc(inch(odv))}</span>
        <span class="text-right font-mono text-muted sm:text-left"><span class="text-zinc-600 sm:hidden">ID </span>${esc(inch(idv))}</span>
        <span class="font-mono text-muted"><span class="text-zinc-600 sm:hidden">Length </span>${esc(inch(len))}</span>
        <span class="text-right text-muted sm:text-left">${esc(capLabel(cap))}${flange ? `<span class="block text-[10px] text-zinc-500">${esc(flange)}</span>` : ''}</span>
        <span class="font-mono text-muted"><span class="text-zinc-600 sm:hidden">Media </span>${area ? esc(area) + ' ft²' : '—'}</span>
        <a ${quoteAttrs(r)} class="justify-self-end rounded-md bg-white px-3 py-1.5 text-[11px] font-bold tracking-wider text-black uppercase transition hover:bg-neutral-200">Quote</a>
      </div>`;
  }

  function render(reset) {
    const list = $('#ccList');
    const next = results.slice(shown, shown + PAGE);
    if (reset) list.innerHTML = '';
    list.insertAdjacentHTML('beforeend', next.map(rowHtml).join(''));
    shown += next.length;

    const q = $('#ccSearch').value.trim();
    $('#ccCount').textContent = results.length === DATA.length
      ? `${DATA.length.toLocaleString()} OEM part numbers`
      : `${results.length.toLocaleString()} match${results.length === 1 ? '' : 'es'}`;
    $('#ccMore').classList.toggle('hidden', shown >= results.length);
    $('#ccMore').textContent = `Show more (${(results.length - shown).toLocaleString()} left)`;

    const empty = $('#ccEmpty');
    empty.classList.toggle('hidden', results.length > 0);
    if (!results.length) {
      const btn = $('#ccEmptyQuote');
      btn.dataset.rfqPartNum = q;
      btn.dataset.rfqNote = q ? `Part # / size not found in online lookup: ${q}. Please cross-reference and quote.` : '';
      $('#ccEmptyText').textContent = q
        ? `"${q}" isn't in our online list yet — send it anyway and we'll cross-reference it.`
        : 'No matches for those filters.';
    }
  }

  function init(json) {
    DATA = json.rows;
    CAPS = json.caps || {};
    buildFilters();
    $('#ccLoading').classList.add('hidden');
    $('#ccTable').classList.remove('hidden');

    let t;
    $('#ccSearch').addEventListener('input', () => { clearTimeout(t); t = setTimeout(filter, 120); });
    ['#ccBrand', '#ccCap', '#ccOd'].forEach((s) => $(s).addEventListener('change', filter));
    $('#ccMore').addEventListener('click', () => render(false));
    $('#ccReset').addEventListener('click', () => {
      $('#ccSearch').value = ''; $('#ccBrand').value = ''; $('#ccCap').value = ''; $('#ccOd').value = '';
      filter();
    });

    // Deep link: cartridges.html?part=P191039#catalog
    const p = new URLSearchParams(location.search).get('part');
    if (p) $('#ccSearch').value = p;
    filter();
  }

  fetch('assets/data/cartridge-catalog.json')
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(init)
    .catch(() => {
      $('#ccLoading').innerHTML = 'Lookup is unavailable right now — <a href="mailto:info@mounthoodfiltration.com?subject=RFQ%20-%20Cartridges" data-rfq-mode="cartridges" class="underline text-white">send us your part number</a> and we\'ll match it.';
    });
})();
