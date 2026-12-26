// Het kaartje van een les: onderaan in beeld, op papier zoals de schets van de verkenners. Links wat je ziet of hoort, rechts wie wat zegt, onderaan de knoppen.
// Eén kaartje tegelijk. Het spel loopt erachter gewoon door. Wie zegt het: een naam zoals in de ballonnen ("Een herder", "Een kind").
const CSS = `
#les{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(74px + env(safe-area-inset-bottom,0px));width:min(600px,calc(100vw - 24px));max-height:calc(100vh - 110px);overflow:auto;background:var(--papier,#f3f1ec);border-radius:4px;padding:14px;display:grid;grid-template-columns:auto 1fr;gap:10px 16px;align-items:start;box-shadow:0 6px 30px rgba(43,42,40,.28);z-index:9;opacity:0;translate:0 12px;transition:opacity .45s,translate .45s;user-select:none;-webkit-user-select:none}
#les.aan{opacity:1;translate:0 0}
#les .lbeeld{grid-row:span 2;display:grid;place-items:center;gap:8px}
#les .zinnen{display:grid;gap:7px;align-content:start;min-height:64px}
#les .zin{opacity:0;transition:opacity .5s;line-height:1.3}#les .zin.aan{opacity:1}
#les .lwie{display:block;font-size:13px;color:var(--zacht,#6b6862);margin-bottom:1px}
#les .kop{font-size:19px;font-weight:600}
#les .knoppen{grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
#les .knoppen button{min-height:44px}
#les .bron{grid-column:1/-1;font-size:12px;color:var(--zacht,#6b6862);line-height:1.2}
#les .plank{grid-column:1/-1;display:flex;gap:4px;align-items:center;min-height:62px;padding:6px 10px;border-radius:3px;background:linear-gradient(180deg,#b88c5a,#a87b4b 55%,#946a3f);box-shadow:inset 0 1px 0 #d8b07e,inset 0 -2px 0 #7a5532,0 1px 2px #0004;overflow-x:auto}
#les .plank::before{content:"";flex:none;width:8px;height:8px;border-radius:50%;background:#5d4026;box-shadow:inset 0 1px 1px #0008;margin-right:6px}
#les .plank svg,#les .plank button{flex:none;width:76px;height:50px}
#les .plank button{padding:0;min-height:0;background:none;border:0;border-radius:3px}#les .plank button:hover{background:#0001}
#les .plank .kerf{fill:#6b4a2b;stroke:#4a321c;stroke-width:1.2;filter:drop-shadow(0 1px 0 #d8b07e)}#les .plank .tak{fill:none;stroke:#7a5532;stroke-width:2.2;filter:drop-shadow(0 1px 0 #d8b07e)}
#les .plank .lnieuw .kerf{stroke-dasharray:420;stroke-dashoffset:420;fill-opacity:0;animation:kerf 2.6s ease-out forwards}
@keyframes kerf{70%{stroke-dashoffset:0;fill-opacity:0}100%{stroke-dashoffset:0;fill-opacity:1}}
#les .plank .knik{animation:knik .7s ease-in-out}@keyframes knik{30%{transform:translateY(-6px)}60%{transform:translateY(0)}}
#les .luister{width:112px;height:112px;border-radius:50%;padding:0;display:grid;place-items:center;background:#fffdf6;border:1px solid var(--lijn,#cfcbc2);position:relative}
#les .luister svg{width:66px;height:66px}#les .luister .golf{fill:none;stroke:var(--inkt,#2b2a28);stroke-width:5;stroke-linecap:round;opacity:.25;transition:opacity .3s}
#les .luister.speelt .golf{animation:golf 1.2s ease-in-out infinite}#les .luister.speelt .golf:nth-of-type(2){animation-delay:.2s}#les .luister.speelt .golf:nth-of-type(3){animation-delay:.4s}
@keyframes golf{50%{opacity:.9}}
#les .luister .vogel{fill:var(--inkt,#2b2a28)}#les .luister .tak{fill:none;stroke:#7a5532;stroke-width:3}
#les .lklein{display:flex;gap:6px}#les .lklein button{width:70px;height:56px;padding:2px;display:grid;place-items:center}#les .lklein svg{width:60px;height:40px}#les .lklein .vogel{fill:var(--inkt,#2b2a28)}#les .lklein .tak{fill:none;stroke:#7a5532;stroke-width:3}
#les canvas{display:block;touch-action:none;border-radius:3px;background:#5b4a3a}
#les .hoopjes{display:flex;gap:6px;justify-content:center}#les .hoopjes button{min-height:40px;padding:4px 10px;display:flex;gap:6px;align-items:center;font-size:15px}#les .hoopjes i{display:block;width:18px;height:12px;border-radius:50% 50% 3px 3px}#les .hoopjes button.gedaan{opacity:.65}#les .hoopjes button.lnu{outline:2px solid var(--inkt,#2b2a28)}
#les input[type=range]{width:100%;height:44px;accent-color:var(--rood,#c43c26)}
#les .schuif{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center;font-size:14px;color:var(--zacht,#6b6862)}
@media(max-width:560px){#les{grid-template-columns:1fr;bottom:calc(64px + env(safe-area-inset-bottom,0px));padding:12px}#les .lbeeld{grid-row:auto}#les .luister{width:92px;height:92px}}
@media(prefers-reduced-motion:reduce){#les,#les .zin{transition:none}#les .plank .lnieuw .kerf{animation-duration:.01s}}
`;
let stijl = null;
export function maakKaart() {
  if (!stijl) { stijl = document.createElement('style'); stijl.textContent = CSS; document.head.append(stijl); }
  document.getElementById('les')?.remove();
  const el = document.createElement('div'), beeld = document.createElement('div'), zinnen = document.createElement('div'), knoppen = document.createElement('div');
  el.id = 'les'; el.setAttribute('role', 'dialog'); beeld.className = 'lbeeld'; zinnen.className = 'zinnen'; knoppen.className = 'knoppen'; el.append(beeld, zinnen, knoppen); document.body.append(el);
  setTimeout(() => el.classList.add('aan'), 30);
  let gesloten = false;
  const K = {
    el, beeld, zinnen,
    leeg() { zinnen.replaceChildren(); },
    kop(tekst) { const p = document.createElement('p'); p.className = 'zin kop'; p.textContent = tekst; zinnen.append(p); setTimeout(() => p.classList.add('aan'), 20); return p; },
    /* één zin van iemand. Een nieuwe zin komt onder de vorige; meer dan drie, dan verdwijnt de oudste */
    zeg(wie, tekst) { const p = document.createElement('p'); p.className = 'zin'; if (wie) { const w = document.createElement('span'); w.className = 'lwie'; w.textContent = wie; p.append(w); } p.append(tekst); zinnen.append(p); while (zinnen.children.length > 3) zinnen.firstChild.remove(); setTimeout(() => p.classList.add('aan'), 20); return p; },
    knoppen(L) { knoppen.replaceChildren(...L.map(([woord, doe, groot]) => { const b = document.createElement('button'); b.textContent = woord; if (groot) b.className = 'groot'; b.onclick = () => { if (!gesloten) doe(); }; return b; })); },
    onder(node) { knoppen.before(node); return node; },
    bron(tekst) { let b = el.querySelector('.bron'); if (!b) { b = document.createElement('p'); b.className = 'bron'; el.append(b); } b.textContent = tekst; },
    sluit() { if (gesloten) return; gesloten = true; el.classList.remove('aan'); setTimeout(() => el.remove(), 500); },
    get open() { return !gesloten; },
  };
  return K;
}
export const wacht = ms => new Promise(r => setTimeout(r, ms));
