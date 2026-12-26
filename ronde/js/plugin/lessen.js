// Plugin "lessen": leermomenten die beginnen met een vraag van een kind (Thomas, 26-12-2026). Nu: vogels aan hun zang en grond in je hand.
// Een kind vraagt iets aan zijn vader of moeder, in de gewone ballon met twee knoppen. Ga je mee, dan volgt de camera het kind en opent de les.
// Niet reageren = een andere kans later; "Nu niet" = dit jaar een ander onderwerp. Alle regels: plugin/lessen/regels.js. Wat er onthouden wordt, staat per bewaard spel in plugin/lessen-<id>.
// Schrijft nooit in R of S. De lessen zelf (kaartje, geluid, hand) laden pas als er een les begint.
import * as Rg from './lessen/regels.js';
import { isAan } from '../plugins.js';
import { vorige, volgendeBeurt } from './spelmeting.js';
import { REEKS } from './stilkijken.js';

const EEN = ['Een visser', 'Een herder', 'Een bouwer', 'Een zoeker'], VRAAG = 'les';
export default {
  naam: 'lessen',
  async start(m) {
    /* loopt bij deze speler nog de reeks van stil kijken (Klaus, vier beurten), dan zwijgen de lessen: extra vragen zouden die meting vertekenen.
       Na de vierde beurt gaan ze vanzelf aan (beslist door de coördinator, 26-12). */
    if (m.speler && isAan('stilkijken', m.speler)) {
      const beurt = volgendeBeurt(await vorige({ speler: m.speler, meting: { lees: () => m.meting.lees('stilkijken') } }, 2500), Date.now());
      if (beurt < REEKS.length) return {};
    }
    const niveau = Rg.niveauVan(m.speler);
    let L = null, id = null, laadt = null, bezig = false, spel = null, vraagNu = null;
    const bewaar = () => id && id !== 'nieuw' && m.bewaar.schrijf(id, L); // zonder nummer niets bewaren: anders erft het volgende nieuwe spel, ook van een ander, deze staat
    const meet = (wat, o = {}) => m.meting?.schrijf?.(`${id}-${Date.now()}`, { wat, niveau, ...o, nu: spel?.R?.nu, sz: spel?.R?.sz, t: Date.now() });
    const laad = async sid => { const o = sid === 'nieuw' ? null : await m.bewaar.lees(sid).catch(() => null); L = o?.v === 1 ? o : Rg.nieuweStaat(); L.open = null; id = sid; };

    /* een nieuw spel krijgt pas een nummer als het bewaard wordt: tot dan heet het 'nieuw', daarna verhuist wat we al weten */
    const spelId = s => s?.id ?? m.spel ?? null;
    function vraag(s, q) {
      const R = s.R, kind = R.kinderen[q.wie.kind], ouder = R.wie[q.wie.ouder]; if (!kind || !ouder) return;
      const A = q.wie.aan[0].toUpperCase() + q.wie.aan.slice(1);
      const T = q.onderwerp === 'grond' ? [`${A}, waarom plakt deze grond en die niet?`, 'Ik kom kijken']
        : q.soort === 'overname' ? ['Zal ik voortaan op de vogels letten?', 'Ja, graag']
        : q.soort === 'herhaal' ? [`${A}, ik hoor hem weer! Wie was dat ook alweer?`, 'Ik kom luisteren']
        : [`${A}, wie zingt daar?`, 'Ik kom luisteren'];
      Rg.gevraagd(L, R, q); vraagNu = q; bewaar(); meet('vraag', { onderwerp: q.onderwerp, soort: q.soort, vogel: q.vogel });
      const nee = q.soort === 'overname' ? ['Nog niet', () => { vraagNu = null; L.open = null; bewaar(); meet('overname', { ja: false }); }]
        : ['Nu niet', () => { vraagNu = null; Rg.geweigerd(L, R); bewaar(); meet('nunniet', { onderwerp: q.onderwerp }); }];
      s.vraag(VRAAG, kind, T[0], [[T[1], () => mee(s, q, kind, ouder)], nee]);
    }
    async function mee(s, q, kind, ouder) {
      vraagNu = null; const R = s.R;
      if (q.soort === 'overname') { Rg.meegegaan(L, R); Rg.vogelsOvergenomen(L, true); bewaar(); meet('overname', { ja: true }); s.zeg(kind, 'Dan let ik op de vogels. Het plankje blijft bij het vuur.'); s.noteer('vogels', kind, 'Let voortaan zelf op de vogels.'); return; }
      Rg.meegegaan(L, R); bewaar(); bezig = true; const t0 = Date.now(); meet('mee', { onderwerp: q.onderwerp, soort: q.soort, vogel: q.vogel });
      try {
        s.volg(kind); await new Promise(r => setTimeout(r, 1300));
        const c = { niveau, eiland: globalThis.__eiland, sz: R.sz, ouder: EEN[ouder.gezin] ?? 'Een ouder', kind: 'Een kind', G: s.geluid?.G };
        if (q.onderwerp === 'vogels') {
          const { vogelLes } = await import('./lessen/vogels.js'), uit = await vogelLes({ ...c, soort: q.soort, vogel: q.vogel, gekend: L.gekend.slice() });
          if (!uit.gestopt) { if (uit.soort === 'nieuw') { Rg.vogelGeleerd(L, s.R, q.vogel); s.noteer('vogels' + q.vogel, kind, `Kent ${Rg.VOGELS[q.vogel].naam} nu aan zijn zang.`); } else Rg.vogelHerhaald(L, s.R, q.vogel); }
          meet('klaar', { onderwerp: 'vogels', ...uit, duur: Date.now() - t0 });
        } else {
          const { grondLes } = await import('./lessen/grond.js'), uit = await grondLes(c);
          if (!uit.gestopt) { Rg.grondGedaan(L, s.R, uit); s.noteer('grond', ouder, 'Weet nu welke grond waarvoor dient.'); }
          meet('klaar', { onderwerp: 'grond', ...uit, duur: Date.now() - t0 });
        }
      } finally { bezig = false; bewaar(); }
    }

    return {
      stap(proef, dt, s) {
        spel = s; const sid = spelId(s) ?? 'nieuw';
        if (!L) { laadt ??= laad(sid).catch(() => { L = Rg.nieuweStaat(); id = sid; }); return; }
        if (sid !== id) { if (id === 'nieuw') { id = sid; bewaar(); } else { L = null; laadt = null; return; } }
        if (bezig || vraagNu || !s.vrij()) return;
        const q = Rg.volgende(L, s.R, niveau); if (q) vraag(s, q);
      },
      /* het seizoen is voorbij: een open vraag is een gemiste kans en gaat weg */
      avond(R) { if (!L || !vraagNu) return; spel?.weg(VRAAG); const q = Rg.avond(L, R); vraagNu = null; bewaar(); if (q) meet('gemist', { onderwerp: q.onderwerp }); },
      /* een hut die na de grondles geplaatst wordt, onthoudt de gekozen wand; oudere hutten blijven zoals ze waren */
      geplaatst(g) { const w = L?.grond?.klaar && L.grond.keuze ? (L.grond.gemengd ? 'meng' : 'leem') : null; if (g?.soort !== 'hut' || !w) return; (L.hutten ??= []).push({ x: +g.x.toFixed(2), z: +g.z.toFixed(2), wand: w }); bewaar(); },
      /* antwoord('wand', plan) voor het hutmodel, enkel beeld: 'leem' = glad, 'meng' = klei met zand en stro (stro zichtbaar, hier en daar een fijne krimpbarst), null = zoals nu */
      wand(plan) { const v = plan?.vorm ?? plan; if (!L?.hutten || v?.x == null) return null; return L.hutten.find(h => Math.hypot(h.x - v.x, h.z - v.z) < 1)?.wand ?? null; },
      dicht() { if (L) bewaar(); import('./lessen/klank.js').then(k => k.stop()).catch(() => {}); },
    };
  },
};
