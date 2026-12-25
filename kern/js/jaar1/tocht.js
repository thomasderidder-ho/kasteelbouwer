/* Jaar 1: de verkenners een route of een zone geven. De speler tikt op het land; de lijn volgt het terrein, en vooraf zie je hoe ver ze dit seizoen raken.
   R.tochtPlan = { nu, wijze: 'route', punten: [{x,z}] } | { nu, wijze: 'zone', x, z, r } | { nu, wijze: 'zelf' } | { nu, wijze: 'helpen' }
   De tocht zelf loopt volgens jaar.js (tochtPunten); hier wordt enkel gekozen en getoond. */
import * as Q from '../../../ronde/js/jaar.js';
import { hoogte, NX, NZ, X0, Z0, STAP } from '../../../ronde/js/land.js';
import { route, celVan } from '../../../ronde/js/wegen.js';
const ZIET = { route: 13, zone: 20 }, /* zoals in jaar.js */ VER = Q.VERST - 15, MATEN = [['Klein', 22], ['Gewoon', 32], ['Groot', 45]], NS = 'http://www.w3.org/2000/svg';
const droog = (x, z) => hoogte(x, z) > .5;
/* de hele weg over het terrein: { weg: [[x, z, meter, nummer van het punt]], grens: zoveel meter halen ze, haalt: 0..1, tot: aantal punten } */
export function schat(R, p) {
  const P = Q.tochtPunten(R, p), { haalt, nacht } = Q.tochtSchatting(R, p), ZICHT = ZIET[p.wijze] ?? 20, weg = [[R.vuur.x, R.vuur.z, 0, 0]]; let m = 0, heen = 0, van = R.vuur;
  P.forEach((q, i) => { for (const [x, z] of route(R.net, van.x, van.z, q.x, q.z).slice(1)) { const o = weg.at(-1), d = Math.hypot(x - o[0], z - o[1]); if (!d) continue; m += d; weg.push([x, z, m, i + 1]); } if (!i) heen = m; van = q; });
  const grens = haalt >= 1 ? Infinity : p.wijze === 'zone' ? heen + haalt * (m - heen) : haalt * m, binnen = weg.filter(q => q[2] <= grens), raakt = binnen.at(-1), C = new Set(); let nieuw = 0;
  for (const [x, z] of binnen.filter((_, i) => i % 3 === 0)) for (let a = -ZICHT; a <= ZICHT; a += STAP) for (let b = -ZICHT; b <= ZICHT; b += STAP) { if (a * a + b * b > ZICHT * ZICHT || !droog(x + a, z + b)) continue; const k = celVan(x + a, z + b); if (C.has(k)) continue; C.add(k); if (!R.zicht[k]) nieuw++; }
  return { weg, nacht, meter: Math.round(m / 10) * 10, haalt, grens, tot: haalt >= 1 ? P.length : Math.max(0, raakt[3] - 1), nieuw: C.size ? nieuw / C.size : 0 };
}
const DEEL = f => f < .12 ? 'Bijna alles daar kennen we al.' : f < .4 ? 'Een deel is nieuw land.' : f < .7 ? 'Ongeveer de helft is nieuw land.' : 'Het meeste is nieuw land.';
export function maakTocht({ R: haal, beeld, ververs, open, sluit }) {
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'tocht'); svg.setAttribute('aria-hidden', 'true'); document.body.append(svg); const lijn = k => { const e = document.createElementNS(NS, 'path'); e.setAttribute('class', k); return svg.appendChild(e); }, band = lijn('band'), rest = lijn('rest'), weg = lijn('weg'), vlak = lijn('vlak'), nrs = document.createElement('div'); nrs.className = 'tocht-nrs'; document.body.append(nrs);
  let bezig = false, D = null, S = null, fout = '', maat = 32; const plan = () => { const R = haal(); return R?.tochtPlan?.nu === R?.nu ? R.tochtPlan : null; };
  const reken = () => { S = D && Q.tochtPunten(haal(), D).length ? schat(haal(), D) : null; };
  function zet(p) { D = p; fout = ''; reken(); }
  const T = {
    get bezig() { return bezig; }, get plan() { return plan(); },
    start(wijze) { const R = haal(), p = plan(); bezig = true; zet(p?.wijze === wijze ? structuredClone(p) : wijze === 'route' ? { nu: R.nu, wijze, punten: [] } : { nu: R.nu, wijze }); open(); },
    kies(wijze) { const R = haal(); R.tochtPlan = { nu: R.nu, wijze }; R.tocht = null; Q.zetMeehelp(R, wijze === 'helpen'); ververs(); },
    tik(g) { const R = haal(); fout = Math.hypot(g.x - R.kamp.x, g.z - R.kamp.z) > VER ? 'Dat is te ver. Kies een plek dichter bij het kamp.' : !droog(g.x, g.z) ? 'Dat is water. Kies een plek op het land.' : D.wijze === 'route' && D.punten.length > 7 ? 'Acht punten is genoeg voor één seizoen.' : ''; if (!fout) { if (D.wijze === 'route') D.punten.push({ x: g.x, z: g.z }); else D = { ...D, x: g.x, z: g.z, r: maat }; reken(); } ververs(); },
    klaar() { const R = haal(); R.tochtPlan = D; R.tocht = null; Q.zetMeehelp(R, false); bezig = false; sluit(); },
    stop() { bezig = false; sluit(); },
    /* wat het paneel onderaan toont terwijl je kiest (zie plaatsen in bord.js) */
    stand() { const r = D.wijze === 'route', wissel = w => () => { zet({ nu: haal().nu, wijze: w, ...(w === 'route' ? { punten: [] } : {}) }); ververs(); }, keuzes = [[{ naam: 'Route', aan: r, doe: wissel('route') }, { naam: 'Zone', aan: !r, doe: wissel('zone') }]]; if (r) { if (D.punten.length) keuzes[0].push({ naam: 'Laatste punt weg', doe: () => { D.punten.pop(); fout = ''; reken(); ververs(); } }); } else keuzes.push(MATEN.map(([naam, m]) => ({ naam, aan: m === maat, doe: () => { maat = m; if (D.r) { D.r = m; reken(); } ververs(); } })));
      return { naam: 'De verkenners', kop: fout ? 'Dat kan niet' : r ? 'Een route: veel land, vlug bekeken' : 'Een zone: weinig land, goed bekeken', kan: !!S, wacht: fout || (S ? '' : r ? 'Tik op het land. Elke tik is een punt op hun weg.' : 'Tik op het land waar ze moeten zoeken.'), reden: S ? T.zin(S) : '', keuzes, draai: false, telt: false, knop: 'Zo gaan ze', plekken: [] }; },
    zin(S, p = D) { return `${S.haalt >= 1 ? `Ze raken helemaal rond, ${S.meter} m ver.` : p.wijze === 'route' ? S.tot ? `Ze raken tot voorbij punt ${S.tot}. Dan moeten ze terug.` : 'Dit is te ver voor één seizoen. Ze keren om voor het eerste punt.' : `Ze kunnen ongeveer ${S.haalt > .8 ? 'het grootste deel' : S.haalt > .55 ? 'twee derde' : S.haalt > .4 ? 'de helft' : 'een stukje'} uitkammen.`} ${S.nacht ? 'Ze slapen een nacht buiten en komen volgend seizoen terug. ' : ''}${DEEL(S.nieuw)}`; },
    kort() { return !plan() && haal()?.buiten ? 'op weg naar huis' : { route: 'route', zone: 'zone', helpen: 'helpen mee', zelf: 'kiezen zelf' }[plan()?.wijze] ?? 'geregeld'; },
    tekst() { const p = plan(); return !p ? haal()?.buiten ? 'Komen naar huis' : 'Kies nog' : p.wijze === 'helpen' ? 'Helpen mee' : p.wijze === 'zelf' ? 'Kiezen zelf' : p.wijze === 'route' ? 'Volgen route' : 'Zoeken in zone'; },
    schatting() { const p = plan(); return p && Q.tochtPunten(haal(), p).length ? T.zin(schat(haal(), p), p) : ''; },
    stap(R) { const p = plan();
      const d = bezig ? D : R.fase === 'plannen' && p?.wijze !== 'helpen' ? p : null, wil = d && (bezig || document.body.classList.contains('wb-verkent')); svg.style.display = nrs.style.display = wil ? '' : 'none'; if (!wil) { return; } if (!bezig && T.van !== p) { T.van = p; T.S = Q.tochtPunten(R, p).length ? schat(R, p) : null; } teken(R, d, bezig ? S : T.S); } };
  function teken(R, d, S) { const px = ([x, z]) => { const s = beeld.scherm(x, hoogte(x, z) + .3, z); return s.voor ? s : null; }, pad = L => { let u = '', los = true; for (const q of L) { const s = px(q); if (!s) { los = true; continue; } u += `${los ? 'M' : 'L'}${s.x.toFixed(1)} ${s.y.toFixed(1)}`; los = false; } return u; };
    const W = S ? S.weg.filter((q, i) => i % 2 === 0 || i === S.weg.length - 1) : [], ja = W.filter(q => q[2] <= S.grens), nee = W.slice(Math.max(0, ja.length - 1)), m = px([R.kamp.x, R.kamp.z]); band.setAttribute('d', d.wijze === 'route' ? pad(ja) : ''); band.style.strokeWidth = Math.min(160, m ? innerHeight * .62 / m.d * 26 : 0); weg.setAttribute('d', pad(ja)); rest.setAttribute('d', pad(nee));
    vlak.setAttribute('d', d.wijze === 'zone' && d.r ? pad(Array.from({ length: 41 }, (_, i) => [d.x + Math.sin(i * .15708) * d.r, d.z + Math.cos(i * .15708) * d.r])) + 'Z' : '');
    const P = d.wijze === 'route' ? d.punten : []; while (nrs.children.length > P.length) nrs.lastChild.remove(); P.forEach((q, i) => { const e = nrs.children[i] ?? nrs.appendChild(document.createElement('b')), s = px([q.x, q.z]); e.textContent = i + 1; e.className = S && i >= S.tot ? 'ver' : ''; e.style.display = s ? '' : 'none'; if (s) e.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) translate(-50%,-50%)`; }); }
  return T;
}
