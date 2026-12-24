/* Geul en muurtje plaatsen: er ligt meteen een voorstel, van bovenaf gezien. Aan de twee ronde uiteinden maak je de lijn langer, korter of schuin.
   De lengte volgt wie vrij is: verder dan zij in één seizoen raken, gaat het uiteinde niet. De groene zones komen uit ronde/js/lijnplek.js. */
import * as Q from '../../../ronde/js/jaar.js';
import { hoogte } from '../../../ronde/js/land.js';
import { langs, plekFout } from '../../../ronde/js/kamp.js';
import { ZWAARTE } from '../../../ronde/js/zwaarte.js';
import { lijnPlekken, lijnGoed } from '../../../ronde/js/lijnplek.js';
const NS = 'http://www.w3.org/2000/svg', KORT = 4, LANG = 30;
export const lengte = P => P.reduce((s, q, i) => i ? s + Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) : 0, 0);
/* dezelfde bocht, van a naar b */
export function span(P, a, b) { const [ax, az] = P[0], [bx, bz] = P.at(-1), ux = bx - ax, uz = bz - az, n = ux * ux + uz * uz || 1, vx = b[0] - a[0], vz = b[1] - a[1], c = (ux * vx + uz * vz) / n, s = (ux * vz - uz * vx) / n; return P.map(([x, z]) => [a[0] + (x - ax) * c - (z - az) * s, a[1] + (x - ax) * s + (z - az) * c]); }
const opmaat = (P, l, vast) => { const f = l / lengte(P), a = P[0], b = P.at(-1), t = (p, q) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; if (vast === 0) return span(P, a, t(a, b)); if (vast === 1) return span(P, t(b, a), b); const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return span(P, t(m, a), t(m, b)); };
/* het midden van de lijn, l meter lang: de bocht en de plek blijven dezelfde */
function knip(P, l) { const T = lengte(P), n = 9; if (l >= T) return opmaat(P, l); const op = m => { for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (m <= d || i === P.length - 1) { const t = Math.min(1, m / d); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; } m -= d; } }; return Array.from({ length: n }, (_, i) => op((T - l) / 2 + l * i / (n - 1))); }
export function maakLijnwerk(o) {
  const { R: haal, vorm, bij, klaar, px } = o, beeld = { raak: (...a) => o.beeld.raak(...a), scherm: (...a) => o.beeld.scherm(...a) }; /* het beeld bestaat pas als het spel begint */
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'tocht lijnzones'); svg.setAttribute('aria-hidden', 'true'); svg.style.display = 'none'; document.body.append(svg);
  const H = [0, 1].map(i => { const e = document.createElement('button'); e.type = 'button'; e.className = 'lijngreep'; e.hidden = true; e.setAttribute('aria-label', i ? 'Einde van de lijn, sleep om te verlengen' : 'Begin van de lijn, sleep om te verlengen'); e.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4"/></svg>'; document.body.append(e);
    e.onpointerdown = q => { q.preventDefault(); e.setPointerCapture(q.pointerId); sleept = i; e.onpointermove = q => { const p = beeld.raak(...px(q)), v = vorm(); if (p && v?.punten) trek(v, i, [p.x, p.z]); }; }; e.onpointerup = e.onpointercancel = () => { if (sleept == null) return; e.onpointermove = null; sleept = null; klaar(); };
    e.onkeydown = q => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[q.key]; if (!d) return; q.preventDefault(); q.stopPropagation(); const v = vorm(); if (v?.punten) { v.punten = opmaat(v.punten, maatVan(lengte(v.punten) + d), i ? 0 : 1); klaar(); } }; return e; });
  let sleept = null, L = [], soort = null, grens = LANG, rem = false, botst = '', eerste = true;
  const maatVan = l => { rem = l > grens + .3; return Math.max(KORT, Math.min(grens, l)); };
  function trek(v, i, p) { const ander = v.punten[i ? 0 : v.punten.length - 1]; if (Math.hypot(p[0] - ander[0], p[1] - ander[1]) < 1) return; const P = i ? span(v.punten, ander, p) : span(v.punten, p, ander); const N = opmaat(P, maatVan(lengte(P)), i ? 0 : 1); eerste = false; botst = plekFout(soort, { punten: N }, haal()); if (botst && !plekFout(soort, { punten: v.punten }, haal())) return bij(); /* de greep stopt voor wat er al staat */ v.punten = N; bij(); }
  /* hoeveel meter de vrije mensen in één seizoen aankunnen: het werk groeit bijna recht met de lengte */
  function meet(P) { const R = haal(), h = l => Q.raming(R, Q.maakPlan(R, soort, { punten: opmaat(P, l) })).handen, a = h(6), b = h(18), per = Math.max(.001, (b - a) / 12), vrij = Math.max(1, Math.floor(Q.ploegVrij(R))); let g = Math.min(LANG, Math.max(KORT, 6 + (vrij + ZWAARTE.speling - a) / per)); while (g > KORT && Math.ceil(h(g) - ZWAARTE.speling) > vrij) g -= .5; grens = Math.max(KORT, g); }
  return {
    get plekken() { return L; }, get rem() { return rem; },
    /* de beste plek, ingekort tot wat lukt */
    begin(k) { soort = k; L = lijnPlekken(haal(), k); const K = haal().kamp, P = L[0]?.punten ?? Array.from({ length: 7 }, (_, i) => [K.x + 5 + i, K.z + 6]); meet(P); rem = false; botst = ''; svg.replaceChildren(...L.map(() => svg.appendChild(document.createElementNS(NS, 'path')))); { const N = this.op(P); rem = false; eerste = true; return N; } },
    op(P) { botst = ''; return knip(P, maatVan(lengte(P))); },
    schuif(v, dx, dz) { botst = ''; v.punten = v.punten.map(([x, z]) => [x + dx, z + dz]); },
    dicht(v, x, z) { return v.punten && langs(v.punten, .5).some(q => Math.hypot(q[0] - x, q[1] - z) < 1.6); },
    fout(P) { const g = lijnGoed(haal(), soort, P, L); return g.ok ? '' : g.zin; },
    zin(P) { const n = Math.max(1, Math.floor(Q.ploegVrij(haal()))), g = lijnGoed(haal(), soort, P, L); return [botst ? (botst === 'Hier staat al iets.' ? 'Verder kan niet: daar staat al iets.' : botst) : rem && grens < LANG ? `Langer lukt niet met wie nu vrij is.` : '', g.zin, eerste ? 'Sleep de blauwe rondjes om de lijn te veranderen.' : ''].filter(Boolean).join(' '); },
    stap(aan) { svg.style.display = aan ? '' : 'none'; const v = aan && vorm(), P = v?.punten; H.forEach((e, i) => { const q = P && P[i ? P.length - 1 : 0], s = q && beeld.scherm(q[0], hoogte(...q) + .2, q[1]); e.hidden = !s?.voor; if (!s?.voor) return; const m = P[i ? P.length - 2 : 1], t = beeld.scherm(m[0], hoogte(...m) + .2, m[1]), h = Math.atan2(s.y - t.y, s.x - t.x); e.style.transform = `translate(${s.x + Math.cos(h) * 20}px,${s.y + Math.sin(h) * 20}px) translate(-50%,-50%) rotate(${h}rad)`; }); if (!aan) return;
      L.forEach((l, i) => { const S = l.punten.map(q => beeld.scherm(q[0], hoogte(...q) + .2, q[1])), e = svg.children[i]; e.setAttribute('class', 'zone'); e.setAttribute('d', S.every(s => s.voor) ? 'M' + S.map(s => `${s.x.toFixed(1)} ${s.y.toFixed(1)}`).join('L') : ''); const [a, b] = l.punten, m = Math.hypot(b[0] - a[0], b[1] - a[1]); e.style.strokeWidth = Math.min(260, Math.hypot(S[1].x - S[0].x, S[1].y - S[0].y) / m * l.r * 1.7) + 'px'; }); },
  };
}
