/* Jaar 1: schop en bijl verschijnen niet uit het niets. Wie begint te graven of te hakken, bukt en neemt zijn gereedschap van de grond; is het werk gedaan, dan legt hij het weer neer of draagt hij het mee tot hij iets anders vastneemt.
   Enkel beeld: de regels weten hier niets van. Tijden in echte seconden, zodat het van dichtbij niet in slow motion gaat. */
import * as THREE from 'three';
const SOORT = { graven: 'spade', hakken: 'bijl' }, OP = 1.1, VAST = .5, NEER = 1, LOS = .55, NABIJ = 1.7, BLIJFT = 75, MEEST = 16, KLEUR = new THREE.Color('#ffffff');
export function maakGerei({ grond, cam }) {
  const ligt = [], M = new THREE.Matrix4(), P = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), bol = new THREE.Sphere(new THREE.Vector3(), 1), kijk = new THREE.Frustum();
  /* rechts voor zijn voeten, dwars op zijn kijkrichting: waar de hand vanzelf komt als hij bukt */
  const leg = (soort, st, rechts, voor = .42) => { const c = Math.cos(st.a), s = Math.sin(st.a), k = rechts ? 1 : -1; ligt.push({ soort, x: st.x + c * voor - s * .16 * k, z: st.z + s * voor + c * .16 * k, a: st.a + 1.2 * k, t: 0 }); if (ligt.length > MEEST) ligt.shift(); return ligt.at(-1); };
  return {
    ligt,
    /* wk = het werk volgens de regels, eigen = een klus met eigen gerei. Geeft terug wat hij in de hand heeft en of hij nu bukt */
    stap(B, wk, st, dt, { eigen, last, zit, rechts = true } = {}) {
      const wil = eigen ? null : SOORT[wk] ?? null, q = B.gerei ??= { hand: null, f: null, t: 0, stil: 0, van: null }; q.t += dt; q.stil = st.v < .3 ? q.stil + dt : 0;
      const af = () => { if (q.van) q.van = null; else if (q.hand) leg(q.hand, st, rechts, .15); q.hand = q.f = null; };
      if ((eigen || zit) && (q.hand || q.f)) af();
      if (!q.f && q.hand && (last || q.hand !== wil && q.stil > (wk ? .1 : 2.5))) { if (last) af(); else { q.f = 'neer'; q.t = 0; } }
      if (!q.f && !q.hand && wil && !last) { let i = -1, d = NABIJ; ligt.forEach((l, n) => { const e = Math.hypot(l.x - st.x, l.z - st.z); if (l.soort === wil && !l.bezet && e < d) { d = e; i = n; } }); q.van = i >= 0 ? ligt[i] : leg(wil, st, rechts); q.van.bezet = true; q.f = 'op'; q.t = 0; }
      if (q.f === 'op') { if (!q.hand && q.t > VAST) { q.hand = q.van.soort; const i = ligt.indexOf(q.van); if (i >= 0) ligt.splice(i, 1); q.van = null; } if (q.t > OP) q.f = null; }
      else if (q.f === 'neer') { if (q.hand && q.t > LOS) { leg(q.hand, st, rechts); q.hand = null; } if (q.t > NEER) q.f = null; }
      if (q.f === null && q.van) { q.van.bezet = false; q.van = null; }
      return { hand: q.hand, werk: q.f ? 'rapen' : wk };
    },
    teken(Fi, dt) {
      if (!ligt.length) return; kijk.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      for (let i = ligt.length - 1; i >= 0; i--) { const l = ligt[i]; l.t += dt; const e = .12, y = grond(l.x, l.z), hx = (grond(l.x + e, l.z) - grond(l.x - e, l.z)) / e / 2, hz = (grond(l.x, l.z + e) - grond(l.x, l.z - e)) / e / 2;
        bol.center.set(l.x, y, l.z); if (l.t > BLIJFT && !l.bezet && !kijk.intersectsSphere(bol)) { ligt.splice(i, 1); continue; } /* wat blijft liggen, verdwijnt enkel als niemand kijkt */
        Z.set(-hx, 1, -hz).normalize(); Y.set(Math.cos(l.a), 0, Math.sin(l.a)); Y.addScaledVector(Z, -Y.dot(Z)).normalize(); X.crossVectors(Y, Z); /* het blad ligt plat, de steel volgt de helling */
        M.makeBasis(Z, Y, X.negate()).setPosition(P.set(l.x, y, l.z).addScaledVector(Z, .035).addScaledVector(Y, .22)); Fi.zet(l.soort, M, KLEUR); }
    },
  };
}
