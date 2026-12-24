/* Jaar 1: het onweer van de zomerstorm. Eén lijst voor beeld en geluid: SLAGEN.
   st = seconde in de storm; afst = hoe ver de inslag is, in meter (het geluid doet er 340 m per seconde over, dus ongeveer 3 seconden per kilometer); draai = plaats ten opzichte van de kijkrichting, in graden; grond = true: zichtbare straal die het land verlicht met harde schaduwen, false: enkel licht achter de wolken; kracht 0 tot 1.
   KINDEREN: elke slag is één flits met hoogstens één zwakkere naflits, en tussen twee slagen zit minstens 4 seconden. De grens in de richtlijn voor toegankelijke websites (WCAG 2.3.1) is drie flitsen in één seconde. Vraagt het toestel om minder beweging, dan valt de naflits weg en is de flits half zo sterk. */
import * as THREE from 'three';
import { U } from '../stof.js';
import { L } from '../lucht.js';
export const SLAGEN = [
  { st: 8.4, afst: 2600, draai: -14, grond: false, kracht: .55 }, { st: 14.6, afst: 1700, draai: 16, grond: true, kracht: .7 }, { st: 19.7, afst: 1100, draai: -9, grond: false, kracht: .8 },
  { st: 24.4, afst: 320, draai: 9, grond: true, kracht: 1 }, { st: 30.6, afst: 2100, draai: -17, grond: true, kracht: .6 }, { st: 36.8, afst: 3400, draai: 12, grond: false, kracht: .4 } ];
const DUUR = 1.3, NA = .34, RAD = Math.PI / 180, stil = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
/* verloop van één flits: in een twintigste seconde aan, dan uitdovend, met een zwakkere naflits */
const piek = (t, d) => t < 0 ? 0 : Math.min(1, t / .05) * Math.exp(-Math.max(0, t - .05) * d), verloop = t => stil?.matches ? piek(t, 5) * .5 : Math.max(piek(t, 5), .5 * piek(t - NA, 5));
export function maakOnweer(K) {
  const hemel = K.sc.children.find(c => c.isHemisphereLight), koud = new THREE.Color('#d3e0ff'), stof = new THREE.MeshBasicMaterial({ color: '#dfe8ff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, forceSinglePass: true }), straal = new THREE.Mesh(new THREE.BufferGeometry(), stof), richt = new THREE.Vector3(); straal.frustumCulled = false; straal.visible = false; straal.renderOrder = 8; K.sc.add(straal); let nu = -1, omgezet = false;
  /* de straal: een grillige lijn van wolk tot grond met enkele zijtakken, als dunne stroken naar de camera gekeerd */
  function teken(s, az) { const ver = Math.min(s.afst, 900), o = K.cam.position, dx = Math.sin(az), dz = -Math.cos(az), p = [], hoog = ver * .62, dik = ver * .0022, tak = (u, y, eind, b, spreid, diep) => { let a = [u, y]; const n = Math.max(4, Math.round((y - eind) / hoog * 26)), stap = (y - eind) / n; for (let i = 0; i < n; i++) { const q = [a[0] + (Math.random() - .5) * stap * 1.5 + spreid * stap, a[1] - stap * (.7 + Math.random() * .6)], w = b * (diep ? 1 - i / n * .8 : 1), v = [[a[0] - w, a[1]], [a[0] + w, a[1]], [q[0] + w, q[1]], [q[0] - w, q[1]]]; for (const j of [0, 1, 2, 0, 2, 3]) p.push(o.x + dx * ver - dz * v[j][0], v[j][1], o.z + dz * ver + dx * v[j][0]); if (diep < 2 && i > 3 && Math.random() < .2) tak(q[0], q[1], q[1] - (q[1] - eind) * (.3 + Math.random() * .3), b * .45, (Math.random() < .5 ? -1 : 1) * (.5 + Math.random() * .5), diep + 1); a = q; } }; tak(0, hoog, -10, dik, 0, 0); straal.geometry.dispose(); straal.geometry = new THREE.BufferGeometry(); straal.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); }
  return {
    get sterkte() { return L.uFlits.value.w; },
    /* na het licht van het moment. st = seconde in de storm of null, az = kijkrichting + 180 in graden (zoals de camera) */
    zet(st, az) {
      let i = -1; if (st != null) i = SLAGEN.findIndex(s => st >= s.st && st < s.st + DUUR); const s = SLAGEN[i], f = s ? verloop(st - s.st) * s.kracht : 0;
      if (i !== nu) { nu = i; if (s) { const a = (az + 180 + s.draai) * RAD, h = (s.grond ? 26 : 34) * RAD; L.uFlits.value.set(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h), 0); /* het licht komt meer van opzij dan de straal zelf, anders vallen alle schaduwen recht naar de camera */ const b = a + Math.sign(s.draai) * 48 * RAD; richt.set(Math.sin(b) * Math.cos(h), Math.sin(h), -Math.cos(b) * Math.cos(h)); if (s.grond) teken(s, a); } }
      L.uFlits.value.w = f; const land = !!s?.grond && f > .02; straal.visible = land && f > s.kracht * .12; stof.opacity = Math.min(1, f * 1.6); if (straal.visible) stof.color.set('#dfe8ff').multiplyScalar(3 + 9 * f);
      if (land !== omgezet) { omgezet = land; K.ren.shadowMap.needsUpdate = true; }
      if (f > 0) { if (land) { U.uZon.value.copy(richt); K.zon.position.copy(richt).multiplyScalar(420).add(K.zon.target.position); /* nooit donkerder dan het stormlicht zelf: anders volgt op de flits een dip en dan nog een sprong */ const was = K.zon.intensity, w = Math.min(1, 10 * f / (was + .01)); K.zon.color.lerp(koud, w); K.zon.intensity = Math.max(was, 10 * f); U.uWolk.value.x *= 1 - Math.min(1, f * 2); U.uZonK.value.lerp(koud.clone().multiplyScalar(1.1 * f), w); } const q = f * (land ? .25 : .9); hemel.color.lerp(koud, q * .6); hemel.intensity *= 1 + q; U.uHemel.value.multiplyScalar(1 + q * .8); K.vuil = true; }
    } }; }
