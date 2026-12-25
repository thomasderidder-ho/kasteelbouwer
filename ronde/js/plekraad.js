// Voorstellen die enkel op deze plek zinvol zijn: een steile rand, wind, zand, water ver weg, een hut onder een helling.
// plekRaad(R) geeft [{ soort of naar, zin, waarom, x, z }], het nuttigste eerst, hoogstens MAX. waarom = wat je op die plek ook echt kan zien.
// De regels kijken naar het land en naar wat de speler zelf plaatste. Een ander eiland of een andere plek geeft dus andere voorstellen.
import * as Q from './jaar.js';
import { hoogte, helling, BRONNEN } from './land.js';
import { midden } from './kamp.js';
import { route, lengte } from './wegen.js';
import { aard } from './aard.js';
import { staatNat } from './elementen.js';

export const MAX = 2;
const af = (R, s) => R.plannen.filter(p => p.soort === s && p.klaar != null && !p.vernield), er = (R, s) => R.plannen.some(p => p.soort === s && !p.vernield);
const rond5 = m => Math.round(m / 5) * 5, boven = (x, z, r) => { let h = -9, b = null; for (let i = 0; i < 12; i++) { const X = x + Math.sin(i * .524) * r, Z = z + Math.cos(i * .524) * r, k = hoogte(X, Z) - hoogte(x, z); if (k > h) { h = k; b = { x: X, z: Z }; } } return { h, ...b }; };

export function plekRaad(R) {
  const l = [], zet = (w, soort, zin, waarom, p) => Q.kanSoort(R, soort) && !er(R, soort) && l.push({ w, soort, zin, waarom, x: p.x, z: p.z });
  const kuil = af(R, 'kuil')[0], A = aard(R);
  if (R.nu === 3) zet(5, 'akker', 'Zaai het zaad op een akker.', 'Zaai nu, dan hebben we volgend jaar graan. Anders eten we het zaad op.', R.kamp); // enkel in dit seizoen, en makkelijk te vergeten
  if (kuil) { const s = helling(kuil.vorm.x, kuil.vorm.z).s; if (s > .1) zet(3 + s, 'trap', 'Maak een stenen trap naar de waterkuil.', 'De kuil ligt op een helling. De rand is steil en nat.', kuil.vorm); }
  const bron = Q.waterBron(R), ver = Q.waterDragers(bron.d) > 1; // is het water dicht genoeg, dan volstaat een waterplaats en raden we geen kuil aan
  if (!er(R, 'kuil') && R.nu < 4 && ver) { const g = R.natteGrond; if (g) zet(4, 'kuil', 'Graaf een waterkuil waar de grond nat is.', 'De kinderen vonden daar natte grond. Het water zit er niet diep. Graven gaat er dubbel zo snel.', g); else zet(2.5, 'kuil', 'Graaf een waterkuil dicht bij het kamp.', `Het water is ${rond5(bron.d)} meter ver. Iemand loopt elke dag heen en weer.`, R.kamp); }
  if (!er(R, 'kuil') && !ver && R.nu < 4 && R.handen?.posten.some(p => p.rol === 'water')) zet(3.4, 'oever', `Maak een waterplaats aan ${BRONNEN[2].naam}.`, 'Er is al water bij het kamp. Met een stevige rand hoeft niemand elke dag water te halen.', bron);
  if (A.wind && R.nu > 0) zet(3.2, 'muur', 'Bouw een muurtje tegen de wind.', 'Hier hoog boven de zee waait het altijd. Het hout is er sneller op.', R.kamp);
  if (R.nu >= 3) for (const p of staatNat(R)) { const [x, z] = midden(p), b = boven(x, z, 9), wat = p.soort === 'hut' ? 'de hut' : 'het zeil'; zet(3 + Math.max(0, b.h) * .2, 'geul', `Graaf een geul boven ${wat}.`, `Het regenwater loopt van de helling naar ${wat}.`, b); break; }
  if (R.nu === 3 && af(R, 'hut').length + R.plannen.filter(p => p.soort === 'hut' && p.klaar == null).length > 1 && Q.ligt(R, 'balk') < 13 && !R.haal.balk) { const b = Q.houtbron(R, 'balk'), m = lengte(route(R.net, b.x, b.z, R.vuur.x, R.vuur.z)); if (m > 90) l.push({ w: 2.2, naar: 'h-balk', zin: 'Haal de balken een seizoen eerder.', waarom: `De grote bomen staan ${rond5(m)} meter ver. De ezel doet er lang over.`, x: b.x, z: b.z }); }
  if (R.nu >= 3) for (const p of af(R, 'weide')) { const [x, z] = midden(p), b = boven(x, z, 12); if (A.wind || b.h < .4) zet(1.8, 'stal', 'Zet een stal in de weide.', A.wind ? 'De weide ligt vol in de wind. De geiten hebben het koud.' : 'De weide ligt open. De geiten kunnen nergens schuilen.', { x, z }); }
  if (R.nu === 5) (R.zorgen || Q.zorgenVan(R)).forEach((z, g) => { // straks kiezen de gezinnen: wat kan je hier nog verbeteren voor wie liever verhuist?
    const k = { water: er(R, 'kuil') ? 'trap' : ver ? 'kuil' : 'oever', wind: 'muur', droog: 'geul' }[z]; if (!k || Q.past(R, 'kamp', z) > 1) return; const p = (af(R, 'kuil')[0] && k === 'trap' ? af(R, 'kuil')[0].vorm : k === 'kuil' ? R.natteGrond || R.kamp : k === 'oever' ? bron : R.kamp);
    zet(4 - g * .1, k, { kuil: 'Graaf een waterkuil.', oever: `Maak een waterplaats aan ${BRONNEN[2].naam}.`, trap: 'Maak een trap in de waterkuil.', muur: 'Bouw een muurtje tegen de wind.', geul: 'Graaf een geul rond het kamp.' }[k], `${Q.GEZINNEN[g].naam} twijfelen of ze hier willen blijven. ${{ water: 'In de zomer was er te weinig water.', wind: 'De wind waaide hier hard.', droog: 'In de winter was alles nat.' }[z]}`, p);
  });
  return l.sort((a, b) => b.w - a.w).filter((q, i) => !q.soort || l.findIndex(o => o.soort === q.soort) === i).slice(0, MAX).map(({ w, ...q }) => q);
}
