/* Kamp: een last heeft gewicht, en opstaan kost kracht. Wat je ziet volgt uit het gewicht tegenover wie draagt:
   het lijf veert door bij elke landing van een voet, de romp helt tegen de last in, de heup staat lager, de adem gaat dieper naarmate hij langer draagt,
   om de zoveel tellen verschikt hij de last met een kleine opstoot, en na het neerzetten blaast hij uit en strekt hij de rug. Kost: een tiental getallen per mens. */
const kl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), glad = (a, b, v) => { const t = kl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/* kilogram per last (schatting: wat één mens in één keer opneemt) */
const KG = { steen: 24, raapsteen: 14, zand: 26, kalk: 26, graan: 24, zaad: 16, water: 16, leem: 20, klei: 20, hout: 19, takken: 9, riet: 8, vis: 9, bagage: 17, kist: 20, baal: 18, stam: 32, eten: 8, rugschors: 34 };
const kracht = f => f.kind ? 9 + (f.leeftijd || 8) * .7 : (f.vrouw ? 27 : 34) * ((f.leeftijd || 30) > 55 ? .72 : 1);
/* hoe zwaar deze last voor deze mens is, van 0 tot 1; een kind krijgt een kleiner deel mee */
export const zwaarte = (f, last) => last ? kl((KG[last] ?? 15) * (f.kind ? .35 : 1) / kracht(f)) : 0;
export function maakVracht(f) { const n = f.id * 1.618 % 1; let y = 0, vy = 0, moe = 0, uit = -1, was = 0, piek = 0, adem = n * 6, op = 5 + 6 * n, z = 0, lucht = [false, false], kant = 0;
  const U = { zak: 0, buig: 0, zij: 0, kop: 0, inspan: 0, sch: 0 };
  /* last, lm = hoever opgenomen; wijze = hoe hij draagt; G = de gang (voeten in de lucht hebben u >= 0); ga = stapt hij (0..1); span = kracht bij rechtkomen (0..1) */
  return (dt, { last, lm, wijze, G, ga, span = 0 }) => { const doel = zwaarte(f, last) * glad(.25, .9, lm ?? 1); if (dt <= 0) { z = doel; y = vy = 0; } z += (doel - z) * (1 - Math.exp(-dt * 6));
    piek = Math.max(piek * Math.exp(-dt / 8), z); if (was > .22 && doel < .04 && uit < 0) uit = 0; was = Math.max(doel, was * Math.exp(-dt * 1.5)); if (doel > .2) uit = -1; if (doel < .04 && uit < 0) was *= .9;
    moe = kl(moe + dt * (z > .2 ? z / 22 : -1 / 14)); adem += dt * (1.5 + 2.6 * moe + .8 * z);
    /* landing: de last duwt na */ if (G.voet) for (const k of [0, 1]) { const l = G.voet[k].u >= 0; if (lucht[k] && !l) { vy += .62 * z * (.4 + .6 * ga); kant = k ? 1 : -1; } lucht[k] = l; }
    for (let r = dt; r > 0; r -= .01) { const d = Math.min(.01, r); vy += (-150 * y - 11 * vy) * d; y += vy * d; }
    /* verschikken: door de knieën en met een stoot omhoog */ let v = 0, stoot = 0; if (z > .32 && lm > .95) { op -= dt; if (op < .95) { const q = 1 - op / .95; v = glad(0, .4, q) * (1 - glad(.42, .62, q)); stoot = glad(.42, .62, q) * (1 - glad(.66, 1, q)); if (op <= 0) op = 7 + 8 * ((n * 7.3 + adem) % 1) - 2 * moe; } }
    /* uitblazen */ let blaas = 0, strek = 0; if (uit >= 0) { uit += dt; const k = kl(piek * 1.7); blaas = glad(0, .35, uit) * (1 - glad(1.0, 1.7, uit)) * k; strek = glad(1.3, 2.0, uit) * (1 - glad(2.6, 3.5, uit)) * k; if (uit > 3.6) { uit = -1; was = piek = 0; } }
    const a = Math.sin(adem) * (.010 + .045 * Math.max(z * .5, moe)) * (1 - .4 * ga), rug = wijze === 'rug', hoofd = wijze === 'hoofd', armen = wijze === 'buik', st = ga * z;
    U.zak = .062 * z * (hoofd ? .5 : 1) + kl(y, -.015, .07) + .09 * v * (.5 + z) - .012 * stoot + .02 * blaas;
    U.buig = hoofd ? 0 : (rug ? .16 : armen ? -.10 : .15) * z + .9 * kl(y, -.015, .07) + .10 * v - .12 * stoot + a + .30 * blaas - .16 * strek;
    U.zij = hoofd ? .02 * st * kant * kl(y * 30, -1, 1) : armen || rug ? .035 * st * kant * kl(y * 30, 0, 1) : .5 /* een last op één schouder: de romp helt naar de andere kant */ * .34 * z + .5 * st * kant * kl(y, 0, .05);
    U.schouder = !hoofd && !rug && !armen; U.kop = hoofd ? 0 : -.12 * z * (rug ? 0 : 1) + .22 * blaas - .12 * strek - .6 * a; U.arm = z * (U.schouder ? 1 : 0); U.sch = -.10 * blaas + .1 * strek;
    U.inspan = kl(Math.max(.18 * z + .4 * z * z + .25 * moe * z + .5 * stoot * z + .35 * v * z, .85 * span) * (1 - .9 * blaas)); U.z = z; U.blaas = blaas; return U; }; }
