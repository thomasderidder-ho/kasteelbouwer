/* node doe.mjs OPDRACHT naam=waarde ...   (POORT=8301) */
const [op, ...r] = process.argv.slice(2), o = { op }; for (const q of r) { const i = q.indexOf('='), v = q.slice(i + 1); o[q.slice(0, i)] = v !== '' && !isNaN(v) ? +v : v; }
const a = await fetch(`http://127.0.0.1:${process.env.POORT || 8301}`, { method: 'POST', body: JSON.stringify(o) }); const t = await a.json(); if (t.beelden?.length > 1) { const { execFileSync } = await import('child_process'), f = t.beelden.at(-1).replace(/(\.jpg)$/, '-blad$1'); execFileSync('python3', [new URL('blad.py', import.meta.url).pathname, f, String(o.kol || 3), ...t.beelden]); t.blad = f; delete t.beelden; }
console.log(typeof t === 'string' ? t : JSON.stringify(t, null, 1));
