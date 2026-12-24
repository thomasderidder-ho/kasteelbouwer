/* Kust: de pagina van de aankomst. Eén klok (S.t); licht, boten, mensen en camera volgen eruit. De zee zelf rekent door op de gewone tijd. */
import * as THREE from 'three';
import { K } from '../kern.js';
import { maakFiguren } from '../kamp/figuur.js';
import { maakDieren } from '../kamp/viervoeter.js';
import { TUIGVORM } from '../kamp/tuig.js';
import { WOLK, U } from '../stof.js';
import { maakLicht } from './licht.js';
import { maakLanding } from './landing.js';
import { maakFilm } from './film.js';
import { STRAND, SCHIP, RICHTING } from './baai.js';
const $ = i => document.getElementById(i), mix = (a, b, t) => a + (b - a) * t, glad = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vW;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = vec4(transformed, 1.);\n#ifdef USE_BATCHING\nq = batchingMatrix * q;\n#endif\nvW = q.xyz; }'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; ${WOLK}`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= .78 + .3 * texture2D(uRuis, vec2(vW.x + vW.z, vW.y) * 1.9).r;').replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse *= wolk(vW);'); };
const licht = K.kwal === 'licht', fijn = { licht: .62, midden: .8 }[K.kwal] ?? 1, Fi = maakFiguren({ max: 420, mens: 18, fijn, mat, extra: TUIGVORM, dichtbij: { licht: { max: 2, laag: 5 }, midden: { max: 4, laag: 8 } }[K.kwal] ?? { max: 6, laag: 12 } }), Di = maakDieren({ max: { ezel: 1, geit: 7, hond: 1 }, fijn }); K.sc.add(Fi.group, Di.groep);
const LI = maakLicht(K), L = maakLanding({ K, Fi, Di }); K.sc.add(L.groep); const FM = maakFilm(L, { kort: !new URLSearchParams(location.search).has('lang') });
const { RIT, T, TIJD } = L, S = { t: 0, speelt: false, snel: 1, cam: null, beeld: -1, storm: 0, stormDoel: 0, naam: 'aankomst' }; let nr = 0;

/* ---------- camera: elk standpunt volgt iets; wie zelf draait of zoomt, houdt de camera tot hij terug wil ---------- */
const stel = () => [K.D.x, K.D.z, K.D.r, K.D.az, K.D.el].join(), zet = (q, meteen) => { const [x, z, r, az, el] = q; Object.assign(K.D, { x, z, r, az: K.C.az + ((az - K.C.az + 540) % 360 - 180), el }); if (meteen) Object.assign(K.C, K.D); };
function regie(meteen) { if (S.cam === null) return; if (S.cam !== stel()) { S.cam = null; bord(); return; } const { nr: i, op } = FM.camera(S.t), knip = i !== S.beeld && (S.beeld < 0 || S.snel > 2 || FM.knip(i) || Math.abs(i - S.beeld) > 1); S.beeld = i; zet(op, meteen || knip); S.cam = stel(); }
const volgFilm = () => { S.helder = false; S.beeld = -1; S.cam = stel(); regie(true); };

/* ---------- tekst ---------- */
let bordje = ''; function bord() { const z = S.stormDoel ? 'Stormzee, zoals tijdens de zomerstorm.' : FM.tekst(S.t), fa = FM.fase(S.t), k = z + fa + S.speelt + S.snel + (S.cam === null) + S.stormDoel; if ($('klok') && !S.sleep) { $('klok').value = FM.naarFilm(S.t) / FM.duur; const m = v => Math.floor(v / 60) + ':' + String(Math.floor(v % 60)).padStart(2, '0'), u = m(FM.naarFilm(S.t)) + ' / ' + m(FM.duur); if ($('tijd').textContent !== u) $('tijd').textContent = u; } if (k === bordje) return; bordje = k; if (!$('verhaal')) return; $('verhaal').textContent = z; $('speelt').textContent = S.speelt ? 'Pauze' : S.t >= FM.eind ? 'Opnieuw' : S.t > 0 ? 'Verder' : 'Start'; $('volg').hidden = S.cam !== null; $('storm').setAttribute('aria-pressed', !!S.stormDoel); $('film').classList.toggle('uit', !!S.stormDoel); document.querySelectorAll('[data-fase]').forEach(b => b.setAttribute('aria-pressed', !S.stormDoel && +b.dataset.fase === fa)); document.querySelectorAll('[data-snel]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.snel === S.snel)); }

/* ---------- één beeld ---------- */
const dag = t => glad(6, TIJD.VAREN + 34, t); export function tik(dt) { K.laagwater = K.J.a === 3 && !S.helder && !S.stormDoel ? 1 : 0; if (S.speelt && !S.stormDoel) { S.t = FM.stap(S.t, dt * S.snel); if (S.t >= FM.eind) S.speelt = false; } if (!S.stormDoel) regie(); const w = S.storm; S.storm += Math.max(-dt / 5, Math.min(dt / 7, S.stormDoel - S.storm)); if (w !== S.storm) K.sim.storm(S.storm); LI.zet(mix(S.helder ? 1 : dag(S.t), 1, S.storm), S.storm);
  Fi.nabij?.zetOog(K.cam); Fi.begin(); Di.begin(); if (S.storm < .02) L.toon(S.t, { beroer: S.speelt && S.snel < 4 }); L.groep.visible = S.storm < .02; Fi.eind(); Di.eind(); if (nr++ % (licht ? 4 : 2) === 0) K.ren.shadowMap.needsUpdate = true; K.vuil = true; if ($('dip')) $('dip').style.opacity = S.stormDoel ? 0 : FM.dip(S.t).toFixed(2); bord(); }
const naar = t => { S.stormDoel = 0; ga(t); if (S.cam === null) volgFilm(); S.speelt = t < FM.eind; }, volgende = () => { if (S.stormDoel) return; if (S.t <= FM.stukken[0].van && !S.speelt) S.speelt = true; else naar(S.t >= FM.eind ? 0 : FM.volgende(S.t)); };
/* de hele intro overslaan: meteen iedereen aan land, het schip weg */ const einde = () => { if (!S.stormDoel) naar(FM.eind); };
export function ga(t, meteen = true) { S.t = Math.max(0, Math.min(T, t)); if (S.cam !== null && meteen) volgFilm(); }
window.LP = { S, L, LI, Fi, Di, tik, ga, FM, T, volgFilm, volgende, einde };
if ($('speelt')) { $('speelt').onclick = () => { if (S.stormDoel) return; if (S.t >= FM.eind) ga(0); S.speelt = !S.speelt; }; $('klok').oninput = e => { S.sleep = true; ga(FM.naarT(+e.target.value * FM.duur)); }; $('klok').onchange = () => { S.sleep = false; }; document.querySelectorAll('[data-snel]').forEach(b => b.onclick = () => { S.snel = +b.dataset.snel; }); $('volg').onclick = volgFilm; FM.fasen.forEach((f, i) => { const b = document.createElement('button'); b.textContent = f.naam; b.dataset.fase = i; b.onclick = () => naar(f.van); $('fasen').insertBefore(b, $('storm')); }); $('verder').onclick = volgende; $('einde').onclick = einde;
  /* spatie: naar de volgende fase; in een keuzelijst houdt ze haar gewone werking */
  addEventListener('keydown', e => { if (e.code === 'Escape' && !e.repeat) return einde(); if (e.code !== 'Space' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /SELECT|SUMMARY/.test(e.target.tagName)) return; e.preventDefault(); volgende(); }); $('storm').onclick = () => { S.stormDoel = S.stormDoel ? 0 : 1; if (S.stormDoel) { S.cam = null; zet([115, 102, 24, 16, 10]); } else volgFilm(); }; }
document.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { S.cam = null; /* monding en rivier kijk je bij klaar daglicht na, niet in de ochtendnevel */ S.helder = /monding|rivier/.test(b.dataset.k); }));
volgFilm(); LI.zet(0); tik(0); { const o = K.ren.getRenderTarget(); K.ren.setRenderTarget(K.beeld.doel); await K.ren.compileAsync(K.sc, K.cam); K.ren.setRenderTarget(o); } document.body.classList.add('speelt'); window.__speelklaar = true;
let vt = 0; if (!window.__toets) K.ren.setAnimationLoop(nu => { const dt = Math.min(.1, (nu - vt) / 1000 || .016); vt = nu; tik(dt); K.stap(nu); }); export { STRAND, SCHIP };
