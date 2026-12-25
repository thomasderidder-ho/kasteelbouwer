/* De maaiers op het hooiland: mensen met een zeis die op de maailijn van kruidlaag.js lopen. De lijn komt van de shader (strookNr), de mens van het kamp (figuur.js, gang.js, maai.js);
   hier gebeurt enkel de koppeling. Elke maaier heeft een stuk baan van 2,2 m breed. Zijn stappen en zwaaien volgen de afgelegde weg en niet de klok, dus het gras valt altijd waar het blad is,
   ook als het seizoen versneld, gepauzeerd of teruggespoeld wordt.
   Tempo: bij een seizoen van 2 minuten vordert een maaier 0,23 m per seconde, iets vlugger dan in de proef met de zeis (0,18); trager vraagt meer maaiers (keuze, geen meting).
   Er staan er hoogstens MAX tegelijk in beeld, de dichtste bij de camera eerst. */
import * as THREE from 'three';
import { klem, h2 } from './land.js';
import { UK, MAAI } from './kruidlaag.js';
import { maakFiguren, figuur, gangMens } from './kamp/figuur.js';
import { maakGang } from './kamp/gang.js';
import { HALF, X0, Z0, X1, Z1, NX, NZ, buiten } from './maat.js';
import { gangMaaier, MAAIV, ZEIS } from './kamp/maai.js';
const RX = .6, RZ = .8, HOEK = Math.atan2(RZ, RX), VOOR = ZEIS.mid + ZEIS.r * .72, VER = 130, TEMPO = .23, mod = (v, n) => v - Math.floor(v / n) * n;

export function maakMaaivolk({ land, kruid, max = 24, duur = 120 }) { kruid.maaiplan({ tempo: TEMPO, duur: duur * (MAAI[1] - MAAI[0]) });
  const groep = new THREE.Group(), g = (x, z) => land.op(x, z), hooi = (x, z) => { const k = (Math.round(klem(z - Z0, 0, NZ - 1)) * NX + Math.round(klem(x - X0, 0, NX - 1))) * 4, W = land.wei; return W[k + 1] > 128 && W[k + 2] < 128 && W[k] > 100; };
  let F = null, vlek = null, L = null; const v = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), OP = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(), n3 = new THREE.Vector3();
  /* zodra er gemaaid wordt: wie krijgt welk stuk? Een stuk met minder dan 2,5 m hooi krijgt niemand */
  const verdeel = () => { const { x: br, y: st, w: sch } = UK.uPlan.value; L = []; const R = (Math.max(-X0, X1, -Z0, Z1) * 1.5 | 0); for (let b = Math.floor(-R / br); b <= R / br; b++) for (let k = Math.floor(-R / st); k <= R / st; k++) { const c = (b + .5) * br; let a = 1e9, e = -1e9; for (let u = .25; u < st; u += .5) { const q = k * st + u, x = q * RX - c * RZ, z = q * RZ + c * RX; if (buiten(x, z) < HALF - 4 && hooi(x, z)) { a = Math.min(a, u - .25); e = u + .25; } } if (e - a < 2.5) continue;
      L.push({ id: 700 + L.length, c, u0: k * st, a, e, start: sch * mod(b, 6) / 6, x: (k * st + (a + e) / 2) * RX - c * RZ, z: (k * st + (a + e) / 2) * RZ + c * RX }); } return L; };
  const maak = q => { const i = q.id; q.f = figuur({ rol: 'boer', leeftijd: 18 + Math.floor(40 * h2(i, 3)), vrouw: h2(i, 4) < .4 ? 1 : 0 }, i); const x0 = (q.u0 + q.a - VOOR) * RX - q.c * RZ, z0 = (q.u0 + q.a - VOOR) * RZ + q.c * RX; q.gang = maakGang({ op: t => ({ x: x0 + t * MAAIV * RX, z: z0 + t * MAAIV * RZ, ang: HOEK, dist: t * MAAIV }) }, g, gangMaaier(gangMens(q.f), q.f.lengte / 1.7)); };
  const begin = () => { const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); F = maakFiguren({ max: max * 26, mens: max, mat }); F.group.traverse(o => { o.castShadow = false; }); groep.add(F.group);   /* de schaduwkaart wordt maar af en toe ververst: een zachte vlek onder de voeten loopt wel altijd mee */
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(30,26,18,.55)'); r.addColorStop(1, 'rgba(30,26,18,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); vlek = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.3, .9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), max); vlek.frustumCulled = false; groep.add(vlek); };
  let was = '';
  /* elk beeld: a = hoe ver het maaien staat (0 tot 1), bezig = is het hooitijd. Geeft true zolang er mensen in beeld kunnen zijn */
  const stap = (cam, tijd) => { const { z: m, w: bezig } = UK.uHooi.value, sleutel = [UK.uPlan.value.x, UK.uPlan.value.y, UK.tWei.value?.version].join(); groep.visible = false; if (bezig < .5 || m <= 0 || m >= 1 || groep.userData.uit) return false; if (sleutel !== was) { was = sleutel; verdeel(); } cam.getWorldDirection(v);
    const { y: st, w: sch } = UK.uPlan.value, D = L.map(q => { const X = q.x - cam.position.x, Z = q.z - cam.position.z, d = Math.hypot(X, Z, g(q.x, q.z) - cam.position.y); return [X * v.x + Z * v.z + (g(q.x, q.z) - cam.position.y) * v.y < -8 ? 1e9 : d, q]; }).filter(q => q[0] < VER).sort((a, b) => a[0] - b[0]).slice(0, max); if (!D.length) return false; if (!F) begin(); groep.visible = true; F.begin(); let n = 0;
    for (const [, q] of D) { if (!q.gang) maak(q); const f = (m / .97 - q.start) / (1 - sch) * st, weg = klem(f, q.a, q.e) - q.a, t = weg / MAAIV, bezigNu = f > q.a && f < q.e, s = q.gang.op(t); F.teken(q.f, { ...s.s, t: tijd + q.id, gang: s, maai: bezigNu ? t : t > 0 ? t - t % ZEIS.T : 0 });
      const h = .4, hx = (g(s.x + h, s.z) - g(s.x - h, s.z)) / (2 * h), hz = (g(s.x, s.z + h) - g(s.x, s.z - h)) / (2 * h); vlek.setMatrixAt(n++, M.compose(S.set(s.x, s.y + .03, s.z), Q.setFromUnitVectors(OP, n3.set(-hx, 1, -hz).normalize()), v.set(1, 1, 1))); }
    F.eind(); vlek.count = n; vlek.instanceMatrix.needsUpdate = true; return true; };
  return { groep, stap, get maaiers() { return L; }, zetAan: ja => { groep.userData.uit = !ja; } }; }
