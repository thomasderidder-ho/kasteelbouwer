// Rondsnuisteren: de kinderen trekken er in twee groepjes op uit. Groep 0 (drie kinderen en een hond) zoekt de kleine details,
// en gaat waar de speler hen heen stuurt. Groep 1 (twee kinderen) zoekt ook, en vraagt één keer per seizoen hulp bij iets kleins.
// Alles is extra: wie niet meedoet, verliest niets.
import { hoogte, klem, inBeek } from './land.js';
import { loop } from './wegen.js';
import { erin, isLijn } from './kamp.js';
import { VERZAMEL } from './eten.js';
import { schat, nieuweSchat, legSchat } from './schatten.js';
import { bij, regent, schuilplek, HOND } from './jaar.js';
import { speel, spelUit, staOp } from './samen.js';

export const GROEPEN = [[0, 1, 2], [3, 4]], KINDVER = 95; // zo ver van het kamp mogen de kinderen (m)
const KLEIN = [ // wat ze zien maar niet meenemen
  'Hier heeft een konijn gegraven.', 'De hond heeft een oud bot gevonden. Dat geeft hij niet meer af.', 'Hier ruikt het naar honing. Maar ik zie geen bijen.', 'Een hagedis! Nu zit hij onder de steen.', 'Van hier zie je de rook van ons vuur.', 'Mieren! Ze dragen een blad dat groter is dan zijzelf.', 'Hier is het gras plat. Er heeft een dier geslapen.',
];
const NOOT = { schelpen: 'schelpen', blad: 'wilde groenten', honing: 'honing', vijgen: 'vijgen', bramen: 'bramen', kastanjes: 'kastanjes', aardbeiboom: 'boomaardbeien', mirte: 'bessen', asperges: 'asperges' };
// Eén klein karwei per seizoen: vijf dingen oprapen. De winst is klein.
export const HULP = [
  { wat: 'takken', knop: 'Help ons takken rapen', doe: 'Tik op de takken op de grond.', vraag: 'De bouwers hebben takken nodig. Tik ze aan, dan rapen wij ze op.', klaar: 'Klaar! De bouwers hebben nu meer hout.', hout: 8 },
  { wat: 'schelpen', knop: 'Help ons schelpen oprapen', doe: 'Tik op de schelpen op de grond.', vraag: 'Onze mand is omgevallen. Tik de schelpen aan, dan rapen wij ze op.', klaar: 'Alles zit weer in de mand. Vanavond eten we schelpen.', eten: 'schelpen' },
  { wat: 'vijgen', knop: 'Help ons vijgen oprapen', doe: 'Tik op de vijgen op de grond.', vraag: 'Er zijn vijgen gevallen. Tik ze aan, dan rapen wij ze op.', klaar: 'De mand is vol. Dat is extra eten.', eten: 'vijgen' },
  { wat: 'kastanjes', knop: 'Help ons kastanjes oprapen', doe: 'Tik op de kastanjes op de grond.', vraag: 'Hier liggen kastanjes. Tik ze aan, dan rapen wij ze op.', klaar: 'De mand is vol. Dat is extra eten.', eten: 'kastanjes' },
  { wat: 'takken', knop: 'Help ons droge takken zoeken', doe: 'Tik op de takken op de grond.', vraag: 'We hebben droge takken nodig voor het vuur. Tik ze aan, dan rapen wij ze op.', klaar: 'Klaar! Nu hebben we meer brandhout.', vuur: .12 },
  { wat: 'asperges', knop: 'Help ons asperges plukken', doe: 'Tik op de asperges.', vraag: 'Hier groeien wilde asperges. Tik ze aan, dan plukken wij ze.', klaar: 'De mand is vol. Dat is extra eten.', eten: 'asperges' },
];

const nieuwGroepje = i => ({ fase: 'thuis', doel: null, punt: null, s: 0, wacht: i ? 14 : 4 });
export const groepVan = (R, k) => GROEPEN.findIndex(l => l.includes(R.kinderen.indexOf(k)));
const naarHuis = (g, wacht) => { g.fase = 'thuis'; g.doel = g.punt = null; g.s = g.zocht = 0; g.wacht = wacht; };
export const plekVan = (R, g) => g.doel ? R.actief.get(g.doel) : g.punt;
const vrij = (R, ander) => [...R.actief.keys()].filter(id => R.gevonden[id] == null && !R.actief.get(id).zee && ander?.doel !== id);

export function stuurKinderen(R, x, z) { // geeft een reden als het niet kan
  if (hoogte(x, z) < .4) return 'We kunnen niet over zee.'; if (Math.hypot(x - R.kamp.x, z - R.kamp.z) > KINDVER) return 'Zo ver mogen we niet van het kamp.'; if (!R.gezien(x, z)) return 'Daar zijn de verkenners nog niet geweest.';
  const g = R.speur[0]; g.fase = 'heen'; g.doel = null; g.punt = { x, z }; g.s = 0; return '';
}

export function speuren(R, dt) {
  R.speur ||= [0, 1].map(nieuwGroepje); const buiten = R.fase === 'uitvoeren' && !R.zoek;
  if (buiten) hulpStap(R); else if (R.fase !== 'uitvoeren') R.hulp = R.hulp && R.hulp.nu === R.nu && R.fase === 'storm' ? R.hulp : null;
  R.speur.forEach((g, i) => { if (!buiten && g.fase !== 'thuis') naarHuis(g, 6 + i * 6); groepje(R, g, i, dt, buiten); });
}
function groepje(R, g, i, dt, buiten) {
  const kids = GROEPEN[i].map(n => R.kinderen[n]), hond = i === 0 && buiten ? R.honden[1] : null, echt = dt / Math.max(1, R.tempo || 1); // bij een snel tempo blijven ze even lang staan, gemeten in kijktijd
  if (g.doel && !R.actief.has(g.doel)) naarHuis(g, 2.5);
  if (g.doel && R.gevonden[g.doel] != null) { if (g.fase !== 'kijk' || (g.na = (g.na ?? 16) - echt) < 0) { g.na = null; naarHuis(g, 2.5); } else g.s = 0; } // na de vondst blijven ze nog even staan, zodat je ziet wie het vond
  const nat = buiten && regent(R) > .4; if (nat && g.fase === 'heen' && !g.punt) naarHuis(g, 2); // regen: eerst schuilen, behalve als jij hen ergens heen stuurde
  if (g.schat && (g.fase === 'thuis' && Math.hypot(kids[0].x - R.vuur.x, kids[0].z - R.vuur.z) < 13 || R.fase === 'avond')) { legSchat(R, g.schat); g.schat = null; R.nieuws.push({ soort: 'schat' }); } // op de plank bij het vuur
  if (g.fase !== 'thuis' || nat) spelUit(R, i); if (!nat) { for (const k of kids) k.schuil = k.binnen = false; if (hond && g.nat) hond.lig = false; } g.nat = nat; if (g.fase !== 'thuis') { let op = false; for (const k of kids) if (staOp(k, dt)) op = true; if (op) return; } if (g.fase === 'thuis') {
    if (nat) { kids.forEach(k => { const n = R.kinderen.indexOf(k), q = schuilplek(R, n); k.doel = null; k.bij = false; if (!k.zit || !k.schuil) { if (staOp(k, dt)) return; if (q.voor && !k.binnen) { if (loop(R.net, k, q.voor.x, q.voor.z, dt, false, 1.3)) k.binnen = true; k.stil = false; return; } k.stil = loop(R.net, k, q.x, q.z, dt, false, 1.3); } if (k.stil) { k.hoek = q.hoek; k.zit = k.schuil = true; k.houding = n % 3 ? 0 : 6; } }); if (hond) { hond.snuffel = false; const q = schuilplek(R, HOND); if (!kids[0].binnen && q.voor) volg(R, hond, kids[0], dt); else if ((hond.stil = loop(R.net, hond, q.x, q.z, dt, false, 1.2))) { hond.hoek = q.hoek; hond.lig = true; } } g.wacht = Math.max(g.wacht, 1.5 + i); return; }
    kids.forEach(k => { k.doel = null; k.bij = false; }); speel(R, kids, i === 0 && !R.zoek && R.fase !== 'dagmars' && !R.honden[1].baas ? R.honden[1] : null, i, dt); if (!buiten || (g.wacht -= dt) > 0) return;
    if (i === 1 && R.hulp && !R.hulp.klaar) { g.fase = 'hulp'; return; } let l = vrij(R, R.speur[1 - i]); if (l.length > 1) l = l.filter(id => id !== g.vorig); if (!l.length || R.t > .93) { g.wacht = 6; return; } g.doel = g.vorig = l[Math.floor(R.r() * l.length)]; g.fase = 'heen'; g.s = 0;
  }
  if (g.fase === 'hulp') { const H = R.hulp; if (!H || H.klaar) return naarHuis(g, 8); kids.forEach((k, n) => { k.stil = loop(R.net, k, H.x + (n ? 1.6 : -1.6), H.z + 2.2, dt, false, 1.05); k.bij = k.stil; if (k.stil) k.hoek = Math.atan2(H.x - k.x, H.z - k.z); }); H.wacht = kids[0].stil; if (H.wacht && (H.s = (H.s || 0) + echt) > 50) H.klaar = 'zelf'; return; }
  const v = plekVan(R, g), kop = kids[0], ver = Math.hypot(v.x - kop.x, v.z - kop.z);
  if (hond) { // de hond loopt voorop, wacht als hij te ver voor is, en blijft snuffelen waar iets ligt
    const d = Math.hypot(v.x - hond.x, v.z - hond.z), voor = Math.hypot(hond.x - kop.x, hond.z - kop.z); if (g.fase === 'kijk' && g.punt) { const a = R.klok * .9; hond.snuffel = true; hond.stil = loop(R.net, hond, v.x + Math.cos(a) * 3.5, v.z + Math.sin(a) * 3.5, dt, false, .7); }
    else if (d < 1.8) { hond.stil = hond.snuffel = true; hond.hoek = Math.atan2(v.x - hond.x, v.z - hond.z); } else { hond.snuffel = false; if (voor > 9 && d < ver) { hond.stil = true; hond.hoek = Math.atan2(kop.x - hond.x, kop.z - hond.z); } else hond.stil = loop(R.net, hond, v.x + .9, v.z + .7, dt, false, 1.6); }
  }
  kids.forEach((k, n) => { const x = v.x + 1.5 + (n % 2) * .9, z = v.z + 1.4 - (n >> 1) * 1.6; k.stil = loop(R.net, k, x, z, dt, false, 1.1 - n * .04) || Math.hypot(v.x - k.x, v.z - k.z) < 2.4; k.doel = g.doel; k.bij = g.fase === 'kijk' && !!g.doel && Math.hypot(v.x - k.x, v.z - k.z) < 4; if (k.stil) k.hoek = Math.atan2(v.x - k.x, v.z - k.z); });
  if (g.fase === 'heen') { if (ver < 3.4) { g.fase = 'kijk'; g.s = 0; if (g.doel) R.nieuws.push({ soort: 'snuffel', groep: i }); } return; }
  g.s += echt; if (g.doel) { if (g.s > 8 && !g.zocht) { g.zocht = 1; g.schat ||= nieuweSchat(R, 0); } if (g.s > 70) naarHuis(g, 5); return; } if (g.s < 4) return;
  const l = vrij(R, R.speur[1]).map(id => ({ id, d: Math.hypot(R.actief.get(id).x - v.x, R.actief.get(id).z - v.z) })).filter(q => q.d < 32).sort((a, b) => a.d - b.d)[0]; if (l) { g.doel = l.id; g.punt = null; g.fase = 'heen'; g.s = 0; R.nieuws.push({ soort: 'zegt', wie: kop, tekst: 'De hond ruikt iets!' }); return; }
  if (!g.klein) { g.klein = 1; const e = Object.keys(NOOT).filter(w => VERZAMEL[w].q[R.sz] && (!VERZAMEL[w].kent || R.bekend(VERZAMEL[w].kent))), eten = e.length && R.r() < .35 ? e[Math.floor(R.r() * e.length)] : null; if (eten) bij(R, eten, .06); else g.schat ||= nieuweSchat(R, 1); R.klein = (R.klein ?? R.zaad) + 1; R.nieuws.push({ soort: 'zegt', wie: kop, tekst: eten ? `We vinden ${NOOT[eten]}! Die nemen we mee voor het avondeten.` : g.schat ? schat(g.schat).roep : KLEIN[R.klein % KLEIN.length] }); }
  if (g.s > 10) { g.klein = 0; naarHuis(g, 4); }
}
function volg(R, h, k, dt) { h.stil = Math.hypot(h.x - k.x, h.z - k.z) < 3 || loop(R.net, h, k.x + 1.2, k.z + .8, dt, false, 1.1); }

// ---- het kleine karwei ----
function hulpStap(R) {
  const H = R.hulp; if (H?.nu === R.nu) { if (!H.klaar && R.t > .94) H.klaar = 'zelf'; return; } if (R.t < .1 || R.t > .6) return;
  for (let n = 0; n < 30; n++) { const a = R.r() * 6.28, d = 12 + R.r() * 14, x = R.kamp.x + Math.sin(a) * d, z = R.kamp.z + Math.cos(a) * d; if (hoogte(x, z) < .8 || !R.gezien(x, z) || inBeek(x, z) || R.plannen.some(p => !isLijn(p) && erin(p, x, z, 4)) || Math.abs(hoogte(x + 2, z) - hoogte(x - 2, z)) > 1.2) continue; R.hulp = { nu: R.nu, x, z, klaar: null, stuk: Array.from({ length: 5 }, (_, i) => [+(x + Math.sin(i * 1.26 + a) * (1.3 + i % 2 * 1.2)).toFixed(2), +(z + Math.cos(i * 1.26 + a) * (1.2 + i % 2)).toFixed(2), 0]) }; return; }
}
export function raap(R, i) { // geeft true als alles opgeraapt is
  const H = R.hulp, W = HULP[R.nu]; if (!H || H.klaar || H.stuk[i][2]) return false; H.stuk[i][2] = 1; if (H.stuk.some(s => !s[2])) return false; H.klaar = 'samen'; if (W.eten) bij(R, W.eten, .12); if (W.vuur) R.hout = klem(R.hout + W.vuur, 0, 6);
  if (W.hout) { const p = R.plannen.find(p => p.klaar == null && !p.vernield && p.delen.some((d, j) => d.mat === 'knot' && !p.gezet[j])); if (p) p.voorraad.knot = (p.voorraad.knot || 0) + W.hout; } return true;
}
