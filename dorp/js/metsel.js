/* Verzamelt de stenen muren van één gebouw en tekent ze samen: pas dan is bekend welke muren op een hoek samenkomen, en wie daar het hoekblok legt.
   Gekalkte muren (kalk > 0) blijven bij gevel.js: die heeft de kalklaag. oud = jaren; tint = kleur van de steen van dit huis */
import { gevel } from './gevel.js'; import { stapelmuur } from './stapelmuur.js'; import { meng, klem } from './meet.js';
const bij = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < .06;
/* kleur van oude naar nieuwe steen voor gevel.js; stapelmuur kent zelf de leeftijd */ const verweer = (T, j) => T.map((q, i) => q * meng([1.14, 1.18, 1.25][i], [.88, .87, .88][i], klem(j / 16)));
export class Metsel {
  constructor(b, fijn, steen = fijn >= 1 ? 1 : .4) { this.b = b; this.steen = steen; this.fijn = fijn; this.L = []; this.H = []; }
  /* een houten muur die hier ook aankomt: dan zit de hoekstijl op de hoek en legt de metser er geen hoekblok omheen */ hout(o) { this.H.push(o); }
  muur(o) { this.L.push(o); }
  teken() { const { b, L, fijn } = this; for (const o of L) { const { tint = [1, 1, 1], oud = 9, kalk = 0 } = o; if (kalk) { gevel(b, { ...o, fijn, tint: verweer(tint, oud) }); continue; }
      const l = Math.hypot(o.B[0] - o.A[0], o.B[1] - o.A[1]); if (l < .08) continue; const raakt = (q, u, v) => { const y = Math.max(o.bot(u), q.bot(v)), t = Math.min(o.top(u), q.top(v)); return t > y + .1; };
      const lq = q => Math.hypot(q.B[0] - q.A[0], q.B[1] - q.A[1]), na = L.find(q => q !== o && !q.kalk && bij(q.A, o.B) && raakt(q, l, 0)), voor = L.find(q => q !== o && !q.kalk && (q.hoekB ?? true) && bij(q.B, o.A) && raakt(q, 0, lq(q)));
      const hoort = (P, u) => this.H.some(h => [[h.A, 0], [h.B, lq(h)]].some(([q, v]) => bij(q, P) && Math.min(o.top(u), h.top(v)) - Math.max(o.bot(u), h.bot(v)) > .6));
      const ri = na && [(na.B[0] - na.A[0]) / lq(na), (na.B[1] - na.A[1]) / lq(na)];
      stapelmuur(b, { ...o, fijn: this.steen, tint, oud, hoekB: (o.hoekB ?? true) && (ri || !hoort(o.B, l)), hoekA: (o.hoekA ?? true) && (voor ? true : hoort(o.A, 0) ? false : 'zelf') }); }
    this.L = []; }
}
/* voor losse muren, kapel, oven en drooghuisje: zelfde aanroep als gevel(); alles wordt getekend zodra het model afgewerkt wordt */
export function metsel(b, o) { const f = o.fijn ?? 1; if (!b.metsel) { const M = b.metsel = new Metsel(b, f, f < 1 ? .4 : metsel.steen), af = b.maak; b.maak = (...x) => { M.teken(); return af.apply(b, x); }; } b.metsel.muur(o); }
metsel.steen = .5;
