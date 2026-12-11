/* FitHub extras: load AFTER app.js. Adds feedback, mood check-in, quotes and a quick-action button. */
(function() {
        const QUOTES = [
            'Small habits, done daily, beat big plans done once.',
            'Drink water first. Panic about the deadline second.',
            'A 10-minute walk can reset a 3-hour study block.',
            'You do not need a perfect day, just a logged one.',
            'Sleep is the cheapest performance booster you own.',
            'Consistency beats intensity, especially in exam season.',
            'Your future self is cheering for today\'s workout.',
            'Fuel the brain: breakfast before the 8:30 lab.',
            'Stretch your back. That code will still compile.',
            'Progress is quiet. Keep showing up.'
        ];
        const MOODS = [
            { e: '😄', m: 'Love that energy! Ride it with a workout today.' },
            { e: '🙂', m: 'Steady is good. Log a meal and a glass of water.' },
            { e: '😐', m: 'Try a 10-minute walk. It really helps.' },
            { e: '😴', m: 'Low energy? Hydrate, eat something, and try to sleep earlier tonight.' },
            { e: '😣', m: 'Stressed? Take a 2-minute stretch break. You have got this.' }
        ];

        // ---------- Confetti ----------
        const cv = document.createElement('canvas');
        cv.id = 'confetti';
        document.body.appendChild(cv);
        const cx = cv.getContext('2d');
        let parts = [],
            raf = null;
        const resize = () => { cv.width = innerWidth;
            cv.height = innerHeight; };
        addEventListener('resize', resize);
        resize();

        function burst(n, yFrac) {
            const cols = ['#23825f', '#8fd3ae', '#ee8b60', '#f7c873', '#2f9bc4'];
            for (let i = 0; i < n; i++) {
                parts.push({
                    x: innerWidth / 2,
                    y: innerHeight * yFrac,
                    vx: (Math.random() - .5) * 13,
                    vy: -Math.random() * 11 - 3,
                    s: 5 + Math.random() * 5,
                    c: cols[i % cols.length],
                    l: 95
                });
            }
            if (!raf) loop();
        }

        function loop() {
            cx.clearRect(0, 0, cv.width, cv.height);
            parts = parts.filter(p => p.l > 0);
            parts.forEach(p => {
                p.x += p.vx;
                p.y += p.vy;
                p.vy += .35;
                p.l--;
                cx.globalAlpha = Math.min(1, p.l / 30);
                cx.fillStyle = p.c;
                cx.fillRect(p.x, p.y, p.s, p.s * .6);
            });
            raf = parts.length ? requestAnimationFrame(loop) : null;
            if (!raf) cx.clearRect(0, 0, cv.width, cv.height);
        }

        function floatXP(txt) {
            const d = document.createElement('div');
            d.className = 'xp-float';
            d.textContent = txt;
            document.body.appendChild(d);
            setTimeout(() => d.remove(), 1500);
        }

        // ---------- Wrap existing functions (no edits to app.js needed) ----------
        const _addXP = addXP;
        addXP = function(points) {
            const before = getLevelFromXP(currentUser.xp);
            _addXP(points);
            const after = getLevelFromXP(currentUser.xp);
            floatXP('+' + points + ' XP');
            if (after > before) { burst(130, .3);
                floatXP('Level ' + after + ' unlocked!'); } else burst(22, .75);
        };

        const _navigateTo = navigateTo;
        navigateTo = function(id) {
            _navigateTo(id);
            const page = document.getElementById(id);
            if (page) { page.classList.remove('page-in');
                void page.offsetWidth;
                page.classList.add('page-in'); }
            if (id === 'home-page') renderExtras();
        };

        // ---------- Home widgets: quote + mood check-in ----------
        function renderExtras() {
            if (!currentUser) return;
            const home = document.getElementById('home-page');
            let box = document.getElementById('wellness-extras');
            if (!box) {
                box = document.createElement('div');
                box.id = 'wellness-extras';
                home.querySelector('.page-header').after(box);
            }
            const todayKey = getTodayStr();
            const day = Math.floor(Date.now() / 86400000);
            currentUser.moods = currentUser.moods || {};
            const picked = currentUser.moods[todayKey];

            box.innerHTML = `
          <div class="card quote-card">
            <p class="mono tag">QUOTE OF THE DAY</p>
            <p class="q">"${QUOTES[day % QUOTES.length]}"</p>
            <p class="muted small">Streak: ${calculateStreak()} day(s). Log something today to keep it alive.</p>
          </div>
          <div class="card">
            <p class="mono tag">DAILY CHECK-IN</p>
            <h3>How are you feeling today?</h3>
            <div class="mood-row">
              ${MOODS.map((m, i) => `<button type="button" class="mood-btn ${picked === i ? 'on' : ''}" data-i="${i}">${m.e}</button>`).join('')}
            </div>
            <div id="mood-msg">${picked !== undefined ? MOODS[picked].m : 'Tap one to earn +10 XP (once a day).'}</div>
          </div>`;

        box.querySelectorAll('.mood-btn').forEach(btn => btn.addEventListener('click', () => {
            const i = Number(btn.dataset.i);
            const first = currentUser.moods[todayKey] === undefined;
            currentUser.moods[todayKey] = i;
            persistCurrentUser();
            if (first) addXP(10);
            renderExtras();
        }));
    }

    // Keep the quote + mood widgets on the home page every time it is drawn
    // (page reload, picking a goal, coming back from another page), not only after login.
    const _renderHome = renderHome;
    renderHome = function() {
        _renderHome();
        renderExtras();
    };
    if (typeof currentUser !== 'undefined' && currentUser && !document.getElementById('home-page').classList.contains('hidden')) renderExtras();

    // ---------- Floating quick-action button ----------
    const fab = document.createElement('div');
    fab.className = 'fab-wrap';
    fab.innerHTML = `
      <div class="fab-menu">
        <button type="button" data-a="water">💧 +250ml water</button>
        <button type="button" data-a="log">📝 Open daily log</button>
        <button type="button" data-a="meal">🥗 Meal ideas</button>
        <button type="button" data-a="focus">⏳ Start focus sprint</button>
      </div>
      <button type="button" class="fab-main" aria-label="Quick actions">＋</button>`;
    document.getElementById('app-view').appendChild(fab);

    fab.querySelector('.fab-main').addEventListener('click', () => fab.classList.toggle('open'));
    fab.querySelectorAll('.fab-menu button').forEach(b => b.addEventListener('click', () => {
        const a = b.dataset.a;
        fab.classList.remove('open');
        if (a === 'water') addWater(0.25);
        if (a === 'log') navigateTo('log-page');
        if (a === 'meal') navigateTo('meals-page');
        if (a === 'focus') { navigateTo('home-page'); if (!pomoInterval) togglePomodoro(); }
    }));
})();
