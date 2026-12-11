/* FitHub characters: simple flat, still figures (no muscles, no animation).
   Decoration only: no data or server calls. Each page gets a different action. */
(function () {
  const f = n => Math.round(n * 10) / 10;
  const P = a => f(a[0]) + ',' + f(a[1]);
  // thick round-capped limb through 2-3 joints
  const limb = (pts, w, c) => `<path d="M${pts.map(P).join(' L')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dot = (p, r, c) => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${r}" fill="${c}"/>`;
  const rect = (x, y, w, h, r, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;

  // site palette
  const INK = '#17423f', TEAL = '#217a5b', MINT = '#d5f0ee', SUN = '#f2b134', CORAL = '#ff8f6b';
  const LOOK = [
    { skin: '#f0a56f', hair: '#1d2230', shorts: INK, w: 32 },     // boy
    { skin: '#f2a574', hair: '#1d2230', shorts: INK, w: 27 } // girl
  ];

  const dumbbell = (p, c) => rect(p[0] - 9, p[1] - 2.2, 18, 4.4, 2, INK) + rect(p[0] - 11, p[1] - 7, 6, 14, 3, '#8c9bea') + rect(p[0] + 5, p[1] - 7, 6, 14, 3, '#8c9bea');
  const PROPS = {
    dumbbells: (p, a) => dumbbell(p.hands[0], a) + dumbbell(p.hands[1], a),
    dumbbell1: (p, a) => dumbbell(p.hands[1], a),
    stopwatch: p => { const h = p.hands[1], c = [h[0] + 3, h[1] - 9]; return rect(c[0] - 2, c[1] - 14, 4, 4, 1, INK) + dot(c, 10, '#fff') + `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="10" fill="none" stroke="${INK}" stroke-width="3"/>` + limb([c, [c[0], c[1] - 6]], 2, CORAL) + limb([c, [c[0] + 5, c[1] + 2]], 2, INK); },
    bowl: p => { const c = [(p.hands[0][0] + p.hands[1][0]) / 2, p.hands[0][1] - 1]; return `<path d="M${f(c[0] - 17)} ${f(c[1] - 4)} H${f(c[0] + 17)} Q${f(c[0] + 15)} ${f(c[1] + 16)} ${f(c[0])} ${f(c[1] + 16)} Q${f(c[0] - 15)} ${f(c[1] + 16)} ${f(c[0] - 17)} ${f(c[1] - 4)}Z" fill="#fff" stroke="${INK}" stroke-width="2.4"/>` + dot([c[0] - 7, c[1] - 7], 5.5, '#e5533d') + dot([c[0] + 2, c[1] - 9], 6, '#6dbb6a') + dot([c[0] + 10, c[1] - 6], 5, SUN); },
    trophy: p => { const c = [p.hands[1][0], p.hands[1][1] - 6]; return `<path d="M${f(c[0] - 11)} ${f(c[1] - 16)} H${f(c[0] + 11)} Q${f(c[0] + 11)} ${f(c[1] + 2)} ${f(c[0])} ${f(c[1] + 2)} Q${f(c[0] - 11)} ${f(c[1] + 2)} ${f(c[0] - 11)} ${f(c[1] - 16)}Z" fill="${SUN}" stroke="${INK}" stroke-width="2.2"/>` + limb([[c[0], c[1] + 2], [c[0], c[1] + 8]], 3, INK) + rect(c[0] - 7, c[1] + 7, 14, 4, 2, INK); },
    notebook: p => `<g transform="rotate(-8 80 112)">${rect(62, 100, 36, 26, 3, '#fff')}<rect x="62" y="100" width="36" height="26" rx="3" fill="none" stroke="${INK}" stroke-width="2.4"/>${limb([[71, 108], [89, 108]], 2, MINT)}${limb([[71, 114], [86, 114]], 2, MINT)}${limb([[71, 120], [82, 120]], 2, MINT)}</g>`,
    clipboard: p => `<g transform="rotate(6 92 78)">${rect(78, 52, 32, 42, 4, '#fff')}<rect x="78" y="52" width="32" height="42" rx="4" fill="none" stroke="${INK}" stroke-width="2.4"/>${rect(88, 48, 12, 7, 2, INK)}${limb([[85, 66], [103, 66]], 2.2, MINT)}${limb([[85, 74], [103, 74]], 2.2, MINT)}${limb([[85, 82], [97, 82]], 2.2, CORAL)}</g>`,
    bell: p => { const h = p.hands[1], c = [h[0] + 3, h[1] - 10]; return `<path d="M${f(c[0] - 11)} ${f(c[1] + 8)} Q${f(c[0] - 8)} ${f(c[1] - 2)} ${f(c[0] - 8)} ${f(c[1] - 7)} A8 8 0 0 1 ${f(c[0] + 8)} ${f(c[1] - 7)} Q${f(c[0] + 8)} ${f(c[1] - 2)} ${f(c[0] + 11)} ${f(c[1] + 8)}Z" fill="${SUN}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>` + dot([c[0], c[1] + 11], 3.2, INK) + dot([c[0] + 9, c[1] - 12], 4.5, CORAL); },
    wave: p => { const h = p.hands[1]; return limb([[h[0] + 9, h[1] - 6], [h[0] + 13, h[1] - 1]], 2, INK) + limb([[h[0] + 6, h[1] - 12], [h[0] + 13, h[1] - 10]], 2, INK); },
    sunmat: p => rect(36, 140, 88, 6, 3, CORAL)
  };

  // Joints on a 160x160 stage. S = shoulder centre, H = hip centre.
  // arms/legs are [elbow|knee, hand|ankle], left side of the picture first.
  const STAND = { h: [80, 34], S: [80, 54], H: [80, 94], legs: [[[72, 122], [69, 148]], [[88, 122], [91, 148]]], dx: [-1, 1] };
  const POSES = {
    lift:      Object.assign({}, STAND, { arms: [[[63, 78], [62, 56]], [[97, 78], [98, 56]]], prop: 'dumbbells' }),
    wave:      Object.assign({}, STAND, { arms: [[[66, 78], [64, 100]], [[106, 66], [112, 42]]], prop: 'wave' }),
    stopwatch: Object.assign({}, STAND, { arms: [[[62, 76], [70, 92]], [[102, 70], [106, 52]]], prop: 'stopwatch' }),
    bowl:      Object.assign({}, STAND, { arms: [[[64, 80], [74, 90]], [[96, 80], [86, 90]]], prop: 'bowl' }),
    trophy:    Object.assign({}, STAND, { arms: [[[58, 72], [50, 52]], [[104, 62], [108, 44]]], prop: 'trophy' }),
    clipboard: Object.assign({}, STAND, { arms: [[[62, 78], [70, 92]], [[98, 80], [88, 70]]], prop: 'clipboard' }),
    bell:      Object.assign({}, STAND, { arms: [[[64, 80], [70, 98]], [[104, 72], [108, 54]]], prop: 'bell' }),
    run: { h: [90, 34], S: [86, 54], H: [76, 92], legs: [[[56, 112], [34, 108]], [[102, 108], [100, 138]]], arms: [[[62, 64], [52, 82]], [[108, 68], [118, 54]]], dx: [1, 1] },
    yoga: { h: [80, 54], S: [80, 72], H: [80, 108], legs: [[[50, 124], [84, 138]], [[110, 124], [76, 138]]], arms: [[[60, 74], [64, 50]], [[100, 74], [96, 50]]], dx: [0, 0], prop: 'sunmat', handsUp: true },
    diary: { h: [80, 54], S: [80, 72], H: [80, 108], legs: [[[50, 124], [84, 138]], [[110, 124], [76, 138]]], arms: [[[62, 94], [76, 108]], [[98, 94], [84, 108]]], dx: [0, 0], prop: 'notebook' },
    sit: { h: [66, 38], S: [66, 58], H: [66, 100], legs: [[[98, 100], [100, 134]], [[100, 104], [114, 134]]], arms: [[[56, 86], [76, 98]], [[88, 84], [102, 96]]], dx: [1, 1], box: true, prop: 'dumbbell1' }
  };

  // tapered limb segment (thicker at the joint, thinner at the far end), with round ends
  const seg = (a, b, wa, wb, c) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], Ln = Math.hypot(dx, dy) || 1, nx = -dy / Ln, ny = dx / Ln;
    const Q = [[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2], [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]];
    return `<polygon points="${Q.map(P).join(' ')}" fill="${c}"/>` + dot(a, wa / 2, c) + dot(b, wb / 2, c);
  };
  const poly = (pts, c) => `<polygon points="${pts.map(P).join(' ')}" fill="${c}"/>`;
  const PLATE = '#8c9bea';

  // g: 0 = boy, 1 = girl
  function figure(pose, accent, tint, bust, g) {
    const p = POSES[pose], L = LOOK[g || 0], [hx, hy] = p.h, skin = L.skin;
    p.hands = [p.arms[0][1], p.arms[1][1]];
    const Sx = p.S, H = p.H;
    const ax = [H[0] - Sx[0], H[1] - Sx[1]], len = Math.hypot(ax[0], ax[1]), u = [ax[0] / len, ax[1] / len], n = [-u[1], u[0]];
    const at = (k, off) => [Sx[0] + u[0] * len * k + n[0] * off, Sx[1] + u[1] * len * k + n[1] * off];
    const sw = g ? 13 : 17, ww = g ? 9 : 12, hw = g ? 14 : 12;           // half widths: shoulders, waist, hips
    const shoulder = [at(0.04, sw - 3), at(0.04, -(sw - 3))];
    const hip = [at(1, hw - 5), at(1, -(hw - 5))];
    const left = p.legs[0][0][0] <= p.legs[1][0][0] || pose === 'run' ? 0 : 1; // keep draw order stable
    let o = '';

    if (p.box) o += rect(34, 108, 56, 34, 6, '#1f6b6b');
    if (p.prop === 'sunmat') o += PROPS.sunmat(p);
    // hair behind the head: bun for the girl
    if (g) o += dot([hx + (hx > 85 ? 2 : -2), hy - 17], 7, L.hair);

    // legs: thigh + calf, shorts over the top, socks and dark shoes
    p.legs.forEach(([K, A], i) => {
      o += seg(hip[i], K, 17, 13, skin) + seg(K, A, 13, 8, skin);
      const t = [hip[i][0] + (K[0] - hip[i][0]) * 0.5, hip[i][1] + (K[1] - hip[i][1]) * 0.5];
      o += seg(hip[i], t, 18, 16, L.shorts);
      const d = p.dx[i] || 0, sx = d >= 0 ? 1 : -1;
      o += seg(A, [A[0], A[1] - 7], 8, 8, '#fff');
      const x0 = A[0] - 4 * sx, x1 = A[0] + (d ? 13 : 5) * sx;
      o += `<path d="M${f(x0)} ${f(A[1] - 2)} H${f(x1 - 3 * sx)} Q${f(x1 + 2 * sx)} ${f(A[1] + 1)} ${f(x1)} ${f(A[1] + 6)} H${f(x0)}Z" fill="${INK}"/>`;
    });

    // torso: soft taper, shirt cuts in, shorts band at the hips
    const torso = [at(0, sw), at(0, -sw), at(0.62, -ww), at(1, -hw), at(1, hw), at(0.62, ww)];
    o += poly(torso, skin);
    if (g) {
      // white sports crop top
      o += poly([at(0, sw), at(0, -sw), at(0.38, -(sw - 2)), at(0.38, sw - 2)], '#fff');
      o += limb([at(0.38, -(sw - 2)), at(0.38, sw - 2)], 2.2, accent);
    } else {
      o += poly([at(0, sw), at(0, -sw), at(0.72, -ww - 1), at(0.72, ww + 1)], accent);
      o += `<path d="M${P(at(0, 5))} Q${P(at(0.12, 0))} ${P(at(0, -5))}Z" fill="${skin}"/>`;
    }
    o += poly([at(0.9, ww + 3), at(0.9, -ww - 3), at(1.08, -hw - 1), at(1.08, hw + 1)], L.shorts);
    // neck
    o += seg([hx, hy + 6], [Sx[0], Sx[1] - 1], 9, 10, skin);

    // head, hair, face
    o += dot([hx, hy], 12, skin);
    o += `<path d="M${f(hx - 12.5)} ${f(hy)} A12.5 12.5 0 0 1 ${f(hx + 12.5)} ${f(hy)} Q${f(hx + (hx > 85 ? 8 : -8))} ${f(hy - 10)} ${f(hx - 12.5)} ${f(hy)}Z" fill="${L.hair}"/>`;
    const fo = hx > 85 ? 2.5 : 0;
    o += dot([hx - 4 + fo, hy + 1.5], 1.4, INK) + dot([hx + 4 + fo, hy + 1.5], 1.4, INK);
    o += `<path d="M${f(hx - 3.4 + fo)} ${f(hy + 6)} Q${f(hx + fo)} ${f(hy + 9)} ${f(hx + 3.4 + fo)} ${f(hy + 6)}" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>`;

    // arms: tapered, short sleeve on the boy, then fists and props
    p.arms.forEach(([E, Hd], i) => {
      const s = shoulder[i];
      o += seg(s, E, g ? 11 : 14, g ? 9 : 10, skin) + seg(E, Hd, g ? 9 : 10, 7, skin);
      if (!g) o += seg(s, [s[0] + (E[0] - s[0]) * 0.45, s[1] + (E[1] - s[1]) * 0.45], 15, 13, accent);
      o += dot(Hd, 5.2, skin);
    });
    if (p.prop && PROPS[p.prop] && p.prop !== 'sunmat') o += PROPS[p.prop](p, accent);

    return `<svg class="ch ${pose}" viewBox="${bust ? '38 8 84 66' : '0 0 160 160'}" aria-hidden="true">
      <circle cx="80" cy="84" r="68" fill="${tint || MINT}"/>
      <ellipse cx="80" cy="150" rx="46" ry="4.5" fill="${INK}" opacity=".12"/>
      <g class="fig">${o}</g></svg>`;
  }
  const put = (sel, html) => { const el = document.querySelector(sel); if (el) el.innerHTML = html; };
  const add = (sel, html) => {
    const el = document.querySelector(sel);
    if (!el) return;
    const d = document.createElement('div');
    d.className = 'buddy';
    d.innerHTML = html;
    el.prepend(d);
  };

  // goal cards: one action each
  put('#card-bulk .goal-icon', figure('lift', SUN, '#fff6d9', false, 0));
  put('#card-cut .goal-icon', figure('run', CORAL, '#ffe9e1', false, 1));
  put('#card-shape .goal-icon', figure('yoga', '#2f8f6b', '#d8f2ea', false, 0));
  add('.auth-card', figure('wave', TEAL, MINT, false, 1));
  // every page shows a different action
  [['home', 'sit', TEAL, '#d8f2ea', 1], ['log', 'stopwatch', '#23879a', '#d9eef8', 0], ['meals', 'bowl', '#d9972a', '#fff0c9', 1],
   ['flex', 'trophy', CORAL, '#ffe3d8', 0], ['diary', 'diary', '#8e6bbf', '#eadff8', 1], ['profile', 'clipboard', TEAL, MINT, 0],
   ['alerts', 'bell', '#c9507a', '#ffdfe8', 1]]
    .forEach(([id, pose, color, tint, g]) => add(`#${id}-page .page-header`, figure(pose, color, tint, false, g)));
  put('#chat-launcher', figure('wave', TEAL, MINT, true, 1) + '<span>Ask AI</span>');

  // logo shows the name only
  document.querySelectorAll('.logo-btn').forEach(el => {
    if (el.firstChild) el.firstChild.textContent = el.firstChild.textContent.replace('⚡', '').trimStart();
    el.innerHTML = '<span>' + el.innerHTML.trim() + '</span>';
  });
})();

/* Page watermarks and level-based flex cards. Looks only: reads stats, changes none. */
(function () {
  const BODY = {
    run: ['M90 46 L76 88 L104 106 L100 138 M76 88 L58 114 L30 118 M88 54 L112 70 L128 54 M88 54 L64 60 L52 82', 94, 32],
    stretch: ['M80 42 L80 90 L68 120 L66 148 M80 90 L92 120 L96 148 M80 52 L58 36 L52 10 M80 52 L102 36 L108 10', 80, 28],
    lift: ['M80 54 L80 94 L66 118 L62 146 M80 94 L94 118 L98 146 M80 60 L58 52 L54 24 M80 60 L102 52 L106 24 M30 23 H130 M36 12 V34 M124 12 V34', 80, 40],
    yoga: ['M80 56 L80 104 L36 128 L98 138 M80 104 L124 128 L62 138 M80 64 L58 90 L40 116 M80 64 L102 90 L120 116', 80, 42]
  };

  /* scenery drawn on a 1000 x 600 stage */
  const hills = 'M0 600 V470 Q180 400 360 470 T700 450 T1000 430 V600Z';
  const peaks = 'M0 600 L190 350 L310 470 L520 260 L720 480 L850 370 L1000 520 V600Z';
  const waves = 'M0 600 V500 Q125 450 250 500 T500 500 T750 500 T1000 500 V600Z';
  const leaf = (x, y, r) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M0 0 Q60 -70 150 0 Q60 70 0 0Z"/>`;
  const ring = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="url(#ID)" stroke-width="10"/>`;

  const PAGES = {
    'auth-view': ['#f08a5d', '#3aa6c4', `<circle cx="800" cy="190" r="110"/><path d="${hills}"/>`],
    'home-page': ['#2e9e8f', '#8fd3a9', `<circle cx="820" cy="470" r="150"/><path d="${hills}"/>`],
    'log-page': ['#3a86c8', '#5fd0b8', `<path d="${waves}"/><path d="M880 90 Q960 200 880 240 Q800 200 880 90Z"/>`],
    'meals-page': ['#7bbf5a', '#f2b134', leaf(700, 520, -40) + leaf(760, 560, -5) + leaf(690, 450, -85) + ring(860, 200, 90)],
    'flex-page': ['#e4572e', '#7b5ea7', `<path d="${peaks}"/>`],
    'diary-page': ['#5b5fc7', '#c77dbb', `<path d="M860 80 A100 100 0 1 0 940 230 A80 80 0 1 1 860 80Z"/><path d="${hills}"/>`],
    'profile-page': ['#1f8a70', '#4aa3df', [0, 1, 2, 3, 4].map(i => `<rect x="${620 + i * 70}" y="${500 - i * 70}" width="45" height="${100 + i * 70}" rx="20"/>`).join('')],
    'alerts-page': ['#e56b8c', '#f6a65a', [70, 140, 210, 280].map(r => ring(850, 480, r)).join('')]
  };
  Object.entries(PAGES).forEach(([id, [a, b, art]]) => {
    const el = document.getElementById(id);
    if (!el) return;
    const g = 'wm-' + id;
    el.insertAdjacentHTML('afterbegin', `<div class="wm" aria-hidden="true"><svg viewBox="0 0 1000 600" preserveAspectRatio="xMidYMax slice">
      <linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1000" y2="600"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
      <g fill="url(#${g})">${art.replaceAll('#ID', '#' + g)}</g></svg></div>`);
  });

  /* one theme per tier; levels inside a tier change the stars, sun and rings */
  const TIERS = [
    ['#1f7a6d', '#8fd3a9', 'run', 'hills'],
    ['#7a3b2e', '#d98a5b', 'stretch', 'waves'],
    ['#34495e', '#7fa7c9', 'yoga', 'peaks'],
    ['#9a5b00', '#e4572e', 'lift', 'hills'],
    ['#2d2a6e', '#1fa8b8', 'yoga', 'peaks']
  ];
  const SCENE = { hills, waves, peaks };

  window.drawFlexCard = function () {
    const c = document.getElementById('flexCanvas'), x = c.getContext('2d');
    const lvl = getLevelFromXP(currentUser.xp), t = tierInfo(lvl), log = dayLog(getTodayStr());
    const tier = Math.min(Math.floor(lvl / 3), 4), step = tier === 4 ? lvl - 12 : lvl % 3;
    const [from, to, pose, scene] = TIERS[tier];
    const text = (s, px, py, font, alpha) => { x.fillStyle = `rgba(255,255,255,${alpha || 1})`; x.font = font + ' sans-serif'; x.fillText(s, px, py); };
    x.clearRect(0, 0, 540, 320);
    const g = x.createLinearGradient(0, 0, 540, 320);
    g.addColorStop(0, from); g.addColorStop(1, to);
    x.fillStyle = g; x.fillRect(0, 0, 540, 320);

    x.fillStyle = x.strokeStyle = 'rgba(255,255,255,.16)';
    x.beginPath(); x.arc(430 - (step % 3) * 55, 90 - (step % 3) * 12, 48 + (step % 5) * 8, 0, 7); x.fill();
    for (let i = 0; i <= Math.min(lvl, 14); i++) { x.beginPath(); x.arc(540, 0, 60 + i * 24, 0, 7); x.lineWidth = 2; x.stroke(); }
    x.save(); x.scale(0.54, 0.54); x.fill(new Path2D(SCENE[scene])); x.restore();

    x.save(); x.translate(315, 45); x.scale(1.65, 1.65);
    x.strokeStyle = x.fillStyle = 'rgba(255,255,255,.3)'; x.lineWidth = 9; x.lineCap = x.lineJoin = 'round';
    x.stroke(new Path2D(BODY[pose][0]));
    x.beginPath(); x.arc(BODY[pose][1], BODY[pose][2], 11, 0, 7); x.fill();
    x.restore();

    x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 0, 540, 320);
    text('FITHUB', 28, 38, '800 18px', .9);
    text(currentUser.name, 28, 88, '800 34px');
    text(t.name + ', level ' + lvl, 28, 120, '600 19px');
    text('★'.repeat(tier === 4 ? Math.min(step + 1, 5) : step + 1), 28, 148, '700 18px');
    const mins = log.acts.reduce((s, a) => s + a.mins, 0);
    [['Streak', calculateStreak() + ' days'], ['Water', log.water.toFixed(1) + ' L'], ['Active', mins + ' min'], ['Sleep', (log.sleep ? log.sleep.hours : 0) + ' h']]
      .forEach(([label, value], i) => {
        const px = 28 + (i % 2) * 170, py = 190 + Math.floor(i / 2) * 55;
        text(label, px, py, '500 14px', .85); text(value, px, py + 26, '800 25px');
      });
    text(getTodayStr() + ', ' + currentUser.xp + ' XP', 28, 306, '500 12px', .85);
  };
})();
