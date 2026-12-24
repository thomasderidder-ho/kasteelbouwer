// Eén plek op het scherm voor wat bewoners zeggen. Een melding staat er enkel als ze op de speler wacht. Al de rest gaat naar het dagboek:
// een knop met het aantal nieuwe regels, en per regel een sprong naar de plek.
import { wieTeken } from './spraak.js';
export const KEUZE = 0, NIEUWS = 2; // NIEUWS komt nooit in beeld, enkel in het dagboek
const MAX = 40; // zoveel regels houdt het dagboek bij
export function maakFeed(host, { naar, max, kop = () => '', open: opOpen, boven }) {
  let l = [], boek = [], open = false, vuil = true, nr = 0;
  const el = (naam, tekst, klas) => { const e = document.createElement(naam); if (tekst) e.textContent = tekst; if (klas) e.className = klas; return e; };
  const punt = p => { const q = typeof p === 'function' ? p() : p; return q && { x: +q.x.toFixed(1), z: +q.z.toFixed(1) }; };
  // Een regel in het dagboek. Met id vervangt een nieuwe regel de vorige van hetzelfde seizoen ("Drie slaapzeilen zijn klaar" na "Twee slaapzeilen").
  function noteer({ id, wie, tekst, plek }) {
    const k = kop(), i = boek.findIndex(q => q.k === k && (id ? q.id === id : q.tekst === tekst)); if (i >= 0) boek.splice(i, 1);
    boek.unshift({ id, k, wie, tekst, plek: plek && punt(plek), nieuw: !open }); boek.length = Math.min(boek.length, MAX); vuil = true;
  }
  // o = { id, rang, wie, tekst, knop: [woord, doe], knoppen: [[woord, doe], ...], doe, plek: () => ({x, z}), roept: persoon die een teken krijgt }
  function meld(o) {
    if (o.rang === NIEUWS) return noteer(o); const q = l.find(x => x.id === o.id); if (q && q.tekst === o.tekst && q.rang === o.rang) return; if (q) l.splice(l.indexOf(q), 1);
    l.push({ ...o, nr: ++nr }); l.sort((a, b) => a.rang - b.rang || b.nr - a.nr); vuil = true;
  }
  const weg = id => { const i = l.findIndex(x => x.id === id); if (i >= 0) { l.splice(i, 1); vuil = true; } };
  function rij(o, oud) {
    const spring = o.doe || o.plek, d = el('div', '', oud ? 'oud' + (o.nieuw ? ' nieuw' : '') : 'r' + o.rang), t = el(spring ? 'button' : 'div', '', 'tekst'), z = el('span'); if (o.wie) z.append(el('b', o.wie)); z.append(o.tekst); t.append(z);
    if (spring) t.onclick = () => { if (oud) { sluit(); } if (o.doe) o.doe(); else { const p = punt(o.plek); if (p) naar(p); } }; if (o.wie) { d.classList.add('spraak'); d.prepend(wieTeken(o.wie)); const m = el('div', '', 'spraak-ballon'); m.append(t); d.append(m); d.in = m; } else d.append(t);
    if (!oud) { const k = o.knoppen || (o.knop ? [o.knop] : []); if (k.length) { const r = el('div', '', 'doen'); for (const [woord, doe] of k) { const b = el('button', woord, 'doe'); b.onclick = doe; r.append(b); } (d.in ?? d).append(r); } } return d;
  }
  function sluit() { open = false; for (const q of boek) q.nieuw = false; vuil = true; }
  function stap() {
    if (!vuil) return; vuil = false; const e = l.filter(o => !o.ballon).slice(0, max()).map(o => rij(o)); // met ballon: staat al bij wie het zegt (belang.js)
    if (boek.length) {
      const m = boek.filter(q => q.nieuw && q.k === kop()).length, b = el('button', open ? 'Dagboek sluiten' : 'Dagboek', 'eerder'); if (m && !open) b.append(el('i', String(m))); b.setAttribute('aria-expanded', open); b.onclick = () => { if (open) sluit(); else { open = true; vuil = true; opOpen?.(); } }; e.push(b);
      if (open) { const o = el('div', '', 'lijst'), m = boven?.(); let k = null; if (m) { const b = el('button', m[0], 'doe'); b.onclick = () => { sluit(); m[1](); }; o.append(b); } for (const q of boek) { if (q.k !== k) { k = q.k; if (k) o.append(el('h3', k)); } o.append(rij(q, true)); } e.push(o); }
    }
    host.replaceChildren(...e);
  }
  return { meld, noteer, weg, stap, wis() { l = []; open = false; vuil = true; }, herteken() { vuil = true; }, zichtbaar: () => l.slice(0, max()), heeft: id => l.some(x => x.id === id), get boek() { return boek; }, set boek(b) { boek = b || []; vuil = true; } };
}
