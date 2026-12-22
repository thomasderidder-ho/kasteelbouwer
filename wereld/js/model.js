/* Kasteelbouwer – interactief dorpsmodel: de schil. Twee werkmodi op dezelfde staat: de sokkel (terrein, niveaus, paden, erven, voeten) en het
   dorp (wat er op de voeten staat, van hout naar steen). dorp.js levert vlakken en bewerkingen (zuivere data); de schil doet beeld,
   licht, tikken, ongedaan maken, opmerkingen en bewaren. Bewaard wordt in de database van het artifact (staten/dorp, log, opmerkingen),
   zodat de bouwthreads kunnen lezen wat Thomas verandert; zonder database in deze browser. */
import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { T, hoogte } from './terrein.js';
import { stofMateriaal, patroonMateriaal, HEEFT } from './stof.js';
import { maakDorp } from './dorp.js';

const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), zaad = +(q.get('zaad') || 1);
let hout = null, steen = null; try { hout = (await import('./hout-op-sokkel.js')).hout; } catch (e) { console.info('hout ontbreekt', e?.message); } try { steen = (await import('./steen-op-sokkel.js')).steen; } catch (e) { console.info('steen ontbreekt', e?.message); }
const MODI = [['sokkel', 'Sokkel'], ['dorp', 'Dorp']], FASEN = ['Eerste huizen', 'Nederzetting', 'Gehucht'], SCHUIF = [['dichtheid', 'Dichtheid'], ['aanbouw', 'Aanbouw'], ['steen', 'Hout → steen'], ['wit', 'Kalk']], PERFASE = new Set(['steen', 'wit']);
const NAAM = { verschuif: 'Verschuiven', draai: 'Draaien', groter: 'Groter', kleiner: 'Kleiner', hoger: 'Hoger', lager: 'Lager', weg: 'Verwijderen' };
const KLEUREN = { land: ['#99937f', '#ffffff', 'land'], gras: ['#a19b86', '#ffffff', 'land'], keermuur: ['#aaa69c', '#ffffff', 'keermuur'], sokkel: ['#d9a066', '#ffffff', 'sokkel'], sokkelvloer: ['#e6b77f', '#ffffff', 'sokkelvloer'], erf: ['#c9c2b0', '#ffffff', 'erf'], pad: ['#d8d3c6', '#ffffff', 'pad'], vloer: ['#e4e0d6', '#ffffff', 'vloer'], aarde: ['#8f8471', '#ffffff', 'aarde'], ruine: ['#8d7f74', '#ffffff', 'ruine'], water: ['#7fa3ad', '#ffffff', 'water'], hout: ['#a08a72', '#7d6249'], donker: ['#4a4640', '#241d17'], rietdek: ['#c2b79c', '#a98e58'], massa: ['#cfcbc2', '#ffffff', 'muur'], dak: ['#d6d2c9', '#ffffff', 'dak'] };
const kleurVan = g => { if (g.startsWith('h:')) { const k = hout?.kleuren?.[g.slice(2)] || {}; return { grijs: k.grijs || '#b9b7b1', materiaal: k.materiaal || '#b39c70', patroon: k.patroon, stof: k.stof, dubbel: k.dubbel }; } const k = KLEUREN[g] || steen?.kleuren?.[g] || ['#bbbbbb', '#bbbbbb']; return { grijs: k[0], materiaal: k[1], stof: k[2] }; };
const P = maakDorp({ hoogte, zaad, hout, steen });
const nu = { modus: q.get('modus') || 'sokkel', fase: +(q.get('fase') || 3), stof: !q.has('grijs'), kies: null, stand: null, cam: 'overzicht' };
const nieuwSchuif = () => ({ dichtheid: .5, aanbouw: .5, steen: { ...P.STEEN }, wit: { 1: 0, 2: .15, 3: .5 } });
const w = { P, schuif: nieuwSchuif(), staat: P.voorstel(), terug: [], weer: [], gewijzigd: false }, hier = () => w;
const opt = () => ({ modus: nu.modus, fase: nu.fase, dichtheid: w.schuif.dichtheid, aanbouw: w.schuif.aanbouw, steen: nu.steen ?? w.schuif.steen[nu.fase], wit: w.schuif.wit[nu.fase], bouw: nu.bouw ?? null });

/* ---------- beeld ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: q.has('test') }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const LUCHT = 0xcdd6d8, scene = new THREE.Scene(); scene.background = new THREE.Color(LUCHT); scene.fog = new THREE.Fog(LUCHT, 140, 520);
const cam = new THREE.PerspectiveCamera(40, 1, .1, 1500), ctl = new MapControls(cam, renderer.domElement); Object.assign(ctl, { maxPolarAngle: 1.53, minDistance: 2, maxDistance: 260, enableDamping: true, dampingFactor: .12, zoomToCursor: true });
const hemi = new THREE.HemisphereLight(0xd3e2f4, 0xb89f80, 1.42), zon = new THREE.DirectionalLight(0xfff1dc, 3.05); zon.castShadow = true; zon.shadow.mapSize.set(4096, 4096); zon.shadow.bias = -.0005; zon.shadow.normalBias = .02;
{ const s = zon.shadow.camera; s.left = s.bottom = -72; s.right = s.top = 72; s.far = 280; } scene.add(hemi, zon, zon.target);
const dorp = new THREE.Group(), land = new THREE.Group(), gloed = new THREE.Group(); scene.add(land, dorp, gloed);
const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 2, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd98a3c, depthTest: false, transparent: true, opacity: .9 })); ring.visible = false; ring.renderOrder = 5; scene.add(ring);
// vlakken die weinig verschillen delen hun normaal: een zacht geknikte muur leest als één muur
function zacht(g, vl) { g.computeVertexNormals(); const P = g.attributes.position.array, N = g.attributes.normal.array, M = new Map(), n = P.length / 3, F = N.slice(), K = i => (Math.round(P[i * 3] * 40) * 73856093 ^ Math.round(P[i * 3 + 1] * 40) * 19349663 ^ Math.round(P[i * 3 + 2] * 40) * 83492791) | 0;
  for (let i = 0; i < n; i++) { const k = K(i), l = M.get(k); if (l) l.push(i); else M.set(k, [i]); }
  for (const l of M.values()) for (const i of l) { const drempel = vl[Math.floor(i / 6)][4]?.zacht ? .3 : .9; let x = 0, y = 0, z = 0; for (const j of l) if (F[i * 3] * F[j * 3] + F[i * 3 + 1] * F[j * 3 + 1] + F[i * 3 + 2] * F[j * 3 + 2] > drempel) { x += F[j * 3]; y += F[j * 3 + 1]; z += F[j * 3 + 2]; } const L = Math.hypot(x, y, z) || 1; N[i * 3] = x / L; N[i * 3 + 1] = y / L; N[i * 3 + 2] = z / L; } }
function mesh(vl, kleur, opt = {}, stof = null) { const p = new Float32Array(vl.length * 18), c = new Float32Array(vl.length * 18), K = new THREE.Color(stof ? '#ffffff' : kleur), T2 = new THREE.Color(), pl = stof && new Float32Array(vl.length * 18), wi = stof && new Float32Array(vl.length * 6); let k = 0, r = 0, w = 0;
  for (const Q of vl) { const ao = Q[4]?.ao, f0 = Q[4]?.licht ?? 1, K2 = Q[4]?.kleur && !stof && nu.stof ? T2.set(Q[4].kleur) : K; for (const i of ao && stof !== 'land' && Math.abs(ao[0] - ao[2]) > Math.abs(ao[1] - ao[3]) ? [1, 2, 3, 1, 3, 0] : [0, 1, 2, 0, 2, 3]) { const v = Q[i], f = (ao ? .32 + .68 * ao[i] : 1) * f0; p[k++] = v[0]; p[k++] = v[1]; p[k++] = v[2]; if (stof) { const j = w * 3; const ro = v[3] != null && stof !== 'land'; pl[j] = ro ? v[3] * .5 : v[0]; pl[j + 1] = v[1]; pl[j + 2] = ro ? v[4] * .5 : v[2]; wi[w++] = Q[4]?.witV ? Q[4].witV[i] : Q[4]?.wit ?? 0; } c[r++] = K2.r * f; c[r++] = K2.g * f; c[r++] = K2.b * f; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (stof) { g.setAttribute('plek', new THREE.BufferAttribute(pl, 3)); g.setAttribute('wit', new THREE.BufferAttribute(wi, 1)); } zacht(g, vl); const m = new THREE.Mesh(g, stof ? stofMateriaal(stof, { steen: '#c2ab8a', ...opt }) : opt.patroon ? patroonMateriaal(opt) : new THREE.MeshLambertMaterial({ vertexColors: true, shadowSide: THREE.DoubleSide, ...opt })); m.castShadow = m.receiveShadow = true; m.userData.vl = vl; return m; }
const leeg = g => { for (const m of [...g.children]) { g.remove(m); m.geometry.dispose(); m.material.dispose(); } };
function tekenLand() { leeg(land); const K = kleurVan('land'), vl = [], a = T.x0 + 12, b = T.z0 + 12, L = T.stap * (T.n - 1) - 24, st = 4, n = Math.floor(L / st), h = new Float32Array((n + 1) * (n + 1));
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = a + i * st, z = b + j * st; h[j * (n + 1) + i] = P.grond(x, z) - (P.binnen(w.staat, x, z) ? 7 : 0); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const p = (i2, j2) => [a + i2 * st, h[j2 * (n + 1) + i2], b + j2 * st]; vl.push([p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)]); }
  const m = mesh(vl, nu.stof ? K.materiaal : K.grijs, {}, nu.stof ? 'land' : null); m.castShadow = false; m.userData.land = true; land.add(m);
  const zee = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: nu.stof ? 0x3f7387 : 0x7b8c94 })); zee.position.set(P.midden[0], .1, P.midden[1]); land.add(zee); }
let vuil = true, info = {};
function teken() { const t0 = performance.now(); leeg(dorp); const G = P.vlakken(w.staat, opt()); let tri = 0;
  for (const [g, vl] of Object.entries(G)) { const K = kleurVan(g), m = mesh(vl, nu.stof ? K.materiaal : K.grijs, { ...(K.dubbel ? { side: THREE.DoubleSide } : {}), ...(nu.stof && K.patroon ? { patroon: K.patroon, groep: g } : {}) }, nu.stof && HEEFT.has(K.stof) ? K.stof : null); m.userData.groep = g; dorp.add(m); tri += vl.length * 2; }
  const c = P.cameras(w.staat, opt()).overzicht, [x, y, z] = c.naar, h = Math.atan2(c.van[2] - z, c.van[0] - x) + .8; zon.target.position.set(x, y, z); zon.position.set(x + Math.cos(h) * 80, y + 78, z + Math.sin(h) * 80); renderer.shadowMap.needsUpdate = true;
  info = { ms: Math.round(performance.now() - t0), tri, huizen: P.SP.voeten(w.staat, opt()).length }; markeer(); balk(); vuil = true; }
function markeer() { leeg(gloed); if (nu.kies == null) { $('kaart').hidden = true; vuil = true; return; } const I = P.info(w.staat, opt(), nu.kies); if (!I) { nu.kies = null; $('kaart').hidden = true; return; }
  const vl = []; for (const m of dorp.children) for (const Q of m.userData.vl) if (Q[4]?.id === nu.kies) vl.push(Q); if (vl.length) { const m = mesh(vl, '#ffffff'); m.material.dispose(); m.material = new THREE.MeshBasicMaterial({ color: 0xe08a35, transparent: true, opacity: .38, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false }); m.castShadow = m.receiveShadow = false; gloed.add(m); }
  $('kaart').hidden = false; $('kt').textContent = I.titel; $('kp').textContent = I.tekst || ''; $('acties').replaceChildren(...I.kan.filter(a => a !== 'nieuw').map(a => { const b = document.createElement('button'); b.textContent = I.namen?.[a] || NAAM[a] || a; if (a === 'verschuif') b.setAttribute('aria-pressed', nu.stand === 'verschuif'); b.onclick = () => a === 'verschuif' ? zetStand(nu.stand === 'verschuif' ? null : 'verschuif') : doe({ actie: a, id: nu.kies }); return b; })); vuil = true; }
function kijk(naam) { nu.cam = naam; const C = P.cameras(w.staat, opt()), c = C[naam] || Object.values(C)[0]; const smal = innerWidth < innerHeight ? 1.45 : 1; cam.fov = Math.min(82, c.fov * (c.fov < 60 ? smal : 1.1)); ctl.maxPolarAngle = c.fov >= 60 ? 2.1 : 1.53; ctl.minDistance = .5; cam.position.set(...c.van); ctl.target.set(...c.naar); cam.updateProjectionMatrix(); ctl.update(); balk(); vuil = true; }

/* ---------- bewerken ---------- */
let mT = 0; function meld(t, ms = 3200) { $('meld').textContent = t; $('meld').hidden = false; clearTimeout(mT); mT = setTimeout(() => { $('meld').hidden = true; }, ms); }
function zetStand(s) { nu.stand = s; ring.visible = false; if (s === 'verschuif') meld('Tik waar het huis moet komen.'); if (s === 'nieuw') meld('Tik waar je een huis wilt.'); if (s === 'op') meld('Tik op de plek van je opmerking.'); balk(); markeer(); }
function doe(o) { const r = P.bewerk(w.staat, opt(), o); if (r.fout) { meld(r.fout); return; } w.terug.push(w.staat); if (w.terug.length > 60) w.terug.shift(); w.weer = []; w.staat = r.staat; w.gewijzigd = true; nu.kies = r.id ?? null; nu.stand = null; teken(); bewaar(); logboek(o); }
$('terug').onclick = () => { if (!w.terug.length) return; w.weer.push(w.staat); w.staat = w.terug.pop(); nu.kies = null; teken(); bewaar(); logboek({ actie: 'ongedaan' }); };
$('weer').onclick = () => { if (!w.weer.length) return; w.terug.push(w.staat); w.staat = w.weer.pop(); nu.kies = null; teken(); bewaar(); logboek({ actie: 'opnieuw' }); };
$('her').onclick = () => { w.terug.push(w.staat); w.weer = []; w.schuif = nieuwSchuif(); w.staat = P.voorstel(); w.gewijzigd = false; nu.kies = null; schuiven(); teken(); bewaar(); logboek({ actie: 'voorstel terug' }); };
$('nieuw').onclick = () => zetStand(nu.stand === 'nieuw' ? null : 'nieuw'); $('op').onclick = () => zetStand(nu.stand === 'op' ? null : 'op');
$('stof').onclick = () => { nu.stof = !nu.stof; tekenLand(); teken(); };
// groei: het dorp huis per huis zien ontstaan, in de volgorde waarin het gebouwd is
let gT = 0; function groei() { const stop = () => { clearInterval(gT); gT = 0; nu.groei = null; nu.steen = nu.bouw = null; if (nu.faseVoor) { nu.fase = nu.faseVoor; nu.faseVoor = null; } teken(); balk(); }; if (gT) return stop(); let i = 0; nu.kies = null; nu.faseVoor = nu.fase; const S2 = nu.modus === 'sokkel' ? [1, 2, 3].map(f => ({ fase: f })) : [{ fase: 1, steen: 0 }, { fase: 2, steen: 0 }, { fase: 2, steen: .1 }, { fase: 2, steen: .2 }, ...Array.from({ length: 16 }, (_, q) => ({ fase: 3, steen: .2 + q * .05 }))]; const stap = () => { if (i >= S2.length) { clearInterval(gT); gT = setTimeout(stop, 1600); return; } Object.assign(nu, S2[i++]); nu.groei = i; teken(); }; gT = setInterval(stap, nu.modus === 'sokkel' ? 1400 : 800); stap(); }
$('groei').onclick = groei;
function schuiven() { $('schuif').replaceChildren(...SCHUIF.filter(([id]) => nu.modus === 'dorp' || !PERFASE.has(id)).map(([id, naam]) => { const d = document.createElement('div'), l = document.createElement('label'), i = document.createElement('input'); d.className = 's'; l.textContent = naam; l.htmlFor = 's-' + id; Object.assign(i, { type: 'range', id: 's-' + id, min: 0, max: 1, step: .05, value: PERFASE.has(id) ? w.schuif[id][nu.fase] : w.schuif[id] });
  i.oninput = () => { PERFASE.has(id) ? w.schuif[id][nu.fase] = +i.value : w.schuif[id] = +i.value; clearTimeout(i._t); i._t = setTimeout(() => { w.gewijzigd = true; teken(); bewaar(); logboek({ actie: 'schuif', id, waarde: +i.value }); }, 90); }; d.append(l, i); return d; })); }
function balk() { $('terug').disabled = !w.terug.length; $('weer').disabled = !w.weer.length; $('her').disabled = !w.gewijzigd; $('nieuw').setAttribute('aria-pressed', nu.stand === 'nieuw'); $('op').setAttribute('aria-pressed', nu.stand === 'op'); $('stof').setAttribute('aria-pressed', nu.stof); $('groei').textContent = nu.groei ? 'Stop' : '▶ Groei';
  const rij = (el, l, aan, f) => { if (el.children.length !== l.length) el.replaceChildren(...l.map(() => document.createElement('button'))); l.forEach((t, i) => { const b = el.children[i]; b.textContent = t[1]; b.setAttribute('aria-pressed', t[0] === aan); b.onclick = () => f(t[0]); }); };
  rij($('piste'), hout || steen ? MODI : MODI.filter(([id]) => id === 'sokkel'), nu.modus, id => { nu.modus = id; wissel(false); }); rij($('fase'), FASEN.map((f, i) => [i + 1, f]), nu.fase, f => { nu.fase = f; wissel(false); });
  rij($('kijk'), Object.keys(P.cameras(w.staat, opt())).map(k => [k, k[0].toUpperCase() + k.slice(1)]), nu.cam, kijk); }
function wissel(p) { nu.kies = null; nu.stand = null; if (p) tekenLand(); schuiven(); teken(); spelden(); }

/* ---------- tikken en slepen ---------- */
const straal = new THREE.Raycaster(), pt = new THREE.Vector2();
function tref(e) { pt.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); straal.setFromCamera(pt, cam); const h = straal.intersectObjects([...dorp.children, land.children[0]], false)[0]; if (!h) return null; const Q = h.object.userData.vl[Math.floor(h.faceIndex / 2)]; return { p: h.point, id: Q[4]?.id ?? null }; }
let neer = null; const el = renderer.domElement;
el.addEventListener('pointerdown', e => { if (!e.isPrimary) { neer = null; return; } neer = { x: e.clientX, y: e.clientY, t: tref(e) }; if (neer.t && nu.kies != null && neer.t.id === nu.kies && !nu.stand) { neer.sleep = true; ctl.enabled = false; } }, true);
el.addEventListener('pointermove', e => { if (!neer?.sleep || Math.hypot(e.clientX - neer.x, e.clientY - neer.y) < 8) return; const t = tref(e); if (t) { ring.visible = true; ring.position.copy(t.p).y += .15; vuil = true; } });
const op = e => { if (!neer) return; const n = neer; neer = null; ctl.enabled = true; ring.visible = false; vuil = true; const ver = Math.hypot(e.clientX - n.x, e.clientY - n.y) > 8; if (n.sleep && ver) { const t = tref(e); if (t) doe({ actie: 'verschuif', id: nu.kies, x: t.p.x, z: t.p.z }); return; } if (ver) return;
  const t = n.t; if (!t) { nu.kies = null; markeer(); return; } if (nu.stand === 'verschuif') return doe({ actie: 'verschuif', id: nu.kies, x: t.p.x, z: t.p.z }); if (nu.stand === 'nieuw') return doe({ actie: 'nieuw', x: t.p.x, z: t.p.z }); if (nu.stand === 'op') { zetStand(null); return nota({ id: Date.now().toString(36), piste: nu.modus, fase: nu.fase, x: t.p.x, y: t.p.y, z: t.p.z, huis: t.id, tekst: '' }); }
  nu.kies = t.id; markeer(); };
el.addEventListener('pointerup', op); el.addEventListener('pointercancel', () => { neer = null; ctl.enabled = true; ring.visible = false; });

/* ---------- opmerkingen en bewaren ---------- */
let db = null, notities = new Map(), open = null; const LS = 'dorpsmodel-3';
const lokaal = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } }, zetLokaal = o => { try { localStorage.setItem(LS, JSON.stringify(o)); } catch { } };
const wacht = new Map(); function schrijf(pad, data) { if (!db) return; const v = wacht.get(pad); wacht.set(pad, data); if (v !== undefined) return; const ga = async () => { while (true) { const d = wacht.get(pad); try { d === null ? await db.doc(pad).delete() : await db.doc(pad).set(d); } catch (e) { console.warn('bewaren', e?.message); } if (wacht.get(pad) === d) { wacht.delete(pad); return; } } }; setTimeout(ga, 500); }
function bewaar() { const k = 'dorp', d = { versie: 3, zaad, staat: w.staat, schuif: w.schuif, gewijzigd: w.gewijzigd, tijd: new Date().toISOString() }; const l = lokaal(); (l.staten = l.staten || {})[k] = d; zetLokaal(l); schrijf('staten/' + k, d); }
function logboek(o) { const t = Date.now(); schrijf('log/' + t.toString(36), { ...o, id: o.id ?? null, piste: nu.modus, fase: nu.fase, tijd: new Date(t).toISOString() }); }
function neem(k, d) { if (k !== 'dorp' || !d?.gewijzigd || d.versie !== 3 || d.zaad !== zaad || w.terug.length) return; try { P.SP.raster(d.staat, { fase: 3 }); } catch { return; } w.terug = [P.voorstel()]; w.schuif = { ...nieuwSchuif(), ...d.schuif }; w.staat = d.staat; w.gewijzigd = true; schuiven(); teken(); }
function nota(n) { open = n; $('tekst').value = n.tekst; $('nweg').hidden = !notities.has(n.id); $('nota').hidden = false; $('tekst').focus(); }
$('nok').onclick = () => { open.tekst = $('tekst').value.trim(); if (open.tekst) { open.tijd = new Date().toISOString(); notities.set(open.id, open); bewaarNota(open.id, open); } $('nota').hidden = true; spelden(); meld('Opmerking bewaard.'); }; $('nx').onclick = () => { $('nota').hidden = true; };
$('nweg').onclick = () => { notities.delete(open.id); bewaarNota(open.id, null); $('nota').hidden = true; spelden(); };
function bewaarNota(id, d) { const l = lokaal(); l.nota = Object.fromEntries(notities); zetLokaal(l); schrijf('opmerkingen/' + id, d && { ...d }); }
function spelden() { const l = [...notities.values()].filter(n => n.piste === nu.modus && n.fase === nu.fase); $('spelden').replaceChildren(...l.map((n, i) => { const b = document.createElement('button'), s = document.createElement('span'); b.className = 'speld'; s.textContent = i + 1; b.append(s); b.title = n.tekst; b.setAttribute('aria-label', 'Opmerking: ' + n.tekst); b.onclick = () => nota({ ...n }); b._n = n; return b; })); vuil = true; }
const v3 = new THREE.Vector3(); function zetSpelden() { for (const b of $('spelden').children) { v3.set(b._n.x, b._n.y + .4, b._n.z).project(cam); b.hidden = v3.z > 1 || Math.abs(v3.x) > 1 || Math.abs(v3.y) > 1; b.style.transform = `translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * innerHeight - 34}px)`; } }

/* ---------- start ---------- */
function maat() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); vuil = true; } addEventListener('resize', maat); ctl.addEventListener('change', () => { vuil = true; });
function beeld() { ctl.update(); if (vuil) { vuil = false; renderer.render(scene, cam); zetSpelden(); } } renderer.setAnimationLoop(q.has('test') ? null : beeld);
if (q.has('kaal')) for (const i of ['boven', 'onder']) $(i).style.display = 'none';
if (innerWidth > 900) $('regel').open = true;
{ const l = lokaal(); for (const [k, d] of Object.entries(l.staten || {})) neem(k, d); for (const [k, n] of Object.entries(l.nota || {})) notities.set(k, n); }
maat(); tekenLand(); schuiven(); teken(); kijk(q.get('cam') || 'overzicht'); spelden(); beeld(); $('laad').hidden = true;
window.__m = { nu, w, P, opt, doe, kijk, teken, beeld, hier, tref, info: () => info, wissel, zet: o => { Object.assign(nu, o); wissel(true); beeld(); } }; window.__klaar = true;
if (window.claude?.use) try { db = await window.claude.use('db'); if (db) { const [s, n] = await Promise.all([db.collection('staten').get(), db.collection('opmerkingen').get()]); for (const d of s.docs) neem(d.id, structuredClone(d.data())); for (const d of n.docs) notities.set(d.id, { ...d.data() }); spelden(); } } catch (e) { console.warn('database', e?.message); }
