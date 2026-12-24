// Het eerste licht: hoe het kamp erbij ligt als een nieuw seizoen begint. Het beeld roept dit op terwijl het donker is, dus niemand ziet iemand verspringen.
// Wie niets moet dragen, zit al bij het vuur; één oudere wakkert het aan. Wie werkt, komt net uit zijn hut of van onder zijn zeil. In de winter zitten de kinderen al op een kluit bij de warmte.
import { inIets } from './ruimte.js';
import { isLijn, wereld, maat } from './kamp.js';
import { gebruik } from './gebruik.js';
import { samen, zitplek, vuurkring, ontspan, staOp, spelUit, warmgroep, kleine, HOU } from './samen.js';
const naar = (w, q) => Math.atan2(q.x - w.x, q.z - w.z), VOLGORDE = [2, 6, 9, 4, 0, 10, 7, 1, 5, 3, 8, 11]; // de ouderen (2 en 6) zijn het eerst wakker
const leeg = w => { ontspan(w); w.zit = w.avond = false; w.av = null; w.op = w.recht = 0; w.bezig = w.kijk = null; w.praat = 0; w.draai = 0; w.buiten = false; };

export function gloren(R) {
  R.gloor = R.nu; const S = samen(R), G = gebruik(R), K = vuurkring(R), V = R.vuur; for (const k of S.kringen) k.wie.fill(null); [0, 1].forEach(n => spelUit(R, n)); S.plan = null;
  const vrij = VOLGORDE.filter(i => R.wie[i].rol !== 'geit').sort((a, b) => (R.wie[a].rol === 'bouw') - (R.wie[b].rol === 'bouw')), stoker = R.wie[vrij[0] ?? 2]; R.wie.forEach(leeg); R.kinderen.forEach(leeg);
  /* de kinderen eerst: die kiezen de warmste kant, de volwassenen schikken zich errond */
  if (G.kluit) R.speur?.forEach((g, n) => { g.fase = 'thuis'; const kids = (n ? [3, 4] : [0, 1, 2]).map(i => R.kinderen[i]); warmgroep(R, kids, n); kids.forEach((k, i) => { k.hs = 12 + i * 9; }); });
  const kids = R.kinderen.filter(k => k.zit);
  let b = null; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = { x: V.x + Math.cos(a) * 1.25, z: V.z + Math.sin(a) * 1.25 }, n = (inIets(R, q) ? 9 : 0) - Math.min(2.4, ...kids.map(k => Math.hypot(k.x - q.x, k.z - q.z))); if (!b || n < b.n) b = { ...q, n }; }
  Object.assign(stoker, { x: b.x, z: b.z, aan: 55, stil: true, zit: true, houding: HOU.hurken, bezig: 'vuur', doet: null, draagt: false, last: null }); stoker.hoek = naar(stoker, V);
  const bij = vrij.filter(i => R.wie[i] !== stoker).slice(0, R.nu ? G.kring : 7); let p = 0; for (const i of bij) { const w = R.wie[i]; for (; p < K.wie.length; p++) { const q = zitplek(K, p); if (inIets(R, q) || [stoker, ...kids].some(k => Math.hypot(k.x - q.x, k.z - q.z) < .75)) continue; Object.assign(w, { x: q.x, z: q.z, kring: K, plek: p, zit: true, stil: true, aan: w.rol === 'bouw' ? 22 + S.r() * 26 : 0, bezig: R.sz > 2 ? 'warmen' : null, vorige: null, lui: false, duurt: 60 + S.r() * 60, hs: 20 + S.r() * 30, houding: kleine(S.r, [0, 1, 2, 3, 6]), bz: { soort: R.sz > 2 ? 'warmen' : null, s: 20 + S.r() * 20 } }); w.hoek = naar(w, V); K.wie[p++] = w; break; } }
  /* de anderen staan voor hun hut of zeil */
  const slaap = R.plannen.filter(q => ['hut', 'afdak'].includes(q.soort) && q.klaar != null && !q.vernield && !isLijn(q)); if (!slaap.length) { if (!R.nu) eerste(R, R.wie.filter(w => w !== stoker && !w.kring)); return; }
  R.wie.forEach((w, i) => { if (w === stoker || w.kring) return; const q = slaap[(i / 3 | 0) % slaap.length], [bb, l] = maat(q); for (const [x, z] of [[(i % 3 - 1) * 1.1, l / 2 + 1.1], [(i % 3 - 1) * 1.1, -l / 2 - 1.1], [bb / 2 + 1, i % 3 - 1], [-bb / 2 - 1, i % 3 - 1]]) { const [X, Z] = wereld(q.vorm, x, z), o = { x: X, z: Z }; if (inIets(R, o) || R.vol?.(X, Z, .3)) continue; Object.assign(w, o); w.hoek = naar(w, V); break; } });
}
/* de eerste ochtend, nog zonder dak: wie niet aan het vuur zit, staat in groepjes van twee of drie tussen de bagage; de dieren grazen aan de rand */
function eerste(R, rest) {
  const V = R.vuur, zet = (w, a, d) => { for (let i = 0; i < 12; i++) { const h = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .5, o = { x: V.x + Math.cos(h) * d, z: V.z + Math.sin(h) * d }; if (inIets(R, o) || R.vol?.(o.x, o.z, .4)) continue; Object.assign(w, o); w.hoek = naar(w, V); return; } };
  rest.forEach((w, i) => zet(w, 1.9 * (i / 2 | 0) + (i % 2) * .22, 4.4 + (i % 2) * .5)); R.kinderen.forEach((k, i) => k.zit || zet(k, 2.6 + i * .3, 3.4 + (i % 2) * .7));
  R.geiten.forEach((q, i) => zet(q, 4.2 + i * .25, 9 + i % 3 * 1.6)); R.honden.forEach((q, i) => zet(q, .8 + i * 2.6, 3.2)); if (R.ezel) zet(R.ezel, 5.4, 7);
}
/* gehurkt bij het vuur: hout bijleggen, porren, blazen */
export function aanwakkeren(R, w, dt) { if (R.fase !== 'plannen') w.aan = 0; else w.aan -= dt; if (w.aan > 0) { w.stil = true; w.doet = null; w.draagt = false; w.hoek = naar(w, R.vuur); return; } w.bezig = null; staOp(w, dt); }
