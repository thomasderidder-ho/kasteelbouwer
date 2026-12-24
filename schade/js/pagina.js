import { zet, zegt, LEGT, O, KERN, teken, T, R, METING } from './toneel.js';
import { wereld, PLEK, Y0 } from './plek.js';
import { DELEN } from './verloop.js';
import { klink, geluidAan, legTijden } from './klank.js';
const $ = i => document.getElementById(i), S = window.SCHADE = { t: 0, speelt: false, zet, O, METING, KERN, teken, ga, R }; let nu = -1, vorig = 0, volg = true;
/* de camera kiest per stap een goede plek, tot je zelf draait of zoomt */
const doel = k => { const [az, el, r, ox = 0, oz = .3] = DELEN[k].cam, [x, z] = wereld(ox, oz); return { x, z, az: PLEK.hoek + az, el, r: r * Math.max(1, Math.min(2, 1.25 * innerHeight / innerWidth + .1)) }; }, rust = matchMedia('(prefers-reduced-motion: reduce)').matches;
{ Object.assign(O, { y: Y0 + .4, nu: null, ...doel(0) }); } for (const e of ['pointerdown', 'wheel']) $('doek').addEventListener(e, () => volg = false, { passive: true });
export function ga(t) { const was = S.t; S.t = Math.max(0, Math.min(T.einde, t)); zet(S.t); klink(was, S.t, S.speelt); const k = DELEN.findLastIndex(d => S.t >= (d.van ?? d.t) - 1e-6); $('schuif').value = S.t; if (k !== nu) { nu = k; $('tekst').textContent = DELEN[k].tekst; [...$('stappen').children].forEach((b, i) => { b.setAttribute('aria-pressed', i === k); if (i === k) b.parentNode.scrollTo({ left: b.offsetLeft - (b.parentNode.clientWidth - b.offsetWidth) / 2 }); }); } }
const speel = v => { S.speelt = v; if (!v) klink(S.t, S.t, false); $('speel').textContent = v ? '❚❚' : '▶'; $('speel').setAttribute('aria-label', v ? 'Pauze' : 'Afspelen'); };
$('stappen').append(...DELEN.map((d, i) => { const b = document.createElement('button'); b.textContent = d.naam; b.onclick = () => { volg = true; ga(d.van ?? d.t); speel(true); }; return b; })); $('schuif').max = T.einde; $('schuif').oninput = e => { speel(false); ga(+e.target.value); }; $('speel').onclick = () => { if (S.t >= T.einde) { volg = true; ga(0); } speel(!S.speelt); };
$('geluid').onclick = () => { const a = geluidAan(); $('geluid').setAttribute('aria-pressed', a); };
export const beeld = ms => { const dt = Math.min(.1, (ms - vorig) / 1000 || .016); vorig = ms; if (S.speelt) { ga(S.t + dt); if (S.t >= T.einde) speel(false); }
  if (volg && nu >= 0) { const d = doel(nu), e = rust ? 1 : 1 - Math.exp(-dt * 1.5); for (const k in d) O[k] += (d[k] - O[k]) * e; } teken(ms); const z = zegt(S.t), b = $('zegt'); b.hidden = !z; if (z) { b.textContent = z.tekst; b.style.transform = `translate(${Math.round(z.x)}px, ${Math.round(z.y)}px) translate(-50%, calc(-100% - 14px))`; } }; S.beeld = beeld;
legTijden(LEGT); $('balk').hidden = false; speel(false); ga(0); if (!window.__stil) { KERN.ren.setAnimationLoop(beeld); setTimeout(() => speel(true), 2000); } $('laden').classList.add('weg'); S.klaar = true;
