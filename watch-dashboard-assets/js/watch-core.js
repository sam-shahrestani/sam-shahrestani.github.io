/*!
 * watch-dashboard — core engine
 * Seeded fleet model, shared SVG defs, hand geometry and a visibility-gated ticker.
 * Plain script (no modules) so the page also works straight from file://.
 */
(function (global) {
  'use strict';
  const WD = (global.WD = global.WD || {});
  WD.ASSETS = 'watch-dashboard-assets/img/';

  // ------------------------------------------------------------------ utils
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rngFor = (id, salt) => mulberry32((Math.imul(id + 1, 2654435761) ^ (salt >>> 0)) >>> 0);
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const rint = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const n2 = (x) => Math.round(x * 100) / 100;
  const P = (cx, cy, r, deg) => { const a = (deg * Math.PI) / 180; return [n2(cx + r * Math.sin(a)), n2(cy - r * Math.cos(a))]; };
  const mod = (a, b) => ((a % b) + b) % b;
  WD.util = { mulberry32, rngFor, pick, rint, esc, fmt, n2, P, mod };

  // ------------------------------------------------------------------ svg helpers
  const S = (WD.svg = {
    open: (vb, extra) => `<svg viewBox="${vb || '0 0 200 200'}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"${extra ? ' ' + extra : ''}>`,
    circle: (cx, cy, r) => `M${n2(cx - r)},${cy}a${r},${r} 0 1,0 ${n2(2 * r)},0a${r},${r} 0 1,0 ${n2(-2 * r)},0Z`,
    ring: (cx, cy, r1, r2) => S.circle(cx, cy, r1) + S.circle(cx, cy, r2),
    wedge(cx, cy, r, a0, a1) {
      const [x0, y0] = P(cx, cy, r, a0), [x1, y1] = P(cx, cy, r, a1);
      return `M${cx},${cy}L${x0},${y0}A${r},${r} 0 ${mod(a1 - a0, 360) > 180 ? 1 : 0},1 ${x1},${y1}Z`;
    },
    arc(cx, cy, r, a0, a1) {
      const [x0, y0] = P(cx, cy, r, a0), [x1, y1] = P(cx, cy, r, a1);
      return `M${x0},${y0}A${r},${r} 0 ${mod(a1 - a0, 360) > 180 ? 1 : 0},1 ${x1},${y1}`;
    },
    ticks(cx, cy, r1, r2, n, stroke, w, skip, extra) {
      let d = '';
      for (let i = 0; i < n; i++) {
        if (skip && skip(i)) continue;
        const [x1, y1] = P(cx, cy, r1, (i * 360) / n), [x2, y2] = P(cx, cy, r2, (i * 360) / n);
        d += `M${x1},${y1}L${x2},${y2}`;
      }
      return `<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="none"${extra || ''}/>`;
    },
    numerals(cx, cy, r, labels, size, fill, cls, opts) {
      opts = opts || {};
      const n = labels.length;
      let s = `<g class="${cls || 'wd-sans'}" font-size="${size}" fill="${fill}" text-anchor="middle"${opts.weight ? ` font-weight="${opts.weight}"` : ''}>`;
      labels.forEach((lab, i) => {
        if (opts.skip && opts.skip.indexOf(i) >= 0) return;
        const ang = ((i + (opts.start == null ? 1 : opts.start)) * 360) / n * (opts.dir || 1);
        const [x, y] = P(cx, cy, r, ang);
        const rot = opts.radial ? ` transform="rotate(${n2(ang)} ${x} ${y})"` : '';
        s += `<text x="${x}" y="${n2(y + size * 0.36)}"${rot}>${lab}</text>`;
      });
      return s + '</g>';
    },
    arcText(text, cx, cy, r, center, size, fill, cls, opts) {
      opts = opts || {};
      const step = ((size * (opts.w || 0.62) + (opts.track || 0)) / r) * (180 / Math.PI);
      const n = text.length;
      let s = `<g class="${cls || 'wd-sans'}" font-size="${size}" fill="${fill}" text-anchor="middle" dominant-baseline="central"${opts.weight ? ` font-weight="${opts.weight}"` : ''}>`;
      for (let i = 0; i < n; i++) {
        const ch = text[i];
        if (ch === ' ') continue;
        const d = opts.bottom ? center + ((n - 1) / 2) * step - i * step : center - ((n - 1) / 2) * step + i * step;
        const [x, y] = P(cx, cy, r, d);
        s += `<text x="${x}" y="${y}" transform="rotate(${n2(opts.bottom ? d + 180 : d)} ${x} ${y})">${esc(ch)}</text>`;
      }
      return s + '</g>';
    },
    crystal(cx, cy, r, op) {
      return `<path d="M${n2(cx - r)},${n2(cy - r * 0.06)}C${n2(cx - r * 0.9)},${n2(cy - r * 0.95)} ${n2(cx + r * 0.35)},${n2(cy - r * 1.15)} ${n2(cx + r * 0.9)},${n2(cy - r * 0.5)}C${n2(cx + r * 0.2)},${n2(cy - r * 0.82)} ${n2(cx - r * 0.6)},${n2(cy - r * 0.56)} ${n2(cx - r)},${n2(cy + r * 0.12)}Z" fill="url(#wd-glass)" opacity="${op == null ? 0.55 : op}" pointer-events="none"/>`;
    },
    poly: (pts) => 'M' + pts.map((p) => p[0] + ',' + p[1]).join('L') + 'Z',
  });

  // ------------------------------------------------------------------ shared defs
  WD.injectDefs = function () {
    if (document.getElementById('wd-defs')) return;
    const holder = document.createElement('div');
    holder.innerHTML = `<svg id="wd-defs" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false"><defs>
<linearGradient id="wd-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6f8fa"/><stop offset=".3" stop-color="#a9b2bc"/><stop offset=".52" stop-color="#eef1f4"/><stop offset=".78" stop-color="#6f7a86"/><stop offset="1" stop-color="#c9d0d7"/></linearGradient>
<linearGradient id="wd-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2c2"/><stop offset=".28" stop-color="#d6a42c"/><stop offset=".5" stop-color="#fde58a"/><stop offset=".75" stop-color="#9c6a12"/><stop offset="1" stop-color="#e7c25a"/></linearGradient>
<linearGradient id="wd-rose" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe3d6"/><stop offset=".3" stop-color="#cf8a70"/><stop offset=".52" stop-color="#f8c7b2"/><stop offset=".78" stop-color="#9b5a45"/><stop offset="1" stop-color="#e3a891"/></linearGradient>
<linearGradient id="wd-black" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b616a"/><stop offset=".35" stop-color="#16181c"/><stop offset=".6" stop-color="#3a3e45"/><stop offset="1" stop-color="#08090b"/></linearGradient>
<linearGradient id="wd-ti" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dfe3e8"/><stop offset=".35" stop-color="#7d8590"/><stop offset=".55" stop-color="#c3c9d0"/><stop offset=".8" stop-color="#4b525b"/><stop offset="1" stop-color="#9aa2ab"/></linearGradient>
<linearGradient id="wd-bronze" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3d3a8"/><stop offset=".3" stop-color="#a26b37"/><stop offset=".55" stop-color="#d9a066"/><stop offset=".8" stop-color="#6b4220"/><stop offset="1" stop-color="#b9824b"/></linearGradient>
<linearGradient id="wd-ceramic" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#e5e7eb"/><stop offset="1" stop-color="#f9fafb"/></linearGradient>
<linearGradient id="wd-glass" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".6" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="wd-dial-shade" cx=".5" cy=".5" r=".5" fx=".42" fy=".36"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient>
<linearGradient id="wd-sheen" x1="0" y1="0" x2="1" y2="1"><stop offset=".28" stop-color="#fff" stop-opacity="0"/><stop offset=".46" stop-color="#fff" stop-opacity=".16"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="wd-strap-shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".16" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".1"/><stop offset=".84" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
<linearGradient id="wd-strap-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset=".65" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
<linearGradient id="wd-screen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#171b24"/><stop offset="1" stop-color="#05060a"/></linearGradient>
<linearGradient id="wd-lcd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9d3bd"/><stop offset="1" stop-color="#a9b79c"/></linearGradient>
<linearGradient id="wd-tube" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".25" stop-color="#fff" stop-opacity=".03"/><stop offset=".8" stop-color="#fff" stop-opacity=".02"/><stop offset="1" stop-color="#fff" stop-opacity=".14"/></linearGradient>
<linearGradient id="wd-radar" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4ade80" stop-opacity="0"/><stop offset="1" stop-color="#4ade80" stop-opacity=".55"/></linearGradient>
<linearGradient id="wd-slop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6366f1"/><stop offset=".5" stop-color="#a855f7"/><stop offset="1" stop-color="#06b6d4"/></linearGradient>
<linearGradient id="wd-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1340"/><stop offset=".5" stop-color="#3b2f7a"/><stop offset=".5" stop-color="#7dd3fc"/><stop offset="1" stop-color="#e0f2fe"/></linearGradient>
<radialGradient id="wd-flame" cx=".5" cy=".6" r=".6"><stop offset="0" stop-color="#fff7d6"/><stop offset=".45" stop-color="#fbbf24"/><stop offset="1" stop-color="#f97316" stop-opacity="0"/></radialGradient>
<radialGradient id="wd-halo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fbbf24" stop-opacity=".45"/><stop offset="1" stop-color="#fbbf24" stop-opacity="0"/></radialGradient>
<filter id="wd-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="wd-glow-strong" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="wd-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5"/></filter>
<filter id="wd-case-shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3.5" flood-color="#000" flood-opacity=".55"/></filter>
<pattern id="wd-mesh" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0,2L2,0L4,2L2,4Z" fill="none" stroke="#9ca3af" stroke-width=".35" stroke-opacity=".5"/></pattern>
<pattern id="wd-waffle" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#000" fill-opacity=".14"/><rect x=".9" y=".9" width="5.2" height="5.2" rx=".8" fill="#fff" fill-opacity=".1"/></pattern>
<pattern id="wd-honey" width="9" height="15.6" patternUnits="userSpaceOnUse"><path d="M4.5,0L9,2.6L9,7.8L4.5,10.4L0,7.8L0,2.6Z M0,13L4.5,10.4L9,13" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width=".7"/></pattern>
<pattern id="wd-lines" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0,0L0,3" stroke="#fff" stroke-opacity=".08" stroke-width="1"/></pattern>
<pattern id="wd-dots" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r=".9" fill="#fff" fill-opacity=".12"/></pattern>
<pattern id="wd-chalk" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r=".6" fill="#fff" fill-opacity=".06"/><circle cx="7" cy="8" r=".5" fill="#fff" fill-opacity=".05"/></pattern>
</defs></svg>`;
    document.body.insertBefore(holder.firstChild, document.body.firstChild);
  };

  // ------------------------------------------------------------------ virtual clock
  const T0 = performance.now();
  let pausedAt = null, pausedTotal = 0;
  WD.clock = {
    now: () => ((pausedAt == null ? performance.now() : pausedAt) - T0 - pausedTotal) / 1000,
    paused: () => pausedAt != null,
  };
  WD.timeOf = (m) => m.t0 + m.rate * WD.clock.now();

  // ------------------------------------------------------------------ hands
  /** wrap a hand shape (drawn pointing at 12) in a group the ticker can animate */
  function handG(shape, cx, cy, period, t, o) {
    o = o || {};
    const dir = o.dir || 1;
    const ang = n2((dir * 360 * mod(t, period)) / period);
    return `<g class="wd-hand${o.cls ? ' ' + o.cls : ''}" data-p="${period}"${dir < 0 ? ' data-dir="-1"' : ''}${o.steps ? ` data-steps="${o.steps}"` : ''} style="transform-origin:${cx}px ${cy}px;transform:rotate(${ang}deg)">${shape}</g>`;
  }

  function handShape(style, cx, cy, L, W, fill, o) {
    o = o || {};
    const T = o.tail != null ? o.tail : W * 1.3;
    const st = o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw || 0.8}"` : '';
    const sword = (f) => `<path d="M${cx},${n2(cy - L)}L${n2(cx + W / 2)},${n2(cy - L + W * 1.8)}L${n2(cx + W / 2)},${n2(cy + T)}L${n2(cx - W / 2)},${n2(cy + T)}L${n2(cx - W / 2)},${n2(cy - L + W * 1.8)}Z" fill="${f}"${st}/>`;
    switch (style) {
      case 'baton':
        return `<rect x="${n2(cx - W / 2)}" y="${n2(cy - L)}" width="${n2(W)}" height="${n2(L + T)}" rx="${n2(W / 2)}" fill="${fill}"${st}/>`;
      case 'bar':
        return `<rect x="${n2(cx - W / 2)}" y="${n2(cy - L)}" width="${n2(W)}" height="${n2(L + T)}" fill="${fill}"${st}/>`;
      case 'sword':
        return sword(fill);
      case 'lume':
        return sword(fill) + `<path d="M${cx},${n2(cy - L + W * 0.95)}L${n2(cx + W * 0.24)},${n2(cy - L + W * 2)}L${n2(cx + W * 0.24)},${n2(cy - W * 1.4)}L${n2(cx - W * 0.24)},${n2(cy - W * 1.4)}L${n2(cx - W * 0.24)},${n2(cy - L + W * 2)}Z" fill="${o.lume || '#eafff1'}"/>`;
      case 'dauphine':
        return `<path d="M${cx},${n2(cy - L)}L${n2(cx + W / 2)},${n2(cy - L * 0.14)}L${cx},${n2(cy + T)}Z" fill="${fill}"/><path d="M${cx},${n2(cy - L)}L${n2(cx - W / 2)},${n2(cy - L * 0.14)}L${cx},${n2(cy + T)}Z" fill="${o.fill2 || fill}"${o.fill2 ? '' : ' opacity=".72"'}/>`;
      case 'leaf':
        return `<path d="M${cx},${n2(cy - L)}C${n2(cx + W * 0.95)},${n2(cy - L * 0.55)} ${n2(cx + W * 0.5)},${cy} ${cx},${n2(cy + T)}C${n2(cx - W * 0.5)},${cy} ${n2(cx - W * 0.95)},${n2(cy - L * 0.55)} ${cx},${n2(cy - L)}Z" fill="${fill}"${st}/>`;
      case 'arrow':
        return `<path d="M${n2(cx - W * 0.22)},${n2(cy + T)}L${n2(cx - W * 0.22)},${n2(cy - L * 0.66)}L${n2(cx - W * 0.7)},${n2(cy - L * 0.66)}L${cx},${n2(cy - L)}L${n2(cx + W * 0.7)},${n2(cy - L * 0.66)}L${n2(cx + W * 0.22)},${n2(cy - L * 0.66)}L${n2(cx + W * 0.22)},${n2(cy + T)}Z" fill="${fill}"${st}/>`;
      case 'spade':
        return `<rect x="${n2(cx - W * 0.17)}" y="${n2(cy - L * 0.62)}" width="${n2(W * 0.34)}" height="${n2(L * 0.62 + T)}" fill="${fill}"/><circle cx="${cx}" cy="${n2(cy - L * 0.68)}" r="${n2(W * 0.5)}" fill="none" stroke="${fill}" stroke-width="${n2(W * 0.28)}"/><path d="M${n2(cx - W * 0.28)},${n2(cy - L * 0.75)}L${cx},${n2(cy - L)}L${n2(cx + W * 0.28)},${n2(cy - L * 0.75)}Z" fill="${fill}"/>`;
      case 'skeleton':
        return `<path d="M${cx},${n2(cy - L)}L${n2(cx + W / 2)},${n2(cy - L + W * 1.8)}L${n2(cx + W / 2)},${n2(cy + T)}L${n2(cx - W / 2)},${n2(cy + T)}L${n2(cx - W / 2)},${n2(cy - L + W * 1.8)}Z" fill="none" stroke="${fill}" stroke-width="${n2(Math.max(0.9, W * 0.24))}" stroke-linejoin="round"/>`;
      case 'needle':
        return `<path d="M${cx},${n2(cy - L)}L${n2(cx + W / 2)},${cy}L${cx},${n2(cy + T)}L${n2(cx - W / 2)},${cy}Z" fill="${fill}"/>`;
      case 'line':
        return `<line x1="${cx}" y1="${n2(cy + T)}" x2="${cx}" y2="${n2(cy - L)}" stroke="${fill}" stroke-width="${n2(W)}" stroke-linecap="round"/>`;
      default:
        return sword(fill);
    }
  }

  function secShape(style, cx, cy, L, color, w) {
    const tail = L * 0.24;
    let s = `<line x1="${cx}" y1="${n2(cy + tail)}" x2="${cx}" y2="${n2(cy - L)}" stroke="${color}" stroke-width="${n2(w)}" stroke-linecap="round"/>`;
    if (style === 'lolli') s += `<circle cx="${cx}" cy="${n2(cy - L * 0.76)}" r="${n2(w * 2.6)}" fill="none" stroke="${color}" stroke-width="${n2(w)}"/>`;
    else if (style === 'arrow') s += `<path d="M${n2(cx - w * 2.2)},${n2(cy - L + w * 6)}L${cx},${n2(cy - L - w)}L${n2(cx + w * 2.2)},${n2(cy - L + w * 6)}Z" fill="${color}"/>`;
    else if (style === 'tip') s += `<rect x="${n2(cx - w * 1.5)}" y="${n2(cy - L * 0.9)}" width="${n2(w * 3)}" height="${n2(L * 0.16)}" rx="${n2(w)}" fill="${color}"/>`;
    s += `<circle cx="${cx}" cy="${n2(cy + tail * 0.82)}" r="${n2(w * 2.3)}" fill="${color}"/>`;
    return s;
  }

  /**
   * Hour + minute (+ second) hands.
   * o: {cx, cy, r, t, style, color, mstyle, sec, secStyle, tick, dir, shadow, hl, ml, sl, hw, mw, sw, lume, fill2, cap, hourPeriod}
   */
  function hands(o) {
    const { cx, cy, r, t } = o;
    const dir = o.dir || 1;
    const hp = o.hourPeriod || 43200;
    const hour = (f) => handShape(o.style, cx, cy, r * (o.hl || 0.54), r * (o.hw || 0.085), f, o);
    const min = (f) => handShape(o.mstyle || o.style, cx, cy, r * (o.ml || 0.8), r * (o.mw || 0.062), f, o);
    let s = '';
    if (o.shadow !== false) {
      const sc = 'rgba(0,0,0,.38)', off = n2(r * 0.022);
      const flat = (st) => (st === 'lume' ? 'sword' : st);
      const so = { tail: o.tail, fill2: sc };
      s += `<g transform="translate(${off} ${n2(off * 1.6)})" opacity=".85">` +
        handG(handShape(flat(o.style), cx, cy, r * (o.hl || 0.54), r * (o.hw || 0.085), sc, so), cx, cy, hp, t, { dir }) +
        handG(handShape(flat(o.mstyle || o.style), cx, cy, r * (o.ml || 0.8), r * (o.mw || 0.062), sc, so), cx, cy, 3600, t, { dir }) + '</g>';
    }
    s += handG(hour(o.color), cx, cy, hp, t, { dir });
    s += handG(min(o.mcolor || o.color), cx, cy, 3600, t, { dir });
    if (o.sec) s += handG(secShape(o.secStyle, cx, cy, r * (o.sl || 0.88), o.sec, r * (o.sw || 0.018)), cx, cy, 60, t, { dir, steps: o.tick ? 60 : 0 });
    s += `<circle cx="${cx}" cy="${cy}" r="${n2(r * 0.045)}" fill="${o.cap || o.sec || o.color}"/>`;
    if (o.sec || o.cap) s += `<circle cx="${cx}" cy="${cy}" r="${n2(r * 0.016)}" fill="#111" opacity=".5"/>`;
    return s;
  }
  WD.hands = { handG, handShape, secShape, hands };

  // ------------------------------------------------------------------ fleet model
  WD.KINDS = {};
  WD.SHOWCASE = [];
  WD.register = function (key, def) { def.key = key; WD.KINDS[key] = def; };

  const PRE = ['Meridian', 'Tempo', 'Quartz', 'Aero', 'Nova', 'Atlas', 'Vertex', 'Horizon', 'Apex', 'Orbit', 'Pulse', 'Halcyon', 'Lumen', 'Solstice', 'Equinox', 'Nimbus', 'Cascade', 'Summit', 'Aurora', 'Helix', 'Sable', 'Onyx', 'Cobalt', 'Ember', 'Prism', 'Flux', 'Axiom', 'Paragon', 'Vantage', 'Fathom', 'Strata', 'Monarch', 'Regent', 'Harbor', 'Kairos', 'Arbor', 'Vela', 'Lyra', 'Altair', 'Cirrus', 'Ferro', 'Glacier', 'Juniper', 'Kestrel', 'Lattice', 'Mistral', 'Noctis', 'Opal', 'Pioneer', 'Quill', 'Sierra', 'Tundra', 'Umbra', 'Verge', 'Willow', 'Zephyr', 'Bastion', 'Corvid', 'Driftwood', 'Elara', 'Fable', 'Granite'];
  const MID = ['', '', '', '', ' Pro', ' Max', ' Ultra', ' Air', ' Mini', ' Plus', ' Lite', ' GT', ' X', ' S', ' One', ' Prime', ' Edge', ' Core', ' Neo', ' Studio', ' Sport', ' Classic', ' Heritage', ' Cloud', ' AI', ' Infinity', ' Signature', ' Enterprise', ' Turbo', ' Flow', ' Sync'];
  const SUF = ['', '', '', '', ' 2', ' 3', ' 9', ' II', ' III', ' 360', ' 24', ' 7', ' XL', ' SE', ' (2026)', ' Gen 4', ' Plus+'];
  const PERSPECTIVES = ['Head-on', 'Oblique', 'Lateral', 'Bird’s-eye', 'Worm’s-eye', 'Over-the-shoulder', 'Panoramic', 'Peripheral', 'Retrospective', 'Optimistic', 'Holistic', 'Granular', 'Big-picture', 'North-facing', 'Quarterly', 'Long-term', 'Agile', 'Diagonal', 'Isometric', 'First-person', 'Third-person', 'Cinematic', 'Close-up', 'Wide-angle', 'Top-down', 'Bottom-up', 'Stakeholder', 'Customer-centric', 'Executive', 'Grassroots', 'Mindful', 'Data-driven', 'Synergistic', 'Cross-functional', 'Visionary', 'Nuanced'];
  const REGIONS = ['us-east-tick-1', 'us-west-tock-2', 'eu-west-tick-1', 'eu-central-tock-1', 'ap-south-tick-1', 'ap-northeast-tock-3', 'sa-east-tick-1', 'me-central-tock-1', 'af-south-tick-1', 'ca-central-tock-1'];
  const MOVEMENTS = ['Cloud-native quartz', 'Serverless automatic', 'Edge-deployed mechanical', 'Event-driven quartz', 'Hand-wound (by our team)', 'Solar (cloud-assisted)', 'Microservice automatic', 'Containerised quartz', 'Hybrid mechanical', 'Distributed quartz', 'Self-winding (AI-assisted)', 'Kubernetes-orchestrated', 'Stateless automatic'];
  const MATERIALS = ['Brushed steel', 'Recycled titanium', 'Sapphire-adjacent crystal', 'Ceramic', 'Forged carbon', 'Polished brass', 'Rose-gold tone', 'Bio-resin', 'Space-grade aluminium', 'Walnut', 'Bronze', 'Oak', 'Marble', 'Recycled ocean plastic'];
  const WATER = ['30 m', '50 m', '100 m', '200 m', '300 m', '1,000 m', 'Splash-aware', 'Rain-tolerant', 'Puddle-rated'];
  const LUME = ['Grade A', 'Grade A+', 'Grade X1', 'Ambient', 'Optional', 'Dark-mode native'];
  const SENTIMENT = ['Positive', 'Very positive', 'Bullish', 'Confident', 'Upbeat', 'Calm', 'Aligned'];
  const OWNERS = ['Time Platform', 'Hands Infra', 'Dial Experience', 'Growth (Watches)', 'Perspective Eng.', 'Ticks & Tocks', 'Core Watch', 'Watch Reliability'];
  const SLA = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Titanium', 'Enterprise+'];
  const BADGES = [
    ['New', 'slop-badge-cyan'], ['Popular', 'slop-badge-pink'], ['AI', 'slop-badge-ai'], ['Beta', 'slop-badge-amber'],
    ['Staff pick', 'slop-badge-emerald'], ['Limited', 'slop-badge-pink'], ['Enterprise', 'slop-badge-ai'], ['Trending', 'slop-badge-amber'],
  ];
  WD.LISTS = { PERSPECTIVES, REGIONS, MOVEMENTS };

  WD.fleet = { size: 1440, cache: new Map(), extra: new Map(), names: new Map() };

  function weightedKind(r) {
    const keys = Object.keys(WD.KINDS);
    let total = 0;
    const w = (k) => (WD.KINDS[k].weight == null ? 1 : WD.KINDS[k].weight);
    for (const k of keys) total += w(k);
    let x = r() * total;
    for (const k of keys) { x -= w(k); if (x <= 0 && w(k) > 0) return k; }
    return keys[0];
  }

  function makeName(r, K) {
    const pre = K.prefixes && r() < 0.55 ? pick(r, K.prefixes) : pick(r, PRE);
    let mid = pick(r, MID), suf = pick(r, SUF);
    if (mid && suf && r() < 0.6) suf = '';
    return (pre + mid + suf).trim();
  }

  const MARKS = ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'Mk 2', 'Mk 3', 'Mk 4', 'Mk 5'];
  /** fleet ids are generated in order at boot, so de-duplicating against earlier names stays deterministic */
  function uniqueName(name, id) {
    if (id >= 900000) return name;
    const used = WD.fleet.names;
    if (!used.has(name)) { used.set(name, id); return name; }
    if (used.get(name) === id) return name;
    for (const mk of MARKS) { const n = name + ' ' + mk; if (!used.has(n)) { used.set(n, id); return n; } }
    const n = name + ' #' + id;
    used.set(n, id);
    return n;
  }

  function generate(id, forcedKind) {
    const r = rngFor(id, 0xa11ce);
    const kind = forcedKind || (id <= WD.SHOWCASE.length ? WD.SHOWCASE[id - 1] : weightedKind(r));
    const K = WD.KINDS[kind];
    const L = () => String.fromCharCode(65 + Math.floor(r() * 26));
    const m = {
      id, kind, cat: K.cat, kindLabel: K.label,
      name: uniqueName(makeName(r, K), id),
      code: 'WD-' + rint(r, 1000, 9999) + '-' + L() + L(),
      perspective: pick(r, PERSPECTIVES), region: pick(r, REGIONS), movement: pick(r, K.movements || MOVEMENTS),
      material: pick(r, MATERIALS), jewels: rint(r, 7, 41), water: pick(r, WATER), diameter: rint(r, 34, 46),
      battery: rint(r, 41, 100), uptime: (99.9 + r() * 0.0999).toFixed(3), latency: (0.05 + r() * 0.9).toFixed(2),
      confidence: (96 + r() * 3.9).toFixed(1), lume: pick(r, LUME), sentiment: pick(r, SENTIMENT), owner: pick(r, OWNERS),
      sla: pick(r, SLA), score: rint(r, 81, 99), sprint: rint(r, 3, 96), hands: K.hands,
      badge: r() < 0.42 ? pick(r, BADGES) : null,
      metrics: [], rate: 1,
      t0: Math.random() * 86400 * 7,
      v: {},
    };
    if (K.variant) m.v = K.variant(rngFor(id, 0xbeef), m) || {};
    if (m.v.hands != null) m.hands = m.v.hands;
    if (K.analog && r() < 0.03) m.rate = pick(r, [0.5, 0.75, 1.5, 2]);
    const pool = ['Hands', 'Uptime', 'Tick latency', 'Jewels', 'Water resist.', 'Region', 'Battery', 'Diameter', 'Confidence', 'Lume', 'Sentiment', 'Owner'];
    while (m.metrics.length < 2) { const k = pick(r, pool); if (m.metrics.indexOf(k) < 0) m.metrics.push(k); }
    return m;
  }

  WD.anyModel = (id) => (id >= 900000 ? WD.fleet.extra.get(id) : WD.model(id));
  WD.model = function (id) {
    let m = WD.fleet.cache.get(id);
    if (!m) { m = generate(id); WD.fleet.cache.set(id, m); }
    return m;
  };
  /** a model with a forced kind (hero, bento, orbit) — ids live far outside the fleet range */
  WD.featured = function (kind, n) {
    const id = 900000 + Object.keys(WD.KINDS).indexOf(kind) * 100 + (n || 0);
    let m = WD.fleet.extra.get(id);
    if (!m) { m = generate(id, kind); WD.fleet.extra.set(id, m); }
    return m;
  };
  WD.metricValue = function (m, k) {
    switch (k) {
      case 'Perspective': return m.perspective;
      case 'Hands': return String(m.hands);
      case 'Uptime': return m.uptime + '%';
      case 'Tick latency': return m.latency + ' ms';
      case 'Jewels': return String(m.jewels);
      case 'Water resist.': return m.water;
      case 'Region': return m.region;
      case 'Battery': return m.battery + '%';
      case 'Diameter': return m.diameter + ' mm';
      case 'Confidence': return m.confidence + '%';
      case 'Lume': return m.lume;
      case 'Sentiment': return m.sentiment;
      case 'Owner': return m.owner;
      default: return '—';
    }
  };

  // ------------------------------------------------------------------ ticker
  const live = new Set();
  const KF = {
    spin: (d) => [{ transform: 'rotate(0deg)' }, { transform: `rotate(${360 * d}deg)` }],
    drain: () => [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0.02)' }],
    fill: () => [{ transform: 'scaleY(0.02)' }, { transform: 'scaleY(1)' }],
    sink: (d, node) => [{ transform: 'translateY(0px)' }, { transform: `translateY(${node.dataset.dist}px)` }],
    dash: (d, node) => [{ strokeDashoffset: node.dataset.len }, { strokeDashoffset: '0' }],
  };

  function animateNode(node, m, t) {
    const period = parseFloat(node.dataset.p);
    const kf = node.dataset.kf || 'spin';
    const dir = node.dataset.dir === '-1' ? -1 : 1;
    const sign = m.rate < 0 ? -1 : 1;
    const dur = (period / Math.abs(m.rate)) * 1000;
    const frac = mod(t, period) / period;
    const prog = kf === 'spin' ? mod(sign * frac, 1) : frac;
    const frames = kf === 'spin' ? KF.spin(dir * sign) : KF[kf](dir, node);
    const steps = node.dataset.steps;
    const a = node.animate(frames, { duration: dur, iterations: Infinity, easing: steps ? `steps(${steps}, end)` : 'linear' });
    a.currentTime = prog * dur;
    return a;
  }

  function start(inst) {
    if (inst.live || inst.dead) return;
    inst.live = true;
    live.add(inst);
    inst.el.classList.add('is-live');
    const t = WD.timeOf(inst.m);
    inst.anims = [];
    inst.el.querySelectorAll('[data-p]').forEach((node) => inst.anims.push(animateNode(node, inst.m, t)));
    if (inst.update) inst.update(t, true);
    if (WD.clock.paused()) inst.anims.forEach((a) => a.pause());
  }
  function stop(inst) {
    if (!inst.live) return;
    inst.live = false;
    live.delete(inst);
    inst.el.classList.remove('is-live');
    inst.anims.forEach((a) => a.cancel());
    inst.anims = [];
  }

  const io = 'IntersectionObserver' in global
    ? new IntersectionObserver((entries) => {
      for (const e of entries) {
        const inst = e.target.__wd;
        if (!inst) continue;
        if (e.isIntersecting) start(inst); else stop(inst);
      }
    }, { rootMargin: '200px 0px' })
    : null;

  let uid = 0;
  /** render a watch for model m; returns an instance whose .el should be inserted into the DOM */
  WD.mount = function (m, opts) {
    opts = opts || {};
    const K = WD.KINDS[m.kind];
    const el = document.createElement('div');
    el.className = 'wd-watch wd-k-' + m.kind + (K.cover ? ' is-cover' : '') + (opts.cls ? ' ' + opts.cls : '');
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', `${m.name}, ${K.label.toLowerCase()} watch`);
    const ctx = { u: 'w' + ++uid, t: WD.timeOf(m), opts };
    const out = K.render(m, ctx);
    el.innerHTML = out.html;
    const inst = { el, m, anims: [], live: false, dead: false, update: null };
    if (out.update) {
      const state = {};
      inst.update = (t, force) => out.update(el, t, state, force);
    }
    el.__wd = inst;
    if (opts.eager || !io) start(inst);
    if (io) io.observe(el);
    return inst;
  };
  WD.unmount = function (inst) {
    if (!inst || inst.dead) return;
    inst.dead = true;
    if (io) io.unobserve(inst.el);
    stop(inst);
    inst.el.__wd = null;
  };

  let lastTick = 0;
  function loop() {
    if (!WD.clock.paused()) {
      const now = WD.clock.now();
      if (now - lastTick >= 0.2) {
        lastTick = now;
        live.forEach((inst) => { if (inst.update) inst.update(WD.timeOf(inst.m), false); });
      }
    }
  }
  setInterval(loop, 100);

  WD.pause = function () {
    if (pausedAt != null) return;
    pausedAt = performance.now();
    live.forEach((inst) => inst.anims.forEach((a) => a.pause()));
    document.documentElement.classList.add('wd-paused');
  };
  WD.resume = function () {
    if (pausedAt == null) return;
    pausedTotal += performance.now() - pausedAt;
    pausedAt = null;
    live.forEach((inst) => inst.anims.forEach((a) => a.play()));
    document.documentElement.classList.remove('wd-paused');
  };

  // ------------------------------------------------------------------ time formatting helpers
  WD.split = function (t) {
    const s = Math.floor(mod(t, 86400));
    return { h: Math.floor(s / 3600), m: Math.floor((s % 3600) / 60), s: s % 60, day: Math.floor(t / 86400) };
  };
  WD.pad = (n) => (n < 10 ? '0' : '') + n;
})(window);
