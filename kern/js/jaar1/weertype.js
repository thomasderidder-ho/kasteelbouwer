/* Weer van jaar 1 als één systeem: elk weertype is een rij van dezelfde bouwstenen, niets heeft een eigen effect. PROEF voor de weerpagina (kern/hulp/weer); het spel zelf zet B.weertype niet en ziet er dus uit zoals voorheen.
   Regel voor rust: per weertype beweegt er hoogstens één ding dat opvalt (regen, vlokken, gras in de wind of rook). De rest verandert enkel van kleur, licht of glans.
   sz, t    seizoen (0 = Grastijd) en waar in het seizoen: bepaalt planten, kleren, zon en sneeuw
   moment   het licht, zie licht.js
   aarde    tint van open grond (r, g, b) en hoe sterk; hoe natter, hoe donkerder
   gras     tint over gras en kruiden; barst = korst met barsten; blad = hoeveel gevallen blad er ligt
   nat, bui hoe nat alles is, en hoe hard het nu regent of sneeuwt
   tak      sneeuw op takken en bladeren; kaal = weggetrapte sneeuw rond het vuur
   wind     0 tot 1, voor rook, regen en bomen; golf = hoe ver het gras buigt */
const T = (naam, sz, t, moment, o = {}) => ({ naam, sz, t, moment, aarde: [1, 1, 1, 0], gras: [1, 1, 1], barst: 0, blad: 0, nat: 0, bui: 0, wind: .1, golf: 0, tak: 0, kaal: 0, ...o });
export const WEER = {
  lente: T('Lente', 0, .35, 'wLente', { aarde: [.62, .55, .46, 1], gras: [.92, .82, .66], wind: .12 }),
  hitte: T('Hitte en droogte', 2, .5, 'wHitte', { aarde: [1.02, .98, .92, 1], gras: [1.32, .93, .66], barst: .8, wind: .04 }),
  herfst: T('Herfst', 3, .45, 'wHerfst', { aarde: [.6, .52, .44, 1], gras: [1.02, .8, .6], blad: 1.6, nat: .1, wind: .08 }),
  mist: T('Ochtendmist', 3, .3, 'wMist', { aarde: [.72, .69, .66, 1], gras: [.84, .9, .92], nat: .12, wind: .03 }),
  bui: T('Regen', 5, .35, 'bui5', { aarde: [.8, .76, .72, 1], nat: 1, bui: 1, wind: .32 }),
  nabui: T('Na de bui', 5, .47, 'wNabui', { aarde: [.84, .81, .77, 1], gras: [1.1, 1, .8], nat: .9, wind: .08 }),
  wind: T('Droge wind', 5, .6, 'wWind', { aarde: [.86, .8, .72, 1], gras: [1.3, .92, .66], wind: .6, golf: .8 }),
  sneeuw: T('Sneeuw', 4, .45, 'wSneeuw', { aarde: [.42, .39, .37, 1], gras: [.8, .8, .8], tak: .85, kaal: 1, bui: .75, wind: .1 }) };
/* hetzelfde weer zoals het spel het nu toont: geen eigen licht, geen tint, geen natte grond */
const NU = { lente: null, hitte: null, herfst: null, mist: 'ochtend3', bui: null, nabui: null, wind: null, sneeuw: 'winterpiek' };
export const zoalsNu = n => { const w = WEER[n]; return { ...T(w.naam, w.sz, w.t, NU[n]), nu: true, bui: n === 'bui' || n === 'sneeuw' ? 1 : 0, wind: n === 'bui' || n === 'sneeuw' ? .32 : .1 }; };

/* geleidelijk naar het volgende weertype. Drogen en smelten gaan trager dan nat worden, zoals buiten; in de echte wereld duurt dat uren, hier enkele tellen. sprong = meteen (bij een ander seizoen, achter een overvloeiend beeld) */
const TRAAG = { nat: [2.2, 7], barst: [6, 3], kaal: [5, 5], blad: [6, 6], tak: [5, 5], bui: [2.5, 2.5], wind: [3, 4], golf: [3, 4], aarde: [4, 4], gras: [6, 6] };   // seconden om toe en af te nemen
let nu = null;
export function zachtWeer(doel, dt, sprong) { if (!nu || sprong) return nu = { ...doel, aarde: [...doel.aarde], gras: [...doel.gras] }; nu.naam = doel.naam; nu.moment = doel.moment;
  const naar = (a, b, t) => a + (b - a) * (1 - Math.exp(-dt * 2.2 / t)); for (const k in TRAAG) { const [op, af] = TRAAG[k]; if (Array.isArray(doel[k])) doel[k].forEach((v, i) => { nu[k][i] = naar(nu[k][i], v, op); }); else nu[k] = naar(nu[k], doel[k], doel[k] > nu[k] ? op : af); } return nu; }
