# FitHub 💪📚
 
**A fitness and wellness app built for college students, by a college student.**
 
Let's be honest: between 8:30 labs, internals, and canteen food, staying healthy is the first thing that slips. FitHub is my attempt to make it easier. It's one place to log your meals, water, workouts and sleep, plan your study days, and get a bit of motivation along the way. It even comes with an AI coach you can ask about anything, whether that's "what's a cheap high-protein hostel meal?" or "explain recursion like I'm five."
 
No framework, no database to set up, no `npm install`. Just HTML, CSS, vanilla JavaScript and a tiny Node server.
 
---
 
## What's inside
 
### 🧭 Home & Goals
Pick your goal: **Bulking**, **Cutting** or **Getting in Shape**. FitHub gives you a short blueprint for that goal (eating tips, training tips, sleep) plus daily quests and a built-in **Pomodoro timer** (25-minute focus sprints) for study sessions.
 
### ⚡ Daily Log
Track your day: food, water, activities and sleep. Pick any date, not just today. Progress bars show how close you are to your daily targets, and your **streak** counts how many days in a row you've logged something.
 
Your targets aren't generic. They're calculated from your own profile:
- **Calories**: BMR (Mifflin-St Jeor) × your activity level, then +350 for bulking or −400 for cutting (never below 1,400)
- **Protein**: 1.8 g/kg for bulking, 2.0 g/kg for cutting, 1.4 g/kg for general fitness
- **Water**: based on your body weight, with a 2 L minimum
 
### 🌿 Meal Kitchen
Meal ideas built around Indian student life: paneer rice bowls, soya chunk curry, egg bhurji, chicken rice, besan chilla and more. Switch between **veg / non-veg**, filter by the ingredients you actually have in your hostel room, watch a recipe video, and log a meal in one click.
 
### ✨ Flex Zone
Hit a milestone? Make a shareable flex card, download it, or post it to the community feed and hand out kudos.
 
### 📓 Diary & To-Do
A calendar-based diary where you can write notes and keep to-do lists for any day.
 
### 👤 Profile & Stats
Your BMI, your level, and charts of your progress over time (7-day and longer ranges) using Chart.js. There's also a **presentation mode** with sample data, handy for demos and project reviews.
 
### 🔔 Reminders
Forgot to log anything? FitHub nudges you with an inactivity banner and optional browser notifications so your streak doesn't die quietly.
 
### 🎮 XP, levels and tiers
Almost everything you do earns XP: logging a meal (+20), finishing a workout/activity (+30), drinking water (+10), completing a focus sprint (+15), and so on. Every 100 XP is a level, and levels unlock tiers: 🔰 Rookie → 🥉 Bronze → 🥈 Silver → 🥇 Gold → 💎 Diamond.
 
### 🤖 AI Coach
A chat assistant powered by **Google Gemini**. It knows your name, goal, age and body stats (only when relevant) so the advice fits you. It's told to favour affordable, hostel-friendly Indian food, to be honest when it's unsure, to point you to a doctor for medical stuff, and to share the Tele-MANAS helpline (**14416**) if someone seems to be struggling. Your API key stays on the server and never reaches the browser.
 
### 😄 Little extras
Daily quotes, a mood check-in, a feedback form, confetti when you level up, and simple illustrated characters that change with each page.
 
---
 
## Tech stack
 
| Part | What it uses |
|---|---|
| Frontend | HTML, CSS, vanilla JavaScript |
| Charts | [Chart.js](https://www.chartjs.org/) (loaded from a CDN) |
| Fonts | Space Grotesk, Syne, JetBrains Mono (Google Fonts) |
| Backend | Plain Node.js `http` server. Zero dependencies |
| AI | Google Gemini API, proxied through `/api/chat` |
| Data storage | Your browser's `localStorage` |
 
---
 
## Getting started
 
### What you need
- [Node.js](https://nodejs.org) **18 or newer**
- A free Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey). This is only needed for the AI Coach. Everything else works without it.
 
### Run it
 
```bash
# 1. Clone the repo
git clone https://github.com/chinmai-tec/fithub.git
cd fithub
 
# 2. Add your API key (create a file called .env or key.env)
echo "GEMINI_API_KEY=your_key_here" > .env
 
# 3. Start the server
npm start
```
 
Then open **http://localhost:5500** and you're in.
 
Want to just look around? Hit the **demo login** on the sign-in screen. No account needed.
 
### Troubleshooting the AI Coach
 
If the chatbot isn't answering, run the built-in checker:
 
```bash
npm run check
```
 
It tests your Node version, your internet connection, whether your key is found, and which Gemini models your key can use. It also tells you what to fix. The usual suspects are a VPN or firewall blocking Google, or a missing key. A mobile hotspot often solves it.
 
Seeing **"Port 5500 is already in use"**? That's most likely VS Code's *Live Server*. Stop it (click "Port: 5500" in the bottom-right of VS Code) and run `npm start` again.
 
---
 
## Configuration
 
Set these in `.env` / `key.env` (or as environment variables when you deploy):
 
| Variable | Required | What it does |
|---|---|---|
| `GEMINI_API_KEY` | For the AI Coach | Your Google AI key |
| `GEMINI_MODEL` | No | Model to try first. Leave it unset (or `auto`) to use the default fallback list |
| `GEMINI_BASE_URL` | No | Override the Gemini API base URL |
| `PORT` | No | Server port (default `5500`) |
 
The server tries several Gemini models in order and falls back to the next one if a model fails, so the coach keeps working even when one is overloaded.
 
> 🔒 **Never commit your `.env` file or API key.** The server won't serve dotfiles, `server.js`, `check.js` or `package.json` to visitors, but git is a different story, so add `.env` and `key.env` to a `.gitignore`.
 
---
 
## Project structure
 
```
fithub/
├── index.html      # The whole UI: sign-in screen + all app pages
├── app.js          # Core logic: auth, goals, logging, meals, diary, charts, reminders
├── extras.js       # Quotes, mood check-in, feedback, confetti
├── chatbot.js      # AI Coach chat window (talks to /api/chat)
├── characters.js   # Flat illustrated characters (decoration only)
├── server.js       # Static file server + secure Gemini proxy
├── check.js        # Diagnostic tool: `npm run check`
├── style.css       # Main styles
├── theme.css       # Colour theme
├── extras.css      # Styles for the extras
├── chatbot.css     # Styles for the chat window
└── package.json
```
 
Script load order matters: `app.js` → `extras.js` → `chatbot.js` → `characters.js`.
 
---
 
## How the AI Coach stays safe
 
- Rate limited to **30 messages per minute** per IP
- Requests are capped in size, and only the **last 20 messages** are sent for context
- Each message is trimmed to 2,000 characters
- The API key lives only on the server
 
---
 
## Good to know
 
- **Your data stays in your browser.** Accounts, logs and diary entries are saved in `localStorage`. That means they're private to your device, but they won't sync across devices, and clearing your browser data will erase them.
- **Passwords aren't hashed or sent anywhere.** The sign-in is meant for personal use and demos, not as a real authentication system. Don't reuse a password you care about.
- FitHub gives general wellness guidance, **not medical advice**. For injuries, medication or health conditions, please talk to a doctor.
 
---
 
## Ideas for what's next
 
- Real accounts with cloud sync
- Sharing the community feed with actual users
- More meals, regional cuisines and workout plans
- A mobile-friendly installable version (PWA)
 
---
 
## Contributing
 
Spotted a bug or have an idea? Open an issue or send a pull request. Student-friendly suggestions are especially welcome.
 
---
 
## Author
 
Made by **[@chinmai-tec](https://github.com/chinmai-tec)**. If FitHub helps you stay on track during exams, give it a ⭐
 
*Small habits, done daily, beat big plans done once.*
 
