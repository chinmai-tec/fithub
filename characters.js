/* Original animated FitHub characters. Decoration only: no data or server calls. */
(function () {
  const line = (cls, d, color, w) => `<path class="${cls}" d="${d}" stroke="${color}" stroke-width="${w || 9}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  function buddy(pose, shirt, skin) {
    skin = skin || '#c98a64';
    const pants = '#2c4a63';
    const legs = pose === 'yoga'
      ? line('', 'M52 86 Q20 100 62 104', pants, 11) + line('', 'M68 86 Q100 100 58 104', pants, 11)
      : line('ll', 'M52 84 L49 110', pants) + line('lr', 'M68 84 L71 110', pants);
    const end = {
      lift: ['M46 62 L27 56 L27 36', 'M74 62 L93 56 L93 36'],
      yoga: ['M46 62 L32 78 L28 90', 'M74 62 L88 78 L92 90'],
      run: ['M46 62 L34 72 L30 62', 'M74 62 L86 72 L92 62'],
      wave: ['M46 62 L36 80', 'M74 62 L90 54 L94 34']
    }[pose];
    const weight = x => pose === 'lift' ? line('', `M${x - 9} 35 H${x + 9}`, '#17423f', 8) : '';
    return `<svg class="ch ${pose}" viewBox="0 0 120 120" aria-hidden="true">
      <ellipse cx="60" cy="113" rx="32" ry="5" fill="#17423f" opacity=".12"/>${legs}
      <g class="body">
        <rect x="44" y="53" width="32" height="36" rx="13" fill="${shirt}"/>
        <g class="al">${line('', end[0], skin, 8)}${weight(27)}</g>
        <g class="ar">${line('', end[1], skin, 8)}${weight(93)}</g>
        <circle cx="60" cy="34" r="19" fill="${skin}"/>
        <path d="M41 32 Q42 12 61 14 Q81 15 79 33 Q68 31 63 23 Q55 31 41 32Z" fill="#2b2440"/>
        <g class="eyes" fill="#17223a"><circle cx="53" cy="35" r="2.6"/><circle cx="67" cy="35" r="2.6"/></g>
        ${line('', 'M54 43 Q60 48 66 43', '#17223a', 2.2)}
      </g></svg>`;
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

  put('#card-bulk .goal-icon', buddy('lift', '#8e6bbf'));
  put('#card-cut .goal-icon', buddy('run', '#2f8f6b', '#e8b08a'));
  put('#card-shape .goal-icon', buddy('yoga', '#f4795b', '#a96f4f'));
  add('.auth-card', buddy('wave', '#2f8f6b'));
  [['home', 'wave', '#f4795b'], ['log', 'yoga', '#4bb3c3'], ['meals', 'wave', '#e5a100'], ['flex', 'lift', '#d9583a'],
   ['diary', 'yoga', '#8e6bbf'], ['profile', 'run', '#217a5b'], ['alerts', 'wave', '#c9507a']]
    .forEach(([p, pose, color]) => add(`#${p}-page .page-header`, buddy(pose, color)));
  put('#chat-launcher', buddy('wave', '#f4795b') + '<span>Ask AI</span>');
})();
