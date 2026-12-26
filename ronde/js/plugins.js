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
   m = { speler, spel, meting }. spel = nummer van het bewaarde spel, of null bij een nieuw spel. meting.schrijf(id, object) en meting.lees() gaan naar de eigen verzameling meting in de databank.
   spel = { R, beeld, id, ververs() }: enkel om te lezen. Een plugin schrijft nooit in R of S, dus een bewaard spel is met en zonder plugin gelijk. ververs() tekent de woorden bij de voorvertoning opnieuw.
   Moet het tekenen van het land zelf anders (shaders), dan mag een bestand in kern/ aan('naam') vragen: dat geldt vanaf het laden. Start een plugin om enkel te meten, dan geeft start { alleenMeten: true } mee en blijft aan('naam') neen.
   Gaat er iets fout, dan gaat de plugin uit tot de pagina opnieuw laadt en loopt het spel door. */
export const PLUGINS = {
  // naam: { titel: 'wat Thomas leest bij aan- en uitzetten', voor: ['klaus'], laad: () => import('./plugin/naam.js') },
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
      async lees() { if (!db) return []; try { return (await db.collection('meting').get()).docs.map(d => ({ id: d.id, ...d.data() })).filter(d => d.plugin === naam && d.speler === speler).map(d => ({ ...d, id: d.id.slice(naam.length + 1) })); } catch { return []; } },
    };
    try { p.h = await wacht((async () => (await L.laad()).default.start({ speler, spel, meting }))(), 4000) || {}; actief.push(p); } catch (e) { uit(p, 'start', e); }
  }));
}
export const aan = naam => actief.some(p => p.naam === naam && !p.h.alleenMeten);
export const pluginsAan = () => actief.map(p => p.naam);
/* een bericht: niemand antwoordt */
export function meld(haak, ...a) { for (const p of [...actief]) if (p.h[haak]) try { const r = p.h[haak](...a); r?.catch?.(e => uit(p, haak, e)); } catch (e) { uit(p, haak, e); } }
/* een lijst die een plugin mag aanpassen. De plugin krijgt een kopie; wat geen lijst van dezelfde soort is, telt niet */
export function pas(haak, lijst, g) { for (const p of [...actief]) if (p.h[haak]) try { const r = p.h[haak](lijst.map(q => q && typeof q === 'object' ? { ...q } : q), g); if (Array.isArray(r) && r.every(q => typeof q === typeof (lijst[0] ?? q))) lijst = r; else if (r !== undefined) throw Error('geen lijst'); } catch (e) { uit(p, haak, e); } return lijst; }
export const heeft = haak => actief.some(p => p.h[haak]);
