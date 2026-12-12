/*!
 * watch-dashboard — studio photography (JPG/WebP) + standalone SVG clocks with live overlaid hands
 */
(function () {
  'use strict';
  const WD = window.WD;
  const { n2 } = WD.util;
  const H = WD.hands;

  const PHOTOS = {
    studio: { label: 'Studio flagship', cat: 'Studio', file: 'studio-shot.jpg', w: 1200, h: 750, cx: 600, cy: 375, r: 189, cover: true, prefixes: ['Meridian Flagship', 'Signature'], hands: { style: 'lume', color: '#e8edf3', lume: '#f1f6ff', sec: '#ef4444', secStyle: 'tip', hw: 0.085, mw: 0.062, ml: 0.84, tick: true } },
    guilloche: { label: 'Guilloché', cat: 'Studio', file: 'guilloche.webp', w: 640, h: 640, cx: 320, cy: 320, r: 232, sub: [320, 416, 46], prefixes: ['Salon', 'Atelier', 'Rosé'], hands: { style: 'spade', color: '#1e3a8a', hw: 0.1, mw: 0.075, hl: 0.5, ml: 0.78 } },
    pocketPhoto: { label: 'Pocket (studio)', cat: 'Heritage', file: 'pocket-watch.webp', w: 600, h: 750, cx: 300, cy: 450, r: 191, sub: [300, 558.75, 37.5], prefixes: ['Conductor', 'Waistcoat'], hands: { style: 'spade', color: '#1e3a8a', hw: 0.1, mw: 0.075, hl: 0.5, ml: 0.78 } },
    sundialPhoto: { label: 'Garden sundial', cat: 'Heritage', file: 'sundial.jpg', w: 800, h: 800, cx: 400, cy: 400, r: 266, cover: true, shadow: true, hands: 0, prefixes: ['Gnomon', 'Helios'], movements: ['Solar (zero-config)', 'Weather-dependent'] },
    tower: { label: 'Clock tower', cat: 'Heritage', file: 'clock-tower.jpg', w: 600, h: 800, cx: 300, cy: 346.67, r: 61.3, cover: true, prefixes: ['Civic', 'Municipal', 'Belfry'], movements: ['Municipal quartz', 'Bell-synchronised'], hands: { style: 'spade', color: '#1f160c', hw: 0.13, mw: 0.1 } },
    meteorite: { label: 'Meteorite', cat: 'Studio', file: 'meteorite.webp', w: 640, h: 640, cx: 320, cy: 320, r: 190, prefixes: ['Gibbous', 'Impact', 'Asteroid'], hands: { style: 'lume', color: '#d1d5db', lume: '#ff8a1f', sec: '#ff8a1f', secStyle: 'tip', hw: 0.09, mw: 0.065, tick: true } },
    malachite: { label: 'Malachite', cat: 'Studio', file: 'malachite-marble.jpg', w: 800, h: 800, cx: 400, cy: 400, r: 170, rot: -22, cover: true, prefixes: ['Verdant', 'Jade-adjacent'], hands: { style: 'dauphine', color: '#f6d77a', fill2: '#c9a646', hw: 0.09, mw: 0.07 } },
    wallWood: { label: 'Wall clock', cat: 'Heritage', file: 'wall-clock.webp', w: 640, h: 640, cx: 320, cy: 320, r: 230, prefixes: ['Farmhouse', 'Pantry'], hands: { style: 'spade', color: '#161310', sec: '#b91c1c', hw: 0.09, mw: 0.07, tick: true } },
    alarm: { label: 'Alarm clock', cat: 'Heritage', file: 'alarm-clock.svg', w: 400, h: 440, cx: 200, cy: 232, r: 108, alarm: true, prefixes: ['Snooze', 'Reveille', 'Rooster'], hands: { style: 'leaf', color: '#111827', sec: '#e11d48', hw: 0.12, mw: 0.09, tick: true } },
    cuckoo: { label: 'Cuckoo', cat: 'Heritage', file: 'cuckoo-clock.svg', w: 400, h: 560, cx: 200, cy: 340, r: 68, prefixes: ['Alpine', 'Chalet', 'Black Forest-ish'], hands: { style: 'spade', color: '#2b1608', hw: 0.14, mw: 0.1 } },
    grandfather: { label: 'Longcase', cat: 'Heritage', file: 'grandfather-clock.svg', w: 240, h: 570, cx: 120, cy: 166, r: 47, prefixes: ['Heirloom', 'Hallway', 'Longcase'], hands: { style: 'spade', color: '#111', hw: 0.14, mw: 0.1 } },
  };

  Object.keys(PHOTOS).forEach((key) => {
    const p = PHOTOS[key];
    const handCount = p.hands === 0 ? 0 : (p.hands.sec || p.sub ? 3 : 2) + (p.alarm ? 1 : 0);
    WD.register(key, {
      label: p.label, cat: p.cat, hands: handCount, weight: 1.5, analog: true, cover: !!p.cover, prefixes: p.prefixes, movements: p.movements, photo: p,
      render(m, c) {
        const t = c.t;
        let s = `<img src="${WD.ASSETS + p.file}" alt="" loading="lazy" decoding="async" draggable="false">`;
        s += `<svg viewBox="0 0 ${p.w} ${p.h}" preserveAspectRatio="xMidYMid ${p.cover ? 'slice' : 'meet'}" aria-hidden="true" focusable="false">`;
        if (p.rot) s += `<g transform="rotate(${p.rot} ${p.cx} ${p.cy})">`;
        if (p.shadow) {
          const L = p.r;
          s += H.handG(`<path d="M${p.cx},${p.cy}L${p.cx - 7},${p.cy - 14}L${p.cx},${p.cy - L}L${p.cx + 7},${p.cy - 14}Z" fill="#000" opacity=".5" filter="url(#wd-soft)"/>`, p.cx, p.cy, 86400, t, { steps: 1440 });
        }
        if (p.sub) {
          const [x, y, r] = p.sub;
          s += H.handG(H.handShape('line', x, y, r * 0.86, Math.max(1.2, r * 0.05), p.hands.color, { tail: r * 0.22 }), x, y, 60, t, { steps: 60 }) + `<circle cx="${x}" cy="${y}" r="${n2(r * 0.09)}" fill="${p.hands.color}"/>`;
        }
        if (p.alarm) {
          const ang = (m.id * 137) % 360;
          s += `<g style="transform-origin:${p.cx}px ${p.cy}px;transform:rotate(${ang}deg)" class="wd-hand"><line x1="${p.cx}" y1="${p.cy}" x2="${p.cx}" y2="${n2(p.cy - p.r * 0.5)}" stroke="#e11d48" stroke-width="2.4"/><path d="M${p.cx - 5},${n2(p.cy - p.r * 0.46)}L${p.cx},${n2(p.cy - p.r * 0.58)}L${p.cx + 5},${n2(p.cy - p.r * 0.46)}Z" fill="#e11d48"/></g>`;
        }
        if (p.hands) s += H.hands(Object.assign({ cx: p.cx, cy: p.cy, r: p.r, t }, p.hands));
        if (p.rot) s += '</g>';
        s += '</svg>';
        return { html: s };
      },
    });
  });

  // The first page of the fleet shows one of everything, in an order that keeps neighbours different.
  WD.SHOWCASE = [
    'studio', 'smart', 'diver', 'nixie', 'pocketPhoto', 'word', 'chrono', 'lcd', 'guilloche', 'flip', 'skeleton', 'binary',
    'cuckoo', 'polygon', 'terminal', 'moonphase', 'led', 'tower', 'rings', 'square', 'hex', 'gmt', 'hourglass', 'pilot',
    'emoji', 'meteorite', 'progress', 'wall', 'unix', 'melting', 'roman', 'grandfather', 'radar', 'text', 'twentyfour', 'barcode',
    'malachite', 'countdown', 'decimal', 'tally', 'vinyl', 'alarm', 'cushion', 'morse', 'worldtimer', 'sundialPhoto', 'pocket', 'single',
    'station', 'manyhands', 'ccw', 'candle', 'regulator', 'wallWood', 'sundial', 'pure', 'classic',
  ].filter((k) => WD.KINDS[k]);
})();
