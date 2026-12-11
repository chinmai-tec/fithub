/* FitHub stick figures. Decoration only: no data or server calls. */
(function () {
  // ---- Original muscular student athletes (boy + girl), flat-shaded SVG ----
  const f = n => Math.round(n * 10) / 10;
  const seg = (a, b, wa, wb, c) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const P = [[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2], [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]];
    return `<polygon points="${P.map(p => f(p[0]) + ',' + f(p[1])).join(' ')}" fill="${c}"/><circle cx="${f(a[0])}" cy="${f(a[1])}" r="${wa / 2}" fill="${c}"/><circle cx="${f(b[0])}" cy="${f(b[1])}" r="${wb / 2}" fill="${c}"/>`;
  };
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const poly = (pts, c) => `<polygon points="${pts.map(p => f(p[0]) + ',' + f(p[1])).join(' ')}" fill="${c}"/>`;
  const line = (a, b, c, w, o) => `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${o || 1}"/>`;
  const dot = (p, r, c) => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${r}" fill="${c}"/>`;

  const LOOK = [
    { skin: '#a8683f', shade: '#86502d', hair: '#1d1b2e', shorts: '#2b3a67', wt: 40, ww: 22, wh: 25, arm: [14, 11.5, 7], leg: [18, 13, 8], bump: 8, thigh: 9.5, head: 10.5 },
    { skin: '#c98a5e', shade: '#a56a42', hair: '#2a1d22', shorts: '#4b3f72', wt: 33, ww: 17, wh: 27, arm: [11, 9.5, 6], leg: [16, 11.5, 7.5], bump: 6, thigh: 8.5, head: 10 }
  ];
  // T = chest top, H = hips. arms/legs: [elbow|knee, hand|ankle]; the first of each pair is on the +normal side.
  const POSES = {
    lift:    { h: [80, 38], face: 0, T: [80, 54], H: [80, 92], arms: [[[50, 42], [50, 22]], [[110, 42], [110, 22]]], legs: [[[66, 120], [62, 146]], [[94, 120], [98, 146]]], dx: [-1, 1], bar: true },
    run:     { h: [98, 32], face: 1, T: [92, 48], H: [78, 88], arms: [[[62, 58], [50, 78]], [[124, 66], [138, 52]]], legs: [[[60, 112], [32, 116]], [[106, 104], [102, 136]]], dx: [-1, 1] },
    stretch: { h: [80, 30], face: 0, T: [80, 46], H: [80, 90], arms: [[[48, 32], [42, 10]], [[112, 32], [118, 10]]], legs: [[[64, 118], [58, 146]], [[96, 118], [102, 146]]], dx: [-1, 1] },
    flex:    { h: [80, 38], face: 0, T: [80, 54], H: [80, 92], arms: [[[34, 58], [32, 34]], [[126, 58], [128, 34]]], legs: [[[64, 120], [60, 146]], [[96, 120], [100, 146]]], dx: [-1, 1] }
  };
  const BLOB = 'M28 74 Q20 34 64 22 Q116 8 138 50 Q154 96 114 128 Q72 152 38 120 Q22 100 28 74Z';

  // g: 0 = boy, 1 = girl
  function figure(pose, accent, tint, bust, g) {
    const p = POSES[pose], L = LOOK[g || 0], sk = L.skin, sh = L.shade, [hx, hy] = p.h;
    const ax = [p.H[0] - p.T[0], p.H[1] - p.T[1]], len = Math.hypot(ax[0], ax[1]), u = [ax[0] / len, ax[1] / len], n = [-u[1], u[0]];
    const at = (k, off) => [p.T[0] + u[0] * len * k + n[0] * off, p.T[1] + u[1] * len * k + n[1] * off];
    const S = [at(0.1, L.wt / 2 - 2), at(0.1, -(L.wt / 2 - 2))];          // shoulders
    const Hj = [at(1, L.wh / 2 - 4), at(1, -(L.wh / 2 - 4))];             // hip joints
    let o = '';

    // legs: thigh + calf with muscle bumps, then shorts over the top of the thigh
    p.legs.forEach(([K, A], i) => {
      o += seg(Hj[i], K, L.leg[0], L.leg[1], sk) + seg(K, A, L.leg[1] + 1, L.leg[2], sk);
      const q = lerp(Hj[i], K, 0.4), c = lerp(K, A, 0.28);
      o += dot(q, L.thigh, sk) + dot(c, L.leg[1] / 2 + 1.2, sk);
      o += line(lerp(Hj[i], K, 0.3), lerp(Hj[i], K, 0.75), sh, 1.6, 0.55);
      o += seg(Hj[i], lerp(Hj[i], K, 0.55), L.leg[0] + 5, L.leg[0] + 3, L.shorts);
      const toe = [A[0] + p.dx[i] * 10, A[1] + 2];
      o += seg(A, toe, 8, 7, '#f1f3fb') + line([A[0] - p.dx[i] * 3, A[1] + 4.2], [toe[0], toe[1] + 3.6], accent, 2.2);
    });

    // neck + torso (V-taper for boys, hourglass for girls)
    o += seg([hx, hy], p.T, 9, 12, sh);
    const torso = g
      ? [at(0, L.wt / 2), at(0, -L.wt / 2), at(0.6, -L.ww / 2), at(1, -L.wh / 2), at(1, L.wh / 2), at(0.6, L.ww / 2)]
      : [at(0, L.wt / 2), at(0, -L.wt / 2), at(1, -L.ww / 2), at(1, L.ww / 2)];
    o += poly(torso, sk);
    if (g) {
      // sports crop top, defined abs
      o += poly([at(0, L.wt / 2 - 3), at(0, -(L.wt / 2 - 3)), at(0.42, -(L.wt / 2 - 3)), at(0.42, L.wt / 2 - 3)], accent);
      [0.55, 0.7, 0.85].forEach(k => o += line(at(k, -4.5), at(k, 4.5), sh, 1.3, 0.6));
      o += line(at(0.46, 0), at(0.95, 0), sh, 1.3, 0.6);
    } else {
      // fitted tank with V-neck, pec line
      o += poly([at(0.02, L.wt / 2 - 8), at(0.02, -(L.wt / 2 - 8)), at(1, -L.ww / 2), at(1, L.ww / 2)], accent);
      o += poly([at(0, 0), at(0.02, 5.5), at(0.22, 0), at(0.02, -5.5)], sk);
      o += line(at(0.3, -9), at(0.3, 9), '#000', 1.2, 0.18);
    }
    // shorts waistband
    o += poly([at(0.93, L.wh / 2), at(0.93, -L.wh / 2), at(1.07, -L.wh / 2), at(1.07, L.wh / 2)], L.shorts);

    // arms: round deltoid, bulging bicep, forearm, fist
    p.arms.forEach(([E, Hd], i) => {
      const s = S[i];
      o += dot(s, L.arm[0] / 2 + 1.5, sk) + seg(s, E, L.arm[0], L.arm[1], sk) + seg(E, Hd, L.arm[1] - 1, L.arm[2], sk);
      const bi = lerp(s, E, 0.5);
      o += dot(bi, L.bump, sk) + line(lerp(s, E, 0.3), lerp(s, E, 0.7), sh, 1.6, 0.55);
      o += dot(lerp(E, Hd, 0.3), L.arm[1] / 2 + 0.8, sk) + dot(Hd, g ? 4.6 : 5.4, sk);
      o += seg(lerp(E, Hd, 0.62), lerp(E, Hd, 0.76), L.arm[2] + 2.5, L.arm[2] + 2.5, accent);   // colored wrist band
    });
    if (p.bar) o += line([26, 21], [134, 21], '#6b7a99', 4) + line([34, 8], [34, 34], '#4d5878', 5) + line([126, 8], [126, 34], '#4d5878', 5);

    // head
    const fo = p.face * 2.6;
    o += dot([hx, hy], L.head, sk);
    o += `<path d="M${f(hx - L.head - 0.5)} ${f(hy - 1)} A${L.head + 0.5} ${L.head + 0.5} 0 0 1 ${f(hx + L.head + 0.5)} ${f(hy - 1)} Q${hx} ${f(hy - 8)} ${f(hx - L.head - 0.5)} ${f(hy - 1)}Z" fill="${L.hair}"/>`;
    if (g) o += `<path d="M${f(hx + (p.face ? -8 : 8))} ${f(hy - 5)} Q${f(hx + (p.face ? -27 : 27))} ${f(hy - 6)} ${f(hx + (p.face ? -21 : 21))} ${f(hy + 13)}" stroke="${L.hair}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    o += dot([hx - 3.4 + fo, hy + 0.5], 1.2, '#1d1b2e') + dot([hx + 3.4 + fo, hy + 0.5], 1.2, '#1d1b2e');
    o += line([hx - 5.4 + fo, hy - 2.6], [hx - 1.6 + fo, hy - 1.8], '#1d1b2e', 1.1) + line([hx + 1.6 + fo, hy - 1.8], [hx + 5.4 + fo, hy - 2.6], '#1d1b2e', 1.1);

    return `<svg class="ch ${pose}" viewBox="${bust ? '30 6 100 78' : '0 0 160 160'}" aria-hidden="true">
      <path d="${BLOB}" fill="#a9bdf8"/>
      <ellipse cx="80" cy="152" rx="42" ry="4" fill="#23434a" opacity=".12"/>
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

  put('#card-bulk .goal-icon', figure('lift', '#e5a62b', '', false, 0));
  put('#card-cut .goal-icon', figure('run', '#e8775a', '', false, 1));
  put('#card-shape .goal-icon', figure('flex', '#3aa68c', '', false, 0));
  add('.auth-card', figure('flex', '#3aa68c', '', false, 1));
  [['home', 'stretch', '#3aa68c', 1], ['log', 'flex', '#4a9fd0', 0], ['meals', 'stretch', '#d9972a', 0], ['flex', 'lift', '#e8775a', 1],
   ['diary', 'flex', '#9a7cc4', 1], ['profile', 'run', '#3aa68c', 0], ['alerts', 'run', '#d46a8c', 1]]
    .forEach(([id, pose, color, g]) => add(`#${id}-page .page-header`, figure(pose, color, '', false, g)));
  put('#chat-launcher', figure('flex', '#3aa68c', '', true, 1) + '<span>Ask AI</span>');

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
    'home-page': ['#f4a259', '#2e9e8f', `<circle cx="820" cy="470" r="150"/><path d="${hills}"/>`],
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
