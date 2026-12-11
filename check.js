/* Run:  node check.js   -> tests your internet, your Gemini key and your model. */
const fs = require('fs'),
    path = require('path'),
    dns = require('dns');
try { dns.setDefaultResultOrder('ipv4first'); } catch (e) {}
['.env', 'key.env'].forEach(n => {
    try {
        fs.readFileSync(path.join(__dirname, n), 'utf8').split(/\r?\n/).forEach(l => {
            const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
            if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
        });
    } catch (e) {}
});
const KEY = process.env.GEMINI_API_KEY;
let MODEL = process.env.GEMINI_MODEL || 'auto';
const why = e => (e.cause && (e.cause.code || e.cause.message)) || e.message;
(async() => {
    console.log('Node version :', process.version, process.version.split('.')[0].slice(1) < 18 ? '  <-- TOO OLD, install Node 18+ from nodejs.org' : '(ok)');
    console.log('Key found    :', KEY && KEY !== 'paste_your_key_here' ? 'yes (' + KEY.slice(0, 6) + '...)' : 'NO. Put GEMINI_API_KEY=... in key.env');
    try { const r = await fetch('https://www.google.com', { method: 'HEAD' });
        console.log('Internet     : ok (' + r.status + ')'); } catch (e) { console.log('Internet     : FAILED ->', why(e), '\n   Check Wi-Fi, turn OFF VPN/proxy, allow Node.js in firewall/antivirus.'); return; }
    try {
        const L = await (await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': KEY || '' } })).json();
        if (L.models) {
            const names = L.models.filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace('models/', '')).filter(n => /^gemini-/.test(n));
            console.log('Models for your key:', names.slice(0, 12).join(', '));
            const pick = names.filter(n => /flash/.test(n) && !/(image|tts|live|audio|exp)/.test(n)).sort().reverse()[0] || names[0];
            if (MODEL === 'auto' || !names.includes(MODEL)) { console.log('Model "' + MODEL + '" is not available -> testing with', pick);
                MODEL = pick; }
        } else console.log('Model list  : HTTP error ->', (L.error && L.error.message) || JSON.stringify(L).slice(0, 150));
    } catch (e) {}
    try {
        const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + MODEL + ':generateContent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY || '' },
            body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Say hello in 3 words' }] }] })
        });
        const d = await r.json();
        if (r.ok) console.log('Gemini       : WORKS ->', d.candidates[0].content.parts[0].text.trim());
        else console.log('Gemini       : HTTP', r.status, '->', (d.error && d.error.message) || JSON.stringify(d).slice(0, 200));
    } catch (e) { console.log('Gemini       : FAILED to connect ->', why(e), '\n   Google AI is blocked on this network. Try mobile hotspot, or deploy the server online (see README).'); }
})();