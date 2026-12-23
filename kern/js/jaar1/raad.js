/* Jaar 1: één raad van een bewoner tijdens het plannen: wat nu het nuttigst is, waarom, en hoe het met het materiaal staat.
   Dit is geen melding: het staat stil bovenaan de werklijst en verandert mee met wat je kiest. De raad zelf komt uit tips() in ronde/js/woorden.js. */
import * as Q from '../../../ronde/js/jaar.js';
import { tips, zorg } from '../../../ronde/js/woorden.js';
import { SOORTEN } from '../../../ronde/js/kamp.js';
import { maakPot } from './nodig.js';
const RANG = { nood: 0, voorbereiding: 1, kans: 2, rust: 3 }, half = n => (Math.round(n * 2) / 2).toString().replace('.', ',');
/* hoe het met het materiaal staat, in één zin */
export function materiaal(R) {
  const n = Q.houtNodig(R).balk, pot = maakPot(R), er = pot.balk + pot.komt, hutten = R.plannen.filter(p => p.soort === 'hut' && !p.vernield).length;
  if (n > er) return { goed: false, zin: `Je plannen vragen ${n} balken. ${pot.balk ? `Er liggen er ${pot.balk}` : 'Er liggen er nog geen'}${pot.komt ? `, en er komen er ${pot.komt} bij` : ''}. Laat er eerst meer halen.` };
  if (n) return { goed: true, zin: `Je hebt genoeg balken voor wat je koos. De rest halen de bouwers zelf.` };
  if (R.nu >= 2 && hutten < 4) return { goed: pot.balk >= 13, zin: pot.balk >= 13 ? `Er liggen ${pot.balk} balken: genoeg voor ${pot.balk >= 26 ? Math.floor(pot.balk / 13) + ' hutten' : 'één hut'}.` : `Een hut vraagt 13 balken. ${pot.balk ? `Er liggen er ${pot.balk}` : 'Er liggen er nog geen'}${pot.komt ? `, en er komen er ${pot.komt} bij` : ''}.${R.nu === 2 ? ' Hutten bouwen kan pas volgend seizoen.' : ''}` };
  return { goed: true, zin: 'Je hoeft nu niets vooraf te halen. De bouwers halen zelf wat ze nodig hebben.' };
}
export function raad(R) {
  const vrij = Q.ploegVrij(R), L = tips(R).filter(t => t.wat && !(t.wat === 'eten' && t.soort === 'nood' && R.eten + Q.opbrengst(R) - 1 >= 1.5)).sort((a, b) => RANG[a.soort] - RANG[b.soort]), t = L[0], m = materiaal(R);
  if (!t || vrij < 1 && t.soort !== 'nood') return { wie: 'De oudste', zin: vrij < 1 ? 'Iedereen heeft werk. We kunnen beginnen.' : 'We hebben alles wat we nu nodig hebben.', waarom: '', materiaal: m };
  const eten = t.wat === 'eten', S = SOORTEN[t.wat], k = eten ? 'eten' : t.wat === 'hout' ? /balk/i.test(t.zin) ? 'h-balk' : 'h-brand' : t.wat === 'verkenners' ? 'verkenners' : null;
  return { wie: Q.GEZINNEN[Math.max(0, t.gezin)].een, zin: t.zin, waarom: eten && t.soort === 'nood' ? `We hebben nog ${half(R.eten)} planken eten. Elk seizoen eten we er één op.` : t.stappen[0], materiaal: m, knop: k ? 'Toon dit werk' : S.op ? 'Doen' : S.gebaar === 'direct' ? 'Doen' : 'Kies een plek', naar: k, soort: k ? null : t.wat, op: !!S?.op };
}
export { zorg };
