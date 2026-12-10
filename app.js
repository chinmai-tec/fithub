// ==================== STORAGE & GLOBAL STATE ====================
const USERS_KEY = 'fithub_kinetic_users_v2';
const SESSION_KEY = 'fithub_kinetic_session_v2';

let currentUser = null;
let currentDiet = 'veg'; // 'veg' | 'nonveg' | 'both'
let chartRange = 7;
let chartInstances = {};
let inactivityTimer = null;
let presentationDemoMode = false;

// Calendar state
let calDate = new Date();
let selectedDiaryDate = getTodayStr();

// Pomodoro state (25-minute student focus sprint)
let pomoSeconds = 25 * 60;
let pomoInterval = null;

function getUsers() { return JSON.parse(localStorage.getItem(USERS_KEY) || '{}'); }

function saveUsers(u) { localStorage.setItem(USERS_KEY, JSON.stringify(u)); }

function persistCurrentUser() {
    if (!currentUser) return;
    const users = getUsers();
    users[currentUser.id] = currentUser;
    saveUsers(users);
}

function getTodayStr() { return new Date().toISOString().split('T')[0]; }

function getSelectedDate() {
    const picker = document.getElementById('log-date-picker');
    return (picker && picker.value) ? picker.value : getTodayStr();
}

function getOrCreateLog(dateStr) {
    if (!currentUser.logs[dateStr]) {
        currentUser.logs[dateStr] = { food: [], water: 0, activities: [], sleep: null };
    }
    return currentUser.logs[dateStr];
}

// ==================== TIER BADGE SYSTEM (STARTS AT LEVEL 0) ====================
function getLevelFromXP(xp) { return Math.floor((xp || 0) / 100); }

function getTierInfo(level) {
    if (level < 3) return { name: 'Rookie (Unranked)', icon: '🔰', next: 'Reach Level 3 to unlock Bronze I!' };
    const tiers = [
        { lv: 3, name: 'Bronze I', icon: '🥉' },
        { lv: 4, name: 'Bronze II', icon: '🥉' },
        { lv: 5, name: 'Bronze III', icon: '🥉' },
        { lv: 6, name: 'Silver I', icon: '🥈' },
        { lv: 7, name: 'Silver II', icon: '🥈' },
        { lv: 8, name: 'Silver III', icon: '🥈' },
        { lv: 9, name: 'Gold I', icon: '🥇' },
        { lv: 10, name: 'Gold II', icon: '🥇' },
        { lv: 11, name: 'Gold III', icon: '🥇' },
        { lv: 12, name: 'Platinum I', icon: '💠' },
        { lv: 13, name: 'Platinum II', icon: '💠' },
        { lv: 14, name: 'Platinum III', icon: '💠' }
    ];
    if (level >= 15) return { name: 'Diamond Elite', icon: '💎', next: 'Max Tier Reached! Campus Legend.' };
    const cur = tiers.find(t => t.lv === level);
    const nxt = tiers.find(t => t.lv === level + 1) || { name: 'Diamond Elite', lv: 15 };
    return { name: cur.name, icon: cur.icon, next: `Next Tier: ${nxt.name} at Level ${nxt.lv}` };
}

// ==================== 30 MEALS DATABASE (5 VEG + 5 NON-VEG PER GOAL) ====================
const MEAL_DB = {
    bulk: {
        veg: [{
                name: 'Soya Paneer Masala Rice',
                cals: 680,
                protein: 46,
                type: 'Veg',
                img: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=600&q=80',
                ingredients: ['soya chunks', 'paneer', 'rice', 'onion', 'spices', 'curd'],
                yt: 'https://www.youtube.com/watch?v=v6POZb5JTQ0'
            },
            {
                name: 'Peanut Butter Banana Mass Shake',
                cals: 580,
                protein: 24,
                type: 'Veg',
                img: 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=600&q=80',
                ingredients: ['banana', 'oats', 'peanut butter', 'milk', 'dates'],
                yt: 'https://www.youtube.com/results?search_query=high+calorie+peanut+butter+banana+oats+shake+indian+student'
            },
            {
                name: 'High-Protein Paneer Bhurji + 3 Roti',
                cals: 650,
                protein: 34,
                type: 'Veg',
                img: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=600&q=80',
                ingredients: ['paneer', 'wheat flour', 'onion', 'tomato', 'capsicum', 'oil'],
                yt: 'https://www.youtube.com/results?search_query=easy+high+protein+paneer+bhurji+recipe+for+students'
            },
            {
                name: 'Rajma Chawal + Greek Curd Bowl',
                cals: 620,
                protein: 26,
                type: 'Veg',
                img: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80',
                ingredients: ['rajma', 'rice', 'curd', 'onion', 'tomato', 'ginger'],
                yt: 'https://www.youtube.com/watch?v=Zbufn7wSUJ4'
            },
            {
                name: 'Loaded Besan Paneer Chilla (3 pcs)',
                cals: 540,
                protein: 30,
                type: 'Veg',
                img: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=600&q=80',
                ingredients: ['besan', 'paneer', 'onion', 'coriander', 'green chilli', 'oil'],
                yt: 'https://www.youtube.com/results?search_query=high+protein+besan+paneer+chilla+recipe+bulking'
            }
        ],
        nonveg: [{
                name: 'High-Protein Chicken & Egg Fried Rice',
                cals: 735,
                protein: 65,
                type: 'Non-Veg',
                img: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=600&q=80',
                ingredients: ['chicken breast', 'eggs', 'rice', 'onion', 'tomato', 'spices'],
                yt: 'https://www.youtube.com/watch?v=ElGgVSjLUqo'
            },
            {
                name: '4-Egg Cheese Omelette + Peanut Toast',
                cals: 640,
                protein: 36,
                type: 'Non-Veg',
                img: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=600&q=80',
                ingredients: ['eggs', 'bread', 'cheese', 'peanut butter', 'onion', 'pepper'],
                yt: 'https://www.youtube.com/watch?v=1i_8R10DUFw'
            },
            {
                name: 'Creamy Chicken Pasta (Hostel One-Pot)',
                cals: 710,
                protein: 48,
                type: 'Non-Veg',
                img: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=600&q=80',
                ingredients: ['chicken', 'pasta', 'milk', 'garlic', 'cheese', 'chilli flakes'],
                yt: 'https://www.youtube.com/results?search_query=high+protein+one+pot+chicken+pasta+student+recipe'
            },
            {
                name: 'Double Chicken Shawarma Wrap',
                cals: 660,
                protein: 50,
                type: 'Non-Veg',
                img: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=600&q=80',
                ingredients: ['chicken', 'roti', 'curd', 'garlic', 'cucumber', 'onion'],
                yt: 'https://www.youtube.com/results?search_query=homemade+high+protein+chicken+wrap+bulking+recipe'
            },
            {
                name: 'Egg Bhurji Curry + 3 Butter Rotis',
                cals: 610,
                protein: 32,
                type: 'Non-Veg',
                img: 'https://images.unsplash.com/photo-1510693206972-df098062cb71?auto=format&fit=crop&w=600&q=80',
                ingredients: ['eggs', 'roti', 'onion', 'tomato', 'butter', 'garam masala'],
                yt: 'https://www.youtube.com/results?search_query=high+protein+egg+bhurji+recipe+for+muscle+gain'
            }
        ]
    },
    cut: {
        veg: [{
                name: 'Spiced Soya Chunks & Veggie Stir Fry',
                cals: 320,
                protein: 32,
                type: 'Veg',
                img: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80',
                ingredients: ['soya chunks', 'capsicum', 'onion', 'tomato', 'lemon', 'spices'],
                yt: 'https://www.youtube.com/results?search_query=high+protein+soya+chunks+stir+fry+fat+loss+recipe'
            },
            {
                name: 'Moong Sprouts & Paneer Chaat Bowl',
                cals: 310,
                protein: 24,
                type: 'Veg',
                img: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80',
                ingredients: ['sprouts', 'paneer', 'cucumber', 'tomato', 'onion', 'lemon'],
                yt: 'https://www.youtube.com/results?search_query=high+protein+sprouts+paneer+salad+weight+loss'
            },
            {
                name: 'Masala Oats with Curd & Flaxseeds',
                cals: 290,
                protein: 14,
                type: 'Veg',
                img: 'https://images.unsplash.com/photo-1517673400267-0251440c45dc?auto=format&fit=crop&w=600&q=80',
                ingredients: ['oats', 'carrot', 'peas', 'curd', 'turmeric', 'salt'],
                yt: 'https://www.youtube.com/results?search_query=masala+oats+recipe+for+weight+loss+indian+student'
            },
            {
                name: 'Grilled Tikka Paneer & Mint Salad',
                cals: 340,
                protein: 26,
                type: 'Veg',
                img: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=600&q=80',
                ingredients: ['paneer', 'curd', 'capsicum', 'onion', 'mint', 'chilli powder'],
                yt: 'https://www.youtube.com/results?search_query=low+calorie+tawa+paneer+tikka+fat+loss+recipe'
            },
            {
                name: 'Chana Dal & Spinach Soup Bowl',
                cals: 280,
                protein: 18,
                type: 'Veg',
                img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=600&q=80',
                ingredients: ['dal', 'spinach', 'garlic', 'cumin', 'tomato', 'lemon'],
                yt: 'https://www.youtube.com/results?search_query=high+protein+dal+palak+weight+loss+recipe'
            }
        ],
        nonveg: [{
                name: 'Steamed Chicken & Egg Protein Sandwich',
                cals: 360,
                protein: 38,
                type: 'Non-Veg',
                img: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80',
                ingredients: ['chicken breast', 'eggs', 'brown bread', 'pepper', 'curd', 'cucumber'],
                yt: 'https://www.youtube.com/watch?v=9mbwi-oUAks'
            },
            {
                name: 'Lemon Pepper Tawa Chicken Breast',
                cals: 310,
                protein: 46,
                type: 'Non-Veg',
                img: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=600&q=80',
                ingredients: ['chicken breast', 'lemon', 'black pepper', 'garlic', 'oregano'],
                yt: 'https://www.youtube.com/results?search_query=lemon+pepper+chicken+breast+fat+loss+tawa+recipe'
            },
            {
                name: '5 Egg Whites + 1 Whole Egg Veggie Scramble',
                cals: 240,
                protein: 28,
                type: 'Non-Veg',
                img: 'https://images.unsplash.com/photo-1482049016688-2d3e1b311543?auto=format&fit=crop&w=600&q=80',
                ingredients: ['eggs', 'spinach', 'onion', 'tomato', 'black pepper'],
                yt: 'https://www.youtube.com/results?search_query=egg+white+scramble+fat+loss+high+protein+indian'
            },
            {
                name: 'Shredded Chicken & Cucumber Raita Bowl',
                cals: 330,
                protein: 42,
                type: 'Non-Veg',
                img: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
                ingredients: ['chicken', 'curd', 'cucumber', 'onion', 'roasted cumin'],
                yt: 'https://www.youtube.com/results?search_query=high+protein+chicken+curd+salad+bowl+fat+loss'
            },
            {
                name: 'Spicy Boiled Egg Chaat (4 Eggs)',
                cals: 300,
                protein: 24,
                type: 'Non-Veg',
                img: 'https://images.unsplash.com/photo-1506084868230-bb9d95c24759?auto=format&fit=crop&w=600&q=80',
                ingredients: ['eggs', 'onion', 'tomato', 'chaat masala', 'lemon', 'coriander'],
                yt: 'https://www.youtube.com/results?search_query=boiled+egg+chaat+weight+loss+recipe+indian'
            }
        ]
    },
    shape: {
        veg: [{
                name: 'Balanced Hostel Thali (Dal + Paneer + 2 Roti)',
                cals: 490,
                protein: 26,
                type: 'Veg',
                img: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=600&q=80',
                ingredients: ['dal', 'paneer', 'roti', 'curd', 'salad'],
                yt: 'https://www.youtube.com/watch?v=msf6TJUKFQg'
            },
            {
                name: 'Overnight Oats with Chia & Banana',
                cals: 410,
                protein: 16,
                type: 'Veg',
                img: 'https://images.unsplash.com/photo-1517673400267-0251440c45dc?auto=format&fit=crop&w=600&q=80',
                ingredients: ['oats', 'milk', 'banana', 'chia seeds', 'honey'],
                yt: 'https://www.youtube.com/results?search_query=overnight+oats+hostel+recipe+no+cooking'
            },
            {
                name: 'Peanuts & Veggie Poha + Curd',
                cals: 420,
                protein: 15,
                type: 'Veg',
                img: 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=600&q=80',
                ingredients: ['poha', 'peanuts', 'onion', 'peas', 'lemon', 'curd'],
                yt: 'https://www.youtube.com/results?search_query=high+protein+poha+recipe+with+peanuts+and+curd'
            },
            {
                name: 'Soya Pulao One-Pot Bowl',
                cals: 460,
                protein: 28,
                type: 'Veg',
                img: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80',
                ingredients: ['soya chunks', 'rice', 'peas', 'carrot', 'spices'],
                yt: 'https://www.youtube.com/results?search_query=easy+soya+chunks+pulao+one+pot+student+recipe'
            },
            {
                name: 'Paneer & Corn Grilled Sandwich',
                cals: 440,
                protein: 24,
                type: 'Veg',
                img: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80',
                ingredients: ['paneer', 'corn', 'brown bread', 'capsicum', 'oregano'],
                yt: 'https://www.youtube.com/results?search_query=paneer+corn+grilled+sandwich+healthy+recipe'
            }
        ],
        nonveg: [{
                name: 'Easy Chicken Egg Rice Bowl',
                cals: 520,
                protein: 45,
                type: 'Non-Veg',
                img: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=600&q=80',
                ingredients: ['chicken', 'eggs', 'rice', 'garlic', 'soy sauce', 'pepper'],
                yt: 'https://www.youtube.com/watch?v=VDTLf8gyYyM'
            },
            {
                name: '3-Egg Masala Omelette + 2 Multigrain Toast',
                cals: 430,
                protein: 24,
                type: 'Non-Veg',
                img: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=600&q=80',
                ingredients: ['eggs', 'brown bread', 'onion', 'tomato', 'coriander'],
                yt: 'https://www.youtube.com/results?search_query=healthy+indian+masala+omelette+breakfast+recipe'
            },
            {
                name: 'Herb Chicken & Sweet Potato Skillet',
                cals: 480,
                protein: 42,
                type: 'Non-Veg',
                img: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=600&q=80',
                ingredients: ['chicken breast', 'sweet potato', 'garlic', 'pepper', 'olive oil'],
                yt: 'https://www.youtube.com/results?search_query=chicken+and+sweet+potato+skillet+fitness+meal'
            },
            {
                name: 'Tuna / Chicken Curd Roll (2 Rotis)',
                cals: 470,
                protein: 38,
                type: 'Non-Veg',
                img: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=600&q=80',
                ingredients: ['chicken', 'roti', 'curd', 'onion', 'mint chutney'],
                yt: 'https://www.youtube.com/results?search_query=healthy+chicken+roti+roll+student+tiffin+recipe'
            },
            {
                name: 'Egg Fried Oats (10-Min Savory Bowl)',
                cals: 410,
                protein: 25,
                type: 'Non-Veg',
                img: 'https://images.unsplash.com/photo-1482049016688-2d3e1b311543?auto=format&fit=crop&w=600&q=80',
                ingredients: ['oats', 'eggs', 'onion', 'green chilli', 'turmeric'],
                yt: 'https://www.youtube.com/results?search_query=high+protein+egg+oats+omelette+recipe+indian'
            }
        ]
    }
};

// ==================== INITIALIZATION ====================
window.addEventListener('DOMContentLoaded', () => {
    const datePicker = document.getElementById('log-date-picker');
    if (datePicker) {
        datePicker.value = getTodayStr();
        datePicker.addEventListener('change', renderDailyLog);
    }

    // Bind Profile Customization Form (if present in HTML)
    const profForm = document.getElementById('profile-customize-form');
    if (profForm) {
        profForm.addEventListener('submit', handleProfileUpdate);
    }

    const savedId = localStorage.getItem(SESSION_KEY);
    const users = getUsers();
    if (savedId && users[savedId]) {
        currentUser = users[savedId];
        enterApp();
    } else {
        showAuthView();
    }
});

function showAuthView() {
    document.getElementById('auth-view').classList.remove('hidden');
    document.getElementById('app-view').classList.add('hidden');
}

function switchAuthTab(tab) {
    document.getElementById('tab-login').classList.toggle('active', tab === 'login');
    document.getElementById('tab-register').classList.toggle('active', tab === 'register');
    document.getElementById('login-form').classList.toggle('hidden', tab !== 'login');
    document.getElementById('register-form').classList.toggle('hidden', tab !== 'register');
}

function computeBMI(weight, heightCm) {
    const m = heightCm / 100;
    const val = +(weight / (m * m)).toFixed(1);
    let cat = 'Normal';
    if (val < 18.5) cat = 'Underweight';
    else if (val >= 25 && val < 30) cat = 'Overweight';
    else if (val >= 30) cat = 'Obese';
    return { val, cat };
}

function createFreshUserObj({ name, usn, email, password, age, gender, height, weight }) {
    const initBmi = computeBMI(weight, height);
    return {
        id: usn,
        name,
        usn,
        email,
        password,
        age,
        gender,
        height,
        weight,
        activityLevel: 1.55,
        goal: 'shape',
        xp: 0, // ALWAYS starts at Level 0
        reminderIntervalHrs: 8,
        lastLogTimestamp: Date.now(),
        reminders: [],
        logs: {}, // Strictly empty = all stats 0
        notes: {}, // { 'YYYY-MM-DD': [ { id, type, tag, text, done } ] }
        bmiHistory: [{ level: 0, date: getTodayStr(), weight, bmi: initBmi.val, cat: initBmi.cat }],
        squadFeed: [
            { id: 1, name: 'Rahul J', usn: '1MP24CS043', tier: 'Bronze II', text: 'Crushed 6,500 campus steps & 3.2L water before OS Lab!', kudos: 7, liked: false },
            { id: 2, name: 'Rohan J', usn: '1MP24CS046', tier: 'Silver I', text: '7-day sleep streak (7.5h/night) during internals week!', kudos: 11, liked: false },
            { id: 3, name: 'Rishi B Pandey', usn: '1MP24CS045', tier: 'Bronze I', text: 'Made Soya Paneer Rice in 15 mins — 46g protein locked in!', kudos: 9, liked: false }
        ]
    };
}

// ==================== AUTH HANDLERS ====================
document.getElementById('register-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const usn = document.getElementById('reg-usn').value.trim().toUpperCase();
    const email = document.getElementById('reg-email').value.trim().toLowerCase();
    const password = document.getElementById('reg-password').value;
    const age = Number(document.getElementById('reg-age').value);
    const gender = document.getElementById('reg-gender').value;
    const height = Number(document.getElementById('reg-height').value);
    const weight = Number(document.getElementById('reg-weight').value);

    const users = getUsers();
    if (Object.values(users).some(u => u.email === email || u.usn === usn)) {
        document.getElementById('reg-error').textContent = 'Account with this Email or USN already exists.';
        return;
    }

    const newUser = createFreshUserObj({ name, usn, email, password, age, gender, height, weight });
    users[newUser.id] = newUser;
    saveUsers(users);
    localStorage.setItem(SESSION_KEY, newUser.id);
    currentUser = newUser;
    enterApp();
});

document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const idInput = document.getElementById('login-id').value.trim();
    const pass = document.getElementById('login-password').value;
    const users = getUsers();

    const found = Object.values(users).find(
        u => (u.email === idInput.toLowerCase() || u.usn === idInput.toUpperCase()) && u.password === pass
    );
    if (!found) {
        document.getElementById('login-error').textContent = 'Invalid credentials. Try Register or Instant Demo Login.';
        return;
    }
    localStorage.setItem(SESSION_KEY, found.id);
    currentUser = found;
    enterApp();
});

function loginDemoUser() {
    const users = getUsers();
    const demoId = '1MP24CS012';
    if (!users[demoId]) {
        users[demoId] = createFreshUserObj({
            name: 'Chinmai U (Demo)',
            usn: demoId,
            email: 'demo@bgscet.ac.in',
            password: 'demo',
            age: 20,
            gender: 'male',
            height: 175,
            weight: 74
        });
        saveUsers(users);
    }
    localStorage.setItem(SESSION_KEY, demoId);
    currentUser = users[demoId];
    enterApp();
}

function logout() {
    localStorage.removeItem(SESSION_KEY);
    currentUser = null;
    presentationDemoMode = false;
    if (inactivityTimer) clearInterval(inactivityTimer);
    if (pomoInterval) clearInterval(pomoInterval);
    showAuthView();
}

// ==================== APP SHELL & NAVIGATION ====================
function enterApp() {
    document.getElementById('auth-view').classList.add('hidden');
    document.getElementById('app-view').classList.remove('hidden');

    updateSidebarProfile();
    renderHome();
    renderDailyLog();
    renderMeals();
    renderSquadFeed();
    renderCalendar();
    renderDiaryList();
    renderReminderPage();
    startInactivityWatcher();

    navigateTo('home-page');
}

function navigateTo(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
    const target = document.getElementById(pageId);
    if (target) target.classList.remove('hidden');

    document.querySelectorAll('.nav-item').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.page === pageId);
    });

    if (pageId === 'home-page') renderHome();
    if (pageId === 'log-page') renderDailyLog();
    if (pageId === 'meals-page') renderMeals();
    if (pageId === 'flex-page') { drawFlexCard();
        renderSquadFeed(); }
    if (pageId === 'diary-page') { renderCalendar();
        renderDiaryList(); }
    if (pageId === 'profile-page') renderProfileAndAnalytics();
    if (pageId === 'alerts-page') renderReminderPage();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateSidebarProfile() {
    const initials = currentUser.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
    document.getElementById('nav-avatar').textContent = initials;
    document.getElementById('nav-name').textContent = currentUser.name;
    document.getElementById('nav-usn').textContent = currentUser.usn;

    const level = getLevelFromXP(currentUser.xp);
    const pct = currentUser.xp % 100;
    const tier = getTierInfo(level);

    document.getElementById('xp-level').textContent = `LVL ${level}`;
    document.getElementById('xp-tier-name').textContent = `${tier.icon} ${tier.name.split(' ')[0]}`;
    document.getElementById('xp-bar').style.width = `${pct}%`;
    document.getElementById('xp-points').textContent = `${pct} / 100 XP`;
    document.getElementById('streak-count').textContent = `🔥 ${calculateStreak()}d`;
    document.getElementById('mobile-tier-pill').textContent = `LVL ${level} ${tier.icon}`;
}

function addXP(points) {
    const oldLevel = getLevelFromXP(currentUser.xp);
    currentUser.xp += points;
    const newLevel = getLevelFromXP(currentUser.xp);
    currentUser.lastLogTimestamp = Date.now();
    persistCurrentUser();
    updateSidebarProfile();

    if (newLevel > oldLevel) {
        const tier = getTierInfo(newLevel);
        triggerReminder(`🎉 LEVEL UP! You reached Level ${newLevel} (${tier.icon} ${tier.name})! Check your Profile for Tier Badges & BMI Checkpoints.`);
    }
}

function calculateStreak() {
    let streak = 0;
    const d = new Date();
    while (true) {
        const key = d.toISOString().split('T')[0];
        const log = currentUser.logs[key];
        if (log && (log.food.length || log.water > 0 || log.activities.length || log.sleep)) {
            streak++;
            d.setDate(d.getDate() - 1);
        } else break;
    }
    return streak;
}

// ==================== TARGETS & HOME PAGE ====================
function calculateTargets() {
    const { weight, height, age, gender, activityLevel, goal } = currentUser;
    const bmr = gender === 'male' ?
        (10 * weight) + (6.25 * height) - (5 * age) + 5 :
        (10 * weight) + (6.25 * height) - (5 * age) - 161;

    let calories = Math.round(bmr * (activityLevel || 1.55));
    if (goal === 'bulk') calories += 350;
    if (goal === 'cut') calories = Math.max(1400, calories - 400);

    const protein = Math.round(weight * (goal === 'bulk' ? 1.8 : goal === 'cut' ? 2.0 : 1.5));
    const water = +(weight * 0.04).toFixed(1);
    return { calories, protein, water };
}

function selectGoal(goalKey) {
    currentUser.goal = goalKey;
    persistCurrentUser();
    renderHome();
    renderMeals();
}

function renderHome() {
    ['bulk', 'cut', 'shape'].forEach(g => {
        document.getElementById(`card-${g}`).classList.toggle('selected', currentUser.goal === g);
    });

    const t = calculateTargets();
    const names = { bulk: 'Bulking', cut: 'Cutting', shape: 'Getting in Shape' };
    document.getElementById('home-goal-title').textContent = names[currentUser.goal];
    document.getElementById('home-target-cals').textContent = `${t.calories} kcal`;
    document.getElementById('home-target-protein').textContent = `${t.protein} g`;
    document.getElementById('home-target-water').textContent = `${t.water} L`;

    const blueprints = {
        bulk: [
            '<strong>Hostel Hack:</strong> Keep roasted peanuts, soya chunks & bananas in your room for cheap surplus calories.',
            '<strong>Exam Shield:</strong> Never skip breakfast before 8:30 AM labs—blend a 5-min oats + peanut butter shake.',
            '<strong>Training Rule:</strong> Lift 4 days/week (Push/Pull/Legs/Upper) and sleep 8 hrs so your muscles actually grow.'
        ],
        cut: [
            '<strong>Canteen Swap:</strong> Skip puffs, samosas & sugary sodas; pick curd, sprouts, boiled eggs, or grilled paneer.',
            '<strong>Campus Cardio:</strong> Hit 8,000+ steps just by walking between blocks and taking stairs instead of lifts.',
            '<strong>Protein Lock:</strong> Keep protein high (2g/kg) so you lose fat, not exam stamina or muscle.'
        ],
        shape: [
            '<strong>Balanced Routine:</strong> Pair 30–45 mins of gym, badminton, or running with regular hostel/home meals.',
            '<strong>Hydration Rule:</strong> Keep a 1L bottle on your study desk—dehydration causes afternoon lecture fatigue.',
            '<strong>Sleep Anchor:</strong> Fix a consistent wake-up time even on weekends to beat semester burnout.'
        ]
    };

    document.getElementById('goal-blueprint-content').innerHTML = blueprints[currentUser.goal]
        .map(item => `<div class="bp-item">${item}</div>`).join('');

    renderHomeQuests();
}

function renderHomeQuests() {
    const today = getOrCreateLog(getTodayStr());
    const t = calculateTargets();
    const totalMins = today.activities.reduce((s, a) => s + a.duration, 0);

    const quests = [
        { label: '🍽️ Log at least 1 meal today', done: today.food.length > 0 },
        { label: `💧 Drink at least ${(t.water / 2).toFixed(1)}L water`, done: today.water >= t.water / 2 },
        { label: '🏃 Move for 20+ mins (gym/walk/sport)', done: totalMins >= 20 },
        { label: '😴 Log your sleep hours', done: Boolean(today.sleep && today.sleep.hours > 0) }
    ];

    document.getElementById('home-quests-list').innerHTML = quests.map(q => `
    <div class="quest-item ${q.done ? 'done' : ''}">
      <span>${q.label}</span>
      <span class="mono">${q.done ? '✔ DONE' : 'PENDING'}</span>
    </div>
  `).join('');
}

// ==================== STUDY STRETCH & SIP TIMER (POMODORO) ====================
function updatePomoUI() {
    const mins = String(Math.floor(pomoSeconds / 60)).padStart(2, '0');
    const secs = String(pomoSeconds % 60).padStart(2, '0');
    document.getElementById('pomo-display').textContent = `${mins}:${secs}`;
}

function togglePomodoro() {
    const btn = document.getElementById('pomo-start-btn');
    if (pomoInterval) {
        clearInterval(pomoInterval);
        pomoInterval = null;
        btn.textContent = '▶ Resume Sprint';
    } else {
        btn.textContent = '⏸ Pause Sprint';
        pomoInterval = setInterval(() => {
            pomoSeconds--;
            updatePomoUI();
            if (pomoSeconds <= 0) {
                completeSprintEarly();
            }
        }, 1000);
    }
}

function resetPomodoro() {
    if (pomoInterval) { clearInterval(pomoInterval);
        pomoInterval = null; }
    pomoSeconds = 25 * 60;
    updatePomoUI();
    document.getElementById('pomo-start-btn').textContent = '▶ Start Sprint';
}

function completeSprintEarly() {
    resetPomodoro();
    const today = getOrCreateLog(getTodayStr());
    today.water = +(today.water + 0.25).toFixed(2);
    addXP(15);
    renderHomeQuests();
    triggerReminder('💧 Study Sprint Complete! +250ml water logged & +15 XP awarded. Stretch your back & neck for 2 mins!');
}

// ==================== PAGE 2: DAILY WELLNESS LOGGER ====================
function renderDailyLog() {
    const dateStr = getSelectedDate();
    document.getElementById('today-date').textContent = dateStr;

    const log = getOrCreateLog(dateStr);
    const t = calculateTargets();

    const totalCals = log.food.reduce((sum, f) => sum + (f.cals || 0), 0);
    const totalMins = log.activities.reduce((sum, a) => sum + (a.duration || 0), 0);
    const totalSteps = log.activities.reduce((sum, a) => sum + (a.steps || 0), 0);
    const sleepHrs = log.sleep ? log.sleep.hours : 0;

    document.getElementById('sum-cals').textContent = `${totalCals} / ${t.calories}`;
    document.getElementById('bar-cals').style.width = `${Math.min(100, (totalCals / t.calories) * 100)}%`;

    document.getElementById('sum-water').textContent = `${log.water.toFixed(2)} / ${t.water} L`;
    document.getElementById('bar-water').style.width = `${Math.min(100, (log.water / t.water) * 100)}%`;

    document.getElementById('sum-act').textContent = `${totalMins}m • ${totalSteps} steps`;
    document.getElementById('bar-act').style.width = `${Math.min(100, (totalMins / 45) * 100)}%`;

    document.getElementById('sum-sleep').textContent = `${sleepHrs} / 8 hrs`;
    document.getElementById('bar-sleep').style.width = `${Math.min(100, (sleepHrs / 8) * 100)}%`;

    // Water box
    document.getElementById('water-display').textContent = `${log.water.toFixed(2)} L`;
    const rem = Math.max(0, t.water - log.water).toFixed(2);
    document.getElementById('water-remaining').textContent =
        rem > 0 ? `${rem} L left to hit your student hydration target.` : '🎯 Hydration goal crushed for today!';

    // Food list
    const foodList = document.getElementById('today-food-list');
    foodList.innerHTML = log.food.length ?
        log.food.map((f, idx) => `
      <li>
        <div>
          <strong>${f.slot}:</strong> ${f.skipped ? '<span class="skipped-tag">Skipped Meal</span>' : f.item}
        </div>
        <div class="mono">
          ${f.cals} kcal
          <button class="del-btn" onclick="deleteFoodItem(${idx})" title="Remove">×</button>
        </div>
      </li>`).join('') :
        '<li class="muted">0 meals logged for this date.</li>';

    // Activity list
    const actList = document.getElementById('today-act-list');
    actList.innerHTML = log.activities.length ?
        log.activities.map((a, idx) => `
      <li>
        <div><strong>${a.type}</strong></div>
        <div class="mono">
          ${a.duration}m${a.steps ? ` • ${a.steps} steps` : ''}
          <button class="del-btn" onclick="deleteActItem(${idx})" title="Remove">×</button>
        </div>
      </li>`).join('')
    : '<li class="muted">0 activities logged for this date.</li>';

  // Sleep box
  document.getElementById('today-sleep-status').innerHTML = log.sleep
    ? `Logged: <strong class="volt mono">${log.sleep.hours} hrs</strong> • Quality: <strong>${log.sleep.quality}</strong>`
    : '0 hrs logged for this date.';

  renderSmartCoachTips(log, t, totalCals, totalMins, sleepHrs);
}

document.getElementById('food-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const slot = document.getElementById('food-slot').value;
  const item = document.getElementById('food-item').value.trim();
  const cals = Number(document.getElementById('food-cals').value) || 0;
  if (!item) return;

  const log = getOrCreateLog(getSelectedDate());
  log.food.push({ slot, item, cals, skipped: false });
  document.getElementById('food-item').value = '';
  document.getElementById('food-cals').value = '';
  addXP(20);
  renderDailyLog();
});

function logSkippedMeal() {
  const slot = document.getElementById('food-slot').value;
  const log = getOrCreateLog(getSelectedDate());
  log.food.push({ slot, item: 'Skipped', cals: 0, skipped: true });
  persistCurrentUser();
  renderDailyLog();
}

function deleteFoodItem(idx) {
  const log = getOrCreateLog(getSelectedDate());
  log.food.splice(idx, 1);
  persistCurrentUser();
  renderDailyLog();
}

function addWater(litres) {
  const log = getOrCreateLog(getSelectedDate());
  log.water = Math.max(0, +(log.water + litres).toFixed(2));
  if (litres > 0) addXP(10);
  else persistCurrentUser();
  renderDailyLog();
}

document.getElementById('activity-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const type = document.getElementById('act-type').value;
  const duration = Number(document.getElementById('act-duration').value) || 0;
  const steps = Number(document.getElementById('act-steps').value) || 0;
  if (duration <= 0 && steps <= 0) return;

  const log = getOrCreateLog(getSelectedDate());
  log.activities.push({ type, duration, steps });
  document.getElementById('act-duration').value = '';
  document.getElementById('act-steps').value = '';
  addXP(30);
  renderDailyLog();
});

function deleteActItem(idx) {
  const log = getOrCreateLog(getSelectedDate());
  log.activities.splice(idx, 1);
  persistCurrentUser();
  renderDailyLog();
}

document.getElementById('sleep-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const hours = Number(document.getElementById('sleep-hours').value);
  const quality = document.getElementById('sleep-quality').value;
  if (isNaN(hours) || hours < 0) return;

  const log = getOrCreateLog(getSelectedDate());
  log.sleep = { hours, quality };
  document.getElementById('sleep-hours').value = '';
  addXP(25);
  renderDailyLog();
});

function renderSmartCoachTips(log, t, totalCals, totalMins, sleepHrs) {
  const tips = [];
  if (log.food.some(f => f.skipped)) {
    tips.push('⚠️ <strong>Skipped Meal Alert:</strong> Missing meals spikes exam stress and slows metabolism. Grab a banana, peanuts, or boiled eggs between lectures.');
  }
  if (totalCals === 0) {
    tips.push('🍽️ <strong>Zero Fuel Logged:</strong> Log your breakfast or check the <em>Meal Kitchen</em> for 10-min hostel recipes.');
  } else if (currentUser.goal === 'bulk' && totalCals < t.calories - 300) {
    tips.push(`💪 <strong>Bulk Deficit Warning:</strong> You still need ~${t.calories - totalCals} kcal today. Add a peanut-banana shake before bed.`);
  } else if (currentUser.goal === 'cut' && totalCals > t.calories + 150) {
    tips.push('🔥 <strong>Over Cut Limit:</strong> Balance out today with a 20-min brisk campus walk after dinner.');
  }

  if (log.water < t.water * 0.5) {
    tips.push(`💧 <strong>Hydration Check:</strong> You're at ${log.water}L / ${t.water}L. Even mild dehydration drops coding & exam focus by 15%.`);
  }
  if (sleepHrs > 0 && sleepHrs < 6.5) {
    tips.push('😴 <strong>Low Sleep Recovery:</strong> Under 6.5 hrs hurts memory consolidation. Aim for a 20-min power nap or an earlier bedtime tonight.');
  }
  if (totalMins >= 30) {
    tips.push('🏆 <strong>Solid Movement:</strong> Great job staying active today! Head to the <em>Flex Zone</em> to share your streak card.');
  }
  if (tips.length === 0) {
    tips.push('⚡ <strong>On Track:</strong> Keep logging consistently to level up and unlock your Bronze, Silver, and Gold Tier Badges.');
  }

  document.getElementById('personalized-tips').innerHTML = tips.map(tip => `<div class="tip-item">${tip}</div>`).join('');
}

// ==================== PAGE 3: MEAL KITCHEN (VEG, NON-VEG & NEUTRAL/BOTH) ====================
function setDietType(type) {
  currentDiet = type;
  const vegBtn = document.getElementById('diet-veg');
  const nonVegBtn = document.getElementById('diet-nonveg');
  const bothBtn = document.getElementById('diet-both');

  if (vegBtn) vegBtn.classList.toggle('active', type === 'veg');
  if (nonVegBtn) nonVegBtn.classList.toggle('active', type === 'nonveg');
  if (bothBtn) bothBtn.classList.toggle('active', type === 'both');
  renderMeals();
}

function appendIngredient(word) {
  const input = document.getElementById('ingredient-filter');
  const cur = input.value.trim();
  if (!cur) input.value = word;
  else if (!cur.toLowerCase().includes(word.toLowerCase())) input.value = `${cur}, ${word}`;
  renderMeals();
}

function clearIngredientFilter() {
  document.getElementById('ingredient-filter').value = '';
  renderMeals();
}

function quickLogMealFromKitchen(name, cals) {
  const log = getOrCreateLog(getTodayStr());
  log.food.push({ slot: 'Meal Kitchen', item: name, cals, skipped: false });
  addXP(20);
  renderDailyLog();
  triggerReminder(`🍳 Logged "${name}" (${cals} kcal) to today's Daily Log! +20 XP.`);
}

function renderMeals() {
  const goal = currentUser.goal || 'shape';
  const labels = { bulk: 'BULKING', cut: 'CUTTING', shape: 'GETTING IN SHAPE' };
  document.getElementById('meal-goal-label').textContent = labels[goal];

  let list = [];
  if (currentDiet === 'both') {
    list = [...MEAL_DB[goal].veg, ...MEAL_DB[goal].nonveg];
  } else {
    list = [...MEAL_DB[goal][currentDiet]];
  }

  const rawFilter = (document.getElementById('ingredient-filter')?.value || '').trim().toLowerCase();
  const userIngs = rawFilter ? rawFilter.split(',').map(s => s.trim()).filter(Boolean) : [];

  const scored = list.map(m => {
    const matches = userIngs.filter(ui => m.ingredients.some(mi => mi.toLowerCase().includes(ui)));
    return { ...m, matchCount: matches.length };
  });

  if (userIngs.length > 0) {
    scored.sort((a, b) => b.matchCount - a.matchCount);
  }

  document.getElementById('meals-grid').innerHTML = scored.map(m => `
    <div class="meal-card">
      <div class="meal-img-wrap">
        <img src="${m.img}" alt="${m.name}" loading="lazy" />
        <span class="meal-badge">${m.type === 'Veg' ? '🟢 Veg' : '🔴 Non-Veg'}</span>
        ${userIngs.length && m.matchCount > 0 ? `<span class="match-badge">✔ ${m.matchCount} matched</span>` : ''}
      </div>
      <div class="meal-body">
        <div>
          <h4>${m.name}</h4>
          <div class="meal-macros mono mt-10">
            <span>🔥 ${m.cals} kcal</span>
            <span>💪 ${m.protein}g protein</span>
          </div>
          <p class="meal-ingredients mt-10">
            <strong>Needs:</strong> ${m.ingredients.join(', ')}
          </p>
        </div>
        <div class="meal-actions">
          <a href="${m.yt}" target="_blank" rel="noopener noreferrer" class="yt-btn">▶ YouTube Recipe</a>
          <button class="btn-outline" onclick="quickLogMealFromKitchen('${m.name.replace(/'/g, "\\'")}', ${m.cals})">+ Log</button>
        </div>
      </div>
    </div>
  `).join('');
}

// ==================== PAGE 4: STRAVA-STYLE FLEX ZONE ====================
function drawFlexCard() {
  const canvas = document.getElementById('flexCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const level = getLevelFromXP(currentUser.xp);
  const tier = getTierInfo(level);
  const streak = calculateStreak();
  const today = getOrCreateLog(getTodayStr());
  const totalMins = today.activities.reduce((s, a) => s + a.duration, 0);
  const totalSteps = today.activities.reduce((s, a) => s + a.steps, 0);
  const totalCals = today.food.reduce((s, f) => s + f.cals, 0);

  // Dark kinetic gradient background
  const grad = ctx.createLinearGradient(0, 0, 540, 320);
  grad.addColorStop(0, '#101018');
  grad.addColorStop(0.55, '#19141d');
  grad.addColorStop(1, '#26140e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 540, 320);

  // Accent top stripe
  const barGrad = ctx.createLinearGradient(0, 0, 540, 0);
  barGrad.addColorStop(0, '#ff5722');
  barGrad.addColorStop(1, '#d4ff00');
  ctx.fillStyle = barGrad;
  ctx.fillRect(0, 0, 540, 6);

  // Brand header
  ctx.fillStyle = '#d4ff00';
  ctx.font = 'bold 16px "JetBrains Mono", monospace';
  ctx.fillText('⚡ FITHUB // CAMPUS ATHLETE FLEX', 26, 40);

  ctx.fillStyle = '#9898ad';
  ctx.font = '13px "JetBrains Mono", monospace';
  ctx.fillText(getTodayStr(), 425, 40);

  // Name & Tier
  ctx.fillStyle = '#f5f5f7';
  ctx.font = 'bold 28px "Space Grotesk", sans-serif';
  ctx.fillText(currentUser.name, 26, 86);

  ctx.fillStyle = '#ff5722';
  ctx.font = 'bold 15px "JetBrains Mono", monospace';
  ctx.fillText(`${tier.icon} ${tier.name.toUpperCase()}  •  LVL ${level}  •  🔥 ${streak} DAY STREAK`, 26, 114);

  // Stat Boxes
  const stats = [
    { label: 'ACTIVITY', val: `${totalMins} min`, x: 26 },
    { label: 'STEPS', val: `${totalSteps}`, x: 152 },
    { label: 'WATER', val: `${today.water.toFixed(1)} L`, x: 278 },
    { label: 'FUEL', val: `${totalCals} kcal`, x: 404 }
  ];

  stats.forEach(st => {
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(st.x, 146, 112, 86);
    ctx.strokeStyle = '#2a2a38';
    ctx.strokeRect(st.x, 146, 112, 86);

    ctx.fillStyle = '#9898ad';
    ctx.font = 'bold 11px "JetBrains Mono", monospace';
    ctx.fillText(st.label, st.x + 12, 172);

    ctx.fillStyle = '#d4ff00';
    ctx.font = 'bold 19px "JetBrains Mono", monospace';
    ctx.fillText(st.val, st.x + 12, 208);
  });

  // Footer
  ctx.fillStyle = '#9898ad';
  ctx.font = '13px "Space Grotesk", sans-serif';
  ctx.fillText(`USN: ${currentUser.usn}  |  Goal: ${currentUser.goal.toUpperCase()}  |  #FitHubCampus`, 26, 286);
}

function downloadFlexCard() {
  drawFlexCard();
  const link = document.createElement('a');
  link.download = `FitHub_Flex_${currentUser.usn}_${getTodayStr()}.png`;
  link.href = document.getElementById('flexCanvas').toDataURL('image/png');
  link.click();
}

function postFlexToFeed() {
  const level = getLevelFromXP(currentUser.xp);
  const tier = getTierInfo(level);
  const today = getOrCreateLog(getTodayStr());
  const mins = today.activities.reduce((s, a) => s + a.duration, 0);

  currentUser.squadFeed.unshift({
    id: Date.now(),
    name: currentUser.name,
    usn: currentUser.usn,
    tier: `${tier.icon} ${tier.name}`,
    text: `Checked in at Level ${level}! Logged ${mins}m activity, ${today.water.toFixed(1)}L water & ${calculateStreak()}-day streak.`,
    kudos: 1,
    liked: true
  });
  addXP(20);
  drawFlexCard();
  renderSquadFeed();
}

function renderSquadFeed() {
  const container = document.getElementById('squad-feed');
  if (!container) return;
  container.innerHTML = currentUser.squadFeed.map(post => `
    <div class="feed-item">
      <div class="feed-top">
        <div>
          <strong>${post.name}</strong> <span class="mono muted small">(${post.usn})</span>
          <div class="small volt">${post.tier}</div>
        </div>
        <button class="kudos-btn ${post.liked ? 'liked' : ''}" onclick="toggleKudos(${post.id})">
          🔥 ${post.kudos} Kudos
        </button>
      </div>
      <p class="small">${post.text}</p>
    </div>
  `).join('');
}

function toggleKudos(postId) {
  const post = currentUser.squadFeed.find(p => p.id === postId);
  if (!post) return;
  post.liked = !post.liked;
  post.kudos += post.liked ? 1 : -1;
  persistCurrentUser();
  renderSquadFeed();
}

// ==================== PAGE 5: DIARY, NOTES & TO-DO CALENDAR ====================
function changeCalMonth(delta) {
  calDate.setMonth(calDate.getMonth() + delta);
  renderCalendar();
}

function renderCalendar() {
  const year = calDate.getFullYear();
  const month = calDate.getMonth();
  const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  document.getElementById('cal-month-label').textContent = `${monthNames[month]} ${year}`;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const grid = document.getElementById('cal-days-grid');

  let html = '';
  for (let i = 0; i < firstDay; i++) html += `<div class="cal-day cal-empty"></div>`;

  for (let d = 1; d <= daysInMonth; d++) {
    const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const hasNotes = currentUser.notes[dateKey] && currentUser.notes[dateKey].length > 0;
    const isSel = dateKey === selectedDiaryDate;
    html += `<div class="cal-day ${isSel ? 'selected' : ''} ${hasNotes ? 'has-note' : ''}" onclick="selectDiaryDate('${dateKey}')">${d}</div>`;
  }
  grid.innerHTML = html;
}

function selectDiaryDate(dateKey) {
  selectedDiaryDate = dateKey;
  renderCalendar();
  renderDiaryList();
}

document.getElementById('diary-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const type = document.getElementById('diary-type').value;
  const tag = document.getElementById('diary-tag').value;
  const text = document.getElementById('diary-text').value.trim();
  if (!text) return;

  if (!currentUser.notes[selectedDiaryDate]) currentUser.notes[selectedDiaryDate] = [];
  currentUser.notes[selectedDiaryDate].push({ id: Date.now(), type, tag, text, done: false });
  document.getElementById('diary-text').value = '';

  persistCurrentUser();
  renderCalendar();
  renderDiaryList();
});

function renderDiaryList() {
  document.getElementById('diary-selected-date').textContent = selectedDiaryDate;
  const items = currentUser.notes[selectedDiaryDate] || [];
  const list = document.getElementById('diary-list');

  list.innerHTML = items.length
    ? items.map(item => `
      <li>
        <div style="display:flex; align-items:center; gap:8px;">
          ${item.type === 'todo'
            ? `<input type="checkbox" ${item.done ? 'checked' : ''} onchange="toggleTodoItem(${item.id})" />`
            : '<span>📝</span>'}
          <span class="${item.done ? 'todo-done' : ''}">
            <strong class="volt">[${item.tag}]</strong> ${item.text}
          </span>
        </div>
        <button class="del-btn" onclick="deleteDiaryItem(${item.id})" title="Delete permanently">🗑</button>
      </li>`).join('')
    : '<li class="muted">No notes or to-dos saved for this date.</li>';
}

function toggleTodoItem(id) {
  const item = (currentUser.notes[selectedDiaryDate] || []).find(i => i.id === id);
  if (item) item.done = !item.done;
  persistCurrentUser();
  renderDiaryList();
}

function deleteDiaryItem(id) {
  currentUser.notes[selectedDiaryDate] = (currentUser.notes[selectedDiaryDate] || []).filter(i => i.id !== id);
  if (currentUser.notes[selectedDiaryDate].length === 0) delete currentUser.notes[selectedDiaryDate];
  persistCurrentUser();
  renderCalendar();
  renderDiaryList();
}

// ==================== PAGE 6: PROFILE, CUSTOMIZATION, BMI & ANALYTICS ====================
function populateProfileForm() {
  if (!document.getElementById('prof-age')) return;
  document.getElementById('prof-age').value = currentUser.age;
  document.getElementById('prof-gender').value = currentUser.gender;
  document.getElementById('prof-height').value = currentUser.height;
  document.getElementById('prof-weight').value = currentUser.weight;
  document.getElementById('prof-activity').value = String(currentUser.activityLevel || 1.55);
}

function handleProfileUpdate(e) {
  e.preventDefault();
  const newAge = Number(document.getElementById('prof-age').value);
  const newGender = document.getElementById('prof-gender').value;
  const newHeight = Number(document.getElementById('prof-height').value);
  const newWeight = Number(document.getElementById('prof-weight').value);
  const newAct = Number(document.getElementById('prof-activity').value);

  const bodyChanged = (newHeight !== currentUser.height || newWeight !== currentUser.weight);

  currentUser.age = newAge;
  currentUser.gender = newGender;
  currentUser.height = newHeight;
  currentUser.weight = newWeight;
  currentUser.activityLevel = newAct;

  if (bodyChanged) {
    const bmiObj = computeBMI(newWeight, newHeight);
    currentUser.bmiHistory.push({
      level: getLevelFromXP(currentUser.xp),
      date: getTodayStr(),
      weight: newWeight,
      bmi: bmiObj.val,
      cat: bmiObj.cat
    });
  }

  persistCurrentUser();
  renderHome();
  renderDailyLog();
  renderProfileAndAnalytics();

  const msg = document.getElementById('prof-save-msg');
  if (msg) {
    msg.textContent = '✅ Profile saved! Calories, protein, hydration & BMI recalculated.';
    setTimeout(() => { msg.textContent = ''; }, 3500);
  }
}

function togglePresentationSample() {
  presentationDemoMode = !presentationDemoMode;
  const btn = document.getElementById('demo-bmi-btn');
  btn.textContent = presentationDemoMode
    ? '🔙 Exit Demo Sample (Back to Real Data)'
    : '🎓 Demo Presentation Sample (BMI & Charts)';
  renderProfileAndAnalytics();
}

function setChartRange(days) {
  chartRange = days;
  document.getElementById('btn-weekly').classList.toggle('active', days === 7);
  document.getElementById('btn-monthly').classList.toggle('active', days === 30);
  renderCharts();
}

function renderProfileAndAnalytics() {
  populateProfileForm();

  const level = presentationDemoMode ? 9 : getLevelFromXP(currentUser.xp);
  const tier = getTierInfo(level);

  document.getElementById('profile-tier-icon').textContent = tier.icon;
  document.getElementById('profile-level-big').textContent = `LEVEL ${level}`;
  document.getElementById('profile-tier-title').textContent = tier.name;
  document.getElementById('profile-tier-next').textContent = tier.next;

  document.querySelectorAll('.tr-chip').forEach(chip => {
    const minLv = Number(chip.dataset.min);
    chip.classList.toggle('unlocked', level >= minLv);
  });

  // BMI History (Real vs Presentation Sample)
  const history = presentationDemoMode
    ? [
        { level: 0, date: '2026-09-01', weight: 76.0, bmi: 24.8, cat: 'Normal' },
        { level: 3, date: '2026-10-01', weight: 74.2, bmi: 24.2, cat: 'Normal' },
        { level: 6, date: '2026-11-01', weight: 72.5, bmi: 23.7, cat: 'Normal' },
        { level: 9, date: '2026-12-01', weight: 71.0, bmi: 23.2, cat: 'Normal' }
      ]
    : currentUser.bmiHistory;

  const first = history[0];
  const latest = history[history.length - 1];

  document.getElementById('bmi-initial').textContent = first.bmi;
  document.getElementById('bmi-initial-cat').textContent = `${first.cat} (${first.weight}kg)`;
  document.getElementById('bmi-latest').textContent = latest.bmi;
  document.getElementById('bmi-latest-cat').textContent = `${latest.cat} (${latest.weight}kg)`;

  // BMI Checkpoint unlock every 3 levels (Lv 3, 6, 9, ...)
  const lastBmiLevel = latest.level || 0;
  const nextCheckpoint = lastBmiLevel + 3;
  const cpBox = document.getElementById('bmi-checkpoint-box');

  if (presentationDemoMode) {
    cpBox.innerHTML = `<div class="bp-item">🎓 <strong>Presentation Mode Active:</strong> Showing sample BMI checkpoints at Levels 0, 3, 6 & 9 without needing to grind XP.</div>`;
  } else if (level >= nextCheckpoint) {
    cpBox.innerHTML = `
      <div class="bp-item">
        <strong>🎉 Level ${nextCheckpoint} BMI Checkpoint Unlocked!</strong>
        <div class="btn-row mt-10">
          <input type="number" id="cp-weight-input" step="0.1" value="${currentUser.weight}" style="max-width:130px;" />
          <button class="btn-volt" onclick="saveBmiCheckpoint(${level})">Log Checkpoint BMI</button>
        </div>
      </div>`;
  } else {
    cpBox.innerHTML = `<div class="bp-item muted">🔒 Next BMI Progress Checkpoint unlocks at <strong>Level ${nextCheckpoint}</strong> (or update weight anytime below).</div>`;
  }

  document.getElementById('bmi-history-list').innerHTML = history.map(h => `
    <li>
      <span><strong class="volt mono">LVL ${h.level}</strong> • ${h.date}</span>
      <span class="mono">${h.weight}kg → <strong>BMI ${h.bmi}</strong> (${h.cat})</span>
    </li>
  `).join('');

  renderCharts();
}

function saveBmiCheckpoint(lv) {
  const newW = Number(document.getElementById('cp-weight-input').value);
  if (!newW || newW < 30) return;
  currentUser.weight = newW;
  const res = computeBMI(newW, currentUser.height);
  currentUser.bmiHistory.push({ level: lv, date: getTodayStr(), weight: newW, bmi: res.val, cat: res.cat });
  persistCurrentUser();
  renderHome();
  renderProfileAndAnalytics();
}

function renderCharts() {
  const labels = [];
  const calsData = [], waterData = [], sleepData = [], actData = [];

  for (let i = chartRange - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split('T')[0];
    labels.push(key.slice(5)); // MM-DD

    if (presentationDemoMode) {
      // Realistic student sample data for presentation
      calsData.push(Math.round(1950 + Math.sin(i) * 280));
      waterData.push(+(2.4 + Math.cos(i) * 0.6).toFixed(1));
      sleepData.push(+(7.0 + Math.sin(i * 1.3) * 1.1).toFixed(1));
      actData.push(Math.round(35 + Math.cos(i * 0.9) * 20));
    } else {
      const log = currentUser.logs[key];
      calsData.push(log ? log.food.reduce((s, f) => s + (f.cals || 0), 0) : 0);
      waterData.push(log ? log.water : 0);
      sleepData.push(log && log.sleep ? log.sleep.hours : 0);
      actData.push(log ? log.activities.reduce((s, a) => s + (a.duration || 0), 0) : 0);
    }
  }

  buildChart('caloriesChart', 'Calories (kcal)', labels, calsData, '#ff5722');
  buildChart('waterChart', 'Water (L)', labels, waterData, '#00e5ff');
  buildChart('sleepChart', 'Sleep (hrs)', labels, sleepData, '#ff2e63');
  buildChart('activityChart', 'Activity (mins)', labels, actData, '#d4ff00');
}

function buildChart(canvasId, label, labels, data, color) {
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  if (chartInstances[canvasId]) chartInstances[canvasId].destroy();

  chartInstances[canvasId] = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label,
        data,
        borderColor: color,
        backgroundColor: `${color}22`,
        borderWidth: 2.5,
        tension: 0.35,
        fill: true,
        pointRadius: 3
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: '#9898ad', maxTicksLimit: 7 }, grid: { color: '#1d1d26' } },
        y: { beginAtZero: true, ticks: { color: '#9898ad' }, grid: { color: '#1d1d26' } }
      }
    }
  });
}

// ==================== PAGE 7: INACTIVITY REMINDERS ====================
function saveReminderSettings() {
  currentUser.reminderIntervalHrs = Number(document.getElementById('reminder-interval').value);
  persistCurrentUser();
}

function enableBrowserNotifications() {
  const statusEl = document.getElementById('notif-status');
  if (!('Notification' in window)) {
    statusEl.textContent = 'Browser notifications are not supported here.';
    return;
  }
  Notification.requestPermission().then(perm => {
    statusEl.textContent = perm === 'granted'
      ? '✅ Push notifications enabled! FitHub will nudge you if you go inactive.'
      : '⚠️ Permission denied. In-app banners will still alert you.';
  });
}

function triggerReminder(message) {
  currentUser.reminders.unshift({ time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), msg: message });
  if (currentUser.reminders.length > 20) currentUser.reminders.pop();
  persistCurrentUser();

  document.getElementById('inactivity-text').textContent = message;
  document.getElementById('inactivity-banner').classList.remove('hidden');

  const badge = document.getElementById('alert-badge');
  badge.textContent = currentUser.reminders.length;
  badge.classList.remove('hidden');

  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('FitHub Student OS', { body: message });
  }
  renderReminderPage();
}

function simulateInactivityAlert() {
  triggerReminder(`⏰ Hey ${currentUser.name.split(' ')[0]}! You haven't logged water or meals in ${currentUser.reminderIntervalHrs} hours. Don't lose your streak!`);
}

function dismissBanner() {
  document.getElementById('inactivity-banner').classList.add('hidden');
}

function startInactivityWatcher() {
  if (inactivityTimer) clearInterval(inactivityTimer);
  inactivityTimer = setInterval(() => {
    if (!currentUser) return;
    const hrsSince = (Date.now() - currentUser.lastLogTimestamp) / (1000 * 60 * 60);
    if (hrsSince >= (currentUser.reminderIntervalHrs || 8)) {
      triggerReminder(`⚠️ Inactive for ${Math.floor(hrsSince)} hrs! Log a quick glass of water or meal to keep your streak alive.`);
      currentUser.lastLogTimestamp = Date.now(); // prevent spam every minute
      persistCurrentUser();
    }
  }, 60 * 1000);
}

function renderReminderPage() {
  const sel = document.getElementById('reminder-interval');
  if (sel) sel.value = String(currentUser.reminderIntervalHrs || 8);

  const lastSeen = document.getElementById('last-seen-time');
  if (lastSeen) {
    lastSeen.textContent = currentUser.lastLogTimestamp
      ? new Date(currentUser.lastLogTimestamp).toLocaleString()
      : 'Never';
  }

  const list = document.getElementById('reminder-log-list');
  if (!list) return;
  list.innerHTML = currentUser.reminders.length
    ? currentUser.reminders.map(r => `<li><span>${r.msg}</span><span class="mono muted small">${r.time}</span></li>`).join('')
    : '<li class="muted">No reminders triggered yet.</li>';
}