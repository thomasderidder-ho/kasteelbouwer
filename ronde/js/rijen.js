// Een rij in één blik: links een teken in kleur, dan twee of drie vette woorden, en eronder hoogstens één korte zin.
// rij('ziek', 'moet', '5 mensen ziek', 'Ze sliepen zonder dak.'). Kleur zoals op de balk onderaan: moet = rood, goed = groen, weet = blauw, stil = grijs.
const T = {
  dak: '<path d="M3 12l9-7 9 7M6 10.500V19h12v-8.500"/>', eten: '<path d="M5 3v18M19 3v18M5 8h14M5 13h14M5 18h14"/>', ziek: '<path d="M3 18v-9M3 15h18v3M21 15c0-3-2-4-5-4h-6v4"/><circle cx="6.500" cy="11.500" r="1.600"/>',
  boot: '<path d="M4 15h16l-2.500 5h-11zM12 15V4M12 5l6 7h-6"/>', roep: '<path d="M4 5h16v11h-9l-4 4v-4H4zM12 8v3.500M12 13.600v.100"/>', klaar: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', wacht: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
  geit: '<path d="M4 8l3 2h8l2-4 3 3-2 3v8M7 10v10M15 14v6"/>', zaad: '<path d="M12 21v-9M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 15c0-4 3-6 7-6 0 4-3 6-7 6z"/>', kijk: '<circle cx="6.500" cy="16" r="3.500"/><circle cx="17.500" cy="16" r="3.500"/><path d="M10 15.500c1-1 3-1 4 0M3.500 14 6 6h3l1 8M20.500 14 18 6h-3l-1 8"/>',
  bouw: '<path d="M4 20 13 11M10 6l3-3 8 8-3 3zM10 6l4 4"/>', mens: '<circle cx="12" cy="7" r="3.500"/><path d="M5 20c0-9 14-9 14 0"/>', hand: '<path d="M9 12V5a1.700 1.700 0 0 1 3.400 0v6l5.100 1.500c1.500.500 2 1.500 1.700 3L18 21h-7l-5-6.500c-1-1.500 1-3 2.300-1.700z"/>',
};
export function rij(teken, staat, kop, zin) { const l = document.createElement('li'), i = document.createElement('i'), p = document.createElement('p'), b = document.createElement('b'); l.className = 'rij1 ' + staat; i.setAttribute('aria-hidden', 'true'); i.innerHTML = `<svg viewBox="0 0 24 24">${T[teken]}</svg>`; b.textContent = kop; p.append(b); if (zin) { const s = document.createElement('span'); s.textContent = zin; p.append(s); } l.append(i, p); return l; }
export const rijen = l => { const u = document.createElement('ul'); u.className = 'rijen'; u.append(...l.filter(Boolean)); return u; };
