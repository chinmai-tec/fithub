/* FitHub server: serves your site AND securely proxies chat requests to Google Gemini.
   No npm packages needed (Node 18+).  Run:  node server.js  ->  http://localhost:3000 */
const http = require('http');
const dns = require('dns');
const net = require('net');
try { dns.setDefaultResultOrder('ipv4first'); } catch (e) {}
try { net.setDefaultAutoSelectFamily(true); net.setDefaultAutoSelectFamilyAttemptTimeout(1000); } catch (e) {}
const fs = require('fs');
const path = require('path');

// ---- tiny .env loader ----
// Looks for .env or key.env next to server.js, then one folder up
[__dirname, path.resolve(__dirname, '..')].forEach(dir => {
  ['.env', 'key.env'].forEach(name => {
    try {
      fs.readFileSync(path.join(dir, name), 'utf8').split(/\r?\n/).forEach(line => {
        const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
        if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
      });
    } catch (e) { /* file not found, skip */ }
  });
});

// Website folder: same folder as server.js if index.html is there, otherwise the parent (e.g. FITHUB/)
const ROOT = fs.existsSync(path.join(__dirname, 'index.html')) ? __dirname : path.resolve(__dirname, '..');

const PORT = process.env.PORT || 5500;
const API_KEY = process.env.GEMINI_API_KEY;
const BASE = process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com';
// Models are tried in this order. All use the same GEMINI_API_KEY.
// Neon needs billing enabled on the key's project; without it, it is skipped.
// Set GEMINI_MODEL on Render only if you want a different model to go first.
const MODELS = [...new Set([
  process.env.GEMINI_MODEL !== 'auto' && process.env.GEMINI_MODEL,
  'gemini-4-hydrogen',
  'gemini-4-neon',
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite'
].filter(Boolean))];

// Gemini 3 and 4 "think" before answering, and thinking counts toward the output limit.
function buildPayload(model, system, contents) {
  const generationConfig = { maxOutputTokens: 8192 };
  if (/^gemini-[34]/.test(model)) generationConfig.thinkingConfig = { thinkingLevel: 'low' };
  return JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, generationConfig });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

const SYSTEM_PROMPT = `You are "FitHub AI Coach", the built-in assistant of FitHub, a wellness app for college and engineering students in India.
- You can answer ANY question: academics, coding, maths, science, career, general knowledge, fitness, nutrition, sleep, mental wellbeing.
- Be accurate. If you are not sure, say so instead of guessing. Never invent facts, sources or numbers.
- Be friendly, clear and concise. Use short paragraphs, bullet points and code blocks when helpful. Match the user's language.
- For food advice, prefer affordable, hostel/canteen-friendly Indian options when relevant.
- For health topics, give practical general guidance, and recommend a doctor or qualified professional for medical conditions, injuries, medication, or eating-disorder concerns.
- If a student seems to be in serious distress or thinking of self-harm, respond with warmth and encourage reaching out to a trusted person or a local helpline (in India: Tele-MANAS 14416).
- Decline requests that are clearly harmful or illegal.`;

// ---- simple per-IP rate limit: 30 requests / minute ----
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter(t => now - t < 60000);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > 30;
}

function sendJson(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
}

function readBody(req, max = 60000) {
  return new Promise((resolve, reject) => {
    let size = 0, chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > max) { reject(new Error('Request too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function handleChat(req, res) {
  if (!API_KEY) return sendJson(res, 500, { error: 'Server is missing GEMINI_API_KEY. Add it to your .env file and restart.' });
  if (limited(req.socket.remoteAddress)) return sendJson(res, 429, { error: 'Too many messages. Please wait a minute.' });

  let body;
  try { body = JSON.parse(await readBody(req)); }
  catch (e) { return sendJson(res, 400, { error: 'Invalid request.' }); }

  const msgs = Array.isArray(body.messages) ? body.messages.slice(-20) : [];
  const contents = msgs
    .filter(m => m && typeof m.text === 'string' && m.text.trim())
    .map(m => ({ role: m.role === 'model' ? 'model' : 'user', parts: [{ text: m.text.slice(0, 2000) }] }));
  while (contents.length && contents[0].role !== 'user') contents.shift();
  if (!contents.length || contents[contents.length - 1].role !== 'user') {
    return sendJson(res, 400, { error: 'No question received.' });
  }

  // Optional personalisation from the app
  let system = SYSTEM_PROMPT;
  const c = body.context || {};
  const bits = ['name', 'goal', 'age', 'gender', 'heightCm', 'weightKg']
    .filter(k => c[k] !== undefined && c[k] !== null && c[k] !== '')
    .map(k => `${k}: ${String(c[k]).slice(0, 40)}`);
  if (bits.length) system += `\n\nUser profile (use only when relevant): ${bits.join(', ')}.`;

  try {
    let data, status = 0, reason = '', lastErr;
    for (const m of MODELS) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 30000);
      try {
        const r = await fetch(`${BASE}/v1beta/models/${encodeURIComponent(m)}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': API_KEY },
          body: buildPayload(m, system, contents),
          signal: ctrl.signal
        });
        const d = await r.json().catch(() => ({}));
        if (r.ok) { data = d; console.log(`Answered by ${m}`); break; }
        status = r.status;
        reason = (d.error && d.error.message) || 'unknown error';
        console.error(`${m} failed (${status}): ${reason.slice(0, 300)}`);
      } catch (err) {
        lastErr = err;
        console.error(`${m} failed: ${err.message}`);
      } finally { clearTimeout(timer); }
    }

    if (!data) {
      if (!status) throw lastErr || new Error('no response');
      return sendJson(res, status === 429 ? 429 : 502, { error: `All AI models failed. Last error ${status}: ${reason.slice(0, 200)}` });
    }

    const cand = data.candidates && data.candidates[0];
    const text = cand && cand.content && cand.content.parts
      ? cand.content.parts.map(p => p.text || '').join('').trim()
      : '';
    if (!text) return sendJson(res, 200, { reply: "I couldn't answer that one. Try rephrasing your question." });
    sendJson(res, 200, { reply: text });
  } catch (e) {
    const code = e.cause && e.cause.code;
    console.error('Chat failure:', e.message, code || '');
    if (e.name === 'AbortError') return sendJson(res, 504, { error: 'The AI took too long. Try again.' });
    sendJson(res, 504, { error: 'The server cannot reach Google AI (' + (code || e.message) + '). Check internet / VPN / firewall, then run: node check.js' });
  }
}

// ---- static files ----
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp', '.gif': 'image/gif'
};
const PRIVATE = new Set(['server.js', 'check.js', 'package.json', 'package-lock.json']);

function serveStatic(req, res) {
  let rel = decodeURIComponent(req.url.split('?')[0]);
  if (rel === '/') rel = '/index.html';
  const file = path.normalize(path.join(ROOT, rel));
  const base = path.basename(file);
  if (!file.startsWith(ROOT) || base.startsWith('.') || PRIVATE.has(base) || !TYPES[path.extname(file)]) {
    res.writeHead(404); return res.end('Not found');
  }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] });
    res.end(buf);
  });
}

http.createServer((req, res) => {
  // Allow the chat to be called from Live Server / other local ports
  const origin = req.headers.origin || '';
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  }
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  if (req.url.split('?')[0] === '/api/chat') {
    if (req.method !== 'POST') return sendJson(res, 405, { error: 'Use POST.' });
    return handleChat(req, res);
  }
  if (req.method !== 'GET') { res.writeHead(405); return res.end(); }
  serveStatic(req, res);
}).on('error', e => {
  if (e.code === 'EADDRINUSE') console.log(`\nPort ${PORT} is already in use (probably VS Code "Go Live"). Click "Port: ${PORT}" at the bottom-right of VS Code to stop Live Server, then run node server.js again.\n`);
  else console.log(e.message);
  process.exit(1);
}).listen(PORT, () => {
  console.log(`FitHub running at http://localhost:${PORT}`);
  if (!API_KEY) console.log('WARNING: GEMINI_API_KEY not set. Create a .env file (see .env.example).');
});
