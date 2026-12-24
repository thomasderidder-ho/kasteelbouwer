/* Graven, de goedkoopste vorm van terraforming: een greppel is een lijn met een bodem die altijd afloopt. Zuiver rekenwerk op de hoogte die er al is.
   De uitgegraven aarde verdwijnt niet: ze ligt als een lage wal naast de greppel. Men graaft van laag naar hoog, dan loopt het water meteen weg. */
import { klem, zacht, meng, ruis3 } from '../../kern/js/jaar1/model/bouw.js';
/* as(z) = waar de greppel loopt (x), z0 = hoge kant, z1 = lage kant, top(x, z) = de grond voor het graven, bodem0 = hoogte van de bodem bovenaan (of niets), diep, val = verval per meter */
export function greppel({ as, z0, z1, top, bodem0, diep = .34, val = .05, zij = 1.15, wijd = .15, zaad = 0 }) {
  const N = Math.ceil((z1 - z0) / .25), B = new Float32Array(N + 1); let b = bodem0 ?? top(as(z0), z0) - diep; for (let i = 0; i <= N; i++) { const z = z0 + i * .25; let laag = 0; for (const q of [-.5, 0, .5]) laag += top(as(z), z + q) / 3; b = Math.min(i ? b - val * .25 : b, laag - diep); B[i] = b; }
  const bodem = z => { const u = klem((z - z0) / .25, 0, N - .001), i = u | 0; return meng(B[i], B[i + 1], u - i); }, open = v => meng(z1 + .4, z0 - .3, v);
  /* v = hoe ver gegraven (0 tot 1). Geeft de nieuwe hoogte, hoeveel kale aarde, hoeveel water */
  const snij = (x, z, y, v) => { if (v <= 0 || z < z0 - .8 || z > z1 + .8) return null; const zo = open(v), e = Math.abs(x - as(z) + .05 * ruis3(x * 2.2 + zaad, z * 2.2, 81)), af = zacht(zo - .15, zo + .5, z) * zacht(z1 + .7, z1 - .3, z), bo = bodem(z), wand = bo + Math.max(0, e - wijd) * zij + .03 * ruis3(x * 4, z * 4, 82), hoogte0 = Math.max(0, y - bo), half = wijd + hoogte0 / zij, in_ = zacht(.05, -.02, wand - y) * af, wal = Math.min(.34, .1 + .24 * hoogte0) * zacht(half - .02, half + .22, e) * zacht(half + .85, half + .3, e) * (.75 + .5 * ruis3(x * 1.4, z * 1.4, 83)) * af;
    return { y: Math.min(y, meng(y, wand, af)) + wal, kaal: Math.max(in_, klem(wal * 9)), nat: in_ * zacht(wijd + .07, wijd - .06, e), diep: in_ * klem(y - wand) }; };
  return { snij, bodem, open, as, z0, z1 }; }
