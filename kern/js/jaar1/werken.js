/* Jaar 1: de bordjes en de werklijst. Vertaalt de speelregels (R en jaar.js) naar de lijst die werk/bord.js vraagt, en terug.
   maakWerken({ R(), beeld, doe, voet }) geeft { ververs, stap, open, sluit, hoog }.
     doe.eten(n, wijze)  doe.hout(soort, d)  doe.ploeg(plan, d)  doe.schrap(plan)  doe.eerst(plan of null)  doe.beter(soort)  doe.plaats(soort)  doe.ruimte()
     doe.stand()  = null of { naam, kan, reden, wacht, keuzes, draai, knop, plekken }: de speler is een plek aan het kiezen (zie bord.js, plaatsen)
     doe.bouw = { kies(soort), naar(i), draai(), bevestig(), stop() }
   Vervangbaar: zonder dit bestand (zie ronde/js/werken.js) toont scherm.js de strook met taakkaarten. */
import * as Q from '../../../ronde/js/jaar.js';
import { SOORTEN, midden } from '../../../ronde/js/kamp.js';
import { VERZAMEL, verzamelNu } from '../../../ronde/js/eten.js';
import { hoogte, klem, STRAND } from '../../../ronde/js/land.js';
import { planken, seizoenen, belofteZin } from '../../../ronde/js/woorden.js';
import { maakWerkbord } from '../werk/bord.js';
import { vraagt, maakPot, STOF } from './nodig.js';
import { raad, stand as standVan } from './raad.js';
import { maakTekens } from './tekens.js';
import { maakGloed } from './gloed.js';
import { DAGWERK, groepVan, nodigNu } from './groepen.js';
import { plekRaad } from '../../../ronde/js/plekraad.js';
import { maakTocht } from './tocht.js';
const STEEN = { muurtjes: 1, steen: 1 }, T = k => k === 'kuil' ? './ronde/beeld/kuil.jpg' : STEEN[k] ? `./kern/beeld/werk/${k}.jpg` : `./kern/beeld/taken/${k}.jpg`, BEELD = { oogst: 'akker', muur: 'muurtjes', net: 'riet', herstel: 'afdak', kring: 'bouwhout', bank: 'bouwhout', kuil: 'kuil', trap: 'steen', geul: 'kuil', weide: 'twijgen', afdak: 'afdak', schaduw: 'afdak', hut: 'hut', akker: 'akker', moes: 'akker', mijt: 'riet', klieven: 'brandhout', palen: 'bouwhout', hooi: 'riet', stal: 'twijgen', luifel: 'hut', vast: 'afdak', rek: 'knothout' }, HOUTB = { brand: 'brandhout', twijg: 'twijgen', knot: 'knothout', balk: 'bouwhout' };
const DAGELIJKS = { 'water halen': 'water te halen', 'geiten vasthouden': 'de geiten vast te houden', 'geiten zoeken': 'de geiten te zoeken', 'natte kleren drogen': 'natte kleren te drogen', 'brandhout zoeken': 'brandhout te zoeken', 'water wegscheppen': 'water weg te scheppen' };
/* een beeld: een strook van acht momenten, of voor steenwerk één stilstaand beeld */
const plaat = k => BEELD[k] ? { beeld: T(BEELD[k]), film: !STEEN[BEELD[k]] } : {};
const mensen = n => n === 1 ? '1 mens' : n + ' mensen';
export function maakWerken({ R: haal, beeld, doe, voet }) {
  let tocht = null, wb = null, hoog = 0, laatst = null, menuT = '', menu = [];
  /* een bordje voor iets dat ver weg gebeurt, staat aan de rand van het kamp in die richting */
  const kant = (R, p, d = 17, zij = 0) => { const dx = p.x - R.kamp.x, dz = p.z - R.kamp.z, l = Math.hypot(dx, dz) || 1, m = Math.min(l, d); return [R.kamp.x + dx / l * m - dz / l * zij, R.kamp.z + dz / l * m + dx / l * zij, 2]; };
  const etenPlek = R => R.wijze === 'vissen' ? STRAND : R.wijze === 'kaas' ? R.plannen.find(p => p.soort === 'weide')?.vorm || R.kamp : R.oogst[R.wijze] || R.kamp;
  /* wat er nog bij kan, voor de knop Bouwen; één keer per seizoen en per stand van de plannen berekend */
  const kort = t => t.slice(0, t.indexOf('.') + 1) || t;
  function bouwen(R) { const t = [R.nu, Object.keys(R.vind).length, ...Object.values(maakPot(R))].join() + ':' + R.plannen.map(p => p.soort + (p.klaar != null) + !!p.vernield).join(), al = k => R.plannen.filter(p => p.soort === k && !p.vernield).length; if (t === menuT && menu.wat === R.boom) return menu; menuT = t;
    menu = Object.entries(SOORTEN).filter(([k, S]) => !S.op && Q.kanSoort(R, k) && S.max > al(k)).map(([k, S]) => { let w = 0, V = null; if (S.gebaar !== 'lijn') try { V = vraagt(R, Q.maakPlan(R, k, doe.vorm(k)), over(R)); w = Math.max(1, Math.round(V.handen)); } catch { w = 0; } const mis = V?.stof.find(s => s.mist || !s.zelf && s.heeft < s.vraag); const n = al(k), B = plaat(k);
      return { k, naam: S.naam, zin: kort(S.uitleg), beeld: B.beeld, film: B.film, kan: V?.kan ?? { s: 'ja', t: 'Kan nu' }, kost: [mis ? mis.mist ? `${mis.naam}: ${mis.mist}` : `Vraagt ${mis.vraag} balken, er ${mis.heeft === 1 ? 'ligt' : 'liggen'} er ${mis.heeft}` : '', w ? `Werk voor ongeveer ${mensen(w)}` : '', n ? `je hebt er al ${n}` : ''].filter(Boolean).join(', ') || 'Je kiest zelf hoe lang', nu: S.tot === R.nu }; }); menu.wat = R.boom; menu.sort((a, b) => (b.k === 'weide') - (a.k === 'weide') || b.nu - a.nu); return menu; }
  /* wat er overblijft nadat de gekozen plannen hun deel kregen */
  const over = R => { const pot = maakPot(R); for (const p of Q.open(R)) vraagt(R, p, pot); return pot; };
  function lees() {
    const R = haal(), P = R?.fase !== 'plannen' ? null : tocht?.bezig ? tocht.stand() : doe.stand(); if (P && laatst) return { ...laatst, plaatsen: P }; if (!R || !R.handen) return { fase: 'niets', vrij: 0, handen: 0, vast: '', buurten: [], werken: [] };
    const plan = R.fase === 'plannen', loopt = R.fase === 'uitvoeren' && !R.zoek, W = [], zet = o => W.push({ buurt: 'kamp', stap: 1, r: 36, film: true, tekst: '', zin: '', deel: R.t, ...o });
    if (!plan && !loopt) return { fase: 'niets', vrij: 0, handen: 0, vast: '', buurten: [], werken: [] };
    const nodig = Q.houtNodig(R), kort = Object.fromEntries(Object.keys(nodig).map(k => [k, Math.max(0, Math.ceil(nodig[k] - Q.ligt(R, k) - Q.houtSchatting(R, k, R.haal[k])))]));
    /* wat al gekozen is: één bordje per plek */
    const pot = plan ? maakPot(R) : null; for (const p of Q.open(R).sort((a, b) => (b.id === R.eerst) - (a.id === R.eerst))) { if (!plan && p.later) continue; const V = plan ? vraagt(R, p, pot) : null; const S = SOORTEN[p.soort], [x, z] = midden(p), n = p.ploeg || 0, af = p.gezet.filter(Boolean).length / p.gezet.length, B = belofteZin(R, p);
      zet({ k: 'p' + p.id, naam: S.naam, groep: 'Gekozen', plek: [x, z, 3], aantal: n, max: Math.max(n, Q.nodig(R, p)), zin: S.een ? S.nut : S.uitleg, ...plaat(p.soort), deel: af, fout: plan && B.soort === 'niet', tekst: !plan ? 'Klaar dit seizoen' : B.kort,
        stof: V?.stof, kan: V?.kan, ...plan ? staatVan(p, B) : {},
        vlag: true, weg: p.begonnen == null && !(p.soort === 'weide' && R.nu > 0) }); }
    /* eten zoeken: één werk, en je kiest wat ze zoeken */
    { const V = VERZAMEL[R.wijze], n = R.eters, k = Q.nogErbij(R); zet({ k: 'eten', naam: n ? V.naam : 'Eten zoeken', groep: 'Halen', plek: kant(R, etenPlek(R), 15), aantal: n, max: Math.max(n, V.vol), beeld: T('eten'), zin: `${V.zin} We hebben ${(Math.round(R.eten * 2) / 2).toString().replace('.', ',')} planken eten. Elk seizoen eten we er één op.${loopt ? ' Wie nu nog vertrekt, vindt half zoveel als wie van in het begin zocht.' : ''}${plan && n ? ' De verzamelaars stelden dit voor. Jij mag het veranderen.' : ''}`, tekst: n ? `Dat geeft ${loopt ? 'nog ' : ''}${planken(k)}` : 'Niemand zoekt eten', fout: plan && !n && R.eten < 2,
      keuzes: plan ? verzamelNu(R).map(w => ({ naam: VERZAMEL[w].naam, aan: w === R.wijze, doe: () => doe.eten(0, w) })) : [] }); }
    for (const [i, [k, H]] of Object.entries(Q.HOUT).entries()) { const n = R.haal[k], q = Q.houtSchatting(R, k, n), er = Q.ligt(R, k), s = R.extra.find(b => b.id === 'stapel-' + k), laag = k === 'brand' && R.hout + (n ? q : 0) < Q.brandt(R, R.sz);
      zet({ k: 'h-' + k, naam: H.naam, groep: 'Halen', plek: s ? [s.x, s.z, 2.5] : kant(R, Q.houtbron(R, k), 13, (i - 1.5) * 4.5), aantal: n, max: 4, beeld: T(HOUTB[k]), zin: `${H.voor} ${k === 'brand' ? R.hout <= 0 ? 'Er is geen brandhout meer.' : `Het vuur heeft genoeg voor ${seizoenen(R.hout)}.` : er ? `Er liggen er ${Math.round(er)}.` : 'Er liggen er geen.'}`, tekst: n ? k === 'brand' ? `Ongeveer ${seizoenen(q)} erbij` : `${er >= 1 ? `Er liggen er ${Math.round(er)}, ongeveer` : 'Ongeveer'} ${Math.round(q)} erbij` : laag ? 'Te weinig voor dit seizoen' : k !== 'balk' && kort[k] ? 'De bouwers halen ze zelf' : er && k !== 'brand' ? `Er liggen er ${Math.round(er)}` : '', fout: plan && laag, nodig: k === 'balk' && kort.balk ? `nog ${kort.balk} nodig` : '' }); }
    if (plan) { const G = Q.groepen(R).verkenners; if (G.doet !== 'helpen') zet({ k: 'verkenners', naam: 'Verkenners', groep: 'Halen', plek: [R.kamp.x - 5, R.kamp.z + 7, 2.5], aantal: 2, max: 2, vast: true, beeld: T('verkennen'), zin: 'Ze zoeken eten, bouwmateriaal en een plek voor het dorp.', tekst: tocht?.tekst() ?? '', acties: [{ tekst: 'Kies wat ze doen', groot: true, doe: () => wb.stap_('verkenners') }] });
      /* wat er nog bij kan: enkel in de lijst, want er is nog geen plek gekozen */
      const eerst = R.nu === 0 && !R.plannen.some(p => p.soort === 'weide');
      for (const [k, S] of Object.entries(SOORTEN)) { if (!S.op && !(eerst && k === 'weide') || !Q.kanSoort(R, k)) continue; const n = R.plannen.filter(p => p.soort === k && !p.vernield).length; if (S.max <= n) continue; const b = plaat(k);
        if (S.op) { const w = Q.nodig(R, Q.maakPlan(R, k)); zet({ k: 'n-' + k, naam: S.naam, groep: 'Beter maken', plek: null, aantal: 0, max: 0, vast: true, zin: S.nut, ...b, tekst: `Werk voor ${mensen(w)}`, acties: [{ tekst: 'Doen', groot: true, doe: () => doe.beter(k) }] }); }
        else zet({ k: 'n-' + k, naam: S.naam, groep: 'Bouwen', plek: [R.vuur.x, R.vuur.z, 3], aantal: 0, max: 0, vast: true, zin: S.uitleg, ...b, roep: 'Hier beginnen we mee', acties: [{ tekst: 'Kies een plek', groot: true, doe: () => doe.plaats(k) }] }); } }
    const O = ['Gekozen', 'Bouwen', 'Beter maken', 'Halen']; W.sort((a, b) => O.indexOf(a.groep) - O.indexOf(b.groep));
    const post = R.handen.posten.filter(p => DAGELIJKS[p.tekst]);
    /* het ergste eerst: zonder weide kan het seizoen niet beginnen, dan eten, dan vuur, dan werk waar niemand aan kan */
    const erg = w => w.k === 'n-weide' ? 0 : w.k === 'eten' ? 1 : w.k === 'h-brand' ? 2 : 3, dringend = plan ? W.filter(w => w.k === 'n-weide' || w.fout).sort((a, b) => erg(a) - erg(b)).map(w => w.k) : [];
    for (const w of W) w.van = groepVan(w.k);
    const stappen = plan ? stappenVan(R) : {}; if (plan) { const L = stappen.nodigOpen; dringend.length = 0; dringend.push(...L.filter(k => W.some(w => w.k === k))); }
    return laatst = { ...stappen, raad: plan ? raadNu(R) : null, stand: plan ? standNu(R) : null, dringend, eerst: Q.open(R).some(p => p.id === R.eerst) ? 'p' + R.eerst : null, bouwen: plan ? bouwen(R) : [], plaatsen: P, fase: plan ? 'plan' : 'loopt', vrij: Math.max(0, Q.ploegVrij(R)), handen: 12, vast: post.length ? `Elke dag nodig: ${post.map(p => `${p.n} om ${DAGELIJKS[p.tekst]}`).join(', ')}.` : '', buurten: [{ k: 'kamp', naam: 'Het kamp', plek: [R.kamp.x, R.kamp.z, 3], r: 40 }], werken: W };
  }
  /* wat er al staat van een bouwwerk, en waardoor het opschiet of stil ligt */
  const HEET = { hut: { balk: 'Geraamte', twijg: 'Gevlochten muren', leem: 'Leem op de muren', riet: 'Dak van riet' } };
  function staatVan(p, B) { const tel = {}; p.delen.forEach((d, i) => { const k = d.mat ?? '-', q = tel[k] ??= { naam: HEET[p.soort]?.[k] ?? STOF[k] ?? 'Graven en zetten', af: 0, n: 0 }; q.n++; if (p.gezet[i]) q.af++; }); return { staat: p.gezet.some(Boolean) ? Object.values(tel) : null, reden: B.soort === 'af' ? `${B.kort}.` : B.soort === 'niet' && !B.zin.startsWith('Nee') ? `${B.kort}. ${B.zin}` : B.zin, traag: B.soort === 'niet' }; }
  /* ---- de stappen van het seizoen: werkers, verzamelaars, verkenners, starten ---- */
  const KORT = { weide: 'weide', eten: 'eten', slapen: 'zeilen', herstel: 'zeilen', storm: 'zeilen', rek: 'rek', hut: 'hut', muur: 'muurtje', balk: 'balken', brand: 'hout' };
  function stappenVan(R) { const G = Q.groepen(R), N = nodigNu(R).map(q => ({ ...q, werk: q.naar ?? 'n-' + q.soort, doe: () => q.soort ? doe.plaats(q.soort) : wb.open(q.naar) })), S = standNu(R), A = raadNu(R), open = N.filter(q => !q.klaar), vanStand = { werkers: ['slapen', 'water', 'mat'], verzamelaars: ['eten', 'brand'] }, inNodig = { slapen: ['slapen', 'herstel', 'hut'], eten: ['eten'], brand: ['brand'], mat: ['balk'], water: [] };
    const raadVan = A.knop ? groepVan(A.naar ?? '') : null, dubbel = open.some(q => (q.naar && q.naar === A.naar) || (q.soort && q.soort === A.soort)), kies = !G.verkenners.doet, mens = n => n === 1 ? '1' : String(n);
    const paneel = g => { const L = N.filter(q => q.groep === g), los = L.filter(q => !q.klaar).length; return { nodig: L, geregeld: !L.length ? `Voor de ${g} moet er dit seizoen niets. Alles is vrije keuze.` : los ? '' : 'Al het nodige is geregeld. De rest is vrije keuze.', stand: S.filter(q => vanStand[g].includes(q.k) && !L.some(n => inNodig[q.k].includes(n.id))).map(q => q.s === 'tekort' ? { ...q, s: 'let' } : q), /* wat niet onder nodig staat, is geen nood */ raad: !open.length && !dubbel && raadVan === g ? A : null, bouwen: g === 'werkers' }; };
    const werkers = paneel('werkers'), verzamelaars = paneel('verzamelaars'), post = R.handen.posten.filter(p => DAGELIJKS[p.tekst]), dagelijks = L => L.length ? `Elke dag nodig: ${L.map(p => `${p.n} om ${DAGELIJKS[p.tekst]}`).join(', ')}.` : '', hulp = { tekst: 'Laat de verkenners meehelpen', doe: () => tocht.kies('helpen') }, nood = g => !G.werkers.vrij && !G.verzamelaars.vrij && open.some(q => q.groep === g) && G.verkenners.doet !== 'helpen';
    werkers.plek = plekRaad(R).filter(q => !N.some(n => n.soort === q.soort && n.naar === q.naar) && !(werkers.raad?.soort && werkers.raad.soort === q.soort)).map(q => ({ ...q, knop: q.naar ? 'Toon dit werk' : SOORTEN[q.soort].op ? 'Doen' : 'Kies een plek', doe: () => q.naar ? wb.open(q.naar) : SOORTEN[q.soort].op ? doe.beter(q.soort) : doe.plaats(q.soort) }));
    if (nood('werkers') || nood('verzamelaars')) for (const q of N) if (!q.klaar && q.of) q.hoe = `Kan ook: ${q.of[0].toLowerCase()}${q.of.slice(1)}`;
    werkers.onder = nood('werkers') ? [hulp] : []; verzamelaars.onder = nood('verzamelaars') ? [hulp] : []; const bij = G.verzamelaars.extra; verzamelaars.uitleg = bij ? `${bij === 1 ? 'Eén werker helpt' : `${bij} werkers helpen`} mee verzamelen.` : '';
    werkers.voet = dagelijks(post.filter(p => !DAGWERK.includes(p.rol))); verzamelaars.voet = [dagelijks(post.filter(p => DAGWERK.includes(p.rol))), verzamelaars.uitleg].filter(Boolean).join(' ');
    const w = R.tochtPlan?.nu === R.nu ? R.tochtPlan.wijze : null, schat = tocht?.schatting() || '', verkenners = { keuzes: [
      { naam: 'Een route volgen', zin: w === 'route' ? schat : 'Tik enkele punten aan. Ze zien veel land, maar kijken vlug.', aan: w === 'route', doe: () => tocht.start('route') }, { naam: 'Een zone uitkammen', zin: w === 'zone' ? schat : 'Kies een stuk land. Ze zien weinig, maar zoeken goed.', aan: w === 'zone', doe: () => tocht.start('zone') },
      { naam: 'Zelf laten kiezen', zin: 'Ze gaan naar de dichtste plek die we nog niet kennen.', aan: w === 'zelf', doe: () => tocht.kies('zelf') }, { naam: 'Meehelpen in het kamp', zin: 'Er zijn twee werkers meer. We vinden dit seizoen niets nieuws.', aan: w === 'helpen', doe: () => tocht.kies('helpen') }] };
    const los = g => open.filter(q => q.groep === g).length, stappen = [{ k: 'werkers', naam: 'Werkers', ...G.werkers, open: G.werkers.vrij > 0 || los('werkers') > 0 }, { k: 'verzamelaars', naam: 'Verzamelaars', ...G.verzamelaars, open: G.verzamelaars.vrij > 0 || los('verzamelaars') > 0 }, { k: 'verkenners', naam: 'Verkenners', tekst: tocht?.tekst() ?? '', open: kies }];
    /* één toestand per stap, in één of twee woorden */
    for (const s of stappen) { const L = open.filter(q => q.groep === s.k); s.staat = L.length ? 'moet' : s.open ? 'mag' : 'klaar'; s.kort = L.length > 1 ? `${L.length} taken` : L.length ? `moet: ${KORT[L[0].id] ?? 'werk'}` : s.vrij ? `${s.vrij} vrij` : s.k === 'verkenners' ? kies ? `${G.verkenners.n ?? 2} vrij` : tocht.kort() : 'geregeld'; }
    const stil = Q.open(R).filter(p => !p.later && p.soort !== 'klieven' && !open.some(q => q.naar === 'p' + p.id) && !Q.komtVanzelf(R, p) && !Q.belofte(R, p).ok), vraag = [...stil.map(p => `${SOORTEN[p.soort].naam}: ${belofteZin(R, p).kort.toLowerCase()}. Zo begint dit niet.`), ...open.map(q => q.id === 'eten' ? 'Er komt te weinig eten bij.' : `${q.naam}: nog niet geregeld.`), G.werkers.vrij && `${mens(G.werkers.vrij)} ${G.werkers.vrij > 1 ? 'werkers hebben' : 'werker heeft'} nog geen werk.`, G.verzamelaars.vrij && `${mens(G.verzamelaars.vrij)} ${G.verzamelaars.vrij > 1 ? 'verzamelaars hebben' : 'verzamelaar heeft'} nog geen werk.`, kies && 'Je koos nog niet wat de verkenners doen.'].filter(Boolean), q = open[0];
    return { stappen, panelen: { werkers, verzamelaars, verkenners }, nodigOpen: open.map(q => q.werk), beurt: R.nu, startvraag: R.nu === 0 && !R.plannen.some(p => p.soort === 'weide') ? [] : vraag, strook: q ? { staat: 'moet', label: 'Moet nog', zin: q.naam, k: q.groep } : ((s = stappen.find(s => s.staat === 'mag')) => s ? { staat: 'mag', label: 'Mag nog', zin: s.k === 'verkenners' ? 'Kies waar de verkenners heen gaan' : `${mens(s.vrij)} ${s.vrij > 1 ? s.naam.toLowerCase() : s.naam.toLowerCase().slice(0, -1)} ${s.vrij > 1 ? 'zijn' : 'is'} vrij`, k: s.k } : { staat: 'klaar', label: 'Klaar', zin: 'Iedereen heeft werk' })() }; }
  /* de raad van een bewoner, met de knop die er meteen naartoe gaat */
  const raadNu = R => { const A = raad(R); return { ...A, doe: () => A.naar ? wb.open(A.naar) : A.op ? doe.beter(A.soort) : doe.plaats(A.soort) }; };
  const standNu = R => standVan(R).map(q => ({ ...q, doe: () => q.soort ? doe.plaats(q.soort) : q.plek ? (wb.sluit(), innerWidth < 760 && wb.lijst(false), beeld.naar(q.plek.x, q.plek.z, 26)) : wb.open(q.naar) }));
  function zet(k, n) { const R = haal(); if (k === 'eten') return doe.eten(n - R.eters); if (k.startsWith('h-')) return doe.hout(k.slice(2), n - R.haal[k.slice(2)]); const p = R.plannen.find(p => 'p' + p.id === k); if (p) doe.ploeg(p, n - (p.ploeg || 0)); }
  const van = k => haal().plannen.find(p => 'p' + p.id === k);
  wb = maakWerkbord({ lees, zet, host: document.body, zetEerst: k => doe.eerst(k && van(k)), haalWeg: k => { const p = van(k); if (p) doe.schrap(p); }, bouw: { ...doe.bouw, bevestig: () => tocht.bezig ? tocht.klaar() : doe.bouw.bevestig(), stop: () => tocht.bezig ? tocht.stop() : doe.bouw.stop() },
    scherm: ([x, z, h]) => { const s = beeld.scherm(x, Math.max(0, hoogte(x, z)) + h, z); return { x: s.x, y: s.y, voor: s.voor, ver: s.d }; },
    vlieg: (p, r) => { if (p) beeld.kijk(haal(), p[0], p[1], klem(r, 16, 60), 0, .5); }, ruimte: px => { hoog = px; doe.ruimte(); } });
  tocht = maakTocht({ R: haal, beeld, ververs: () => A.ververs(), open: () => doe.plaats('verkenners'), sluit: () => { doe.bouw.stop(); wb.stap_('verkenners'); } });
  document.body.classList.add('bord'); /* donkere bordjes, lichte tekstballonnen, knoppen op één plaat (Thomas 24-12: "hiermee kunnen we verder"); ?oud toont de vorige stijl */ document.body.classList.toggle('stemmen', window.__stemmen ?? !new URLSearchParams(location.search).has('oud'));
  /* wat je zelden nodig hebt zit achter Meer; een tik ernaast sluit het weer */
  const nav = document.getElementById('knoppen'), meer = document.getElementById('bMeer'), zetMeer = aan => { nav.classList.toggle('meer', aan); meer.setAttribute('aria-expanded', aan); }; if (meer) { meer.onclick = () => zetMeer(!nav.classList.contains('meer')); addEventListener('pointerdown', e => { if (!nav.contains(e.target)) zetMeer(false); }); nav.addEventListener('click', e => { if (e.target.closest('#bKamp,#bKaart,#bBoek,#bNota,#bHulp')) zetMeer(false); }); }
  voet.classList.add('wb-begin'); wb.voet.append(voet);
  const tekens = maakTekens({ beeld, naar: (x, z, r) => beeld.naar(x, z, r) }), gloed = maakGloed({ beeld, doek: document.getElementById('doek') }); let klok = 0;
  let was = '', stand = ''; const A = { raad: true, gloed, tekens, tocht,
    /* vanuit een belangrijke melding: breng de speler bij het werk waarover het gaat */
    toonWerk(k) { const R = haal(), w = wb.toestand.werken.find(w => w.k === k), b = R.bron; if (k === 'water') return b && beeld.naar(b.x, b.z, 26); if (w?.plek) beeld.naar(w.plek[0], w.plek[1], 30); if (w?.aantal) wb.open(k, true); },
    ververs() { const R = haal(); if (tocht.bezig && R.fase !== 'plannen') tocht.stop(); wb.ververs(); document.body.classList.toggle('plaatst', !!wb.toestand.plaatsen); const f = wb.toestand.fase; if (f !== was) { was = f; document.body.classList.toggle('bordloopt', f === 'loopt'); if (f === 'plan') wb.lijst(innerWidth >= 1000 && innerHeight >= 560); else wb.sluit(); if (f === 'loopt') wb.lijst(false); } },
    /* bij een andere fase meteen opnieuw; wie meeloopt met iemand of dicht kijkt, ziet geen bordjes */
    stap(vordering) { const R = haal(), nu = R.fase + !!R.zoek + R.nu; if (nu !== stand) { stand = nu; A.ververs(); } document.body.classList.toggle('donker', ['avond', 'raad', 'einde', 'storm'].includes(R.fase)); document.body.classList.toggle('bordstil', R.fase === 'uitvoeren' && (!!beeld.K.volg || beeld.K.afst < 20)); if (vordering) wb.vordering(); wb.stap(); const u = performance.now(), dt = Math.min(.1, (u - klok) / 1000 || 0); klok = u; tekens.stap(R, dt); gloed.stap(R, dt); tocht.stap(R); }, open: k => wb.open(k, true), sluit: () => { wb.sluit(); }, lijst: () => wb.lijst(true), get hoog() { return hoog; }, wb,
  }; return A;
}
