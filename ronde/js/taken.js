// De strook met taakkaarten: een beeld van het werk, en plaatsen voor de mensen die het doen.
// Een beeld is een strook van acht momenten naast elkaar (beeld/<taak>.jpg); stil zie je het eerste, onder de muis loopt het.
export const BEELDEN = { verkenners: 'heen', eten: 'rond', weide: 'heen', afdak: 'heen', kuil: 'heen', palen: 'rond' }; // heen = vooruit en terug, rond = telkens opnieuw
const PEG = '<svg class="peg" viewBox="0 0 13 25" aria-hidden="true"><path d="M6.5 1.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM2 24V13a4.5 4.5 0 0 1 9 0v11z"/></svg>';
function maak(q, doe) {
  const d = document.createElement('div'); d.className = 'taak'; d.dataset.k = q.k; d.innerHTML = '<button class="kijk"><i class="beeld"></i><b></b></button><div class="ploeg"></div><small></small>';
  const b = d.firstChild; b.id = 's-' + q.k; b.onclick = () => doe.kies(q.k); if (BEELDEN[q.k]) { b.firstChild.style.backgroundImage = `url(./beeld/${q.k}.jpg)`; b.firstChild.classList.add(BEELDEN[q.k]); } else b.firstChild.textContent = 'tekening volgt'; return d;
}
// q = { k, naam, staat, gekozen, gepland, plaatsen, vol, vast }
export function tekenTaken(host, lijst, doe) {
  const er = new Map([...host.children].map(e => [e.dataset.k, e])); for (const [k, e] of er) if (!lijst.some(q => q.k === k)) e.remove();
  lijst.forEach((q, i) => {
    const e = er.get(q.k) || maak(q, doe); if (host.children[i] !== e) host.insertBefore(e, host.children[i] || null);
    const [b, p, s] = e.children; b.lastChild.textContent = q.naam; b.setAttribute('aria-pressed', !!q.gekozen); e.classList.toggle('gepland', !!q.gepland); e.classList.toggle('vast', !!q.vast); s.textContent = q.staat;
    const merk = [q.plaatsen, q.vol, q.vast].join(); if (p.dataset.m === merk) return; p.dataset.m = merk;
    p.replaceChildren(...Array.from({ length: q.plaatsen || 0 }, (_, i) => { const n = document.createElement(q.vast ? 'span' : 'button'); n.innerHTML = PEG; n.className = i < q.vol ? 'vol' : 'leeg'; if (!q.vast) { n.setAttribute('aria-label', i < q.vol ? `Haal iemand weg bij ${q.naam}` : `Zet iemand bij ${q.naam}`); n.onclick = () => doe.mens(q.k, i < q.vol ? -1 : 1); } return n; }));
  });
}
