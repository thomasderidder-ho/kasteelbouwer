/* Taken en bewoners, zonder scherm: wie er zijn, wat er te doen is, wat er in voorraad ligt en wat een verdeling oplevert.
   De vier dummy's tonen allemaal dit ene plan. Alle getallen zijn voorbeeldwaarden: de echte regels komen uit de spelronde. */
export const MENSEN = [
  { id: 0, naam: 'Verkenner', goed: 'verkennen' }, { id: 1, naam: 'Houthakker', goed: 'bouwhout' }, { id: 2, naam: 'Plantenkenner', goed: 'eten' }, { id: 3, naam: 'Drager', goed: 'knothout' },
  { id: 4, naam: 'Herder', goed: 'geiten' }, { id: 5, naam: 'Vlechter', goed: 'twijgen' }, { id: 6, naam: 'Rietsnijder', goed: 'riet' }, { id: 7, naam: 'Bouwer', goed: 'hut' },
  { id: 8, naam: 'Jongen', kind: true }, { id: 9, naam: 'Meisje', kind: true }, { id: 10, naam: 'Boer', goed: 'akker' }, { id: 11, naam: 'Oude vrouw', goed: 'vuur', rustig: true },
];
/* soort: vast = moet elk seizoen en loopt vanzelf door; de rest kies je. geeft = opbrengst per persoon per seizoen. vraagt = materiaal voor het hele werk, werk = aantal mensen dat het in één seizoen klaar krijgt */
export const TAKEN = [
  { k: 'geiten', naam: 'Geiten hoeden', soort: 'vast', max: 1, zin: 'Melk, en geen geiten die weglopen.' },
  { k: 'eten', naam: 'Eten zoeken', soort: 'vast', max: 3, geeft: ['eten', 1], zin: 'Kastanjes, noten en vis.' },
  { k: 'vuur', naam: 'Vuur en water', soort: 'vast', max: 1, zin: 'Het vuur mag niet uitgaan.' },
  { k: 'hut', naam: 'Hut bouwen', soort: 'bouwen', max: 4, werk: 4, vraagt: { bouwhout: 6, twijgen: 8, riet: 10 }, zin: 'Drie mensen slapen er droog en warm.' },
  { k: 'afdak', naam: 'Afdak dichtmaken', soort: 'bouwen', max: 2, werk: 2, vraagt: { knothout: 6, twijgen: 4 }, zin: 'Minder warm dan een hut, wel uit de wind.' },
  { k: 'bouwhout', naam: 'Bouwhout halen', soort: 'halen', max: 3, geeft: ['bouwhout', 2], ezel: true, zin: 'Lange, zware stammen. Traag, zelfs met de ezel.' },
  { k: 'knothout', naam: 'Knothout kappen', soort: 'halen', max: 2, geeft: ['knothout', 4], zin: 'Stevige takken voor lichte bouwsels.' },
  { k: 'twijgen', naam: 'Twijgen snijden', soort: 'halen', max: 2, geeft: ['twijgen', 6], zin: 'Om te vlechten: wanden, manden, omheining.' },
  { k: 'riet', naam: 'Riet snijden', soort: 'halen', max: 2, geeft: ['riet', 6], zin: 'Voor het dak van een hut.' },
  { k: 'brandhout', naam: 'Brandhout hakken', soort: 'halen', max: 2, geeft: ['brandhout', 4], zin: 'De winter vraagt er zes.' },
  { k: 'akker', naam: 'Akker zaaien', soort: 'land', max: 2, werk: 2, nu: true, zin: 'Kan enkel nu. Oogst volgend jaar.' },
  { k: 'verkennen', naam: 'Verkennen', soort: 'land', max: 2, werk: 2, zin: 'Wat ligt er voorbij de beek?' },
];
export const TAAK = Object.fromEntries(TAKEN.map(t => [t.k, t]));
export const STOF = { bouwhout: 'Bouwhout', knothout: 'Knothout', twijgen: 'Twijgen', riet: 'Riet', brandhout: 'Brandhout', eten: 'Eten' };
export const stuks = (n, q) => n + ' ' + { bouwhout: ['stam', 'stammen'], knothout: ['bundel knothout', 'bundels knothout'], twijgen: ['bundel twijgen', 'bundels twijgen'], riet: ['bos riet', 'bossen riet'], brandhout: ['mand brandhout', 'manden brandhout'], eten: ['plank eten', 'planken eten'] }[q][n === 1 ? 0 : 1];
export const NODIG = { brandhout: 6, eten: 2 };   // los van wat je bouwt: brandhout voor de winter, twee planken eten voor dit seizoen
/* alles wat gebouwd wordt, ook wat de speler er zelf bij zet (M.nieuw) */
const BOUW = () => TAKEN.filter(t => t.vraagt).map(t => t.k), HET = k => TAAK[k].lid ?? (k === 'hut' ? 'de hut' : 'het afdak'), groot = q => q[0].toUpperCase() + q.slice(1);
const BEGIN = () => ({ voorraad: { bouwhout: 2, knothout: 2, twijgen: 4, riet: 2, brandhout: 2, eten: 3 }, wie: { 4: 'geiten', 2: 'eten', 11: 'vuur' }, af: { hut: 0, afdak: 0 } });

export function maakModel() {
  let s = BEGIN(); const oren = new Set(), M = { fase: 'plan', t: 0, eerst: null, neen: new Set(), klaar: new Set() };
  const roep = () => { for (const f of oren) f(M); };
  M.bij = f => oren.add(f); M.roep = roep;
  M.taakVan = id => s.wie[id] || null; M.ploeg = k => MENSEN.filter(m => s.wie[m.id] === k); M.vrij = () => MENSEN.filter(m => !m.kind && !s.wie[m.id]); M.voorraad = () => s.voorraad;
  /* wie kan dit? de oude vrouw doet enkel licht werk, kinderen gaan hun eigen gang */
  M.kan = (id, k) => { const m = MENSEN[id]; return !m.kind && (!m.rustig || k === 'vuur' || k === 'eten'); };
  M.zet = (id, k) => { if (!M.kan(id, k) || s.wie[id] === k) return false; const P = M.ploeg(k); if (P.length >= TAAK[k].max) { if (TAAK[k].max > 1) return false; delete s.wie[P[0].id]; } s.wie[id] = k; M.neen.delete(k); roep(); return true; };
  M.weg = id => { if (!s.wie[id]) return; delete s.wie[id]; roep(); };
  /* de beste vrije persoon: wie het goed kan, anders wie nergens anders voor nodig is */
  M.beste = k => { const V = M.vrij().filter(m => M.kan(m.id, k)); return V.find(m => m.goed === k) || V.sort((a, b) => dringend(a) - dringend(b))[0]; };
  const dringend = m => (m.rustig ? 9 : 0) + (m.goed && M.tekort(TAAK[m.goed].geeft?.[0]) > 0 ? 2 : 0) + (['akker', 'verkennen'].includes(m.goed) ? 1 : 0);
  M.erbij = k => { const m = M.ploeg(k).length < TAAK[k].max && M.beste(k); return m ? M.zet(m.id, k) : false; };
  M.maak = (k, n) => { while (M.ploeg(k).length > n) { const P = M.ploeg(k); delete s.wie[(P.find(m => m.goed !== k) || P[0]).id]; } let ok = true; while (ok && M.ploeg(k).length < n) ok = M.erbij(k); if (n) M.neen.delete(k); roep(); };

  /* ---------- vooruitblik ---------- */
  M.komt = stof => TAKEN.filter(t => t.geeft?.[0] === stof).reduce((n, t) => n + M.ploeg(t.k).length * t.geeft[1], 0);
  M.rest = (k, stof) => Math.round((TAAK[k].vraagt?.[stof] || 0) * (1 - (s.af[k] || 0)));
  M.vraag = stof => (NODIG[stof] || 0) + BOUW().reduce((n, k) => n + (M.ploeg(k).length ? M.rest(k, stof) : 0), 0);
  M.tekort = stof => stof ? Math.max(0, M.vraag(stof) - s.voorraad[stof] - M.komt(stof)) : 0;
  /* hoever geraakt dit bouwwerk dit seizoen? het minste van handen en materiaal; wat de vlag 'eerst' draagt neemt eerst materiaal, daarna de hut, het afdak en de rest */
  M.ver = k => { const t = TAAK[k], n = M.ploeg(k).length - (M.laatkomers?.[k] || 0) / 2, af = s.af[k] || 0; if (!t.werk) return { deel: n ? 1 : 0, af: 0, mist: [] }; const hand = n / t.werk; let mat = 1; const mist = []; for (const q in t.vraagt || {}) { let er = s.voorraad[q] + M.komt(q); for (const j of BOUW().sort((a, b) => (b === M.eerst) - (a === M.eerst))) { if (j === k) break; if (M.ploeg(j).length) er -= Math.min(er, M.rest(j, q)); } const nodig = M.rest(k, q); if (er < nodig) mist.push([q, nodig - er]); mat = Math.min(mat, nodig ? er / t.vraagt[q] : 1); } return { hand, mat, mist, af, deel: Math.max(0, Math.min(1 - af, hand, mat)) }; };
  const deel = v => v > .99 ? 'klaar' : v >= .7 ? 'bijna klaar' : v >= .42 ? 'half klaar' : v > .05 ? 'een begin' : 'nog niets';
  M.zegt = k => { const t = TAAK[k], n = M.ploeg(k).length; if (t.vraagt) { if (!n) return s.af[k] ? 'Staat ' + deel(s.af[k]) : ''; const v = M.ver(k); const d = deel(v.af + v.deel); return d === 'een begin' ? 'Enkel een begin' : d === 'nog niets' ? 'Nog niets' : 'Wordt ' + d; } if (t.geeft && t.k !== 'eten') return '+' + (n || 1) * t.geeft[1] + (n ? '' : ' per persoon'); if (k === 'eten') return n ? '+' + n + (n > 1 ? ' planken' : ' plank') : 'Niemand!'; if (t.soort === 'vast') return n ? 'Loopt vanzelf' : 'Niemand!'; return n >= t.werk ? 'Helemaal' : n ? 'Voor de helft' : ''; };
  /* waar loopt het vast? in één zin */
  M.klem = () => BOUW().filter(k => M.ploeg(k).length && M.ver(k).mist.length).map(k => `Met te weinig ${M.ver(k).mist.map(([q]) => q).join(' en ')} wordt ${HET(k)} maar ${deel(M.ver(k).af + M.ver(k).deel)}.`).join(' ');
  M.fout = k => TAAK[k].soort === 'vast' && !M.ploeg(k).length || !!(M.ploeg(k).length && TAAK[k].vraagt && M.ver(k).mist.length);

  /* ---------- wat stel je voor? één raad per keer, uit de mond van wie er iets van kent ---------- */
  M.raad = () => { const L = [], n = k => M.ploeg(k).length, zeg = (id, k, tekst, keuzes) => { if (!M.neen.has(k) && !M.klaar.has(k)) L.push({ id, k, tekst, keuzes: keuzes.map(([woord, m, zet]) => ({ woord, k: zet || k, n: m })) }); };
    for (const k of ['eten', 'vuur', 'geiten']) if (!n(k)) zeg(k === 'geiten' ? 4 : 11, k, k === 'eten' ? 'Niemand zoekt eten. Zo raken de planken leeg.' : k === 'vuur' ? 'Wie zorgt er voor het vuur en het water?' : 'Niemand past op de geiten. Straks zijn ze weer weg.', [['Eén persoon', 1]]);
    if (!n('hut') && !n('afdak')) { zeg(7, 'hut', 'De winter komt en drie mensen slapen nog onder een open zeil. Bouwen we een hut?', [['Een hut, met drie', 3], ['Een hut, met twee', 2], ['Enkel het afdak dicht', 2, 'afdak']]); }
    for (const [id, stof, hoe] of [[1, 'bouwhout', 'De ezel trekt mee, maar het gaat traag.'], [6, 'riet', 'Dat staat bij de beek.'], [5, 'twijgen', 'Die snijd ik aan de bosrand.'], [3, 'knothout', 'Dat kap ik van de oude bomen.']]) { const m = M.tekort(stof), g = TAAK[stof].geeft[1], h = n(stof), max = TAAK[stof].max; if (m > 0 && h < max) { const w = Math.min(max, h + Math.ceil(m / g)), K = []; for (let q = w; q > h; q--) K.push([q === 1 ? 'Eén persoon' : q === 2 ? 'Twee mensen' : 'Drie mensen', q]); zeg(id, stof, `We hebben ${stuks(m, stof)} te weinig. ${hoe}`, K); } }
    if (n('akker') < 2) zeg(10, 'akker', 'Zaaien kan enkel nu. Doen we het niet, dan is er volgend jaar geen graan.', [['Met twee', 2], ['Eén persoon', 1]]);
    if (M.tekort('brandhout') > 0 && n('brandhout') < 2) zeg(11, 'brandhout', 'Er ligt te weinig brandhout voor de winter. Ik heb al koude handen.', [['Eén persoon', 1]]);
    if (n('eten') === 1) zeg(2, 'eten', 'Met twee vinden we dubbel zoveel kastanjes. Dan blijven de planken voor het eten vol.', [['Iemand gaat mee', 2]]);
    if (!n('verkennen')) zeg(0, 'verkennen', 'Ik wil weten wat er voorbij de beek ligt. Liefst met twee.', [['Ga met twee', 2], ['Ga alleen', 1]]);
    return L; };
  M.doe = q => { if (TAAK[q.k].soort !== 'vast') M.klaar.add(q.k); M.maak(q.k, q.n); }; M.laat = k => { M.neen.add(k); roep(); };

  /* ---------- het seizoen: 40 tellen, enkel om te zien hoe het scherm dan is ---------- */
  M.DUUR = 40; let nieuws = []; M.nieuws = () => nieuws;
  M.begin = () => { M.fase = 'loopt'; M.t = 0; M.uit = Object.fromEntries(TAKEN.map(t => [t.k, { ...M.ver(t.k), n: M.ploeg(t.k).length }])); M.voor = { ...s.voorraad }; nieuws = []; const Z = [[4, 4, 'De geiten zijn rustig vandaag.', 'geiten'], [9, 2, 'Kijk, het hele bos ligt vol kastanjes.', 'eten']]; const mis = TAKEN.find(t => t.vraagt && M.uit[t.k].n && M.uit[t.k].mist.length); if (mis) { const [q, n] = M.uit[mis.k].mist[0]; Z.push([20, 7, `Wij vallen stil. We hebben ${stuks(n, q)} te weinig.`, mis.k]); } if (M.uit.bouwhout.n) Z.push([14, 1, 'De eerste stam ligt in het kamp.', 'bouwhout']); if (M.uit.verkennen.n) Z.push([27, 0, 'Voorbij de beek zagen we rook. Daar woont iemand.', 'verkennen']); if (M.uit.akker.n && !M.vlagWerkt) Z.push([31, 10, 'Het graan zit in de grond.', 'akker']); M.agenda = Z.sort((a, b) => a[0] - b[0]); roep(); };
  M.tik = dt => { if (M.fase !== 'loopt') return; M.t += dt;
    /* na ruim de helft van het seizoen is de akker gezaaid. Die mensen komen vrij en gaan naar het werk met de vlag, als daar nog plaats is */
    if (M.vlagWerkt && !M.gezaaid && M.uit.akker.n && M.t > M.DUUR * .6) { M.gezaaid = true; const P = M.ploeg('akker'), e = M.eerst; for (const m of P) delete s.wie[m.id]; const mee = e ? P.filter(m => M.ploeg(e).length < TAAK[e].max && M.kan(m.id, e) && (s.wie[m.id] = e)) : []; M.laatkomers = { [e]: mee.length }; M.herreken(); nieuws = [{ t: M.t, id: P[0].id, k: 'akker', tekst: mee.length ? `De akker is klaar. ${mee.length > 1 ? 'Wij gaan' : 'Ik ga'} mee naar ${TAAK[e].lid ?? TAAK[e].naam.toLowerCase()}.` : 'De akker is klaar. Wij hebben nu niets te doen.' }, ...nieuws]; roep(); } while (M.agenda.length && M.agenda[0][0] <= M.t) { const [t, id, tekst, k] = M.agenda.shift(); nieuws = [{ t, id, tekst, k }, ...nieuws]; roep(); } if (M.t >= M.DUUR) { for (const q in s.voorraad) { s.voorraad[q] += M.komt(q); for (const k of BOUW()) s.voorraad[q] -= Math.round((TAAK[k].vraagt[q] || 0) * M.uit[k].deel); if (q === 'eten') s.voorraad.eten = Math.max(0, Math.min(6, s.voorraad.eten - NODIG.eten)); s.voorraad[q] = Math.max(0, s.voorraad[q]); } for (const k of BOUW()) s.af[k] = Math.min(1, (s.af[k] || 0) + M.uit[k].deel); M.fase = 'klaar'; roep(); } };
  M.vordering = k => M.fase === 'loopt' && M.uit[k].n ? Math.min(1, M.t / M.DUUR * 1.02) : 0;
  M.balans = () => { const U = M.uit, ja = [], neen = []; for (const k of BOUW()) { const v = U[k].af + U[k].deel; if (U[k].n) (v > .4 ? ja : neen).push(groot(HET(k)) + ' is ' + deel(v)); } if (U.akker.n) ja.push(U.akker.n > 1 ? 'De akker is gezaaid' : 'De halve akker is gezaaid'); else neen.push('Er is niet gezaaid'); if (U.verkennen.n) ja.push('De verkenners zagen rook voorbij de beek'); (s.voorraad.brandhout >= NODIG.brandhout ? ja : neen).push(s.voorraad.brandhout >= NODIG.brandhout ? 'Genoeg brandhout voor de winter' : 'Te weinig brandhout voor de winter'); if (s.voorraad.eten < 2) neen.push(`Nog ${s.voorraad.eten} ${s.voorraad.eten === 1 ? 'plank' : 'planken'} eten`); return { ja, neen }; };
  /* een bouwwerk dat de speler zelf toevoegt; schrap kan zolang er niets van staat */
  M.nieuw = def => { const t = { soort: 'bouwen', nieuw: true, ...def }; TAKEN.push(t); TAAK[t.k] = t; s.af[t.k] = 0; roep(); return t; };
  M.schrap = k => { if (!TAAK[k]?.nieuw || s.af[k]) return; for (const id in s.wie) if (s.wie[id] === k) delete s.wie[id]; TAKEN.splice(TAKEN.indexOf(TAAK[k]), 1); delete TAAK[k]; if (M.eerst === k) M.eerst = null; roep(); };
  M.af = k => (s.af[k] || 0) + (M.fase === 'loopt' ? M.uit[k].deel * M.vordering(k) : 0); M.zetEerst = k => { M.eerst = k; roep(); };
  /* tijdens het seizoen is iemand van werk veranderd: reken het vervolg opnieuw uit. Wat al gedaan is (de akker), blijft gedaan */
  M.herreken = () => { for (const t of TAKEN) if (!(t.k === 'akker' && M.gezaaid)) M.uit[t.k] = { ...M.ver(t.k), n: M.ploeg(t.k).length }; };
  M.opnieuw = () => { for (const t of TAKEN.filter(t => t.nieuw)) { s.af[t.k] = 0; M.schrap(t.k); } M.eerst = null; M.gezaaid = false; M.laatkomers = null; s = BEGIN(); M.fase = 'plan'; M.t = 0; M.neen.clear(); M.klaar.clear(); nieuws = []; roep(); };
  return M;
}
