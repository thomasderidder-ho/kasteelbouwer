/* Werk kiezen: bordjes in de wereld, een kaart per werk en een inklapbare werklijst.
   Dit blok staat los van het spel. Het weet niets van voorraad, regels of figuren, en tekent niets in 3D.

   maakWerkbord({ lees, zet, scherm, vlieg, ruimte, host })
     lees()            geeft de toestand, zie hieronder. Wordt enkel gelezen na ververs().
     zet(k, aantal)    de speler wil zoveel mensen op werk k. Het spel beslist wie gaat en roept daarna ververs().
     scherm(plek)      [x, z, hoogte boven de grond] wordt { x, y, voor, ver }: plaats op het scherm, voor de camera of niet, afstand in meter.
     vlieg(plek, r)    beweeg de camera erheen, r = afstand in meter.
     ruimte(px)        mag: op een klein scherm bedekt de kaart onderaan zoveel pixels; schuif het beeld dan op.
     host              waar het blok in komt (standaard body).
     zetEerst(k|null)  mag: de speler geeft werk k de vlag 'Eerst dit', of haalt ze weg. Zonder deze functie is er geen vlag.
     haalWeg(k)        mag: schrap een bouwplaats waar nog niets staat (werk met weg: true).
     bouw              mag: { kies(k), naar(i), draai(), bevestig(), stop() }: vrij bouwen. Zonder dit is er geen knop Bouwen.
   Terug: { ververs(), stap(), open(k), sluit(), lijst(aan), voet }.  stap() elk beeld: enkel de plaats van de bordjes.

   toestand = {
     fase: 'niets' | 'plan' | 'loopt'      niets = blok onzichtbaar; loopt = enkel verschuiven tussen werken die al bezig zijn
     vrij, handen: mensen zonder werk, mensen die kunnen werken
     vast: 'Twee mensen zorgen voor ...'   wat vanzelf loopt, één zin (mag leeg)
     buurten: [{ k, naam, plek, r }]       r = camera-afstand om de buurt te bekijken
     dringend: [k, ...]                    mag: het dringendste eerst; het blok toont er hoogstens drie. De reden staat in roep.
     eerst: k | null                       mag: het werk met de vlag
     bouwen: [{ k, naam, zin, waar, kost, beeld, film, nu, kan }]   mag: wat je vrij kan zetten; nu = het kan enkel in deze periode
     plaatsen: null | { naam, kan, reden, plekken: [{ plek, tekst, hier }], wacht, keuzes, draai, knop }   wacht = er is nog niets gezet, keuzes = [[{ naam, aan, doe }]] rijen knoppen, draai: false = niet te draaien, knop = tekst om te bevestigen   bezig met een plaats te kiezen: de bordjes maken dan plaats voor de goede plekken
     werken: [{ k, naam, buurt, groep, plek, r, aantal, max, stap, janee, zin, beeld, film, tekst, fout, nodig, roep, stof, kan, deel, vast, keuzes, acties, vlag, weg }]
     stand: [{ k, naam, s: goed | let | tekort, t, kort, doe }]     mag: vaste regels onder de raad: waar komen we tekort?
     raad: { wie, zin, waarom, knop, doe } | null     mag: wat nu het nuttigst is; staat stil bovenaan de lijst, of als één regel onderaan als de lijst dicht is
   }
   Met stappen (mag) wordt de balk onderaan een stappenplan, en opent elke stap haar eigen stuk van de lijst:
     stappen: [{ k, naam, kort, vrij, n, tekst, open }]     vrij en n: mensen vrij en in totaal (mag ontbreken, dan telt tekst)     open = vraagt nog een keuze     bij werken: van = de k van de stap waar dit werk bij hoort
     panelen: { [k]: { nodig: [{ naam, gevolg, hoe, klaar, doe }], geregeld, stand, raad, plek: [{ zin, waarom, knop, doe }], keuzes: [{ naam, zin, aan, doe }], onder: [{ tekst, doe }], bouwen } }     nodig = wat dit seizoen moet; al het andere staat onder 'Mag, als er handen over zijn'
     strook: { label, zin, k } | null     één regel als er niets open staat; k = de stap die opengaat     beurt, startvraag: [zin, ...]     wat nog open staat bij het starten; het blok vraagt het één keer per beurt
   staat = [{ naam, af, n }], reden, traag     bij een werk dat bezig is: wat er al staat, en waardoor het opschiet of stil ligt
   stap  = per hoeveel mensen je kiest (1 in een kamp, bv. 4 in een dorp)      janee = geen aantal te kiezen: het gebeurt (met max mensen) of niet
   tekst = wat dit aantal oplevert     fout = dit loopt zo mis     nodig = kort woord op het bordje als ander werk hierop wacht     roep = waarom dit werk nu aandacht vraagt
   beeld = adres van een beeld, film = het is een strook van acht momenten naast elkaar
   vlag  = dit werk kan de vlag krijgen     weg = mag geschrapt worden
   stof  = [{ naam, heeft, komt, vraag, van }]   van = sleutel van het werk dat het levert     zelf = tekst: dit halen de bouwers zelf, dus nooit een tekort     mist = tekst: dit is er nog niet
   kan   = { s: ja | deels | nee, t }   kan dit nu, in één woord; ook bij bouwen[]       deel = 0..1 vordering tijdens het seizoen
   mag ook: plek null = enkel in de lijst, geen bordje     vast = het aantal ligt vast of is er niet, dus geen min en plus
   keuzes = [{ naam, aan, doe }] naast elkaar op de kaart, bv. wat ze zoeken     acties = [{ tekst, doe, groot }] knoppen onderaan de kaart */
const maak = (html, doe) => { const t = document.createElement('template'); t.innerHTML = html.trim(); const e = t.content.firstChild; if (doe) e.addEventListener('click', doe); return e; };
const veilig = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const POP = '<svg viewBox="0 0 12 22" aria-hidden="true"><path d="M6 1a3.100 3.100 0 1 1 0 6.200A3.100 3.100 0 0 1 6 1zM1.500 21V12.500a4.500 4.500 0 0 1 9 0V21z"/></svg>';
const VLAG = '<svg class="wb-vlagje" viewBox="0 0 14 18" aria-hidden="true"><path d="M2 1v16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M3 2h10l-3 3.500 3 3.500H3z" fill="currentColor"/></svg>';
/* tekens van de stappen: hamer, mand, verrekijker */
const TEKEN = { werkers: '<path d="M4 20 13 11M10 6l3-3 8 8-3 3zM10 6l4 4"/>', verzamelaars: '<path d="M3 10h18l-2.500 10h-13zM7 10c0-8 10-8 10 0M9.500 13.500v3M14.500 13.500v3"/>', verkenners: '<circle cx="6.500" cy="16" r="3.500"/><circle cx="17.500" cy="16" r="3.500"/><path d="M10 15.500c1-1 3-1 4 0M3.500 14 6 6h3l1 8M20.500 14 18 6h-3l-1 8"/>' };
const mensen = n => n === 1 ? '1 persoon' : n + ' mensen';
/* één poppetje per keuze-eenheid: vol = werkt hier, leeg = kan er nog bij */
const poppen = w => { const n = Math.round(w.aantal / w.stap), m = Math.round(w.max / w.stap); return `<span class="wb-pop">${Array.from({ length: m }, (_, i) => `<i class="${i < n ? 'vol' : ''}">${POP}</i>`).join('')}</span>`; };

export function maakWerkbord({ lees, zet, scherm, vlieg, ruimte, zetEerst, haalWeg, bouw, host = document.body }) {
  const laag = maak('<div class="wb-laag"></div>'), kaart = maak('<section class="wb-kaart" hidden></section>'), rol = maak('<aside class="wb-lijst" aria-label="Werklijst" hidden></aside>'), voet = maak('<div class="wb-voet"></div>'), knop = maak('<button class="wb-knop" aria-expanded="false"></button>', () => lijst(!lijstAan)), vrij = maak('<div class="wb-vrij" aria-live="polite"></div>');
  const bouwKnop = maak('<button class="wb-knop" aria-expanded="false">Bouwen</button>', () => menu(!menuAan)), keus = maak('<aside class="wb-menu" aria-label="Wat wil je bouwen?" hidden></aside>'), plaats = maak('<section class="wb-plaats" hidden></section>');
  const strook = maak('<button class="wb-raadstrook" hidden></button>', () => { if (T.stappen && T.strook) { if (T.strook.k) naarStap(T.strook.k); } else lijst(true); }), rijStap = maak('<div class="wb-stappen" hidden></div>'), zeker = maak('<section class="wb-zeker" role="dialog" aria-label="Klaar om te starten?" hidden></section>'); let stapNu = null, gevraagd = null, zekerT = 0; voet.append(vrij, bouwKnop, knop, rijStap); host.append(laag, strook, zeker, kaart, rol, keus, plaats, voet);
  const B = {}, H = {}, G = [], dicht = {}; let orde = null, menuAan = false, bovenaan = new Set(); let T = lees(), open = null, lijstAan = false, buurtOpen = null, bedekt = 0;
  const smal = () => innerWidth < 760 || innerHeight < 480, vind = k => T.werken.find(w => w.k === k);
  /* hoogstens drie dingen zijn dringend; anders is niets het nog */
  const dringt = () => T.fase === 'plan' ? (T.dringend ?? []).slice(0, 3) : [];

  const vrijVoor = () => T.vrij; /* wie in een andere groep vrij is, springt vanzelf bij */

  /* ---------- wat mag? ---------- */
  const mag = (w, n) => !w.vast && n >= 0 && n <= w.max && n !== w.aantal && n - w.aantal <= Math.max(0, vrijVoor(w)) && (T.fase === 'plan' || (T.fase === 'loopt' && w.aantal > 0 && n > 0 && !w.janee));
  const doe = (w, n) => { if (mag(w, n)) zet(w.k, n); };
  /* de knoppen: min, aantal, plus; of één knop als er niets te tellen valt */
  function keuze(w, groot) { const r = maak(`<div class="wb-keuze ${groot ? 'groot' : ''}"></div>`);
    if (w.janee) { const aan = w.aantal > 0, b = maak(`<button class="wb-doen" aria-pressed="${aan}" aria-label="${veilig(w.naam)}">${groot ? aan ? 'Toch niet doen' : `Doen, met ${w.max === 2 ? 'twee' : w.max}` : aan ? 'Ja' : 'Nee'}</button>`, () => doe(w, aan ? 0 : w.max)); b.disabled = !mag(w, aan ? 0 : w.max); r.append(b); return r; }
    const min = maak(`<button aria-label="${veilig(w.naam)}: minder">−</button>`, () => doe(w, w.aantal - w.stap)), plus = maak(`<button aria-label="${veilig(w.naam)}: meer">+</button>`, () => doe(w, w.aantal + w.stap)); min.disabled = !mag(w, w.aantal - w.stap); plus.disabled = !mag(w, w.aantal + w.stap); r.append(min, maak(`<b>${w.aantal}</b>`), plus); return r; }
  const beeld = w => w.beeld ? `<i class="wb-beeld ${w.film ? 'film' : ''}" style="background-image:url(${w.beeld})"></i>` : '';

  const kiesrij = w => { const u = maak('<div class="wb-kies"></div>'); for (const q of w.keuzes) u.append(maak(`<button aria-pressed="${!!q.aan}">${veilig(q.naam)}</button>`, q.doe)); return u; };

  /* ---------- de kaart van één werk ---------- */
  function tekenKaart() { const w = open && vind(open); kaart.hidden = !w; if (!w) return;
    const vol = w.max - w.aantal > 0 && vrijVoor(w) < (w.janee ? w.max - w.aantal : w.stap);
    kaart.replaceChildren(maak(`<header>${beeld(w)}<h2>${veilig(w.naam)}</h2></header>`), maak(`<p>${veilig(w.zin)}</p>`), ...(w.keuzes?.length > 1 ? [kiesrij(w)] : []), ...(w.vast ? [] : [keuze(w, true)]), ...(w.reden || w.kan?.s === 'nee' && T.fase === 'plan' ? [] : [maak(`<p class="wb-uit ${w.fout ? 'fout' : ''}">${veilig(w.tekst) || '&nbsp;'}</p>`)]));
    if (w.reden) kaart.append(maak(`<p class="wb-uit ${w.traag ? 'fout' : ''}">${veilig(w.reden)}</p>`)); if (w.staat) kaart.append(staatLijst(w));
    if (T.fase === 'plan' && (w.stof?.length || w.kan)) { const u = stofLijst(w); if (u.firstChild) kaart.append(u); }
    if (w.vlag && zetEerst) { const aan = T.eerst === w.k; kaart.append(maak(`<button class="wb-eerst" aria-pressed="${aan}">${VLAG}<span>Eerst dit${aan ? '<small>Krijgt eerst materiaal en wie vrijkomt</small>' : ''}</span></button>`, () => zetEerst(aan ? null : w.k))); }
    if (w.weg && haalWeg && T.fase === 'plan') kaart.append(maak('<button class="wb-weg">Toch niet hier bouwen</button>', () => { sluit(); haalWeg(w.k); }));
    if (vol && !w.vast) kaart.append(maak(`<p class="wb-vol">${vrijVoor(w) ? `Er ${vrijVoor(w) === 1 ? 'is' : 'zijn'} maar ${mensen(vrijVoor(w))} vrij.` : 'Niemand is nog vrij. Haal eerst ergens iemand weg.'}</p>`));
    if (w.acties?.length) { const u = maak('<div class="wb-acties"></div>'); for (const a of w.acties) u.append(maak(`<button class="${a.groot ? 'groot' : ''}">${veilig(a.tekst)}</button>`, a.doe)); kaart.append(u); }
    kaart.firstChild.append(maak('<button class="wb-dicht" aria-label="Sluiten">×</button>', () => sluit())); }

  /* wat er al staat en wat nog moet */
  function staatLijst(w) { const u = maak('<ul class="wb-staat"></ul>'); for (const s of w.staat) u.append(maak(`<li class="${s.af >= s.n ? 'af' : ''}"><b>${veilig(s.naam)}</b><i><u style="width:${Math.round(s.af / s.n * 100)}%"></u></i><span>${s.af >= s.n ? 'staat er' : s.af ? `${Math.round(s.af / s.n * 100)} %` : 'moet nog'}</span></li>`)); return u; }
  /* wat het vraagt naast wat er ligt; wat ontbreekt is een knop naar het werk dat het levert */
  function stofLijst(w) { const u = maak('<div class="wb-stof"></div>'); if (w.kan && !w.reden) u.append(kanWoord(w.kan)); for (const s of w.stof ?? []) { const m = s.mist || !s.zelf && s.vraag > s.heeft + s.komt; if (w.staat && !m) continue; const t = s.mist || s.zelf || `${s.heeft} van ${s.vraag}${s.komt ? `, ${s.komt} ${s.komt === 1 ? 'komt' : 'komen'} erbij` : ''}`;
      u.append(m && vind(s.van) ? maak(`<button class="mis"><b>${veilig(s.naam)}</b><span>${veilig(t)}</span><i aria-hidden="true">›</i></button>`, () => toon(s.van)) : maak(`<p class="${m ? 'mis' : s.zelf && s.heeft < s.vraag ? 'zelf' : 'er'}"><b>${veilig(s.naam)}</b><span>${veilig(t)}</span></p>`)); } return u; }
  const kanWoord = k => maak(`<strong class="wb-kan ${k.s}">${veilig(k.t)}</strong>`);

  /* ---------- de raad: één tegelijk, zonder iets te onderbreken ---------- */
  function raadBlok(A) { const u = maak(`<section class="wb-raad"><small>${veilig(A.wie)}</small><b>${veilig(A.zin)}</b>${A.waarom ? `<p>${veilig(A.waarom)}</p>` : ''}</section>`); if (A.knop) u.append(maak(`<button>${veilig(A.knop)}</button>`, A.doe)); return u; }
  function standBlok(L) { const u = maak('<section class="wb-stand"><h3>Waar komen we tekort?</h3></section>'); const ok = L.filter(q => q.s === 'goed'); for (const q of L) if (q.s !== 'goed') u.append(maak(`<button class="${q.s}"><i aria-hidden="true">${{ goed: '✓', let: '!', tekort: '!' }[q.s]}</i><span><b>${veilig(q.naam)}</b><small>${veilig(q.t)}</small></span></button>`, q.doe)); if (ok.length) { const r = maak('<div class="wb-orde"></div>'); for (const q of ok) { const aan = orde === q.k; r.append(maak(`<button aria-expanded="${aan}"><i aria-hidden="true">✓</i><b>${veilig(q.naam)}</b>${q.kort ? `<small>${veilig(q.kort)}</small>` : ''}</button>`, () => { orde = aan ? null : q.k; if (!aan && q.k === 'water') q.doe(); teken(); })); } u.append(r); const q = ok.find(q => q.k === orde); if (q) u.append(maak(`<p>${veilig(q.t)}</p>`)); } return u; }
  /* ---------- de stappen van het seizoen, onderaan ---------- */
  function tekenStappen() { const aan = !!T.stappen && T.fase === 'plan'; voet.classList.toggle('stap', aan); rijStap.hidden = !aan; vrij.hidden = knop.hidden = aan; if (aan) bouwKnop.hidden = true; if (!aan || T.plaatsen) zeker.hidden = true; host.classList.toggle('wb-verkent', aan && lijstAan && stapNu === 'verkenners'); if (!aan) return;
    T.stappen.forEach((s, i) => { const e = rijStap.children[i] ?? rijStap.appendChild(maak('<button></button>')), op = lijstAan && stapNu === s.k; e.onclick = () => op ? lijst(false) : naarStap(s.k); e.className = `wb-stap ${s.staat}`; e.setAttribute('aria-expanded', op);
      e.innerHTML = `<i aria-hidden="true"><svg viewBox="0 0 24 24">${TEKEN[s.k] ?? ''}</svg>${{ klaar: '<em>✓</em>', moet: '<em>!</em>' }[s.staat] ?? ''}</i><b>${veilig(s.naam)}</b><small>${veilig(s.kort)}</small>`; }); voet.querySelector('.wb-begin')?.classList.toggle('wacht', T.stappen.some(s => s.staat === 'moet')); }
  function naarStap(k) { stapNu = k; lijstAan = true; open = null; menuAan = false; zeker.hidden = true; rol.scrollTop = 0; teken(); }
  /* starten met iets open: één keer vragen of dat de bedoeling is */
  voet.addEventListener('click', e => { const b = e.target.closest('.wb-begin'); if (!b || !T.stappen || !T.startvraag?.length || gevraagd === T.beurt) return; if (!zeker.hidden && performance.now() - zekerT > 800) { gevraagd = T.beurt; zeker.hidden = true; return; } /* nog eens op Begin duwen is ook ja */ e.stopPropagation(); e.preventDefault(); if (!zeker.hidden) return; zekerT = performance.now(); lijstAan = false; open = null; teken();
    const d = maak('<div></div>'), eerst = T.stappen.find(s => s.open); d.append(maak('<button>Toch starten</button>', () => { gevraagd = T.beurt; zeker.hidden = true; b.click(); }), maak('<button class="groot">Nog even kijken</button>', () => { zeker.hidden = true; if (eerst) naarStap(eerst.k); })); const u = maak('<ul></ul>'); for (const z of T.startvraag) u.append(maak(`<li>${veilig(z)}</li>`)); zeker.replaceChildren(maak('<h2>Is dat de bedoeling?</h2>'), u, d); zeker.hidden = false; strook.hidden = true; }, true);
  /* het stuk van de lijst dat bij een stap hoort */
  function tekenPaneel() { const s = T.stappen.find(s => s.k === stapNu) ?? T.stappen[0], P = T.panelen[s.k], y = rol.scrollTop, W = T.werken.filter(w => w.van === s.k && !P.nodig?.some(q => q.werk === w.k)); stapNu = s.k; rol.replaceChildren(maak(`<header class="wb-kop"><h2>${veilig(s.naam)}</h2><small>${veilig(s.vrij == null ? s.tekst : s.vrij ? `${s.vrij} van ${s.n} vrij` : 'iedereen heeft werk')}</small></header>`)); rol.firstChild.append(maak('<button class="wb-dicht" aria-label="Sluiten">×</button>', () => lijst(false)));
    if (P.keuzes) { const u = maak('<div class="wb-wijzen"></div>'); for (const q of P.keuzes) u.append(maak(`<button aria-pressed="${!!q.aan}"><b>${veilig(q.naam)}</b><small>${veilig(q.zin)}</small></button>`, q.doe)); rol.append(u); }
    if (P.nodig) { rol.append(maak('<h3 class="wb-moet">Dit moet</h3>')); const u = maak('<ul class="wb-nodig"></ul>'); for (const q of P.nodig) u.append(maak(`<li class="${q.klaar ? 'klaar' : ''}"></li>`)), u.lastChild.append(maak(`<button><i aria-hidden="true">${q.klaar ? '✓' : '!'}</i><span><b>${veilig(q.naam)}</b><small>${veilig(q.klaar ? q.hoe || 'Geregeld.' : [q.gevolg, q.hoe].filter(Boolean).join(' '))}</small>${!q.klaar && q.doe && !(vind(q.werk) && !vind(q.werk).vast) ? '<em>Regel dit</em>' : ''}</span></button>`, q.doe)), vind(q.werk) && !vind(q.werk).vast && u.lastChild.append(keuze(vind(q.werk))); if (P.nodig.length) rol.append(u); if (P.geregeld) rol.append(maak(`<p class="wb-geregeld">${veilig(P.geregeld)}</p>`)); }
    if (P.nodig) { rol.append(maak('<h3 class="wb-magh">Dit mag</h3>')); if (P.raad) rol.append(raadBlok(P.raad)); for (const q of P.plek ?? []) { const b = maak(`<div class="wb-plekraad"><small>Past bij deze plek</small><b>${veilig(q.zin)}</b><p>${veilig(q.waarom)}</p></div>`); b.append(maak(`<button>${veilig(q.knop)}</button>`, q.doe)); rol.append(b); } if (P.bouwen && T.bouwen?.length) rol.append(maak('<button class="wb-iets">Iets bouwen</button>', () => { lijstAan = !smal() && lijstAan; menu(true); }));
      for (const g of [...new Set(W.map(w => w.groep))]) { const L = W.filter(w => w.groep === g); if (!L.length) continue; const u = maak('<ul></ul>'); L.forEach(w => u.append(rij(w))); rol.append(maak(`<h3>${veilig(g)}</h3>`), u); } }
    if (P.stand?.length) rol.append(chips(P.stand));
    if (P.onder?.length) { const u = maak('<div class="wb-onder"></div>'); for (const q of P.onder) u.append(maak(`<button>${veilig(q.tekst)}</button>`, q.doe)); rol.append(u); } if (P.voet) rol.append(maak(`<p>${veilig(P.voet)}</p>`)); rol.scrollTop = y; }
  /* hoe staan we ervoor? korte tekens; een tik toont de zin erbij */
  function chips(L) { const v = maak('<section class="wb-stand"></section>'), r = maak('<div class="wb-orde"></div>'), q = L.find(q => q.k === orde); for (const c of L) r.append(maak(`<button class="${c.s}" aria-expanded="${orde === c.k}"><i aria-hidden="true">${c.s === 'goed' ? '✓' : '!'}</i><b>${veilig(c.naam)}</b>${c.kort ? `<small>${veilig(c.kort)}</small>` : ''}</button>`, () => { orde = orde === c.k ? null : c.k; teken(); })); v.append(r); if (q) { v.append(maak(`<p>${veilig(q.t)}</p>`)); if (q.k === 'water') v.append(maak('<button class="wb-toon">Toon waar</button>', q.doe)); } return v; }
  function tekenRaad() { if (T.stappen && T.fase === 'plan') { const S = !T.plaatsen && !lijstAan && !open && !menuAan && zeker.hidden ? T.strook : null; strook.hidden = !S; if (S) { strook.className = `wb-raadstrook st ${S.staat}`; strook.innerHTML = `<small>${veilig(S.label)}</small><span>${veilig(S.zin)}</span>${S.k ? '<i aria-hidden="true">›</i>' : ''}`; } return; }
    const A = T.fase === 'plan' && !T.plaatsen && !lijstAan && !open && !menuAan ? T.raad : null; strook.hidden = !A; if (A) strook.innerHTML = `<small>Raad</small><span>${veilig(A.zin)}</span><i aria-hidden="true">›</i>`; }

  /* ---------- de werklijst ---------- */
  function rij(w, metReden) { const r = maak(`<li class="${w.aantal ? 'bezet' : ''} ${open === w.k ? 'open' : ''}"></li>`); r.append(maak(`<button class="wb-naar">${beeld(w)}<span><b>${T.eerst === w.k ? VLAG : ''}${veilig(w.naam)}</b><small class="${w.fout || metReden ? 'fout' : ''}">${veilig(metReden ? w.roep || w.nodig || w.tekst : w.tekst)}</small></span></button>`, () => toon(w.k))); if (!w.vast) r.append(keuze(w)); return r; }
  function tekenLijst() { const roept = T.fase !== 'plan' ? [] : T.dringend ? dringt().map(vind) : T.werken.filter(w => w.fout || w.nodig || w.roep); knop.innerHTML = `Werklijst${roept.length ? `<em>${roept.length}</em>` : ''}`; knop.setAttribute('aria-expanded', lijstAan); rol.hidden = !lijstAan; if (!lijstAan) return; if (T.stappen && T.fase === 'plan') return tekenPaneel(); const y = rol.scrollTop; rol.replaceChildren(); if (T.fase === 'plan' && T.raad) rol.append(raadBlok(T.raad)); if (T.fase === 'plan' && T.stand) rol.append(standBlok(T.stand));
    const L = T.fase === 'loopt' ? T.werken.filter(w => w.aantal) : T.werken, stuk = (titel, W, o = {}) => { if (!W.length) return; const u = maak('<ul></ul>'); W.forEach(w => u.append(rij(w, o.reden))); rol.append(maak(`<h3>${veilig(titel)}</h3>`), u); };
    /* wat dringend is staat bovenaan, en blijft daar tot de lijst weer dichtgaat: anders verspringt de rij onder je vinger */
    const top = T.fase === 'plan' && T.dringend ? T.werken.filter(w => bovenaan.has(w.k)) : []; if (T.dringend && T.fase === 'plan') { const nu = dringt(); for (const k of nu) if (!bovenaan.has(k)) { bovenaan.add(k); top.push(vind(k)); } const u = maak('<ul></ul>'); top.forEach(w => u.append(rij(w, nu.includes(w.k)))); if (top.length) rol.append(maak('<h3 class="wb-dring">Dringend</h3>'), u); }
    if (T.buurten.length > 1) { if (T.fase === 'plan' && !T.dringend) stuk('Vraagt aandacht', roept, { reden: true });
      for (const b of T.buurten) { const W = L.filter(w => w.buurt === b.k); if (!W.length) continue; const aan = buurtOpen === b.k, n = W.reduce((s, w) => s + w.aantal, 0); rol.append(maak(`<button class="wb-buurtrij" aria-expanded="${aan}"><b>${veilig(b.naam)}</b><small>${n ? mensen(n) : 'niemand'}</small></button>`, () => { buurtOpen = aan ? null : b.k; if (!aan) { open = null; vlieg(b.plek, b.r); } teken(); })); if (aan) { const u = maak('<ul></ul>'); W.forEach(w => u.append(rij(w))); rol.append(u); } } }
    else for (const g of [...new Set(L.map(w => w.groep))]) stuk(g, L.filter(w => w.groep === g && !top.includes(w)));
    if (T.vast) rol.append(maak(`<p>${veilig(T.vast)}</p>`)); rol.scrollTop = y; }

  /* ---------- de bordjes ---------- */
  /* met stappen: enkel wat moet en waar gewerkt wordt. Wat nog mag, komt in beeld als je die stap opent */
  const inBeeld = w => !T.stappen || w.aantal && !(w.vast && w.k === 'verkenners') || dringt().includes(w.k) || w.k === open || w.vlag || lijstAan && w.van === stapNu;
  function tekenBorden() { const drang = dringt(), zie = T.fase === 'niets' || T.plaatsen ? [] : T.werken.filter(w => w.plek && (T.fase === 'plan' ? inBeeld(w) : w.aantal)), er = new Set(zie.map(w => w.k)); for (const k in B) if (!er.has(k)) { B[k].remove(); delete B[k]; }
    for (const w of zie) { const e = B[w.k] ??= laag.appendChild(maak(`<div class="wb-bord"><button data-werk="${veilig(w.k)}"></button></div>`)), p = e.firstChild; p.onclick ??= () => toon(w.k, true); e.className = `wb-bord ${w.aantal ? 'bezet' : ''} ${w.fout ? 'fout' : ''} ${drang.includes(w.k) ? 'dringend' : ''} ${open === w.k ? 'open' : ''}`; p.setAttribute('aria-label', `${w.naam}, ${T.eerst === w.k ? 'eerst dit, ' : ''}${drang.includes(w.k) ? 'dringend: ' + (w.roep || w.nodig || w.tekst) + ', ' : ''}${w.aantal ? mensen(w.aantal) : 'niemand'}`);
      p.innerHTML = `${beeld(w)}<span><b>${T.eerst === w.k ? VLAG : ''}${veilig(w.naam)}</b>${drang.includes(w.k) && !w.aantal ? `<small>${veilig(w.roep || w.nodig || w.tekst)}</small>` : w.aantal ? T.fase === 'loopt' ? `<u><i data-deel="${veilig(w.k)}"></i></u>` : w.janee ? `<small class="ja">${mensen(w.aantal)}</small>` : poppen(w) : w.nodig || w.roep ? `<small class="nodig">${veilig(w.nodig || w.roep)}</small>` : ''}</span>`; e.maat = null; }
    for (const b of T.buurten) { if (T.fase === 'niets') { H[b.k]?.remove(); delete H[b.k]; continue; } const W = zie.filter(w => w.buurt === b.k), n = W.reduce((s, w) => s + w.aantal, 0), e = H[b.k] ??= laag.appendChild(maak('<div class="wb-bord wb-buurt"><button></button></div>')), roept = T.dringend ? W.filter(w => drang.includes(w.k)).length : W.filter(w => w.fout || w.nodig || w.roep).length; e.firstChild.onclick ??= () => { buurtOpen = b.k; open = null; vlieg(b.plek, b.r); teken(); }; e.firstChild.innerHTML = `<span><b>${veilig(b.naam)}</b><small>${n ? mensen(n) + ' aan het werk' : 'niemand aan het werk'}</small></span>${roept && T.fase === 'plan' ? `<em>${roept}</em>` : ''}`; e.maat = null; } }
  /* ---------- vrij bouwen: eerst wat, dan waar ---------- */
  function tekenBouw() { const P = T.plaatsen; bouwKnop.hidden = !bouw || !T.bouwen?.length || T.fase !== 'plan'; if (bouwKnop.hidden || P) menuAan = false; bouwKnop.setAttribute('aria-expanded', menuAan); keus.hidden = !menuAan;
    if (menuAan) keus.replaceChildren(maak('<h2>Wat wil je bouwen?</h2>'), ...T.bouwen.map(b => maak(`<button class="wb-wat">${beeld(b)}<span><b>${veilig(b.naam)}</b><small>${veilig(b.zin)}</small>${b.kan ? `<strong class="wb-kan ${b.kan.s}">${veilig(b.kan.t)}</strong>` : ''}<small class="kost">${veilig(b.kost)}</small>${b.nu ? '<small class="nu">Kan enkel nu</small>' : ''}</span></button>`, () => { menuAan = false; open = null; lijstAan = false; bouw.kies(b.k); })));
    plaats.hidden = !P; while (G.length > (P?.plekken.length ?? 0)) G.pop().remove(); if (!P) { plaats.replaceChildren(); plaats.rijen = null; return; }
    P.plekken.forEach((q, i) => { const e = G[i] ??= laag.appendChild(maak('<div class="wb-bord wb-plek"><button></button></div>')); e.firstChild.onclick = () => bouw.naar(i); e.hidden = !!q.hier; if (e.firstChild.textContent !== q.tekst) { e.firstChild.textContent = q.tekst; e.maat = null; } });
    if (!plaats.firstChild) { const d = maak('<div></div>'); d.append(maak('<button class="wb-stop">Stop</button>', () => bouw.stop()), maak('<button class="wb-draai">Draaien</button>', () => bouw.draai()), maak('<button class="wb-hier">Hier bouwen</button>', () => bouw.bevestig())); plaats.append(maak('<p aria-live="polite"></p>'), maak('<section></section>'), d); }
    plaats.className = `wb-plaats ${P.wacht ? 'wacht' : P.kan ? 'kan' : 'nee'}`; plaats.firstChild.innerHTML = `<b>${veilig(P.kop ?? P.naam + (P.wacht ? '' : P.kan ? ': kan hier' : ': kan hier niet'))}</b><span>${veilig(P.wacht || P.reden)}</span>`; const hier = plaats.querySelector('.wb-hier'); hier.disabled = !P.kan; hier.textContent = P.knop || 'Hier bouwen'; plaats.querySelector('.wb-draai').hidden = P.draai === false;
    const rijen = P.keuzes ?? [], sleutel = JSON.stringify(rijen); if (plaats.rijen !== sleutel) { plaats.rijen = sleutel; plaats.children[1].replaceChildren(...rijen.map(r => kiesrij({ keuzes: r }))); } }
  function menu(aan) { menuAan = aan; if (aan) { open = null; if (innerWidth < 1500) lijstAan = false; /* anders ligt het menu over de lijst */ } teken(); }
  function tekenVrij() { voet.hidden = T.fase === 'niets' || !!T.plaatsen; const e = T.werken[0]?.stap ?? 1, n = Math.ceil(T.vrij / e); vrij.innerHTML = `<b>${T.vrij} vrij</b>${n && e > 1 ? `<small>${n === 1 ? '1 ploeg' : n + ' ploegen'} van ${e}</small>` : n && n <= 14 ? `<span class="wb-pop">${`<i class="vol">${POP}</i>`.repeat(n)}</span>` : ''}`; vrij.classList.toggle('op', !T.vrij); }
  function teken() { if (T.fase === 'niets' || T.plaatsen) { open = null; lijstAan = false; } if (!lijstAan) bovenaan.clear(); if (open && !(vind(open) && (T.fase === 'plan' || vind(open).aantal))) open = null; tekenBouw(); tekenBorden(); tekenKaart(); tekenLijst(); tekenVrij(); tekenStappen(); tekenRaad(); host.classList.toggle('wb-lijstaan', lijstAan); host.classList.toggle('wb-kaartaan', !!open); const px = T.plaatsen ? plaats.offsetHeight : open && innerWidth < 760 ? kaart.offsetHeight : 0; if (px !== bedekt) { bedekt = px; ruimte?.(px); } }

  /* naar een werk: vanuit de lijst vliegt de camera erheen, op een bordje tikken laat de camera staan */
  function toon(k, hier) { const w = vind(k); if (!w) return; if (hier && open === k) return sluit(); open = k; menuAan = false; if (T.buurten.length > 1) buurtOpen = w.buurt; if (!hier) { if (w.plek) vlieg(w.plek, w.r ?? 22); if (smal()) lijstAan = false; } else if (smal() && lijstAan) lijstAan = false; teken(); }
  function sluit() { open = null; teken(); }
  function lijst(aan) { lijstAan = aan; if (aan && T.stappen) { stapNu ??= T.stappen.find(s => s.open)?.k ?? T.stappen[0].k; zeker.hidden = true; } if (aan && smal()) { open = null; menuAan = false; } teken(); }
  addEventListener('keydown', e => { if (e.key === 'Escape') T.plaatsen ? bouw.stop() : menuAan ? menu(false) : open ? sluit() : lijst(false); });

  /* ---------- elk beeld: bordjes op hun plek ---------- */
  function stap() { if (T.fase === 'niets') return; const L = [], maat = e => { if (!e.maat || e.scherm !== innerWidth) { e.maat = [e.firstChild.offsetWidth, e.firstChild.offsetHeight]; e.scherm = innerWidth; } return e.maat; };
    /* een buurt die ver weg ligt, is één bordje; de marge voorkomt dat het heen en weer springt */
    const grens = (innerWidth < 760 ? .75 : 1) * 105; for (const b of T.buurten) { const p = scherm(b.plek); dicht[b.k] = p.ver > Math.max(grens, (b.r ?? 0) * 1.35) * (dicht[b.k] ? .94 : 1.06); H[b.k].hidden = !dicht[b.k] || !p.voor; if (!H[b.k].hidden) L.push({ e: H[b.k], x: p.x, y: p.y, ver: p.ver }); }
    for (const w of T.werken) { const e = B[w.k]; if (!e) continue; if (dicht[w.buurt]) { e.hidden = true; continue; } const p = scherm(w.plek); e.hidden = !p.voor; if (p.voor) L.push({ e, k: w.k, x: p.x, y: p.y, ver: p.ver }); }
    if (T.plaatsen) T.plaatsen.plekken.forEach((q, i) => { if (q.hier) return; const p = scherm(q.plek); G[i].hidden = !p.voor; if (p.voor) L.push({ e: G[i], x: p.x, y: p.y, ver: p.ver }); });
    const vrijR = lijstAan && !smal() ? rol.getBoundingClientRect().left - 8 : innerWidth - (innerWidth < 760 && T.stappen ? 74 : 0), boven = innerHeight < 480 ? 44 : 66, onder = innerHeight - (T.plaatsen ? plaats.offsetHeight + 34 : (innerHeight < 480 ? 58 : 76) + (strook.hidden ? 0 : strook.offsetHeight + 6));
    const kn = document.getElementById('knoppen')?.getBoundingClientRect(), zuil = kn && kn.height > kn.width ? kn : null, rechts = q => zuil && q.y - q.h < zuil.bottom ? Math.min(vrijR, zuil.left) : vrijR; const li = document.getElementById('links')?.getBoundingClientRect(), hoog = q => li && li.height > 8 && innerWidth < 760 && q.x - q.b / 2 < li.right ? Math.max(boven, li.bottom + 4) : boven; const links = q => li && li.height > 8 && innerWidth >= 760 && q.y - q.h < li.bottom && q.y > li.top ? li.right : 0;   // op een smal scherm staan de knoppen in een zuil: geen bordje eronder
    for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.e.hidden = false; if (q.x < -40 || q.x > vrijR + 40 || q.y < -20 || q.y > innerHeight + 60) { q.e.hidden = true; L.splice(i, 1); continue; } [q.b, q.h] = maat(q.e); q.b += 6; q.h += 7; q.X = q.x; q.Y = q.y; }
    const laag_ = innerHeight < 480; /* een liggende telefoon heeft plaats opzij, niet boven elkaar */ for (let r = 0; r < (laag_ ? 160 : 70); r++) { let geduwd = false; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], ox = (a.b + b.b) / 2 - Math.abs(a.x - b.x), oy = a.y > b.y ? a.h - (a.y - b.y) : b.h - (b.y - a.y); if (ox <= 0 || oy <= 0) continue; geduwd = true; if (laag_ && r > 12 ? r % 5 === 0 : oy < ox || r > 12) { const s = (a.Y - b.Y || 1) > 0 ? oy / 2 : -oy / 2; a.y += s; b.y -= s; } else { const s = a.X > b.X ? ox / 2 : -ox / 2; a.x += s; b.x -= s; } } for (const q of L) { q.x = Math.max(links(q) + q.b / 2 + 4, Math.min(rechts(q) - q.b / 2 - 4, q.x)); q.y = Math.max(hoog(q) + q.h, Math.min(onder, q.y)); } if (!geduwd && r) break; }
    for (const q of L) { q.e.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; q.e.style.setProperty('--p', Math.max(0, Math.min(70, q.Y - q.y + 8)) + 'px'); }
    /* de kaart staat naast haar bordje; op een klein scherm vast onderaan */
    if (open && !kaart.hidden) { if (smal()) kaart.style.transform = ''; else { const q = L.find(q => q.k === open), b = kaart.offsetWidth, h = kaart.offsetHeight; if (q) { const r = q.x + q.b / 2 + 8, x = r + b < vrijR - 8 ? r : q.x - q.b / 2 - 8 - b, y = Math.max(boven, Math.min(onder - h, q.y - q.h / 2 - h / 2)); kaart.plek = [Math.max(8, x), y]; } else kaart.plek ??= [16, boven]; kaart.style.transform = `translate(${kaart.plek[0].toFixed(1)}px,${kaart.plek[1].toFixed(1)}px)`; } } }
  function vordering() { for (const i of laag.querySelectorAll('[data-deel]')) i.style.width = (vind(i.dataset.deel)?.deel ?? 0) * 100 + '%'; }
  const W = { ververs() { T = lees(); teken(); vordering(); }, vordering() { const f = T.fase; T = lees(); if (T.fase !== f || (T.fase === 'loopt' && T.werken.some(w => w.plek && w.aantal && !B[w.k])) || Object.keys(B).some(k => !vind(k))) teken(); vordering(); }, stap, open: toon, sluit, lijst, menu, stap_: naarStap, voet, get toestand() { return T; }, get open_() { return open; } }; teken(); return W;
}
