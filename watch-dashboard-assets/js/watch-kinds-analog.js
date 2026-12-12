/*!
 * watch-dashboard — analog watch kinds (inline SVG, 200×200 viewBox)
 */
(function () {
  'use strict';
  const WD = window.WD;
  const { pick, rint, n2, P, esc } = WD.util;
  const S = WD.svg, H = WD.hands;

  const ROMAN = ['I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const ARABIC = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
  const DIALS = [
    { bg: '#f4f1ea', ink: '#1c1c1c', acc: '#b91c1c', name: 'Cream' },
    { bg: '#fbfbfb', ink: '#111827', acc: '#2563eb', name: 'Polar white' },
    { bg: '#13213f', ink: '#e7ecf7', acc: '#f59e0b', name: 'Navy' },
    { bg: '#0c0c0e', ink: '#f2f2f2', acc: '#ef4444', name: 'Black' },
    { bg: '#1e4a39', ink: '#eef4ef', acc: '#fbbf24', name: 'Racing green', sheen: true },
    { bg: '#e8b39d', ink: '#2a2236', acc: '#1e3a8a', name: 'Salmon' },
    { bg: '#1f3f9a', ink: '#f1f5ff', acc: '#fb7185', name: 'Sunburst blue', sheen: true },
    { bg: '#4b5563', ink: '#f3f4f6', acc: '#fb923c', name: 'Slate', sheen: true },
    { bg: '#6b1d2a', ink: '#fbeff1', acc: '#fcd34d', name: 'Burgundy', sheen: true },
    { bg: '#cfdde8', ink: '#0f172a', acc: '#0369a1', name: 'Ice blue' },
    { bg: '#26262b', ink: '#ececec', acc: '#22d3ee', name: 'Anthracite' },
    { bg: '#d9c9a3', ink: '#2b2216', acc: '#7c2d12', name: 'Champagne', sheen: true },
    { bg: '#3b2a6b', ink: '#f5f3ff', acc: '#f0abfc', name: 'Ultraviolet', sheen: true },
    { bg: '#0f5e5e', ink: '#effcfb', acc: '#fde047', name: 'Teal', sheen: true },
    { bg: '#f2d14b', ink: '#1a1a1a', acc: '#111111', name: 'Yellow' },
    { bg: '#e5e7eb', ink: '#111827', acc: '#dc2626', name: 'Silver', sheen: true },
  ];
  const DARK_DIALS = DIALS.filter((d) => !isLight(d.bg));
  const METALS = ['wd-steel', 'wd-steel', 'wd-steel', 'wd-gold', 'wd-rose', 'wd-black', 'wd-ti', 'wd-bronze'];
  const METAL_NAME = { 'wd-steel': 'Brushed steel', 'wd-gold': 'Yellow-gold tone', 'wd-rose': 'Rose-gold tone', 'wd-black': 'Black DLC', 'wd-ti': 'Titanium', 'wd-bronze': 'Bronze', 'wd-ceramic': 'White ceramic' };
  const STRAPS = [
    { type: 'leather', col: '#6b3a1f' }, { type: 'leather', col: '#1f1a17' }, { type: 'leather', col: '#8b5a2b' }, { type: 'leather', col: '#2d3a4f' },
    { type: 'bracelet' }, { type: 'bracelet' }, { type: 'rubber', col: '#111827' }, { type: 'rubber', col: '#1e3a8a' }, { type: 'rubber', col: '#ea580c' },
    { type: 'nato', cols: ['#1f2a44', '#b91c1c', '#1f2a44'] }, { type: 'nato', cols: ['#3f4b2a', '#a3a35a', '#3f4b2a'] }, { type: 'nato', cols: ['#111111', '#9ca3af', '#111111'] },
    { type: 'mesh' },
  ];

  function isLight(hex) {
    const h = hex.replace('#', '');
    const r = parseInt(h.substr(0, 2), 16), g = parseInt(h.substr(2, 2), 16), b = parseInt(h.substr(4, 2), 16);
    return 0.299 * r + 0.587 * g + 0.114 * b > 150;
  }
  function handCol(d, metal) {
    if (isLight(d.bg)) return metal === 'wd-gold' ? '#7a5a12' : metal === 'wd-rose' ? '#7c3b2a' : '#1b1f27';
    return metal === 'wd-gold' ? '#f5d77a' : metal === 'wd-rose' ? '#f6c4ae' : '#eef2f7';
  }

  // ------------------------------------------------------------------ parts
  function strapsSVG(st, w, metal) {
    const x = n2(100 - w / 2);
    const top = `x="${x}" y="-6" width="${w}" height="66"`, bot = `x="${x}" y="140" width="${w}" height="66"`;
    let s = '';
    if (st.type === 'bracelet' || st.type === 'mesh') {
      const f = `url(#${metal === 'wd-gold' || metal === 'wd-rose' || metal === 'wd-bronze' || metal === 'wd-black' ? metal : 'wd-steel'})`;
      s += `<rect ${top} fill="${f}"/><rect ${bot} fill="${f}"/>`;
      if (st.type === 'bracelet') {
        let d = '';
        for (let y = 2; y < 60; y += 9) d += `M${x},${y}h${w}`;
        for (let y = 146; y < 206; y += 9) d += `M${x},${y}h${w}`;
        const x1 = n2(100 - w / 6), x2 = n2(100 + w / 6);
        d += `M${x1},-6V60M${x2},-6V60M${x1},140V206M${x2},140V206`;
        s += `<path d="${d}" stroke="#000" stroke-opacity=".3" stroke-width=".9"/>`;
      } else {
        s += `<rect ${top} fill="url(#wd-mesh)"/><rect ${bot} fill="url(#wd-mesh)"/>`;
      }
    } else if (st.type === 'nato') {
      const sw = w / 3;
      st.cols.forEach((c, i) => {
        const xx = n2(100 - w / 2 + i * sw);
        s += `<rect x="${xx}" y="-6" width="${n2(sw + 0.3)}" height="66" fill="${c}"/><rect x="${xx}" y="140" width="${n2(sw + 0.3)}" height="66" fill="${c}"/>`;
      });
    } else {
      s += `<rect ${top} rx="4" fill="${st.col}"/><rect ${bot} rx="4" fill="${st.col}"/>`;
      if (st.type === 'leather') {
        s += `<path d="M${n2(+x + 4)},-6V60M${n2(+x + w - 4)},-6V60M${n2(+x + 4)},140V206M${n2(+x + w - 4)},140V206" stroke="#f1e4cc" stroke-opacity=".5" stroke-width=".9" stroke-dasharray="3 2.4"/>`;
        s += [172, 184, 196].map((y) => `<ellipse cx="100" cy="${y}" rx="2.6" ry="2" fill="#000" fill-opacity=".55"/>`).join('');
      } else {
        let d = '';
        for (let y = 4; y < 56; y += 6) d += `M${n2(+x + 6)},${y}h${n2(w - 12)}`;
        for (let y = 148; y < 204; y += 6) d += `M${n2(+x + 6)},${y}h${n2(w - 12)}`;
        s += `<path d="${d}" stroke="#fff" stroke-opacity=".09" stroke-width="1.6"/>`;
      }
    }
    s += `<rect ${top} fill="url(#wd-strap-shade)"/><rect ${bot} fill="url(#wd-strap-shade)"/>`;
    s += `<rect x="${x}" y="-6" width="${w}" height="212" fill="url(#wd-strap-fade)"/>`;
    return s;
  }

  function shadowDisc(R, cy) {
    return `<circle cx="102" cy="${n2((cy || 100) + 4)}" r="${R + 4}" fill="#000" opacity=".35" filter="url(#wd-soft)"/>`;
  }

  function roundCase(o) {
    const R = o.R || 72, f = `url(#${o.metal})`;
    let s = '';
    if (o.lugs !== false) {
      const lx = o.lugX || 31;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const y = sy < 0 ? 100 - R - 12 : 100 + R - 10;
        s += `<rect x="${100 + sx * lx - 5}" y="${y}" width="10" height="22" rx="4" fill="${f}"/>`;
      }
    }
    if (o.crown !== false) {
      if (o.guards) s += `<path d="M${100 + R - 4},84 q12,4 12,16 q0,12 -12,16 Z" fill="${f}"/>`;
      const cw = o.onion ? 13 : 10, ch = o.onion ? 18 : 13;
      s += `<rect x="${100 + R - 3}" y="${n2(100 - ch / 2)}" width="${cw}" height="${ch}" rx="${o.onion ? 5 : 2.6}" fill="${f}"/>`;
      s += `<path d="M${100 + R + 1},${n2(101.5 - ch / 2)}v${ch - 3}M${100 + R + 3.6},${n2(101.5 - ch / 2)}v${ch - 3}M${100 + R + 6.2},${n2(101.5 - ch / 2)}v${ch - 3}" stroke="#000" stroke-opacity=".25" stroke-width=".7"/>`;
    }
    s += `<circle cx="100" cy="100" r="${R}" fill="${f}"/>`;
    s += `<circle cx="100" cy="100" r="${n2(R - 0.7)}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1"/>`;
    return s;
  }

  function dial(r, d, o) {
    o = o || {};
    let s = `<circle cx="${o.cx || 100}" cy="${o.cy || 100}" r="${r}" fill="${d.bg}"/>`;
    if (o.pattern) s += `<circle cx="${o.cx || 100}" cy="${o.cy || 100}" r="${r}" fill="url(#${o.pattern})"/>`;
    if (d.sheen || o.sheen) s += `<circle cx="${o.cx || 100}" cy="${o.cy || 100}" r="${r}" fill="url(#wd-sheen)"/>`;
    s += `<circle cx="${o.cx || 100}" cy="${o.cy || 100}" r="${r}" fill="url(#wd-dial-shade)"/>`;
    return s;
  }

  function markers(type, r, ink, o) {
    o = o || {};
    const cx = o.cx || 100, cy = o.cy || 100;
    const minute = S.ticks(cx, cy, r - 2, r - 5, 60, ink, 0.7, (i) => i % 5 === 0, ' opacity=".75"');
    switch (type) {
      case 'index':
        return minute + S.ticks(cx, cy, r - 2, r - 13, 12, ink, 3, o.skipTick);
      case 'roman':
        return minute + S.ticks(cx, cy, r - 2, r - 6, 12, ink, 1.4, o.skipTick) + S.numerals(cx, cy, r - 15.5, ROMAN, o.size || 10.5, ink, 'wd-geo', { skip: o.skipN });
      case 'arabic':
        return minute + S.ticks(cx, cy, r - 2, r - 6, 12, ink, 1.4, o.skipTick) + S.numerals(cx, cy, r - 15, ARABIC, o.size || 11, ink, 'wd-sans', { weight: 600, skip: o.skipN });
      case 'mixed': {
        const lab = ARABIC.map((x, i) => (i % 3 === 2 ? x : ''));
        return minute + S.ticks(cx, cy, r - 2, r - 12, 12, ink, 2.6, (i) => i % 3 === 0 || (o.skipTick && o.skipTick(i))) + S.numerals(cx, cy, r - 13, lab, o.size || 13, ink, 'wd-sans', { weight: 700, skip: o.skipN });
      }
      case 'dots': {
        let s = minute;
        for (let i = 0; i < 12; i++) {
          if (o.skipTick && o.skipTick(i)) continue;
          const [x, y] = P(cx, cy, r - 9, i * 30);
          s += `<circle cx="${x}" cy="${y}" r="${i % 3 === 0 ? 3 : 2}" fill="${ink}"/>`;
        }
        return s;
      }
      default:
        return '';
    }
  }

  function brand(y, ink, size) {
    return `<text x="100" y="${y}" text-anchor="middle" class="wd-sans" font-size="${size || 5}" font-weight="700" letter-spacing="1" fill="${ink}">WATCH·DASHBOARD</text>`;
  }
  function small(y, txt, ink, size, cls) {
    return `<text x="100" y="${y}" text-anchor="middle" class="${cls || 'wd-sans'}" font-size="${size || 3.8}" letter-spacing=".8" fill="${ink}" opacity=".8">${esc(txt)}</text>`;
  }
  function dateWin(x, y, day, ink) {
    return `<rect x="${x - 7}" y="${y - 4.8}" width="14" height="9.6" rx="1" fill="#fbfbf8" stroke="#9ca3af" stroke-width=".8"/><text x="${x}" y="${y + 2.6}" text-anchor="middle" class="wd-sans" font-size="7" font-weight="700" fill="${ink || '#111'}">${day}</text>`;
  }
  function gear(cx, cy, R, teeth, fill, cls, bg) {
    const pts = [];
    const st = 360 / teeth;
    for (let i = 0; i < teeth; i++) {
      const a = i * st;
      pts.push(P(cx, cy, R * 0.85, a), P(cx, cy, R, a + st * 0.18), P(cx, cy, R, a + st * 0.42), P(cx, cy, R * 0.85, a + st * 0.6));
    }
    let s = `<g class="${cls}"><path d="${S.poly(pts)}" fill="${fill}"/>`;
    const r1 = R * 0.3, r2 = R * 0.68;
    for (let k = 0; k < 4; k++) {
      const a0 = k * 90 + 14, a1 = k * 90 + 76;
      const [x0, y0] = P(cx, cy, r1, a0), [x1, y1] = P(cx, cy, r2, a0), [x2, y2] = P(cx, cy, r2, a1), [x3, y3] = P(cx, cy, r1, a1);
      s += `<path d="M${x0},${y0}L${x1},${y1}A${n2(r2)},${n2(r2)} 0 0,1 ${x2},${y2}L${x3},${y3}A${n2(r1)},${n2(r1)} 0 0,0 ${x0},${y0}Z" fill="${bg}"/>`;
    }
    return s + `<circle cx="${cx}" cy="${cy}" r="${n2(R * 0.13)}" fill="#be123c"/></g>`;
  }
  function rectPoint(a, hw, hh, cx, cy) {
    const r = (a * Math.PI) / 180, dx = Math.sin(r), dy = -Math.cos(r);
    const t = Math.min(Math.abs(dx) < 1e-6 ? 1e9 : hw / Math.abs(dx), Math.abs(dy) < 1e-6 ? 1e9 : hh / Math.abs(dy));
    return [n2(cx + dx * t), n2(cy + dy * t)];
  }
  function rayEdge(pts, deg) {
    const a = (deg * Math.PI) / 180, dx = Math.sin(a), dy = -Math.cos(a);
    let best = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
      const ex = x2 - x1, ey = y2 - y1, det = ex * dy - dx * ey;
      if (Math.abs(det) < 1e-9) continue;
      const t = (ex * (y1 - 100) - ey * (x1 - 100)) / det, u = (dx * (y1 - 100) - dy * (x1 - 100)) / det;
      if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) best = Math.min(best, t);
    }
    return best;
  }
  function sundialAngle(T) {
    if (Math.abs(T - 12) >= 6) return T > 12 ? 90 : -90;
    return (Math.atan(Math.sin((51.5 * Math.PI) / 180) * Math.tan(((15 * (T - 12)) * Math.PI) / 180)) * 180) / Math.PI;
  }

  WD.parts = { ROMAN, ARABIC, DIALS, DARK_DIALS, METALS, METAL_NAME, STRAPS, isLight, handCol, strapsSVG, shadowDisc, roundCase, dial, markers, brand, small, dateWin, gear, rectPoint, sundialAngle };

  // ================================================================== kinds
  WD.register('classic', {
    label: 'Dress', cat: 'Analog', hands: 3, weight: 10, analog: true,
    prefixes: ['Meridian', 'Regent', 'Monarch', 'Sable', 'Opal'],
    variant(r) {
      const sec = r() < 0.82;
      return { d: pick(r, DIALS), metal: pick(r, METALS), strap: pick(r, STRAPS), mk: pick(r, ['index', 'roman', 'arabic', 'mixed', 'dots', 'index']), hs: pick(r, ['dauphine', 'leaf', 'baton', 'sword', 'spade', 'dauphine']), sec, hands: sec ? 3 : 2, date: r() < 0.38, day: rint(r, 1, 31), word: pick(r, ['AUTOMATIC', 'QUARTZ', 'PERSPECTIVE', 'SINCE 2023', 'CLOUD-NATIVE', 'TIME-AWARE']) };
    },
    render(m, c) {
      const v = m.v, d = v.d;
      let s = S.open() + strapsSVG(v.strap, 52, v.metal) + shadowDisc(72) + roundCase({ R: 72, metal: v.metal }) + dial(64, d);
      s += markers(v.mk, 64, d.ink, { skipN: v.date ? [2] : null, skipTick: v.date ? (i) => i === 3 : null });
      if (v.date) s += dateWin(144 - 10, 100, v.day, '#111');
      s += brand(76, d.ink) + small(129, v.word, d.ink);
      s += H.hands({ cx: 100, cy: 100, r: 64, t: c.t, style: v.hs, color: handCol(d, v.metal), sec: v.sec ? d.acc : null, tick: true });
      return { html: s + S.crystal(100, 100, 64) + '</svg>' };
    },
  });

  WD.register('diver', {
    label: 'Diver', cat: 'Analog', hands: 3, weight: 8, analog: true,
    prefixes: ['Fathom', 'Abyss', 'Reef', 'Tidewater', 'Marlin', 'Kraken'],
    variant(r) {
      return { d: pick(r, DARK_DIALS), metal: pick(r, ['wd-steel', 'wd-steel', 'wd-ti', 'wd-bronze', 'wd-black']), bezel: pick(r, ['#0b0f19', '#1e3a8a', '#065f46', '#7f1d1d', '#111827', '#4c1d95']), strap: pick(r, [STRAPS[4], STRAPS[6], STRAPS[7], STRAPS[8], STRAPS[9]]), lume: pick(r, ['#eafff1', '#fef3c7', '#e0f2fe']), depth: pick(r, ['200m / 660ft', '300m / 1000ft', '500m / 1650ft', '1000m / 3300ft']) };
    },
    render(m, c) {
      const v = m.v, d = v.d;
      let s = S.open() + strapsSVG(v.strap, 52, v.metal) + shadowDisc(74) + roundCase({ R: 75, metal: v.metal, guards: true });
      s += `<path d="${S.ring(100, 100, 73, 59)}" fill-rule="evenodd" fill="${v.bezel}"/>`;
      s += S.ticks(100, 100, 72, 68, 60, '#cbd5e1', 0.8, (i) => i > 15 || i % 5 === 0);
      s += S.ticks(100, 100, 72, 66, 12, '#e5e7eb', 2.2, (i) => i === 0 || i % 2 === 0);
      s += S.numerals(100, 100, 66.2, ['', '10', '', '20', '', '30', '', '40', '', '50', '', ''], 6.2, '#e5e7eb', 'wd-sans', { weight: 700, start: 1, radial: true }).replace(/<text[^>]*><\/text>/g, '');
      s += `<path d="M100,30.5L104.5,37.5L95.5,37.5Z" fill="#e5e7eb"/><circle cx="100" cy="34.6" r="1.4" fill="${v.lume}"/>`;
      s += dial(58, d);
      s += S.ticks(100, 100, 57, 54, 60, d.ink, 0.6, (i) => i % 5 === 0, ' opacity=".6"');
      for (let i = 0; i < 12; i++) {
        const [x, y] = P(100, 100, 47, i * 30);
        if (i === 0) s += `<path d="M100,52L106,42L94,42Z" fill="${v.lume}" stroke="#cbd5e1" stroke-width=".8" transform="translate(0 2)"/>`;
        else if (i % 3 === 0) s += `<rect x="${n2(x - 2.4)}" y="${n2(y - 6.5)}" width="4.8" height="13" rx="1" fill="${v.lume}" stroke="#cbd5e1" stroke-width=".8" transform="rotate(${i * 30} ${x} ${y})"/>`;
        else s += `<circle cx="${x}" cy="${y}" r="3.6" fill="${v.lume}" stroke="#cbd5e1" stroke-width=".8"/>`;
      }
      s += brand(70, d.ink, 4.6) + `<text x="100" y="128" text-anchor="middle" class="wd-sans" font-size="4.4" font-weight="700" fill="${d.acc}">${v.depth}</text>` + small(134, 'PERSPECTIVE DIVER', d.ink, 3.4);
      s += H.hands({ cx: 100, cy: 100, r: 58, t: c.t, style: 'lume', hw: 0.13, mw: 0.095, ml: 0.84, color: '#e5e7eb', lume: v.lume, sec: d.acc, secStyle: 'lolli', tick: true });
      return { html: s + S.crystal(100, 100, 58) + '</svg>' };
    },
  });

  WD.register('pilot', {
    label: 'Pilot', cat: 'Analog', hands: 3, weight: 5, analog: true,
    prefixes: ['Aero', 'Kestrel', 'Altair', 'Cirrus', 'Mistral'],
    variant(r) { return { metal: pick(r, ['wd-steel', 'wd-ti', 'wd-black', 'wd-bronze']), strap: pick(r, [STRAPS[0], STRAPS[2], STRAPS[1], STRAPS[10]]), dial: pick(r, ['#141416', '#16243f', '#1c2b22']) }; },
    render(m, c) {
      const v = m.v, ink = '#f3f4f6';
      let s = S.open() + strapsSVG(v.strap, 54, v.metal);
      s += `<circle cx="80" cy="22" r="2" fill="#d1d5db"/><circle cx="120" cy="22" r="2" fill="#d1d5db"/><circle cx="80" cy="178" r="2" fill="#d1d5db"/><circle cx="120" cy="178" r="2" fill="#d1d5db"/>`;
      s += shadowDisc(76) + roundCase({ R: 76, metal: v.metal, onion: true, lugX: 32 });
      s += dial(70, { bg: v.dial, ink });
      s += S.ticks(100, 100, 69, 64, 60, ink, 0.9, (i) => i % 5 === 0) + S.ticks(100, 100, 69, 61, 12, ink, 2.2, (i) => i === 0);
      s += S.numerals(100, 100, 51, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', ''], 13.5, ink, 'wd-sans', { weight: 700 });
      s += `<path d="M100,46L94.5,36L105.5,36Z" fill="${ink}"/><circle cx="93" cy="35" r="1.5" fill="${ink}"/><circle cx="107" cy="35" r="1.5" fill="${ink}"/>`;
      s += small(128, 'FLIEGER-ADJACENT', ink, 3.4);
      s += H.hands({ cx: 100, cy: 100, r: 70, t: c.t, style: 'lume', hw: 0.1, ml: 0.82, mw: 0.075, color: '#d1d5db', lume: '#f5f5dc', sec: '#f3f4f6', secStyle: 'tip', tick: true });
      return { html: s + S.crystal(100, 100, 70, 0.45) + '</svg>' };
    },
  });

  WD.register('chrono', {
    label: 'Chronograph', cat: 'Analog', hands: 6, weight: 6, analog: true,
    prefixes: ['Velocity', 'Paddock', 'Apex', 'Turbo', 'Podium'],
    variant(r) { return { d: pick(r, DIALS), metal: pick(r, METALS), strap: pick(r, STRAPS), panda: r() < 0.5 }; },
    render(m, c) {
      const v = m.v, d = v.d;
      let s = S.open() + strapsSVG(v.strap, 54, v.metal) + shadowDisc(75);
      for (const a of [58, 122]) {
        const [x, y] = P(100, 100, 77, a);
        s += `<rect x="${n2(x - 4)}" y="${n2(y - 6)}" width="8" height="12" rx="2" fill="url(#${v.metal})" transform="rotate(${a - 90} ${x} ${y})"/>`;
      }
      s += roundCase({ R: 75, metal: v.metal, lugX: 32 });
      s += `<path d="${S.ring(100, 100, 74, 62)}" fill-rule="evenodd" fill="#111318"/>`;
      let tach = '';
      for (const val of [500, 400, 300, 250, 200, 150, 120, 100, 90, 80, 70, 60]) {
        const a = (3600 / val) * 6, [x, y] = P(100, 100, 68, a);
        tach += `<text x="${x}" y="${n2(y + 1.6)}" transform="rotate(${n2(a)} ${x} ${y})">${val}</text>`;
      }
      s += `<g class="wd-sans" font-size="4.4" font-weight="600" fill="#e5e7eb" text-anchor="middle">${tach}</g>`;
      s += dial(61, d);
      s += S.ticks(100, 100, 60, 56, 60, d.ink, 0.7, null, ' opacity=".7"') + S.ticks(100, 100, 60, 50, 12, d.ink, 2.6, (i) => i % 3 === 0);
      const subBg = v.panda ? (isLight(d.bg) ? '#111827' : '#f3f4f6') : d.bg;
      const subInk = v.panda ? (isLight(d.bg) ? '#f3f4f6' : '#111827') : d.ink;
      const subs = [[72, 100, 60], [128, 100, 1800], [100, 128, 43200]];
      for (const [x, y, per] of subs) {
        s += `<circle cx="${x}" cy="${y}" r="14" fill="${subBg}" stroke="${d.ink}" stroke-opacity=".35" stroke-width=".8"/>`;
        s += `<circle cx="${x}" cy="${y}" r="14" fill="url(#wd-dial-shade)"/>` + S.ticks(x, y, 13.5, 11.2, 12, subInk, 0.8);
        s += H.handG(H.handShape('line', x, y, 11, 1.2, v.panda ? subInk : d.acc, { tail: 2.5 }), x, y, per, c.t) + `<circle cx="${x}" cy="${y}" r="1.4" fill="${subInk}"/>`;
      }
      s += brand(80, d.ink, 4.6);
      s += H.hands({ cx: 100, cy: 100, r: 61, t: c.t, style: 'baton', hw: 0.08, mw: 0.06, color: handCol(d, v.metal), sec: d.acc, sw: 0.016 });
      return { html: s + S.crystal(100, 100, 61) + '</svg>' };
    },
  });

  WD.register('skeleton', {
    label: 'Skeleton', cat: 'Analog', hands: 2, weight: 3, analog: true,
    prefixes: ['Lattice', 'Helix', 'Filigree', 'Openwork'],
    variant(r) { return { metal: pick(r, ['wd-gold', 'wd-rose', 'wd-steel', 'wd-ti']), strap: pick(r, [STRAPS[1], STRAPS[0], STRAPS[4], STRAPS[3]]) }; },
    render(m, c) {
      const v = m.v, bg = '#0b0b10', gold = v.metal === 'wd-steel' || v.metal === 'wd-ti' ? 'url(#wd-steel)' : 'url(#wd-gold)';
      let s = S.open() + strapsSVG(v.strap, 52, v.metal) + shadowDisc(72) + roundCase({ R: 72, metal: v.metal });
      s += `<circle cx="100" cy="100" r="64" fill="${bg}"/><circle cx="100" cy="100" r="64" fill="url(#wd-lines)"/>`;
      s += gear(84, 114, 26, 22, gold, 'wd-spin r4', bg) + gear(127, 88, 17, 16, gold, 'wd-spin r2', bg) + gear(122, 127, 11, 10, 'url(#wd-steel)', 'wd-spin r3', bg);
      s += `<g class="wd-osc"><circle cx="76" cy="72" r="13" fill="none" stroke="${gold}" stroke-width="2.6"/><path d="M63,72H89M76,59V85" stroke="${gold}" stroke-width="1.2"/></g>`;
      s += `<path d="M58,128 Q78,96 112,104 L116,112 Q82,108 64,134 Z" fill="url(#wd-steel)" opacity=".85"/><circle cx="96" cy="104" r="1.8" fill="#be123c"/><circle cx="70" cy="124" r="1.8" fill="#be123c"/>`;
      s += `<path d="M110,64 Q132,64 140,80 L134,84 Q128,72 110,72 Z" fill="url(#wd-steel)" opacity=".85"/><circle cx="130" cy="74" r="1.6" fill="#be123c"/>`;
      s += `<path d="${S.ring(100, 100, 64, 52)}" fill-rule="evenodd" fill="#e5e7eb" opacity=".93"/>`;
      s += S.ticks(100, 100, 63.5, 61, 60, '#111827', 0.5) + S.numerals(100, 100, 57.6, WD.parts.ROMAN, 7.4, '#111827', 'wd-geo', { radial: true });
      s += H.hands({ cx: 100, cy: 100, r: 62, t: c.t, style: 'skeleton', hw: 0.11, mw: 0.08, color: '#e9c46a' });
      return { html: s + S.crystal(100, 100, 64, 0.45) + '</svg>' };
    },
  });

  WD.register('square', {
    label: 'Rectangular', cat: 'Analog', hands: 2, weight: 4, analog: true,
    prefixes: ['Regent', 'Avenue', 'Boulevard', 'Gallery'],
    variant(r) { return { metal: pick(r, ['wd-gold', 'wd-steel', 'wd-rose', 'wd-gold']), strap: pick(r, [STRAPS[0], STRAPS[1], STRAPS[3]]), dial: pick(r, ['#f5f1e6', '#fbfbfb', '#e9e4d6']) }; },
    render(m, c) {
      const v = m.v, f = `url(#${v.metal})`, ink = '#1c1c1c';
      let s = S.open() + strapsSVG(v.strap, 58, v.metal);
      s += `<rect x="56" y="38" width="92" height="128" rx="12" fill="#000" opacity=".35" filter="url(#wd-soft)"/>`;
      s += `<rect x="146" y="94" width="8" height="12" rx="2" fill="${f}"/><circle cx="156" cy="100" r="4.2" fill="#1d3fbf" stroke="${f}" stroke-width="1.4"/>`;
      s += `<rect x="52" y="34" width="96" height="132" rx="10" fill="${f}"/><rect x="52" y="34" width="11" height="132" rx="5" fill="#fff" opacity=".18"/><rect x="137" y="34" width="11" height="132" rx="5" fill="#000" opacity=".12"/>`;
      s += `<rect x="66" y="46" width="68" height="108" rx="4" fill="${v.dial}"/><rect x="66" y="46" width="68" height="108" rx="4" fill="url(#wd-dial-shade)"/>`;
      s += `<rect x="70.5" y="50.5" width="59" height="99" fill="none" stroke="${ink}" stroke-width=".6"/><rect x="73.5" y="53.5" width="53" height="93" fill="none" stroke="${ink}" stroke-width=".6"/>`;
      let d = '';
      for (let i = 0; i < 60; i++) {
        const a = i * 6, [x1, y1] = rectPoint(a, 26.5, 46.5, 100, 100), [x2, y2] = rectPoint(a, 29.5, 49.5, 100, 100);
        d += `M${x1},${y1}L${x2},${y2}`;
      }
      s += `<path d="${d}" stroke="${ink}" stroke-width=".55"/>`;
      let num = '';
      WD.parts.ROMAN.forEach((lab, i) => {
        const [x, y] = rectPoint((i + 1) * 30, 17.5, 35, 100, 100);
        num += `<text x="${x}" y="${n2(y + 3.5)}">${lab}</text>`;
      });
      s += `<g class="wd-geo" font-size="9.5" fill="${ink}" text-anchor="middle">${num}</g>`;
      s += `<text x="100" y="74" text-anchor="middle" class="wd-geo" font-size="4.2" letter-spacing=".8" fill="${ink}">WATCH·DASHBOARD</text>`;
      s += H.hands({ cx: 100, cy: 100, r: 46, t: c.t, style: 'sword', hl: 0.55, ml: 0.86, hw: 0.11, mw: 0.075, color: '#1e3a8a', cap: '#1e3a8a' });
      s += `<path d="M68,48 L100,48 L76,100 L68,100 Z" fill="url(#wd-glass)" opacity=".35"/>`;
      return { html: s + '</svg>' };
    },
  });

  WD.register('polygon', {
    label: 'Geometric', cat: 'Analog', hands: 3, weight: 4, analog: true,
    prefixes: ['Prism', 'Facet', 'Hexa', 'Octa', 'Vertex', 'Tessera'],
    variant(r) { return { shape: pick(r, ['hex', 'oct', 'tri', 'pent', 'star', 'hex', 'oct']), metal: pick(r, METALS), d: pick(r, DIALS), strap: pick(r, STRAPS) }; },
    render(m, c) {
      const v = m.v, d = v.d, f = `url(#${v.metal})`;
      const cfg = { tri: [3, 0, 82, 30], pent: [5, 0, 80, 46], hex: [6, 30, 78, 56], oct: [8, 22.5, 77, 58], star: [10, 0, 82, 34] }[v.shape];
      const [n, rot, R, dr] = cfg;
      const pts = [], inner = [];
      for (let i = 0; i < n; i++) {
        const rr = v.shape === 'star' ? (i % 2 ? R * 0.62 : R) : R;
        pts.push(P(100, 100, rr, rot + (i * 360) / n));
        inner.push(P(100, 100, rr - 9, rot + (i * 360) / n));
      }
      let s = S.open() + strapsSVG(v.strap, 46, v.metal);
      s += `<path d="${S.poly(pts)}" fill="#000" opacity=".35" filter="url(#wd-soft)" transform="translate(2 4)"/>`;
      s += `<rect x="${n2(100 + rayEdge(pts, 90) - 3)}" y="94" width="10" height="12" rx="3" fill="${f}"/>`;
      s += `<path d="${S.poly(pts)}" fill="${f}" stroke="#000" stroke-opacity=".25" stroke-width="1" stroke-linejoin="round"/>`;
      s += `<path d="${S.poly(inner)}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.6" stroke-linejoin="round"/>`;
      const pat = { hex: 'wd-honey', oct: 'wd-waffle', tri: 'wd-dots', pent: 'wd-dots', star: 'wd-honey' }[v.shape];
      s += dial(dr, d, { pattern: pat });
      s += markers('dots', dr, d.ink);
      if (dr > 40) s += brand(100 - dr * 0.42, d.ink, 4.2);
      s += H.hands({ cx: 100, cy: 100, r: dr, t: c.t, style: 'baton', hw: 0.09, mw: 0.065, color: handCol(d, v.metal), sec: d.acc, tick: true });
      return { html: s + S.crystal(100, 100, dr, 0.4) + '</svg>' };
    },
  });

  WD.register('cushion', {
    label: 'Cushion', cat: 'Analog', hands: 3, weight: 3, analog: true,
    prefixes: ['Heritage', 'Vintage', 'Arbor', 'Driftwood'],
    variant(r) { return { metal: pick(r, ['wd-steel', 'wd-gold', 'wd-bronze', 'wd-rose']), strap: pick(r, [STRAPS[0], STRAPS[2], STRAPS[1], STRAPS[10]]), dial: pick(r, ['#efe6cf', '#f4efe2', '#e7dcc0', '#1f2937']) }; },
    render(m, c) {
      const v = m.v, f = `url(#${v.metal})`;
      const d = { bg: v.dial, ink: isLight(v.dial) ? '#2a2016' : '#f1ead6', acc: '#8b1e1e' };
      let s = S.open() + strapsSVG(v.strap, 54, v.metal);
      s += `<rect x="34" y="36" width="136" height="136" rx="40" fill="#000" opacity=".35" filter="url(#wd-soft)"/>`;
      s += `<rect x="164" y="93" width="10" height="14" rx="3" fill="${f}"/>`;
      s += `<rect x="32" y="32" width="136" height="136" rx="40" fill="${f}"/><rect x="38" y="38" width="124" height="124" rx="35" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.4"/>`;
      s += dial(58, d);
      s += S.ticks(100, 100, 57, 54, 60, d.ink, 0.6) + S.numerals(100, 100, 46, WD.parts.ARABIC, 10.5, d.ink, 'wd-geo', { skip: [5] });
      s += `<circle cx="100" cy="128" r="12" fill="none" stroke="${d.ink}" stroke-opacity=".5" stroke-width=".7"/>` + S.ticks(100, 128, 12, 10, 12, d.ink, 0.6);
      s += H.handG(H.handShape('line', 100, 128, 10, 0.9, d.acc, { tail: 2 }), 100, 128, 60, c.t, { steps: 60 }) + `<circle cx="100" cy="128" r="1.3" fill="${d.acc}"/>`;
      s += brand(78, d.ink, 4.4);
      s += H.hands({ cx: 100, cy: 100, r: 58, t: c.t, style: 'leaf', hw: 0.12, mw: 0.09, color: isLight(v.dial) ? '#1e3a8a' : '#e9d8a6' });
      return { html: s + S.crystal(100, 100, 58) + '</svg>' };
    },
  });

  WD.register('pocket', {
    label: 'Pocket', cat: 'Heritage', hands: 3, weight: 3, analog: true,
    prefixes: ['Conductor', 'Railway', 'Waistcoat', 'Hunter'],
    variant(r) { return { metal: pick(r, ['wd-gold', 'wd-gold', 'wd-steel', 'wd-rose']) }; },
    render(m, c) {
      const v = m.v, f = `url(#${v.metal})`, cy = 118, ink = '#151515';
      let s = S.open();
      const links = [];
      for (let i = 0; i < 16; i++) {
        const tt = i / 15, x = n2(100 - 120 * tt * tt - 20 * tt), y = n2(16 - 40 * tt + 70 * tt * tt * tt);
        links.push(i % 2 ? `<rect x="${n2(x - 3.4)}" y="${n2(y - 0.9)}" width="6.8" height="1.8" rx=".9" fill="${f}" transform="rotate(${n2(-30 + 80 * tt)} ${x} ${y})"/>` : `<ellipse cx="${x}" cy="${y}" rx="3.6" ry="2.3" fill="none" stroke="${f}" stroke-width="1.4" transform="rotate(${n2(-30 + 80 * tt)} ${x} ${y})"/>`);
      }
      s += `<g class="wd-sway" style="transform-origin:100px 18px">${links.join('')}</g>`;
      s += `<ellipse cx="100" cy="28" rx="13" ry="11" fill="none" stroke="${f}" stroke-width="4"/>`;
      s += `<rect x="90" y="36" width="20" height="10" rx="3" fill="${f}"/><path d="M93,37v8M96,37v8M99,37v8M102,37v8M105,37v8" stroke="#000" stroke-opacity=".22" stroke-width=".7"/><rect x="95" y="45" width="10" height="5" fill="${f}"/>`;
      s += `<circle cx="102" cy="${cy + 4}" r="74" fill="#000" opacity=".35" filter="url(#wd-soft)"/><circle cx="100" cy="${cy}" r="72" fill="${f}"/>`;
      s += S.ticks(100, cy, 71, 67, 90, '#000', 0.6, null, ' opacity=".25"');
      s += `<circle cx="100" cy="${cy}" r="64" fill="#fbf8ef"/><circle cx="100" cy="${cy}" r="64" fill="url(#wd-dial-shade)" opacity=".6"/>`;
      s += S.ticks(100, cy, 62, 57, 60, ink, 0.6, (i) => i % 5 === 0) + S.ticks(100, cy, 62, 55, 12, ink, 1.4);
      s += S.numerals(100, cy, 45, WD.parts.ROMAN, 11, ink, 'wd-geo', { skip: [5], cy });
      s += `<circle cx="100" cy="${cy + 32}" r="12" fill="none" stroke="${ink}" stroke-width=".6"/>` + S.ticks(100, cy + 32, 12, 9.6, 12, ink, 0.6);
      s += H.handG(H.handShape('line', 100, cy + 32, 10, 0.8, ink, { tail: 2 }), 100, cy + 32, 60, c.t, { steps: 60 }) + `<circle cx="100" cy="${cy + 32}" r="1.2" fill="${ink}"/>`;
      s += `<text x="100" y="${cy - 26}" text-anchor="middle" class="wd-geo" font-size="4.6" letter-spacing=".6" fill="${ink}">WATCH·DASHBOARD</text>`;
      s += H.hands({ cx: 100, cy, r: 62, t: c.t, style: 'spade', hw: 0.12, mw: 0.09, color: '#1e3a8a' });
      return { html: s + S.crystal(100, cy, 64, 0.6) + '</svg>' };
    },
  });

  WD.register('station', {
    label: 'Station', cat: 'Heritage', hands: 3, weight: 3, analog: true,
    prefixes: ['Platform', 'Terminus', 'Concourse', 'Junction'],
    movements: ['Grid-synchronised', 'Municipal quartz', 'Timetable-driven'],
    render(m, c) {
      const cy = 112;
      let s = S.open() + `<rect x="95" y="-2" width="10" height="26" fill="#4b5563"/><rect x="84" y="-2" width="32" height="6" rx="2" fill="#6b7280"/>`;
      s += `<circle cx="101" cy="${cy + 3}" r="84" fill="#000" opacity=".3" filter="url(#wd-soft)"/><circle cx="100" cy="${cy + 2.5}" r="84" fill="#6b7280"/>`;
      s += `<circle cx="100" cy="${cy}" r="84" fill="#1f2937"/><circle cx="100" cy="${cy}" r="76" fill="#fdfdfd"/><circle cx="100" cy="${cy}" r="76" fill="url(#wd-dial-shade)" opacity=".5"/>`;
      s += S.ticks(100, cy, 72, 66, 60, '#111', 2, (i) => i % 5 === 0) + S.ticks(100, cy, 72, 52, 12, '#111', 6.5);
      s += `<text x="100" y="${cy + 30}" text-anchor="middle" class="wd-sans" font-size="4.4" font-weight="700" letter-spacing="1.4" fill="#111">PLATFORM 4B</text>`;
      s += H.hands({ cx: 100, cy, r: 76, t: c.t, style: 'bar', hl: 0.6, ml: 0.88, hw: 0.1, mw: 0.075, tail: 14, color: '#111', sec: '#dc2626', secStyle: 'arrow', sw: 0.02, shadow: false });
      return { html: s + S.crystal(100, cy, 76, 0.4) + '</svg>' };
    },
  });

  WD.register('wall', {
    label: 'Kitchen', cat: 'Heritage', hands: 3, weight: 3, analog: true,
    prefixes: ['Pantry', 'Brunch', 'Kettle', 'Larder'],
    variant(r) { return { rim: pick(r, ['#ef4444', '#14b8a6', '#f59e0b', '#111827', '#f97316', '#22c55e', '#3b82f6', '#ec4899', '#a855f7']) }; },
    render(m, c) {
      const v = m.v;
      let s = S.open() + `<circle cx="102" cy="104" r="90" fill="#000" opacity=".35" filter="url(#wd-soft)"/>`;
      s += `<circle cx="100" cy="100" r="90" fill="${v.rim}"/><circle cx="100" cy="100" r="90" fill="url(#wd-dial-shade)"/><path d="${S.arc(100, 100, 86, 290, 350)}" stroke="#fff" stroke-opacity=".45" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      s += `<circle cx="100" cy="100" r="77" fill="#fff"/>` + S.ticks(100, 100, 74, 70, 60, '#111', 1, (i) => i % 5 === 0) + S.ticks(100, 100, 74, 66, 12, '#111', 2.6);
      s += S.numerals(100, 100, 55, WD.parts.ARABIC, 15, '#111', 'wd-sans', { weight: 800 });
      s += H.hands({ cx: 100, cy: 100, r: 76, t: c.t, style: 'baton', hw: 0.07, mw: 0.05, color: '#111', sec: '#ef4444', tick: true });
      return { html: s + S.crystal(100, 100, 77, 0.5) + '</svg>' };
    },
  });

  WD.register('twentyfour', {
    label: '24-hour', cat: 'Experimental', hands: 2, weight: 2, analog: true,
    prefixes: ['Circadian', 'Polaris', 'Solstice', 'Midnight'],
    variant(r) { return { metal: pick(r, ['wd-steel', 'wd-ti', 'wd-black']), strap: pick(r, STRAPS) }; },
    render(m, c) {
      const v = m.v;
      let s = S.open() + strapsSVG(v.strap, 52, v.metal) + shadowDisc(72) + roundCase({ R: 72, metal: v.metal });
      s += `<circle cx="100" cy="100" r="64" fill="url(#wd-sky)"/><circle cx="100" cy="100" r="64" fill="url(#wd-dial-shade)"/>`;
      s += S.ticks(100, 100, 63, 60, 96, '#fff', 0.5, (i) => i % 4 === 0, ' opacity=".6"') + S.ticks(100, 100, 63, 57, 24, '#fff', 1.4);
      s += S.numerals(100, 100, 50, Array.from({ length: 24 }, (_, i) => String(i + 1)), 6.4, '#fff', 'wd-sans', { weight: 700 });
      s += `<circle cx="100" cy="140" r="5" fill="#fde047"/>` + S.ticks(100, 140, 9, 7, 8, '#fde047', 1.2);
      s += `<path d="M96,58a7,7 0 1,0 8,8a5.5,5.5 0 1,1 -8,-8Z" fill="#fef9c3"/>`;
      s += H.handG(H.handShape('needle', 100, 100, 54, 6, '#fbbf24', { tail: 8 }), 100, 100, 86400, c.t);
      s += H.handG(H.handShape('line', 100, 100, 60, 1.4, '#f8fafc', { tail: 10 }), 100, 100, 3600, c.t);
      s += `<circle cx="100" cy="100" r="3" fill="#fbbf24"/>`;
      return { html: s + S.crystal(100, 100, 64, 0.4) + '</svg>' };
    },
  });

  WD.register('decimal', {
    label: 'Decimal', cat: 'Experimental', hands: 3, weight: 2, analog: true,
    prefixes: ['Révolution', 'Germinal', 'Thermidor', 'Brumaire'],
    variant(r) { return { metal: pick(r, ['wd-bronze', 'wd-gold', 'wd-steel']), strap: pick(r, [STRAPS[0], STRAPS[1], STRAPS[2]]) }; },
    render(m, c) {
      const v = m.v, ink = '#2b1d0e';
      let s = S.open() + strapsSVG(v.strap, 52, v.metal) + shadowDisc(72) + roundCase({ R: 72, metal: v.metal });
      s += dial(64, { bg: '#f3ecd9' }) + S.ticks(100, 100, 62, 59, 100, ink, 0.45) + S.ticks(100, 100, 62, 55, 10, ink, 1.6);
      s += S.numerals(100, 100, 47, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], 11, ink, 'wd-geo');
      s += small(80, 'TEMPS DÉCIMAL', ink, 3.8, 'wd-geo') + small(126, 'AN CCXXXV', ink, 3.8, 'wd-geo');
      s += H.handG(H.handShape('spade', 100, 100, 34, 6, '#1e3a8a'), 100, 100, 86400, c.t);
      s += H.handG(H.handShape('spade', 100, 100, 52, 4.6, '#1e3a8a'), 100, 100, 8640, c.t);
      s += H.handG(H.secShape('plain', 100, 100, 56, '#b91c1c', 0.9), 100, 100, 86.4, c.t);
      s += `<circle cx="100" cy="100" r="2.6" fill="#1e3a8a"/>`;
      return { html: s + S.crystal(100, 100, 64) + '</svg>' };
    },
  });

  WD.register('single', {
    label: 'Single-hand', cat: 'Experimental', hands: 1, weight: 2, analog: true,
    prefixes: ['Solo', 'Monad', 'Unus', 'Lone'],
    variant(r) { return { d: pick(r, DIALS), metal: pick(r, METALS), strap: pick(r, STRAPS) }; },
    render(m, c) {
      const v = m.v, d = v.d;
      let s = S.open() + strapsSVG(v.strap, 52, v.metal) + shadowDisc(72) + roundCase({ R: 72, metal: v.metal }) + dial(64, d);
      s += S.ticks(100, 100, 62, 59, 144, d.ink, 0.45) + S.ticks(100, 100, 62, 55, 12, d.ink, 1.6);
      s += S.numerals(100, 100, 46, WD.parts.ARABIC, 9, d.ink, 'wd-sans', { weight: 600 });
      s += H.handG(H.handShape('needle', 100, 100, 58, 5, d.acc, { tail: 9 }), 100, 100, 43200, c.t) + `<circle cx="100" cy="100" r="3" fill="${d.acc}"/>`;
      return { html: s + S.crystal(100, 100, 64) + '</svg>' };
    },
  });

  WD.register('pure', {
    label: 'Minimal', cat: 'Experimental', hands: 0, weight: 1, analog: true,
    prefixes: ['Pure', 'Zen', 'Quiet', 'Still'],
    variant(r) { return { d: pick(r, DIALS), metal: pick(r, METALS), strap: pick(r, STRAPS) }; },
    render(m, c) {
      const v = m.v, d = v.d;
      let s = S.open() + strapsSVG(v.strap, 52, v.metal) + shadowDisc(72) + roundCase({ R: 72, metal: v.metal }) + dial(64, d);
      s += `<circle cx="100" cy="100" r="2.4" fill="${d.ink}"/>` + small(132, 'PURE TIME™', d.ink, 3.6);
      return { html: s + S.crystal(100, 100, 64) + '</svg>' };
    },
  });

  WD.register('manyhands', {
    label: 'Multi-hand', cat: 'Experimental', hands: 8, weight: 1.5, analog: true,
    prefixes: ['Octopus', 'Hydra', 'Polymath', 'Committee'],
    variant(r) { return { metal: pick(r, ['wd-black', 'wd-steel', 'wd-ti']), strap: pick(r, STRAPS) }; },
    render(m, c) {
      const v = m.v;
      let s = S.open() + strapsSVG(v.strap, 52, v.metal) + shadowDisc(72) + roundCase({ R: 72, metal: v.metal });
      s += `<circle cx="100" cy="100" r="64" fill="#0f172a"/>`;
      for (let rr = 8; rr < 64; rr += 7) s += `<circle cx="100" cy="100" r="${rr}" fill="none" stroke="#fff" stroke-opacity=".05"/>`;
      s += S.ticks(100, 100, 63, 59, 60, '#94a3b8', 0.6) + S.ticks(100, 100, 63, 55, 12, '#e2e8f0', 1.6);
      const list = [[31557600, 0.26, '#fde68a', 3.8], [2629800, 0.34, '#f0abfc', 3.4], [604800, 0.42, '#c084fc', 3.2], [86400, 0.5, '#818cf8', 3], [43200, 0.58, '#22d3ee', 2.8], [3600, 0.78, '#a3e635', 2], [60, 0.86, '#f59e0b', 1.3], [10, 0.92, '#f43f5e', 1]];
      for (const [per, len, col, w] of list) {
        const L = 64 * len;
        s += H.handG(`<line x1="100" y1="106" x2="100" y2="${n2(100 - L)}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/><circle cx="100" cy="${n2(100 - L)}" r="${n2(w * 0.8 + 0.6)}" fill="${col}"/>`, 100, 100, per, c.t);
      }
      s += `<circle cx="100" cy="100" r="3.6" fill="#f8fafc"/>`;
      return { html: s + S.crystal(100, 100, 64, 0.45) + '</svg>' };
    },
  });

  WD.register('ccw', {
    label: 'Counter-clockwise', cat: 'Experimental', hands: 3, weight: 1.5, analog: true,
    prefixes: ['Contrarian', 'Widdershins', 'Rewind', 'Mirror'],
    variant(r) { return { d: pick(r, DIALS), metal: pick(r, METALS), strap: pick(r, STRAPS) }; },
    render(m, c) {
      const v = m.v, d = v.d;
      let s = S.open() + strapsSVG(v.strap, 52, v.metal) + shadowDisc(72) + roundCase({ R: 72, metal: v.metal }) + dial(64, d);
      s += S.ticks(100, 100, 62, 59, 60, d.ink, 0.6) + S.numerals(100, 100, 50, WD.parts.ARABIC, 11, d.ink, 'wd-sans', { weight: 700, dir: -1 });
      s += brand(80, d.ink, 4.4) + small(126, 'CONTRARIAN', d.ink, 3.8);
      s += H.hands({ cx: 100, cy: 100, r: 64, t: c.t, dir: -1, style: 'sword', hw: 0.09, mw: 0.065, color: handCol(d, v.metal), sec: d.acc, tick: true });
      return { html: s + S.crystal(100, 100, 64) + '</svg>' };
    },
  });

  WD.register('melting', {
    label: 'Melting', cat: 'Experimental', hands: 2, weight: 1, analog: true,
    prefixes: ['Fluid', 'Liquid', 'Persistence', 'Drip'],
    variant(r) { return { seed: rint(r, 1, 999), metal: pick(r, ['wd-gold', 'wd-steel', 'wd-rose']) }; },
    render(m, c) {
      const v = m.v, id = c.u, f = `url(#${v.metal})`, cy = 94;
      const shape = 'M36,94C36,56 64,30 100,30C136,30 164,56 164,94C164,118 150,132 140,144C132,154 132,170 130,180C128,190 118,190 116,180C114,168 112,158 104,154C96,150 90,158 86,166C82,174 72,176 70,166C68,154 70,144 62,138C48,128 36,116 36,94Z';
      let s = S.open() + `<defs><clipPath id="${id}-c"><path d="${shape}"/></clipPath><filter id="${id}-f" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.016 0.03" numOctaves="2" seed="${v.seed}"/><feDisplacementMap in="SourceGraphic" scale="14" xChannelSelector="R" yChannelSelector="G"/></filter></defs>`;
      s += `<path d="${shape}" fill="#000" opacity=".3" filter="url(#wd-soft)" transform="translate(3 5)"/>`;
      s += `<path d="${shape}" fill="#f6efdc" stroke="${f}" stroke-width="7"/>`;
      s += `<g clip-path="url(#${id}-c)"><g filter="url(#${id}-f)">` + S.ticks(100, cy, 60, 56, 60, '#3b2f1e', 0.6) + S.numerals(100, cy, 46, WD.parts.ROMAN, 10, '#3b2f1e', 'wd-geo');
      s += H.hands({ cx: 100, cy, r: 58, t: c.t, style: 'leaf', hw: 0.12, mw: 0.09, color: '#3b2f1e', shadow: false }) + '</g></g>';
      s += `<circle cx="123" cy="186" r="3.4" fill="${f}"/><circle cx="76" cy="172" r="2.6" fill="${f}"/>`;
      s += `<path d="M48,74C56,50 80,38 104,38" stroke="#fff" stroke-opacity=".45" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      return { html: s + '</svg>' };
    },
  });

  WD.register('sundial', {
    label: 'Sundial', cat: 'Heritage', hands: 0, weight: 1.5, analog: true,
    prefixes: ['Gnomon', 'Helios', 'Meridiem', 'Solaris'],
    movements: ['Solar (zero-config)', 'Photon-driven', 'Weather-dependent'],
    render(m, c) {
      const eng = '#3a2512';
      let s = S.open() + `<rect x="12" y="12" width="176" height="176" rx="26" fill="#a8a291"/><rect x="12" y="12" width="176" height="176" rx="26" fill="url(#wd-dots)"/><rect x="12" y="12" width="176" height="176" rx="26" fill="url(#wd-dial-shade)"/>`;
      s += `<circle cx="101" cy="103" r="80" fill="#000" opacity=".3" filter="url(#wd-soft)"/><circle cx="100" cy="100" r="80" fill="url(#wd-bronze)"/><circle cx="100" cy="100" r="80" fill="url(#wd-dial-shade)"/>`;
      s += `<circle cx="100" cy="100" r="72" fill="none" stroke="${eng}" stroke-width=".8"/><circle cx="100" cy="100" r="58" fill="none" stroke="${eng}" stroke-width=".6"/>`;
      let lines = '', nums = '';
      for (let T = 6; T <= 18; T++) {
        const a = sundialAngle(T);
        const [x1, y1] = P(100, 100, 18, a), [x2, y2] = P(100, 100, 72, a), [tx, ty] = P(100, 100, 65, a);
        lines += `M${x1},${y1}L${x2},${y2}`;
        const hr = T % 12 || 12;
        nums += `<text x="${tx}" y="${ty}" transform="rotate(${n2(a)} ${tx} ${ty})">${WD.parts.ROMAN[hr - 1]}</text>`;
      }
      s += `<path d="${lines}" stroke="${eng}" stroke-width=".8"/><g class="wd-geo" font-size="6.2" fill="${eng}" text-anchor="middle" dominant-baseline="central">${nums}</g>`;
      s += S.arcText('HORAS NON NUMERO NISI SERENAS', 100, 100, 65, 180, 5.2, eng, 'wd-geo', { bottom: true, track: 0.6 });
      s += H.handG(`<path d="M100,100L97.5,96L100,30L102.5,96Z" fill="#000" opacity=".42"/>`, 100, 100, 86400, c.t, { cls: 'wd-shadow' });
      s += `<path d="M100,104L96,100L100,32L104,100Z" fill="#8a5a2b"/><path d="M100,104L96,100L100,32Z" fill="#d79c5e"/><circle cx="100" cy="100" r="5" fill="#8b5a2b"/>`;
      return { html: s + '</svg>' };
    },
  });

  WD.register('moonphase', {
    label: 'Moonphase', cat: 'Analog', hands: 2, weight: 3, analog: true,
    prefixes: ['Selene', 'Luna', 'Nocturne', 'Phases'],
    variant(r) { return { d: pick(r, [DIALS[0], DIALS[1], DIALS[2], DIALS[5], DIALS[6], DIALS[12]]), metal: pick(r, ['wd-gold', 'wd-rose', 'wd-steel']), strap: pick(r, [STRAPS[0], STRAPS[1], STRAPS[3]]) }; },
    render(m, c) {
      const v = m.v, d = v.d, id = c.u;
      const ap = 'M76,138A24,24 0 0,1 124,138Z';
      let s = S.open() + `<defs><clipPath id="${id}-m"><path d="${ap}"/></clipPath></defs>` + strapsSVG(v.strap, 52, v.metal) + shadowDisc(72) + roundCase({ R: 72, metal: v.metal }) + dial(64, d);
      let stars = '';
      for (let i = 0; i < 14; i++) { const [x, y] = P(100, 150, 8 + ((i * 37) % 20), i * 53); stars += `<circle cx="${x}" cy="${y}" r=".7"/>`; }
      s += `<g clip-path="url(#${id}-m)"><g class="wd-hand" data-p="5102886" style="transform-origin:100px 150px">`;
      s += `<circle cx="100" cy="150" r="30" fill="#152257"/><g fill="#fff" opacity=".8">${stars}</g><circle cx="100" cy="127" r="8" fill="#f6d77a"/><circle cx="100" cy="173" r="8" fill="#f6d77a"/></g></g>`;
      s += `<circle cx="84" cy="140" r="9" fill="${d.bg}"/><circle cx="116" cy="140" r="9" fill="${d.bg}"/><path d="${ap}" fill="none" stroke="url(#${v.metal})" stroke-width="1.2"/>`;
      s += markers('index', 64, d.ink, { skipTick: (i) => i === 6 }) + brand(78, d.ink, 4.4);
      s += H.hands({ cx: 100, cy: 100, r: 64, t: c.t, style: pick(WD.util.rngFor(m.id, 7), ['leaf', 'dauphine']), hw: 0.11, mw: 0.08, color: handCol(d, v.metal) });
      return { html: s + S.crystal(100, 100, 64) + '</svg>' };
    },
  });

  WD.register('worldtimer', {
    label: 'World-of-work timer', cat: 'Experimental', hands: 3, weight: 2, analog: true,
    prefixes: ['Globetrotter', 'Meridian', 'Atlas', 'Itinerary'],
    variant(r) { return { d: pick(r, DIALS), metal: pick(r, ['wd-steel', 'wd-gold', 'wd-ti']), strap: pick(r, STRAPS) }; },
    render(m, c) {
      const v = m.v, d = v.d;
      const cities = ['STANDUP', 'SYNC', 'LUNCH', '1:1', 'DEPLOY', 'EOD', 'OFFSITE', 'SPRINT', 'RETRO', 'ALL-HANDS', 'Q3', 'Q4', 'LATER', 'SOON', 'ASAP', 'TBD', 'NOW', 'BRUNCH', 'FOCUS', 'HUDDLE', 'OOO', 'WFH', 'FRIDAY', 'EVENTUALLY'];
      let s = S.open() + strapsSVG(v.strap, 52, v.metal) + shadowDisc(76) + roundCase({ R: 76, metal: v.metal, lugX: 32 });
      s += `<path d="${S.ring(100, 100, 74, 62)}" fill-rule="evenodd" fill="#0f172a"/>`;
      cities.forEach((ci, i) => { s += S.arcText(ci, 100, 100, 68, i * 15, 3.5, '#e2e8f0', 'wd-sans', { weight: 600 }); });
      s += `<g class="wd-hand" data-p="86400" data-dir="-1" style="transform-origin:100px 100px">`;
      s += `<path d="${S.ring(100, 100, 61.5, 52)}" fill-rule="evenodd" fill="#1e293b"/><path d="${S.wedge(100, 100, 61.5, 90, 270)}" fill="#fde68a" opacity=".85"/><circle cx="100" cy="100" r="52" fill="${d.bg}"/>`;
      s += S.numerals(100, 100, 57, Array.from({ length: 24 }, (_, i) => String(i + 1)), 3.6, '#0f172a', 'wd-sans', { weight: 700, radial: true }) + '</g>';
      s += `<circle cx="100" cy="100" r="52" fill="url(#wd-dots)"/><circle cx="100" cy="100" r="52" fill="url(#wd-dial-shade)"/>`;
      s += S.ticks(100, 100, 51, 46, 12, d.ink, 1.4) + brand(78, d.ink, 4.2);
      s += H.hands({ cx: 100, cy: 100, r: 52, t: c.t, style: 'dauphine', hw: 0.12, mw: 0.09, color: handCol(d, v.metal), sec: d.acc, tick: true });
      return { html: s + S.crystal(100, 100, 74, 0.4) + '</svg>' };
    },
  });

  WD.register('gmt', {
    label: 'GMT', cat: 'Analog', hands: 4, weight: 3, analog: true,
    prefixes: ['Jetlag', 'Layover', 'Transit', 'Airside'],
    variant(r) {
      const pair = pick(r, [['#1e3a8a', '#b91c1c'], ['#111827', '#1e3a8a'], ['#7f1d1d', '#111827'], ['#4c1d95', '#0e7490'], ['#14532d', '#111827']]);
      return { d: pick(r, DARK_DIALS), metal: pick(r, ['wd-steel', 'wd-steel', 'wd-gold', 'wd-ti']), strap: pick(r, [STRAPS[4], STRAPS[5], STRAPS[6], STRAPS[12]]), pair, day: rint(r, 1, 31) };
    },
    render(m, c) {
      const v = m.v, d = v.d;
      let s = S.open() + strapsSVG(v.strap, 52, v.metal) + shadowDisc(75) + roundCase({ R: 75, metal: v.metal, guards: true });
      s += `<path d="${S.wedge(100, 100, 73, 270, 90)}" fill="${v.pair[0]}"/><path d="${S.wedge(100, 100, 73, 90, 270)}" fill="${v.pair[1]}"/><circle cx="100" cy="100" r="60" fill="#0b0b0d"/>`;
      s += S.numerals(100, 100, 66.6, ['', '2', '', '4', '', '6', '', '8', '', '10', '', '12', '', '14', '', '16', '', '18', '', '20', '', '22', '', ''], 6, '#f1f5f9', 'wd-sans', { weight: 700, radial: true }).replace(/<text[^>]*><\/text>/g, '');
      s += `<path d="M100,32L104,38.5L96,38.5Z" fill="#f1f5f9"/>`;
      s += dial(58, d);
      for (let i = 0; i < 12; i++) {
        if (i === 3) continue;
        const [x, y] = P(100, 100, 48, i * 30);
        s += `<rect x="${n2(x - 2)}" y="${n2(y - 5)}" width="4" height="10" rx="1" fill="#f8fafc" stroke="#cbd5e1" stroke-width=".6" transform="rotate(${i * 30} ${x} ${y})"/>`;
      }
      s += dateWin(144 - 14, 100, v.day, '#111') + brand(72, d.ink, 4.4) + small(128, 'GMT · DUAL PERSPECTIVE', d.ink, 3.3);
      s += H.handG(`<line x1="100" y1="106" x2="100" y2="47" stroke="${d.acc}" stroke-width="1.2"/><path d="M95.5,50L100,41L104.5,50Z" fill="${d.acc}"/>`, 100, 100, 86400, c.t);
      s += H.hands({ cx: 100, cy: 100, r: 58, t: c.t, style: 'lume', hw: 0.12, mw: 0.09, ml: 0.84, color: '#e5e7eb', sec: '#e5e7eb', secStyle: 'lolli', tick: true });
      return { html: s + S.crystal(100, 100, 58) + '</svg>' };
    },
  });

  WD.register('regulator', {
    label: 'Regulator', cat: 'Analog', hands: 3, weight: 2, analog: true,
    prefixes: ['Observatory', 'Precision', 'Calibre', 'Standard'],
    variant(r) { return { metal: pick(r, ['wd-steel', 'wd-gold', 'wd-rose']), strap: pick(r, [STRAPS[0], STRAPS[1], STRAPS[3]]), dial: pick(r, ['#f4f1ea', '#e5e7eb', '#cfdde8']) }; },
    render(m, c) {
      const v = m.v, ink = '#1c1c1c';
      let s = S.open() + strapsSVG(v.strap, 52, v.metal) + shadowDisc(72) + roundCase({ R: 72, metal: v.metal }) + dial(64, { bg: v.dial });
      s += S.ticks(100, 100, 62, 57, 60, ink, 0.6) + S.numerals(100, 100, 52, ['5', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55', '60'], 5.6, ink, 'wd-sans', { weight: 600 });
      s += `<circle cx="100" cy="72" r="16" fill="none" stroke="${ink}" stroke-width=".6"/>` + S.numerals(100, 72, 12, WD.parts.ROMAN, 4.2, ink, 'wd-geo');
      s += `<circle cx="100" cy="130" r="13" fill="none" stroke="${ink}" stroke-width=".6"/>` + S.ticks(100, 130, 13, 10.5, 12, ink, 0.7);
      s += H.handG(H.handShape('spade', 100, 72, 11, 3.4, '#1e3a8a', { tail: 2 }), 100, 72, 43200, c.t) + `<circle cx="100" cy="72" r="1.6" fill="#1e3a8a"/>`;
      s += H.handG(H.handShape('line', 100, 130, 11, 0.9, '#1e3a8a', { tail: 2.5 }), 100, 130, 60, c.t, { steps: 60 }) + `<circle cx="100" cy="130" r="1.3" fill="#1e3a8a"/>`;
      s += H.handG(H.handShape('sword', 100, 100, 58, 3.6, '#1e3a8a', { tail: 9 }), 100, 100, 3600, c.t) + `<circle cx="100" cy="100" r="2.6" fill="#1e3a8a"/>`;
      return { html: s + S.crystal(100, 100, 64) + '</svg>' };
    },
  });

  WD.register('radar', {
    label: 'Radar', cat: 'Experimental', hands: 3, weight: 1.5, analog: true,
    prefixes: ['Sonar', 'Ping', 'Doppler', 'Echo-adjacent'],
    render(m, c) {
      const g = '#4ade80', r = WD.util.rngFor(m.id, 3);
      let s = S.open() + `<circle cx="102" cy="104" r="84" fill="#000" opacity=".35" filter="url(#wd-soft)"/><circle cx="100" cy="100" r="84" fill="url(#wd-black)"/><circle cx="100" cy="100" r="74" fill="#04210f"/>`;
      s += `<g stroke="${g}" stroke-opacity=".28" fill="none" stroke-width=".7"><circle cx="100" cy="100" r="24"/><circle cx="100" cy="100" r="49"/><circle cx="100" cy="100" r="73"/><path d="M26,100H174M100,26V174"/></g>`;
      s += S.ticks(100, 100, 73, 69, 60, g, 0.6, null, ' opacity=".5"');
      for (let i = 0; i < 5; i++) {
        const [x, y] = P(100, 100, 14 + r() * 54, r() * 360);
        s += `<circle cx="${x}" cy="${y}" r="2.2" fill="#86efac" class="wd-blip" style="animation-delay:-${n2(r() * 3.6)}s"/>`;
      }
      s += H.handG(`<path d="${S.wedge(100, 100, 73, 320, 360)}" fill="url(#wd-radar)"/><line x1="100" y1="100" x2="100" y2="27" stroke="${g}" stroke-width="1.2"/>`, 100, 100, 60, c.t);
      s += H.handG(`<line x1="100" y1="104" x2="100" y2="66" stroke="${g}" stroke-opacity=".3" stroke-width="5" stroke-linecap="round"/><line x1="100" y1="104" x2="100" y2="66" stroke="${g}" stroke-width="2.2" stroke-linecap="round"/>`, 100, 100, 43200, c.t);
      s += H.handG(`<line x1="100" y1="106" x2="100" y2="44" stroke="${g}" stroke-opacity=".3" stroke-width="4" stroke-linecap="round"/><line x1="100" y1="106" x2="100" y2="44" stroke="${g}" stroke-width="1.5" stroke-linecap="round"/>`, 100, 100, 3600, c.t);
      s += `<circle cx="100" cy="100" r="2.6" fill="${g}"/>`;
      return { html: s + S.crystal(100, 100, 74, 0.25) + '</svg>' };
    },
  });

  WD.register('vinyl', {
    label: 'Vinyl', cat: 'Experimental', hands: 3, weight: 1.5, analog: true,
    prefixes: ['B-Side', 'Long Play', 'Groove', 'Crate'],
    variant(r) { return { label: pick(r, ['#ef4444', '#f59e0b', '#a855f7', '#06b6d4', '#10b981', '#ec4899', '#f8fafc']) }; },
    render(m, c) {
      const v = m.v, lc = isLight(v.label) ? '#111' : '#fff';
      let s = S.open() + `<circle cx="102" cy="104" r="92" fill="#000" opacity=".35" filter="url(#wd-soft)"/>`;
      s += `<g class="wd-vinyl"><circle cx="100" cy="100" r="92" fill="#0a0a0a"/>`;
      for (let rr = 34; rr < 91; rr += 2.6) s += `<circle cx="100" cy="100" r="${n2(rr)}" fill="none" stroke="${Math.round(rr) % 2 ? '#1c1c1c' : '#262626'}" stroke-width="1"/>`;
      s += `<circle cx="100" cy="100" r="30" fill="${v.label}"/><text x="100" y="86" text-anchor="middle" class="wd-sans" font-size="5" font-weight="700" fill="${lc}">SIDE A</text><text x="100" y="121" text-anchor="middle" class="wd-sans" font-size="4.4" fill="${lc}">33⅓ RPM · watch-dashboard</text></g>`;
      s += `<path d="${S.wedge(100, 100, 92, 300, 322)}${S.wedge(100, 100, 92, 120, 142)}" fill="#fff" opacity=".07"/>`;
      s += H.hands({ cx: 100, cy: 100, r: 84, t: c.t, style: 'baton', hw: 0.05, mw: 0.035, color: '#f8fafc', sec: '#ef4444', sw: 0.012 });
      s += `<circle cx="100" cy="100" r="2" fill="#d1d5db"/>`;
      return { html: s + '</svg>' };
    },
  });

  WD.register('rings', {
    label: 'Activity rings', cat: 'Smart', hands: 0, weight: 2, analog: true,
    prefixes: ['Momentum', 'Streak', 'Cadence', 'Pulse'],
    render(m, c) {
      let s = S.open() + `<circle cx="102" cy="104" r="92" fill="#000" opacity=".35" filter="url(#wd-soft)"/><circle cx="100" cy="100" r="92" fill="#05070c"/><circle cx="100" cy="100" r="91" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="2"/>`;
      const rings = [[74, '#ec4899', 43200], [57, '#a3e635', 3600], [40, '#22d3ee', 60]];
      for (const [rr, col, per] of rings) {
        const len = n2(2 * Math.PI * rr);
        const off = n2(len * (1 - WD.util.mod(c.t, per) / per));
        s += `<circle cx="100" cy="100" r="${rr}" fill="none" stroke="${col}" stroke-opacity=".18" stroke-width="13"/>`;
        s += `<circle cx="100" cy="100" r="${rr}" fill="none" stroke="${col}" stroke-width="13" stroke-linecap="round" stroke-dasharray="${len}" stroke-dashoffset="${off}" transform="rotate(-90 100 100)" data-p="${per}" data-kf="dash" data-len="${len}"/>`;
      }
      s += `<path d="M96,95l8,5l-8,5" fill="none" stroke="#22d3ee" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
      return { html: s + '</svg>' };
    },
  });
})();
