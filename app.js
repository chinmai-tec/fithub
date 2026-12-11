/* FitHub app.js: core logic (auth, goals, daily log, meals, flex, diary, profile, reminders).
   MUST be loaded BEFORE extras.js and chatbot.js. */

const LS_USERS = 'fithub_users_v1';
const LS_SESSION = 'fithub_session_v1';

let currentUser = null;
let pomoInterval = null;
let pomoSeconds = 25 * 60;
let chartRange = 7;
let presentationMode = false;
let dietType = 'veg';
let calMonth = new Date();
let selectedDiaryDate = null;
let shownMeals = [];
let charts = {};
let inactivityTimer = null;

const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const dateStr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
function getTodayStr() { return dateStr(new Date()); }
function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ====================== DATA ====================== */
const GOAL_NAMES = { bulk: 'Bulking', cut: 'Cutting', shape: 'Getting in Shape' };

const BLUEPRINTS = {
    bulk: [
        '🍽️ Eat 4–5 times a day. Add a late-night protein snack (milk, peanuts, eggs).',
        '🏋️ Train each muscle group 2x a week and add weight or reps slowly.',
        '😴 Sleep 8 hours. Muscles grow while you rest, not in the gym.',
        '🥛 Add calories you can afford: peanut butter, banana shakes, ghee in dal.'
    ],
    cut: [
        '🥗 Fill half your plate with veggies and keep protein high at every meal.',
        '🚶 Aim for 8,000+ steps daily. Walk between classes and after dinner.',
        '🚫 Skip sugary drinks, chips and fried canteen snacks. Choose fruit or sprouts.',
        '🏋️ Keep lifting to hold on to muscle while the fat drops.'
    ],
    shape: [
        '⚖️ Eat balanced meals: roti or rice, dal, sabzi, plus curd or eggs.',
        '🏃 Move 30–45 minutes daily: sport, gym, cycling or a brisk campus walk.',
        '💧 Keep a bottle on your desk and finish it before evening.',
        '😴 Fix your sleep time. Even a 30-minute earlier bedtime helps.'
    ]
};

// [name, emoji, kcal, protein g, ingredients]
const MEALS = {
    bulk: {
        veg: [
            ['Paneer Peanut Rice Bowl', '🍚', 650, 34, 'paneer,rice,peanuts,onion'],
            ['Paneer Tikka with Mint Chutney', '🧀', 560, 38, 'paneer,curd,capsicum,onion'],
            ['Soya Chunk Pulao', '🍛', 580, 36, 'soya,rice,peas,onion'],
            ['Soya Chunk Curry with Roti', '🍲', 600, 42, 'soya,wheat flour,onion,tomato'],
            ['Besan Chilla with Paneer', '🥞', 500, 30, 'besan,paneer,onion,curd']
        ],
        nonveg: [
            ['Chicken Rice Bowl', '🍗', 700, 45, 'chicken,rice,onion,curd'],
            ['Egg Bhurji with 4 Rotis', '🍳', 620, 34, 'eggs,wheat flour,onion,tomato'],
            ['Boiled Eggs & Banana Plate', '🥚', 540, 30, 'eggs,banana,milk,peanuts'],
            ['Chicken Curry with Rice', '🍲', 680, 42, 'chicken,rice,onion,tomato'],
            ['Egg Fried Rice Power Bowl', '🍳', 640, 32, 'eggs,rice,peas,carrot']
        ]
    },
    cut: {
        veg: [
            ['Paneer Moong Dal Chilla', '🥞', 340, 28, 'moong dal,paneer,onion,tomato'],
            ['Paneer Bhurji with Roti', '🧀', 380, 26, 'paneer,onion,tomato,wheat flour'],
            ['Soya Chunk Salad Bowl', '🥗', 300, 30, 'soya,cucumber,tomato,lemon'],
            ['Paneer Tikka Salad', '🥗', 320, 32, 'paneer,cucumber,tomato,capsicum'],
            ['Sprouts Paneer Chaat', '🌱', 290, 26, 'sprouts,paneer,onion,tomato']
        ],
        nonveg: [
            ['Egg White Veg Omelette', '🍳', 250, 26, 'eggs,onion,tomato,capsicum'],
            ['Grilled Chicken Salad', '🥗', 350, 40, 'chicken,cucumber,tomato,lemon'],
            ['Chicken Soup Bowl', '🍜', 280, 32, 'chicken,carrot,garlic,pepper'],
            ['Egg Bhurji Veg Bowl', '🥚', 300, 28, 'eggs,onion,tomato,capsicum'],
            ['Tandoori-Style Chicken with Roti', '🍗', 420, 42, 'chicken,curd,wheat flour']
        ]
    },
    shape: {
        veg: [
            ['Soya Keema with Roti', '🍛', 440, 32, 'soya,wheat flour,onion,tomato'],
            ['Veggie Paneer Rice Bowl', '🍚', 480, 30, 'paneer,rice,carrot,peas'],
            ['Greek Yogurt Oats Protein Bowl', '🥣', 380, 28, 'oats,curd,banana,peanuts'],
            ['Paneer Veg Wrap', '🌯', 430, 30, 'paneer,wheat flour,capsicum,onion'],
            ['Chickpea Paneer Salad', '🥗', 410, 28, 'chickpeas,paneer,cucumber,tomato']
        ],
        nonveg: [
            ['Egg Bhurji Sandwich', '🥪', 390, 26, 'eggs,bread,tomato,onion'],
            ['Chicken Veg Stir Fry with Rice', '🍛', 520, 38, 'chicken,rice,capsicum,carrot'],
            ['Egg Curry with Roti', '🍲', 470, 28, 'eggs,wheat flour,onion,tomato'],
            ['Chicken Sandwich', '🥪', 410, 30, 'chicken,bread,cucumber'],
            ['Masala Omelette & Toast', '🍳', 360, 24, 'eggs,bread,onion']
        ]
    }
};

const SAMPLE_FEED = [
    { id: 's1', name: 'Ananya R. (sample)', text: 'Hit 10k steps on campus today 🚶‍♀️', tier: 'Silver II', streak: 12, kudos: 7 },
    { id: 's2', name: 'Rohit K. (sample)', text: 'Leg day done before the 9 AM lab 🦵', tier: 'Bronze III', streak: 5, kudos: 4 },
    { id: 's3', name: 'Meghana S. (sample)', text: 'Slept 8 hrs, no all-nighter before internals 😴', tier: 'Gold I', streak: 21, kudos: 11 }
];

/* ====================== STORAGE ====================== */
function loadUsers() { try { return JSON.parse(localStorage.getItem(LS_USERS) || '{}'); } catch (e) { return {}; } }
function saveUsers(u) { localStorage.setItem(LS_USERS, JSON.stringify(u)); }
function persistCurrentUser() {
    if (!currentUser) return;
    const u = loadUsers();
    u[currentUser.usn.toLowerCase()] = currentUser;
    saveUsers(u);
}
function normalizeUser(u) {
    u.xp = u.xp || 0; u.goal = u.goal || 'shape'; u.activity = Number(u.activity) || 1.375;
    u.logs = u.logs || {}; u.diary = u.diary || {}; u.bmiHistory = u.bmiHistory || [];
    u.moods = u.moods || {}; u.feed = u.feed || []; u.kudos = u.kudos || {};
    u.reminders = u.reminders || []; u.reminderInterval = u.reminderInterval || 8;
    u.lastSeen = u.lastSeen || Date.now();
    if (!u.bmiStart) u.bmiStart = calcBMI(u.weight, u.height);
    return u;
}

/* ====================== HEALTH MATHS ====================== */
function calcBMI(w, h) { return Math.round((w / Math.pow(h / 100, 2)) * 10) / 10; }
function bmiCat(b) { return b < 18.5 ? 'Underweight' : b < 25 ? 'Normal' : b < 30 ? 'Overweight' : 'Obese'; }
function getLevelFromXP(xp) { return Math.floor(xp / 100); }

function getTargets() {
    const u = currentUser;
    const bmr = 10 * u.weight + 6.25 * u.height - 5 * u.age + (u.gender === 'male' ? 5 : -161);
    let cals = bmr * u.activity;
    if (u.goal === 'bulk') cals += 350;
    if (u.goal === 'cut') cals -= 400;
    cals = Math.max(1400, Math.round(cals / 10) * 10);
    const perKg = { bulk: 1.8, cut: 2.0, shape: 1.4 }[u.goal];
    return {
        cals,
        protein: Math.round(u.weight * perKg),
        water: Math.max(2, Math.round(u.weight * 0.035 * 10) / 10)
    };
}

function tierInfo(l) {
    const R = ['I', 'II', 'III'];
    if (l < 3) return { icon: '🔰', name: 'Rookie (Unranked)', short: 'Rookie', next: 'Reach Level 3 to unlock Bronze I Tier Badge!' };
    const groups = [[3, '🥉', 'Bronze'], [6, '🥈', 'Silver'], [9, '🥇', 'Gold']];
    for (let i = groups.length - 1; i >= 0; i--) {
        const [min, icon, n] = groups[i];
        if (l >= min && l < min + 3) {
            const nm = n + ' ' + R[l - min];
            const nextLvl = l + 1;
            return { icon, name: nm, short: nm, next: 'Reach Level ' + nextLvl + ' to keep climbing!' };
        }
    }
    return { icon: '💎', name: 'Platinum / Diamond', short: 'Diamond', next: 'Top tier reached. Keep the streak alive!' };
}

/* ====================== AUTH ====================== */
function switchAuthTab(t) {
    $('login-form').classList.toggle('hidden', t !== 'login');
    $('register-form').classList.toggle('hidden', t !== 'register');
    $('tab-login').classList.toggle('active', t === 'login');
    $('tab-register').classList.toggle('active', t === 'register');
}

function startSession(user) {
    currentUser = normalizeUser(user);
    localStorage.setItem(LS_SESSION, currentUser.usn.toLowerCase());
    persistCurrentUser();
    $('auth-view').classList.add('hidden');
    $('app-view').classList.remove('hidden');
    selectedDiaryDate = getTodayStr();
    calMonth = new Date();
    $('log-date-picker').value = getTodayStr();
    touch();
    updateXPUI();
    navigateTo('home-page');
    startInactivityWatch();
}

function loginDemoUser() {
    const users = loadUsers();
    let u = users['demo001'];
    if (!u) {
        u = normalizeUser({ name: 'Demo Student', usn: 'DEMO001', email: 'demo@fithub.app', password: 'demo', age: 20, gender: 'male', height: 175, weight: 68 });
    }
    startSession(u);
}

function logout() {
    persistCurrentUser();
    localStorage.removeItem(LS_SESSION);
    clearInterval(pomoInterval); pomoInterval = null; resetPomodoro();
    clearInterval(inactivityTimer);
    currentUser = null;
    $('app-view').classList.add('hidden');
    $('auth-view').classList.remove('hidden');
}

function initAuth() {
    $('login-form').addEventListener('submit', e => {
        e.preventDefault();
        const id = $('login-id').value.trim().toLowerCase();
        const pw = $('login-password').value;
        const u = Object.values(loadUsers()).find(x => x.usn.toLowerCase() === id || (x.email || '').toLowerCase() === id);
        if (!u || u.password !== pw) { $('login-error').textContent = 'Wrong ID or password.'; return; }
        $('login-error').textContent = '';
        startSession(u);
    });
    $('register-form').addEventListener('submit', e => {
        e.preventDefault();
        const usn = $('reg-usn').value.trim(), email = $('reg-email').value.trim();
        const users = loadUsers();
        if (users[usn.toLowerCase()] || Object.values(users).some(x => (x.email || '').toLowerCase() === email.toLowerCase())) {
            $('reg-error').textContent = 'That USN or email is already registered.'; return;
        }
        const u = normalizeUser({
            name: $('reg-name').value.trim(), usn, email, password: $('reg-password').value,
            age: Number($('reg-age').value), gender: $('reg-gender').value,
            height: Number($('reg-height').value), weight: Number($('reg-weight').value)
        });
        $('reg-error').textContent = '';
        startSession(u);
    });
}

/* ====================== XP / UI ====================== */
function addXP(points) {
    currentUser.xp += points;
    const lvl = getLevelFromXP(currentUser.xp);
    for (let m = 3; m <= lvl; m += 3) {
        if (!currentUser.bmiHistory.some(h => h.level === m)) {
            currentUser.bmiHistory.push({ level: m, bmi: calcBMI(currentUser.weight, currentUser.height), weight: currentUser.weight, date: getTodayStr() });
        }
    }
    persistCurrentUser();
    updateXPUI();
}

function updateXPUI() {
    if (!currentUser) return;
    const lvl = getLevelFromXP(currentUser.xp), t = tierInfo(lvl);
    $('xp-level').textContent = 'LVL ' + lvl;
    $('xp-tier-name').textContent = t.short;
    $('xp-bar').style.width = (currentUser.xp % 100) + '%';
    $('xp-points').textContent = (currentUser.xp % 100) + ' / 100 XP';
    $('streak-count').textContent = '🔥 ' + calculateStreak() + 'd';
    $('mobile-tier-pill').textContent = 'LVL ' + lvl;
    $('nav-name').textContent = currentUser.name;
    $('nav-usn').textContent = currentUser.usn;
    $('nav-avatar').textContent = currentUser.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

function touch() {
    currentUser.lastSeen = Date.now();
    persistCurrentUser();
    const el = $('last-seen-time');
    if (el) el.textContent = new Date(currentUser.lastSeen).toLocaleString();
}

/* ====================== NAVIGATION ====================== */
function navigateTo(id) {
    document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
    $(id).classList.remove('hidden');
    document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.page === id));
    window.scrollTo(0, 0);
    if (!currentUser) return;
    if (id === 'home-page') renderHome();
    if (id === 'log-page') renderLog();
    if (id === 'meals-page') renderMeals();
    if (id === 'flex-page') { drawFlexCard(); renderFeed(); }
    if (id === 'diary-page') renderDiary();
    if (id === 'profile-page') renderProfile();
    if (id === 'alerts-page') renderReminders();
}

/* ====================== HOME ====================== */
function selectGoal(g) {
    currentUser.goal = g;
    persistCurrentUser();
    renderHome();
    // jump to the quick targets as soon as a goal is picked
    const targets = $('home-goal-title').closest('.card');
    if (targets) setTimeout(() => targets.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
}

function renderHome() {
    const g = currentUser.goal, t = getTargets();
    ['bulk', 'cut', 'shape'].forEach(k => $('card-' + k).classList.toggle('selected', k === g));
    $('home-goal-title').textContent = GOAL_NAMES[g];
    $('home-target-cals').textContent = t.cals + ' kcal';
    $('home-target-protein').textContent = t.protein + ' g';
    $('home-target-water').textContent = t.water + ' L';
    $('goal-blueprint-content').innerHTML = BLUEPRINTS[g].map(x => '<div class="bp-item">' + x + '</div>').join('');
    $('meal-goal-label').textContent = GOAL_NAMES[g].toUpperCase();
    renderQuests();
}

function renderQuests() {
    const l = dayLog(getTodayStr()), t = getTargets();
    const mins = l.acts.reduce((s, a) => s + a.mins, 0);
    const q = [
        { t: '💧 Drink ' + Math.min(2, t.water) + ' L of water', done: l.water >= Math.min(2, t.water) },
        { t: '🍽️ Log 3 meals', done: l.food.filter(f => !f.skipped).length >= 3 },
        { t: '🚶 Move for 20+ minutes', done: mins >= 20 },
        { t: '😴 Log last night\'s sleep', done: !!l.sleep }
    ];
    $('home-quests-list').innerHTML = q.map(x =>
        '<div class="quest-item ' + (x.done ? 'done' : '') + '"><span>' + x.t + '</span><span>' + (x.done ? '✅' : '⬜') + '</span></div>').join('');
}

/* Pomodoro */
function renderPomo() {
    $('pomo-display').textContent = pad(Math.floor(pomoSeconds / 60)) + ':' + pad(pomoSeconds % 60);
    $('pomo-start-btn').textContent = pomoInterval ? '⏸ Pause' : '▶ Start Sprint';
}
function togglePomodoro() {
    if (pomoInterval) { clearInterval(pomoInterval); pomoInterval = null; renderPomo(); return; }
    pomoInterval = setInterval(() => {
        pomoSeconds--;
        if (pomoSeconds <= 0) {
            clearInterval(pomoInterval); pomoInterval = null; pomoSeconds = 25 * 60;
            renderPomo();
            addXP(15);
            alert('Sprint complete! Drink a glass of water and stretch for 2 minutes. +15 XP');
            return;
        }
        renderPomo();
    }, 1000);
    renderPomo();
}
function resetPomodoro() { clearInterval(pomoInterval); pomoInterval = null; pomoSeconds = 25 * 60; renderPomo(); }
function completeSprintEarly() { resetPomodoro(); addXP(15); touch(); }

/* ====================== DAILY LOG ====================== */
function dayLog(d) {
    if (!currentUser.logs[d]) currentUser.logs[d] = { food: [], water: 0, acts: [], sleep: null };
    return currentUser.logs[d];
}
function activeDate() { return ($('log-date-picker') && $('log-date-picker').value) || getTodayStr(); }
function hasActivity(l) { return l && (l.food.length || l.water > 0 || l.acts.length || l.sleep); }

function calculateStreak() {
    if (!currentUser) return 0;
    const has = d => hasActivity(currentUser.logs[dateStr(d)]);
    const d = new Date();
    if (!has(d)) d.setDate(d.getDate() - 1);
    let s = 0;
    while (has(d)) { s++; d.setDate(d.getDate() - 1); }
    return s;
}

function pct(v, max) { return Math.max(0, Math.min(100, max ? (v / max) * 100 : 0)) + '%'; }

function renderLog() {
    const d = activeDate(), l = dayLog(d), t = getTargets();
    $('today-date').textContent = d;
    const cals = l.food.reduce((s, f) => s + f.cals, 0);
    const mins = l.acts.reduce((s, a) => s + a.mins, 0);
    const steps = l.acts.reduce((s, a) => s + a.steps, 0);
    const sl = l.sleep ? l.sleep.hours : 0;

    $('sum-cals').textContent = cals + ' / ' + t.cals;
    $('sum-water').textContent = l.water.toFixed(2) + ' / ' + t.water + ' L';
    $('sum-act').textContent = mins + 'm • ' + steps + ' steps';
    $('sum-sleep').textContent = sl + ' / 8 hrs';
    $('bar-cals').style.width = pct(cals, t.cals);
    $('bar-water').style.width = pct(l.water, t.water);
    $('bar-act').style.width = pct(mins, 45);
    $('bar-sleep').style.width = pct(sl, 8);

    $('water-display').textContent = l.water.toFixed(2) + ' L';
    const left = Math.max(0, t.water - l.water);
    $('water-remaining').textContent = l.water === 0 ? 'Start sipping!' : left > 0 ? left.toFixed(2) + ' L to go. Keep going!' : 'Goal reached! Great hydration 💧';

    $('today-food-list').innerHTML = l.food.map((f, i) =>
        '<li><span>' + (f.skipped ? '<span class="skipped-tag">Skipped</span> ' + esc(f.slot) : esc(f.slot) + ': ' + esc(f.item)) +
        '</span><span>' + (f.skipped ? '' : f.cals + ' kcal ') + '<button class="del-btn" onclick="deleteLog(\'food\',' + i + ')">✕</button></span></li>').join('');
    $('today-act-list').innerHTML = l.acts.map((a, i) =>
        '<li><span>' + esc(a.type) + '</span><span>' + a.mins + 'm' + (a.steps ? ' • ' + a.steps + ' steps' : '') +
        ' <button class="del-btn" onclick="deleteLog(\'acts\',' + i + ')">✕</button></span></li>').join('');
    $('today-sleep-status').textContent = l.sleep ? l.sleep.hours + ' hrs logged (' + l.sleep.quality + ') for this date.' : '0 hrs logged for this date.';
    renderTips(l, t, cals, mins);
    updateXPUI();
}

function deleteLog(kind, i) {
    dayLog(activeDate())[kind].splice(i, 1);
    persistCurrentUser(); renderLog();
}

function renderTips(l, t, cals, mins) {
    const tips = [];
    if (l.water < t.water / 2) tips.push('💧 You are under half your water goal. Drink a glass now.');
    else if (l.water >= t.water) tips.push('💧 Hydration goal done. Nice work!');
    if (!l.sleep) tips.push('😴 Log last night\'s sleep to keep your recovery on track.');
    else if (l.sleep.hours < 6) tips.push('😴 Under 6 hours of sleep. Aim for an earlier bedtime tonight.');
    if (mins < 20) tips.push('🚶 Even a 15-minute walk between classes counts. Move a bit today.');
    if (cals && cals < t.cals * 0.5) tips.push('🍽️ You have eaten less than half your target. Do not skip meals before labs.');
    if (currentUser.goal === 'cut') tips.push('🔥 Cutting tip: pick sprouts, eggs or soya over fried snacks.');
    if (currentUser.goal === 'bulk') tips.push('💪 Bulking tip: add a glass of milk or a handful of peanuts at night.');
    if (currentUser.goal === 'shape') tips.push('⚡ Consistency beats intensity. Log something every day.');
    $('personalized-tips').innerHTML = tips.map(x => '<div class="tip-item">' + x + '</div>').join('');
}

function slotForNow() {
    const h = new Date().getHours();
    return h < 11 ? 'Breakfast' : h < 15 ? 'Lunch' : h < 18 ? 'Evening Snack' : h < 22 ? 'Dinner' : 'Late-Night Study Fuel';
}

function addFood(slot, item, cals) {
    dayLog(activeDate()).food.push({ slot, item, cals });
    persistCurrentUser(); touch(); addXP(20); renderLog();
}

function logSkippedMeal() {
    dayLog(activeDate()).food.push({ slot: $('food-slot').value, item: 'Skipped', cals: 0, skipped: true });
    persistCurrentUser(); touch(); renderLog();
}

function addWater(litres) {
    const l = dayLog(activeDate());
    l.water = Math.max(0, Math.round((l.water + litres) * 100) / 100);
    persistCurrentUser(); touch();
    if (litres > 0) addXP(10);
    if (!$('log-page').classList.contains('hidden')) renderLog();
}

function initLogForms() {
    $('log-date-picker').addEventListener('change', renderLog);
    $('food-form').addEventListener('submit', e => {
        e.preventDefault();
        const item = $('food-item').value.trim(), cals = Number($('food-cals').value) || 0;
        if (!item && !cals) return;
        addFood($('food-slot').value, item || 'Meal', cals);
        $('food-form').reset();
    });
    $('activity-form').addEventListener('submit', e => {
        e.preventDefault();
        dayLog(activeDate()).acts.push({ type: $('act-type').value, mins: Number($('act-duration').value) || 0, steps: Number($('act-steps').value) || 0 });
        persistCurrentUser(); touch(); addXP(30); renderLog();
        $('activity-form').reset();
    });
    $('sleep-form').addEventListener('submit', e => {
        e.preventDefault();
        const l = dayLog(activeDate()), first = !l.sleep;
        l.sleep = { hours: Number($('sleep-hours').value) || 0, quality: $('sleep-quality').value };
        persistCurrentUser(); touch();
        if (first) addXP(25);
        renderLog();
        $('sleep-form').reset();
    });
}

/* YouTube video for each recipe (11-character ID from youtube.com/watch?v=ID).
   The video thumbnail is shown on the card; if it fails to load, the flat food picture is the fallback.
   To swap a video, replace the ID. 'Watch Recipe' opens YouTube search if an ID is empty. */
const MEAL_VIDEOS = {
    "Paneer Peanut Rice Bowl": '0NHuolrs7uk',
    "Paneer Tikka with Mint Chutney": 'nGBYxvQYp7s',
    "Soya Chunk Pulao": 'xgQcisgUngA',
    "Soya Chunk Curry with Roti": 'NfxYdo8mbUU',
    "Besan Chilla with Paneer": 'gnuyZJm40mQ',
    "Chicken Rice Bowl": 'QgD1wmccOPA',
    "Egg Bhurji with 4 Rotis": 'glUEnS8J84Q',
    "Boiled Eggs & Banana Plate": 'Nr_f9HUPDuc',
    "Chicken Curry with Rice": 'aKlxMWn2QoY',
    "Egg Fried Rice Power Bowl": 'a7NtNxzROpI',
    "Paneer Moong Dal Chilla": 'SOaYMjHD4D4',
    "Paneer Bhurji with Roti": 'LQDT85aOLlE',
    "Soya Chunk Salad Bowl": 'yL0t4ZgBH4o',
    "Paneer Tikka Salad": 'xsq-_L7I7nY',
    "Sprouts Paneer Chaat": 'ipTcjSd84Qw',
    "Egg White Veg Omelette": 'qkIMwl1Uct4',
    "Grilled Chicken Salad": 'ZEYfS3ReDgo',
    "Chicken Soup Bowl": 'T4pzDUuPrg0',
    "Egg Bhurji Veg Bowl": 'qmVSJT7cxQ0',
    "Tandoori-Style Chicken with Roti": 'gDOPygl_VoY',
    "Soya Keema with Roti": 'mrGXAVUraL4',
    "Veggie Paneer Rice Bowl": 'AVJiW78ZqbI',
    "Greek Yogurt Oats Protein Bowl": 'Bd0SpQ62hPY',
    "Paneer Veg Wrap": 'XOYiMVnBxTk',
    "Chickpea Paneer Salad": 'peki6OWrvoY',
    "Egg Bhurji Sandwich": 'ENrNZVq96cI',
    "Chicken Veg Stir Fry with Rice": 'ktbVNOoo8RI',
    "Egg Curry with Roti": 'FtCdvlVhzds',
    "Chicken Sandwich": '70DNibhleL0',
    "Masala Omelette & Toast": 'Mle9Vks2u84'
};


/* Clean flat food pictures for the meal cards: just the dish on a plate, no people, no text, no watermarks.
   (Replaces the YouTube thumbnails, which often show presenters and channel logos.) */
const FOOD_INK = '#17423f';
function foodKind(name, emoji) {
    const n = name.toLowerCase();
    if (n.includes('idli')) return 'idli';
    if (n.includes('soup')) return 'soup';
    if (n.includes('omelette') || n.includes('bhurji') && n.includes('egg')) return 'omelette';
    if (n.includes('sandwich')) return 'sandwich';
    if (n.includes('wrap')) return 'wrap';
    if (n.includes('shake')) return 'shake';
    if (n.includes('chilla')) return 'chilla';
    if (n.includes('salad') || n.includes('sprouts')) return 'salad';
    if (n.includes('oats') || n.includes('curd') && n.includes('bowl')) return 'oats';
    if (n.includes('tandoori') || n.includes('grilled')) return 'chicken';
    if (n.includes('curry') || n.includes('rajma')) return 'curry';
    if (n.includes('boiled egg') || n.includes('eggs')) return 'eggs';
    if (n.includes('paneer bhurji')) return 'bhurji';
    return 'rice';
}
function foodArt(name, emoji) {
    const k = foodKind(name, emoji);
    const bg = { idli: '#e6f5ec', soup: '#ffeab8', omelette: '#fff1cc', sandwich: '#ffe3da', wrap: '#e6f5ec', shake: '#eadff8', chilla: '#fff1cc', salad: '#dff3e6', oats: '#eadff8', chicken: '#ffe3da', curry: '#ffeab8', eggs: '#d5f0ee', bhurji: '#ffeab8', rice: '#d5f0ee' }[k];
    const plate = (cx, cy, rx, ry) => '<ellipse cx="' + cx + '" cy="' + (cy + 5) + '" rx="' + rx + '" ry="' + ry + '" fill="#17423f" opacity=".1"/><ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="#fff"/><ellipse cx="' + cx + '" cy="' + cy + '" rx="' + (rx - 12) + '" ry="' + (ry - 8) + '" fill="#f1f8f5"/>';
    const bowl = (col, rim) => '<ellipse cx="160" cy="146" rx="88" ry="8" fill="#17423f" opacity=".1"/><path d="M72 84 H248 Q244 150 160 150 Q76 150 72 84Z" fill="' + col + '"/><ellipse cx="160" cy="84" rx="88" ry="16" fill="' + rim + '"/>';
    let o = '';
    if (k === 'rice' || k === 'curry') {
        const food = k === 'rice' ? '#fffdf5' : '#e9852f';
        o = bowl('#217a5b', '#2f8f6b') + '<ellipse cx="160" cy="84" rx="78" ry="12" fill="' + food + '"/>' +
            (k === 'rice'
                ? '<ellipse cx="160" cy="70" rx="52" ry="22" fill="#fffdf5"/><rect x="138" y="52" width="18" height="14" rx="4" fill="#f2b134"/><rect x="164" y="48" width="18" height="14" rx="4" fill="#f2b134"/><circle cx="196" cy="70" r="7" fill="#6dbb6a"/><circle cx="120" cy="74" r="7" fill="#6dbb6a"/><circle cx="182" cy="80" r="6" fill="#e5533d"/>'
                : '<ellipse cx="160" cy="82" rx="64" ry="9" fill="#d9583a"/><circle cx="130" cy="82" r="9" fill="#a3411f"/><circle cx="170" cy="80" r="9" fill="#a3411f"/><circle cx="200" cy="84" r="7" fill="#f2b134"/>');
    } else if (k === 'soup') {
        o = bowl('#d9583a', '#e5714f') + '<ellipse cx="160" cy="84" rx="78" ry="12" fill="#f2b134"/><circle cx="135" cy="82" r="7" fill="#fff1cc"/><circle cx="165" cy="85" r="8" fill="#e9a97c"/><circle cx="190" cy="81" r="6" fill="#6dbb6a"/>';
    } else if (k === 'oats') {
        o = bowl('#8e6bbf', '#a68acf') + '<ellipse cx="160" cy="84" rx="78" ry="12" fill="#fff6e0"/><circle cx="130" cy="80" r="11" fill="#f9dc6a"/><circle cx="162" cy="84" r="11" fill="#f9dc6a"/><circle cx="194" cy="80" r="11" fill="#f9dc6a"/><circle cx="150" cy="76" r="4" fill="#c9507a"/><circle cx="178" cy="78" r="4" fill="#c9507a"/>';
    } else if (k === 'salad') {
        o = bowl('#2f8f6b', '#3aa27b') + '<ellipse cx="160" cy="80" rx="82" ry="22" fill="#6dbb6a"/><ellipse cx="130" cy="68" rx="26" ry="12" fill="#8fd18a"/><ellipse cx="190" cy="70" rx="26" ry="12" fill="#8fd18a"/><circle cx="150" cy="72" r="9" fill="#e5533d"/><circle cx="178" cy="66" r="8" fill="#e5533d"/><circle cx="162" cy="82" r="7" fill="#f9dc6a"/><circle cx="205" cy="82" r="6" fill="#fff1cc"/>';
    } else if (k === 'shake') {
        o = '<ellipse cx="160" cy="152" rx="46" ry="7" fill="#17423f" opacity=".1"/><path d="M118 40 H202 L192 148 Q160 158 128 148Z" fill="#fff" stroke="' + FOOD_INK + '" stroke-width="3"/><path d="M122 66 H198 L190 144 Q160 152 130 144Z" fill="#f2d49b"/><path d="M122 66 H198 L196 78 Q160 90 124 78Z" fill="#fff6e0"/><rect x="170" y="14" width="8" height="70" rx="4" fill="#d9583a" transform="rotate(12 174 50)"/><circle cx="150" cy="106" r="8" fill="#f9dc6a" opacity=".9"/><circle cx="176" cy="122" r="7" fill="#f9dc6a" opacity=".9"/>';
    } else if (k === 'chilla') {
        o = plate(160, 100, 104, 42) + '<ellipse cx="160" cy="104" rx="64" ry="22" fill="#d9a54a"/><ellipse cx="160" cy="96" rx="64" ry="22" fill="#e8bd62"/><ellipse cx="160" cy="88" rx="64" ry="22" fill="#f2cf7f"/><circle cx="140" cy="86" r="6" fill="#6dbb6a"/><circle cx="170" cy="82" r="6" fill="#e5533d"/><circle cx="184" cy="92" r="5" fill="#6dbb6a"/><rect x="148" y="92" width="14" height="10" rx="3" fill="#fff6e0"/>';
    } else if (k === 'omelette' || k === 'eggs') {
        if (k === 'omelette') {
            o = plate(160, 100, 104, 42) + '<path d="M96 100 Q100 66 160 66 Q220 66 224 100 Q220 124 160 124 Q100 124 96 100Z" fill="#f9dc6a"/><path d="M110 98 Q160 70 210 98 Q160 112 110 98Z" fill="#f2c94c"/><circle cx="140" cy="94" r="5" fill="#6dbb6a"/><circle cx="172" cy="90" r="5" fill="#e5533d"/><circle cx="190" cy="102" r="4" fill="#6dbb6a"/><rect x="232" y="84" width="46" height="30" rx="8" fill="#e8bd62" transform="rotate(-8 255 99)"/>';
        } else {
            const egg = x => '<ellipse cx="' + x + '" cy="96" rx="30" ry="40" fill="#fff"/><ellipse cx="' + x + '" cy="102" rx="14" ry="18" fill="#f9c846"/>';
            o = plate(160, 100, 104, 42) + egg(120) + egg(176) + '<path d="M214 86 q22 -12 40 4 q-4 22 -36 20Z" fill="#f9dc6a"/><circle cx="240" cy="94" r="3" fill="#a3411f"/>';
        }
    } else if (k === 'sandwich') {
        const tri = (x, y) => '<path d="M' + x + ' ' + (y + 54) + ' L' + (x + 62) + ' ' + y + ' L' + (x + 124) + ' ' + (y + 54) + 'Z" fill="#f2cf7f"/><path d="M' + (x + 8) + ' ' + (y + 54) + ' L' + (x + 62) + ' ' + (y + 12) + ' L' + (x + 116) + ' ' + (y + 54) + 'Z" fill="#6dbb6a"/><path d="M' + (x + 16) + ' ' + (y + 54) + ' L' + (x + 62) + ' ' + (y + 20) + ' L' + (x + 108) + ' ' + (y + 54) + 'Z" fill="#e5533d"/><path d="M' + (x + 24) + ' ' + (y + 54) + ' L' + (x + 62) + ' ' + (y + 28) + ' L' + (x + 100) + ' ' + (y + 54) + 'Z" fill="#fff1cc"/>';
        o = plate(160, 106, 112, 46) + tri(98, 56) + '<rect x="98" y="108" width="124" height="14" rx="6" fill="#e8bd62"/>';
    } else if (k === 'wrap') {
        o = plate(160, 104, 108, 44) + '<rect x="92" y="70" width="136" height="48" rx="24" fill="#f2cf7f"/><ellipse cx="228" cy="94" rx="14" ry="24" fill="#fff6e0"/><circle cx="228" cy="90" r="6" fill="#6dbb6a"/><circle cx="226" cy="100" r="5" fill="#e5533d"/><path d="M100 84 H210" stroke="#d9a54a" stroke-width="3" opacity=".5"/>';
    } else if (k === 'chicken') {
        const leg = (x, y, r) => '<g transform="rotate(' + r + ' ' + x + ' ' + y + ')"><rect x="' + (x - 6) + '" y="' + y + '" width="12" height="46" rx="6" fill="#fff6e0"/><ellipse cx="' + x + '" cy="' + y + '" rx="26" ry="32" fill="#d9783a"/><ellipse cx="' + (x - 8) + '" cy="' + (y - 10) + '" rx="8" ry="12" fill="#e89a58"/></g>';
        o = plate(160, 106, 112, 46) + leg(126, 64, -20) + leg(186, 60, 18) + '<circle cx="232" cy="110" r="10" fill="#6dbb6a"/><circle cx="92" cy="112" r="9" fill="#e5533d"/>';
    } else if (k === 'idli') {
        const idli = x => '<ellipse cx="' + x + '" cy="90" rx="30" ry="22" fill="#e3dcc6"/><ellipse cx="' + x + '" cy="82" rx="30" ry="20" fill="#f6f1e1"/><ellipse cx="' + x + '" cy="76" rx="20" ry="9" fill="#fffdf5"/>';
        o = plate(160, 104, 112, 46) + idli(116) + idli(172) + '<path d="M206 108 a26 14 0 1 0 50 0z" fill="#d9783a"/><ellipse cx="231" cy="108" rx="25" ry="7" fill="#e89a58"/>';
    } else if (k === 'bhurji') {
        o = plate(160, 102, 112, 46) + '<path d="M92 104 Q96 70 150 72 Q196 70 208 100 Q198 126 150 126 Q100 126 92 104Z" fill="#f2c94c"/><circle cx="130" cy="94" r="6" fill="#e5533d"/><circle cx="160" cy="88" r="5" fill="#6dbb6a"/><circle cx="178" cy="106" r="6" fill="#e5533d"/><circle cx="224" cy="96" r="30" fill="#e8bd62"/><circle cx="224" cy="96" r="22" fill="#f2cf7f"/>';
    }
    return '<svg viewBox="0 0 480 175" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + esc(name) + '" style="width:100%;height:100%;display:block">' +
        '<rect width="480" height="175" fill="' + bg + '"/><rect y="132" width="480" height="43" fill="#fff" opacity=".5"/><g transform="translate(80 0)">' + o + '</g></svg>';
}

/* ====================== MEALS ====================== */
function setDietType(t) {
    dietType = t;
    ['veg', 'nonveg', 'both'].forEach(k => $('diet-' + k).classList.toggle('active', k === t));
    renderMeals();
}
const stem = s => s.trim().toLowerCase().replace(/s$/, '');

function renderMeals() {
    if (!currentUser) return;
    const pool = MEALS[currentUser.goal];
    let list = [];
    if (dietType !== 'nonveg') list = list.concat(pool.veg.map(m => ({ m, type: 'veg' })));
    if (dietType !== 'veg') list = list.concat(pool.nonveg.map(m => ({ m, type: 'nonveg' })));

    const tokens = $('ingredient-filter').value.split(',').map(stem).filter(Boolean);
    list = list.map(x => {
        const ings = x.m[4].split(',').map(stem);
        const hit = tokens.filter(t => ings.some(i => i.includes(t) || t.includes(i))).length;
        return Object.assign(x, { match: tokens.length ? Math.round((hit / tokens.length) * 100) : null, hit });
    });
    if (tokens.length) list = list.filter(x => x.hit > 0).sort((a, b) => b.hit - a.hit);

    shownMeals = list;
    $('meals-grid').innerHTML = list.length ? list.map((x, i) => {
        const [name, emoji, kcal, prot, ings] = x.m;
        const vid = MEAL_VIDEOS[name];
        const yt = vid ? 'https://www.youtube.com/watch?v=' + vid : 'https://www.youtube.com/results?search_query=' + encodeURIComponent(name + ' recipe');
        return '<div class="meal-card"><div class="meal-img-wrap" style="position:relative">' + foodArt(name, emoji) +
            (vid ? '<a href="' + yt + '" target="_blank" rel="noopener" aria-label="Watch ' + esc(name) + ' recipe video" style="position:absolute;inset:0"><img src="https://i.ytimg.com/vi/' + vid + '/maxresdefault.jpg" alt="' + esc(name) + ' recipe video thumbnail" loading="lazy" onerror="if(!this.dataset.f){this.dataset.f=1;this.src=this.src.replace(\'maxresdefault\',\'hqdefault\')}else{this.remove()}" style="width:100%;height:100%;object-fit:cover;display:block"><span style="position:absolute;right:10px;bottom:10px;width:38px;height:38px;border-radius:50%;background:#217a5b;color:#fff;display:grid;place-items:center;font-size:.9rem;box-shadow:0 4px 10px rgba(23,66,63,.25)">▶</span></a>' : '') +
            '<span class="meal-badge">' + (x.type === 'veg' ? '🟢 Veg' : '🔴 Non-Veg') + '</span>' +
            (x.match !== null ? '<span class="match-badge">' + x.match + '% match</span>' : '') + '</div>' +
            '<div class="meal-body"><div><h3>' + esc(name) + '</h3><div class="meal-macros"><span>🔥 ' + kcal + ' kcal</span><span>💪 ' + prot + ' g protein</span></div>' +
            '<p class="meal-ingredients">Ingredients: ' + esc(ings.replace(/,/g, ', ')) + '</p></div>' +
            '<div class="meal-actions"><a class="yt-btn" target="_blank" rel="noopener" href="' + yt + '">▶ Watch Recipe</a>' +
            '<button type="button" class="btn-outline" onclick="logMealFromCard(' + i + ')">+ Log</button></div></div></div>';
    }).join('') : '<p class="muted">No meals match those ingredients. Try adding eggs, rice, paneer or oats.</p>';
}
function appendIngredient(x) {
    const el = $('ingredient-filter');
    el.value = el.value.trim() ? el.value.replace(/,\s*$/, '') + ', ' + x : x;
    renderMeals();
}
function clearIngredientFilter() { $('ingredient-filter').value = ''; renderMeals(); }
function logMealFromCard(i) {
    const m = shownMeals[i].m;
    addFood(slotForNow(), m[0], m[2]);
}

/* ====================== FLEX ZONE ====================== */
function drawFlexCard() {
    const c = $('flexCanvas'), x = c.getContext('2d');
    const lvl = getLevelFromXP(currentUser.xp), t = tierInfo(lvl), l = dayLog(getTodayStr());
    const g = x.createLinearGradient(0, 0, 540, 320);
    g.addColorStop(0, '#23825f'); g.addColorStop(1, '#ee8b60');
    x.fillStyle = g; x.fillRect(0, 0, 540, 320);
    x.fillStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.arc(470, 60, 120, 0, 7); x.fill();
    x.fillStyle = '#fff';
    x.font = '700 16px monospace'; x.fillText('⚡ FITHUB // CAMPUS FLEX', 28, 40);
    x.font = '800 34px sans-serif'; x.fillText(currentUser.name, 28, 92);
    x.font = '600 20px sans-serif'; x.fillText(t.icon + ' ' + t.name + '  •  Level ' + lvl, 28, 128);
    const mins = l.acts.reduce((s, a) => s + a.mins, 0);
    const stats = [['🔥 Streak', calculateStreak() + ' days'], ['💧 Water', l.water.toFixed(1) + ' L'], ['🏃 Active', mins + ' min'], ['😴 Sleep', (l.sleep ? l.sleep.hours : 0) + ' h']];
    stats.forEach((s, i) => {
        const px = 28 + (i % 2) * 250, py = 175 + Math.floor(i / 2) * 70;
        x.font = '500 15px sans-serif'; x.fillText(s[0], px, py);
        x.font = '800 28px sans-serif'; x.fillText(s[1], px, py + 32);
    });
    x.font = '500 13px monospace'; x.fillText(getTodayStr() + '  •  ' + currentUser.xp + ' XP', 28, 305);
}
function downloadFlexCard() {
    drawFlexCard();
    const a = document.createElement('a');
    a.download = 'fithub-flex.png'; a.href = $('flexCanvas').toDataURL('image/png'); a.click();
}
function postFlexToFeed() {
    const lvl = getLevelFromXP(currentUser.xp), l = dayLog(getTodayStr());
    currentUser.feed.unshift({
        id: 'u' + Date.now(), name: currentUser.name + ' (you)', tier: tierInfo(lvl).short, streak: calculateStreak(),
        text: 'Level ' + lvl + ' • ' + l.water.toFixed(1) + ' L water • ' + l.acts.reduce((s, a) => s + a.mins, 0) + ' min active today 💪', kudos: 0
    });
    const first = currentUser.flexXpDate !== getTodayStr();
    currentUser.flexXpDate = getTodayStr();
    persistCurrentUser();
    if (first) addXP(20);
    renderFeed();
}
function renderFeed() {
    $('squad-feed').innerHTML = currentUser.feed.concat(SAMPLE_FEED).map(p => {
        const liked = !!currentUser.kudos[p.id];
        return '<div class="feed-item"><div class="feed-top"><strong>' + esc(p.name) + '</strong><span class="mono small muted">' + esc(p.tier) + ' • 🔥' + p.streak + 'd</span></div>' +
            '<p>' + esc(p.text) + '</p><button type="button" class="kudos-btn ' + (liked ? 'liked' : '') + '" onclick="giveKudos(\'' + p.id + '\')">🔥 Kudos ' + (p.kudos + (liked ? 1 : 0)) + '</button></div>';
    }).join('');
}
function giveKudos(id) {
    currentUser.kudos[id] = !currentUser.kudos[id];
    persistCurrentUser(); renderFeed();
}

/* ====================== DIARY ====================== */
function changeCalMonth(n) { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + n, 1); renderDiary(); }

function renderDiary() {
    const y = calMonth.getFullYear(), m = calMonth.getMonth();
    $('cal-month-label').textContent = calMonth.toLocaleString('en', { month: 'long', year: 'numeric' });
    const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
    let h = '';
    for (let i = 0; i < first; i++) h += '<div class="cal-day cal-empty"></div>';
    for (let d = 1; d <= days; d++) {
        const k = y + '-' + pad(m + 1) + '-' + pad(d);
        const has = (currentUser.diary[k] || []).length;
        h += '<div class="cal-day ' + (k === selectedDiaryDate ? 'selected ' : '') + (has ? 'has-note' : '') + '" onclick="selectDiaryDate(\'' + k + '\')">' + d + '</div>';
    }
    $('cal-days-grid').innerHTML = h;
    $('diary-selected-date').textContent = selectedDiaryDate;
    const items = currentUser.diary[selectedDiaryDate] || [];
    $('diary-list').innerHTML = items.length ? items.map((n, i) =>
        '<li><span class="' + (n.done ? 'todo-done' : '') + '" style="cursor:pointer" onclick="toggleDiary(' + i + ')">' +
        (n.type === 'todo' ? (n.done ? '✅ ' : '⬜ ') : '📝 ') + esc(n.text) + ' <small class="muted">[' + esc(n.tag) + ']</small></span>' +
        '<button class="del-btn" onclick="deleteDiary(' + i + ')">✕</button></li>').join('') : '<li class="muted">Nothing saved for this date yet.</li>';
}
function selectDiaryDate(k) { selectedDiaryDate = k; renderDiary(); }
function toggleDiary(i) { const n = currentUser.diary[selectedDiaryDate][i]; if (n.type === 'todo') n.done = !n.done; persistCurrentUser(); renderDiary(); }
function deleteDiary(i) { currentUser.diary[selectedDiaryDate].splice(i, 1); persistCurrentUser(); renderDiary(); }
function initDiary() {
    $('diary-form').addEventListener('submit', e => {
        e.preventDefault();
        (currentUser.diary[selectedDiaryDate] = currentUser.diary[selectedDiaryDate] || []).push({
            type: $('diary-type').value, tag: $('diary-tag').value, text: $('diary-text').value.trim(), done: false
        });
        persistCurrentUser(); touch(); $('diary-text').value = ''; renderDiary();
    });
}

/* ====================== PROFILE & CHARTS ====================== */
function togglePresentationSample() {
    presentationMode = !presentationMode;
    $('demo-bmi-btn').textContent = presentationMode ? '✖ Exit Presentation Sample' : '🎓 Demo Presentation Sample (BMI & Charts)';
    renderProfile();
}

function renderProfile() {
    const lvl = getLevelFromXP(currentUser.xp), t = tierInfo(lvl);
    $('profile-tier-icon').textContent = t.icon;
    $('profile-level-big').textContent = 'LEVEL ' + lvl;
    $('profile-tier-title').textContent = t.name;
    $('profile-tier-next').textContent = t.next;
    document.querySelectorAll('.tr-chip').forEach(c => c.classList.toggle('unlocked', lvl >= Number(c.dataset.min)));

    let start = currentUser.bmiStart, latest = calcBMI(currentUser.weight, currentUser.height), hist = currentUser.bmiHistory.slice();
    if (presentationMode) {
        start = 27.4; latest = 24.2;
        hist = [{ level: 3, bmi: 26.5, date: 'sample' }, { level: 6, bmi: 25.4, date: 'sample' }, { level: 9, bmi: 24.2, date: 'sample' }];
    }
    $('bmi-initial').textContent = start; $('bmi-initial-cat').textContent = bmiCat(start);
    $('bmi-latest').textContent = latest; $('bmi-latest-cat').textContent = bmiCat(latest);

    const nextLvl = (Math.floor(lvl / 3) + 1) * 3;
    $('bmi-checkpoint-box').innerHTML = '<div class="bp-item">Next BMI checkpoint at <strong>Level ' + nextLvl + '</strong> (' + (nextLvl * 100 - currentUser.xp) + ' XP away). Change since start: <strong>' + (latest - start > 0 ? '+' : '') + (Math.round((latest - start) * 10) / 10) + '</strong></div>';
    $('bmi-history-list').innerHTML = '<li><span>Start (Lv 0)</span><span class="mono">' + start + ' • ' + bmiCat(start) + '</span></li>' +
        hist.map(h => '<li><span>Checkpoint Lv ' + h.level + ' <small class="muted">' + h.date + '</small></span><span class="mono">' + h.bmi + ' • ' + bmiCat(h.bmi) + '</span></li>').join('');

    $('prof-age').value = currentUser.age; $('prof-gender').value = currentUser.gender;
    $('prof-height').value = currentUser.height; $('prof-weight').value = currentUser.weight;
    $('prof-activity').value = String(currentUser.activity);
    renderCharts();
}

function setChartRange(n) {
    chartRange = n;
    $('btn-weekly').classList.toggle('active', n === 7);
    $('btn-monthly').classList.toggle('active', n === 30);
    renderCharts();
}

function renderCharts() {
    if (typeof Chart === 'undefined') return;
    const labels = [], cals = [], water = [], sleep = [], act = [];
    const rnd = i => Math.abs(Math.sin(i * 12.9898 + 7.233) * 43758.5453) % 1;
    for (let i = chartRange - 1; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        labels.push(chartRange === 7 ? d.toLocaleString('en', { weekday: 'short' }) : pad(d.getDate()) + '/' + pad(d.getMonth() + 1));
        if (presentationMode) {
            const k = i + chartRange;
            cals.push(Math.round(1800 + rnd(k) * 700)); water.push(Math.round((1.5 + rnd(k + 1) * 2) * 10) / 10);
            sleep.push(Math.round((5.5 + rnd(k + 2) * 3) * 10) / 10); act.push(Math.round(15 + rnd(k + 3) * 60));
        } else {
            const l = currentUser.logs[dateStr(d)];
            cals.push(l ? l.food.reduce((s, f) => s + f.cals, 0) : 0);
            water.push(l ? l.water : 0);
            sleep.push(l && l.sleep ? l.sleep.hours : 0);
            act.push(l ? l.acts.reduce((s, a) => s + a.mins, 0) : 0);
        }
    }
    const mk = (id, type, label, data, color) => {
        if (charts[id]) charts[id].destroy();
        charts[id] = new Chart($(id), {
            type, data: { labels, datasets: [{ label, data, borderColor: color, backgroundColor: color + '55', tension: 0.3, fill: type === 'line', borderRadius: 6 }] },
            options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
        });
    };
    mk('caloriesChart', 'line', 'kcal', cals, '#ee8b60');
    mk('waterChart', 'bar', 'Litres', water, '#2f9bc4');
    mk('sleepChart', 'line', 'Hours', sleep, '#e0606f');
    mk('activityChart', 'bar', 'Minutes', act, '#23825f');
}

function initProfileForm() {
    $('profile-customize-form').addEventListener('submit', e => {
        e.preventDefault();
        Object.assign(currentUser, {
            age: Number($('prof-age').value), gender: $('prof-gender').value, height: Number($('prof-height').value),
            weight: Number($('prof-weight').value), activity: Number($('prof-activity').value)
        });
        persistCurrentUser(); touch();
        $('prof-save-msg').textContent = '✅ Saved. Targets recalculated: ' + getTargets().cals + ' kcal, ' + getTargets().protein + ' g protein.';
        renderProfile();
    });
}

/* ====================== REMINDERS ====================== */
function saveReminderSettings() {
    currentUser.reminderInterval = Number($('reminder-interval').value);
    persistCurrentUser();
}
function enableBrowserNotifications() {
    if (!('Notification' in window)) { $('notif-status').textContent = 'Notifications are not supported in this browser.'; return; }
    Notification.requestPermission().then(p => { $('notif-status').textContent = 'Notification permission: ' + p; });
}
function fireAlert(text) {
    $('inactivity-text').textContent = text;
    $('inactivity-banner').classList.remove('hidden');
    $('alert-badge').classList.remove('hidden');
    currentUser.reminders.unshift({ ts: Date.now(), text });
    currentUser.reminders = currentUser.reminders.slice(0, 30);
    persistCurrentUser();
    if ('Notification' in window && Notification.permission === 'granted') new Notification('FitHub', { body: text });
    if (!$('alerts-page').classList.contains('hidden')) renderReminders();
}
function simulateInactivityAlert() { fireAlert('Test alert: log a meal or a glass of water to keep your streak alive!'); }
function dismissBanner() { $('inactivity-banner').classList.add('hidden'); }
function renderReminders() {
    $('alert-badge').classList.add('hidden');
    $('reminder-interval').value = String(currentUser.reminderInterval);
    $('last-seen-time').textContent = new Date(currentUser.lastSeen).toLocaleString();
    $('reminder-log-list').innerHTML = currentUser.reminders.length ?
        currentUser.reminders.map(r => '<li><span>' + esc(r.text) + '</span><span class="mono small muted">' + new Date(r.ts).toLocaleString() + '</span></li>').join('') :
        '<li class="muted">No reminders yet.</li>';
    if ('Notification' in window) $('notif-status').textContent = 'Notification permission: ' + Notification.permission;
}
function startInactivityWatch() {
    clearInterval(inactivityTimer);
    inactivityTimer = setInterval(() => {
        if (!currentUser) return;
        const limit = currentUser.reminderInterval * 3600000, now = Date.now();
        if (now - currentUser.lastSeen > limit && now - (currentUser.lastAlertAt || 0) > limit) {
            currentUser.lastAlertAt = now;
            fireAlert("You haven't logged your habits for " + currentUser.reminderInterval + '+ hours. Quick log?');
        }
    }, 60000);
}

/* ====================== BOOT ====================== */
initAuth();
initLogForms();
initDiary();
initProfileForm();
renderPomo();
(function autoLogin() {
    const id = localStorage.getItem(LS_SESSION);
    const u = id && loadUsers()[id];
    if (u) startSession(u);
})();
