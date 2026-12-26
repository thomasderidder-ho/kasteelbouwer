/* Vrij bouwen: waar staat iets goed? Zoekt hoogstens drie plekken die onderling verschillen, met in enkele woorden waarom.
   goedePlekken(R, soort, vormOp) geeft [{ x, z, hoek, tekst }]. vormOp({ x, z }) geeft de vorm zoals ze daar zou staan.
   Of iets mag, beslist plekFout in kamp.js; hier wordt enkel gekozen tussen de plekken die mogen. */
import { plekFout, buren, vanBoom, waterdiepte, SOORTEN } from './kamp.js';
import { hoogte, totBeek, PLANTEN } from './land.js';
import { plekWoord, goedWoord } from './elementen.js';
const af = (a, x, z) => Math.hypot(a.x - x, a.z - z);
/* hoogteverschil per meter over de breedte van het bouwwerk */
function schuin(x, z, r) { let laag = 1e9, hoog = -1e9; for (let i = 0; i < 8; i++) { const h = hoogte(x + Math.sin(i * .785) * r, z + Math.cos(i * .785) * r); laag = Math.min(laag, h); hoog = Math.max(hoog, h); } return (hoog - laag) / (2 * r); }
const uitzicht = (x, z) => { let y = 0; for (let i = 0; i < 12; i++) y += hoogte(x + Math.sin(i * .524) * 16, z + Math.cos(i * .524) * 16) / 12; return hoogte(x, z) - y; };
const vlak = s => s < .05 ? 'Mooi vlak' : s < .11 ? 'Bijna vlak' : 'Schuine grond', bij = (d, dicht = 10, ver = 19) => d < dicht ? 'dicht bij het vuur' : d > ver ? 'ver van het vuur' : '';
/* per soort: [punten, woorden]; q = { x, z, vorm, s: schuinte, d: afstand tot het vuur, b: afstand tot de dichtste boom } */
const WAARDE = {
  weide: (q, R) => { const k = Math.max(0, vanBoom(q.vorm, R.kamp.x, R.kamp.z)); return [-q.s * 60 - k * .35, [vlak(q.s), k < 8 ? 'dicht bij het kamp' : k > 16 ? 'ver van het kamp' : 'niet ver van het kamp']]; },
  kuil: q => { const w = waterdiepte(q.x, q.z); return [-w * 26 - q.d * .3, [w < .42 ? 'Het water zit niet diep' : w < .75 ? 'In de zomer weinig water' : 'Het water zit diep', q.d < 18 ? 'dicht bij het kamp' : q.d > 28 ? 'ver om te dragen' : '']]; },
  akker: q => { const w = totBeek(q.x, q.z); return [-q.s * 60 - w * .12 - q.d * .15 + Math.min(q.b, 7) * .5, [vlak(q.s), w < 14 ? 'dicht bij de beek' : q.b > 6 ? 'veel zon' : '']]; },
  zon: q => [Math.min(q.b, 9) * 1.2 - q.d * .3 - q.s * 15, [q.b > 6 ? 'Veel zon' : q.b > 3.5 ? 'Een beetje schaduw' : 'Veel schaduw', bij(q.d)]],
  bank: q => { const u = uitzicht(q.x, q.z); return [u * 2 - q.d * .15 - q.s * 12, [u > 1.2 ? 'Hoog, je kijkt ver' : u > .3 ? 'Een beetje hoger' : 'Lager gelegen', bij(q.d)]]; },
  slapen: q => [-q.s * 80 - q.d * .3, [vlak(q.s), bij(q.d)]],
  /* wind en regenwater wegen mee, maar beslissen niet: dicht bij het vuur in de wind blijft een echte keuze. Wie een zeil verhangt (los), zoekt net een betere plek: dan komt die eerst */
  bed: (q, R, soort, stil) => { const w = stil ? [] /* proef stil kijken: wind en water zie je pas als je kijkt */ : plekWoord(R, soort, q.x, q.z), g = stil || w.length ? '' : goedWoord(soort, q.x, q.z, R); return [(g ? 6 : 0) - q.s * 80 - q.d * .3 - w.length * (R.plannen.some(p => p.los) ? 60 : 4), [...w.map((t, i) => i ? t[0].toLowerCase() + t.slice(1) : t), g || !w.length && vlak(q.s), bij(q.d)]]; },
};
Object.assign(WAARDE, { moes: WAARDE.akker, mijt: WAARDE.zon, hooi: WAARDE.zon, afdak: WAARDE.bed, hut: WAARDE.bed, rek: WAARDE.slapen, schaduw: WAARDE.slapen, palen: WAARDE.slapen });
/* plekken die een melding noemde en die voor dit werk dienen */
export const vondstenVoor = (R, soort) => soort === 'kuil' && R.natteGrond ? [{ ...R.natteGrond, tekst: 'Natte grond, gevonden door de kinderen' }] : [];
export function goedePlekken(R, soort, vormOp, stil) {
  stil &&= !R.plannen.some(p => p.los); // wie een zeil verhangt, krijgt meteen te horen waar het beter is
  const S = SOORTEN[soort], W = WAARDE[soort]; if (!W || S.gebaar === 'lijn' || S.gebaar === 'direct') return [];
  const ver = soort === 'kuil' ? 44 : 33, r = S.gebaar === 'vlak' ? soort === 'moes' ? 6 : 4 : 2.4, groot = [...PLANTEN.filter(p => !p.soort && af(p, R.kamp.x, R.kamp.z) < ver + 12), ...buren(R), R.kamp], L = [];
  for (let x = R.kamp.x - ver; x <= R.kamp.x + ver; x += 2) for (let z = R.kamp.z - ver; z <= R.kamp.z + ver; z += 2) { if (af(R.kamp, x, z) > ver) continue; const vorm = vormOp({ x, z }); if (plekFout(soort, vorm, R)) continue;
    const [punt, woorden] = W({ x, z, vorm, s: schuin(x, z, r), d: af(R.vuur, x, z), b: Math.min(...groot.map(p => af(p, x, z))) }, R, soort, stil); L.push({ x, z, hoek: vorm.hoek, punt, tekst: woorden.filter(Boolean).join(', '), /* een nadeel dat je best eerst ziet */ let: /Schuine|In de wind|regenwater|weinig water|zit diep|Veel schaduw|Lager|ver /.test(woorden.join(' ').replace('niet ver', '')) }); }
  L.sort((a, b) => b.punt - a.punt); const uit = [], los = S.gebaar === 'vlak' ? 9 : 7, vrij = q => uit.every(u => af(u, q.x, q.z) > los);
  /* noemde iemand een plek voor dit werk, dan staat die hier altijd bij, en eerst (vaste regel, Thomas 24-12) */
  for (const v of vondstenVoor(R, soort)) { const vorm = vormOp(v), q = plekFout(soort, vorm, R) ? L.filter(q => af(q, v.x, v.z) < 8).sort((a, b) => af(a, v.x, v.z) - af(b, v.x, v.z))[0] : { x: v.x, z: v.z, hoek: vorm.hoek, punt: 0 }; if (q && vrij(q)) uit.push({ ...q, tekst: v.tekst, let: false, vondst: true }); }
  for (const q of L) if (uit.length < 3 && vrij(q) && uit.every(u => u.tekst !== q.tekst)) uit.push(q);
  for (const q of L) if (uit.length < 2 && vrij(q)) uit.push(q);
  /* proef stil kijken: van de drie plekken is er minstens één uit de wind en droog, als die er is. Anders levert goed kijken niets op */
  const slecht = q => plekWoord(R, soort, q.x, q.z).length > 0; if (stil && uit.length > 1 && uit.every(slecht)) { const rest = uit.slice(0, -1), q = L.find(q => rest.every(u => af(u, q.x, q.z) > los) && !slecht(q)); if (q) { uit.pop(); uit.splice(Math.abs(Math.round(q.x * 7 + q.z * 13)) % (uit.length + 1), 0, q); /* niet altijd de laatste, anders hoef je niet te kijken */ } } return uit;
}
/* is er rond het kamp een plek die uit de wind en droog is? Enkel dan stelt het bord voor om een zeil te verhangen. Onthouden tot er iets bijkomt of wegvalt */
let beterVan = '', beterIs = false;
export function kanBeter(R, p) {
  const k = [p.id, p.vorm.x, p.vorm.z, R.nu, R.gekapt.length, R.zichtV, ...R.plannen.map(q => `${q.id}${q.vernield ? 'x' : ''}`)].join(); if (k === beterVan) return beterIs; const was = p.los; p.los = true;
  const q = goedePlekken(R, 'afdak', v => ({ x: v.x, z: v.z, hoek: p.vorm.hoek }))[0]; p.los = was; beterVan = k; return beterIs = !!q && !plekWoord(R, 'afdak', q.x, q.z).length;
}
