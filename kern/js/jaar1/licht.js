/* Jaar 1: het licht van de belangrijke momenten. Los onderdeel: beeld.js roept het aan na het gewone seizoenslicht.
   BASIS is de rustige correctie die altijd meeloopt, per seizoen (hemel en licht = maal het seizoen: bij lage zon ligt het kamp in de schaduw, en ook dan moet je kunnen plannen). MOMENT is een volledige belichting voor een kort stuk: de aankomst, de avond aan het eind van elk seizoen, de storm, de winterpiek en de raad.
   Thomas, 23 december: elk seizoen en elk moment een eigen licht dat past bij het standpunt, niet te verzadigd, kampvuur niet rood of oranje, winterpiek koud en grauw maar niet de hele winter, laaghangende mistbanken.

   Eén moment aanpassen = één regel hieronder. Kleuren in sRGB.
   Eén seizoen is één dag (ronde/js/dag.js). Bij 'ochtend', 'avond' en 'winterpiek' staat de zon waar ze op dat uur echt staat, in het oosten of in het westen; de draai zegt dan welk standpunt de camera zoekt.
   schijf: [kleur, sterkte] van de zon zelf als ze laag en door nevel te zien is.
   zon: [hoogte in graden, draai ten opzichte van de kijkrichting: 0 = recht voor de camera (tegenlicht), 90 = van opzij, 180 = in de rug]
   dek: [bewolking, hoe dicht]; mist: [algemene nevel, dalmist, hoogte van de dalmist in m, tot welke hoogte boven zee]; bank: [dichtheid, hoogte boven de grond in m, 0 = gesloten deken tot 1 = losse slierten]
   vrij: [vanaf, tot] hoe ver de lucht helder blijft, in keer de afstand van de camera tot het doel; toon: [contrast, koele schaduw, donkere rand]; verz: verzadiging; vuur: kracht van het kampvuur als lichtbron
   kijk: [soort beeld, kantel] soort = 'ver', 'kring' of 'dicht' (zie compositie.js), begin en einde van een seizoen wisselen af; null = enkel de kantel, onder 0 = camera lager */
import * as THREE from 'three';
import { U } from '../stof.js';
import { L, MOMENT as M } from '../lucht.js';
import { uurVan, zonnestand, ochtend, avondval, dagVan } from '../../../ronde/js/dag.js';
export const BASIS = {   // verz = maal het seizoen
  groei: { verz: .78, toon: [.28, .16, .05], bank: [.010, 3, .56] }, oogst: { verz: .82, toon: [.3, .14, .05], bank: [0, 3, .6] }, droog: { verz: .84, toon: [.3, .14, .06], bank: [0, 3, .6] },
  zaai: { hemel: 1.75, licht: 1.3, verz: .74, toon: [.26, .2, .05], bank: [.016, 3.5, .52] }, regen: { verz: .86, toon: [.3, .2, .07], bank: [.010, 3.5, .54] }, bloei: { hemel: 1.35, licht: 1.15, verz: .8, toon: [.32, .2, .07], bank: [.014, 3, .54] } };
export const MOMENTEN = {
  /* ---- het begin van elke dag: hier plant de speler, dus het kamp moet leesbaar blijven, ook in de winter ---- */
  /* Grastijd: dauw en dalmist, zilvergroen, de zon net over de heuvel */
  ochtend0: { zon: [8, 58], zonK: '#ffdca6', zonS: 3.6, hemel: '#a3bac0', hemelS: 1.9, onder: '#77825a', top: '#6d8f9c', kim: '#ecdfbd', wolkA: '#8f9fa2', wolkB: '#f3e6c6', dek: [.4, .5], nevel: '#b4c6c2', mist: [0.0011, 0.018, 7, 32], straal: 1.2, bank: [0.07, 4, 0.44], vrij: [1.1, 2.4], toon: [.4, .2, .1], verz: 0.86, licht: 1.1, wolk: [.15, .25], vuur: .5, kijk: ['ver'] },
  /* Oogsttijd: heel vroeg en al helder, koele schaduw, strogeel in de verte */
  ochtend1: { zon: [9, 74], zonK: '#ffdca4', zonS: 3.8, hemel: '#a9b9c2', hemelS: 1.6, onder: '#8f8052', top: '#7f9fb0', kim: '#f2dfb4', wolkA: '#a9acac', wolkB: '#f8e6c0', dek: [.22, .4], nevel: '#cdc9b4', mist: [.0014, .012, 6, 30], straal: 1.2, bank: [.04, 3, .5], vrij: [1.2, 3], toon: [.46, .18, .1], verz: 0.88, licht: 1.21, wolk: [.1, .15], vuur: .25, kijk: ['kring'] },
  /* Droge tijd: koel uur voor de hitte, stof en paarsgrijs aan de kim */
  ochtend2: { zon: [7, 66], zonK: '#ffd0a0', zonS: 3.2, hemel: '#a3a3ae', hemelS: 1.75, onder: '#94744f', top: '#76849a', kim: '#ecc9a6', wolkA: '#9c908f', wolkB: '#f4d6b2', dek: [.2, .35], nevel: '#bfb3ae', mist: [.0026, .006, 7, 30], straal: 1.1, bank: [0, 3, .6], vrij: [1, 2.6], toon: [.44, .16, .12], verz: 0.84, licht: 1.23, wolk: [.08, .15], vuur: .3, kijk: ['ver'] },
  /* Zaaitijd: rijp en omber, dikke mist in het dal, bleke zon */
  ochtend3: { zon: [7, 48], zonK: '#f7c888', zonS: 3.3, hemel: '#92a0a4', hemelS: 1.9, onder: '#6f5f45', top: '#5c6d74', kim: '#e6c594', wolkA: '#5f6c72', wolkB: '#d8caa6', dek: [.55, .7], nevel: '#b3a994', mist: [0.0014, 0.022, 8, 38], straal: 1.1, bank: [0.07, 5, 0.42], vrij: [1.4, 2.8], toon: [.44, .24, .16], verz: 0.84, licht: 1.30, wolk: [.2, .35], vuur: 0.8, kijk: ['kring'] },
  /* Wintertijd, naar De jagers in de sneeuw: sneeuw lichter dan de lucht, alles wat leeft donker ertegen, het vuur het warmste. Vroeger dan bij Bruegel: roze kim en blauwe schaduw, het vuur nog klein. In blinde rondes werd een donkere ochtend met een groot vuur voor avond gehouden, dus de ochtend is lichter en roze, de avond diepblauw */
  ochtend4: { zon: [4, 12], zonK: '#ffc9a0', zonS: 2.2, hemel: '#83abce', hemelS: 1.32, onder: '#5f6c78', top: '#53809c', kim: '#f5d0b2', wolkA: '#758799', wolkB: '#edc7ab', dek: [.25, .35], nevel: '#aeadb8', mist: [.0009, .010, 6, 26], straal: .9, bank: [.05, 3, .5], vrij: [1.1, 2.4], toon: [.85, .24, .26], verz: .95, licht: 1.06, koel: '#5b7488', wolk: [.2, .2], vuur: 1.7, schijf: ['#f3dcae', 1], kijk: ['ver'] },
  /* Bloeitijd, naar De sombere dag: zware lucht, bruine grond, een bleke streep aan de kim */
  ochtend5: { zon: [8, 62], zonK: '#eccfa2', zonS: 2.2, hemel: '#82939c', hemelS: 2.1, onder: '#66523a', top: '#39474f', kim: '#c9bf9f', wolkA: '#3b4951', wolkB: '#a9a694', dek: [.82, .92], nevel: '#8d9a9c', mist: [.0014, .02, 7, 34], straal: 1.2, bank: [.1, 5, .42], vrij: [1.2, 2.4], toon: [.5, .24, .18], verz: 0.8, licht: 1.32, wolk: [.5, .6], vuur: .9, kijk: ['kring'] },
  /* de baai bij het aanbreken van de dag: blauw en goud */
  aankomst: { zon: [13, 62], zonK: '#ffcc8c', zonS: 4.1, hemel: '#7f9db4', hemelS: 1.7, onder: '#8d8468', top: '#4a6f86', kim: '#e8d3a4', wolkA: '#74899a', wolkB: '#f2dcb0', dek: [.42, .8], nevel: '#97b0c0', mist: [.0011, .016, 8, 30], straal: .85, bank: [.03, 5, .46], vrij: [1.3, 3.2], toon: [.62, .2, .12], verz: .84, licht: 1.1, wolk: [.2, .25], vuur: 0 },
  /* Groeitijd, eerste avond op de nieuwe plek: het blauwe uur, zilvergroen, het vuur nog klein */
  avond0: { zon: [6, 40], zonK: '#e9d3b4', zonS: 1.5, hemel: '#7fa0bd', hemelS: 2.2, onder: '#5f6656', top: '#3c5f7e', kim: '#d8cdb8', wolkA: '#5f727c', wolkB: '#c9cdc2', dek: [.5, .8], nevel: '#8ba6b8', mist: [.0014, .018, 7, 34], straal: .7, bank: [0.05, 5, 0.46], vrij: [1.2, 2.2], toon: [.4, .3, .16], verz: 0.74, licht: 1.22, wolk: [.2, .4], vuur: 2.2, kijk: ['kring'] },
  /* Oogsttijd: laat licht door het stof, bleek stro, geen mist */
  avond1: { zon: [11, 24], zonK: '#ffca78', zonS: 5, hemel: '#a8a8a6', hemelS: 1.6, onder: '#a58c56', top: '#8497a0', kim: '#f6d594', wolkA: '#a8aaa2', wolkB: '#fbdda2', dek: [.28, .6], nevel: '#d9c08c', mist: [0.0018, 0.004, 9, 40], straal: 1.35, bank: [0, 3, .6], vrij: [1.1, 3], toon: [0.5, 0.14, 0.12], verz: 0.92, licht: 1.34, wolk: [.1, .2], vuur: 0.9, kijk: ['ver'] },
  /* Droge tijd, na de storm: schoongewassen lucht, koel en helder, damp uit de natte grond */
  avond2: { zon: [9, 74], zonK: '#f2e2c6', zonS: 3.2, hemel: '#86a8c0', hemelS: 1.7, onder: '#6b665a', top: '#3d6886', kim: '#f0caa6', wolkA: '#66758a', wolkB: '#f0ceb4', dek: [0.45, 0.8], nevel: '#aebbc0', mist: [.0006, .012, 5, 30], straal: .9, bank: [.07, 3.5, .46], vrij: [.9, 1.5], toon: [.6, .2, .14], verz: 0.84, licht: 1.12, wolk: [.3, .5], vuur: 2, kijk: ['dicht'] },
  /* Zaaitijd: bijna nacht, omber en grijs, mistbanken achter de hutten, het vuur draagt het beeld */
  avond3: { zon: [7, 100], zonK: '#e0a27a', zonS: 1.4, hemel: '#7583a6', hemelS: 1.45, onder: '#5d4a40', top: '#2b3a58', kim: '#d29a74', wolkA: '#3f4560', wolkB: '#b98a78', dek: [0.5, 0.8], nevel: '#7a7587', mist: [.0016, .02, 7, 40], straal: .6, bank: [0.07, 5.5, 0.42], vrij: [1.3, 2.4], toon: [0.5, 0.26, 0.24], verz: 0.86, licht: 1.16, wolk: [.2, .4], vuur: 3.6, kijk: ['ver'] },
  /* Wintertijd, naar De volkstelling te Bethlehem: maar later: de zon is weg, alles diepblauw, en het vuur is het enige licht */
  avond4: { zon: [4.5, 14], zonK: '#9dbbea', zonS: .75, hemel: '#5488c6', hemelS: .92, onder: '#4d5560', top: '#16305c', kim: '#526c94', wolkA: '#3b4850', wolkB: '#5c749c', dek: [.55, .55], nevel: '#486591', mist: [.0014, .012, 6, 30], straal: .35, bank: [.07, 4.5, .44], vrij: [1, 2.4], toon: [.8, .2, .34], verz: .95, licht: .82, wolk: [.2, .3], vuur: 5.4, schijf: ['#cfdcf0', 1], kijk: ['dicht'] },
  /* Bloeitijd, laatste avond voor de raad: gebroken wolken, vochtig, een streep licht van opzij */
  avond5: { zon: [10, 82], zonK: '#f7d592', zonS: 4, hemel: '#8496a0', hemelS: 1.8, onder: '#625f4e', top: '#44545f', kim: '#e6d6a2', wolkA: '#46545d', wolkB: '#c6c0ac', dek: [.78, .95], nevel: '#9aa7a9', mist: [.0012, .02, 6, 32], straal: 1.3, bank: [.09, 5, .42], vrij: [1.2, 2.4], toon: [.48, .24, .16], verz: 0.78, licht: 1.34, wolk: [.5, .7], vuur: 1.7, kijk: ['ver'] },
  /* zomerstorm: loodgroen, bleke kim, vlak licht; de bliksem doet de rest */
  storm: { zon: [15, 58], zonK: '#dcd9b8', zonS: 3.2, hemel: '#7f9093', hemelS: 1.9, onder: '#5c5e50', top: '#1f2b32', kim: '#e0dcb4', wolkA: '#182126', wolkB: '#7f867a', dek: [.98, .95], nevel: '#87948f', mist: [.0014, .012, 8, 36], straal: .6, bank: [.06, 5, .46], vrij: [.8, 1.8], toon: [.55, .22, .24], verz: .6, licht: 1.08, wolk: [.5, .6], vuur: .6, kijk: [null, -.15] },
  /* het hart van de winter: koud, grauw en bar */
  winterpiek: { zon: [13, 118], zonK: '#dfe7e6', zonS: 1.2, hemel: '#98abb0', hemelS: 1.95, onder: '#6d7f80', top: '#46585c', kim: '#a9b9bb', wolkA: '#4a636b', wolkB: '#97adaf', dek: [.92, .95], nevel: '#a9b7ba', mist: [.0026, .02, 6, 30], straal: .4, bank: [.17, 6.5, .4], vrij: [.75, 1.45], toon: [.5, .22, .22], verz: .5, licht: .98, koel: '#5f8390', wolk: [.35, .3], vuur: .3 },
  /* de raad: vroege morgen na een nacht praten, de zon komt net op achter de kring, de mist trekt op */
  raad: { zon: [13, 20], zonK: '#f6dfbd', zonS: 4.2, hemel: '#98a9b2', hemelS: 2, onder: '#6f6c5c', top: '#6a808c', kim: '#e3d9c4', wolkA: '#7c898f', wolkB: '#ece2cc', dek: [.36, .7], nevel: '#b6bdba', mist: [.0012, .02, 7, 34], straal: 1.05, bank: [.12, 5, .38], vrij: [.92, 1.6], toon: [.4, .2, .12], verz: .64, licht: 1.18, wolk: [.1, .25], vuur: .7, kijk: ['kring'] } };
const RAD = Math.PI / 180, KLEUR = ['zonK', 'hemel', 'onder', 'top', 'kim', 'wolkA', 'wolkB', 'nevel', 'koel'], LUCHT = { top: 'uTop', kim: 'uKim', wolkA: 'uWolkA', wolkB: 'uWolkB' }, glad = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
/* een moment als een rij getallen, zodat het ene in het andere kan overgaan */
const rij = m => { const r = [], c = new THREE.Color(); for (const n of KLEUR) { c.set(m[n] ?? '#6f8296'); r.push(c.r, c.g, c.b); } r.push(m.zonS, m.hemelS, ...m.dek, ...m.mist, m.straal, ...m.bank, ...m.vrij, ...m.toon, m.verz, m.licht, ...m.wolk, m.vuur, m.zon[0], m.schijf ? m.schijf[1] : 0); return Float32Array.from(r); };
const RIJ = Object.fromEntries(Object.entries(MOMENTEN).map(([n, m]) => [n, rij(m)])), NC = KLEUR.length * 3;
/* om af te regelen: andere waarden voor een moment terwijl het spel draait, bv. proefLicht('ochtend4', { vuur: 2 }) */
export const proefLicht = (n, q) => RIJ[n].set(rij(Object.assign(MOMENTEN[n], q)));
/* welk moment hoort bij de stand van het spel, en hoe sterk (0 tot 1) */
export function welk(R, storm = 0) {
  if (!R.boom) return [null, 0]; const uit = R.fase === 'uitvoeren', { sz, dag } = dagVan(R); if (R.fase === 'plannen') return ['ochtend' + sz, 1]; if (R.fase === 'storm') return ['storm', storm]; if (R.fase === 'avond') return ['avond' + R.sz, 1]; if (R.fase === 'raad' || R.fase === 'einde') return ['raad', R.fase === 'raad' ? 1 : .7];
  if (uit && R.sz === 4 && R.t > .2 && R.t < .8) return ['winterpiek', glad((R.t - .2) / .16) * (1 - glad((R.t - .64) / .16))]; if (uit) { const o = ochtend(sz, dag), a = avondval(sz, dag); if (o > .001) return ['ochtend' + sz, Math.min(.99, o)]; if (a > .001) return ['avond' + sz, Math.min(.99, a)]; } return [null, 0]; }

const DAGS = /^(ochtend|avond|winterpiek)/, SCHIJF = new THREE.Color(), WIT = new THREE.Color('#fff6e8'), LAAG = new THREE.Color('#ffc48e');
export function maakMomentlicht(K) {
  let nacht = 0, dagAz = 0; const dagR = new THREE.Vector3();
  const hemel = K.sc.children.find(c => c.isHemisphereLight), nu = new Float32Array(RIJ.raad.length), richt = new THREE.Vector3(), doelR = new THREE.Vector3(), gezet = new THREE.Vector3(), c = new THREE.Color(), kl = (i, uit, k) => uit.lerp(c.setRGB(nu[i * 3], nu[i * 3 + 1], nu[i * 3 + 2]), k); let naam = null, w = 0, vuurS = 0, eerst = false, gekeken = null, tel = 0, bron = '', stilNu = false, zs = 1, keer = 0, kimN = '', kimH = 3;
  /* de zon staat vast zodra het moment begint; staat er een heuvel voor, dan schuift ze zijwaarts tot ze vrij is */
  const zonBij = (m, x, z, az) => { const [h, dr] = m.zon, op = K.land.op, y0 = op(x, z) + 1.5, dicht = a => { let u = -9; for (let s = 15; s < 190; s += 7) u = Math.max(u, Math.atan2(op(x + Math.sin(a) * s, z - Math.cos(a) * s) - y0, s) / RAD); return u; }; let best = null, bs = 1e9; for (const kant of [1, -1]) for (let e = -30; e <= 30; e += 10) { const g = Math.max(6, dr + e), a = (az + 180 + kant * g) * RAD, s = Math.max(0, dicht(a) - h + 1) * 4 + Math.abs(e) * .5 + (kant < 0 ? 1 : 0); if (s < bs) { bs = s; best = a; } } return doelR.set(Math.sin(best) * Math.cos(h * RAD), Math.sin(h * RAD), -Math.cos(best) * Math.cos(h * RAD)); };
  const B = {
    get moment() { return naam; }, get kracht() { return w; },
    /* na het seizoenslicht, elk beeld. n = moment of null, k = hoe sterk, az = richting van de camera in graden, x en z = waar ze naar kijkt, r = afstand. dt = 0: meteen */
    leg(n, k, { sleutel, az, x, z, r, dt, meteen, dag }) { eerst = false; if (n && k >= 1) { if (gekeken !== n && ++tel > 1) { eerst = true; gekeken = n; } } else { tel = 0; if (!n) gekeken = null; } if (gekeken && n !== gekeken) { gekeken = null; tel = 0; } const stil = stilNu = meteen || dt > .5;
      if (n && n !== naam) { if (w < .02 || stil) nu.set(RIJ[n]); if (!DAGS.test(n)) { zonBij(MOMENTEN[n], x, z, az); keer++; } naam = n; }
      if (naam) { const e = stil ? 1 : 1 - Math.exp(-dt * 1.4), q = RIJ[naam]; for (let i = 0; i < nu.length; i++) nu[i] += (q[i] - nu[i]) * e; } const wil = n ? k : 0; w = stil ? wil : w + Math.max(-dt / 2.2, Math.min(dt / 2.6, wil - w)); if (!n && w < .001) { naam = null; w = 0; }
      const s = BASIS[sleutel], u2 = K.beeld.u2, v = glad(w), o = i => nu[NC + i], toon = M.uTrap.value, bank = M.uBank.value;
      toon.set(...s.toon); bank.set(...s.bank); M.uVrij.value.set(r * .55, r * 1.5, .85); u2.uVerz.value *= s.verz; u2.uLicht.value *= s.licht ?? 1; if (s.hemel) { hemel.intensity *= s.hemel; U.uHemel.value.multiplyScalar(s.hemel); } vuurS = .16; M.uKoel.value.set('#6f8296'); { /* de zon springt naar haar nieuwe plaats terwijl ze even gedoofd is, zo schuift er geen bergschaduw over het beeld */ const b = v > .5 && !DAGS.test(naam) ? naam + keer : ''; if (b !== bron) { zs = stil ? 0 : zs - dt / 1.3; if (zs <= 0) { bron = b; richt.copy(doelR); zs = stil ? 1 : 0; } } else zs = Math.min(1, zs + dt / 1.8); }
      let hz = 30; if (dag) { /* de zon loopt haar echte baan; bij het begin en het einde bepaalt het moment hoe hoog het licht staat */ const [h, a] = zonnestand(dag.sz, uurVan(dag.sz, dag.dag)), kn = naam + Math.round(x / 9) + Math.round(z / 9); if (MOMENTEN[naam]?.schijf && kn !== kimN) { /* een zon die je moet zien, staat net boven de heuvel */ kimN = kn; kimH = 3; const y0 = K.land.op(x, z) + 6; for (let s = 20; s < 230; s += 8) kimH = Math.max(kimH, Math.atan2(K.land.op(x + Math.sin(a * RAD) * s, z - Math.cos(a * RAD) * s) + 3 - y0, s) / RAD + 1.6); kimH = Math.min(12, kimH); }
        const hm = MOMENTEN[naam]?.schijf ? Math.max(kimH, o(22)) : o(22), hl = mix(Math.max(3, h), DAGS.test(naam) ? hm : Math.max(3, h), v) * RAD; hz = h; dagAz = a; dagR.set(Math.sin(a * RAD) * Math.cos(hl), Math.sin(hl), -Math.cos(a * RAD) * Math.cos(hl)); if (!bron) U.uZon.value.copy(dagR);
        const w = glad((h - 14) / 26), l = 1 - glad((h - 2) / 14); K.zon.color.lerp(WIT, .55 * w).lerp(LAAG, .3 * l); K.zon.intensity *= (.35 + .65 * glad((h + 4) / 10)) * (1 + .08 * w); U.uZonK.value.copy(K.zon.color).multiplyScalar(K.zon.intensity * .32); }
      if (MOMENTEN[naam]?.schijf) SCHIJF.set(MOMENTEN[naam].schijf[0]); L.uSchijf.value.set(SCHIJF.r, SCHIJF.g, SCHIJF.b, o(23) * v || 0); if (nacht > 0) { u2.uLicht.value *= 1 - .94 * glad(nacht); }
      const zd = glad(zs); if (bron) U.uZon.value.copy(richt); K.zon.position.copy(U.uZon.value).multiplyScalar(420).add(K.zon.target.position); if (v <= 0 && zs >= 1) { zonKlaar(); return B; }
      kl(0, K.zon.color, v); K.zon.intensity = mix(K.zon.intensity, o(0), v) * zd; U.uZonK.value.copy(K.zon.color).multiplyScalar(K.zon.intensity * .32); kl(1, hemel.color, v); kl(2, hemel.groundColor, v); hemel.intensity = mix(hemel.intensity, o(1), v); U.uHemel.value.copy(hemel.color).multiplyScalar(hemel.intensity * .8);
      let i = 3; for (const q in LUCHT) kl(i++, L[LUCHT[q]].value, v); L.uNevel.value.multiplyScalar(.8); kl(7, L.uNevel.value, v); L.uNevel.value.multiplyScalar(1.25); kl(8, M.uKoel.value, v);
      L.uDek.value.set(mix(L.uDek.value.x, o(2), v), mix(L.uDek.value.y, o(3), v)); const m = L.uMist.value; m.set(mix(m.x, o(4), v), mix(m.y, o(5), v), mix(m.z, o(6), v), mix(m.w, o(7), v)); L.uStraal.value = mix(L.uStraal.value, o(8), v); bank.set(mix(bank.x, o(9), v), mix(bank.y, o(10), v), mix(bank.z, o(11), v)); M.uVrij.value.set(r * mix(.55, o(12), v), r * mix(1.5, o(13), v), mix(.85, 1, v));
      toon.set(mix(toon.x, o(14), v), mix(toon.y, o(15), v), mix(toon.z, o(16), v)); u2.uVerz.value = mix(u2.uVerz.value, o(17), v); u2.uLicht.value = mix(u2.uLicht.value, o(18) * (1 - .94 * glad(nacht)), v); U.uWolk.value.x = mix(U.uWolk.value.x, o(19), v); U.uWolk.value.y = mix(U.uWolk.value.y, o(20), v); vuurS = mix(vuurS, o(21), v); u2.uTintA.value.lerp(c.setRGB(.012, .018, .024), v); u2.uTintB.value.lerp(c.setRGB(1, .96, .89), v); zonKlaar(); return B; },
    /* een nieuw moment met een eigen standpunt: één keer { afst, naar }, daarna is de camera weer vrij */
    get kijk() { const q = eerst && MOMENTEN[naam].kijk; return q ? { naar: q[0], kantel: q[1] ?? 0 } : null; },
    /* nacht tussen twee seizoenen: 0 = geen, 1 = donker; en waar de zon nu staat, om een standpunt te kiezen */
    set nacht(v) { nacht = v; }, get zonAz() { return dagAz; }, get draai() { return naam && DAGS.test(naam) ? MOMENTEN[naam].zon[1] : null; },
    /* zon opnieuw kiezen voor een ander standpunt */
    richt(az, x, z) { if (naam && !DAGS.test(naam)) { zonBij(MOMENTEN[naam], x, z, az); keer++; if (stilNu || zs < .5 || !bron) bron && (richt.copy(doelR), bron = naam + keer); } },
    /* plaats en grootte van het vuur (0 tot 1), na het tekenen van het kamp */
    kleinVuur(i, x, y, z, w) { M.uKv.value[i].set(x, y + .5, z, w * vuurS); },
    vuur(p, t) { M.uVuur.value.set(p.x, p.y + .5, p.z, p.y < -20 ? 0 : Math.min(1.2, p.w) * vuurS * (1 + .07 * Math.sin(t * 9.1) + .05 * Math.sin(t * 14.7 + 1))); },
  }; const zonKlaar = () => { if (gezet.distanceTo(U.uZon.value) > .004) { gezet.copy(U.uZon.value); K.ren.shadowMap.needsUpdate = true; } };
  return B; }
