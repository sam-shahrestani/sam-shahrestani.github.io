/*!
 * watch-dashboard — digital + novelty watch kinds
 * Each kind returns { html, update(el, t, state, force) }; update runs ~5×/s while visible.
 */
(function () {
  'use strict';
  const WD = window.WD;
  const { pick, rint, n2, P, esc, mod, rngFor, fmt } = WD.util;
  const S = WD.svg, H = WD.hands, PT = WD.parts;
  const pad = WD.pad;

  // ------------------------------------------------------------------ seven segment
  const SEGMAP = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'];
  function segPolys(x, y, w, h, t) {
    const g = t * 0.2, xl = x + t / 2, xr = x + w - t / 2, yt = y + t / 2, ym = y + h / 2, yb = y + h - t / 2, ht = t / 2;
    const hz = (x1, x2, yc) => `M${n2(x1)},${n2(yc)}L${n2(x1 + ht)},${n2(yc - ht)}L${n2(x2 - ht)},${n2(yc - ht)}L${n2(x2)},${n2(yc)}L${n2(x2 - ht)},${n2(yc + ht)}L${n2(x1 + ht)},${n2(yc + ht)}Z`;
    const vt = (xc, y1, y2) => `M${n2(xc)},${n2(y1)}L${n2(xc + ht)},${n2(y1 + ht)}L${n2(xc + ht)},${n2(y2 - ht)}L${n2(xc)},${n2(y2)}L${n2(xc - ht)},${n2(y2 - ht)}L${n2(xc - ht)},${n2(y1 + ht)}Z`;
    return { a: hz(xl + g, xr - g, yt), g: hz(xl + g, xr - g, ym), d: hz(xl + g, xr - g, yb), f: vt(xl, yt + g, ym - g), b: vt(xr, yt + g, ym - g), e: vt(xl, ym + g, yb - g), c: vt(xr, ym + g, yb - g) };
  }
  /** cells: [[x,y,w,h,t], ...] → { ghost, lit, set(el, str) } */
  function segDisplay(cells, onCol, ghostCol, extra) {
    const polys = cells.map((c) => segPolys(c[0], c[1], c[2], c[3], c[4]));
    const ghost = ghostCol ? `<path d="${polys.map((p) => Object.values(p).join('')).join('')}" fill="${ghostCol}"/>` : '';
    const lit = polys.map((_, i) => `<path data-seg="${i}" fill="${onCol}"${extra || ''}/>`).join('');
    return {
      ghost, lit,
      set(el, str, state) {
        if (!state.segs) state.segs = el.querySelectorAll('[data-seg]');
        for (let i = 0; i < polys.length; i++) {
          const ch = str[i] || ' ';
          const map = ch === ' ' ? '' : ch === '-' ? 'g' : SEGMAP[+ch] || '';
          let d = '';
          for (const k of map) d += polys[i][k];
          state.segs[i].setAttribute('d', d);
        }
      },
    };
  }
  const h12 = (h) => (h % 12 === 0 ? 12 : h % 12);
  const DOW = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  function txt(el, state, key, sel) {
    if (!state[key]) state[key] = el.querySelector(sel);
    return state[key];
  }
  function setText(node, value) { if (node && node.textContent !== value) node.textContent = value; }

  // ------------------------------------------------------------------ LCD
  WD.register('lcd', {
    label: 'LCD', cat: 'Digital', hands: 0, weight: 4,
    prefixes: ['Calc', 'Databank', 'Arcade', 'Retro', 'Pixel'],
    movements: ['Quartz (8-bit)', 'Event-driven quartz', 'Calculator-grade'],
    variant(r) { return { cse: pick(r, ['url(#wd-black)', 'url(#wd-black)', 'url(#wd-gold)', 'url(#wd-steel)']), face: pick(r, ['#1b1e24', '#7f1d1d', '#1e3a8a', '#111']), h24: r() < 0.35, dow0: rint(r, 0, 6), dd0: rint(r, 1, 28) }; },
    render(m) {
      const v = m.v;
      const disp = segDisplay([[52, 88, 15, 30, 4], [71, 88, 15, 30, 4], [95, 88, 15, 30, 4], [114, 88, 15, 30, 4], [134, 103, 8, 15, 2.4], [144, 103, 8, 15, 2.4]], '#1f2a1d', 'rgba(31,42,29,.07)');
      let s = S.open() + PT.strapsSVG({ type: 'rubber', col: '#111827' }, 64, 'wd-black');
      s += `<rect x="28" y="40" width="148" height="128" rx="26" fill="#000" opacity=".35" filter="url(#wd-soft)"/>`;
      s += `<rect x="20" y="60" width="8" height="14" rx="2" fill="url(#wd-steel)"/><rect x="20" y="126" width="8" height="14" rx="2" fill="url(#wd-steel)"/><rect x="172" y="60" width="8" height="14" rx="2" fill="url(#wd-steel)"/><rect x="172" y="126" width="8" height="14" rx="2" fill="url(#wd-steel)"/>`;
      s += `<rect x="26" y="36" width="148" height="128" rx="24" fill="${v.cse}"/><rect x="36" y="46" width="128" height="108" rx="15" fill="${v.face}"/>`;
      s += `<g class="wd-sans" font-size="4" font-weight="700" fill="#e5e7eb" letter-spacing=".5"><text x="41" y="58">LIGHT</text><text x="41" y="149">MODE</text><text x="159" y="58" text-anchor="end">START</text><text x="159" y="149" text-anchor="end">RESET</text></g>`;
      s += `<text x="100" y="64" text-anchor="middle" class="wd-sans" font-size="5" font-weight="800" letter-spacing="1" fill="#f8fafc">WATCH·DASHBOARD</text>`;
      s += `<rect x="46" y="70" width="108" height="56" rx="4" fill="url(#wd-lcd)"/><rect x="46" y="70" width="108" height="56" rx="4" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1.4"/>`;
      s += `<text data-r="dow" x="52" y="83" class="wd-mono" font-size="7" font-weight="700" fill="#1f2a1d">TH</text><text data-r="date" x="148" y="83" text-anchor="end" class="wd-mono" font-size="7" font-weight="700" fill="#1f2a1d">12</text><text data-r="ampm" x="52" y="125" class="wd-mono" font-size="5" font-weight="700" fill="#1f2a1d"></text>`;
      s += disp.ghost + disp.lit + `<g class="wd-blink" fill="#1f2a1d"><rect x="89.5" y="95" width="3.4" height="3.4"/><rect x="89.5" y="107" width="3.4" height="3.4"/></g>`;
      s += `<text x="100" y="140" text-anchor="middle" class="wd-sans" font-size="4.2" letter-spacing="1.2" fill="#cbd5e1">ALARM · CHRONO · PERSPECTIVE</text>`;
      return {
        html: s + '</svg>',
        update(el, t, st, force) {
          const sec = Math.floor(t);
          if (!force && st.last === sec) return;
          st.last = sec;
          const tm = WD.split(t);
          const hh = v.h24 ? tm.h : h12(tm.h);
          disp.set(el, (hh < 10 ? ' ' + hh : String(hh)) + pad(tm.m) + pad(tm.s), st);
          setText(txt(el, st, 'dow', '[data-r="dow"]'), DOW[(v.dow0 + tm.day) % 7]);
          setText(txt(el, st, 'date', '[data-r="date"]'), String(((v.dd0 + tm.day - 1) % 28) + 1));
          setText(txt(el, st, 'ampm', '[data-r="ampm"]'), v.h24 ? '24H' : tm.h < 12 ? 'AM' : 'PM');
        },
      };
    },
  });

  // ------------------------------------------------------------------ LED (time on demand)
  WD.register('led', {
    label: 'LED', cat: 'Digital', hands: 0, weight: 2,
    prefixes: ['Disco', 'Photon', 'Glow', 'Ruby'],
    movements: ['Quartz (on demand)', 'Battery-conscious quartz'],
    variant(r) { return { metal: pick(r, ['wd-gold', 'wd-gold', 'wd-steel']) }; },
    render(m) {
      const v = m.v;
      const disp = segDisplay([[58, 87, 14, 26, 3.6], [76, 87, 14, 26, 3.6], [102, 87, 14, 26, 3.6], [120, 87, 14, 26, 3.6]], '#ff3b3b', 'rgba(255,59,59,.05)');
      let s = S.open() + PT.strapsSVG({ type: 'bracelet' }, 60, v.metal);
      s += `<rect x="36" y="46" width="132" height="116" rx="34" fill="#000" opacity=".35" filter="url(#wd-soft)"/>`;
      s += `<rect x="164" y="92" width="9" height="16" rx="3" fill="url(#${v.metal})"/>`;
      s += `<rect x="34" y="42" width="132" height="116" rx="34" fill="url(#${v.metal})"/><rect x="40" y="48" width="120" height="104" rx="29" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.2"/>`;
      s += `<text x="100" y="66" text-anchor="middle" class="wd-sans" font-size="4.6" font-weight="800" letter-spacing="1.2" fill="#000" fill-opacity=".55">WATCH·DASHBOARD</text>`;
      s += `<rect x="50" y="76" width="100" height="48" rx="14" fill="#160307"/><rect x="50" y="76" width="100" height="48" rx="14" fill="url(#wd-glass)" opacity=".35"/>`;
      s += `<text class="wd-led-hint wd-sans" x="100" y="103" text-anchor="middle" font-size="5" font-weight="700" letter-spacing="2" fill="#ff3b3b" fill-opacity=".35">PRESS</text>`;
      s += `<g class="wd-led-digits">${disp.ghost}<g filter="url(#wd-glow)">${disp.lit}<circle cx="96" cy="94" r="1.6" fill="#ff3b3b"/><circle cx="96" cy="106" r="1.6" fill="#ff3b3b"/></g></g>`;
      s += `<text x="100" y="140" text-anchor="middle" class="wd-sans" font-size="4" letter-spacing="1.4" fill="#000" fill-opacity=".5">TIME ON DEMAND</text>`;
      return {
        html: s + '</svg>',
        update(el, t, st, force) {
          const sec = Math.floor(t);
          if (!force && st.last === sec) return;
          st.last = sec;
          const tm = WD.split(t), hh = h12(tm.h);
          disp.set(el, (hh < 10 ? ' ' + hh : String(hh)) + pad(tm.m), st);
        },
      };
    },
  });

  // ------------------------------------------------------------------ smartwatch
  WD.register('smart', {
    label: 'Smartwatch', cat: 'Smart', hands: 0, weight: 5,
    prefixes: ['Halo', 'Sense', 'Pulse', 'Vitals', 'Aura', 'Synapse'],
    movements: ['Edge-AI quartz', 'Always-on OLED', 'Cloud-synced'],
    variant(r) {
      return { metal: pick(r, ['wd-black', 'wd-steel', 'wd-ti', 'wd-gold', 'wd-rose']), band: pick(r, ['#111827', '#f43f5e', '#f59e0b', '#10b981', '#6366f1', '#e5e7eb', '#0ea5e9', '#a855f7']), acc: pick(r, ['#f43f5e', '#22d3ee', '#a3e635', '#f59e0b', '#c084fc']), face: pick(r, ['big', 'rings', 'big']), h24: r() < 0.5, hr: rint(r, 58, 96), steps: rint(r, 1200, 18000), temp: rint(r, 4, 31), batt: rint(r, 19, 100), dow0: rint(r, 0, 6), dd0: rint(r, 1, 28) };
    },
    render(m) {
      const v = m.v;
      let s = S.open();
      for (const y of [-6, 140]) {
        s += `<rect x="66" y="${y}" width="68" height="66" rx="12" fill="${v.band}"/><rect x="66" y="${y}" width="68" height="66" fill="url(#wd-strap-shade)"/>`;
      }
      s += `<rect x="66" y="-6" width="68" height="212" fill="url(#wd-strap-fade)"/>` + [170, 182, 194].map((y) => `<circle cx="100" cy="${y}" r="2.2" fill="#000" fill-opacity=".45"/>`).join('');
      s += `<rect x="46" y="34" width="112" height="136" rx="32" fill="#000" opacity=".4" filter="url(#wd-soft)"/>`;
      s += `<rect x="153" y="64" width="9" height="20" rx="3.5" fill="url(#${v.metal})"/><path d="M155,67v14M157.5,67v14M160,67v14" stroke="#000" stroke-opacity=".3" stroke-width=".6"/><rect x="153" y="94" width="6" height="20" rx="2.5" fill="url(#${v.metal})"/>`;
      s += `<rect x="44" y="30" width="112" height="140" rx="31" fill="url(#${v.metal})"/><rect x="50" y="36" width="100" height="128" rx="26" fill="#000"/>`;
      if (v.face === 'rings') {
        const ring = (rr, col, f) => `<circle cx="78" cy="96" r="${rr}" fill="none" stroke="${col}" stroke-opacity=".2" stroke-width="5"/><circle cx="78" cy="96" r="${rr}" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${n2(2 * Math.PI * rr * f)} 999" transform="rotate(-90 78 96)"/>`;
        s += ring(17, '#f43f5e', 0.72) + ring(11, '#a3e635', 0.45) + ring(5, '#22d3ee', 0.9);
        s += `<text data-r="hh" x="126" y="94" text-anchor="middle" class="wd-sans" font-size="25" font-weight="700" fill="#fff">10</text><text data-r="mm" x="126" y="120" text-anchor="middle" class="wd-sans" font-size="25" font-weight="700" fill="${v.acc}">09</text>`;
        s += `<text data-r="date" x="100" y="58" text-anchor="middle" class="wd-sans" font-size="7.5" font-weight="700" fill="#9ca3af">THU 17</text>`;
        s += `<text x="100" y="146" text-anchor="middle" class="wd-sans" font-size="7" font-weight="600" fill="#e5e7eb"><tspan fill="#f43f5e">♥</tspan> <tspan data-r="hr">72</tspan> · ${v.temp}°</text>`;
      } else {
        s += `<text data-r="date" x="62" y="58" class="wd-sans" font-size="7.5" font-weight="700" fill="${v.acc}">THU 17</text>`;
        s += `<text x="138" y="58" text-anchor="end" class="wd-sans" font-size="7" font-weight="700" fill="${v.batt < 25 ? '#f87171' : '#4ade80'}">${v.batt}%</text>`;
        s += `<text data-r="time" x="100" y="104" text-anchor="middle" class="wd-sans" font-size="32" font-weight="700" letter-spacing="-1" fill="#fff">10:09</text>`;
        s += `<rect x="62" y="112" width="76" height="2.4" rx="1.2" fill="#fff" fill-opacity=".12"/><rect data-r="secbar" x="62" y="112" width="0" height="2.4" rx="1.2" fill="${v.acc}"/>`;
        s += `<g class="wd-sans" font-size="7.5" font-weight="700"><text x="62" y="134" fill="#f43f5e"><tspan class="wd-beat">♥</tspan> <tspan data-r="hr" fill="#e5e7eb">72</tspan></text><text x="138" y="134" text-anchor="end" fill="#fbbf24">☀ <tspan fill="#e5e7eb">${v.temp}°</tspan></text></g>`;
        s += `<text data-r="steps" x="100" y="150" text-anchor="middle" class="wd-sans" font-size="6.4" fill="#9ca3af">12,408 steps</text>`;
      }
      s += `<path d="M54,44 Q80,38 112,40 L58,96 Z" fill="#fff" opacity=".05"/>`;
      return {
        html: s + '</svg>',
        update(el, t, st, force) {
          const sec = Math.floor(t);
          if (!force && st.last === sec) return;
          st.last = sec;
          const tm = WD.split(t), hh = v.h24 ? pad(tm.h) : String(h12(tm.h));
          if (v.face === 'rings') {
            setText(txt(el, st, 'hh', '[data-r="hh"]'), hh);
            setText(txt(el, st, 'mm', '[data-r="mm"]'), pad(tm.m));
          } else {
            setText(txt(el, st, 'time', '[data-r="time"]'), hh + ':' + pad(tm.m));
            const bar = txt(el, st, 'bar', '[data-r="secbar"]');
            if (bar) bar.setAttribute('width', n2((76 * tm.s) / 59));
            if (st.steps == null) st.steps = v.steps;
            if (Math.random() < 0.35) st.steps += rint(Math.random, 1, 3);
            setText(txt(el, st, 'stp', '[data-r="steps"]'), fmt(st.steps) + ' steps');
          }
          if (st.hr == null) st.hr = v.hr;
          if (sec % 3 === 0) st.hr = Math.max(54, Math.min(128, st.hr + rint(Math.random, -2, 2)));
          setText(txt(el, st, 'hrEl', '[data-r="hr"]'), String(st.hr));
          setText(txt(el, st, 'date', '[data-r="date"]'), ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][(v.dow0 + tm.day) % 7] + ' ' + (((v.dd0 + tm.day - 1) % 28) + 1));
        },
      };
    },
  });

  // ------------------------------------------------------------------ nixie
  WD.register('nixie', {
    label: 'Nixie', cat: 'Digital', hands: 0, weight: 2.5,
    prefixes: ['Neon', 'Cathode', 'Valve', 'Filament'],
    movements: ['Vacuum-tube quartz', 'High-voltage serverless'],
    render() {
      const xs = [34, 70, 130, 166];
      let s = S.open() + `<rect x="8" y="138" width="184" height="34" rx="7" fill="#5a3416"/><rect x="8" y="138" width="184" height="6" rx="3" fill="#fff" opacity=".15"/>`;
      s += `<rect x="12" y="48" width="176" height="94" rx="12" fill="#0c0c0e"/>`;
      xs.forEach((x, i) => {
        s += `<rect x="${x - 16}" y="52" width="32" height="84" rx="15" fill="#140b06" stroke="#fff" stroke-opacity=".16" stroke-width="1"/>`;
        s += `<g class="wd-sans" font-size="48" font-weight="300" text-anchor="middle" fill="#7c2d12" fill-opacity=".14">` + '0123456789'.split('').map((d) => `<text x="${x}" y="112">${d}</text>`).join('') + '</g>';
        s += `<text data-n="${i}" x="${x}" y="112" text-anchor="middle" class="wd-sans" font-size="48" font-weight="300" fill="#ffb15c" filter="url(#wd-glow-strong)">0</text>`;
        s += `<rect x="${x - 15}" y="54" width="30" height="80" rx="14" fill="url(#wd-mesh)" opacity=".55"/><rect x="${x - 16}" y="52" width="32" height="84" rx="15" fill="url(#wd-tube)"/>`;
        s += `<rect x="${x - 12}" y="134" width="24" height="7" rx="2" fill="#2a2a2e"/>`;
      });
      s += `<g class="wd-blink" fill="#ff8a3d" filter="url(#wd-glow)"><circle cx="100" cy="84" r="3"/><circle cx="100" cy="106" r="3"/></g>`;
      s += `<text x="100" y="160" text-anchor="middle" class="wd-sans" font-size="5.4" font-weight="700" letter-spacing="2" fill="#f5d0a9" fill-opacity=".7">IN-14 · WATCH·DASHBOARD</text>`;
      return {
        html: s + '</svg>',
        update(el, t, st, force) {
          const tm = WD.split(t), str = pad(tm.h) + pad(tm.m);
          if (!force && st.last === str) return;
          st.last = str;
          if (!st.n) st.n = el.querySelectorAll('[data-n]');
          st.n.forEach((node, i) => setText(node, str[i]));
        },
      };
    },
  });

  // ------------------------------------------------------------------ flip clock
  WD.register('flip', {
    label: 'Flip', cat: 'Digital', hands: 0, weight: 2.5,
    prefixes: ['Splitflap', 'Departure', 'Ticker', 'Retro'],
    variant(r) { return { body: pick(r, ['#111111', '#f5f5f4', '#b91c1c', '#0f766e']), h24: r() < 0.4 }; },
    render(m) {
      const v = m.v;
      let s = S.open() + `<rect x="14" y="56" width="172" height="100" rx="18" fill="#000" opacity=".35" filter="url(#wd-soft)"/>`;
      s += `<rect x="28" y="150" width="14" height="10" rx="2" fill="#374151"/><rect x="158" y="150" width="14" height="10" rx="2" fill="#374151"/>`;
      s += `<rect x="12" y="50" width="176" height="102" rx="18" fill="${v.body}"/><rect x="12" y="50" width="176" height="102" rx="18" fill="url(#wd-dial-shade)"/>`;
      for (const [x, k] of [[20, 'a'], [102, 'b']]) {
        s += `<g data-card="${k}"><rect x="${x}" y="58" width="78" height="86" rx="9" fill="#1c1c1e"/><rect x="${x}" y="58" width="78" height="43" rx="9" fill="#fff" fill-opacity=".04"/>`;
        s += `<text data-f="${k}" x="${x + 39}" y="121" text-anchor="middle" class="wd-sans" font-size="58" font-weight="800" letter-spacing="-2" fill="#f5f5f5">00</text>`;
        s += `<rect x="${x}" y="100" width="78" height="2" fill="#000"/><rect x="${x - 2}" y="96" width="3" height="10" rx="1" fill="#52525b"/><rect x="${x + 77}" y="96" width="3" height="10" rx="1" fill="#52525b"/></g>`;
      }
      s += `<text data-r="ampm" x="27" y="139" class="wd-sans" font-size="6.4" font-weight="700" fill="#a1a1aa">PM</text>`;
      return {
        html: s + '</svg>',
        update(el, t, st, force) {
          const tm = WD.split(t), hh = v.h24 ? pad(tm.h) : pad(h12(tm.h)), mm = pad(tm.m);
          if (!force && st.h === hh && st.m === mm) return;
          const flip = (k, val) => {
            const node = el.querySelector(`[data-f="${k}"]`);
            if (node.textContent === val) return;
            node.textContent = val;
            if (!force) {
              const card = el.querySelector(`[data-card="${k}"]`);
              card.classList.remove('wd-flipping');
              void card.getBoundingClientRect();
              card.classList.add('wd-flipping');
            }
          };
          flip('a', hh); flip('b', mm);
          st.h = hh; st.m = mm;
          setText(el.querySelector('[data-r="ampm"]'), v.h24 ? '' : tm.h < 12 ? 'AM' : 'PM');
        },
      };
    },
  });

  // ------------------------------------------------------------------ binary
  WD.register('binary', {
    label: 'Binary', cat: 'Digital', hands: 0, weight: 2,
    prefixes: ['Bitwise', 'Boolean', 'Nibble', 'Byte'],
    movements: ['Base-2 quartz', 'Bit-perfect serverless'],
    variant(r) { return { col: pick(r, ['#22d3ee', '#f472b6', '#a3e635', '#fbbf24', '#c084fc', '#f87171']) }; },
    render(m) {
      const v = m.v, xs = [40, 62, 92, 114, 144, 166], bits = [2, 4, 3, 4, 3, 4], ys = [136, 114, 92, 70];
      let s = S.open() + `<rect x="18" y="34" width="168" height="140" rx="20" fill="#000" opacity=".35" filter="url(#wd-soft)"/><rect x="16" y="30" width="168" height="140" rx="20" fill="#0b1020" stroke="#fff" stroke-opacity=".1"/>`;
      s += `<text x="100" y="50" text-anchor="middle" class="wd-mono" font-size="6.4" letter-spacing="1.6" fill="#64748b">BINARY · BCD · 24H</text>`;
      xs.forEach((x, c) => {
        for (let b = 0; b < 4; b++) {
          if (b < bits[c]) s += `<circle data-b="${c}-${b}" cx="${x}" cy="${ys[b]}" r="7.6" fill="#1e293b"/>`;
        }
      });
      s += `<g class="wd-mono" font-size="7" fill="#64748b" text-anchor="middle">` + ['H', 'H', 'M', 'M', 'S', 'S'].map((l, i) => `<text x="${xs[i]}" y="158">${l}</text>`).join('') + '</g>';
      return {
        html: s + '</svg>',
        update(el, t, st, force) {
          const sec = Math.floor(t);
          if (!force && st.last === sec) return;
          st.last = sec;
          const tm = WD.split(t), digits = (pad(tm.h) + pad(tm.m) + pad(tm.s)).split('').map(Number);
          if (!st.nodes) { st.nodes = {}; el.querySelectorAll('[data-b]').forEach((n) => (st.nodes[n.getAttribute('data-b')] = n)); }
          digits.forEach((dg, c) => {
            for (let b = 0; b < bits[c]; b++) {
              const on = (dg >> b) & 1, node = st.nodes[c + '-' + b];
              node.setAttribute('fill', on ? v.col : '#1e293b');
              if (on) node.setAttribute('filter', 'url(#wd-glow)'); else node.removeAttribute('filter');
            }
          });
        },
      };
    },
  });

  // ------------------------------------------------------------------ word clock
  const WORD_ROWS = ['ITLISASAMPM', 'ACQUARTERDC', 'TWENTYFIVEX', 'HALFSTENFTO', 'PASTERUNINE', 'ONESIXTHREE', 'FOURFIVETWO', 'EIGHTELEVEN', 'SEVENTWELVE', 'TENSEOCLOCK'];
  const W = {
    IT: [0, 0, 2], IS: [0, 3, 2], AM: [0, 7, 2], PM: [0, 9, 2], A: [1, 0, 1], QUARTER: [1, 2, 7], TWENTY: [2, 0, 6], FIVE_M: [2, 6, 4], HALF: [3, 0, 4], TEN_M: [3, 5, 3], TO: [3, 9, 2], PAST: [4, 0, 4],
    H9: [4, 7, 4], H1: [5, 0, 3], H6: [5, 3, 3], H3: [5, 6, 5], H4: [6, 0, 4], H5: [6, 4, 4], H2: [6, 8, 3], H8: [7, 0, 5], H11: [7, 5, 6], H7: [8, 0, 5], H12: [8, 5, 6], H10: [9, 0, 3], OCLOCK: [9, 5, 6],
  };
  function wordsFor(h, mm) {
    const m5 = Math.floor(mm / 5) * 5, out = ['IT', 'IS'];
    let hr = h % 12 || 12;
    const add = { 0: ['OCLOCK'], 5: ['FIVE_M', 'PAST'], 10: ['TEN_M', 'PAST'], 15: ['A', 'QUARTER', 'PAST'], 20: ['TWENTY', 'PAST'], 25: ['TWENTY', 'FIVE_M', 'PAST'], 30: ['HALF', 'PAST'], 35: ['TWENTY', 'FIVE_M', 'TO'], 40: ['TWENTY', 'TO'], 45: ['A', 'QUARTER', 'TO'], 50: ['TEN_M', 'TO'], 55: ['FIVE_M', 'TO'] }[m5];
    if (m5 >= 35) hr = (hr % 12) + 1;
    out.push(...add, 'H' + hr, h < 12 ? 'AM' : 'PM');
    return out;
  }
  WD.register('word', {
    label: 'Word clock', cat: 'Smart', hands: 0, weight: 2,
    prefixes: ['Lexicon', 'Verbatim', 'Prose', 'Grammar'],
    movements: ['LLM-adjacent quartz', 'Natural-language quartz'],
    variant(r) { return { theme: pick(r, ['dark', 'dark', 'light', 'wood']) }; },
    render(m) {
      const th = { dark: ['#0a0a0a', '#262626', '#ffffff'], light: ['#f5f5f4', '#d6d3d1', '#111111'], wood: ['#5a3416', '#7a4a24', '#fff7d6'] }[m.v.theme];
      let s = S.open() + `<rect x="10" y="12" width="184" height="184" rx="16" fill="#000" opacity=".35" filter="url(#wd-soft)"/><rect x="8" y="8" width="184" height="184" rx="16" fill="${th[0]}"/>`;
      s += `<g class="wd-mono" font-size="10" font-weight="700" text-anchor="middle">`;
      WORD_ROWS.forEach((row, ri) => {
        row.split('').forEach((ch, ci) => { s += `<text data-w="${ri}-${ci}" x="${n2(22 + ci * 15.6)}" y="${n2(32 + ri * 16.2)}" fill="${th[1]}">${ch}</text>`; });
      });
      s += '</g>' + [[18, 18], [182, 18], [182, 182], [18, 182]].map(([x, y], i) => `<circle data-dot="${i}" cx="${x}" cy="${y}" r="2.4" fill="${th[1]}"/>`).join('');
      return {
        html: s + '</svg>',
        update(el, t, st, force) {
          const tm = WD.split(t), key = tm.h + ':' + tm.m;
          if (!force && st.last === key) return;
          st.last = key;
          if (!st.cells) { st.cells = {}; el.querySelectorAll('[data-w]').forEach((n) => (st.cells[n.getAttribute('data-w')] = n)); }
          const lit = new Set();
          for (const w of wordsFor(tm.h, tm.m)) { const [r, c, l] = W[w]; for (let k = 0; k < l; k++) lit.add(r + '-' + (c + k)); }
          for (const id in st.cells) {
            const on = lit.has(id);
            st.cells[id].setAttribute('fill', on ? th[2] : th[1]);
            if (on && m.v.theme !== 'light') st.cells[id].setAttribute('filter', 'url(#wd-glow)'); else st.cells[id].removeAttribute('filter');
          }
          el.querySelectorAll('[data-dot]').forEach((d, i) => d.setAttribute('fill', i < tm.m % 5 ? th[2] : th[1]));
        },
      };
    },
  });

  // ------------------------------------------------------------------ terminal
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAY3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  WD.register('terminal', {
    label: 'Terminal', cat: 'Digital', hands: 0, weight: 1.5,
    prefixes: ['Shell', 'Daemon', 'Cron', 'Kernel'],
    movements: ['POSIX-compliant', 'Containerised quartz', 'Bash-native'],
    variant(r) { return { base: 1546300800 + Math.floor(r() * 400000000), host: pick(r, ['watch-01', 'tick-prod', 'ntp-ish', 'dial-edge-7']) }; },
    render(m) {
      const v = m.v;
      let s = S.open() + `<rect x="10" y="34" width="184" height="140" rx="10" fill="#000" opacity=".35" filter="url(#wd-soft)"/>`;
      s += `<rect x="8" y="30" width="184" height="140" rx="10" fill="#0b1020" stroke="#94a3b8" stroke-opacity=".25"/><path d="M8,40a10,10 0 0,1 10,-10h164a10,10 0 0,1 10,10v6h-184Z" fill="#1e293b"/>`;
      s += `<circle cx="20" cy="38" r="3" fill="#ef4444"/><circle cx="30" cy="38" r="3" fill="#f59e0b"/><circle cx="40" cy="38" r="3" fill="#22c55e"/><text x="110" y="40.5" text-anchor="middle" class="wd-mono" font-size="5.6" fill="#94a3b8">${esc(v.host)} — zsh</text>`;
      s += `<g class="wd-mono" font-size="8" fill="#e2e8f0"><text x="16" y="64"><tspan fill="#4ade80">$</tspan> date</text><text data-r="out" x="16" y="80">Thu Jan 01 00:00:00 UTC 1970</text>`;
      s += `<text x="16" y="100"><tspan fill="#4ade80">$</tspan> whoami</text><text x="16" y="116" fill="#c084fc">watch-dashboard</text><text x="16" y="136"><tspan fill="#4ade80">$</tspan> <tspan class="wd-blink">▌</tspan></text></g>`;
      return {
        html: s + '</svg>',
        update(el, t, st, force) {
          const sec = Math.floor(t);
          if (!force && st.last === sec) return;
          st.last = sec;
          const d = new Date((v.base + sec) * 1000);
          setText(txt(el, st, 'out', '[data-r="out"]'), `${DAY3[d.getUTCDay()]} ${MON[d.getUTCMonth()]} ${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())} UTC ${d.getUTCFullYear()}`);
        },
      };
    },
  });

  // ------------------------------------------------------------------ unix epoch
  WD.register('unix', {
    label: 'Epoch', cat: 'Digital', hands: 0, weight: 1.5,
    prefixes: ['Epoch', 'Timestamp', 'Integer', 'Since'],
    movements: ['32-bit-safe quartz', 'Monotonic (mostly)'],
    variant(r) { return { base: 1600000000 + Math.floor(r() * 300000000) }; },
    render(m) {
      let s = S.open() + `<rect x="12" y="56" width="180" height="96" rx="16" fill="#000" opacity=".35" filter="url(#wd-soft)"/><rect x="10" y="52" width="180" height="96" rx="16" fill="#0b1020" stroke="url(#wd-slop)" stroke-width="1.6"/>`;
      s += `<text x="100" y="76" text-anchor="middle" class="wd-mono" font-size="6.6" letter-spacing="2" fill="#94a3b8">UNIX TIME</text>`;
      s += `<text data-r="n" x="100" y="108" text-anchor="middle" class="wd-mono" font-size="20" font-weight="700" fill="url(#wd-slop)">0000000000</text>`;
      s += `<text x="100" y="128" text-anchor="middle" class="wd-mono" font-size="6" fill="#64748b">seconds since 1970-01-01</text>`;
      return {
        html: s + '</svg>',
        update(el, t, st, force) {
          const sec = Math.floor(t);
          if (!force && st.last === sec) return;
          st.last = sec;
          setText(txt(el, st, 'n', '[data-r="n"]'), String(m.v.base + sec));
        },
      };
    },
  });

  // ------------------------------------------------------------------ roman digital
  function roman(n) {
    if (n === 0) return 'N';
    const map = [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    let s = '';
    for (const [v, sym] of map) while (n >= v) { s += sym; n -= v; }
    return s;
  }
  WD.register('roman', {
    label: 'Roman digital', cat: 'Digital', hands: 0, weight: 1.5,
    prefixes: ['Imperium', 'Senatus', 'Forum', 'Augustus'],
    movements: ['Classical quartz', 'Latin-native'],
    render() {
      let s = S.open() + `<rect x="12" y="44" width="180" height="116" rx="12" fill="#000" opacity=".35" filter="url(#wd-soft)"/><rect x="10" y="40" width="180" height="116" rx="12" fill="#f4f1ea" stroke="url(#wd-gold)" stroke-width="4"/>`;
      s += `<text data-r="ap" x="100" y="66" text-anchor="middle" class="wd-geo" font-size="7" letter-spacing="3" fill="#7c6a46">ANTE MERIDIEM</text>`;
      s += `<text data-r="hm" x="100" y="104" text-anchor="middle" class="wd-geo" font-size="19" font-weight="700" fill="#2b2216">XII:N</text>`;
      s += `<text data-r="s" x="100" y="128" text-anchor="middle" class="wd-geo" font-size="9" fill="#7c6a46">N</text>`;
      s += `<text x="100" y="146" text-anchor="middle" class="wd-geo" font-size="5" letter-spacing="2" fill="#a8977a">TEMPUS · WATCH·DASHBOARD</text>`;
      return {
        html: s + '</svg>',
        update(el, t, st, force) {
          const sec = Math.floor(t);
          if (!force && st.last === sec) return;
          st.last = sec;
          const tm = WD.split(t);
          setText(txt(el, st, 'hm', '[data-r="hm"]'), roman(h12(tm.h)) + ':' + roman(tm.m));
          setText(txt(el, st, 's', '[data-r="s"]'), roman(tm.s));
          setText(txt(el, st, 'ap', '[data-r="ap"]'), tm.h < 12 ? 'ANTE MERIDIEM' : 'POST MERIDIEM');
        },
      };
    },
  });

  // ------------------------------------------------------------------ hex colour clock
  WD.register('hex', {
    label: 'Hex colour', cat: 'Digital', hands: 0, weight: 1.5,
    prefixes: ['Chroma', 'Swatch-adjacent', 'Pantone-ish', 'Hue'],
    movements: ['RGB quartz', 'Colour-managed quartz'],
    render() {
      let s = S.open() + `<rect x="16" y="20" width="172" height="172" rx="30" fill="#000" opacity=".35" filter="url(#wd-soft)"/><rect data-r="bg" x="14" y="14" width="172" height="172" rx="30" fill="#000000"/><rect x="14" y="14" width="172" height="172" rx="30" fill="url(#wd-dial-shade)"/>`;
      s += `<text x="100" y="74" text-anchor="middle" class="wd-mono" font-size="7" letter-spacing="2.4" fill="#fff" fill-opacity=".7">HEX TIME</text>`;
      s += `<text data-r="hex" x="100" y="110" text-anchor="middle" class="wd-mono" font-size="25" font-weight="700" fill="#fff">#000000</text>`;
      s += `<text x="100" y="134" text-anchor="middle" class="wd-mono" font-size="6" fill="#fff" fill-opacity=".6">sRGB · perceptually live</text>`;
      return {
        html: s + '</svg>',
        update(el, t, st, force) {
          const sec = Math.floor(t);
          if (!force && st.last === sec) return;
          st.last = sec;
          const tm = WD.split(t), hex = '#' + pad(tm.h) + pad(tm.m) + pad(tm.s);
          txt(el, st, 'bg', '[data-r="bg"]').setAttribute('fill', hex);
          setText(txt(el, st, 'hx', '[data-r="hex"]'), hex);
        },
      };
    },
  });

  // ------------------------------------------------------------------ progress
  WD.register('progress', {
    label: 'Progress', cat: 'Smart', hands: 0, weight: 1.5,
    prefixes: ['Velocity', 'Burndown', 'Roadmap', 'Milestone'],
    movements: ['Agile quartz', 'OKR-driven'],
    variant(r) { return { yr: r() * 0.9 }; },
    render(m) {
      let s = S.open() + `<rect x="12" y="38" width="180" height="132" rx="16" fill="#000" opacity=".35" filter="url(#wd-soft)"/><rect x="10" y="34" width="180" height="132" rx="16" fill="#0b1020" stroke="#fff" stroke-opacity=".1"/>`;
      s += `<text x="24" y="56" class="wd-mono" font-size="6.4" letter-spacing="1.6" fill="#94a3b8">TODAY IS</text>`;
      s += `<text data-r="pct" x="24" y="86" class="wd-sans" font-size="25" font-weight="800" fill="#f8fafc">0.000%</text><text x="176" y="86" text-anchor="end" class="wd-sans" font-size="7" fill="#94a3b8">complete</text>`;
      s += `<rect x="24" y="96" width="152" height="8" rx="4" fill="#1e293b"/><rect data-r="bar" x="24" y="96" width="0" height="8" rx="4" fill="url(#wd-slop)"/>`;
      for (const [y, lab, key] of [[124, 'Week', 'wk'], [144, 'Year', 'yr']]) {
        s += `<text x="24" y="${y + 2}" class="wd-sans" font-size="7" fill="#cbd5e1">${lab}</text><rect x="52" y="${y - 3}" width="100" height="5" rx="2.5" fill="#1e293b"/><rect data-r="${key}b" x="52" y="${y - 3}" width="0" height="5" rx="2.5" fill="#a855f7"/><text data-r="${key}" x="176" y="${y + 2}" text-anchor="end" class="wd-mono" font-size="6.6" fill="#cbd5e1">0%</text>`;
      }
      return {
        html: s + '</svg>',
        update(el, t, st, force) {
          const sec = Math.floor(t);
          if (!force && st.last === sec) return;
          st.last = sec;
          const day = mod(t, 86400) / 86400, wk = mod(t, 604800) / 604800, yr = mod(m.v.yr + t / 31557600, 1);
          setText(txt(el, st, 'p', '[data-r="pct"]'), (day * 100).toFixed(3) + '%');
          txt(el, st, 'b', '[data-r="bar"]').setAttribute('width', n2(152 * day));
          txt(el, st, 'wb', '[data-r="wkb"]').setAttribute('width', n2(100 * wk));
          txt(el, st, 'yb', '[data-r="yrb"]').setAttribute('width', n2(100 * yr));
          setText(txt(el, st, 'w', '[data-r="wk"]'), Math.floor(wk * 100) + '%');
          setText(txt(el, st, 'y', '[data-r="yr"]'), Math.floor(yr * 100) + '%');
        },
      };
    },
  });

  // ------------------------------------------------------------------ emoji
  const NUMW = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  WD.register('emoji', {
    label: 'Emoji', cat: 'Smart', hands: 0, weight: 1.5,
    prefixes: ['Vibe', 'Mood', 'Sticker', 'Reaction'],
    movements: ['Unicode 6.0 quartz', 'Emoji-native'],
    render() {
      let s = S.open() + `<circle cx="100" cy="94" r="74" fill="url(#wd-slop)" opacity=".18"/><circle cx="100" cy="94" r="74" fill="none" stroke="url(#wd-slop)" stroke-opacity=".5" stroke-width="1.2"/>`;
      s += `<text data-r="e" x="100" y="126" text-anchor="middle" font-size="88">🕐</text>`;
      s += `<text data-r="cap" x="100" y="186" text-anchor="middle" class="wd-serif" font-style="italic" font-size="14" fill="#e2e8f0">about one o’clock</text>`;
      return {
        html: s + '</svg>',
        update(el, t, st, force) {
          const tm = WD.split(t);
          let h = tm.h % 12 || 12, half = false;
          if (tm.m >= 45) h = (h % 12) + 1; else if (tm.m >= 15) half = true;
          const key = h + (half ? 'h' : '');
          if (!force && st.last === key) return;
          st.last = key;
          setText(txt(el, st, 'e', '[data-r="e"]'), String.fromCodePoint((half ? 0x1f55c : 0x1f550) + h - 1));
          setText(txt(el, st, 'c', '[data-r="cap"]'), half ? `about half past ${NUMW[h]}` : `about ${NUMW[h]} o’clock`);
        },
      };
    },
  });

  // ------------------------------------------------------------------ tally (chalkboard)
  WD.register('tally', {
    label: 'Tally', cat: 'Experimental', hands: 0, weight: 1,
    prefixes: ['Chalk', 'Tally', 'Abacus', 'Ledger'],
    movements: ['Hand-counted', 'Artisanal quartz'],
    render(m) {
      const r = rngFor(m.id, 9);
      let s = S.open() + `<rect x="10" y="28" width="184" height="148" rx="10" fill="#000" opacity=".35" filter="url(#wd-soft)"/><rect x="8" y="24" width="184" height="148" rx="10" fill="#1f3b2d" stroke="#7c4a1e" stroke-width="7"/><rect x="12" y="28" width="176" height="140" fill="url(#wd-chalk)"/>`;
      s += `<g class="wd-serif" font-style="italic" font-size="10" fill="#e5e7eb" fill-opacity=".85"><text x="20" y="56">hrs</text><text x="20" y="100">min</text><text x="20" y="150">sec</text></g>`;
      let marks = '';
      for (let i = 0; i < 12; i++) {
        const g = Math.floor(i / 5), k = i % 5, x0 = 50 + g * 46 + k * 8;
        if (k === 4) marks += `<path data-h="${i}" d="M${x0 - 36},${n2(60 + r() * 2)}L${x0 + 2},${n2(40 + r() * 2)}" />`;
        else marks += `<path data-h="${i}" d="M${n2(x0 + r() * 1.5)},38Q${n2(x0 + 2 + r() * 2)},50 ${n2(x0 + r() * 1.5)},${n2(62 + r() * 2)}"/>`;
      }
      s += `<g fill="none" stroke="#f1f5f9" stroke-width="2.4" stroke-linecap="round">${marks}</g>`;
      let dots = '';
      for (let i = 0; i < 60; i++) dots += `<circle data-mi="${i}" cx="${50 + (i % 15) * 9}" cy="${84 + Math.floor(i / 15) * 9}" r="2.6" fill="#f1f5f9" fill-opacity=".1"/>`;
      s += dots + `<rect x="50" y="146" width="128" height="3" rx="1.5" fill="#f1f5f9" fill-opacity=".08"/><rect data-r="sec" x="50" y="146" width="0" height="3" rx="1.5" fill="#f1f5f9" fill-opacity=".85"/>`;
      return {
        html: s + '</svg>',
        update(el, t, st, force) {
          const sec = Math.floor(t);
          if (!force && st.last === sec) return;
          st.last = sec;
          const tm = WD.split(t), hh = tm.h % 12 || 12;
          txt(el, st, 'sb', '[data-r="sec"]').setAttribute('width', n2((128 * tm.s) / 59));
          if (force || st.min !== tm.m) {
            st.min = tm.m;
            if (!st.mi) st.mi = el.querySelectorAll('[data-mi]');
            st.mi.forEach((d, i) => d.setAttribute('fill-opacity', i < tm.m ? '.9' : '.1'));
            if (!st.hm) st.hm = el.querySelectorAll('[data-h]');
            st.hm.forEach((d, i) => d.setAttribute('stroke-opacity', i < hh ? '1' : '0'));
          }
        },
      };
    },
  });

  // ------------------------------------------------------------------ verbose text
  const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const words = (n) => (n < 20 ? ONES[n] : n === 20 ? 'twenty' : 'twenty-' + ONES[n - 20]);
  function sentence(h, mm) {
    const part = (hh) => (hh < 5 ? 'at night' : hh < 12 ? 'in the morning' : hh < 17 ? 'in the afternoon' : hh < 21 ? 'in the evening' : 'at night');
    const nm = (hh) => NUMW[hh % 12 || 12];
    if (mm === 0) return `It is exactly ${nm(h)} o’clock ${part(h)}.`;
    if (mm === 15) return `It is a quarter past ${nm(h)} ${part(h)}.`;
    if (mm === 30) return `It is half past ${nm(h)} ${part(h)}.`;
    if (mm === 45) return `It is a quarter to ${nm(h + 1)} ${part((h + 1) % 24)}.`;
    if (mm < 30) return `It is ${words(mm)} minute${mm === 1 ? '' : 's'} past ${nm(h)} ${part(h)}.`;
    return `It is ${words(60 - mm)} minute${60 - mm === 1 ? '' : 's'} to ${nm(h + 1)} ${part((h + 1) % 24)}.`;
  }
  function wrap(text, max) {
    const out = [];
    let line = '';
    for (const w of text.split(' ')) {
      if ((line + ' ' + w).trim().length > max && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim();
    }
    if (line) out.push(line);
    return out;
  }
  WD.register('text', {
    label: 'Prose', cat: 'Smart', hands: 0, weight: 1.5,
    prefixes: ['Narrative', 'Storyline', 'Essay', 'Memo'],
    movements: ['Large-language quartz', 'Copywriter-grade'],
    render() {
      let s = S.open() + `<rect x="18" y="28" width="168" height="152" rx="10" fill="#000" opacity=".35" filter="url(#wd-soft)"/><rect x="14" y="22" width="172" height="156" rx="10" fill="#f7f2e7"/>`;
      s += `<text x="100" y="44" text-anchor="middle" class="wd-sans" font-size="5.6" font-weight="700" letter-spacing="1.8" fill="#9a8f7a">THE TIME, IN WORDS</text>`;
      s += `<g data-r="lines" class="wd-serif" font-style="italic" font-size="15" fill="#1f2937" text-anchor="middle"></g>`;
      s += `<text x="100" y="168" text-anchor="middle" class="wd-sans" font-size="5" letter-spacing="1.2" fill="#b5aa93">✨ GENERATED IN REAL TIME</text>`;
      return {
        html: s + '</svg>',
        update(el, t, st, force) {
          const tm = WD.split(t), key = tm.h + ':' + tm.m;
          if (!force && st.last === key) return;
          st.last = key;
          const lines = wrap(sentence(tm.h, tm.m), 17);
          const y0 = 104 - ((lines.length - 1) * 19) / 2;
          txt(el, st, 'g', '[data-r="lines"]').innerHTML = lines.map((l, i) => `<text x="100" y="${n2(y0 + i * 19)}">${esc(l)}</text>`).join('');
        },
      };
    },
  });

  // ------------------------------------------------------------------ morse
  const MORSE = ['-----', '.----', '..---', '...--', '....-', '.....', '-....', '--...', '---..', '----.'];
  WD.register('morse', {
    label: 'Morse', cat: 'Experimental', hands: 0, weight: 1,
    prefixes: ['Telegraph', 'Signal', 'Semaphore', 'Dispatch'],
    movements: ['Telegraph-grade quartz', 'Analog-to-dot'],
    render() {
      let s = S.open() + `<rect x="12" y="44" width="180" height="120" rx="14" fill="#000" opacity=".35" filter="url(#wd-soft)"/><rect x="10" y="40" width="180" height="120" rx="14" fill="#1c1917" stroke="#fbbf24" stroke-opacity=".3"/>`;
      s += `<circle cx="174" cy="54" r="3" fill="#fbbf24" class="wd-blink" filter="url(#wd-glow)"/><text x="24" y="58" class="wd-mono" font-size="6.4" letter-spacing="1.6" fill="#a8a29e">MORSE · HH / MM</text>`;
      s += `<g data-r="rows" fill="#fbbf24"></g>`;
      return {
        html: s + '</svg>',
        update(el, t, st, force) {
          const tm = WD.split(t), key = tm.h + ':' + tm.m;
          if (!force && st.last === key) return;
          st.last = key;
          let out = '';
          [[pad(tm.h), 96], [pad(tm.m), 132]].forEach(([str, y]) => {
            let x = 28;
            for (const ch of str) {
              for (const sym of MORSE[+ch]) {
                if (sym === '.') { out += `<circle cx="${x + 3}" cy="${y}" r="3.2"/>`; x += 6 + 3.6; } else { out += `<rect x="${x}" y="${y - 3.2}" width="12" height="6.4" rx="3.2"/>`; x += 12 + 3.6; }
              }
              x += 9;
            }
          });
          txt(el, st, 'r', '[data-r="rows"]').innerHTML = out;
        },
      };
    },
  });

  // ------------------------------------------------------------------ barcode
  const LCODE = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
  WD.register('barcode', {
    label: 'Barcode', cat: 'Digital', hands: 0, weight: 1,
    prefixes: ['Scan', 'Checkout', 'Inventory', 'SKU'],
    movements: ['Machine-readable quartz', 'Retail-grade'],
    render() {
      let s = S.open() + `<rect x="16" y="50" width="172" height="108" rx="8" fill="#000" opacity=".35" filter="url(#wd-soft)"/><rect x="14" y="46" width="172" height="108" rx="8" fill="#ffffff"/>`;
      s += `<text x="100" y="60" text-anchor="middle" class="wd-mono" font-size="5.4" letter-spacing="1.6" fill="#6b7280">TIME · EAN-ISH · LIVE</text>`;
      s += `<path data-r="bars" fill="#111"/><text data-r="num" x="100" y="146" text-anchor="middle" class="wd-mono" font-size="9" font-weight="700" letter-spacing="3" fill="#111">00 00 00</text>`;
      return {
        html: s + '</svg>',
        update(el, t, st, force) {
          const sec = Math.floor(t);
          if (!force && st.last === sec) return;
          st.last = sec;
          const tm = WD.split(t), dg = pad(tm.h) + pad(tm.m) + pad(tm.s);
          const bits = '101' + dg.slice(0, 3).split('').map((c) => LCODE[+c]).join('') + '01010' + dg.slice(3).split('').map((c) => LCODE[+c].replace(/./g, (b) => (b === '1' ? '0' : '1'))).join('') + '101';
          let d = '';
          const mw = 2.8, x0 = 100 - (bits.length * mw) / 2;
          for (let i = 0; i < bits.length; i++) {
            if (bits[i] !== '1') continue;
            const guard = i < 3 || i >= bits.length - 3 || (i >= 24 && i < 29);
            d += `M${n2(x0 + i * mw)},66h${mw}v${guard ? 68 : 62}h-${mw}Z`;
          }
          txt(el, st, 'b', '[data-r="bars"]').setAttribute('d', d);
          setText(txt(el, st, 'n', '[data-r="num"]'), dg.slice(0, 2) + ' ' + dg.slice(2, 4) + ' ' + dg.slice(4));
        },
      };
    },
  });

  // ------------------------------------------------------------------ countdown
  WD.register('countdown', {
    label: 'Countdown', cat: 'Smart', hands: 0, weight: 1.5,
    prefixes: ['T-Minus', 'Deadline', 'Launchpad', 'Runway'],
    movements: ['Calendar-aware quartz', 'Meeting-driven'],
    variant(r) { return { ev: pick(r, ['NEXT STANDUP IN', 'Q4 PLANNING IN', 'LUNCH IN', 'THE WEEKEND IN', 'LAUNCH IN', 'NEXT ALL-HANDS IN', 'CODE FREEZE IN', 'THE OFFSITE IN']), per: pick(r, [3600, 7200, 14400, 28800, 86400]) }; },
    render(m) {
      const v = m.v;
      let s = S.open() + `<rect x="12" y="50" width="180" height="108" rx="16" fill="#000" opacity=".35" filter="url(#wd-soft)"/><rect x="10" y="46" width="180" height="108" rx="16" fill="#0b1020" stroke="#a855f7" stroke-opacity=".55"/>`;
      s += `<text x="100" y="72" text-anchor="middle" class="wd-mono" font-size="6.6" letter-spacing="1.4" fill="#c4b5fd">${esc(v.ev)}</text>`;
      s += `<text data-r="t" x="100" y="108" text-anchor="middle" class="wd-mono" font-size="24" font-weight="700" fill="#f8fafc">00:00:00</text>`;
      s += `<rect x="26" y="122" width="148" height="4" rx="2" fill="#1e293b"/><rect data-r="bar" x="26" y="122" width="148" height="4" rx="2" fill="url(#wd-slop)"/>`;
      s += `<text x="100" y="142" text-anchor="middle" class="wd-sans" font-size="5.6" fill="#64748b">✨ synced across all perspectives</text>`;
      return {
        html: s + '</svg>',
        update(el, t, st, force) {
          const sec = Math.floor(t);
          if (!force && st.last === sec) return;
          st.last = sec;
          const left = v.per - mod(sec, v.per);
          setText(txt(el, st, 't', '[data-r="t"]'), pad(Math.floor(left / 3600)) + ':' + pad(Math.floor((left % 3600) / 60)) + ':' + pad(left % 60));
          txt(el, st, 'b', '[data-r="bar"]').setAttribute('width', n2((148 * left) / v.per));
        },
      };
    },
  });

  // ------------------------------------------------------------------ hourglass
  WD.register('hourglass', {
    label: 'Hourglass', cat: 'Heritage', hands: 0, weight: 1.5,
    prefixes: ['Dune', 'Sahara', 'Grain', 'Ebb'],
    movements: ['Gravity-fed', 'Sand-based (analog-native)'],
    variant(r) { return { per: pick(r, [60, 120, 300, 600]), sand: pick(r, ['#e9c46a', '#f4a261', '#f0abfc', '#93c5fd']) }; },
    render(m, c) {
      const v = m.v, id = c.u;
      const top = 'M71,46C73,74 95,86 97,98L103,98C105,86 127,74 129,46Z', bot = 'M72,166C80,140 95,128 100,126C105,128 120,140 128,166Z';
      const bulb = 'M68,32C68,72 96,86 96,100C96,114 68,128 68,168L132,168C132,128 104,114 104,100C104,86 132,72 132,32Z';
      const prog = WD.util.mod(c.t, v.per) / v.per;
      let s = S.open() + `<defs><clipPath id="${id}-g"><path d="${bulb}"/></clipPath></defs>`;
      s += `<ellipse cx="102" cy="184" rx="58" ry="6" fill="#000" opacity=".35" filter="url(#wd-soft)"/>`;
      s += `<rect x="54" y="32" width="7" height="136" rx="3" fill="#7a4a24"/><rect x="139" y="32" width="7" height="136" rx="3" fill="#7a4a24"/>`;
      s += `<g clip-path="url(#${id}-g)"><path d="${top}" fill="${v.sand}" data-p="${v.per}" data-kf="drain" style="transform-box:view-box;transform-origin:100px 98px;transform:scaleY(${n2(1 - prog * 0.98)})"/>`;
      s += `<path d="${bot}" fill="${v.sand}" data-p="${v.per}" data-kf="fill" style="transform-box:view-box;transform-origin:100px 166px;transform:scaleY(${n2(0.02 + prog * 0.98)})"/>`;
      s += `<line x1="100" y1="98" x2="100" y2="166" stroke="${v.sand}" stroke-width="1.4" stroke-dasharray="2 2" class="wd-stream"/></g>`;
      s += `<path d="${bulb}" fill="#fff" fill-opacity=".07" stroke="#fff" stroke-opacity=".4" stroke-width="1.4"/><path d="M74,40C76,64 88,78 92,86" stroke="#fff" stroke-opacity=".35" stroke-width="2" fill="none" stroke-linecap="round"/>`;
      s += `<rect x="48" y="22" width="104" height="12" rx="4" fill="#5a3416"/><rect x="48" y="166" width="104" height="12" rx="4" fill="#5a3416"/><rect x="48" y="22" width="104" height="3" rx="1.5" fill="#fff" opacity=".15"/>`;
      return { html: s + '</svg>' };
    },
  });

  // ------------------------------------------------------------------ candle clock
  WD.register('candle', {
    label: 'Candle', cat: 'Heritage', hands: 0, weight: 1,
    prefixes: ['Ember', 'Wick', 'Vesper', 'Beeswax'],
    movements: ['Combustion-based', 'Paraffin quartz'],
    render(m, c) {
      const prog = WD.util.mod(c.t, 43200) / 43200, H0 = 132, drop = n2(H0 * 0.98);
      let s = S.open() + `<rect x="48" y="16" width="104" height="172" rx="12" fill="#3b2a1a"/><rect x="48" y="16" width="104" height="172" rx="12" fill="url(#wd-dial-shade)"/>`;
      s += `<rect x="60" y="40" width="20" height="138" rx="3" fill="url(#wd-gold)" opacity=".9"/>`;
      let marks = '';
      for (let i = 0; i <= 12; i++) {
        const y = n2(44 + (i * H0) / 12);
        marks += `<path d="M62,${y}h${i % 3 === 0 ? 14 : 9}" stroke="#4a3410" stroke-width="1"/>`;
        if (i > 0 && i < 12) marks += `<text x="66" y="${n2(+y + 5.2)}" class="wd-geo" font-size="4.6" fill="#4a3410">${WD.parts.ROMAN[i - 1]}</text>`;
      }
      s += marks;
      s += `<circle cx="104" cy="42" r="34" fill="url(#wd-halo)" opacity=".6"/>`;
      s += `<rect x="92" y="44" width="24" height="${H0}" rx="3" fill="#f8f1e0" data-p="43200" data-kf="drain" style="transform-box:view-box;transform-origin:104px 176px;transform:scaleY(${n2(1 - prog * 0.98)})"/>`;
      s += `<rect x="92" y="44" width="7" height="${H0}" fill="#fff" opacity=".5" data-p="43200" data-kf="drain" style="transform-box:view-box;transform-origin:104px 176px;transform:scaleY(${n2(1 - prog * 0.98)})"/>`;
      s += `<g data-p="43200" data-kf="sink" data-dist="${drop}" style="transform-box:view-box;transform:translateY(${n2(prog * drop)}px)">`;
      s += `<line x1="104" y1="37" x2="104" y2="45" stroke="#1f1a17" stroke-width="1.4"/><path class="wd-flicker" d="M104,18C110,26 112,32 108,38C106,41 102,41 100,38C96,32 98,26 104,18Z" fill="url(#wd-flame)"/></g>`;
      s += `<ellipse cx="104" cy="178" rx="24" ry="5" fill="url(#wd-gold)"/>`;
      return { html: s + '</svg>' };
    },
  });
})();
