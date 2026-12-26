/* Herfstkleur en moment van verkleuren, per soort (Thomas, 26 december 2026: "herfstkleur opzoeken en moment van verkleuring. Dit gebruiken om nuances aan te brengen tussen kleur en timing van soorten").
   Nagekeken op veldfoto's per maand, september tot december (iNaturalist Open Data; er zit geen foto in het spel). Zaaitijd = oktober en november, Wintertijd = december en januari.
     vroeg    kastanje (geelgroen, dan goud), wilde druif (geel, plekkerig), Franse esdoorn (geel tot oranje, met rode bladeren ertussen; hier roder als zeldzaam herfstaccent, vraag van Thomas), terpentijnboom (geel tot donker roodbruin), zomerlinde (eind september de eerste gele takken, eind oktober helemaal goudgeel), pruikenboom (groen, oranje en scharlaken door elkaar), sleedoorn (geel, half kaal)
     midden   wintereik (goudbruin), vijg (gele plekken), vlier (dof geelgroen, valt niet op), wilde peer (olijfgroen met rode spikkels), kweepeer, amandel
     laat     meidoorn (nog lang groen met rode bessen), Corsicaanse els (groen tot het blad valt), donzige eik (groen tot in november, houdt daarna roestbruin blad aan de takken), tamarisk (strokleurig in december)
   kleur1 = de hoofdkleur, kleur2 = een tweede kleur die in vlekken en van boven naar beneden door de kroon trekt (deel = hoeveel). blad = welk deel van de twijgen nog blad heeft.
   De getallen vermenigvuldigen de bladkleur van de soort en zijn op het oog gekozen, iets rustiger dan op de foto's */
import { h2, glad } from './land.js';
import { TINT, LEVEN } from './kruidlaag.js';
import './eethout.js';
import './els.js';
import './linde.js';
import './nieuwhout.js';
const H = {   /* soort: { seizoen: [kleur1, kleur2, deel, blad] } */
  kastanje: { droog: [[1.05, 1, .74]], zaai: [[1.62, 1.12, .8], [1.12, 1.04, .7], .42, .88] },
  ahorn: { droog: [[1.12, 1.02, .72], [2.1, 1.25, .8], .1], zaai: [[2.2, 1.06, .86], [2.16, .6, .78], .48, .82] },
  vitex: { zaai: [[1.2, 1.04, .7], [1.7, 1.06, .66], .32, .75] },
  granaat: { zaai: [[1.75, 1.2, .74], [1.12, 1.06, .8], .4, .85] },
  linde: { droog: [[1.02, 1, .8], [1.5, 1.24, .62], .1], zaai: [[2.05, 1.34, .6], [1.3, 1.16, .66], .32, .8] },
  vuur: { droog: [[1.08, .98, .74], [1.75, .72, .56], .22], zaai: [[2, .62, .54], [2, 1.06, .62], .5, .8], regen: [[1.9, .7, .5], null, 0, 0], bloei: [[1.3, 1.02, .8], null, 0, .12] },
  vlam: { droog: [[1.12, .98, .7]], zaai: [[1.46, .96, .56], [1.2, .56, .54], .45, .78], regen: [[1.3, .7, .5], null, 0, 0], bloei: [[1.4, .9, .7], null, 0, .15] },
  druif: { zaai: [[1.3, .94, .5], [1, .94, .64], .5, .72] },
  sleedoorn: { zaai: [[1.36, 1.12, .5], [1.02, .98, .68], .4, .55] },
  eik: { zaai: [[1.5, 1.02, .66], [1.04, .98, .74], .5, .92] },
  vijg: { zaai: [[1.5, 1.2, .5], [1.02, 1, .74], .55, .7] },
  vlier: { zaai: [[1.12, 1.04, .62], [.92, .96, .7], .5, .7] },
  wildepeer: { zaai: [[1.04, .96, .66], [1.62, .6, .42], .28, .9] },
  peerlijsterbes: { zaai: [[1.55, 1, .5], [1.7, .7, .46], .5, .8] },
  kweepeer: { zaai: [[1.3, 1.08, .56], [1.02, 1.02, .74], .5, .85] },
  amandel: { zaai: [[1.3, 1.02, .5], [1.02, 1, .74], .4, .7] },
  meidoorn: { zaai: [[1.06, 1, .7], [1.6, .92, .5], .3, .95] },
  roos: { zaai: [[1.2, 1.02, .6], [1.02, 1, .74], .4, .85] },
  els: { zaai: [[.98, 1, .78], [1.12, 1.06, .7], .3, .95] },
  donzeik: { zaai: [[1, 1, .8], [1.32, .98, .66], .22], regen: [[1.36, .78, .6], [1.18, .74, .62], .5, .62], bloei: [[1.26, .76, .64], null, 0, .3] },
  tamarisk: { zaai: [[1, .98, .78], [1.18, .96, .64], .35, .95], regen: [[1.24, .92, .62], [1.1, .78, .58], .5, .45] },
  braam: { zaai: [[1.1, .94, .66], [1.5, .56, .52], .32], regen: [[1.02, .86, .66], [1.25, .52, .54], .45] } };
H.oudkast = H.kastanje;
export const BLIJFT = /^donzeik/;   // houdt dood blad aan de takken: geen kale vorm
for (const [soort, jaar] of Object.entries(H)) for (const [s, [t, , , blad]] of Object.entries(jaar)) { (TINT[soort] ??= {})[s] = t; if (blad !== undefined) (LEVEN[soort] ??= {})[s] = [blad]; }
/* vlekken van de tweede kleur: hoog en aan één kant het eerst. Geeft per punt het aandeel, en of de twijg haar blad nog heeft */
export function herfst(soort, sleutel, P, hoogte) { const r = H[soort]?.[sleutel]; if (!r) return null; const [, t2, deel = 0, blad = 1] = r, f = 5.5 / Math.max(1.2, hoogte);
  return { t2: t2 ?? null, deel(i) { if (!t2) return 0; const x = P.getX(i) * f, y = P.getY(i) * f, z = P.getZ(i) * f, n = .5 + .16 * (Math.sin(x * 1.1 + z * .7 + y * .4) + Math.sin(z * 1.3 - x * .5 + y * .9 + 2)) + .1 * (y / 5.5 - .5) + .5 * (h2(i, 733) - .5); return glad(1 - deel - .16, 1 - deel + .16, n); }, blad: i => blad >= 1 ? 1 : blad <= 0 ? 0 : sleutel === 'bloei' && !BLIJFT.test(soort) ? blad : h2(i, 734) < blad ? 1 : 0 }; }
