/* FitHub stick figures. Decoration only: no data or server calls. */
(function () {
  const path = (d, color, w) => `<path d="${d}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  // head [x,y], torso, limbs, extra (equipment)
  const POSES = {
    lift:    { h: [80, 40], t: 'M80 54 L80 94', l: 'M80 94 L66 118 L62 146 M80 94 L94 118 L98 146 M80 60 L58 52 L54 24 M80 60 L102 52 L106 24', x: 'M30 23 H130 M36 12 V34 M124 12 V34 M44 16 V30 M116 16 V30' },
    run:     { h: [94, 32], t: 'M90 46 L76 88', l: 'M76 88 L104 106 L100 138 M76 88 L58 114 L30 118 M88 54 L112 70 L128 54 M88 54 L64 60 L52 82', x: 'M83 32 Q84 17 96 18 Q108 20 105 34' },
    stretch: { h: [78, 28], t: 'M80 42 L80 90', l: 'M80 90 L68 120 L66 148 M80 90 L92 120 L96 148 M80 52 L58 36 L52 10 M80 52 L102 36 L108 10', x: '' },
    yoga:    { h: [80, 42], t: 'M80 56 L80 104', l: 'M80 104 L36 128 L98 138 M80 104 L124 128 L62 138 M80 64 L58 90 L40 116 M80 64 L102 90 L120 116', x: 'M24 146 H136' }
  };
  function figure(pose, accent, tint) {
    const p = POSES[pose], ink = '#23434a';
    return `<svg class="ch ${pose}" viewBox="0 0 160 160" aria-hidden="true">
      <circle cx="80" cy="84" r="66" fill="${tint}"/>
      <g class="fig">${path(p.l, ink, 5)}${path(p.t, accent, 14)}
        <circle cx="${p.h[0]}" cy="${p.h[1]}" r="10" fill="${ink}"/>
        ${p.x ? path(p.x, pose === 'run' ? accent : ink, 4) : ''}</g></svg>`;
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

  put('#card-bulk .goal-icon', figure('lift', '#e5a62b', '#fffaf0'));
  put('#card-cut .goal-icon', figure('run', '#e8775a', '#fff6f3'));
  put('#card-shape .goal-icon', figure('stretch', '#3aa68c', '#f4fcfa'));
  add('.auth-card', figure('run', '#3aa68c', '#e6f6f1'));
  [['home', 'stretch', '#3aa68c'], ['log', 'yoga', '#4a9fd0'], ['meals', 'stretch', '#d9972a'], ['flex', 'lift', '#e8775a'],
   ['diary', 'yoga', '#9a7cc4'], ['profile', 'run', '#3aa68c'], ['alerts', 'run', '#d46a8c']]
    .forEach(([id, pose, color]) => add(`#${id}-page .page-header`, figure(pose, color, '#ffffff')));
  put('#chat-launcher', figure('stretch', '#3aa68c', '#dff3ec') + '<span>Ask AI</span>');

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
  const man = (pose, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="${BODY[pose][0]}" fill="none" stroke="url(#ID)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${BODY[pose][1]}" cy="${BODY[pose][2]}" r="11"/></g>`;

  const PAGES = {
    'auth-view': ['#f08a5d', '#3aa6c4', `<circle cx="800" cy="190" r="110"/><path d="${hills}"/>` + man('run', 70, 270, 2)],
    'home-page': ['#f4a259', '#2e9e8f', `<circle cx="820" cy="470" r="150"/><path d="${hills}"/>` + man('yoga', 680, 190, 2)],
    'log-page': ['#3a86c8', '#5fd0b8', `<path d="${waves}"/><path d="M880 90 Q960 200 880 240 Q800 200 880 90Z"/>` + man('stretch', 700, 220, 2)],
    'meals-page': ['#7bbf5a', '#f2b134', leaf(700, 520, -40) + leaf(760, 560, -5) + leaf(690, 450, -85) + ring(860, 200, 90)],
    'flex-page': ['#e4572e', '#7b5ea7', `<path d="${peaks}"/>` + man('run', 680, 90, 2)],
    'diary-page': ['#5b5fc7', '#c77dbb', `<path d="M860 80 A100 100 0 1 0 940 230 A80 80 0 1 1 860 80Z"/><path d="${hills}"/>` + man('yoga', 90, 240, 1.7)],
    'profile-page': ['#1f8a70', '#4aa3df', [0, 1, 2, 3, 4].map(i => `<rect x="${620 + i * 70}" y="${500 - i * 70}" width="45" height="${100 + i * 70}" rx="20"/>`).join('') + man('lift', 80, 270, 2)],
    'alerts-page': ['#e56b8c', '#f6a65a', [70, 140, 210, 280].map(r => ring(850, 480, r)).join('') + man('stretch', 770, 330, 1.6)]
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
