/* Kasteelbouwer – piste Santorini voor het model: massieve cellen met plat dak op een helling. Zet hellingdorp.js om naar de vorm
   die model.js verwacht: voorstel, vlakken, bewerken, info en camera's. Zuivere data, geen three.js. */
import { maakPlan, volgorde, vulDorp, kavelBij, MOD, S } from './hellingdorp.js';
import { bouwVlakken, hemel } from './hellingdorp-beeld.js';
import { cameras } from './hellingdorp-camera.js';

const VORM = { vol: 'Kamers naast elkaar, over de volle diepte', L: 'Kamer met een hof ernaast', hof: 'Kamers achter een ommuurd hof', rij: 'Twee kamers aan de steeg', trap: 'Twee kamers met een eigen trap ertussen', terras: 'Kamer met een terras erachter' };
const BIJ = new Set(['keuken', 'half']), VERF = ['#7a6248', '#6f8b93', '#7f8a6c', '#8a6b4d'], kans = i => (Math.imul(i + 11, 2654435761) >>> 8) % 1000 / 1000;   // onbeschilderd hout, dan verbleekt blauw, groen, oker
export const piste = { id: 'santorini', naam: 'Steen en kalk', versie: 2,
  stof: { steen: '#cdb898', kalk: '#fbf7ee' },
  kleuren: { massa: { grijs: '#d6d3cc', materiaal: '#d8c9b0', stof: 'muur' }, dak: { grijs: '#c9c5bc', materiaal: '#d9cfbd', stof: 'dak' }, vloer: { grijs: '#aaa69d', materiaal: '#b8ab97', stof: 'vloer' }, aarde: { grijs: '#8d8475', materiaal: '#7d6549', stof: 'aarde' }, keermuur: { grijs: '#9d978b', materiaal: '#9c8a72', stof: 'keermuur' }, land: { grijs: '#99937f', materiaal: '#8d8262', stof: 'land' }, hout: { grijs: '#6f675c', materiaal: '#7a6248' }, donker: { grijs: '#4b4742', materiaal: '#4a4139' } },
  maak({ hoogte, midden, zaad: z0 = 1 }) { const zaad = z0 + 3;   // zaad 4 geeft op deze helling de beste opbouw
    const plannen = new Map(), planVan = st => { const k = JSON.stringify([st.variatie, st.grenzen]); if (!plannen.has(k)) { if (plannen.size > 12) plannen.clear(); plannen.set(k, maakPlan({ hoogte, midden, seed: zaad, variatie: st.variatie, grenzen: st.grenzen })); } return plannen.get(k); };
    const rasters = new WeakMap(), raster = st => { if (!rasters.has(st)) rasters.set(st, vulDorp(planVan(st), st.gebouwen.map(g => ({ ...g, kavel: g.id })), st)); return rasters.get(st); };
    const kopie = st => JSON.parse(JSON.stringify(st)), bezet = st => new Set(st.gebouwen.map(g => g.id));
    const P = {
      voorstel({ fase = 3, dichtheid = .5, stapeling = .5, variatie = .5 } = {}) { const n = Math.max(1, Math.round([3, 9, 22][fase - 1] * (.55 + dichtheid * .9))), st = { gebouwen: [], variatie, stapeling, grenzen: {}, fase }, plan = planVan(st);
        // het oudste huis is het verst gegroeid: één kamer, dan een tweede, dan een verdieping
        st.gebouwen = volgorde(plan, n).map((id, i) => ({ id, stadium: Math.min(2, fase === 1 ? (i === 0 ? 1 : 0) : Math.floor((n - 1 - i) / (fase === 2 ? 3 : 4))) })); return st; },
      // wit kalken gaat huis per huis: de kern en de oudste huizen eerst, en een muur die pas één laag kreeg toont nog steen
      vlakken(st, { wit = .5 } = {}) { const D = raster(st), G = bouwVlakken(D), plan = D.plan, KAV = new Map(plan.kavels.map(p => [p.id, p])), van = new Map(st.gebouwen.map((g, i) => { const p = KAV.get(g.id), ver = Math.hypot((p.u0 + p.u1) / 2 - plan.cu, (p.v0 - plan.cv) * 1.4) / 90, r = kans(g.id * 3 + 1) * .55 + Math.min(1, ver) * .3 + i / st.gebouwen.length * .15; return [g.id, Math.max(0, Math.min(1, (wit * 1.5 - r) / .32))]; })), straat = Math.max(0, Math.min(1, wit * 1.7 - .2));
        for (const [g, l] of Object.entries(G)) for (const q of l) { const o = q[4] || (q[4] = {}); o.id = o.h >= 0 ? o.h : null; o.wit = o.h >= 0 ? Math.max(van.get(o.h) ?? 0, Math.min(.85, wit * (kans(o.h * 5 + 2) < .15 ? .6 : 1.12))) - (BIJ.has(D.volumes[o.vol]?.rol) && kans(o.vol * 7) < .5 ? .3 : 0) : straat; if (g === 'land') o.witV = q[4].pads; if (o.heel) {   // één gevelvlak krijgt één verloop van licht, ook als het rond openingen in stroken verdeeld is
            const h = o.heel.ao ||= hemel(D, ...o.heel), [a, b, c, d] = o.om ? h : [...h].reverse(); o.ao = o.fr.map(([x, y]) => (a * (1 - x) + b * x) * (1 - y) + (d * (1 - x) + c * x) * y); } else o.ao = hemel(D, q[0], q[1], q[2], q[3], o.uit); if (o.opening === 'deur' || o.opening === 'berging') o.kleur = VERF[o.h >= 0 && o.wit > .35 ? 1 + Math.floor(kans(o.h) * 3) : 0]; }
        return G; },
      // de eerste n huizen, met het stadium dat ze dan hebben: elk nieuw huis laat ook een ouder huis groeien
      groei(st, n) { const N = st.gebouwen.length; return { ...st, gebouwen: st.gebouwen.slice(0, n).map((g, i) => ({ ...g, stadium: Math.min(g.stadium ?? 2, Math.floor((n - 1 - i) / Math.max(1, N / 8))) })) }; },
      binnen(x, z) { const p = P._plan || (P._plan = planVan({ variatie: .5, grenzen: {} })), a = p.as[p.as.length >> 1], dx = x - midden[0], dz = z - midden[1], b = dx * Math.cos(a.h) + dz * Math.sin(a.h), l = dx * Math.sin(a.h) - dz * Math.cos(a.h); return Math.abs(b) < p.nv * MOD / 2 - 7 && Math.abs(l) < p.nu * MOD / 2 - 7; },
      hoogteOp(st, x, z) { return hoogte(x, z); },
      info(st, id) { const g = st.gebouwen.find(q => q.id === id), D = raster(st), H = D.huizen.find(q => q.id === id); if (!g || !H) return null; const boven = H.vols.some(v => D.volumes[v].laag), n = H.vols.filter(v => ['kamer', 'boven'].includes(D.volumes[v].rol)).length;
        return { titel: `Huis met ${n} ${n === 1 ? 'kamer' : 'kamers'}`, tekst: VORM[H.vorm] + (boven ? ', met verdieping' : ''), kan: ['verschuif', 'draai', 'groter', 'kleiner', boven ? 'laagEraf' : 'laagErbij', 'weg'], namen: { draai: 'Spiegelen' } }; },
      bewerk(st0, { actie, id, x, z }) { const st = kopie(st0), i = st.gebouwen.findIndex(g => g.id === id), g = st.gebouwen[i], plan = planVan(st0);
        const klaar = nid => { raster(st); return { staat: st, id: nid }; };
        if (actie === 'nieuw') { const k = kavelBij(plan, x, z, bezet(st)); if (k == null) return { fout: 'Hier is geen vrije plek aan een steeg. Tik dichter bij het dorp.' }; st.gebouwen.push({ id: k, stadium: 1 }); return klaar(k); }
        if (!g) return { fout: 'Tik eerst een huis aan.' };
        if (actie === 'weg') { st.gebouwen.splice(i, 1); return klaar(null); }
        if (actie === 'verschuif') { const k = kavelBij(plan, x, z, new Set([...bezet(st)].filter(q => q !== id))); if (k == null) return { fout: 'Daar is geen vrije plek aan een steeg.' }; if (k === id) return { fout: 'Het huis staat daar al.' }; const D = raster(st0), H = D.huizen.find(q => q.id === id); st.gebouwen[i] = { ...g, id: k, vorm: H.vorm }; return klaar(k); }
        if (actie === 'draai') { g.spiegel = !g.spiegel; return klaar(id); }
        if (actie === 'laagErbij') { g.boven = true; g.stadium = 2; return klaar(id); }
        if (actie === 'laagEraf') { g.boven = false; return klaar(id); }
        if (actie === 'groter' || actie === 'kleiner') { const p = plan.kavels.find(q => q.id === id), kav = plan.stroken.get(p.k).kav, d = actie === 'groter' ? 2 : -2;
          if (actie === 'groter' && (g.stadium ?? 2) < 1) { g.stadium = 1; return klaar(id); }
          if (d < 0 && p.u1 - p.u0 <= 8) { if ((g.stadium ?? 2) > 0) { g.stadium = 0; return klaar(id); } return { fout: 'Kleiner dan één kamer kan niet.' }; } if (d > 0 && p.u1 - p.u0 >= 24) return { fout: 'Breder dan 12 m wordt een huis niet.' };
          const rechts = kav[p.i + 1]?.trap ? kav[p.i + 2] : kav[p.i + 1], links = kav[p.i - 1], kan = q => q && !q.trap && !q.plein && (d < 0 || q.u1 - q.u0 >= 9);
          const key = kan(rechts) ? [p.k + ':' + p.i, d] : kan(links) ? [links.k + ':' + links.i, -d] : null; if (!key) return { fout: 'De buren laten hier geen plaats.' }; st.grenzen[key[0]] = (st.grenzen[key[0]] || 0) + key[1]; return klaar(id); }
        return { fout: 'Dat kan dit huis niet.' }; },
      cameras(st) { const D = raster(st); if (!D.openingen) bouwVlakken(D); const C = cameras(D, hoogte); let x = 0, z = 0, y = 0, n = 0, r = 9; const pt = D.huizen.map(H => { const p = D.plan.punt((H.u0 + H.u1) / 2, (H.v0 + H.v1) / 2); return [p[0], H.vloer, p[1]]; }); for (const p of pt) { x += p[0]; y += p[1]; z += p[2]; n++; }
        // de afstand volgt de omvang van het dorp
        if (n) { x /= n; y /= n; z /= n; for (const p of pt) r = Math.max(r, Math.hypot(p[0] - x, p[2] - z) + 6); const m = D.plan.midden, L = D.plan.L0, f = Math.min(1.1, r / 36); for (const k of ['overzicht', 'zee', 'dichtbij', 'neer', 'boven']) { const c = C[k], g = k === 'dichtbij' ? Math.max(.6, Math.min(1, f)) : f; c.van = [x + (c.van[0] - m[0]) * g, y + 1 + (c.van[1] - L) * g, z + (c.van[2] - m[1]) * g]; c.naar = [x + (c.naar[0] - m[0]) * g, y + 1 + (c.naar[1] - L) * g, z + (c.naar[2] - m[1]) * g]; const h = hoogte(c.van[0], c.van[2]) + 3; if (c.van[1] < h) c.van[1] = h; } }
        return { overzicht: C.overzicht, 'vanaf zee': C.zee, dichtbij: C.dichtbij, 'van achter': C.neer, steeg: C.steeg, trap: C.trapaf, 'van boven': C.boven }; } };
    return P; } };
