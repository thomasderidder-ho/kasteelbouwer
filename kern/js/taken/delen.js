/* Bouwstenen die alle vier de dummy's gebruiken: gezichten, taakbeelden, voorraad, slepen. */
import { MENSEN, TAAK, STOF } from './model.js';
export const el = (html, doe) => { const t = document.createElement('template'); t.innerHTML = html.trim(); const e = t.content.firstChild; if (doe) e.onclick = doe; return e; };
export const gezicht = id => `<i class="gezicht" style="--i:${id}"></i>`;
export const beeld = (k, extra = '') => `<i class="beeld ${extra}" style="background-image:url(./beeld/taken/${k}.jpg)"></i>`;
const T = { bouwhout: '<path d="M3 15 18 6l3 4L6 19a2.600 2.600 0 0 1-3-4zM6 19a2.600 2.600 0 0 0-3-4"/>', knothout: '<path d="M7 21 11 12 7 4M11 12l7-7M14.500 8.500 15 4"/>', twijgen: '<path d="M4 20 18 4M7 21 20 8M4 16 14 4M9 11l5 5"/>', riet: '<path d="M8 21V6M12 21V4M16 21V7M7 13h10M8 6V3M12 4V2M16 7V4"/>', brandhout: '<path d="M3 20h8l-4-7zM13 20h8l-4-7zM8 11h8l-4-7z"/>', eten: '<path d="M3 11h18l-2.500 9h-13zM6 11a6 6 0 0 1 12 0M8 15h8"/>' };
export const EZEL = '<svg class="ezel" viewBox="0 0 24 24" aria-label="de ezel helpt"><path fill="#6b6455" d="M4 11h10l3-3V3l1.500 3L20 4v3l2.500 4-1.500 1.500L18 12l-2 3v6h-2v-5H8v5H6v-6l-2 3z"/></svg>';
/* blokjes: grijs = ligt er, blauw = komt binnen dit seizoen, rood omlijnd = te weinig */
export const blokjes = (heeft, komt, vraag) => { const tot = heeft + komt; let h = ''; for (let i = 0; i < Math.min(18, Math.max(tot, vraag)); i++) h += `<i class="${i < heeft ? '' : i < tot ? 'komt' : 'mist'}${i >= vraag && i < tot ? ' over' : ''}"></i>`; return `<span class="blokjes">${h}</span>`; };
export const stofrij = (M, q, vraag = M.vraag(q)) => { const h = M.voorraad()[q], c = M.komt(q), m = Math.max(0, vraag - h - c); return `<li class="${m ? 'kort' : ''}" title="${STOF[q]}: ${h} liggen er, ${c} komen erbij, ${vraag} nodig"><svg viewBox="0 0 24 24" aria-hidden="true">${T[q]}</svg><span>${STOF[q]} ${m ? `<b>${m} te weinig</b>` : h + c}</span>${blokjes(h, c, vraag)}</li>`; };
export const voorraad = (M, L = Object.keys(STOF)) => `<ul class="stof">${L.map(q => stofrij(M, q)).join('')}</ul>`;
export const beginKnop = M => { const n = M.vrij().length, b = el(`<button class="groot">Begin het seizoen<small>${n ? n === 1 ? 'nog één iemand vrij' : `nog ${n} mensen vrij` : 'iedereen heeft werk'}</small></button>`, () => M.begin()); return b; };
export const kanGoed = m => m.kind ? 'Gaat zijn eigen gang' : m.goed ? 'Kan goed ' + TAAK[m.goed].naam.toLowerCase() : '';

/* een gezicht vastpakken en op een taak laten vallen; loslaten op iets anders = weer vrij. Kort tikken blijft een gewone tik. */
let net = 0; export const netGesleept = () => performance.now() - net < 250;
export function pakOp(id, e, M, { klaar } = {}) { const x0 = e.clientX, y0 = e.clientY; let g = null, doel = null; const op = (x, y) => document.elementsFromPoint(x, y).map(q => q.closest?.('[data-taak]')).find(Boolean);
  const beweeg = v => { if (!g && Math.hypot(v.clientX - x0, v.clientY - y0) < 9) return; if (!g) { g = el(`<div class="sleep">${gezicht(id)}</div>`); document.body.append(g); } g.style.left = v.clientX + 'px'; g.style.top = v.clientY + 'px'; const d = op(v.clientX, v.clientY); if (d !== doel) { doel?.classList.remove('doel'); doel = d && M.kan(id, d.dataset.taak) ? d : null; doel?.classList.add('doel'); } };
  const los = v => { removeEventListener('pointermove', beweeg); removeEventListener('pointerup', los); removeEventListener('pointercancel', los); const k = doel?.dataset.taak; doel?.classList.remove('doel'); if (g) { g.remove(); net = performance.now(); if (v.type === 'pointerup') { if (k) M.zet(id, k); else if (!op(v.clientX, v.clientY)) M.weg(id); } } klaar?.(!!g, k); };
  addEventListener('pointermove', beweeg); addEventListener('pointerup', los); addEventListener('pointercancel', los); }
export const naam = id => MENSEN[id].naam;
