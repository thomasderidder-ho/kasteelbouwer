// Hoe het met de gezinnen gaat, en hoe een jaar kan mislukken. Zuivere regels, geen scherm.
// Eén zeil of hut is de slaapplaats van één gezin (drie mensen). Op het einde van elk seizoen kijkt beoordeel(R) wat elk gezin meemaakte:
//   leed 0 = goed, 1 = iemand is ziek, 2 of meer = twee zieken, en het gezin zegt dat het weg wil.
//   Blijft het nog een seizoen slecht, dan vertrekt er één gezin met een vissersboot. Zijn er twee gezinnen weg, dan is het jaar mislukt.
//   Was het eten al op bij het begin van de Bloeitijd, en is het op het einde nog altijd op, dan vertrekt iedereen: honger treft alle gezinnen tegelijk.
//   Een goed seizoen (een dak en eten) maakt iedereen weer beter. Er sterft nooit iemand.
import { SOORTEN, bedden, stukkeZeilen } from './kamp.js';

export const RIJ = [3, 1, 2, 0];                      // wie eerst een slaapplaats krijgt. De laatste in de rij heeft het eerst last, en vertrekt ook eerst
export const MIN_GEZINNEN = 3;                        // met minder kan je geen dorp beginnen
const ZONDER = [0, 0, 1, 1, 2, 1];                    // leed zonder dak, van Grastijd tot Bloeitijd. In het begin is het zacht weer
const ZIEKEN = [[1, 0], [5, 4], [7, 6], [9]];         // wie er per gezin ziek wordt. Niet de herder (3) en niet de verkenners (10, 11)
const HONGER = [.2, .6];                              // zo lang van een seizoen was het eten op: 1 of 2 leed

export const OP = .15;                                // minder planken dan dit: het eten is op

export const nieuwWelzijn = () => ({ leed: [0, 0, 0, 0], reden: [null, null, null, null], dreigt: [], weg: [], ziek: [], leeg: 0, kroniek: [], mislukt: false });
export const hier = R => RIJ.filter(g => !R.welzijn.weg.includes(g));
export const mensen = R => 12 - 3 * R.welzijn.weg.length;
export const isWeg = (R, w) => R.welzijn.weg.includes(w.gezin);
export const isZiek = (R, i) => R.welzijn.ziek.includes(i);

export function slaapt(R) { // per gezin: 'hut', 'vast' (zeil met stenen), 'zeil' of null. Wat de storm net meenam, telt nog als zeil: dat kon niemand meer herstellen
  const vast = new Set(R.plannen.filter(p => p.soort === 'vast' && p.klaar != null).map(p => p.op)), l = [];
  for (const p of R.plannen) for (let n = bedden(p); n >= 3; n -= 3) l.push(p.soort === 'hut' ? 'hut' : vast.has(p.id) ? 'vast' : 'zeil');
  if (R.sz === 2) for (const q of stukkeZeilen(R)) for (let n = SOORTEN[q.soort].bedden; n >= 3; n -= 3) l.push('zeil');
  l.sort((a, b) => ['hut', 'vast', 'zeil'].indexOf(a) - ['hut', 'vast', 'zeil'].indexOf(b)); const uit = [null, null, null, null]; hier(R).forEach((g, i) => { uit[g] = l[i] || null; }); return uit;
}

export function beoordeel(R) { // 's avonds, op het einde van een seizoen
  const Z = R.welzijn, plek = slaapt(R), honger = Z.leeg > HONGER[1] ? 2 : Z.leeg > HONGER[0] ? 1 : 0, waait = R.plannen.some(p => p.soort === 'muur' && p.klaar != null && !p.vernield), zwaar = [];
  for (const g of hier(R)) {
    const dak = plek[g] ? 0 : ZONDER[R.sz], nat = R.sz === 4 && plek[g] === 'zeil' && !waait, erbij = honger + dak;
    if (erbij) { Z.leed[g] += erbij; Z.reden[g] = honger >= dak ? 'honger' : 'dak'; zwaar.push(g); } else if (nat) { Z.leed[g] = 1; Z.reden[g] = 'nat'; } else { Z.leed[g] = 0; Z.reden[g] = null; }
  }
  const gaat = [...RIJ].reverse().find(g => Z.dreigt.includes(g) && zwaar.includes(g)); // wie gewaarschuwd heeft en het nog altijd slecht heeft; hoogstens één gezin per seizoen
  if (gaat != null) { Z.weg.push(gaat); Z.kroniek.push({ nu: R.nu, wat: 'weg', gezin: gaat, reden: Z.reden[gaat] }); }
  Z.dreigt = hier(R).filter(g => Z.leed[g] >= 2 && zwaar.includes(g));
  Z.ziek = hier(R).flatMap(g => ZIEKEN[g].slice(0, Math.min(2, Math.floor(Z.leed[g]))));
  if (Z.ziek.length) Z.kroniek.push({ nu: R.nu, wat: 'ziek', n: Z.ziek.length, reden: Z.reden[hier(R).filter(g => Z.leed[g]).at(-1)] });
  if (R.nu === 5 && honger === 2 && R.begin.eten < OP && R.eten < OP) { Z.honger = true; Z.kroniek.push({ nu: R.nu, wat: 'leeg' }); }
  Z.mislukt = !!Z.honger || hier(R).length < MIN_GEZINNEN;
}
