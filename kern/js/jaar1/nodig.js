/* Jaar 1: wat een bouwwerk vraagt naast wat er ligt, en in één woord of het nu kan. Leest enkel de regels, verandert niets.
   Enkel balken moeten vooraf gehaald worden: al het andere halen de bouwers zelf terwijl ze bouwen. */
import * as Q from '../../../ronde/js/jaar.js';
export const STOF = { balk: 'Balken', knot: 'Dunne palen', twijg: 'Twijgen', tak: 'Takken', steen: 'Stenen', riet: 'Riet', leem: 'Leem', zeil: 'Zeil', gras: 'Lang gras', stam: 'De omgevallen boom' };
const VOL = ['balk', 'knot', 'twijg', 'leem', 'riet', 'steen', 'gras'];
/* hoeveel balken er dit seizoen nog bij komen */
export const komtBalk = R => R.haal.balk ? Math.round(Q.houtSchatting(R, 'balk', R.haal.balk)) : 0;
/* pot = wat er nog te verdelen valt over de plannen; wie eerst komt, neemt eerst */
export const maakPot = R => ({ balk: Math.floor(Q.ligt(R, 'balk')), knot: Math.floor(Q.ligt(R, 'knot')), twijg: Math.floor(Q.ligt(R, 'twijg')), komt: komtBalk(R) });
/* { stof: [{ naam, heeft, komt, vraag, van, zelf, mist }], kan: { s: ja|deels|nee, t } , handen } voor één plan; neemt uit de pot wat het gebruikt */
export function vraagt(R, p, pot = maakPot(R)) {
  const per = {}, r = Q.raming(R, p); p.delen.forEach((d, i) => { if (d.mat && !p.gezet[i]) per[d.mat] = (per[d.mat] || 0) + 1; });
  const stof = []; let s = 'ja', t = 'Kan nu';
  for (const m of VOL) { if (!per[m]) continue; const er = p.voorraad[m] || 0, vraag = per[m], neem = Math.min(Math.max(0, vraag - er), pot[m] || 0), heeft = Math.min(vraag, er + neem), bron = r.bronnen.find(b => b.mat === m); if (pot[m]) pot[m] -= neem;
    if (m === 'balk') { const komt = Math.min(vraag - heeft, pot.komt); pot.komt -= komt; stof.push({ naam: STOF[m], heeft, komt, vraag, van: 'h-balk' }); if (heeft + komt < vraag) { if (Q.balkErbij(R, p)) { s = 'deels'; t = 'Eén mens haalt balken'; } else { s = 'nee'; t = 'Eerst balken halen'; } } /* wat start, raakt af: te weinig balken betekent nog niet beginnen */ else if (komt && s === 'ja') { s = 'deels'; t = 'Kan dit seizoen'; } }
    else if (r.mist.includes(m)) { stof.push({ naam: STOF[m], heeft, komt: 0, vraag, van: 'verkenners', mist: 'nog niet gevonden' }); s = 'nee'; t = 'Kan nog niet'; }
    else stof.push({ naam: STOF[m], heeft, komt: 0, vraag, zelf: heeft >= vraag ? 'ligt klaar' : `${heeft ? `${heeft} van ${vraag} ${heeft === 1 ? 'ligt' : 'liggen'} er, de rest halen` : 'halen'} ze zelf${bron ? `, ${Math.max(5, Math.round(bron.d / 5) * 5)} m ver` : ''}` }); }
  return { stof, kan: { s, t }, handen: r.handen };
}
