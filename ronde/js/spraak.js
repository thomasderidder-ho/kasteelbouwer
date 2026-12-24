// Wie spreekt, krijgt een gezichtje: een rond teken dat zegt wie het is. Samen met de klassen hieronder maakt dat een tekstballon in een lijst (dagboek, dorpsraad).
// <div class="spraak"><i class="spraak-wie">…</i><div class="spraak-ballon"><b>Een visser</b>Ons eten is bijna op!</div></div>
// Opmaak: ronde/stijl.css, "spraak". In de wereld zelf wijst de staart naar het hoofd van de spreker: zie ballon.js.
const T = {
  mens: '<circle cx="12" cy="8" r="4"/><path d="M4.500 21c0-9 15-9 15 0"/>',
  kind: '<circle cx="8.500" cy="9" r="3"/><circle cx="16.500" cy="11.500" r="2.500"/><path d="M3 20c0-7 9.500-7 10.500-1.500M14 20c0-5.500 7-5.500 7 0"/>',
  bouw: '<path d="M4 20 13 11M10 6l3-3 8 8-3 3zM10 6l4 4"/>',
  vis: '<path d="M3 12c4-6 10-6 14 0-4 6-10 6-14 0zM17 12l4-4v8zM7.500 11h.1"/>',
  herder: '<path d="M9 21V8c0-6 8-6 8-1 0 3-4 3-4 .5"/>',
  zoek: '<circle cx="6.500" cy="16" r="3.500"/><circle cx="17.500" cy="16" r="3.500"/><path d="M10 15.500c1-1 3-1 4 0M3.500 14 6 6h3l1 8M20.500 14 18 6h-3l-1 8"/>',
};
const VAN = [[/kind/i, 'kind'], [/bouwer/i, 'bouw'], [/visser/i, 'vis'], [/herder/i, 'herder'], [/verkenner|zoeker/i, 'zoek']];
export const wieTeken = wie => { const e = document.createElement('i'); e.className = 'spraak-wie'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = `<svg viewBox="0 0 24 24">${T[VAN.find(([r]) => r.test(wie || ''))?.[1] ?? 'mens']}</svg>`; return e; };
/* een hele rij: gezichtje, staart en ballon. inhoud = tekst of een element */
export function spraak(wie, inhoud) { const d = document.createElement('div'), b = document.createElement('div'); d.className = 'spraak'; b.className = 'spraak-ballon'; if (wie) { const n = document.createElement('b'); n.textContent = wie; b.append(n); } b.append(inhoud); d.append(wieTeken(wie), b); return d; }
