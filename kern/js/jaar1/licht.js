/* Jaar 1: het licht van de belangrijke momenten. Los onderdeel: beeld.js roept het aan na het gewone seizoenslicht.
   BASIS is de rustige correctie die altijd meeloopt, per seizoen. MOMENT is een volledige belichting voor een kort stuk: de aankomst, de avond aan het eind van elk seizoen, de storm, de winterpiek en de raad.
   Thomas, 23 december: elk seizoen en elk moment een eigen licht dat past bij het standpunt, niet te verzadigd, kampvuur niet rood of oranje, winterpiek koud en grauw maar niet de hele winter, laaghangende mistbanken.

   Eén moment aanpassen = één regel hieronder. Kleuren in sRGB.
   Eén seizoen is één dag (ronde/js/dag.js). Bij 'ochtend', 'avond' en 'winterpiek' staat de zon waar ze op dat uur echt staat, in het oosten of in het westen; de draai zegt dan welk standpunt de camera zoekt.
   schijf: [kleur, sterkte] van de zon zelf als ze laag en door nevel te zien is.
   zon: [hoogte in graden, draai ten opzichte van de kijkrichting: 0 = recht voor de camera (tegenlicht), 90 = van opzij, 180 = in de rug]
   dek: [bewolking, hoe dicht]; mist: [algemene nevel, dalmist, hoogte van de dalmist in m, tot welke hoogte boven zee]; bank: [dichtheid, hoogte boven de grond in m, 0 = gesloten deken tot 1 = losse slierten]
   vrij: [vanaf, tot] hoe ver de lucht helder blijft, in keer de afstand van de camera tot het doel; toon: [contrast, koele schaduw, donkere rand]; verz: verzadiging; vuur: kracht van het kampvuur als lichtbron
   kijk: [afstand, waarheen, kantel] kantel onder 0 = camera lager; waarheen = 'dal' (over laag land), 'berg' (naar de helling) of null (enkel de kantel) */
import * as THREE from 'three';
import { U } from '../stof.js';
import { L, MOMENT as M } from '../lucht.js';
import { uurVan, zonnestand, ochtend, avondval, dagVan } from '../../../ronde/js/dag.js';
export const BASIS = {   // verz = maal het seizoen
  groei: { verz: .78, toon: [.28, .16, .05], bank: [.010, 3, .56] }, oogst: { verz: .82, toon: [.3, .14, .05], bank: [0, 3, .6] }, droog: { verz: .84, toon: [.3, .14, .06], bank: [0, 3, .6] },
  zaai: { verz: .74, toon: [.32, .2, .07], bank: [.016, 3.5, .52] }, regen: { verz: .86, toon: [.3, .2, .07], bank: [.010, 3.5, .54] }, bloei: { verz: .8, toon: [.32, .2, .07], bank: [.014, 3, .54] } };
export const MOMENTEN = {
  /* ---- het begin van elke dag: hier plant de speler, dus het kamp moet leesbaar blijven, ook in de winter ---- */
  /* Grastijd: dauw en dalmist, zilvergroen, de zon net over de heuvel */
  ochtend0: { zon: [8, 58], zonK: '#ffe3b4', zonS: 3.1, hemel: '#a3bac0', hemelS: 1.9, onder: '#77825a', top: '#6d8f9c', kim: '#ecdfbd', wolkA: '#8f9fa2', wolkB: '#f3e6c6', dek: [.4, .5], nevel: '#b4c6c2', mist: [.0014, .026, 8, 34], straal: 1.2, bank: [.12, 4, .4], vrij: [.8, 1.7], toon: [.4, .2, .1], verz: .72, licht: 1.1, wolk: [.15, .25], vuur: .5, kijk: [32, 'dal', -.1] },
  /* Oogsttijd: heel vroeg en al helder, koele schaduw, strogeel in de verte */
  ochtend1: { zon: [9, 74], zonK: '#ffdca4', zonS: 3.8, hemel: '#a9b9c2', hemelS: 1.6, onder: '#8f8052', top: '#7f9fb0', kim: '#f2dfb4', wolkA: '#a9acac', wolkB: '#f8e6c0', dek: [.22, .4], nevel: '#cdc9b4', mist: [.0014, .012, 6, 30], straal: 1.2, bank: [.04, 3, .5], vrij: [.8, 2], toon: [.46, .18, .1], verz: .78, licht: 1.04, wolk: [.1, .15], vuur: .25, kijk: [34, 'dal', -.1] },
  /* Droge tijd: koel uur voor de hitte, stof en paarsgrijs aan de kim */
  ochtend2: { zon: [7, 66], zonK: '#ffd0a0', zonS: 3.2, hemel: '#a3a3ae', hemelS: 1.75, onder: '#94744f', top: '#76849a', kim: '#ecc9a6', wolkA: '#9c908f', wolkB: '#f4d6b2', dek: [.2, .35], nevel: '#bfb3ae', mist: [.0026, .006, 7, 30], straal: 1.1, bank: [0, 3, .6], vrij: [.7, 2], toon: [.44, .16, .12], verz: .74, licht: 1.06, wolk: [.08, .15], vuur: .3, kijk: [34, 'dal', -.1] },
  /* Zaaitijd: rijp en omber, dikke mist in het dal, bleke zon */
  ochtend3: { zon: [7, 48], zonK: '#f3d3a2', zonS: 2.4, hemel: '#92a0a4', hemelS: 1.9, onder: '#6f5f45', top: '#5c6d74', kim: '#d9c79f', wolkA: '#5f6c72', wolkB: '#d8caa6', dek: [.55, .7], nevel: '#a9aba2', mist: [.0018, .03, 9, 42], straal: 1.1, bank: [.17, 5.5, .34], vrij: [.8, 1.5], toon: [.44, .24, .16], verz: .68, licht: 1.1, wolk: [.2, .35], vuur: 1, kijk: [30, 'dal', -.1] },
  /* Wintertijd, naar De jagers in de sneeuw: sneeuw lichter dan de lucht, alles wat leeft donker ertegen, het vuur het warmste. Vroeger dan bij Bruegel: nog half donker en blauw, met één bleke streep licht aan de kim, anders leest het als midden op de dag */
  ochtend4: { zon: [4, 12], zonK: '#f0c79c', zonS: 1.1, hemel: '#7698b4', hemelS: 1.0, onder: '#5f6c78', top: '#2b5068', kim: '#ecd3a2', wolkA: '#3a505c', wolkB: '#d6bd9a', dek: [.25, .35], nevel: '#93a3aa', mist: [.0009, .010, 6, 26], straal: .9, bank: [.05, 3, .5], vrij: [1.1, 2.4], toon: [.85, .24, .26], verz: .95, licht: .86, koel: '#5b7488', wolk: [.2, .2], vuur: 2.4, schijf: ['#f3dcae', 1], kijk: [12, 'dal', -.16] },
  /* Bloeitijd, naar De sombere dag: zware lucht, bruine grond, een bleke streep aan de kim */
  ochtend5: { zon: [8, 62], zonK: '#eccfa2', zonS: 2.2, hemel: '#82939c', hemelS: 2.1, onder: '#66523a', top: '#39474f', kim: '#c9bf9f', wolkA: '#3b4951', wolkB: '#a9a694', dek: [.82, .92], nevel: '#8d9a9c', mist: [.0014, .02, 7, 34], straal: 1.2, bank: [.1, 5, .42], vrij: [.85, 1.6], toon: [.5, .24, .18], verz: .68, licht: 1.14, wolk: [.5, .6], vuur: .9, kijk: [30, 'dal', -.1] },
  /* de baai bij het aanbreken van de dag: blauw en goud */
  aankomst: { zon: [13, 62], zonK: '#ffcc8c', zonS: 4.1, hemel: '#7f9db4', hemelS: 1.7, onder: '#8d8468', top: '#4a6f86', kim: '#e8d3a4', wolkA: '#74899a', wolkB: '#f2dcb0', dek: [.42, .8], nevel: '#97b0c0', mist: [.0011, .016, 8, 30], straal: .85, bank: [.03, 5, .46], vrij: [1.3, 3.2], toon: [.62, .2, .12], verz: .84, licht: 1.1, wolk: [.2, .25], vuur: 0 },
  /* Groeitijd, eerste avond op de nieuwe plek: het blauwe uur, zilvergroen, het vuur nog klein */
  avond0: { zon: [6, 40], zonK: '#e9d3b4', zonS: 1.5, hemel: '#8fa6b2', hemelS: 2.2, onder: '#5f6656', top: '#4d6675', kim: '#c3cabd', wolkA: '#5f727c', wolkB: '#c9cdc2', dek: [.5, .8], nevel: '#9db0b6', mist: [.0014, .018, 7, 34], straal: .7, bank: [.09, 5, .42], vrij: [.9, 1.6], toon: [.4, .3, .16], verz: .56, licht: 1.22, wolk: [.2, .4], vuur: 1, kijk: [24, 'dal', -.08] },
  /* Oogsttijd: laat licht door het stof, bleek stro, geen mist */
  avond1: { zon: [11, 24], zonK: '#f8dcae', zonS: 3.9, hemel: '#a5acae', hemelS: 1.3, onder: '#8a7c5c', top: '#8497a0', kim: '#e9dcbd', wolkA: '#a8aaa2', wolkB: '#f1e4c6', dek: [.28, .6], nevel: '#c3bca8', mist: [.0032, .004, 9, 40], straal: 1.35, bank: [0, 3, .6], vrij: [.6, 1.8], toon: [.5, .12, .14], verz: .72, licht: 1.08, wolk: [.1, .2], vuur: .22, kijk: [27, 'dal', -.07] },
  /* Droge tijd, na de storm: schoongewassen lucht, koel en helder, damp uit de natte grond */
  avond2: { zon: [9, 74], zonK: '#f2e2c6', zonS: 3.2, hemel: '#93a8b6', hemelS: 1.7, onder: '#6b665a', top: '#4f6b7e', kim: '#cfd3cb', wolkA: '#5d6b75', wolkB: '#dcd9cc', dek: [.6, .9], nevel: '#aebbc0', mist: [.0006, .012, 5, 30], straal: .9, bank: [.07, 3.5, .46], vrij: [.9, 1.5], toon: [.6, .2, .14], verz: .68, licht: 1.12, wolk: [.3, .5], vuur: .6, kijk: [30, 'berg', -.07] },
  /* Zaaitijd: bijna nacht, omber en grijs, mistbanken achter de hutten, het vuur draagt het beeld */
  avond3: { zon: [7, 100], zonK: '#c9bba6', zonS: .9, hemel: '#858b8e', hemelS: 1.6, onder: '#4f4c44', top: '#3b4955', kim: '#a3a294', wolkA: '#47535c', wolkB: '#99998e', dek: [.62, .9], nevel: '#908f8a', mist: [.0016, .02, 7, 40], straal: .6, bank: [.14, 5.5, .38], vrij: [.98, 1.6], toon: [.42, .22, .3], verz: .56, licht: 1.16, wolk: [.2, .4], vuur: 2.3, kijk: [21, 'dal', -.08] },
  /* Wintertijd, naar De volkstelling te Bethlehem: leiblauwe lucht, een kleine rode zon achter de kale takken, vaalgrijze sneeuw, iedereen op een kluit bij het vuur */
  avond4: { zon: [4.5, 14], zonK: '#d2ac94', zonS: .25, hemel: '#6d8aa8', hemelS: .85, onder: '#4d5560', top: '#33424e', kim: '#9b968c', wolkA: '#3b4850', wolkB: '#8b8a84', dek: [.55, .55], nevel: '#828f96', mist: [.0014, .012, 6, 30], straal: .35, bank: [.07, 4.5, .44], vrij: [1, 2.4], toon: [.8, .2, .34], verz: .95, licht: .82, wolk: [.2, .3], vuur: 3, schijf: ['#d8543a', 1], kijk: [12, 'dal', -.13] },
  /* Bloeitijd, laatste avond voor de raad: gebroken wolken, vochtig, een streep licht van opzij */
  avond5: { zon: [10, 82], zonK: '#ecd6b2', zonS: 3.3, hemel: '#8496a0', hemelS: 1.8, onder: '#625f4e', top: '#44545f', kim: '#c4c1ae', wolkA: '#46545d', wolkB: '#c6c0ac', dek: [.78, .95], nevel: '#9aa7a9', mist: [.0012, .02, 6, 32], straal: 1.3, bank: [.09, 5, .42], vrij: [.9, 1.6], toon: [.48, .24, .16], verz: .58, licht: 1.18, wolk: [.5, .7], vuur: .8, kijk: [27, 'dal', -.08] },
  /* zomerstorm: loodgroen, bleke kim, vlak licht; de bliksem doet de rest */
  storm: { zon: [15, 58], zonK: '#dcd9b8', zonS: 3.2, hemel: '#7f9093', hemelS: 1.9, onder: '#5c5e50', top: '#1f2b32', kim: '#e0dcb4', wolkA: '#182126', wolkB: '#7f867a', dek: [.98, .95], nevel: '#87948f', mist: [.0014, .012, 8, 36], straal: .6, bank: [.06, 5, .46], vrij: [.8, 1.8], toon: [.55, .22, .24], verz: .6, licht: 1.08, wolk: [.5, .6], vuur: .6, kijk: [0, null, -.15] },
  /* het hart van de winter: koud, grauw en bar */
  winterpiek: { zon: [13, 118], zonK: '#dfe7e6', zonS: 1.2, hemel: '#98abb0', hemelS: 1.95, onder: '#6d7f80', top: '#46585c', kim: '#a9b9bb', wolkA: '#4a636b', wolkB: '#97adaf', dek: [.92, .95], nevel: '#a9b7ba', mist: [.0026, .02, 6, 30], straal: .4, bank: [.17, 6.5, .4], vrij: [.75, 1.45], toon: [.5, .22, .22], verz: .5, licht: .98, koel: '#5f8390', wolk: [.35, .3], vuur: .3 },
  /* de raad: vroege morgen na een nacht praten, de zon komt net op achter de kring, de mist trekt op */
  raad: { zon: [13, 20], zonK: '#f6dfbd', zonS: 4.2, hemel: '#98a9b2', hemelS: 2, onder: '#6f6c5c', top: '#6a808c', kim: '#e3d9c4', wolkA: '#7c898f', wolkB: '#ece2cc', dek: [.36, .7], nevel: '#b6bdba', mist: [.0012, .02, 7, 34], straal: 1.05, bank: [.12, 5, .38], vrij: [.92, 1.6], toon: [.4, .2, .12], verz: .64, licht: 1.18, wolk: [.1, .25], vuur: .7, kijk: [24, 'dal', -.05] } };
const RAD = Math.PI / 180, KLEUR = ['zonK', 'hemel', 'onder', 'top', 'kim', 'wolkA', 'wolkB', 'nevel', 'koel'], LUCHT = { top: 'uTop', kim: 'uKim', wolkA: 'uWolkA', wolkB: 'uWolkB' }, glad = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
/* een moment als een rij getallen, zodat het ene in het andere kan overgaan */
const rij = m => { const r = [], c = new THREE.Color(); for (const n of KLEUR) { c.set(m[n] ?? '#6f8296'); r.push(c.r, c.g, c.b); } r.push(m.zonS, m.hemelS, ...m.dek, ...m.mist, m.straal, ...m.bank, ...m.vrij, ...m.toon, m.verz, m.licht, ...m.wolk, m.vuur, m.zon[0], m.schijf ? m.schijf[1] : 0); return Float32Array.from(r); };
const RIJ = Object.fromEntries(Object.entries(MOMENTEN).map(([n, m]) => [n, rij(m)])), NC = KLEUR.length * 3;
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
      toon.set(...s.toon); bank.set(...s.bank); M.uVrij.value.set(r * .55, r * 1.5, .85); u2.uVerz.value *= s.verz; vuurS = .16; M.uKoel.value.set('#6f8296'); { /* de zon springt naar haar nieuwe plaats terwijl ze even gedoofd is, zo schuift er geen bergschaduw over het beeld */ const b = v > .5 && !DAGS.test(naam) ? naam + keer : ''; if (b !== bron) { zs = stil ? 0 : zs - dt / 1.3; if (zs <= 0) { bron = b; richt.copy(doelR); zs = stil ? 1 : 0; } } else zs = Math.min(1, zs + dt / 1.8); }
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
    get kijk() { const q = eerst && MOMENTEN[naam].kijk; return q ? { afst: q[0], naar: q[1], kantel: q[2] ?? 0 } : null; },
    /* nacht tussen twee seizoenen: 0 = geen, 1 = donker; en waar de zon nu staat, om een standpunt te kiezen */
    set nacht(v) { nacht = v; }, get zonAz() { return dagAz; }, get draai() { return naam && DAGS.test(naam) ? MOMENTEN[naam].zon[1] : null; },
    /* zon opnieuw kiezen voor een ander standpunt */
    richt(az, x, z) { if (naam && !DAGS.test(naam)) { zonBij(MOMENTEN[naam], x, z, az); keer++; if (stilNu || zs < .5 || !bron) bron && (richt.copy(doelR), bron = naam + keer); } },
    /* plaats en grootte van het vuur (0 tot 1), na het tekenen van het kamp */
    kleinVuur(i, x, y, z, w) { M.uKv.value[i].set(x, y + .5, z, w * vuurS); },
    vuur(p, t) { M.uVuur.value.set(p.x, p.y + .5, p.z, p.y < -20 ? 0 : Math.min(1.2, p.w) * vuurS * (1 + .07 * Math.sin(t * 9.1) + .05 * Math.sin(t * 14.7 + 1))); },
  }; const zonKlaar = () => { if (gezet.distanceTo(U.uZon.value) > .004) { gezet.copy(U.uZon.value); K.ren.shadowMap.needsUpdate = true; } };
  return B; }
