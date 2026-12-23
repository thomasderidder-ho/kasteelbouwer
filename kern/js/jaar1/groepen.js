/* Jaar 1: de twaalf mensen in drie groepen, en wat dit seizoen echt nodig is. Zuivere regels, zonder scherm.
   VOORLOPIG: zodra ronde/js/jaar.js zelf groepen(R), verschuif(R, van, naar) of nodigNu(R) heeft, nemen die het over.
   werkers: bouwen, en balken, palen en twijgen halen.  verzamelaars: eten, brandhout, water en geiten.  verkenners: het land in, of meehelpen. */
import * as Q from '../../../ronde/js/jaar.js';
import { maakPot } from './nodig.js';
export const VERZAMELAARS = 4, DAGWERK = ['water', 'geit', 'sprokkel']; // dagwerk van de verzamelaars: de rollen in R.handen.posten
const VERZ = ['eten', 'h-brand'];
export const groepVan = k => k === 'verkenners' ? 'verkenners' : VERZ.includes(k) ? 'verzamelaars' : 'werkers';
export const helpen = R => R.tochtPlan?.nu === R.nu && R.tochtPlan.wijze === 'helpen';
const bezigV = R => R.eters + R.haal.brand + R.handen.posten.reduce((s, p) => s + (DAGWERK.includes(p.rol) ? p.n : 0), 0);
export function groepen(R) {
  if (Q.groepen) return Q.groepen(R); const uit = R.tocht?.helpt === 2 ? 0 : 2, n = Math.max(R.groepN ?? VERZAMELAARS, bezigV(R)), v = n - bezigV(R);
  return { werkers: { n: 12 - uit - n, vrij: Math.max(0, Q.ploegVrij(R) - v) }, verzamelaars: { n, vrij: Math.min(v, Math.max(0, Q.ploegVrij(R))) }, verkenners: { n: 2, doet: R.tochtPlan?.nu === R.nu ? R.tochtPlan.wijze === 'helpen' ? 'helpen' : 'verkennen' : null } };
}
export function verschuif(R, van, naar) { if (Q.verschuif) return Q.verschuif(R, van, naar); if (groepen(R)[van].vrij < 1) return false; R.groepN = groepen(R).verzamelaars.n + (naar === 'verzamelaars' ? 1 : -1); return true; }
/* een nieuw plan neemt vanzelf mensen: nooit meer dan er werkers vrij zijn */
export function bewaak(R) { if (Q.groepen || R.fase !== 'plannen') return; let te = R.groepN == null && bezigV(R) >= VERZAMELAARS ? 0 : Math.max(R.groepN ?? VERZAMELAARS, bezigV(R)) - bezigV(R) - Q.ploegVrij(R); for (const p of Q.open(R).reverse()) while (te > 0 && p.ploeg > 0) { p.ploeg--; te--; } }

/* Wat dit seizoen nodig is: [{ id, groep, naam, gevolg, hoe, klaar, naar | soort }]. gevolg = wat er gebeurt als je het laat liggen. Al de rest is vrije keuze. */
export function nodigNu(R) {
  if (Q.nodigNu) return Q.nodigNu(R); const l = [], S = s => R.plannen.filter(p => p.soort === s && !p.vernield), werkt = s => S(s).filter(p => p.klaar != null || p.ploeg > 0 && (Q.belofte?.(R, p).ok ?? true)).length, zet = (id, groep, naam, gevolg, klaar, hoe, doe) => l.push({ id, groep, naam, gevolg, klaar, hoe, ...doe });
  if (R.nu === 0 && !Q.heeft(R, 'weide')) { const p = S('weide')[0]; zet('weide', 'werkers', 'Een geitenweide', 'Anders moet er elke dag iemand de geiten vasthouden.', !!p?.ploeg && (Q.belofte?.(R, p).ok ?? true), p ? `${p.ploeg || 'Geen'} ${p.ploeg === 1 ? 'mens werkt' : 'mensen werken'} eraan.` : '', p ? { naar: 'p' + p.id } : { soort: 'weide' }); }
  if (R.nu === 3 || R.nu === 4) { const hut = werkt('hut'), wil = R.nu === 3 ? 2 : 4, zonder = S('hut').find(p => p.klaar == null && !(p.ploeg && (Q.belofte?.(R, p).ok ?? true))); zet('slapen', 'werkers', R.nu === 3 ? 'Twee hutten' : 'Vier hutten', 'Wie geen hut heeft, wordt nat in de winter. Dan zijn er elke dag mensen bezig met kleren drogen.', hut >= wil || Q.aantal(R, 'hut') * 3 + Q.aantal(R, 'haard') * 2 >= 12, `Nu ${S('hut').filter(p => p.klaar != null).length} klaar en ${S('hut').filter(p => p.klaar == null && p.ploeg > 0).length} in aanbouw.`, zonder ? { naar: 'p' + zonder.id } : { soort: 'hut' }); }
  { const pot = maakPot(R), er = pot.balk + pot.komt, vraag = R.nu === 2 ? Math.max(13, Q.houtNodig(R).balk) : Q.houtNodig(R).balk; if (vraag && (R.nu >= 2) && pot.balk < vraag) zet('balk', 'werkers', 'Balken halen', R.nu === 2 ? 'Zonder balken kunnen we volgend seizoen geen hut bouwen.' : 'Zonder balken ligt het werk aan de hut stil.', er >= vraag, `Er liggen er ${pot.balk}${pot.komt ? `, er komen er ${pot.komt} bij` : ''}. We hebben er ${vraag} nodig.`, { naar: 'h-balk' }); }
  { const op = Q.opbrengst(R), na = R.eten + op - 1; if (R.eten < 2) zet('eten', 'verzamelaars', 'Eten zoeken', 'Anders raakt het eten op. Wie honger heeft, werkt trager.', na >= 1, `We houden ongeveer ${na < .3 ? 'niets' : na < .8 ? 'een halve plank' : na < 1.4 ? 'één plank' : `${Math.round(na)} planken`} over.`, { naar: 'eten' }); }
  { const w = Q.brandt(R, R.sz) + (R.nu === 3 ? Q.brandt(R, R.sz + 1) : 0), er = R.hout + (R.haal.brand ? Q.houtSchatting(R, 'brand', R.haal.brand) : 0), kliev = S('klieven').some(p => p.klaar == null && p.ploeg > 0); if (R.hout < w && !(R.nu === 5 && R.hout >= w)) zet('brand', 'verzamelaars', 'Brandhout halen', R.nu === 3 ? 'De winter vraagt dubbel zoveel hout. Zonder voorraad zijn er elke dag twee mensen naar hout op zoek.' : 'Anders moet er elke dag iemand hout zoeken.', er >= w * .95 || kliev, kliev ? 'De omgevallen boom geeft genoeg.' : er >= w * .95 ? 'Genoeg gepland.' : er < .1 ? 'Er is geen brandhout meer.' : er < w * .4 ? 'Er is nog maar een beetje.' : er < w * .7 ? 'We hebben ongeveer de helft van wat nodig is.' : 'We hebben bijna genoeg.', { naar: 'h-brand' }); }
  return l;
}
