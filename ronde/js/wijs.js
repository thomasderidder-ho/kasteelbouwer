// Toont wat je kunt aantikken: een ring rond elk ding dat er nog ligt, en één zin die zegt wat je doet en hoeveel er nog zijn.
import { hoogte } from './land.js';
import { HULP, plekVan } from './speuren.js';

const STIJL = `.wijs{position:fixed;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;pointer-events:auto;cursor:pointer;touch-action:none;z-index:4}
.wijs i{position:absolute;inset:0;border:3px solid #fffdf6;border-radius:50%;box-shadow:0 0 0 1.5px rgba(60,50,35,.55),inset 0 0 0 1.5px rgba(60,50,35,.35);animation:wijs 1.5s ease-in-out infinite}
.wijs.veel::after{content:attr(data-n);position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-weight:600;font-size:19px;line-height:1;text-shadow:0 1px 3px #000c}
@keyframes wijs{50%{transform:scale(.72)}}@media (prefers-reduced-motion:reduce){.wijs i{animation:none}}
#wijszin{position:fixed;left:50%;top:max(14px,env(safe-area-inset-top));transform:translateX(-50%);z-index:6;display:flex;gap:12px;align-items:center;max-width:calc(100vw - 150px);padding:8px 8px 8px 16px;background:#fffdf6;color:#2f2a22;border-radius:8px;box-shadow:0 2px 10px rgba(40,34,24,.28);font-size:16px;line-height:1.3}
#wijszin[hidden]{display:none}#wijszin b{font-variant-numeric:tabular-nums}#wijszin button{flex:none;min-height:40px;padding:0 12px;border:1px solid #b9b09c;border-radius:6px;background:none;color:inherit;font:inherit;cursor:pointer}
@media (max-width:1240px){#wijszin{top:calc(66px + env(safe-area-inset-top))}}
@media (max-height:480px) and (min-width:601px){#wijszin{left:auto;right:calc(12px + env(safe-area-inset-right));transform:none;max-width:52vw;font-size:15px;padding:5px 6px 5px 12px}}
@media (max-width:600px){#wijszin{top:auto;bottom:96px;width:calc(100vw - 32px);max-width:none;box-sizing:border-box;justify-content:space-between}}`;

export function maakWijs({ beeld, stop, pak }) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: STIJL }));
  const zin = Object.assign(document.createElement('div'), { id: 'wijszin', hidden: true }), tekst = document.createElement('span'), weg = Object.assign(document.createElement('button'), { textContent: 'Nu niet', type: 'button' }); weg.onclick = () => stop();
  tekst.setAttribute('aria-live', 'polite'); zin.append(tekst, weg); document.body.append(zin); const ringen = []; let was = '';
  const ver = (x, z) => Math.hypot(x - beeld.K.x, z - beeld.K.z);
  const inBeeld = (x, y, z) => { const s = beeld.scherm(x, y, z); return s.voor && s.x > 10 && s.x < innerWidth - 10 && s.y > 60 && s.y < innerHeight - 90; }; // geen opdracht over iets dat buiten beeld ligt
  // wat ligt er nu dat je kunt aantikken, en kijkt de speler ernaar?
  function doelen(R) {
    const H = R.hulp; if (H && !H.klaar && !R.zoek && ver(H.x, H.z) < 30 && beeld.K.afst < 60 && H.stuk.some(s => !s[2] && inBeeld(s[0], hoogte(s[0], s[1]) + .2, s[1]))) return { hulp: H, l: H.stuk.map((s, i) => [...s, i]).filter(s => !s[2]).map(([x, z, , i]) => [x, hoogte(x, z) + .2, z, { hulp: i }]) };
    return { l: (R.speur || []).filter(g => g.fase === 'kijk' && g.doel && R.gevonden[g.doel] == null).map(g => [plekVan(R, g), g.doel]).filter(([v]) => v && ver(v.x, v.z) < 45 && beeld.K.afst < 80).map(([v, doel]) => [v.x, v.y + .5, v.z, { doel }]) };
  }
  return { stap(R, mag) {
    const d = mag ? doelen(R) : { l: [] }; while (ringen.length < d.l.length) { const e = document.createElement('div'); e.className = 'wijs'; e.append(document.createElement('i')); e.onclick = () => e.wat && pak?.(e.wat, e.n); /* de ring zelf vangt de tik: anders opent wat eronder of ernaast ligt */ document.body.append(e); ringen.push(e); }
    // liggen ze op het scherm op elkaar, dan is het één ring met het aantal erin: elke tik raapt het dichtste op
    const G = []; for (const p of d.l) { const s = beeld.scherm(...p); if (!s?.voor) continue; const g = G.find(g => Math.hypot(g.x - s.x, g.y - s.y) < 36); if (g) { g.x += (s.x - g.x) / ++g.n; g.y += (s.y - g.y) / g.n; } else G.push({ x: s.x, y: s.y, n: 1, wat: p[3] }); }
    ringen.forEach((e, i) => { const g = G[i], a = g?.n > 1 ? `${g.n}` : ''; e.hidden = !g; if (!g) return; e.wat = g.wat; e.n = g.n; if (e.dataset.n !== a) { e.dataset.n = a; e.classList.toggle('veel', !!a); } e.style.transform = `translate(${g.x.toFixed(1)}px,${g.y.toFixed(1)}px)`; });
    const n = d.hulp ? d.l.length : 0, H_ = HULP[R.nu], t = n ? `${n === 1 ? 'Tik op de laatste ring.' : G.length === 1 ? `Tik ${n} keer op de ring.` : 'Tik op de ringen.'} ${H_.eten ? 'Dat geeft extra eten.' : H_.vuur ? 'Dat geeft extra brandhout.' : 'Dat geeft extra takken.'}` : ''; if (t !== was) { was = t; if (t) tekst.textContent = t; zin.hidden = !t; }
  } };
}
