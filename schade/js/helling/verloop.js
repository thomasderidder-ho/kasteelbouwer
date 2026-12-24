/* Proef aardverschuiving: de tijdlijn. In het echt gaat de scheur dagen vooraf open; schuiven duurt bij losse grond seconden, bij klei uren tot dagen (hier versneld).
   Teksten, duur en camera volgen de soort beweging en de maat van de plek. */
import { zacht, klem, meng } from './plek.js';
const SCHUIF = { plaat: ['Schuiven', 'De natte laag komt los en schuift weg over de vastere grond eronder. Dat duurt zes seconden. De zoden drijven mee en breken uit elkaar.'], kom: ['Wegzakken', 'Klei schuift niet weg, ze zakt en kantelt in grote blokken. In het echt duurt dat uren tot dagen. Achter het blok blijft regenwater staan.'], stroom: ['Stromen', 'Losse vulkaangrond houdt niets vast als hij nat is. Hij loopt als dikke pap naar beneden, verder en sneller dan andere grond.'] };
const HERSTEL = { staken: ['Vastzetten', 'Bewoners duwen verse wilgenstaken in de grond en vlechten er takken tussen, van onder naar boven. De staken groeien gewoon verder.', 'De staken zijn uitgelopen tot jonge struiken. In de losse aarde onderaan groeit het gras het hoogst.'], greppel: ['Een greppel', 'Vlechtwerk houdt zo een dikke laag klei niet tegen. Bewoners graven van onder naar boven een greppel, zodat het water weg kan.', 'De greppel houdt de helling droog. Er groeien biezen langs het water, en de treden in de weide blijven te zien.'] };
export function maakVerloop(P) {
  const { S0, SMAX, RIJ, KOP, LEN, EIND } = P, d = P.duur - 6.4, m = P.GAT.r / 9.4, mz = P.GAT.z, T = { val: 10, ligt: 17.5 + d, werk: 22 + d, af: 47 + d, later: 48 + d, einde: 57 + d }, H = HERSTEL[P.herstel], G = SCHUIF[P.vorm];
  const DELEN = [
    { k: 'scheur', cam: [.6, .3, 8.5, P.B, KOP + .9], t: 0, naam: 'Een scheur', tekst: 'Na dagen regen is de grond verzadigd. Bovenaan de steile weide gaat een scheur open. Een kind ziet ze en waarschuwt.' },
    { k: 'val', cam: [.5, .26, 19 * m, 0, mz - .4], t: T.val, naam: G[0], tekst: G[1] },
    { k: 'ligt', cam: [-.35, .34, 18 * m, 0, mz - .2], t: T.ligt, naam: 'Zo blijft het', tekst: 'Een kale plek bovenaan, een tong van aarde en zoden onderaan. Wie het niet zag gebeuren, vindt dit later.' },
    { k: 'werk', cam: [P.GR ? .5 : -.62, P.GR ? .44 : .32, 12 * Math.sqrt(m) * (P.GR ? 1.15 : 1), 0, P.GR ? mz : (RIJ[0] + RIJ.at(-1)) / 2 + .65], t: T.werk, naam: H[0], tekst: H[1] },
    { k: 'later', cam: [-.4, .36, 16 * m, 0, mz - .4], t: T.later + 1, van: T.later, naam: 'Een jaar later', tekst: H[2] }];
  const SPRONG = [[T.werk, 'In het vroege voorjaar'], [T.later, 'Een jaar later']], sluier = t => { const s = SPRONG.find(([u]) => Math.abs(t - u) < 1); return s ? { dicht: 1 - zacht(.35, 1, Math.abs(t - s[0])), tekst: s[1] } : null; };
  /* hoe ver de voet geschoven is (0 tot 1): eerst kruipen, dan versnellen, en uitlopen */
  const uit = t => { const kruip = S0 / SMAX * zacht(-1, 8.5, t), u = klem((t - T.val) / P.duur), v = u < .42 ? u * u / .42 : 1 - (1 - u) ** 2 / .58; return meng(kruip, 1, v); };
  const grondStand = t => ({ nat: 1 - zacht(T.ligt, T.werk, t), uit: uit(t), rij: P.GR ? 0 : klem((t - T.werk - 1) / 24), oud: t < T.later ? 0 : 1, greppel: P.GR ? klem((t - T.werk - 1) / 22) : 0 });
  return { T, DELEN, sluier, uit, grondStand }; }
