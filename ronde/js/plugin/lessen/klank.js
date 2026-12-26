// Vogelgeluid voor de les, via de audiocontext van het spel (die is op iPhone al vrijgegeven door een tik) en even luid als het spel zelf.
// Bestanden laden pas als een les begint. Basis = de pagina zelf, want gebundelde scripts krijgen een andere naam.
const map = () => globalThis.__lessenGeluid ?? 'ronde/lessen/geluid/', buf = new Map();
let eigen = null, nu = null;
const ctxVan = G => G?.context ?? (eigen ??= new (globalThis.AudioContext || globalThis.webkitAudioContext)());
async function laad(ctx, naam) {
  if (!buf.has(naam)) buf.set(naam, fetch(new URL(map() + naam + '.mp3', document.baseURI)).then(r => { if (!r.ok) throw Error(naam + ' ' + r.status); return r.arrayBuffer(); }).then(a => new Promise((ja, nee) => ctx.decodeAudioData(a, ja, nee))));
  return buf.get(naam);
}
export const voorladen = (G, namen) => { const ctx = ctxVan(G); for (const n of namen) laad(ctx, n).catch(() => buf.delete(n)); };
/* speelt één opname; geeft een belofte die klaar is als ze gedaan is (of gestopt). hard = volume van het spel, 0 = stil */
export async function speel(G, naam) {
  stop(); const ctx = ctxVan(G); if (ctx.state === 'suspended') try { await ctx.resume(); } catch { /* geen geluid */ }
  const b = await laad(ctx, naam), s = ctx.createBufferSource(), g = ctx.createGain(), hard = G ? Math.max(0, Math.min(1, G.hard ?? 1)) : 1;
  s.buffer = b; g.gain.value = .9 * hard; s.connect(g).connect(ctx.destination);
  return new Promise(ja => { const mij = { s, ja }; nu = mij; s.onended = () => { if (nu === mij) nu = null; ja(); }; s.start(); });
}
export function stop() { const n = nu; nu = null; if (n) { try { n.s.onended = null; n.s.stop(); } catch { /* al gedaan */ } n.ja(); } }
export const speelt = () => !!nu;
