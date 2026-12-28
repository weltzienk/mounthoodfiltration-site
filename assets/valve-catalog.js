/* Mount Hood Filtration — Valves, Kits & Controls Lookup
   ---------------------------------------------------------------------------
   Renders a searchable parts list into #valveCatalog.
   Data: assets/data/valve-catalog.json  ({cols, rows})
     row = [line, type, partNumber, description, wizardBrand]
   Each row's "Quote" button opens the shared RFQ drawer (assets/rfq-wizard.js)
   in Valves mode with brand, part number and a note pre-filled. No prices.
   --------------------------------------------------------------------------- */
(function () {
  'use strict';

  const root = document.getElementById('valveCatalog');
  if (!root) return;

  const PAGE = 25;
  const TYPE_ORDER = ['Pulse Valves', 'Repair Kits & Parts', 'Solenoids & Coils', 'Pilot Enclosures', 'Timer Boards & Controllers', 'Manifolds & Fittings', 'Monitoring & Other'];
  let DATA = [];
  let results = [];
  let shown = 0;

  const $ = (sel) => root.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

  function fillSelect(sel, entries, allLabel) {
    sel.innerHTML = `<option value="">${esc(allLabel)}</option>` +
      entries.map(([v, n]) => `<option value="${esc(v)}">${esc(v)} (${n.toLocaleString()})</option>`).join('');
  }

  function buildFilters() {
    const lines = new Map();
    const types = new Map();
    DATA.forEach((r) => {
      lines.set(r[0], (lines.get(r[0]) || 0) + 1);
      types.set(r[1], (types.get(r[1]) || 0) + 1);
    });
    fillSelect($('#vcLine'), [...lines.entries()].sort((a, b) => a[0].localeCompare(b[0])), 'All brands');
    fillSelect($('#vcType'), TYPE_ORDER.filter((t) => types.has(t)).map((t) => [t, types.get(t)]), 'All part types');
  }

  function filter() {
    const q = $('#vcSearch').value.trim();
    const line = $('#vcLine').value;
    const type = $('#vcType').value;
    const nq = norm(q);
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);

    results = DATA.filter((r) => {
      if (line && r[0] !== line) return false;
      if (type && r[1] !== type) return false;
      if (!q) return true;
      if (norm(r[2]).includes(nq)) return true;
      const hay = (r[2] + ' ' + r[3] + ' ' + r[1] + ' ' + r[0]).toLowerCase();
      return words.every((w) => hay.includes(w));
    });

    if (nq) {
      const rank = (r) => { const p = norm(r[2]); return p === nq ? 0 : p.startsWith(nq) ? 1 : p.includes(nq) ? 2 : 3; };
      results.sort((a, b) => rank(a) - rank(b));
    }
    shown = 0;
    render(true);
  }

  function rowHtml(r) {
    const [line, type, part, desc, wizBrand] = r;
    const note = `Parts lookup: ${line} ${part}${desc ? ' — ' + desc : ''} (${type}). Please quote.`;
    const subject = encodeURIComponent(`RFQ - ${line} ${part}`);
    return `
      <div class="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 border-b border-line px-4 py-3 text-xs sm:grid-cols-[1.1fr_1.1fr_2.6fr_auto] sm:px-5">
        <div class="min-w-0 sm:contents">
          <span class="block font-mono font-bold text-white sm:order-2">${esc(part)}</span>
          <span class="block text-[11px] text-muted sm:order-1 sm:text-xs"><span class="font-semibold text-white">${esc(line)}</span><span class="block text-[10px] text-zinc-500">${esc(type)}</span></span>
          <span class="mt-0.5 block text-muted sm:order-3 sm:mt-0">${desc ? esc(desc) : '<span class="text-zinc-600">' + esc(type) + '</span>'}</span>
        </div>
        <a href="mailto:info@mounthoodfiltration.com?subject=${subject}"
           data-rfq-mode="valves" data-rfq-valve-brand="${esc(wizBrand)}" data-rfq-part-num="${esc(part)}" data-rfq-note="${esc(note)}"
           class="row-span-1 self-center justify-self-end rounded-md bg-white px-3 py-1.5 text-[11px] font-bold tracking-wider text-black uppercase transition hover:bg-neutral-200 sm:order-4">Quote</a>
      </div>`;
  }

  function render(reset) {
    const list = $('#vcList');
    const next = results.slice(shown, shown + PAGE);
    if (reset) list.innerHTML = '';
    list.insertAdjacentHTML('beforeend', next.map(rowHtml).join(''));
    shown += next.length;

    const q = $('#vcSearch').value.trim();
    $('#vcCount').textContent = results.length === DATA.length
      ? `${DATA.length.toLocaleString()} part numbers`
      : `${results.length.toLocaleString()} match${results.length === 1 ? '' : 'es'}`;
    $('#vcMore').classList.toggle('hidden', shown >= results.length);
    $('#vcMore').textContent = `Show more (${(results.length - shown).toLocaleString()} left)`;

    $('#vcEmpty').classList.toggle('hidden', results.length > 0);
    if (!results.length) {
      const btn = $('#vcEmptyQuote');
      btn.dataset.rfqPartNum = q;
      btn.dataset.rfqNote = q ? `Part # not found in online lookup: ${q}. Please cross-reference and quote.` : '';
      $('#vcEmptyText').textContent = q
        ? `"${q}" isn't in our online list yet — send it anyway and we'll cross-reference it.`
        : 'No matches for those filters.';
    }
  }

  function init(json) {
    DATA = json.rows;
    buildFilters();
    $('#vcLoading').classList.add('hidden');
    $('#vcTable').classList.remove('hidden');

    let t;
    $('#vcSearch').addEventListener('input', () => { clearTimeout(t); t = setTimeout(filter, 120); });
    ['#vcLine', '#vcType'].forEach((s) => $(s).addEventListener('change', filter));
    $('#vcMore').addEventListener('click', () => render(false));
    $('#vcReset').addEventListener('click', () => {
      $('#vcSearch').value = ''; $('#vcLine').value = ''; $('#vcType').value = '';
      filter();
    });
    root.querySelectorAll('[data-vc-type]').forEach((chip) => chip.addEventListener('click', () => {
      $('#vcType').value = chip.dataset.vcType; filter();
    }));

    // Deep link: valves.html?part=K2501#parts
    const p = new URLSearchParams(location.search).get('part');
    if (p) $('#vcSearch').value = p;
    filter();
  }

  fetch('assets/data/valve-catalog.json')
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(init)
    .catch(() => {
      $('#vcLoading').innerHTML = 'Lookup is unavailable right now — <a href="mailto:info@mounthoodfiltration.com?subject=RFQ%20-%20Valves%20%26%20Kits" data-rfq-mode="valves" class="underline text-white">send us your part number</a> and we\'ll match it.';
    });
})();
