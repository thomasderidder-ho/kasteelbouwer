// Rondsnuisteren: de kinderen trekken er in twee groepjes op uit. Groep 0 (drie kinderen en een hond) zoekt de kleine details,
// en gaat waar de speler hen heen stuurt. Groep 1 (twee kinderen) zoekt ook, en vraagt één keer per seizoen hulp bij iets kleins.
// Alles is extra: wie niet meedoet, verliest niets.
import { ochtend, wachtBijVuur } from './ochtend.js';
import { gebruik } from './gebruik.js';
import { TEKST, hoogte, klem, inBeek, STRAND } from './land.js';
import { loop } from './wegen.js';
import { erin, isLijn } from './kamp.js';
import { nieuweBuit, gevonden as vondBuit, thuis as brengBuit, LAST as draagt, PER_GROEP } from './buit.js';
import { schat, nieuweSchat, legSchat } from './schatten.js';
import { SEIZOEN, buiTussen, bij, regent, voorraadplek, ontdekPlek } from './jaar.js';
import { speel, spelUit, staOp, schuil, droog } from './samen.js';
import { groepen, kindWeg, kindVertrekt, beginMee, meeStap, laatLos, trek } from './gezin.js';

export const KINDVER = 95; // zo ver van het kamp mogen de kinderen (m)
const KLEIN = [ // wat ze zien maar niet meenemen
  'Hier heeft een konijn gegraven.', 'De hond heeft een oud bot gevonden. Dat geeft hij niet meer af.', 'Hier ruikt het naar honing. Maar ik zie geen bijen.', 'Een hagedis! Nu zit hij onder de steen.', 'Van hier zie je de rook van ons vuur.', 'Mieren! Ze dragen een blad dat groter is dan zijzelf.', 'Hier is het gras plat. Er heeft een dier geslapen.',
];
// Eén klein karwei per seizoen: vijf dingen oprapen. De winst is klein.
export const HULP = [
  { wat: 'takken', knop: 'Help ons takken rapen', doe: 'Tik op de takken op de grond.', vraag: 'De bouwers hebben takken nodig. Tik ze aan, dan rapen wij ze op.', klaar: 'Klaar! De bouwers hebben nu meer hout.', hout: 8 },
  { wat: 'schelpen', knop: 'Help ons schelpen oprapen', doe: 'Tik op de schelpen op de grond.', vraag: 'Onze mand is omgevallen. Tik de schelpen aan, dan rapen wij ze op.', klaar: 'Alles zit weer in de mand. Vanavond eten we schelpen.', eten: 'schelpen' },
  { wat: 'vijgen', knop: 'Help ons vijgen oprapen', doe: 'Tik op de vijgen op de grond.', vraag: 'Er zijn vijgen gevallen. Tik ze aan, dan rapen wij ze op.', klaar: 'De mand is vol. Dat is extra eten.', eten: 'vijgen' },
  { wat: 'kastanjes', knop: 'Help ons kastanjes oprapen', doe: 'Tik op de kastanjes op de grond.', vraag: 'Hier liggen kastanjes. Tik ze aan, dan rapen wij ze op.', klaar: 'De mand is vol. Dat is extra eten.', eten: 'kastanjes' },
  { wat: 'takken', knop: 'Help ons droge takken zoeken', doe: 'Tik op de takken op de grond.', vraag: 'We hebben droge takken nodig voor het vuur. Tik ze aan, dan rapen wij ze op.', klaar: 'Klaar! Nu hebben we meer brandhout.', vuur: .12 },
  { wat: 'asperges', knop: 'Help ons asperges plukken', doe: 'Tik op de asperges.', vraag: 'Hier groeien wilde asperges. Tik ze aan, dan plukken wij ze.', klaar: 'De mand is vol. Dat is extra eten.', eten: 'asperges' },
];
if (TEKST.noot) { const h = HULP.find(h => h.wat === 'kastanjes'), n = TEKST.noot.eten.naam.toLowerCase(); for (const k of ['knop', 'doe', 'vraag']) h[k] = h[k].replace('kastanjes', n); }

const nieuwGroepje = i => ({ fase: 'thuis', doel: null, punt: null, s: 0, wacht: 4 });
export const groepVan = (R, k) => groepen(R).findIndex(l => l.includes(R.kinderen.indexOf(k)));
const naarHuis = (g, wacht) => { g.fase = 'thuis'; g.doel = g.punt = g.buit = null; g.zelf = false; g.s = g.zocht = 0; g.wacht = wacht; };
export const plekVan = (R, g) => g.doel ? R.actief.get(g.doel) : g.punt;
const vrij = (R, ander) => [...R.actief.keys()].filter(id => R.gevonden[id] == null && !R.actief.get(id).zee && ander?.doel !== id);

/* een tocht begint enkel als ze er voor de avond raken en onderweg niet in de regen komen: anders breekt hij halverwege af */
const haalt = (R, p) => { const duur = Math.hypot(p.x - R.vuur.x, p.z - R.vuur.z) * 1.25 / 2.7 / SEIZOEN + .07, t = R.t + duur; return t < .97 && (R.sz === 4 || !buiTussen(R, R.t, t)); };
export function stuurKinderen(R, x, z) { // geeft een reden als het niet kan
  if (hoogte(x, z) < .4) return 'We kunnen niet over zee.'; if (Math.hypot(x - R.kamp.x, z - R.kamp.z) > KINDVER) return 'Zo ver mogen we niet van het kamp.'; if (!R.gezien(x, z)) return 'Daar zijn de verkenners nog niet geweest.';
  const g = R.speur[0]; g.fase = 'heen'; g.doel = g.buit = null; g.zelf = false; g.klein = 0; g.punt = { x, z }; g.s = 0; return '';
}

export function speuren(R, dt) {
  R.speur ||= [0, 1].map(nieuwGroepje); const buiten = R.fase === 'uitvoeren' && !R.zoek;
  if (buiten) hulpStap(R); else if (R.fase !== 'uitvoeren') R.hulp = R.hulp && R.hulp.nu === R.nu && R.fase === 'storm' ? R.hulp : null;
  R.kinderen.forEach((k, i) => { if (kindWeg(R, i)) kindVertrekt(R, k, i, STRAND, dt); });
  R.speur.forEach((g, i) => { if (!buiten && g.fase !== 'thuis') naarHuis(g, 6 + i * 6); groepje(R, g, i, dt, buiten); });
}
function afgeven(R, g, kids) { const b = g.mee; g.mee = null; for (const k of kids) { k.draagt = false; k.draagMat = null; } brengBuit(R, b, bij); R.nieuws.push({ soort: 'buit', b }); }
function groepje(R, g, i, dt, buiten) {
  const nrs = groepen(R)[i], kids = nrs.map(n => R.kinderen[n]); if (!kids.length) { g.fase = 'thuis'; return; } if (kids.some(k => k.ocht) && ['plannen', 'uitvoeren'].includes(R.fase)) { spelUit(R, i); kids.forEach((k, n) => { if (!ochtend(R, k, dt)) wachtBijVuur(R, k, n, dt); }); return; } /* 's ochtends: wie al wakker is, gaat bij het vuur zitten tot het hele groepje er is */ if (g.fase !== 'mee') laatLos(kids); const hond = i === 0 && buiten ? R.honden[1] : null, echt = dt / Math.max(1, R.tempo || 1); // bij een snel tempo blijven ze even lang staan, gemeten in kijktijd
  if (g.doel && !R.actief.has(g.doel)) naarHuis(g, 2.5);
  if (g.doel && R.gevonden[g.doel] != null) { if (g.fase !== 'kijk' || (g.na = (g.na ?? 16) - echt) < 0) { g.na = null; naarHuis(g, 2.5); } else g.s = 0; } // na de vondst blijven ze nog even staan, zodat je ziet wie het vond
  if (buiten && regent(R) > .25) { g.droogt = 5; R.natT = R.klok + 45; /* zolang is het gras te nat om op te liggen (samen.js) */ } const nat = buiten && g.droogt > 0 && (g.droogt -= dt) > 0 && R.sz !== 4; /* in de winter valt er sneeuw: dan blijven ze bij het vuur; na de bui wachten ze nog even */ if (nat && g.fase !== 'thuis' && !(g.fase === 'heen' && g.punt && !g.zelf)) naarHuis(g, 2); // regen: eerst schuilen, behalve als jij hen ergens heen stuurde
  if (g.schat && (g.fase === 'thuis' && Math.hypot(kids[0].x - R.vuur.x, kids[0].z - R.vuur.z) < 13 || R.fase === 'avond')) { legSchat(R, g.schat); g.schat = null; R.nieuws.push({ soort: 'schat' }); } // op de plank bij het vuur
  if (g.mee && R.fase === 'avond') afgeven(R, g, kids);
  if (g.mee && g.fase === 'thuis' && !nat && buiten) { // eerst het mandje naar de voorraad
    spelUit(R, i); let op = false; for (const k of kids) if (staOp(k, dt)) op = true; if (op) return; const q = voorraadplek(R); kids.forEach((k, n) => { k.schuil = k.bij = false; k.doel = null; k.stil = loop(R.net, k, q.x + 1.2 + n * .7, q.z + 1.4, dt, false, 1); }); if (hond) { hond.snuffel = false; volg(R, hond, kids[0], dt); } if (kids[0].stil) afgeven(R, g, kids); return;
  }
  if (g.fase === 'thuis' && !nat && !g.mee && trek(R, i, kids, dt)) return;
  if (g.fase !== 'thuis' || nat) spelUit(R, i); if (!nat) droog(R, kids, i); if (g.fase !== 'thuis') { let op = false; for (const k of kids) if (staOp(k, dt)) op = true; if (op) return; } if (g.fase === 'thuis') {
    if (nat) { kids.forEach(k => { k.doel = null; k.bij = false; }); schuil(R, kids, i, hond, dt); g.wacht = Math.max(g.wacht, 1.5 + i); return; }
    kids.forEach(k => { k.doel = null; k.bij = false; }); speel(R, kids, i === 0 && !R.zoek && R.fase !== 'dagmars' && !R.honden[1].baas ? R.honden[1] : null, i, dt); if (!buiten || (g.wacht -= dt) > 0) return;
    if (i === 1 && R.hulp && !R.hulp.klaar) { g.fase = 'hulp'; return; }
    if (gebruik(R).kluit && (R.t < .3 || R.t > .55 || g.winter === R.nu)) { g.wacht = 4; return; } g.winter = R.nu; /* in de winter: één tocht per groepje, midden op de dag; de rest van de tijd bij de warmte */
    if (i === 1 && !g.wasMee && R.t < .86 && beginMee(R, g, nrs)) { g.wasMee = true; return; } g.wasMee = false;
    if ((R.buit || []).filter(b => b.nu === R.nu && b.groep === i).length < PER_GROEP && !R.speur[1 - i].buit && R.t < .85) { const b = nieuweBuit(R, null, haalt); if (b && haalt(R, b)) { g.buit = b; g.zelf = true; g.klein = 0; g.punt = { x: b.x, z: b.z }; g.fase = 'heen'; g.s = 0; return; } }
    let l = vrij(R, R.speur[1 - i]).filter(id => { const p = R.actief.get(id); return !p || Math.hypot(p.x - R.vuur.x, p.z - R.vuur.z) < gebruik(R).dwaal; }).filter(id => { const p = R.actief.get(id); return !p || haalt(R, p); }); if (l.length > 1) l = l.filter(id => id !== g.vorig); if (!l.length || R.t > .93) { g.wacht = 6; return; } g.doel = g.vorig = l[Math.floor(R.r() * l.length)]; g.fase = 'heen'; g.s = 0;
  }
  if (g.fase === 'mee') { // onderweg met hun ouders zien ze ook wat er ligt; daarna gaan ze meteen zelf op zoek
    const zien = g.s > 6 && R.t < .9 ? vrij(R, R.speur[1 - i]).find(id => { const q = R.actief.get(id); return Math.hypot(q.x - kids[0].x, q.z - kids[0].z) < 26; }) : null; if (zien) { laatLos(kids); naarHuis(g, 0); g.doel = g.vorig = zien; g.fase = 'heen'; return; }
    if (!meeStap(R, g, kids, dt)) naarHuis(g, 1); return;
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
  const l = (g.buit || g.klein ? [] : vrij(R, R.speur[1])).map(id => ({ id, d: Math.hypot(R.actief.get(id).x - v.x, R.actief.get(id).z - v.z) })).filter(q => q.d < 32).sort((a, b) => a.d - b.d)[0]; if (l) { g.doel = l.id; g.punt = null; g.fase = 'heen'; g.s = 0; R.nieuws.push({ soort: 'zegt', wie: kop, tekst: 'De hond ruikt iets!' }); return; }
  if (!g.klein) { g.klein = 1; const b = g.buit || nieuweBuit(R, g.punt); if (b) { g.mee = b; g.buit = null; vondBuit(R, b, ontdekPlek); R.buit[R.buit.length - 1].groep = i; for (const k of kids) { k.draagMat = draagt(b); k.draagt = !!k.draagMat; } } else g.schat ||= nieuweSchat(R, 1); R.klein = (R.klein ?? R.zaad) + 1; R.nieuws.push({ soort: 'zegt', wie: kop, tekst: b ? b.roep : g.schat ? schat(g.schat).roep : KLEIN[R.klein % KLEIN.length] }); }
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
