/* Jaar 1: schop en bijl verschijnen niet uit het niets. Wie begint te graven of te hakken, bukt en neemt zijn gereedschap van de grond; is het werk gedaan, dan legt hij het weer neer of draagt hij het mee tot hij iets anders vastneemt.
   Hoe hij bukt, komt uit een opname (bukken.js); het gereedschap ligt waar zijn hand uitkomt. Enkel beeld: de regels weten hier niets van. Tijden in echte seconden, zodat het van dichtbij niet in slow motion gaat. */
import * as THREE from 'three';
import { kiesBuk, duurBuk, pakBuk, plekBuk } from '../kamp/bukken.js';
const SOORT = { graven: 'spade', hakken: 'bijl' }, NABIJ = 1.7, GREEP = .22 /* van het blad tot waar de hand de steel neemt */, BLIJFT = 75, MEEST = 16, KLEUR = new THREE.Color('#ffffff');
export function maakGerei({ grond, cam }) {
  const ligt = [], M = new THREE.Matrix4(), P = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), bol = new THREE.Sphere(new THREE.Vector3(), 1), kijk = new THREE.Frustum();
  /* rechts voor zijn voeten, dwars op zijn kijkrichting: waar de hand vanzelf komt als hij bukt */
  const leg = (soort, st, rechts, f, naam) => { const c = Math.cos(st.a), s = Math.sin(st.a), k = rechts ? 1 : -1, { voor, zij } = naam ? plekBuk(f, naam, rechts) : { voor: .35, zij: .16 * k }, a = st.a + 1.2 * k; ligt.push({ soort, x: st.x + c * voor - s * zij - Math.cos(a) * GREEP, z: st.z + s * voor + c * zij - Math.sin(a) * GREEP, a, t: 0 }); if (ligt.length > MEEST) ligt.shift(); return ligt.at(-1); };
  return {
    ligt,
    /* wk = het werk volgens de regels, eigen = een klus met eigen gerei. Geeft terug wat hij in de hand heeft en of hij nu bukt */
    stap(B, wk, st, dt, { eigen, last, zit, rechts = true } = {}) {
      const wil = eigen ? null : SOORT[wk] ?? null, q = B.gerei ??= { hand: null, f: null, t: 0, stil: 0, van: null }; q.t += dt; q.stil = st.v < .3 ? q.stil + dt : 0;
      const af = () => { if (q.van) q.van = null; else if (q.hand) leg(q.hand, st, rechts); q.hand = q.f = null; };
      if ((eigen || zit) && (q.hand || q.f)) af();
      if (!q.f && q.hand && (last || q.hand !== wil && q.stil > (wk ? .1 : 9))) { if (last) af(); else { q.f = 'neer'; q.t = 0; q.naam = kiesBuk(B.f, q.n = (q.n || 0) + 1); } }
      if (!q.f && !q.hand && wil && !last) { let i = -1, d = NABIJ; ligt.forEach((l, n) => { const e = Math.hypot(l.x - st.x, l.z - st.z); if (l.soort === wil && !l.bezet && e < d) { d = e; i = n; } }); q.naam = kiesBuk(B.f, q.n = (q.n || 0) + 1); q.van = i >= 0 ? ligt[i] : leg(wil, st, rechts, B.f, q.naam); q.van.bezet = true; q.punt = [q.van.x + Math.cos(q.van.a) * GREEP, 0, q.van.z + Math.sin(q.van.a) * GREEP]; q.punt[1] = grond(q.punt[0], q.punt[2]) + .06; q.f = 'op'; q.t = 0; }
      const D = q.f ? duurBuk(B.f, q.naam) : 1, VAST = D * pakBuk(q.naam || 'schep');
      if (q.f === 'op') { if (!q.hand && q.t > VAST) { q.hand = q.van.soort; const i = ligt.indexOf(q.van); if (i >= 0) ligt.splice(i, 1); q.van = null; } if (q.t > D) q.f = null; }
      else if (q.f === 'neer') { if (q.hand && q.t > VAST) { leg(q.hand, st, rechts, B.f, q.naam); q.hand = null; } if (q.t > D) q.f = null; }
      if (q.f === null && q.van) { q.van.bezet = false; q.van = null; }
      return { hand: q.hand, werk: q.f ? undefined : wk, raap: q.f ? { naam: q.naam, q: q.t / D, kant: rechts ? 1 : 0, punt: q.f === 'op' ? q.punt : null, dicht: q.f === 'neer' ? q.t < VAST : undefined } : undefined };
    },
    teken(Fi, dt) {
      if (!ligt.length) return; kijk.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      for (let i = ligt.length - 1; i >= 0; i--) { const l = ligt[i]; l.t += dt; const e = .12, y = grond(l.x, l.z), hx = (grond(l.x + e, l.z) - grond(l.x - e, l.z)) / e / 2, hz = (grond(l.x, l.z + e) - grond(l.x, l.z - e)) / e / 2;
        bol.center.set(l.x, y, l.z); if (l.t > BLIJFT && !l.bezet && !kijk.intersectsSphere(bol)) { ligt.splice(i, 1); continue; } /* wat blijft liggen, verdwijnt enkel als niemand kijkt */
        Z.set(-hx, 1, -hz).normalize(); Y.set(Math.cos(l.a), 0, Math.sin(l.a)); Y.addScaledVector(Z, -Y.dot(Z)).normalize(); X.crossVectors(Y, Z); /* het blad ligt plat, de steel volgt de helling */
        M.makeBasis(Z, Y, X.negate()).setPosition(P.set(l.x, y, l.z).addScaledVector(Z, .08).addScaledVector(Y, GREEP)); Fi.zet(l.soort, M, KLEUR); }
    },
  };
}
