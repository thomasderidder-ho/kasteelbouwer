// Toetst de afspraak in ronde/js/plugins.js zonder beeld: node ronde/hulp/plugins-proef.mjs
import assert from 'node:assert/strict';
const LS = new Map(); globalThis.localStorage = { getItem: k => LS.get(k) ?? null, setItem: (k, v) => LS.set(k, v) }; globalThis.window = { __q: '' }; globalThis.location = { search: '' }; const log = []; console.info = (...a) => log.push(a.join(' '));
const P = await import('../js/plugins.js'), maak = (start, voor = ['klaus']) => ({ titel: 't', voor, laad: async () => ({ default: { start } }) });
const DB = new Map(), db = { doc: p => ({ set: async d => DB.set(p, d) }), collection: c => ({ get: async () => ({ docs: [...DB].filter(([k]) => k.startsWith(c + '/')).map(([k, d]) => ({ id: k.slice(c.length + 1), data: () => d })) }) }) };
const L = [{ x: 1, z: 2, tekst: ['a'] }], W = ['In de wind'];
await P.startPlugins({ speler: 'oliver' }, { a: maak(() => ({ plekken: () => [] })) }); assert.deepEqual(P.pluginsAan(), []); assert.equal(P.pas('plekken', L, {}), L);
let n = 0, m0; await P.startPlugins({ speler: 'klaus', spel: 's1', db }, { goed: maak(m => { m0 = m; return { stap: () => n++, woorden: () => [], plekken: l => l.map(q => { q.tekst = []; return q; }) }; }) });
P.meld('stap', null, .1); assert.equal(n, 1); assert.deepEqual(P.pas('woorden', W, {}), []); assert.deepEqual(P.pas('plekken', L, {})[0].tekst, []); assert.deepEqual(L[0].tekst, ['a']);
assert.equal(await m0.meting.schrijf('1', { a: 1 }), true); assert.deepEqual([...DB.keys()], ['meting/goed-1']); assert.equal((await m0.meting.lees())[0].id, '1');
// stuk: bij start, te traag, in een haakje, asynchroon, geen lijst. Telkens gaat enkel die plugin uit
await P.startPlugins({ speler: 'klaus' }, { startstuk: maak(() => { throw Error('x'); }), traag: maak(() => new Promise(() => {})), geenbestand: { titel: '', voor: ['klaus'], laad: () => import('./bestaat-niet.js') }, stap: maak(() => ({ stap() { throw Error('y'); }, woorden: () => [] })), later: maak(() => ({ async stap() { throw Error('z'); } })), raar: maak(() => ({ plekken: () => 'nee' })), leeg: maak(() => {}) });
assert.deepEqual(P.pluginsAan().sort(), ['later', 'leeg', 'raar', 'stap']); P.meld('stap', null, .1); await new Promise(r => setTimeout(r)); assert.deepEqual(P.pas('woorden', W, {}), W); assert.equal(P.pas('plekken', L, {}), L); assert.deepEqual(P.pluginsAan(), ['leeg']);
window.__q = 'test&plugin=a'; await P.startPlugins({}, { a: maak(() => ({}), []) }); assert.deepEqual(P.pluginsAan(), ['a']);
console.log('plugins: alles goed'); process.exit(0);
