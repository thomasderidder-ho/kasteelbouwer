// Eén plek op het scherm voor alles wat de bewoners te melden hebben: bovenaan wat op jou wacht, dan wat dringend is, dan nieuws dat vanzelf verdwijnt.
export const KEUZE = 0, DRINGEND = 1, NIEUWS = 2, KAN = 3; // KAN = iets leuks dat altijd mag, nooit moet
const DUUR = { [DRINGEND]: 40, [NIEUWS]: 14 };
export function maakFeed(host, { naar, max }) {
  let l = [], oud = [], open = false, vuil = true, nr = 0, nu = 0;
  const el = (naam, tekst, klas) => { const e = document.createElement(naam); if (tekst) e.textContent = tekst; if (klas) e.className = klas; return e; };
  // o = { id, rang, wie, tekst, knop: [woord, doe], doe, plek: () => ({x, z}), roept: persoon die een teken krijgt, foto, blijft }
  function meld(o) {
    const q = l.find(x => x.id === o.id); if (q && q.tekst === o.tekst && q.rang === o.rang) return; if (q) l.splice(l.indexOf(q), 1);
    l.push({ ...o, nr: ++nr, tot: o.blijft || !DUUR[o.rang] ? Infinity : nu + DUUR[o.rang] }); l.sort((a, b) => a.rang - b.rang || b.nr - a.nr); vuil = true;
    if (o.rang !== KAN) { oud = [{ wie: o.wie, tekst: o.tekst, plek: o.plek }, ...oud.filter(x => x.tekst !== o.tekst)].slice(0, 12); }
  }
  const weg = id => { const i = l.findIndex(x => x.id === id); if (i >= 0) { l.splice(i, 1); vuil = true; } };
  function rij(o, lijst) {
    const d = el('div', '', lijst ? 'oud' : 'r' + o.rang + (o.dooft ? ' dooft' : '')), t = el(o.doe || o.plek ? 'button' : 'div', '', 'tekst');
    if (o.foto) { const i = new Image(); i.src = o.foto; i.alt = ''; t.append(i); } const z = el('span'); if (o.wie) z.append(el('b', o.wie)); z.append(o.tekst); t.append(z); if (o.doe || o.plek) t.onclick = () => { open = false; vuil = true; if (o.doe) o.doe(); else { const p = o.plek(); if (p) naar(p); } };
    d.append(t); if (o.knop && !lijst) { const b = el('button', o.knop[0], 'doe'); b.onclick = o.knop[1]; d.append(b); } return d;
  }
  function stap(klok) {
    nu = klok; const n = l.filter(o => o.tot > nu); if (n.length !== l.length) { l = n; vuil = true; } for (const o of l) if (!o.dooft && o.tot - nu < 2) { o.dooft = true; vuil = true; }
    if (!vuil) return; vuil = false; const m = max(), zicht = l.slice(0, m), rest = oud.filter(o => !zicht.some(z => z.tekst === o.tekst)), e = zicht.map(o => rij(o));
    if (rest.length) { const b = el('button', open ? 'Verberg' : `Eerder gezegd (${rest.length})`, 'eerder'); b.setAttribute('aria-expanded', open); b.onclick = () => { open = !open; vuil = true; }; e.push(b); if (open) { const o = el('div', '', 'lijst'); o.append(...rest.map(x => rij(x, true))); e.push(o); } } host.replaceChildren(...e);
  }
  return { meld, weg, stap, wis() { l = []; open = false; vuil = true; }, leegOud() { oud = []; vuil = true; }, herteken() { vuil = true; }, zichtbaar: () => l.slice(0, max()), heeft: id => l.some(x => x.id === id) };
}
