// Meet hoe lang de speler over elke stap doet. Telt enkel tijd waarop de pagina in beeld is; bewaart lokaal en, als dat kan, in de databank van het artifact.
// s = seconden in de stap, stil = daarvan zonder enige aanraking (langer dan een halve minuut), weg = pagina dicht of niet in beeld.
export function maakTijd(oud) {
  const T = oud || { id: 's' + Date.now().toString(36) + Math.floor(Math.random() * 1e4), begonnen: new Date().toISOString(), stappen: [], notities: [] }; let vorige = performance.now(), aangeraakt = vorige, deel = null;
  if (oud) { const s = T.stappen.at(-1); if (s && T.laatst) { s.weg += Math.max(0, Math.round((Date.now() - T.laatst) / 1000)); s.keren++; } }
  for (const e of ['pointerdown', 'pointermove', 'wheel', 'keydown']) addEventListener(e, () => aangeraakt = performance.now(), { passive: true, capture: true });
  return {
    T, stap(k, naam) { if (T.stappen.at(-1)?.k === k) return; T.stappen.push({ k, naam, van: new Date().toISOString(), s: 0, stil: 0, weg: 0, keren: 0, deel: {}, tel: {} }); deel = null; },
    deel(d) { deel = d; }, tel(k, n = 1) { const s = T.stappen.at(-1); if (s) s.tel[k] = (s.tel[k] || 0) + n; }, zet(k, v) { const s = T.stappen.at(-1); if (s) s[k] = v; },
    tik() { const nu = performance.now(), d = (nu - vorige) / 1000, s = T.stappen.at(-1); vorige = nu; T.laatst = Date.now(); if (!s) return; if (d > 3) { s.weg += d; s.keren++; return; } s.s += d; if (nu - aangeraakt > 3e4) s.stil += d; if (deel) s.deel[deel] = (s.deel[deel] || 0) + d; },
    stilte: () => (performance.now() - aangeraakt) / 1000,
    netjes() { const r = v => Math.round(v); return { ...T, stappen: T.stappen.map(s => ({ ...s, s: r(s.s), stil: r(s.stil), weg: r(s.weg), deel: Object.fromEntries(Object.entries(s.deel).map(([k, v]) => [k, r(v)])) })), totaal: r(T.stappen.reduce((a, s) => a + s.s, 0)) }; },
  };
}
// Databank van het artifact, als die er is. Schrijft hoogstens één keer tegelijk per document.
export function maakKluis() {
  let db = null; const bezig = {}, wacht = {}; const klaar = (async () => { try { db = await window.claude?.use?.('db') || null; } catch { db = null; } return db; })();
  async function schrijf(pad, data) { if (!db) return; if (bezig[pad]) { wacht[pad] = data; return; } bezig[pad] = true; try { await db.doc(pad).set(data); } catch (e) { console.info('niet in de databank bewaard', e?.message); } bezig[pad] = false; if (wacht[pad]) { const d = wacht[pad]; delete wacht[pad]; schrijf(pad, d); } }
  return { klaar, schrijf, async laatste(past = () => true) { await klaar; if (!db) return null; try { const s = await db.collection('spel').get(); return s.docs.map(d => ({ id: d.id, ...d.data() })).filter(past).sort((a, b) => b.laatst - a.laatst)[0] || null; } catch { return null; } } };
}
