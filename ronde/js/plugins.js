/* Plugins: losse onderdelen die per speler aan of uit staan, zonder dat het spel zelf wijzigt.
   Eén bestand per plugin in ronde/js/plugin/, met als standaarduitvoer { start(m) }. start loopt na het kiezen van het spel en vóór het laden van het eiland, mag even wachten (hoogstens 4 seconden)
   en geeft een object terug met enkel de haakjes die de plugin gebruikt:
     stap(proef, dt, spel) elk beeld. proef = null of { soort, x, z, mag }: wat de speler nu wil neerzetten
     geplaatst(g, spel)   na "Hier bouwen": { soort, x, z }
     plekken(lijst, g)    de voorgestelde plekken [{ x, z, tekst, ... }]; geeft een aangepaste lijst terug. g = { soort }
     woorden(lijst, g)    wat er bij de plek van de voorvertoning staat, bv. ['In de wind']; geeft een aangepaste lijst terug. g = { soort, x, z }
     zinnen(lijst, g)     de uitleg onder de voorvertoning; g = { soort, x, z }
     kop(lijst, g)        de titel van de voorvertoning, een lijst met één zin; g = { soort, x, z }
     avond(R)             het seizoen is voorbij. R is een kopie
     dicht()              de pagina gaat dicht of naar de achtergrond
   m = { speler, spel, meting, bewaar }. spel = nummer van het bewaarde spel, of null bij een nieuw spel. meting.schrijf(id, object) en meting.lees() gaan naar de eigen verzameling meting in de databank.
     bewaar.lees(id) en bewaar.schrijf(id, object): wat een plugin zelf wil onthouden, per bewaard spel (geef spel.id mee). Staat ook op het toestel, zodat het zonder databank werkt.
   spel = { R, beeld, id, ... }: R en beeld enkel om te lezen. plek(soort, x, z) geeft { wind, water, woorden }: wat de regels over een plek weten. Een plugin schrijft nooit in R of S, dus een bewaard spel is met en zonder plugin gelijk. ververs() tekent de woorden bij de voorvertoning opnieuw.
     vrij() niets staat open, niemand praat en het seizoen loopt: nu mag een plugin iets vragen. zeg(w, tekst) ballon zonder knop. noteer(id, w, tekst) regel in het dagboek
     vraag(id, w, tekst, [[woord, doe], ...]) ballon bij bewoner w met knoppen, blijft staan tot de speler kiest; weg(id) haalt ze weg. volg(w) de camera gaat mee met w. kijk(x, z, afstand) de camera gaat naar een plek
     geluid.G.hard is het volume van het spel (0 = stil), geluid.G.context de audiocontext, geluid.G.speelt of er al geluid mag
   Moet het tekenen van het land zelf anders (shaders), dan mag een bestand in kern/ aan('naam') vragen: dat geldt vanaf het laden. Start een plugin om enkel te meten, dan geeft start { alleenMeten: true } mee en blijft aan('naam') neen.
   Gaat er iets fout, dan gaat de plugin uit tot de pagina opnieuw laadt en loopt het spel door. */
export const PLUGINS = {
  stilkijken: { titel: 'Eerst kijken, dan bouwen: gras en water tonen of een plek goed is (vier speelbeurten)', voor: ['klaus'], laad: () => import('./plugin/stilkijken.js') },
  // naam: { titel: 'wat Thomas leest bij aan- en uitzetten', voor: ['klaus'], laad: () => import('./plugin/naam.js') },
  lessen: { titel: 'Lessen: een kind vraagt iets aan een ouder (vogels aan hun zang, grond in je hand)', voor: ['oliver', 'thomas', 'klaus'], laad: () => import('./plugin/lessen.js') }, // klaus: zwijgt tot de reeks van stilkijken voorbij is (zie lessen.js)
};
let actief = [];
const uit = (p, waar, e) => { actief = actief.filter(q => q !== p); console.info(`plugin ${p.naam} staat uit (${waar})`, e?.message ?? e); };
const wacht = (p, ms) => Promise.race([p, new Promise((_, nee) => setTimeout(() => nee(Error('te traag')), ms))]);

/* aan of uit: wat Thomas koos (databank, plugins/<speler>), anders de lijst hierboven */
const keuzes = {}, KOPIE = 'kasteel-plugins';
export const isAan = (naam, speler, lijst = PLUGINS) => keuzes[speler]?.[naam] ?? lijst[naam].voor.includes(speler);
export async function leesKeuzes(db) {
  if (!Object.keys(PLUGINS).length) return;
  try { Object.assign(keuzes, JSON.parse(localStorage.getItem(KOPIE)) || {}); } catch { /* geen opslag */ }
  if (db) try { for (const d of (await wacht(db.collection('plugins').get(), 4000)).docs) keuzes[d.id] = d.data(); localStorage.setItem(KOPIE, JSON.stringify(keuzes)); } catch (e) { console.info('plugins: databank niet gelezen', e?.message); }
}
export async function zetAan(db, naam, speler, aan) {
  keuzes[speler] = { ...keuzes[speler], [naam]: aan }; try { localStorage.setItem(KOPIE, JSON.stringify(keuzes)); } catch { /* geen opslag */ }
  if (db) try { await db.doc('plugins/' + speler).set(keuzes[speler]); } catch (e) { console.info('plugins: niet bewaard', e?.message); }
}

/* proef: met ?plugin=naam in het adres staat een plugin aan zonder speler (voor testen) */
export async function startPlugins({ speler = null, spel = null, db = null } = {}, lijst = PLUGINS) {
  actief = []; const proef = new URLSearchParams(window.__q ?? location.search).get('plugin')?.split(',') ?? [];
  await Promise.all(Object.entries(lijst).filter(([naam]) => proef.includes(naam) || speler && isAan(naam, speler, lijst)).map(async ([naam, L]) => {
    const p = { naam, h: {} }, meting = {
      async schrijf(id, o) { if (!db) return false; try { await db.doc(`meting/${naam}-${id}`).set({ ...o, plugin: naam, speler }); return true; } catch (e) { console.info('meting niet bewaard', e?.message); return false; } },
      async lees(van = naam) { if (!db) return []; try { return (await db.collection('meting').get()).docs.map(d => ({ id: d.id, ...d.data() })).filter(d => d.plugin === van && d.speler === speler).map(d => ({ ...d, id: d.id.slice(van.length + 1) })); } catch { return []; } }, // van: ook de meting van een andere plugin lezen, enkel om te lezen
    };
    const sleutel = id => `${KOPIE}-${naam}-${id}`, bewaar = {
      async lees(id) { let o = null; try { o = JSON.parse(localStorage.getItem(sleutel(id))); } catch { /* geen opslag */ } if (db) try { const d = await wacht(db.doc(`plugin/${naam}-${id}`).get(), 4000), q = d.exists ? d.data() : null; if (q && (q.op ?? 0) >= (o?.op ?? 0)) o = q; } catch (e) { console.info('plugin niet gelezen', e?.message); } return o; },
      async schrijf(id, object) { const o = { ...object, op: Date.now(), speler }; try { localStorage.setItem(sleutel(id), JSON.stringify(o)); } catch { /* geen opslag */ } if (db) try { await db.doc(`plugin/${naam}-${id}`).set(o); } catch (e) { console.info('plugin niet bewaard', e?.message); } },
    };
    try { p.h = await wacht((async () => (await L.laad()).default.start({ speler, spel, meting, bewaar }))(), 4000) || {}; actief.push(p); } catch (e) { uit(p, 'start', e); }
  }));
}
export const aan = naam => actief.some(p => p.naam === naam && !p.h.alleenMeten);
export const pluginsAan = () => actief.map(p => p.naam);
/* een bericht: niemand antwoordt */
export function meld(haak, ...a) { for (const p of [...actief]) if (p.h[haak]) try { const r = p.h[haak](...a); r?.catch?.(e => uit(p, haak, e)); } catch (e) { uit(p, haak, e); } }
/* een lijst die een plugin mag aanpassen. De plugin krijgt een kopie; wat geen lijst van dezelfde soort is, telt niet */
export function pas(haak, lijst, g) { for (const p of [...actief]) if (p.h[haak]) try { const r = p.h[haak](lijst.map(q => q && typeof q === 'object' ? { ...q } : q), g); if (Array.isArray(r) && r.every(q => typeof q === typeof (lijst[0] ?? q))) lijst = r; else if (r !== undefined) throw Error('geen lijst'); } catch (e) { uit(p, haak, e); } return lijst; }
/* iets van een plugin dat later loopt, zoals een knop */
export function vang(waar, doe) { try { const r = doe?.(); r?.catch?.(e => console.info('plugin: ' + waar, e)); } catch (e) { console.info('plugin: ' + waar, e); } }
/* een vraag aan de plugins: de eerste die een antwoord heeft, anders null. Zo leest een model bv. antwoord('wand') */
export function antwoord(haak, ...a) { for (const p of [...actief]) if (p.h[haak]) try { const r = p.h[haak](...a); if (r != null) return r; } catch (e) { uit(p, haak, e); } return null; }
export const heeft = haak => actief.some(p => p.h[haak]);
