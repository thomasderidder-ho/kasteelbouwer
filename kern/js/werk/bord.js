/* Werk kiezen: bordjes in de wereld, een kaart per werk en een inklapbare werklijst.
   Dit blok staat los van het spel. Het weet niets van voorraad, regels of figuren, en tekent niets in 3D.

   maakWerkbord({ lees, zet, scherm, vlieg, ruimte, host })
     lees()            geeft de toestand, zie hieronder. Wordt enkel gelezen na ververs().
     zet(k, aantal)    de speler wil zoveel mensen op werk k. Het spel beslist wie gaat en roept daarna ververs().
     scherm(plek)      [x, z, hoogte boven de grond] wordt { x, y, voor, ver }: plaats op het scherm, voor de camera of niet, afstand in meter.
     vlieg(plek, r)    beweeg de camera erheen, r = afstand in meter.
     ruimte(px)        mag: op een klein scherm bedekt de kaart onderaan zoveel pixels; schuif het beeld dan op.
     host              waar het blok in komt (standaard body).
   Terug: { ververs(), stap(), open(k), sluit(), lijst(aan), voet }.  stap() elk beeld: enkel de plaats van de bordjes.

   toestand = {
     fase: 'niets' | 'plan' | 'loopt'      niets = blok onzichtbaar; loopt = enkel verschuiven tussen werken die al bezig zijn
     vrij, handen: mensen zonder werk, mensen die kunnen werken
     vast: 'Twee mensen zorgen voor ...'   wat vanzelf loopt, één zin (mag leeg)
     buurten: [{ k, naam, plek, r }]       r = camera-afstand om de buurt te bekijken
     werken: [{ k, naam, buurt, groep, plek, r, aantal, max, stap, janee, zin, beeld, film, tekst, fout, nodig, roep, stof, deel, vast, keuzes, acties }]
   }
   stap  = per hoeveel mensen je kiest (1 in een kamp, bv. 4 in een dorp)      janee = geen aantal te kiezen: het gebeurt (met max mensen) of niet
   tekst = wat dit aantal oplevert     fout = dit loopt zo mis     nodig = kort woord op het bordje als ander werk hierop wacht     roep = waarom dit werk nu aandacht vraagt
   beeld = adres van een beeld, film = het is een strook van acht momenten naast elkaar
   stof  = [{ naam, heeft, komt, vraag, van }]   van = sleutel van het werk dat het levert       deel = 0..1 vordering tijdens het seizoen
   mag ook: plek null = enkel in de lijst, geen bordje     vast = het aantal ligt vast of is er niet, dus geen min en plus
   keuzes = [{ naam, aan, doe }] naast elkaar op de kaart, bv. wat ze zoeken     acties = [{ tekst, doe, groot }] knoppen onderaan de kaart */
const maak = (html, doe) => { const t = document.createElement('template'); t.innerHTML = html.trim(); const e = t.content.firstChild; if (doe) e.addEventListener('click', doe); return e; };
const veilig = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const POP = '<svg viewBox="0 0 12 22" aria-hidden="true"><path d="M6 1a3.100 3.100 0 1 1 0 6.200A3.100 3.100 0 0 1 6 1zM1.500 21V12.500a4.500 4.500 0 0 1 9 0V21z"/></svg>';
const mensen = n => n === 1 ? '1 persoon' : n + ' mensen';
/* één poppetje per keuze-eenheid: vol = werkt hier, leeg = kan er nog bij */
const poppen = w => { const n = Math.round(w.aantal / w.stap), m = Math.round(w.max / w.stap); return `<span class="wb-pop">${Array.from({ length: m }, (_, i) => `<i class="${i < n ? 'vol' : ''}">${POP}</i>`).join('')}</span>`; };

export function maakWerkbord({ lees, zet, scherm, vlieg, ruimte, host = document.body }) {
  const laag = maak('<div class="wb-laag"></div>'), kaart = maak('<section class="wb-kaart" hidden></section>'), rol = maak('<aside class="wb-lijst" aria-label="Werklijst" hidden></aside>'), voet = maak('<div class="wb-voet"></div>'), knop = maak('<button class="wb-knop" aria-expanded="false"></button>', () => lijst(!lijstAan)), vrij = maak('<div class="wb-vrij" aria-live="polite"></div>');
  voet.append(vrij, knop); host.append(laag, kaart, rol, voet);
  const B = {}, H = {}, dicht = {}; let T = lees(), open = null, lijstAan = false, buurtOpen = null, bedekt = 0;
  const smal = () => innerWidth < 760 || innerHeight < 480, vind = k => T.werken.find(w => w.k === k);

  /* ---------- wat mag? ---------- */
  const mag = (w, n) => !w.vast && n >= 0 && n <= w.max && n !== w.aantal && n - w.aantal <= T.vrij && (T.fase === 'plan' || (T.fase === 'loopt' && w.aantal > 0 && n > 0 && !w.janee));
  const doe = (w, n) => { if (mag(w, n)) zet(w.k, n); };
  /* de knoppen: min, aantal, plus; of één knop als er niets te tellen valt */
  function keuze(w, groot) { const r = maak(`<div class="wb-keuze ${groot ? 'groot' : ''}"></div>`);
    if (w.janee) { const aan = w.aantal > 0, b = maak(`<button class="wb-doen" aria-pressed="${aan}" aria-label="${veilig(w.naam)}">${groot ? aan ? 'Toch niet doen' : `Doen, met ${w.max === 2 ? 'twee' : w.max}` : aan ? 'Ja' : 'Nee'}</button>`, () => doe(w, aan ? 0 : w.max)); b.disabled = !mag(w, aan ? 0 : w.max); r.append(b); return r; }
    const min = maak(`<button aria-label="${veilig(w.naam)}: minder">−</button>`, () => doe(w, w.aantal - w.stap)), plus = maak(`<button aria-label="${veilig(w.naam)}: meer">+</button>`, () => doe(w, w.aantal + w.stap)); min.disabled = !mag(w, w.aantal - w.stap); plus.disabled = !mag(w, w.aantal + w.stap); r.append(min, maak(`<b>${w.aantal}</b>`), plus); return r; }
  const beeld = w => w.beeld ? `<i class="wb-beeld ${w.film ? 'film' : ''}" style="background-image:url(${w.beeld})"></i>` : '';

  const kiesrij = w => { const u = maak('<div class="wb-kies"></div>'); for (const q of w.keuzes) u.append(maak(`<button aria-pressed="${!!q.aan}">${veilig(q.naam)}</button>`, q.doe)); return u; };

  /* ---------- de kaart van één werk ---------- */
  function tekenKaart() { const w = open && vind(open); kaart.hidden = !w; if (!w) return;
    const tekort = w.stof?.filter(s => s.vraag > s.heeft + s.komt) ?? [], vol = w.max - w.aantal > 0 && T.vrij < (w.janee ? w.max - w.aantal : w.stap);
    kaart.replaceChildren(maak(`<header>${beeld(w)}<h2>${veilig(w.naam)}</h2></header>`), maak(`<p>${veilig(w.zin)}</p>`), ...(w.keuzes?.length > 1 ? [kiesrij(w)] : []), ...(w.vast ? [] : [keuze(w, true)]), maak(`<p class="wb-uit ${w.fout ? 'fout' : ''}">${veilig(w.tekst) || '&nbsp;'}</p>`));
    if (tekort.length && T.fase === 'plan') { const u = maak('<div class="wb-tekort"></div>'); for (const s of tekort) { const m = s.vraag - s.heeft - s.komt; u.append(maak(`<button>${veilig(s.naam)}: nog ${m} te weinig<span aria-hidden="true">›</span></button>`, () => toon(s.van))); } kaart.append(u); }
    if (vol && !w.vast) kaart.append(maak(`<p class="wb-vol">${T.vrij ? `Er ${T.vrij === 1 ? 'is' : 'zijn'} maar ${mensen(T.vrij)} vrij.` : 'Niemand is nog vrij. Haal eerst ergens iemand weg.'}</p>`));
    if (w.acties?.length) { const u = maak('<div class="wb-acties"></div>'); for (const a of w.acties) u.append(maak(`<button class="${a.groot ? 'groot' : ''}">${veilig(a.tekst)}</button>`, a.doe)); kaart.append(u); }
    kaart.firstChild.append(maak('<button class="wb-dicht" aria-label="Sluiten">×</button>', () => sluit())); }

  /* ---------- de werklijst ---------- */
  function rij(w, metReden) { const r = maak(`<li class="${w.aantal ? 'bezet' : ''} ${open === w.k ? 'open' : ''}"></li>`); r.append(maak(`<button class="wb-naar">${beeld(w)}<span><b>${veilig(w.naam)}</b><small class="${w.fout || metReden ? 'fout' : ''}">${veilig(metReden ? w.roep || w.nodig || w.tekst : w.tekst)}</small></span></button>`, () => toon(w.k))); if (!w.vast) r.append(keuze(w)); return r; }
  function tekenLijst() { const roept = T.fase !== 'plan' ? [] : T.werken.filter(w => w.fout || w.nodig || w.roep); knop.innerHTML = `Werklijst${roept.length ? `<em>${roept.length}</em>` : ''}`; knop.setAttribute('aria-expanded', lijstAan); rol.hidden = !lijstAan; if (!lijstAan) return; const y = rol.scrollTop; rol.replaceChildren();
    const L = T.fase === 'loopt' ? T.werken.filter(w => w.aantal) : T.werken, stuk = (titel, W, o = {}) => { if (!W.length) return; const u = maak('<ul></ul>'); W.forEach(w => u.append(rij(w, o.reden))); rol.append(maak(`<h3>${veilig(titel)}</h3>`), u); };
    if (T.buurten.length > 1) { if (T.fase === 'plan') stuk('Vraagt aandacht', roept, { reden: true });
      for (const b of T.buurten) { const W = L.filter(w => w.buurt === b.k); if (!W.length) continue; const aan = buurtOpen === b.k, n = W.reduce((s, w) => s + w.aantal, 0); rol.append(maak(`<button class="wb-buurtrij" aria-expanded="${aan}"><b>${veilig(b.naam)}</b><small>${n ? mensen(n) : 'niemand'}</small></button>`, () => { buurtOpen = aan ? null : b.k; if (!aan) { open = null; vlieg(b.plek, b.r); } teken(); })); if (aan) { const u = maak('<ul></ul>'); W.forEach(w => u.append(rij(w))); rol.append(u); } } }
    else for (const g of [...new Set(L.map(w => w.groep))]) stuk(g, L.filter(w => w.groep === g));
    if (T.vast) rol.append(maak(`<p>${veilig(T.vast)}</p>`)); rol.scrollTop = y; }

  /* ---------- de bordjes ---------- */
  function tekenBorden() { const zie = T.fase === 'niets' ? [] : T.werken.filter(w => w.plek && (T.fase === 'plan' || w.aantal)), er = new Set(zie.map(w => w.k)); for (const k in B) if (!er.has(k)) { B[k].remove(); delete B[k]; }
    for (const w of zie) { const e = B[w.k] ??= laag.appendChild(maak(`<div class="wb-bord"><button data-werk="${veilig(w.k)}"></button></div>`)), p = e.firstChild; p.onclick ??= () => toon(w.k, true); e.className = `wb-bord ${w.aantal ? 'bezet' : ''} ${w.fout ? 'fout' : ''} ${open === w.k ? 'open' : ''}`; p.setAttribute('aria-label', `${w.naam}, ${w.aantal ? mensen(w.aantal) : 'niemand'}`);
      p.innerHTML = `${beeld(w)}<span><b>${veilig(w.naam)}</b>${w.aantal ? T.fase === 'loopt' ? `<u><i data-deel="${veilig(w.k)}"></i></u>` : w.janee ? `<small class="ja">${mensen(w.aantal)}</small>` : poppen(w) : w.nodig || w.roep ? `<small class="nodig">${veilig(w.nodig || w.roep)}</small>` : ''}</span>`; e.maat = null; }
    for (const b of T.buurten) { if (T.fase === 'niets') { H[b.k]?.remove(); delete H[b.k]; continue; } const W = zie.filter(w => w.buurt === b.k), n = W.reduce((s, w) => s + w.aantal, 0), e = H[b.k] ??= laag.appendChild(maak('<div class="wb-bord wb-buurt"><button></button></div>')), roept = W.filter(w => w.fout || w.nodig || w.roep).length; e.firstChild.onclick ??= () => { buurtOpen = b.k; open = null; vlieg(b.plek, b.r); teken(); }; e.firstChild.innerHTML = `<span><b>${veilig(b.naam)}</b><small>${n ? mensen(n) + ' aan het werk' : 'niemand aan het werk'}</small></span>${roept && T.fase === 'plan' ? `<em>${roept}</em>` : ''}`; e.maat = null; } }
  function tekenVrij() { voet.hidden = T.fase === 'niets'; const e = T.werken[0]?.stap ?? 1, n = Math.ceil(T.vrij / e); vrij.innerHTML = `<b>${T.vrij} vrij</b>${n && e > 1 ? `<small>${n === 1 ? '1 ploeg' : n + ' ploegen'} van ${e}</small>` : n && n <= 14 ? `<span class="wb-pop">${`<i class="vol">${POP}</i>`.repeat(n)}</span>` : ''}`; vrij.classList.toggle('op', !T.vrij); }
  function teken() { if (T.fase === 'niets') { open = null; lijstAan = false; } if (open && !(vind(open) && (T.fase === 'plan' || vind(open).aantal))) open = null; tekenBorden(); tekenKaart(); tekenLijst(); tekenVrij(); host.classList.toggle('wb-lijstaan', lijstAan); host.classList.toggle('wb-kaartaan', !!open); const px = open && innerWidth < 760 ? kaart.offsetHeight : 0; if (px !== bedekt) { bedekt = px; ruimte?.(px); } }

  /* naar een werk: vanuit de lijst vliegt de camera erheen, op een bordje tikken laat de camera staan */
  function toon(k, hier) { const w = vind(k); if (!w) return; if (hier && open === k) return sluit(); open = k; if (T.buurten.length > 1) buurtOpen = w.buurt; if (!hier) { if (w.plek) vlieg(w.plek, w.r ?? 22); if (smal()) lijstAan = false; } else if (smal() && lijstAan) lijstAan = false; teken(); }
  function sluit() { open = null; teken(); }
  function lijst(aan) { lijstAan = aan; if (aan && smal()) open = null; teken(); }
  addEventListener('keydown', e => { if (e.key === 'Escape') open ? sluit() : lijst(false); });

  /* ---------- elk beeld: bordjes op hun plek ---------- */
  function stap() { if (T.fase === 'niets') return; const L = [], maat = e => { if (!e.maat || e.scherm !== innerWidth) { e.maat = [e.firstChild.offsetWidth, e.firstChild.offsetHeight]; e.scherm = innerWidth; } return e.maat; };
    /* een buurt die ver weg ligt, is één bordje; de marge voorkomt dat het heen en weer springt */
    const grens = (innerWidth < 760 ? .75 : 1) * 105; for (const b of T.buurten) { const p = scherm(b.plek); dicht[b.k] = p.ver > Math.max(grens, (b.r ?? 0) * 1.35) * (dicht[b.k] ? .94 : 1.06); H[b.k].hidden = !dicht[b.k] || !p.voor; if (!H[b.k].hidden) L.push({ e: H[b.k], x: p.x, y: p.y, ver: p.ver }); }
    for (const w of T.werken) { const e = B[w.k]; if (!e) continue; if (dicht[w.buurt]) { e.hidden = true; continue; } const p = scherm(w.plek); e.hidden = !p.voor; if (p.voor) L.push({ e, k: w.k, x: p.x, y: p.y, ver: p.ver }); }
    const vrijR = lijstAan && !smal() ? rol.getBoundingClientRect().left - 8 : innerWidth, boven = innerHeight < 480 ? 44 : 66, onder = innerHeight - (innerHeight < 480 ? 58 : 76);
    for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.hidden = false; if (q.x < -40 || q.x > vrijR + 40 || q.y < -20 || q.y > innerHeight + 60) { q.e.hidden = true; L.splice(i, 1); continue; } [q.b, q.h] = maat(q.e); q.b += 6; q.h += 7; q.X = q.x; q.Y = q.y; }
    for (let r = 0; r < 30; r++) { let geduwd = false; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], ox = (a.b + b.b) / 2 - Math.abs(a.x - b.x), oy = a.y > b.y ? a.h - (a.y - b.y) : b.h - (b.y - a.y); if (ox <= 0 || oy <= 0) continue; geduwd = true; if (oy < ox) { const s = (a.Y - b.Y || 1) > 0 ? oy / 2 : -oy / 2; a.y += s; b.y -= s; } else { const s = a.X > b.X ? ox / 2 : -ox / 2; a.x += s; b.x -= s; } } for (const q of L) { q.x = Math.max(q.b / 2 + 4, Math.min(vrijR - q.b / 2 - 4, q.x)); q.y = Math.max(boven + q.h, Math.min(onder, q.y)); } if (!geduwd) break; }
    for (const q of L) { q.e.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; q.e.style.setProperty('--p', Math.max(0, Math.min(70, q.Y - q.y + 8)) + 'px'); }
    /* de kaart staat naast haar bordje; op een klein scherm vast onderaan */
    if (open && !kaart.hidden) { if (smal()) kaart.style.transform = ''; else { const q = L.find(q => q.k === open), b = kaart.offsetWidth, h = kaart.offsetHeight; if (q) { const r = q.x + q.b / 2 + 8, x = r + b < vrijR - 8 ? r : q.x - q.b / 2 - 8 - b, y = Math.max(boven, Math.min(onder - h, q.y - q.h / 2 - h / 2)); kaart.plek = [Math.max(8, x), y]; } else kaart.plek ??= [16, boven]; kaart.style.transform = `translate(${kaart.plek[0].toFixed(1)}px,${kaart.plek[1].toFixed(1)}px)`; } } }
  function vordering() { for (const i of laag.querySelectorAll('[data-deel]')) i.style.width = (vind(i.dataset.deel)?.deel ?? 0) * 100 + '%'; }
  const W = { ververs() { T = lees(); teken(); vordering(); }, vordering() { T = lees(); vordering(); }, stap, open: toon, sluit, lijst, voet, get toestand() { return T; }, get open_() { return open; } }; teken(); return W;
}
