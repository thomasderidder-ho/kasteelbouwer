/* Kasteelbouwer – de eerste nederzetting tekenen (gegevens en regels: nederzetting.js).
   maakNederzetting({ THREE, V, scene, mat, hoogte }) → { zet(plan, { stand }), weg(), groep }
     stand(gebouw) → 0..FASEN.length: hoe ver het gebouw is (6 of meer = klaar; 2.5 = half skelet). Elk gebouw is één mesh, dus de nederzetting groeit gebouw per gebouw. */
import { stukken } from './nederzetting.js';
import { vul } from './nederzetting-vlak.js';

export function maakNederzetting({ THREE, V, scene, mat, hoogte, kleur }) {
  const groep = new THREE.Group(); groep.name = 'nederzetting'; scene.add(groep);
  const K = kleur || (() => ({ c: new THREE.Color(.7, .7, .7), m: 0 }));
  // zachte normalen voor het riet (sm = 3): gemiddeld over gedeelde hoekpunten van de buitenhuid
  function zacht(geom, sm) { const n = geom.attributes.normal.array, P = geom.attributes.position.array, acc = new Map(), key = k => Math.round(P[k] * 200) + ',' + Math.round(P[k + 1] * 200) + ',' + Math.round(P[k + 2] * 200);
    for (const st of [0, 1]) for (let t = 0; t < sm.length; t++) if (sm[t] === 3) for (let v = 0; v < 3; v++) { const k = (t * 3 + v) * 3, kk = key(k); let a = acc.get(kk); if (!st) { if (!a) acc.set(kk, a = [0, 0, 0]); a[0] += n[k]; a[1] += n[k + 1]; a[2] += n[k + 2]; } else { const l = Math.hypot(...a) || 1; n[k] = a[0] / l; n[k + 1] = a[1] / l; n[k + 2] = a[2] / l; } } }
  const maak = (lijst, stand = 99) => { const geo = new V.Geo(), oud = geo.tri; geo.tri = function (...x) { oud.apply(this, x); this.sm[this.sm.length - 1] = this.smooth === 3 ? 3 : 0; };
    vul(geo, lijst, K, stand);
    if (!geo.p.length) return null; const g = geo.geometry(); zacht(g, geo.sm); const ms = new THREE.Mesh(g, mat); ms.castShadow = ms.receiveShadow = true; return ms; };
  const per = new Map();
  const weg = id => { const m = per.get(id); if (m) { m.removeFromParent(); m.geometry.dispose(); per.delete(id); } };
  function zet(plan, { stand = () => 99 } = {}) {
    const over = new Set(per.keys()), doe = (id, lijst, st) => { const sl = JSON.stringify([st]); weg(id); over.delete(id); const m = maak(lijst, st); if (m) { m.userData = { kind: 'nederzetting', id }; per.set(id, m); groep.add(m); } };
    for (const g of plan.gebouwen) doe('g' + g.id, stukken(g, { hoogte: plan.grond || hoogte }), stand(g));
    for (const e of plan.erven) if (e.stukken?.length) doe('e' + e.id, e.stukken, 99);
    if (plan.los?.length) doe('los', plan.los, 99);
    for (const id of over) weg(id);
  }
  return { zet, groep, weg: () => { for (const id of [...per.keys()]) weg(id); }, tris: () => { let n = 0; for (const m of per.values()) n += m.geometry.attributes.position.count / 3; return n; } };
}
