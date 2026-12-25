/* Kamp: kleren volgens seizoen, weer en werk. Elke bewoner houdt zijn eigen kleuren en zijn eigen kledingstuk op het hoofd; er komen laagjes bij en er gaan er af, bij iedereen op een ander moment.
   Zomer: linnen, blote armen en benen, strohoed op het veld, vaak blootsvoets. Tussenin: mouwen omlaag, schoenen, wie buiten blijft neemt een mantel mee. Winter: beenwindsels, wollen mantel (mannen) of omslagdoek (vrouwen en kinderen), muts of kap.
   Gelezen: Wikipedia "Early medieval European dress" (wol en linnen, mantel en kap in de winter, strohoed in de zomer, geen broek bij warm weer, armen vaak zonder schoenen) en "Byzantine dress" (werkvrouwen binden de mouwen op, arbeiders op sandalen of blootsvoets).
   Wie precies wat draagt en bij welke warmte: eigen keuze. */
import * as THREE from 'three';
import { hash } from './handen.js';
const C = c => new THREE.Color(c), klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const WOL = ['#5d4833', '#6f6a60', '#a3947a', '#46413b', '#6a5a3c'], DOEK = ['#6a473d', '#4d565c', '#766c4c', '#857d70', '#584b3f'], WINDSEL = ['#7b6a52', '#6b655b', '#978a72'];
/* hoe warm het is door het jaar: 0 = hartje winter, 1 = droge tijd. [seizoen, warmte]; de seizoenen lopen in elkaar over */
const JAAR = [[0, .4], [.6, .56], [1, .66], [2, .92], [2.6, .95], [3, .74], [3.6, .42], [4, .08], [4.45, .03], [4.8, .05], [5, .14], [5.6, .3], [6, .4]];
export function warmte(sz, t = 0, regen = 0, avond = false) { const x = sz + klem(t); let i = 0; while (i < JAAR.length - 2 && x > JAAR[i + 1][0]) i++; const [a, p] = JAAR[i], [b, q] = JAAR[i + 1]; return klem(p + (q - p) * klem((x - a) / (b - a)) - .14 * regen - (avond ? .12 : 0)); }
/* wat iemand bij deze warmte draagt */
function keuze(f, T, werkt, regen) {
  const h = k => hash(f.id, k, 77), p = T + (h(1) - .5) * .16 - (f.oud ? .08 : 0) + (f.kind ? .05 : 0) + .1 * werkt, haar = f.hoofd === 'haar' || f.hoofd === 'haarLang', zacht_ = f.vrouw || f.kind; let hoofd = f.hoofd;
  if (p < .2 || regen > .4 && p < .6) hoofd = f.vrouw ? hoofd === 'kap' ? 'kap' : 'hoofddoek' : f.kind ? haar ? 'muts' : hoofd : haar || hoofd === 'strohoed' ? h(2) < .5 ? 'kap' : 'muts' : hoofd === 'muts' && h(2) < .35 ? 'kap' : hoofd;
  else if (p > .8 && !f.kind) hoofd = h(3) < (f.vrouw ? .15 : .36) ? 'strohoed' : hoofd === 'kap' ? f.vrouw ? 'hoofddoek' : 'haar' : hoofd; else if (hoofd === 'strohoed' && p < .5) hoofd = f.vrouw ? 'hoofddoek' : 'haar';
  const mantel = !(zacht_ && !f.mantel) && (p < .22 || f.mantel && p < .46 || regen > .4 && p < .7), been = f.beenBloot ? p > .36 : p > .72;
  return { arm: p > (f.armBloot ? .5 : .68) || werkt > .5 && p > .4, been, schoen: p < .5 || (p > .74 ? h(4) < .3 : !been || f.id * 7 % 10 < 4), mantel, doek: zacht_ && !mantel && (p < .32 || regen > .4 && p < .55), hoofd };
}
const DELEN = ['arm', 'been', 'schoen', 'mantel', 'doek', 'hoofd'];
function kleed(f, k) {
  const K = f.kleur, h = n => hash(f.id, n, 78), kies = (l, n) => C(l[Math.floor(h(n) * l.length)]), vast = !['haar', 'haarLang', 'strohoed'].includes(f.hoofd), broek = f.beenBloot ? kies(WINDSEL, 1) : K.been, been = k.been ? f.beenBloot ? K.been : K.huid.clone().multiplyScalar(.96) : broek;
  const hoofdK = k.hoofd === f.hoofd ? K.hoofd : k.hoofd === 'strohoed' ? C('#cdb47a').multiplyScalar(.85 + .2 * h(5)) : k.hoofd.startsWith('haar') ? K.haar : vast ? K.hoofd : kies(k.hoofd === 'hoofddoek' ? DOEK : WOL, 6), gezin = f.gezinskleur && (k.hoofd === 'hoofddoek' || k.doek) ? f.gezinskleur : null; // hoofddoek en schouderdoek in de kleur van het gezin
  return { ...f, armBloot: k.arm, beenBloot: k.been, schoen: k.schoen, hoofd: k.hoofd, haarOnder: ['muts', 'strohoed', 'hoed'].includes(k.hoofd), mantel: k.mantel ? f.mantel || kies(WOL, 2) : null, doek: k.hoofd === 'kap' && !k.mantel ? hoofdK.clone().multiplyScalar(.93) : k.doek ? gezin || kies(DOEK, 3) : null, /* een kap heeft een schouderstuk aan één stuk */
    kleur: { ...K, onderarm: k.arm ? K.huid.clone() : K.romp.clone().multiplyScalar(.92), been, dij: been.clone().lerp(K.rok, f.rokLang > .5 ? .6 : 0), voet: k.schoen ? C('#4a3626').multiplyScalar(.85 + .3 * h(4)) : K.huid.clone().multiplyScalar(k.been ? .9 : .82), hoofd: gezin && k.hoofd === 'hoofddoek' ? gezin.clone().lerp(C('#cbbd9e'), .55) /* licht geverfd linnen: een donkere doek leest als haar */ : hoofdK } };
}
/* de kleerkast van één bewoner: geeft de figuur terug zoals hij er nu bij loopt. dicht = de camera kijkt van dichtbij: dan wacht het wisselen even */
export function maakKleerkast(f) {
  let nu = null, uit = f, werkt = 0, vorigeT = 0; const wacht = {}, oud = new Map();
  return (T, { werk = false, regen = 0, dicht = false, meteen, avond = false, zwaar = false /* zwaar bukwerk: de mantel gaat af, de mouwen omhoog */ } = {}, dt = 0) => { werkt += ((werk ? 1 : 0) - werkt) * (1 - Math.exp(-dt / 9)); const wil = keuze(f, T, werkt, regen); if (avond && wil.hoofd === 'strohoed') wil.hoofd = f.vrouw ? 'hoofddoek' : 'haar'; /* bij het vuur heeft niemand een hoed tegen de zon nodig */ if (zwaar) { wil.mantel = false; wil.arm = true; } let anders = false;
    if (!nu || meteen || zwaar && (nu.mantel || !nu.arm) || Math.abs(T - vorigeT) > .25) { nu = wil; anders = true; /* begin, of een sprong in de tijd */ } else for (const d of DELEN) { if (wil[d] === nu[d]) { wacht[d] = null; continue; } wacht[d] ??= (regen > .4 ? 1 : 4) + 11 * hash(f.id, DELEN.indexOf(d), Math.floor(T * 50)); wacht[d] -= dt * (dicht ? .3 : 1); if (wacht[d] <= 0) { nu = { ...nu, [d]: wil[d] }; wacht[d] = null; anders = true; break; } }
    vorigeT = T; if (anders) { const s = DELEN.map(d => nu[d]).join(); uit = oud.get(s); if (!uit) { oud.set(s, uit = kleed(f, nu)); if (oud.size > 6) oud.delete(oud.keys().next().value); } } return uit; };
}
