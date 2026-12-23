/* Jaar 1: de verkenners een route of een zone geven. De speler tikt op het land; de lijn volgt het terrein, en vooraf zie je hoe ver ze dit seizoen raken.
   R.tochtPlan = { nu, wijze: 'route', punten: [{x,z}] } | { nu, wijze: 'zone', x, z, r } | { nu, wijze: 'zelf' } | { nu, wijze: 'helpen' }
   Tijdens het seizoen krijgen ze hun punten één voor één (stap). VOORLOPIG: heeft jaar.js zelf een tochtPlan, dan valt dat deel hier weg. */
import * as Q from '../../../ronde/js/jaar.js';
import { hoogte, NX, NZ, X0, Z0, STAP } from '../../../ronde/js/land.js';
import { route, snelheid, celVan } from '../../../ronde/js/wegen.js';
const TIJD = Q.SEIZOEN * .6, ZICHT = 23, VER = 135, MATEN = [['Klein', 22], ['Gewoon', 32], ['Groot', 45]], NS = 'http://www.w3.org/2000/svg';
const droog = (x, z) => hoogte(x, z) > .5;
/* een zone uitkammen: heen en weer, in stroken die elkaar net raken */
const banen = (V, z) => { const P = [], n = Math.max(1, Math.round(z.r * 2 / 22)), a = Math.atan2(z.x - V.x, z.z - V.z), c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < n; i++) { const v = (i + .5) / n * 2 * z.r - z.r, h = Math.sqrt(Math.max(0, z.r * z.r - v * v)) * .85; for (const k of i % 2 ? [1, -1] : [-1, 1]) { const x = z.x + k * h * c + v * s, y = z.z - k * h * s + v * c; if (droog(x, y)) P.push({ x, z: y }); } } return P; };
export const puntenVan = (R, p) => p.wijze === 'route' ? p.punten : p.wijze === 'zone' ? banen(R.vuur, p) : [];
/* de hele weg over het terrein, met de tijd erbij: { weg: [[x, z, seconden, nummer van het punt]], meter, haalt: 0..1, tot: aantal punten } */
export function schat(R, p) {
  const P = puntenVan(R, p), weg = [[R.vuur.x, R.vuur.z, 0, 0]]; let t = 0, m = 0, van = R.vuur;
  P.forEach((q, i) => { for (const [x, z] of route(R.net, van.x, van.z, q.x, q.z).slice(1)) { const o = weg.at(-1), d = Math.hypot(x - o[0], z - o[1]); if (!d) continue; m += d; t += d / snelheid(R.net, celVan(o[0], o[1]), Math.abs(hoogte(x, z) - hoogte(o[0], o[1])) / d, false, R.sz === 4); weg.push([x, z, t, i + 1]); } van = q; });
  const binnen = weg.filter(q => q[2] <= TIJD), raakt = binnen.at(-1), C = new Set(); let nieuw = 0;
  for (const [x, z] of binnen.filter((_, i) => i % 3 === 0)) for (let a = -ZICHT; a <= ZICHT; a += STAP) for (let b = -ZICHT; b <= ZICHT; b += STAP) { if (a * a + b * b > ZICHT * ZICHT || !droog(x + a, z + b)) continue; const k = celVan(x + a, z + b); if (C.has(k)) continue; C.add(k); if (!R.zicht[k]) nieuw++; }
  return { weg, meter: Math.round(m / 10) * 10, haalt: t ? Math.min(1, TIJD / t) : 0, tot: t <= TIJD ? P.length : Math.max(0, raakt[3] - 1), nieuw: C.size ? nieuw / C.size : 0 };
}
const DEEL = f => f < .12 ? 'Bijna alles daar kennen we al.' : f < .4 ? 'Een deel is nieuw land.' : f < .7 ? 'Ongeveer de helft is nieuw land.' : 'Het meeste is nieuw land.';
export function maakTocht({ R: haal, beeld, ververs, open, sluit }) {
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'tocht'); svg.setAttribute('aria-hidden', 'true'); document.body.append(svg); const lijn = k => { const e = document.createElementNS(NS, 'path'); e.setAttribute('class', k); return svg.appendChild(e); }, band = lijn('band'), rest = lijn('rest'), weg = lijn('weg'), vlak = lijn('vlak'), nrs = document.createElement('div'); nrs.className = 'tocht-nrs'; document.body.append(nrs);
  let bezig = false, D = null, S = null, fout = '', rij = [], maat = 32; const plan = () => { const R = haal(); return R?.tochtPlan?.nu === R?.nu ? R.tochtPlan : null; };
  const reken = () => { S = D && puntenVan(haal(), D).length ? schat(haal(), D) : null; };
  function zet(p) { D = p; fout = ''; reken(); }
  const T = {
    get bezig() { return bezig; }, get plan() { return plan(); },
    start(wijze) { const R = haal(), p = plan(); bezig = true; zet(p?.wijze === wijze ? structuredClone(p) : wijze === 'route' ? { nu: R.nu, wijze, punten: [] } : { nu: R.nu, wijze }); open(); },
    kies(wijze) { const R = haal(); R.tochtPlan = { nu: R.nu, wijze }; if (wijze === 'helpen') { R.tocht = { fase: 'thuis', helpt: 2 }; } else R.tocht = null; Q.verdeel(R); ververs(); },
    tik(g) { const R = haal(); fout = Math.hypot(g.x - R.kamp.x, g.z - R.kamp.z) > VER ? 'Dat is te ver. Kies een plek dichter bij het kamp.' : !droog(g.x, g.z) ? 'Dat is water. Kies een plek op het land.' : D.wijze === 'route' && D.punten.length > 7 ? 'Acht punten is genoeg voor één seizoen.' : ''; if (!fout) { if (D.wijze === 'route') D.punten.push({ x: g.x, z: g.z }); else D = { ...D, x: g.x, z: g.z, r: maat }; reken(); } ververs(); },
    klaar() { const R = haal(); R.tochtPlan = D; R.tocht = null; Q.verdeel(R); bezig = false; sluit(); },
    stop() { bezig = false; sluit(); },
    /* wat het paneel onderaan toont terwijl je kiest (zie plaatsen in bord.js) */
    stand() { const r = D.wijze === 'route', wissel = w => () => { zet({ nu: haal().nu, wijze: w, ...(w === 'route' ? { punten: [] } : {}) }); ververs(); }, keuzes = [[{ naam: 'Route', aan: r, doe: wissel('route') }, { naam: 'Zone', aan: !r, doe: wissel('zone') }]]; if (r) { if (D.punten.length) keuzes[0].push({ naam: 'Laatste punt weg', doe: () => { D.punten.pop(); fout = ''; reken(); ververs(); } }); } else keuzes.push(MATEN.map(([naam, m]) => ({ naam, aan: m === maat, doe: () => { maat = m; if (D.r) { D.r = m; reken(); } ververs(); } })));
      return { naam: 'De verkenners', kop: fout ? 'Dat kan niet' : r ? 'Een route: veel land, vlug bekeken' : 'Een zone: weinig land, goed bekeken', kan: !!S, wacht: fout || (S ? '' : r ? 'Tik op het land. Elke tik is een punt op hun weg.' : 'Tik op het land waar ze moeten zoeken.'), reden: S ? T.zin(S) : '', keuzes, draai: false, knop: 'Zo gaan ze', plekken: [] }; },
    zin(S, p = D) { return `${S.haalt >= 1 ? `Ze raken helemaal rond, ${S.meter} m ver.` : p.wijze === 'route' ? S.tot ? `Ze raken tot voorbij punt ${S.tot}. Dan moeten ze terug.` : 'Dit is te ver voor één seizoen. Ze keren om voor het eerste punt.' : `Ze kunnen ongeveer ${S.haalt > .8 ? 'het grootste deel' : S.haalt > .55 ? 'twee derde' : S.haalt > .4 ? 'de helft' : 'een stukje'} uitkammen.`} ${DEEL(S.nieuw)}`; },
    tekst() { const p = plan(); return !p ? 'Nog te kiezen' : p.wijze === 'helpen' ? 'Helpen mee' : p.wijze === 'zelf' ? 'Kiezen zelf' : p.wijze === 'route' ? 'Volgen route' : 'Zoeken in zone'; },
    schatting() { const p = plan(); return p && puntenVan(haal(), p).length ? T.zin(schat(haal(), p), p) : ''; },
    /* vlak voor het seizoen begint: dan weet het spel dat de speler zelf koos */
    vertrek() { const R = haal(), p = plan(), P = p ? puntenVan(R, p) : []; if (P.length) R.tochtDoel = { ...P[0] }; },
    stap(R) { const p = plan();
      if (R.fase === 'uitvoeren' && p && !p.weg) { p.weg = true; if (p.wijze === 'helpen') { R.tocht = { fase: 'thuis', helpt: 2 }; Q.verdeel(R); } rij = puntenVan(R, p).slice(); if (rij.length && R.tocht) R.tocht.naar = { ...rij.shift() }; }
      if (R.fase === 'uitvoeren' && rij.length && R.tocht?.fase === 'heen' && R.tocht.naar) { const w = R.wie[11]; if (Math.hypot(w.x - R.tocht.naar.x, w.z - R.tocht.naar.z) < 7) R.tocht.naar = { ...rij.shift() }; } else if (R.fase !== 'uitvoeren') rij = [];
      const d = bezig ? D : R.fase === 'plannen' && p?.wijze !== 'helpen' ? p : null, wil = d && (bezig || document.body.classList.contains('wb-verkent')); svg.style.display = nrs.style.display = wil ? '' : 'none'; if (!wil) { return; } if (!bezig && T.van !== p) { T.van = p; T.S = puntenVan(R, p).length ? schat(R, p) : null; } teken(R, d, bezig ? S : T.S); } };
  function teken(R, d, S) { const px = ([x, z]) => { const s = beeld.scherm(x, hoogte(x, z) + .3, z); return s.voor ? s : null; }, pad = L => { let u = '', los = true; for (const q of L) { const s = px(q); if (!s) { los = true; continue; } u += `${los ? 'M' : 'L'}${s.x.toFixed(1)} ${s.y.toFixed(1)}`; los = false; } return u; };
    const W = S ? S.weg.filter((q, i) => i % 2 === 0 || i === S.weg.length - 1) : [], ja = W.filter(q => q[2] <= TIJD), nee = W.slice(Math.max(0, ja.length - 1)), m = px([R.kamp.x, R.kamp.z]); band.setAttribute('d', d.wijze === 'route' ? pad(ja) : ''); band.style.strokeWidth = Math.min(160, m ? innerHeight * .62 / m.d * ZICHT * 1.3 : 0); weg.setAttribute('d', pad(ja)); rest.setAttribute('d', pad(nee));
    vlak.setAttribute('d', d.wijze === 'zone' && d.r ? pad(Array.from({ length: 41 }, (_, i) => [d.x + Math.sin(i * .15708) * d.r, d.z + Math.cos(i * .15708) * d.r])) + 'Z' : '');
    const P = d.wijze === 'route' ? d.punten : []; while (nrs.children.length > P.length) nrs.lastChild.remove(); P.forEach((q, i) => { const e = nrs.children[i] ?? nrs.appendChild(document.createElement('b')), s = px([q.x, q.z]); e.textContent = i + 1; e.className = S && i >= S.tot ? 'ver' : ''; e.style.display = s ? '' : 'none'; if (s) e.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) translate(-50%,-50%)`; }); }
  return T;
}
