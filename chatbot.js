/* FitHub AI Coach: real-time chatbot powered by Google Gemini (via your own /api/chat proxy).
   Load order in index.html: extras.js -> chatbot.js -> app.js (already set up). */
(function() {
    // Served by server.js on port 5500 -> same-origin. Opened from any other local port -> call server.js on 5500.
    const API_URL = window.FITHUB_CHAT_API ||
        ((/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && location.port !== '5500') ?
            'http://localhost:5500/api/chat' : '/api/chat');
    const STORE_KEY = 'fithub_chat_history_v1';
    const MAX_HISTORY = 20; // messages sent to the AI for context

    let history = [];
    try { history = JSON.parse(sessionStorage.getItem(STORE_KEY) || '[]'); } catch (e) { history = []; }
    let busy = false;

    // ---------- Build UI ----------
    const wrap = document.createElement('div');
    wrap.className = 'chat-wrap';
    wrap.innerHTML = `
    <section class="chat-panel" aria-label="FitHub AI Coach" aria-hidden="true">
      <header class="chat-head">
        <div class="chat-title">
          <span class="chat-dot"></span>
          <div>
            <strong>FitHub AI Coach</strong>
            <small>Ask me anything: studies, fitness, food, life</small>
          </div>
        </div>
        <div class="chat-head-btns">
          <button type="button" class="chat-icon-btn" id="chat-clear" title="New chat">↺</button>
          <button type="button" class="chat-icon-btn" id="chat-close" title="Close">✕</button>
        </div>
      </header>
      <div class="chat-msgs" id="chat-msgs" aria-live="polite"></div>
      <div class="chat-suggest" id="chat-suggest">
        <button type="button">Explain recursion simply</button>
        <button type="button">Cheap high-protein hostel meals</button>
        <button type="button">How to beat exam stress?</button>
      </div>
      <form class="chat-form" id="chat-form" autocomplete="off">
        <textarea id="chat-input" rows="1" maxlength="2000" placeholder="Type your question…"></textarea>
        <button type="submit" class="chat-send" id="chat-send" aria-label="Send">➤</button>
      </form>
    </section>
    <button type="button" class="chat-launcher" id="chat-launcher" aria-label="Open AI chat">🤖<span>Ask AI</span></button>
  `;
    document.getElementById('app-view').appendChild(wrap);

    const panel = wrap.querySelector('.chat-panel');
    const msgsEl = wrap.querySelector('#chat-msgs');
    const form = wrap.querySelector('#chat-form');
    const input = wrap.querySelector('#chat-input');
    const sendBtn = wrap.querySelector('#chat-send');
    const suggest = wrap.querySelector('#chat-suggest');

    // ---------- Helpers ----------
    function esc(s) {
        return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    // Tiny safe markdown: code blocks, inline code, bold, italics, lists, paragraphs
    function md(text) {
        const blocks = [];
        let t = esc(text).replace(/```(?:\w+)?\n?([\s\S]*?)```/g, (_, c) => {
            blocks.push('<pre><code>' + c.replace(/\n$/, '') + '</code></pre>');
            return '\u0000' + (blocks.length - 1) + '\u0000';
        });
        const inline = s => s
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?]|$)/g, '$1<em>$2</em>');
        const out = [];
        let list = null;
        const closeList = () => { if (list) { out.push('</' + list + '>');
                list = null; } };
        t.split('\n').forEach(line => {
            const ul = line.match(/^\s*[-*•]\s+(.*)/);
            const ol = line.match(/^\s*\d+[.)]\s+(.*)/);
            const h = line.match(/^#{1,4}\s+(.*)/);
            if (ul || ol) {
                const tag = ul ? 'ul' : 'ol';
                if (list !== tag) { closeList();
                    out.push('<' + tag + '>');
                    list = tag; }
                out.push('<li>' + inline((ul || ol)[1]) + '</li>');
            } else {
                closeList();
                if (h) out.push('<p><strong>' + inline(h[1]) + '</strong></p>');
                else if (line.trim()) out.push('<p>' + inline(line) + '</p>');
            }
        });
        closeList();
        return out.join('').replace(/\u0000(\d+)\u0000/g, (_, i) => blocks[Number(i)]);
    }

    function addBubble(role, text) {
        const d = document.createElement('div');
        d.className = 'chat-msg ' + (role === 'user' ? 'user' : 'bot');
        if (role === 'user') d.textContent = text;
        else d.innerHTML = md(text);
        msgsEl.appendChild(d);
        msgsEl.scrollTop = msgsEl.scrollHeight;
        return d;
    }

    function showTyping() {
        const d = document.createElement('div');
        d.className = 'chat-msg bot typing';
        d.innerHTML = '<span></span><span></span><span></span>';
        msgsEl.appendChild(d);
        msgsEl.scrollTop = msgsEl.scrollHeight;
        return d;
    }

    function save() {
        try { sessionStorage.setItem(STORE_KEY, JSON.stringify(history.slice(-60))); } catch (e) {}
    }

    function userContext() {
        // Optional: lets the AI personalise answers. Fails safe if fields don't exist.
        try {
            if (typeof currentUser === 'undefined' || !currentUser) return {};
            return {
                name: currentUser.name,
                goal: currentUser.goal,
                age: currentUser.age,
                gender: currentUser.gender,
                heightCm: currentUser.height,
                weightKg: currentUser.weight
            };
        } catch (e) { return {}; }
    }

    function welcome() {
        msgsEl.innerHTML = '';
        addBubble('bot', "Hey! 👋 I'm your **FitHub AI Coach**. Ask me anything: coding doubts, exam prep, workouts, hostel meals, sleep, or just general questions.");
        history.forEach(m => addBubble(m.role === 'user' ? 'user' : 'bot', m.text));
        suggest.style.display = history.length ? 'none' : 'flex';
    }

    // ---------- Send ----------
    async function send(text) {
        text = text.trim();
        if (!text || busy) return;
        busy = true;
        sendBtn.disabled = true;
        suggest.style.display = 'none';

        addBubble('user', text);
        history.push({ role: 'user', text });
        input.value = '';
        autosize();
        const typing = showTyping();

        try {
            const res = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messages: history.slice(-MAX_HISTORY),
                    context: userContext()
                })
            });
            const data = await res.json().catch(() => ({}));
            typing.remove();
            if (!res.ok || !data.reply) throw new Error(data.error || 'Server error (' + res.status + ')');
            history.push({ role: 'model', text: data.reply });
            addBubble('bot', data.reply);
        } catch (err) {
            typing.remove();
            history.pop(); // remove the unanswered user message so context stays valid
            const msg = String(err.message || '');
            const noServer = location.protocol === 'file:' || err instanceof TypeError || /\(40[45]\)/.test(msg);
            addBubble('bot', noServer ?
                '⚠️ Cannot reach the chat server. Open a terminal in the FITHUB folder, stop Go Live (click "Port: 5500" at the bottom of VS Code), run `node server.js`, keep it running, then open http://localhost:5500' :
                '⚠️ ' + (msg || 'Could not reach the AI. Please try again.'));
        } finally {
            busy = false;
            sendBtn.disabled = false;
            save();
            input.focus();
        }
    }

    function autosize() {
        input.style.height = 'auto';
        input.style.height = Math.min(input.scrollHeight, 110) + 'px';
    }

    // ---------- Events ----------
    form.addEventListener('submit', e => { e.preventDefault();
        send(input.value); });
    input.addEventListener('input', autosize);
    input.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault();
            send(input.value); }
    });
    suggest.querySelectorAll('button').forEach(b => b.addEventListener('click', () => send(b.textContent)));

    function toggle(open) {
        const willOpen = open === undefined ? !wrap.classList.contains('open') : open;
        wrap.classList.toggle('open', willOpen);
        panel.setAttribute('aria-hidden', String(!willOpen));
        if (willOpen) setTimeout(() => input.focus(), 150);
    }
    wrap.querySelector('#chat-launcher').addEventListener('click', () => toggle());
    wrap.querySelector('#chat-close').addEventListener('click', () => toggle(false));
    wrap.querySelector('#chat-clear').addEventListener('click', () => {
        history = [];
        save();
        welcome();
    });

    welcome();
    window.FitHubChat = { open: () => toggle(true), close: () => toggle(false), ask: send };
})();