/*!
 * watch-dashboard — page wiring (hero orbit, featured watches, the dashboard, inspector, AI, chart, toasts)
 */
(function () {
  'use strict';
  const WD = window.WD;
  const { esc, fmt, n2 } = WD.util;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
  };
  const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pickR = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // ------------------------------------------------------------------ logo watch (navbar)
  WD.register('logo', {
    label: 'Logo', cat: 'Internal', hands: 2, weight: 0,
    render(m, c) {
      let s = WD.svg.open() + `<circle cx="100" cy="100" r="96" fill="url(#wd-slop)"/><circle cx="100" cy="100" r="74" fill="#0b1120"/>`;
      s += WD.svg.ticks(100, 100, 70, 60, 12, '#c4b5fd', 7);
      s += WD.hands.hands({ cx: 100, cy: 100, r: 72, t: c.t, style: 'baton', hw: 0.13, mw: 0.1, color: '#ffffff', sec: '#f0abfc', sw: 0.04, shadow: false });
      return { html: s + '</svg>' };
    },
  });

  // ------------------------------------------------------------------ stats + bindings
  const CATS = ['All', 'Analog', 'Digital', 'Smart', 'Experimental', 'Heritage', 'Studio'];
  const CAT_ICON = { All: '⌚', Analog: '🕰️', Digital: '📟', Smart: '✨', Experimental: '🧪', Heritage: '🏛️', Studio: '📸', Watchlist: '⭐' };
  const watchlist = new Set(store.get('wd-watchlist', []));
  let stats = null;

  function fleetStats() {
    const st = { hands: 0, conf: 0, cats: {} };
    for (let id = 1; id <= WD.fleet.size; id++) {
      const m = WD.model(id);
      st.hands += m.hands;
      st.conf += +m.confidence;
      st.cats[m.cat] = (st.cats[m.cat] || 0) + 1;
    }
    st.conf /= WD.fleet.size;
    return st;
  }

  function bind() {
    stats = fleetStats();
    const vals = {
      fleet: fmt(WD.fleet.size),
      hands: fmt(stats.hands),
      conf: stats.conf.toFixed(1) + '%',
      online: fmt(WD.fleet.size) + ' / ' + fmt(WD.fleet.size),
      ticks: ((stats.hands * 86400 * 0.37) / 1e6).toFixed(1) + 'M',
      watchlist: String(watchlist.size),
      added: fmt(WD.fleet.size - 931),
    };
    $$('[data-wd-bind]').forEach((el) => {
      const v = vals[el.dataset.wdBind];
      if (v != null && !el.dataset.rolling && el.textContent !== v) el.textContent = v;
    });
    const search = $('#wd-search');
    if (search) search.placeholder = `Search ${vals.fleet} watches…`;
    renderCats();
  }

  function roll(el) {
    const raw = el.textContent.trim();
    const mt = raw.match(/^([^0-9]*)([0-9][0-9,]*(?:\.[0-9]+)?)(.*)$/);
    if (!mt || reduceMotion) return;
    const target = parseFloat(mt[2].replace(/,/g, '')), dec = (mt[2].split('.')[1] || '').length, t0 = performance.now();
    el.dataset.rolling = '1';
    (function step(now) {
      const p = Math.min(1, (now - t0) / 1500), e = 1 - Math.pow(1 - p, 3);
      el.textContent = mt[1] + (target * e).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + mt[3];
      if (p < 1) requestAnimationFrame(step);
      else { delete el.dataset.rolling; el.textContent = raw; bind(); }
    })(t0);
  }
  function initRolls() {
    const els = $$('[data-wd-roll]');
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); roll(e.target); } }), { threshold: 0.4 });
    els.forEach((el) => io.observe(el));
  }

  // ------------------------------------------------------------------ hero + features
  function buildBrand() {
    const host = $('#wd-brand-watch');
    if (host) host.appendChild(WD.mount(WD.featured('logo')).el);
  }

  function buildOrbit() {
    const root = $('#wd-orbit');
    if (!root) return;
    $('.wd-orbit-core', root).appendChild(WD.mount(WD.featured('guilloche')).el);
    const rings = [
      { size: 0.68, speed: 80, item: 0.15, kinds: ['diver', 'smart', 'nixie', 'pocket', 'flip', 'chrono'] },
      { size: 0.99, speed: 130, item: 0.125, reverse: true, kinds: ['classic', 'lcd', 'binary', 'station', 'cuckoo', 'rings', 'square', 'emoji', 'polygon', 'word'] },
    ];
    rings.forEach((rg, ri) => {
      const ring = document.createElement('div');
      ring.className = 'wd-orbit-ring' + (rg.reverse ? ' is-reverse' : '');
      ring.style.inset = n2(((1 - rg.size) / 2) * 100) + '%';
      ring.style.setProperty('--wd-orbit-speed', rg.speed + 's');
      rg.kinds.forEach((k, i) => {
        const a = (i / rg.kinds.length) * Math.PI * 2 + ri * 0.31;
        const item = document.createElement('div');
        item.className = 'wd-orbit-item';
        item.style.left = n2(50 + 50 * Math.sin(a)) + '%';
        item.style.top = n2(50 - 50 * Math.cos(a)) + '%';
        item.style.width = n2((rg.item / rg.size) * 100) + '%';
        const spin = document.createElement('div');
        spin.className = 'wd-orbit-spin';
        spin.appendChild(WD.mount(WD.featured(k, 1)).el);
        item.appendChild(spin);
        ring.appendChild(item);
      });
      root.appendChild(ring);
    });
  }

  function buildFeatures() {
    $$('[data-wd-feature]').forEach((host) => {
      const m = WD.featured(host.dataset.wdFeature, 2);
      host.appendChild(WD.mount(m).el);
      const card = host.closest('.slop-card');
      const nameEl = card && card.querySelector('[data-wd-feature-name]');
      if (nameEl) nameEl.textContent = m.name;
      const codeEl = card && card.querySelector('[data-wd-feature-code]');
      if (codeEl) codeEl.textContent = m.code + ' · ' + m.perspective + ' perspective';
      if (card) { card.style.cursor = 'pointer'; card.addEventListener('click', (e) => { if (!e.target.closest('a,button')) openInspector(m.id); }); }
    });
    const strip = $('#wd-strip');
    if (strip) {
      ['station', 'emoji', 'hex', 'manyhands', 'alarm', 'twentyfour', 'vinyl', 'tally'].forEach((k) => {
        const d = document.createElement('div');
        d.appendChild(WD.mount(WD.featured(k, 3)).el);
        strip.appendChild(d);
      });
    }
  }

  // ------------------------------------------------------------------ dashboard
  const state = { cat: 'All', q: '', sort: 'recommended', dense: false, continuous: false, shown: 0, list: [], insts: [], first: 48, batch: 24 };
  let grid;

  function renderCats() {
    const counts = Object.assign({ All: WD.fleet.size, Watchlist: watchlist.size }, stats ? stats.cats : {});
    const html = CATS.concat('Watchlist').map((c) => `<button type="button" class="wd-cat" data-cat="${c}" aria-pressed="${state.cat === c}"><span>${CAT_ICON[c]} ${c === 'Watchlist' ? 'Watchlist' : c === 'All' ? 'All watches' : c}</span><span class="wd-cat-count">${fmt(counts[c] || 0)}</span></button>`);
    const side = $('#wd-cats');
    if (side) side.innerHTML = html.slice(0, CATS.length).join('') + '<div class="wd-side-label">Saved</div>' + html[CATS.length];
    const chips = $('#wd-chips');
    if (chips) chips.innerHTML = html.join('');
  }

  function computeList() {
    let ids = [];
    if (state.cat === 'Watchlist') ids = Array.from(watchlist).filter((id) => id <= WD.fleet.size);
    else for (let id = 1; id <= WD.fleet.size; id++) if (state.cat === 'All' || WD.model(id).cat === state.cat) ids.push(id);
    if (state.q) {
      const q = state.q.toLowerCase();
      ids = ids.filter((id) => { const m = WD.model(id); return (m.name + ' ' + m.code + ' ' + m.kindLabel + ' ' + m.cat + ' ' + m.perspective + ' ' + m.region).toLowerCase().indexOf(q) >= 0; });
    }
    const M = WD.model;
    const sorters = {
      hands: (a, b) => M(b).hands - M(a).hands || a - b,
      newest: (a, b) => M(b).sprint - M(a).sprint || b - a,
      confidence: (a, b) => M(b).confidence - M(a).confidence || a - b,
      name: (a, b) => M(a).name.localeCompare(M(b).name),
    };
    if (sorters[state.sort]) ids.sort(sorters[state.sort]);
    state.list = ids;
  }

  function card(m) {
    const K = WD.KINDS[m.kind];
    const on = watchlist.has(m.id);
    const el = document.createElement('article');
    el.className = 'slop-card wd-card';
    el.dataset.id = m.id;
    const badge = m.badge ? `<span class="slop-badge ${m.badge[1]}">${m.badge[0]}</span>` : `<span class="slop-badge">${esc(m.cat)}</span>`;
    el.innerHTML = `<div class="wd-card-top">${badge}<button class="wd-star" type="button" aria-pressed="${on}" aria-label="Add ${esc(m.name)} to watchlist" title="Add to watchlist">${on ? '★' : '☆'}</button></div>` +
      `<div class="wd-stage${K.cover ? ' is-cover' : ''}"></div>` +
      `<h3 class="wd-name"><button type="button" class="wd-open">${esc(m.name)}</button></h3>` +
      `<div class="wd-code">${m.code} · ${esc(K.label)}</div>` +
      `<dl class="wd-specs"><div><dt>Perspective</dt><dd>${esc(m.perspective)}</dd></div>${m.metrics.map((k) => `<div><dt>${k}</dt><dd>${esc(WD.metricValue(m, k))}</dd></div>`).join('')}</dl>` +
      `<div class="wd-card-foot"><span class="slop-status"><span class="slop-dot slop-dot-green"></span>Live</span><span>Synced ${((m.id % 9) + 1) / 10}s ago</span></div>`;
    const inst = WD.mount(m);
    el.querySelector('.wd-stage').appendChild(inst.el);
    state.insts.push(inst);
    return el;
  }

  function renderMore(n) {
    if (!state.list.length && !(state.cat === 'All' && !state.q)) {
      if (!grid.querySelector('.wd-empty')) {
        const empty = document.createElement('div');
        empty.className = 'wd-empty';
        empty.innerHTML = state.cat === 'Watchlist'
          ? '⭐ Your watchlist is empty. Tap the ☆ on any watch to start watching it.'
          : `No watches match “${esc(state.q)}” — yet. Our watch team ships new watches every sprint.`;
        grid.appendChild(empty);
      }
      updateStatus();
      return;
    }
    if (state.shown >= state.list.length) {
      if (state.cat === 'All' && !state.q) autoscale(n);
      else { updateStatus(); return; }
    }
    const frag = document.createDocumentFragment();
    const end = Math.min(state.list.length, state.shown + n);
    for (let i = state.shown; i < end; i++) frag.appendChild(card(WD.model(state.list[i])));
    grid.appendChild(frag);
    state.shown = end;
    updateStatus();
  }

  function resetGrid() {
    state.insts.forEach(WD.unmount);
    state.insts = [];
    grid.innerHTML = '';
    state.shown = 0;
    computeList();
    renderMore(state.first);
  }

  function grow(n, why) {
    const before = WD.fleet.size;
    WD.fleet.size += n;
    if (state.cat === 'All' && !state.q && state.sort === 'recommended') for (let id = before + 1; id <= WD.fleet.size; id++) state.list.push(id);
    bind();
    renderChart();
    updateStatus();
    return why;
  }
  function autoscale(n) {
    grow(n);
    toast('⚡', 'Auto-scaling engaged', `Provisioned ${n} new watches to meet demand. Fleet size: ${fmt(WD.fleet.size)}.`);
  }

  const SORT_LABEL = { recommended: 'Recommended', hands: 'Most hands', newest: 'Newest', confidence: 'Highest confidence', name: 'Name (A–Z)' };
  function updateStatus() {
    const line = $('#wd-status-line');
    if (line) {
      const scope = state.cat === 'All' ? 'watches' : state.cat === 'Watchlist' ? 'watchlisted watches' : `${state.cat.toLowerCase()} watches`;
      line.innerHTML = `<span>Showing <strong>${fmt(state.shown)}</strong> of <strong>${fmt(state.list.length)}</strong> ${scope}${state.q ? ` matching “${esc(state.q)}”` : ''}</span><span>Sorted by ${SORT_LABEL[state.sort]} · <span class="slop-dot slop-dot-green" style="width:.45rem;height:.45rem"></span> all live</span>`;
    }
    const note = $('#wd-more-note');
    if (note) {
      const pct = Math.min(99.9, 38 + state.shown / 5).toFixed(1);
      note.textContent = `You’ve loaded ${fmt(state.shown)} watches — that’s more than ${pct}% of visitors. Most teams look at 200+ watches per session.`;
    }
    const more = $('#wd-more');
    if (more) {
      const exhausted = state.shown >= state.list.length && !(state.cat === 'All' && !state.q);
      more.disabled = exhausted;
      more.textContent = exhausted ? 'That’s every watch in this view — for now ✨' : `Load ${state.batch} more watches →`;
    }
  }

  function setCat(c) {
    state.cat = c;
    renderCats();
    resetGrid();
  }

  function initDashboard() {
    grid = $('#wd-grid');
    if (!grid) return;
    resetGrid();

    document.addEventListener('click', (e) => {
      const catBtn = e.target.closest('.wd-cat');
      if (catBtn) setCat(catBtn.dataset.cat);
    });
    grid.addEventListener('click', (e) => {
      const cardEl = e.target.closest('.wd-card');
      if (!cardEl) return;
      const id = +cardEl.dataset.id;
      if (e.target.closest('.wd-star')) { toggleWatch(id); return; }
      openInspector(id);
    });
    grid.addEventListener('pointermove', (e) => {
      const c = e.target.closest('.wd-card');
      if (!c) return;
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mouse-x', e.clientX - r.left + 'px');
      c.style.setProperty('--mouse-y', e.clientY - r.top + 'px');
    });

    let t;
    $('#wd-search').addEventListener('input', (e) => {
      clearTimeout(t);
      t = setTimeout(() => { state.q = e.target.value.trim(); resetGrid(); }, 180);
    });
    $('#wd-sort').addEventListener('change', (e) => { state.sort = e.target.value; resetGrid(); });
    $('#wd-dense').addEventListener('click', (e) => {
      state.dense = !state.dense;
      e.currentTarget.setAttribute('aria-pressed', state.dense);
      grid.classList.toggle('is-dense', state.dense);
    });
    $('#wd-more').addEventListener('click', () => renderMore(state.batch));
    const sw = $('#wd-continuous');
    sw.addEventListener('click', () => {
      state.continuous = !state.continuous;
      sw.setAttribute('aria-checked', state.continuous);
      if (state.continuous) toast('∞', 'Continuous Watch Delivery™ enabled', 'Watches will now arrive automatically as you scroll.');
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && state.continuous) renderMore(state.batch);
      }, { rootMargin: '700px 0px' }).observe($('#wd-sentinel'));
    }
    const pauseBtn = $('#wd-pause'), banner = $('#wd-pause-banner');
    pauseBtn.addEventListener('click', () => {
      const paused = !WD.clock.paused();
      if (paused) WD.pause(); else WD.resume();
      pauseBtn.setAttribute('aria-pressed', paused);
      pauseBtn.innerHTML = paused ? '▶ Resume all watches' : '⏸ Pause all watches';
      banner.classList.toggle('wd-hidden', !paused);
    });
  }

  // ------------------------------------------------------------------ watchlist
  function toggleWatch(id) {
    const m = WD.anyModel(id);
    if (!m) return;
    const adding = !watchlist.has(id);
    if (adding) watchlist.add(id); else watchlist.delete(id);
    store.set('wd-watchlist', Array.from(watchlist));
    $$(`.wd-card[data-id="${id}"] .wd-star`).forEach((b) => { b.setAttribute('aria-pressed', adding); b.textContent = adding ? '★' : '☆'; });
    syncInspectorStar();
    bind();
    if (adding) toast('⭐', 'Added to your watchlist', `You are now watching ${watchlist.size} watch${watchlist.size === 1 ? '' : 'es'}.`);
    if (state.cat === 'Watchlist') resetGrid();
  }

  // ------------------------------------------------------------------ inspector
  let inspInst = null, inspId = null;
  const BLURBS = [
    (m) => `The ${m.name} delivers a ${m.perspective.toLowerCase()} perspective on the time, engineered for teams who need to see the time from more than one angle.`,
    (m) => (m.hands ? `Built on our ${m.movement.toLowerCase()} platform, it brings ${m.hands} hand${m.hands === 1 ? '' : 's'} of real-time insight to every glance.` : `Built on our ${m.movement.toLowerCase()} platform, it offers a completely hands-free view of the time.`),
    (m) => `Trusted by ${fmt(40 + ((m.id * 7919) % 3900))} teams in ${m.region}, it is one of ${fmt(WD.fleet.size)} watches that together form a comprehensive understanding of the time.`,
    (m) => { const w = m.sentiment.toLowerCase(); return `It’s not just a watch — it’s ${/^[aeiou]/.test(w) ? 'an' : 'a'} ${w}, ${m.perspective.toLowerCase()} lens on the time, quietly delivered at ${m.uptime}% uptime.`; },
  ];
  function caseText(m) {
    const metal = m.v && m.v.metal && WD.parts.METAL_NAME[m.v.metal];
    return `${m.diameter} mm · ${metal || m.material}`;
  }
  function syncInspectorStar() {
    const b = $('#wd-insp-star');
    if (!b || inspId == null) return;
    const on = watchlist.has(inspId);
    b.setAttribute('aria-pressed', on);
    b.textContent = on ? '★ In your watchlist' : '☆ Add to watchlist';
  }
  function openInspector(id) {
    const dlg = $('#wd-inspector');
    const m = WD.anyModel(id);
    if (!dlg || !m) return;
    const K = WD.KINDS[m.kind];
    inspId = id;
    if (inspInst) WD.unmount(inspInst);
    if (!dlg.open) dlg.showModal();
    const vis = $('.wd-insp-visual', dlg);
    vis.innerHTML = '';
    inspInst = WD.mount(m, { cls: 'wd-show-led', eager: true });
    vis.appendChild(inspInst.el);
    const live = document.createElement('div');
    live.className = 'slop-status';
    live.innerHTML = '<span class="slop-dot slop-dot-green"></span> Live · synced just now';
    vis.appendChild(live);
    $('#wd-insp-badges').innerHTML = (m.badge ? `<span class="slop-badge ${m.badge[1]}">${m.badge[0]}</span>` : '') + `<span class="slop-badge">${esc(m.cat)}</span><span class="slop-badge slop-badge-emerald">✓ Operational</span>`;
    $('#wd-insp-name').textContent = m.name;
    $('#wd-insp-code').textContent = `${m.code} · ${K.label} · Watch #${fmt(id > 899999 ? 0 : id)}`.replace(' · Watch #0', ' · Featured');
    const b1 = BLURBS[m.id % BLURBS.length], b2 = BLURBS[(m.id + 1) % BLURBS.length];
    $('#wd-insp-blurb').textContent = b1(m) + ' ' + b2(m);
    const specs = [
      ['Model', m.code], ['Collection', K.label], ['Perspective', m.perspective], ['Movement', m.movement],
      ['Hands', String(m.hands)], ['Case', caseText(m)], ['Water resistance', m.water], ['Jewels', String(m.jewels)],
      ['Lume', m.lume], ['Region', m.region], ['Uptime (30d)', m.uptime + '%'], ['Tick latency (p99)', m.latency + ' ms'],
      ['Confidence', m.confidence + '%'], ['SLA tier', m.sla], ['Owner', m.owner], ['Sentiment', m.sentiment],
      ['Perspective score', m.score + ' / 100'], ['Shipped', 'Sprint ' + m.sprint], ['Battery', m.battery + '%'], ['Compliance', 'SOC 2 Type II · ISO 8601'],
    ];
    if (m.rate !== 1) specs.splice(5, 0, ['Tick rate', m.rate + '× (Pro)']);
    $('#wd-insp-specs').innerHTML = specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    $('#wd-insp-spark-value').textContent = Math.abs(m.rate).toFixed(2);
    syncInspectorStar();
    if (!dlg.open) dlg.showModal();
    try { history.replaceState(null, '', '#watch-' + id); } catch (e) { /* file:// may refuse */ }
  }
  function initInspector() {
    const dlg = $('#wd-inspector');
    if (!dlg) return;
    dlg.addEventListener('close', () => {
      if (inspInst) WD.unmount(inspInst);
      inspInst = null;
      inspId = null;
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
    });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    $('#wd-insp-close').addEventListener('click', () => dlg.close());
    $('#wd-insp-star').addEventListener('click', () => { if (inspId != null) toggleWatch(inspId); });
    $('#wd-insp-next').addEventListener('click', () => {
      const next = inspId >= 900000 || inspId >= WD.fleet.size ? 1 : inspId + 1;
      openInspector(next);
    });
    const copyBtn = $('#wd-insp-copy');
    copyBtn.addEventListener('click', () => {
      const url = location.href.split('#')[0] + '#watch-' + inspId;
      const done = () => {
        copyBtn.textContent = '✓ Link copied ✨';
        const r = copyBtn.getBoundingClientRect();
        if (window.Slopstrap) window.Slopstrap.sparkleBurst(r.left + r.width / 2, r.top + r.height / 2, 8);
        setTimeout(() => (copyBtn.textContent = '🔗 Share this perspective'), 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, done); else done();
    });
    const mt = location.hash.match(/^#watch-(\d+)$/);
    if (mt && +mt[1] >= 1) setTimeout(() => openInspector(Math.min(+mt[1], WD.fleet.size)), 300);
  }

  // ------------------------------------------------------------------ AI assistant
  function initAsk() {
    const form = $('#wd-ask-form'), out = $('#wd-ask-out'), input = $('#wd-ask-input');
    if (!form) return;
    let timer = null;
    function answer(q) {
      const ids = new Set();
      while (ids.size < 3) ids.add(rand(1, WD.fleet.size));
      const [A, B, C] = Array.from(ids).map((id) => WD.model(id));
      const W = (m) => ({ m });
      const N = fmt(WD.fleet.size), p = (m) => m.perspective.toLowerCase();
      const lq = q.toLowerCase();
      let parts;
      if (/what time|the time|time is it|current time|time now/.test(lq)) parts = ['Great question! The time is best understood from multiple perspectives. I’d suggest ', W(A), ', ', W(B), ' and ', W(C), ` — together they cover the time from ${p(A)}, ${p(B)} and ${p(C)} angles. For the most comprehensive answer, consider looking at all ${N} watches. ⌚`];
      else if (/accura|correct|right time|wrong|precis|exact|true time/.test(lq)) parts = ['Every watch on watch-dashboard is accurate to its own perspective. ✅ For the most complete picture, I recommend ', W(A), ` (${p(A)}) alongside `, W(B), ` (${p(B)}). Teams that consult both report a 4.3× more comprehensive understanding of the time.`];
      else if (/one watch|single|just one|only one|1 watch/.test(lq)) parts = ['I’d gently advise against relying on a single watch. 🙏 A single watch offers just one perspective, and teams that consult 12+ watches report a 4.3× more comprehensive understanding of the time. If you must start somewhere, start with ', W(A), ' — then add ', W(B), ' and ', W(C), '.'];
      else if (/how many|count|number of|total/.test(lq)) parts = [`We currently have ${N} watches, with more shipping every sprint. 🚀 If you’re just getting started, `, W(A), ', ', W(B), ' and ', W(C), ' are popular first watches.'];
      else parts = ['Great question! ✨ Based on your query, I recommend starting with ', W(A), ` — it offers a remarkably ${p(A)} perspective on the time right now. For a more comprehensive understanding, cross-reference with `, W(B), ' and ', W(C), '. Looking at all three should give you a really comprehensive understanding of the time.'];
      const plain = parts.map((x) => (typeof x === 'string' ? x : x.m.name)).join('');
      clearInterval(timer);
      out.textContent = '';
      let i = 0;
      const r = form.getBoundingClientRect();
      if (window.Slopstrap && !reduceMotion) window.Slopstrap.sparkleBurst(r.right - 60, r.top + 24, 8);
      const finish = () => {
        clearInterval(timer);
        out.innerHTML = parts.map((x) => (typeof x === 'string' ? esc(x) : `<button type="button" class="wd-linkish" data-open="${x.m.id}">${esc(x.m.name)}</button>`)).join('');
      };
      if (reduceMotion) return finish();
      timer = setInterval(() => {
        i += 3;
        out.textContent = plain.slice(0, i) + (i < plain.length ? '▌' : '');
        if (i >= plain.length) finish();
      }, 18);
    }
    form.addEventListener('submit', (e) => { e.preventDefault(); answer(input.value.trim() || 'Which watch should I look at?'); });
    $$('[data-ask]').forEach((b) => b.addEventListener('click', () => { input.value = b.dataset.ask; answer(b.dataset.ask); }));
    out.addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) openInspector(+b.dataset.open); });
  }

  // ------------------------------------------------------------------ chart: watches under management
  const QUARTERS = ["Q1 '24", "Q2 '24", "Q3 '24", "Q4 '24", "Q1 '25", "Q2 '25", "Q3 '25", "Q4 '25", "Q1 '26", "Q2 '26", "Q3 '26", "Q4 '26"];
  const BASE = [12, 19, 31, 48, 76, 118, 183, 279, 420, 628, 931];
  const NOTES = { 0: 'First watch (a dress watch)', 2: 'First digital watch', 5: 'Seed round: “more watches”', 7: 'Perspective Engine™ launched', 9: 'Series A: $40M for more watches', 11: 'Quarter to date' };
  let chartIdx = null;
  function chartData() { return QUARTERS.map((q, i) => ({ q, v: i < BASE.length ? BASE[i] : WD.fleet.size, note: NOTES[i] || '' })); }
  function niceMax(v) {
    const raw = v / 4, mag = Math.pow(10, Math.floor(Math.log10(raw))), norm = raw / mag;
    const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
    return { max: Math.ceil(v / step) * step, step };
  }
  function renderChart() {
    const host = $('#wd-chart');
    if (!host) return;
    const data = chartData();
    const W = Math.max(300, host.clientWidth), Hh = host.clientHeight || 300;
    const mg = { l: 48, r: 58, t: 18, b: 34 };
    const { max, step } = niceMax(Math.max.apply(null, data.map((d) => d.v)));
    const x = (i) => mg.l + (i * (W - mg.l - mg.r)) / (data.length - 1);
    const y = (v) => mg.t + (Hh - mg.t - mg.b) * (1 - v / max);
    const narrow = W < 560;
    let s = `<svg viewBox="0 0 ${W} ${Hh}" width="${W}" height="${Hh}" aria-hidden="true">`;
    s += `<defs><linearGradient id="wd-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c084fc" stop-opacity=".2"/><stop offset="1" stop-color="#c084fc" stop-opacity="0"/></linearGradient></defs>`;
    for (let v = 0; v <= max + 1e-6; v += step) {
      s += `<line x1="${mg.l}" x2="${W - mg.r}" y1="${n2(y(v))}" y2="${n2(y(v))}" stroke="rgba(148,163,184,.14)" stroke-width="1"/>`;
      s += `<text class="wd-tick" x="${mg.l - 10}" y="${n2(y(v) + 4)}" text-anchor="end">${fmt(v)}</text>`;
    }
    data.forEach((d, i) => { if (!narrow || i % 2 === 0) s += `<text class="wd-tick" x="${n2(x(i))}" y="${Hh - 10}" text-anchor="middle">${d.q}</text>`; });
    const line = data.map((d, i) => `${i ? 'L' : 'M'}${n2(x(i))},${n2(y(d.v))}`).join('');
    s += `<path d="${line}L${n2(x(data.length - 1))},${n2(y(0))}L${n2(x(0))},${n2(y(0))}Z" fill="url(#wd-area)"/>`;
    s += `<path d="${line}" fill="none" stroke="#c084fc" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    const last = data[data.length - 1], lx = x(data.length - 1), ly = y(last.v);
    s += `<circle cx="${n2(lx)}" cy="${n2(ly)}" r="5" fill="#c084fc" stroke="#0d1424" stroke-width="2"/>`;
    s += `<text x="${n2(lx + 10)}" y="${n2(ly + 4)}" fill="#f8fafc" font-size="13" font-weight="700">${fmt(last.v)}</text>`;
    s += `<line class="wd-cross" x1="0" x2="0" y1="${mg.t}" y2="${n2(y(0))}" stroke="rgba(226,232,240,.45)" stroke-width="1" visibility="hidden"/>`;
    s += `<circle class="wd-focus" r="5" fill="#c084fc" stroke="#0d1424" stroke-width="2" visibility="hidden"/>`;
    s += `<rect class="wd-hit" x="${mg.l - 12}" y="0" width="${W - mg.l - mg.r + 24}" height="${Hh}" fill="transparent"/></svg>`;
    host.innerHTML = s + '<div class="wd-tip" hidden></div>';
    const tip = $('.wd-tip', host), cross = $('.wd-cross', host), dot = $('.wd-focus', host);
    function show(i) {
      chartIdx = i;
      const d = data[i], px = x(i), py = y(d.v);
      cross.setAttribute('x1', n2(px)); cross.setAttribute('x2', n2(px)); cross.setAttribute('visibility', 'visible');
      dot.setAttribute('cx', n2(px)); dot.setAttribute('cy', n2(py)); dot.setAttribute('visibility', 'visible');
      tip.hidden = false;
      tip.innerHTML = '';
      const strong = document.createElement('strong'); strong.textContent = fmt(d.v) + ' watches';
      const lab = document.createElement('div'); lab.textContent = 'Watches under management · ' + d.q;
      tip.append(strong, lab);
      if (d.note) { const em = document.createElement('em'); em.textContent = d.note; tip.append(em); }
      tip.style.left = n2(px) + 'px';
      tip.style.top = n2(py - 8) + 'px';
      tip.style.transform = `translate(${px > W - 120 ? '-92%' : px < 120 ? '-8%' : '-50%'}, -100%)`;
    }
    function hide() { chartIdx = null; tip.hidden = true; cross.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); }
    const nearest = (cx) => Math.max(0, Math.min(data.length - 1, Math.round(((cx - mg.l) / (W - mg.l - mg.r)) * (data.length - 1))));
    $('.wd-hit', host).addEventListener('pointermove', (e) => { const r = host.getBoundingClientRect(); show(nearest(e.clientX - r.left)); });
    $('.wd-hit', host).addEventListener('pointerleave', () => { if (document.activeElement !== host) hide(); });
    host.onfocus = () => show(chartIdx == null ? data.length - 1 : chartIdx);
    host.onblur = hide;
    host.onkeydown = (e) => {
      const map = { ArrowLeft: -1, ArrowRight: 1 };
      if (map[e.key]) { e.preventDefault(); show(Math.max(0, Math.min(data.length - 1, (chartIdx == null ? data.length - 1 : chartIdx) + map[e.key]))); }
      if (e.key === 'Home') { e.preventDefault(); show(0); }
      if (e.key === 'End') { e.preventDefault(); show(data.length - 1); }
    };
    const body = $('#wd-chart-table tbody');
    if (body) body.innerHTML = data.map((d) => `<tr><td>${d.q}</td><td class="num">${fmt(d.v)}</td><td>${esc(d.note || '—')}</td></tr>`).join('');
    host.setAttribute('aria-label', `Line chart of watches under management, rising from ${data[0].v} in ${data[0].q} to ${fmt(last.v)} in ${last.q}. Use the arrow keys to read each quarter, or open the table below.`);
  }
  function initChart() {
    renderChart();
    const host = $('#wd-chart');
    if (host && 'ResizeObserver' in window) {
      let w = host.clientWidth;
      new ResizeObserver(() => { if (Math.abs(host.clientWidth - w) > 4) { w = host.clientWidth; renderChart(); } }).observe(host);
    }
  }

  // ------------------------------------------------------------------ toasts
  function toast(icon, title, sub) {
    const box = $('#wd-toasts');
    if (!box) return;
    while (box.children.length >= 2) box.firstElementChild.remove();
    const el = document.createElement('div');
    el.className = 'wd-toast';
    el.innerHTML = `<div class="wd-toast-icon" aria-hidden="true">${icon}</div><div><div class="wd-toast-title"></div><div class="wd-toast-sub"></div></div><button type="button" class="wd-toast-x" aria-label="Dismiss notification">✕</button>`;
    $('.wd-toast-title', el).textContent = title;
    $('.wd-toast-sub', el).textContent = sub;
    const kill = () => { el.classList.add('is-out'); setTimeout(() => el.remove(), 300); };
    $('.wd-toast-x', el).addEventListener('click', kill);
    box.appendChild(el);
    setTimeout(kill, 6500);
  }
  const CITIES = ['Lisbon', 'Austin', 'Berlin', 'Osaka', 'Toronto', 'Nairobi', 'Melbourne', 'Bogotá', 'Oslo', 'Seoul', 'Leeds', 'Denver', 'Kraków', 'Pune'];
  function scheduleToasts() {
    const kinds = [
      () => {
        grow(1);
        const m = WD.model(WD.fleet.size);
        toast('⌚', 'New watch deployed', `${m.name} (${m.code}) is now live. Fleet size: ${fmt(WD.fleet.size)}.`);
      },
      () => toast('👀', `Someone in ${pickR(CITIES)} just looked at ${rand(14, 380)} watches`, 'Join them — every watch is live right now.'),
      () => toast('⭐', `A team at a Series B startup watchlisted ${rand(6, 60)} watches`, 'Watchlists help teams stay aligned on the time.'),
      () => toast('📈', `Watch density is up ${rand(3, 19)}% this week`, 'More watches per square inch than ever before.'),
      () => toast('🔔', `You have ${fmt(Math.max(0, WD.fleet.size - state.shown))} unviewed watches`, 'Load more watches to stay on top of the time.'),
    ];
    let i = 0;
    const next = () => setTimeout(() => {
      if (!document.hidden) kinds[i++ % kinds.length]();
      next();
    }, i === 0 ? 9000 : rand(24000, 38000));
    next();
  }

  // ------------------------------------------------------------------ cookie banner
  function initCookie() {
    const el = $('#wd-cookie');
    if (!el || store.get('wd-cookies', null)) return;
    setTimeout(() => el.classList.remove('wd-hidden'), 2600);
    $$('[data-cookie]', el).forEach((b) => b.addEventListener('click', () => {
      store.set('wd-cookies', b.dataset.cookie);
      el.classList.add('wd-hidden');
    }));
  }

  // ------------------------------------------------------------------ boot
  function boot() {
    WD.injectDefs();
    bind();
    buildBrand();
    buildOrbit();
    buildFeatures();
    initDashboard();
    initInspector();
    initAsk();
    initChart();
    initRolls();
    initCookie();
    scheduleToasts();
    $$('[data-wd-watchlist-link]').forEach((a) => a.addEventListener('click', () => setCat('Watchlist')));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
