/* Jaar 1: de bordjes en de werklijst. Vertaalt de speelregels (R en jaar.js) naar de lijst die werk/bord.js vraagt, en terug.
   maakWerken({ R(), beeld, doe, voet }) geeft { ververs, stap, open, sluit, hoog }.
     doe.eten(n, wijze)  doe.hout(soort, d)  doe.ploeg(plan, d)  doe.schrap(plan)  doe.eerst(plan of null)  doe.beter(soort)  doe.plaats(soort)  doe.ruimte()
     doe.stand()  = null of { naam, kan, reden, wacht, keuzes, draai, knop, plekken }: de speler is een plek aan het kiezen (zie bord.js, plaatsen)
     doe.bouw = { kies(soort), naar(i), draai(), bevestig(), stop() }
   Vervangbaar: zonder dit bestand (zie ronde/js/werken.js) toont scherm.js de strook met taakkaarten. */
import * as Q from '../../../ronde/js/jaar.js';
import { nodigNu } from '../../../ronde/js/noodzaak.js';
import { SOORTEN, midden } from '../../../ronde/js/kamp.js';
import { VERZAMEL, verzamelNu } from '../../../ronde/js/eten.js';
import { hoogte, klem, STRAND } from '../../../ronde/js/land.js';
import { planken, seizoenen, belofteZin } from '../../../ronde/js/woorden.js';
import { maakWerkbord } from '../werk/bord.js';
import { vraagt, maakPot } from './nodig.js';
import { raad, stand as standVan } from './raad.js';
import { maakTekens } from './tekens.js';
import { maakGloed } from './gloed.js';
const STEEN = { muurtjes: 1, steen: 1 }, T = k => k === 'kuil' ? './ronde/beeld/kuil.jpg' : STEEN[k] ? `./kern/beeld/werk/${k}.jpg` : `./kern/beeld/taken/${k}.jpg`, BEELD = { oogst: 'akker', mest: 'akker', muisvrij: 'steen', muur: 'muurtjes', hoger: 'muurtjes', net: 'riet', herstel: 'afdak', kring: 'bouwhout', bank: 'bouwhout', kuil: 'kuil', dieper: 'kuil', trap: 'steen', geul: 'kuil', weide: 'twijgen', afdak: 'afdak', schaduw: 'afdak', hut: 'hut', akker: 'akker', moes: 'akker', mijt: 'riet', klieven: 'brandhout', palen: 'bouwhout', hooi: 'riet', stal: 'twijgen', luifel: 'hut', droogdak: 'afdak', vast: 'afdak', rek: 'knothout', droogrek: 'knothout', rookrek: 'vuur', haard: 'vuur' }, HOUTB = { brand: 'brandhout', twijg: 'twijgen', knot: 'knothout', balk: 'bouwhout' };
const DAGELIJKS = { 'water halen': 'water te halen', 'geiten vasthouden': 'de geiten vast te houden', 'geiten zoeken': 'de geiten te zoeken', 'natte kleren drogen': 'natte kleren te drogen', 'brandhout zoeken': 'brandhout te zoeken', 'water wegscheppen': 'water weg te scheppen' };
/* een beeld: een strook van acht momenten, of voor steenwerk één stilstaand beeld */
const plaat = k => BEELD[k] ? { beeld: T(BEELD[k]), film: !STEEN[BEELD[k]] } : {};
const mensen = n => n === 1 ? '1 mens' : n + ' mensen';
export function maakWerken({ R: haal, beeld, doe, voet }) {
  let hoog = 0, laatst = null, menuT = '', menu = [];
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
    const R = haal(), P = R?.fase === 'plannen' ? doe.stand() : null; if (P && laatst) return { ...laatst, plaatsen: P }; if (!R || !R.handen) return { fase: 'niets', vrij: 0, handen: 0, vast: '', buurten: [], werken: [] };
    const plan = R.fase === 'plannen', loopt = R.fase === 'uitvoeren' && !R.zoek, W = [], zet = o => W.push({ buurt: 'kamp', stap: 1, r: 36, film: true, tekst: '', zin: '', deel: R.t, ...o });
    if (!plan && !loopt) return { fase: 'niets', vrij: 0, handen: 0, vast: '', buurten: [], werken: [] };
    const nodig = Q.houtNodig(R), kort = Object.fromEntries(Object.keys(nodig).map(k => [k, Math.max(0, Math.ceil(nodig[k] - Q.ligt(R, k) - Q.houtSchatting(R, k, R.haal[k])))]));
    /* wat al gekozen is: één bordje per plek */
    const pot = plan ? maakPot(R) : null; for (const p of Q.open(R).sort((a, b) => (b.id === R.eerst) - (a.id === R.eerst))) { if (!plan && p.later) continue; const V = plan ? vraagt(R, p, pot) : null; const S = SOORTEN[p.soort], [x, z] = midden(p), n = p.ploeg || 0, af = p.gezet.filter(Boolean).length / p.gezet.length, B = belofteZin(R, p);
      zet({ k: 'p' + p.id, naam: S.naam, groep: 'Gekozen', plek: [x, z, 3], aantal: n, max: Math.max(n, Q.nodig(R, p)), zin: plan && B.soort !== 'af' ? B.zin : S.een ? S.nut : S.uitleg, ...plaat(p.soort), deel: af, fout: plan && B.soort === 'niet', tekst: !plan ? 'Klaar dit seizoen' : B.kort,
        stof: V?.stof, kan: V?.kan,
        vlag: true, weg: p.begonnen == null && !(p.soort === 'weide' && R.nu > 0) }); }
    /* eten zoeken: één werk, en je kiest wat ze zoeken */
    { const V = VERZAMEL[R.wijze], n = R.eters, k = Q.opbrengst(R); zet({ k: 'eten', naam: n ? V.naam : 'Eten zoeken', groep: 'Halen', plek: kant(R, etenPlek(R), 15), aantal: n, max: Math.max(n, V.vol), beeld: T('eten'), zin: `${V.zin} We hebben ${(Math.round(R.eten * 2) / 2).toString().replace('.', ',')} planken eten. Elk seizoen eten we er één op.${plan && n ? ' De verzamelaars stelden dit voor. Jij mag het veranderen.' : ''}`, tekst: n ? `Dat geeft ${planken(k)}` : 'Niemand zoekt eten', fout: plan && !n && R.eten < 2,
      keuzes: plan ? verzamelNu(R).map(w => ({ naam: VERZAMEL[w].naam, aan: w === R.wijze, doe: () => doe.eten(0, w) })) : [] }); }
    for (const [i, [k, H]] of Object.entries(Q.HOUT).entries()) { const n = R.haal[k], q = Q.houtSchatting(R, k, n), er = Q.ligt(R, k), s = R.extra.find(b => b.id === 'stapel-' + k), laag = k === 'brand' && R.hout + (n ? q : 0) < Q.brandt(R, R.sz);
      zet({ k: 'h-' + k, naam: H.naam, groep: 'Halen', plek: s ? [s.x, s.z, 2.5] : kant(R, Q.houtbron(R, k), 13, (i - 1.5) * 4.5), aantal: n, max: 4, beeld: T(HOUTB[k]), zin: `${H.voor} ${k === 'brand' ? R.hout <= 0 ? 'Er is geen brandhout meer.' : `Het vuur heeft genoeg voor ${seizoenen(R.hout)}.` : er ? `Er liggen er ${Math.round(er)}.` : 'Er liggen er geen.'}`, tekst: n ? k === 'brand' ? `Ongeveer ${seizoenen(q)} erbij` : `${er >= 1 ? `Er liggen er ${Math.round(er)}, ongeveer` : 'Ongeveer'} ${Math.round(q)} erbij` : laag ? 'Te weinig voor dit seizoen' : k !== 'balk' && kort[k] ? 'De bouwers halen ze zelf' : er && k !== 'brand' ? `Er liggen er ${Math.round(er)}` : '', fout: plan && laag, nodig: k === 'balk' && kort.balk ? `nog ${kort.balk} nodig` : '' }); }
    if (plan) { zet({ k: 'verkenners', naam: 'Verkenners', groep: 'Halen', plek: [R.kamp.x - 5, R.kamp.z + 7, 2.5], aantal: 2, max: 2, vast: true, beeld: T('verkennen'), zin: 'Ze zoeken eten, bouwmateriaal en een plek voor het dorp.', tekst: R.meehelp ? 'Ze blijven en werken mee' : R.tochtDoel ? 'Ze gaan waar jij koos' : 'Ze kiezen zelf waarheen', acties: [...(R.meehelp ? [] : [{ tekst: R.tochtDoel ? 'Kies een andere plek' : 'Kies waarheen', groot: true, doe: () => doe.plaats('verkenners') }]), { tekst: R.meehelp ? 'Laat ze weer verkennen' : 'Laat ze meehelpen', doe: () => doe.meehelp(!R.meehelp) }] });
      /* wat er nog bij kan: enkel in de lijst, want er is nog geen plek gekozen */
      const eerst = R.nu === 0 && !R.plannen.some(p => p.soort === 'weide');
      for (const [k, S] of Object.entries(SOORTEN)) { if (!S.op && !(eerst && k === 'weide') || !Q.kanSoort(R, k)) continue; const n = R.plannen.filter(p => p.soort === k && !p.vernield).length; if (S.max <= n) continue; const b = plaat(k);
        if (S.op) { const w = Q.nodig(R, Q.maakPlan(R, k)); zet({ k: 'n-' + k, naam: S.naam, groep: 'Beter maken', plek: null, aantal: 0, max: 0, vast: true, zin: S.nut, ...b, tekst: `Werk voor ${mensen(w)}`, acties: [{ tekst: 'Doen', groot: true, doe: () => doe.beter(k) }] }); }
        else zet({ k: 'n-' + k, naam: S.naam, groep: 'Bouwen', plek: [R.vuur.x, R.vuur.z, 3], aantal: 0, max: 0, vast: true, zin: S.uitleg, ...b, roep: 'Hier beginnen we mee', acties: [{ tekst: 'Kies een plek', groot: true, doe: () => doe.plaats(k) }] }); } }
    /* wat dit seizoen echt nodig is, staat bovenaan met wat er gebeurt als je het laat liggen. Al de rest is vrije keuze */
    const N = plan ? nodigNu(R) : []; for (const q of N) { const w = W.find(w => w.k === (q.naar || 'n-' + q.soort)); if (!w) continue; w.groep = 'Nodig dit seizoen'; if (!q.klaar) { w.tekst = q.gevolg; w.moet = true; } }
    const O = ['Nodig dit seizoen', 'Gekozen', 'Bouwen', 'Beter maken', 'Halen']; W.sort((a, b) => O.indexOf(a.groep) - O.indexOf(b.groep));
    const post = R.handen.posten.filter(p => DAGELIJKS[p.tekst]);
    /* het ergste eerst: zonder weide kan het seizoen niet beginnen, dan eten, dan vuur, dan werk waar niemand aan kan */
    const erg = w => w.k === 'n-weide' ? 0 : w.k === 'eten' ? 1 : w.k === 'h-brand' ? 2 : 3, dringend = plan ? W.filter(w => w.k === 'n-weide' || w.fout || w.moet && w === W.find(q => q.moet)).sort((a, b) => erg(a) - erg(b)).map(w => w.k) : [];
    return laatst = { raad: plan ? raadNu(R) : null, stand: plan ? standNu(R) : null, dringend, eerst: Q.open(R).some(p => p.id === R.eerst) ? 'p' + R.eerst : null, bouwen: plan ? bouwen(R) : [], plaatsen: P, fase: plan ? 'plan' : 'loopt', vrij: Math.max(0, Q.ploegVrij(R)), handen: 12, vast: post.length ? `Elke dag nodig: ${post.map(p => `${p.n} om ${DAGELIJKS[p.tekst]}`).join(', ')}.` : '', buurten: [{ k: 'kamp', naam: 'Het kamp', plek: [R.kamp.x, R.kamp.z, 3], r: 40 }], werken: W };
  }
  /* de raad van een bewoner, met de knop die er meteen naartoe gaat */
  const raadNu = R => { const A = raad(R); return { ...A, doe: () => A.naar ? wb.open(A.naar) : A.op ? doe.beter(A.soort) : doe.plaats(A.soort) }; };
  const standNu = R => standVan(R).map(q => ({ ...q, doe: () => q.soort ? doe.plaats(q.soort) : q.plek ? (wb.sluit(), innerWidth < 760 && wb.lijst(false), beeld.naar(q.plek.x, q.plek.z, 26)) : wb.open(q.naar) }));
  function zet(k, n) { const R = haal(); if (k === 'eten') return doe.eten(n - R.eters); if (k.startsWith('h-')) return doe.hout(k.slice(2), n - R.haal[k.slice(2)]); const p = R.plannen.find(p => 'p' + p.id === k); if (p) doe.ploeg(p, n - (p.ploeg || 0)); }
  const van = k => haal().plannen.find(p => 'p' + p.id === k);
  const wb = maakWerkbord({ lees, zet, host: document.body, zetEerst: k => doe.eerst(k && van(k)), haalWeg: k => { const p = van(k); if (p) doe.schrap(p); }, bouw: doe.bouw,
    scherm: ([x, z, h]) => { const s = beeld.scherm(x, Math.max(0, hoogte(x, z)) + h, z); return { x: s.x, y: s.y, voor: s.voor, ver: s.d }; },
    vlieg: (p, r) => { if (p) beeld.kijk(haal(), p[0], p[1], klem(r, 16, 60), 0, .5); }, ruimte: px => { hoog = px; doe.ruimte(); } });
  document.body.classList.add('bord'); voet.classList.add('wb-begin'); wb.voet.append(voet);
  const tekens = maakTekens({ beeld, naar: (x, z, r) => beeld.naar(x, z, r) }), gloed = maakGloed({ beeld, doek: document.getElementById('doek') }); let klok = 0;
  let was = '', stand = ''; const A = { raad: true, gloed, tekens,
    ververs() { wb.ververs(); document.body.classList.toggle('plaatst', !!wb.toestand.plaatsen); const f = wb.toestand.fase; if (f !== was) { was = f; document.body.classList.toggle('bordloopt', f === 'loopt'); if (f === 'plan') wb.lijst(innerWidth >= 1000 && innerHeight >= 560); else wb.sluit(); if (f === 'loopt') wb.lijst(false); } },
    /* bij een andere fase meteen opnieuw; wie meeloopt met iemand of dicht kijkt, ziet geen bordjes */
    stap(vordering) { const R = haal(), nu = R.fase + !!R.zoek + R.nu; if (nu !== stand) { stand = nu; A.ververs(); } document.body.classList.toggle('donker', ['avond', 'raad', 'einde', 'storm'].includes(R.fase)); document.body.classList.toggle('bordstil', R.fase === 'uitvoeren' && (!!beeld.K.volg || beeld.K.afst < 20)); if (vordering) wb.vordering(); wb.stap(); const u = performance.now(), dt = Math.min(.1, (u - klok) / 1000 || 0); klok = u; tekens.stap(R, dt); gloed.stap(R, dt); }, open: k => wb.open(k, true), sluit: () => { wb.sluit(); }, lijst: () => wb.lijst(true), get hoog() { return hoog; }, wb,
  }; return A;
}
