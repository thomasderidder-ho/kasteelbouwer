/* Jaar 1: één raad van een bewoner tijdens het plannen: wat nu het nuttigst is, waarom, en hoe het met het materiaal staat.
   Dit is geen melding: het staat stil bovenaan de werklijst en verandert mee met wat je kiest. De raad zelf komt uit tips() in ronde/js/woorden.js. */
import { mensen } from '../../../ronde/js/welzijn.js';
import * as Q from '../../../ronde/js/jaar.js';
import { tips, planken, seizoenen } from '../../../ronde/js/woorden.js';
import { SOORTEN } from '../../../ronde/js/kamp.js';
import { BRONNEN } from '../../../ronde/js/land.js';
import { grootsteZorg } from '../../../ronde/js/noodzaak.js';
import { maakPot } from './nodig.js';
const RANG = { nood: 0, voorbereiding: 1, kans: 2, rust: 3 };
/* hoe het met het materiaal staat, in één zin */
export function materiaal(R) {
  const n = Q.houtNodig(R).balk, pot = maakPot(R), er = pot.balk + pot.komt, hutten = R.plannen.filter(p => p.soort === 'hut' && !p.vernield).length;
  if (n > er) return { goed: false, zin: `Je plannen vragen ${n} balken. ${pot.balk ? `Er liggen er ${pot.balk}` : 'Er liggen er nog geen'}${pot.komt ? `, en er komen er ${pot.komt} bij` : ''}. Laat er eerst meer halen.` };
  if (n) return { goed: true, zin: `Je hebt genoeg balken voor wat je koos. De rest halen de bouwers zelf.` };
  if (R.nu >= 2 && hutten < 4) return { goed: pot.balk >= 13, zin: pot.balk >= 13 ? `Er liggen ${pot.balk} balken: genoeg voor ${pot.balk >= 26 ? Math.floor(pot.balk / 13) + ' hutten' : 'één hut'}.` : `Een hut vraagt 13 balken. ${pot.balk ? `Er liggen er ${pot.balk}` : 'Er liggen er nog geen'}${pot.komt ? `, en er komen er ${pot.komt} bij` : ''}.${R.nu === 2 ? ' Hutten bouwen kan pas volgend seizoen.' : ''}` };
  return { goed: true, zin: 'Je hoeft nu niets vooraf te halen. De bouwers halen zelf wat ze nodig hebben.' };
}
export function raad(R) {
  const vrij = Q.ploegVrij(R), L = tips(R).filter(t => t.wat && !(t.wat === 'eten' && t.soort === 'nood' && R.eten + Q.opbrengst(R) - 1 >= 1.5)), Z = grootsteZorg(R), eerst = t => Z && (t.wat === Z.soort || t.wat === Z.naar || t.wat === 'hout' && Z.naar === (/balk/i.test(t.zin) ? 'h-balk' : 'h-brand')) ? -1 : RANG[t.soort], t = L.sort((a, b) => eerst(a) - eerst(b))[0];
  if (!t || vrij < 1 && t.soort !== 'nood') return { wie: 'De oudste', zin: vrij < 1 ? 'Iedereen heeft werk. We kunnen beginnen.' : 'We hebben alles wat we nu nodig hebben.', waarom: '' };
  const eten = t.wat === 'eten', S = SOORTEN[t.wat], k = eten ? 'eten' : t.wat === 'hout' ? /balk/i.test(t.zin) ? 'h-balk' : 'h-brand' : t.wat === 'verkenners' ? 'verkenners' : null;
  return { wie: Q.GEZINNEN[Math.max(0, t.gezin)].een, zin: t.zin, waarom: eten && t.soort === 'nood' ? `We hebben nog eten voor ${R.eten < .25 ? 'heel kort' : seizoenen(R.eten)}.` : t.stappen[0], knop: k ? 'Toon dit werk' : S.op ? 'Doen' : S.gebaar === 'direct' ? 'Doen' : 'Kies een plek', naar: k, soort: k ? null : t.wat, op: !!S?.op };
}
/* Waar komen we tekort? Vijf regels die altijd op dezelfde plaats staan. s: goed | let | tekort; naar = werk om te openen, soort = iets om te bouwen, plek = om naar te kijken */
export function stand(R) {
  const B = f => R.plannen.reduce((s, p) => s + (p.vernield || !f(p) ? 0 : SOORTEN[p.soort].bedden || 0), 0), nu = B(p => p.klaar != null), komt = B(p => p.klaar == null && p.ploeg > 0), hut = B(p => p.soort === 'hut' && p.klaar != null), hutKomt = B(p => p.soort === 'hut' && p.klaar == null && p.ploeg > 0), M = mensen(R), plaats = Math.min(M, nu), droog = Math.min(M, hut), winter = R.nu >= 3;
  const mist = M - (winter ? droog + hutKomt : plaats + komt), n = Math.ceil(mist / 3), kan = winter ? 'hut' : 'afdak', wacht = R.plannen.filter(p => p.soort === kan && p.klaar == null && !p.vernield && !p.ploeg).length, slapen = { k: 'slapen', naam: 'Slapen', s: mist <= 0 ? 'goed' : winter ? 'tekort' : 'let',
    t: `${plaats} van de ${M} hebben een slaapplaats${komt && plaats < M ? `, ${Math.min(komt, M - plaats)} erbij dit seizoen` : ''}. Echt droog in een hut: ${droog}.${mist > 0 ? wacht ? ` Je koos al ${wacht === 1 ? `een ${winter ? 'hut' : 'zeil'}` : `${wacht} ${winter ? 'hutten' : 'zeilen'}`} extra, maar daar werkt nog niemand.` : ` Er ${n > 1 ? 'zijn' : 'is'} nog ${n} ${winter ? n > 1 ? 'hutten' : 'hut' : n > 1 ? 'slaapzeilen' : 'slaapzeil'} nodig.` : winter ? '' : ' Droog slapen is pas nodig vanaf de winter.'}`, kort: `${plaats} van ${M}`, soort: mist > 0 && !wacht && Q.kanSoort(R, kan) ? kan : null, naar: wacht ? 'p' + R.plannen.find(p => p.soort === kan && p.klaar == null && !p.vernield && !p.ploeg).id : null };
  const op = Q.nogErbij(R), na = R.eten + op - (1 - R.t), eten = { k: 'eten', naam: 'Eten', s: na < 1 ? 'tekort' : na < 2 ? 'let' : 'goed', t: `Genoeg voor ${R.eten < .25 ? 'heel kort' : seizoenen(R.eten)}. ${R.eters ? `Er komt ${planken(op)} bij.` : 'Niemand zoekt eten.'}`, kort: seizoenen(R.eten), naar: 'eten' };
  const w = R.bron ?? Q.waterBron(R), h = R.handen.posten.find(p => p.rol === 'water')?.n || 0, laag = w.id === 'kuil' && Q.kuilPeil(R) < .4, water = { k: 'water', naam: 'Water', s: h > 1 || laag ? 'let' : 'goed', t: `Uit ${w.id === 'kuil' ? 'de waterkuil' : w.naam ?? BRONNEN[2].naam}, ${Math.max(5, Math.round(w.d / 5) * 5)} m ver. ${laag ? 'De kuil is bijna leeg.' : h ? `Elke dag ${h === 1 ? 'haalt één mens' : `halen ${h} mensen`} water.` : 'Dichtbij: niemand verliest er tijd mee.'}`, kort: laag ? 'kuil bijna leeg' : h > 1 ? `ver, ${h} mensen halen` : `${Math.max(5, Math.round(w.d / 5) * 5)} m ver`, plek: w };
  const brandt = Q.brandt(R, R.sz), er = R.hout + (R.haal.brand ? Q.houtSchatting(R, 'brand', R.haal.brand) : 0), brand = { k: 'brand', naam: 'Brandhout', s: er < brandt ? 'tekort' : er < brandt + Q.brandt(R, R.sz + 1) ? 'let' : 'goed', t: er < brandt ? 'Te weinig voor dit seizoen.' : er < brandt + Q.brandt(R, R.sz + 1) ? 'Genoeg voor dit seizoen, nog niet voor het volgende.' : 'Genoeg voor dit seizoen en het volgende.', naar: R.over?.brand ? null : 'h-brand' }; if (R.over?.brand) { brand.t = `${Q.GEZINNEN[R.wie[R.over.brand.wie].gezin].een} zorgt voor het vuur. ${brand.t}`; if (brand.s === 'tekort') brand.s = 'let'; } // overgenomen: er is niets meer om naartoe te gaan
  const m = materiaal(R); return [slapen, eten, water, brand, { k: 'mat', naam: 'Materiaal', s: m.goed ? 'goed' : R.nu < 3 && !Q.houtNodig(R).balk ? 'let' : 'tekort', t: m.zin, kort: m.goed ? '' : 'te weinig balken', naar: 'h-balk' }];
}
