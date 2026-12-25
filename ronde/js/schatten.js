// De verzameling van de kinderen: kleine natuurschatten op een plank bij het vuur. Louter plezier: geen nut, geen melding, geen verplichting.
// Elke uitstap kan er één opleveren. De plank groeit mee: eerst één, dan een tweede en een derde erachter.
import { TEKST, hoogte, helling, inBeek } from './land.js';
import { erin, isLijn, langs } from './kamp.js';

const G = 0, O = 1, D = 2, Z = 3, W = 4, B = 5;
// roep = wat een kind zegt als het dit vindt. zin = één waar weetje. teken(b) tekent het stuk: b.blok en b.rond met x opzij, y omhoog, z naar voren, in meter.
export const SCHATTEN = [
  { id: 'gaatje', sz: [G, O, D, Z, W, B], naam: 'Een steen met een gaatje', roep: 'Een steen met een gaatje erin! Die hou ik.', zin: 'Er zijn schelpdieren die gaatjes boren in zachte steen.', teken(b) { b.stof('steen'); for (let i = 0; i < 8; i++) { const a = i * .785; b.blok(Math.cos(a) * .1, .14 + Math.sin(a) * .1, 0, .1, .1, .1, 0xb9b2a4, 0, a); } } },
  { id: 'veer', sz: [G, O, Z, W, B], naam: 'Een veer', roep: 'Een veer van een roofvogel!', zin: 'Een veer is van hetzelfde gemaakt als je nagels.', teken(b) { b.stof('riet'); b.blok(0, .24, 0, .02, .46, .02, 0xe8e0cc, 0, -.3); for (let i = 0; i < 5; i++) b.blok(.03 + i * .022, .18 + i * .07, 0, .13 - i * .012, .065, .02, i % 2 ? 0x8a6a4a : 0xc9b394, 0, -.3); } },
  { id: 'slak', sz: [G, Z, W, B], naam: 'Een gestreept slakkenhuis', roep: 'Kijk, een slakkenhuis met strepen.', zin: 'Een slak krijgt nooit een nieuw huisje. Het groeit met haar mee.', teken(b) { b.stof('wit'); b.rond(0, .12, 0, .13, 0xe6d6b0, .12); b.rond(.03, .15, .05, .095, 0x7a5638, .09); b.rond(.04, .17, .08, .06, 0xe6d6b0, .06); } },
  { id: 'kurk', sz: [O, D, Z], naam: 'Een stuk kurk', roep: 'Een stuk kurk! Het weegt bijna niets.', zin: 'Kurk is de schors van een eik. Het blijft drijven op water.', teken(b) { b.stof('hout'); b.blok(0, .09, 0, .34, .1, .2, 0xa9825a, .2); b.blok(.02, .16, 0, .3, .06, .16, 0x7d5a3c, .2); } },
  { id: 'egel', sz: [G, O, D], naam: 'Een zee-egel zonder stekels', roep: 'Dit was een zee-egel. De stekels zijn weg.', zin: 'Op elk bolletje zat vroeger een stekel vast.', teken(b) { b.stof('wit'); b.rond(0, .1, 0, .15, 0xb98aa0, .1); for (let i = 0; i < 10; i++) { const a = i * .628; b.rond(Math.cos(a) * .12, .13, Math.sin(a) * .12, .022, 0xf0e2e4, .022); } } },
  { id: 'gewei', sz: [W, B], naam: 'Een gewei', roep: 'Een hert is zijn gewei verloren!', zin: 'Een hert verliest elk jaar zijn gewei. Daarna groeit er een nieuw.', teken(b) { b.stof('hout'); b.blok(0, .2, 0, .05, .4, .05, 0xcbb08a, .1, .5); b.blok(-.13, .33, 0, .04, .22, .04, 0xd8c3a2, 0, -.4); b.blok(.06, .16, 0, .035, .18, .035, 0xd8c3a2, 0, -.7); } },
  { id: 'galappel', sz: [Z, W], naam: 'Een bolletje van een eik', roep: 'Er groeit een houten bolletje aan deze tak.', zin: 'Een kleine wesp legde een eitje in de eik. De boom maakte er dit bolletje rond.', teken(b) { b.stof('hout'); b.blok(0, .06, 0, .36, .03, .03, 0x6d5138, .3); b.rond(-.05, .13, .02, .08, 0xa8744a, .08); b.rond(.1, .11, -.02, .055, 0x96653f, .055); } },
  { id: 'denappel', sz: [O, D, Z, W], naam: 'Een dennenappel', roep: 'Een dennenappel, helemaal open!', zin: 'Als het regent, gaat hij dicht. Als het droog is, gaat hij open.', teken(b) { b.stof('hout'); for (let l = 0; l < 4; l++) for (let i = 0; i < 6; i++) { const a = i * 1.047 + l * .5, r = .11 - l * .025; b.blok(Math.cos(a) * r, .06 + l * .065, Math.sin(a) * r, .08, .03, .08, l % 2 ? 0x7c5a3c : 0x94704c, -a); } } },
  { id: 'glinster', sz: [G, O, D, Z, W, B], naam: 'Een steen die glinstert', roep: 'Deze steen glinstert in de zon!', zin: 'In de steen zitten heel dunne plaatjes. Die werken als spiegeltjes.', teken(b) { b.stof('steen'); b.blok(0, .11, 0, .24, .18, .2, 0x8b8a88, .4, .2); for (let i = 0; i < 7; i++) b.blok(-.09 + i * .03, .16 + (i * 5 % 4) * .02, .09 - (i * 3 % 5) * .02, .025, .025, .025, 0xffffff, i); } },
  { id: 'cicade', sz: [O, D], naam: 'Het velletje van een cicade', roep: 'Een beestje van papier! Nee, het is leeg.', zin: 'Een cicade is uit dit velletje gekropen. Daarna kon ze vliegen.', teken(b) { b.stof('riet'); b.blok(0, .15, 0, .05, .3, .05, 0x7a6044, 0, .15); b.rond(.03, .18, .05, .06, 0xd8b070, .1); b.rond(.02, .28, .05, .045, 0xe2c088, .045); for (const y of [.12, .18, .24]) b.blok(.03, y, .05, .17, .015, .015, 0xc89c5c, .2); } },
  { id: 'drijfhout', sz: [D, Z, W, B], naam: 'Een tak uit de zee', roep: 'Deze tak lijkt op een vis.', zin: 'Het zand en de golven hebben het hout glad gemaakt.', teken(b) { b.stof('hout'); b.blok(0, .09, 0, .34, .09, .1, 0xd2c8b6, .1, .08); b.blok(-.19, .11, 0, .1, .17, .04, 0xc2b7a4, .1, .6); b.rond(.12, .13, .05, .015, 0x2b2a28, .015); } },
  { id: 'ei', sz: [G, B], naam: 'Een stuk van een merelei', roep: 'Een blauw eitje! Het is leeg.', zin: 'Het jong is er al uit. De ouders dragen de lege schaal weg van het nest.', teken(b) { b.stof('riet'); b.rond(0, .05, 0, .16, 0x9a8258, .05); b.stof('wit'); b.rond(0, .12, 0, .075, 0x8fc4bd, .09); b.rond(.01, .19, 0, .05, 0xf2f0e6, .02); } },
  { id: 'kastanje', sz: [Z], naam: 'Een kastanje in haar bolster', roep: 'Au! Die prikt. Er zit een kastanje in.', zin: 'De stekels beschermen de kastanje tot ze rijp is.', teken(b) { b.stof('blad'); for (let i = 0; i < 12; i++) { const a = i * .524; b.blok(Math.cos(a) * .12, .1, Math.sin(a) * .12, .1, .03, .03, 0xa7a552, -a, .5); } b.stof('hout'); b.rond(0, .12, 0, .085, 0x6b3a1e, .08); } },
  { id: 'slangenvel', sz: [G, O, D], naam: 'Het vel van een slang', roep: 'Een slangenvel. De slang zelf is weg.', zin: 'Een slang groeit, maar haar vel niet. Dus kruipt ze eruit.', teken(b) { b.stof('zeil'); for (let i = 0; i < 11; i++) b.blok(-.17 + i * .034, .05, Math.sin(i * .9) * .07, .05, .025, .055, i % 2 ? 0xd9d2bd : 0xb7ae94, Math.cos(i * .9) * .8); } },
  { id: 'schelp', sz: [G, O, D, B], naam: 'Een schelp met een rond gaatje', roep: 'In deze schelp zit een gaatje. Daar kan een touwtje door.', zin: 'Een zeeslak boorde dit gaatje. Zo kon ze het dier in de schelp opeten.', teken(b) { b.stof('wit'); for (let i = 0; i < 7; i++) { const a = -.75 + i * .25; b.blok(Math.sin(a) * .1, .06 + Math.cos(a) * .1, 0, .045, .2, .04, i % 2 ? 0xf1e4d2 : 0xdcb99a, 0, -a); } b.rond(0, .09, .03, .018, 0x3a332c, .018); } },
];
export const schat = id => SCHATTEN.find(s => s.id === id);
if (TEKST.noot) { const { kleur, hoed, ...w } = TEKST.noot.schat; Object.assign(schat('kastanje'), w, { teken(b) { b.stof('hout'); b.rond(0, .1, 0, .1, kleur, .1); b.rond(0, .19, 0, .06, kleur, .08); b.rond(0, .045, 0, .115, hoed, .05); } }); }

export const PER_SEIZOEN = 1, SAMEN = 2; // zoveel vinden ze zelf, en zoveel als jij meegaat of hen ergens heen stuurt
export function nieuweSchat(R, samen) { // wat ze op deze uitstap vinden, of null
  const heb = [...(R.schatten || []).map(s => s.id), ...(R.speur || []).map(g => g.schat)], nu = (R.schatten || []).filter(s => s.nu === R.nu).length + (R.speur || []).filter(g => g.schat).length; if (nu >= (samen ? SAMEN : PER_SEIZOEN)) return null;
  const l = SCHATTEN.filter(s => s.sz.includes(R.sz) && !heb.includes(s.id)); if (!l.length) return null; const min = Math.min(...l.map(s => s.sz.length)), k = R.r() < .6 ? l.filter(s => s.sz.length <= min + 1) : l; return k[Math.floor(R.r() * k.length)].id; // wat maar kort te vinden is, eerst
}
export function legSchat(R, id) { R.schatten ||= []; if (!R.schatten.some(s => s.id === id)) R.schatten.push({ id, nu: R.nu }); schatplek(R); }

// ---- waar de plank ligt: dicht bij het vuur, op vlakke grond, en nooit in de weg van een bouwwerk. De voorkant kijkt weg van het vuur: daar zit niemand voor ----
const vrij = (R, x, z) => hoogte(x, z) > .8 && !inBeek(x, z) && helling(x, z).s < .32 && Math.hypot(x - R.kamp.x, z - R.kamp.z) > 1.9 && !(R.extra || []).some(e => Math.hypot(e.x - x, e.z - z) < 3) && !R.plannen.some(p => !p.vernield && (isLijn(p) ? langs(p.vorm.punten, 1).some(q => Math.hypot(q[0] - x, q[1] - z) < 1.8) : erin(p, x, z, 1.5) || Math.hypot(p.werf[0] - x, p.werf[1] - z) < 1.5));
export function schatplek(R) {
  const q = R.schatplek; if (q && vrij(R, q.x, q.z)) return q; let best = q || null, w = 1e9;
  for (let r = 5.6; r < 12; r += .7) for (let i = 0; i < 24; i++) { const a = i * .262, x = R.vuur.x + Math.sin(a) * r, z = R.vuur.z + Math.cos(a) * r, k = r + helling(x, z).s * 8; if (k < w && vrij(R, x, z)) { w = k; best = { x: +x.toFixed(2), z: +z.toFixed(2), hoek: +Math.atan2(x - R.vuur.x, z - R.vuur.z).toFixed(2) }; } }
  return R.schatplek = best;
}
/* in het echte landschap (jaar 1) liggen de stukken op ware grootte dicht bij elkaar; in het grijs zijn ze vergroot */ const ECHT = !!globalThis.__jaar1;
export const RIJ = 5, TUSSEN = ECHT ? .2 : .5, DIEP = ECHT ? .18 : .46, HOOG = ECHT ? .2 : .34, TREDE = ECHT ? .09 : .2;
export function stukPlek(R, i) { // waar stuk i ligt; elke volgende rij ligt hoger, zoals op een trapje
  const q = R.schatplek, l = Math.floor(i / RIJ), u = (i % RIJ - (RIJ - 1) / 2) * TUSSEN, v = -l * DIEP, c = Math.cos(q.hoek), s = Math.sin(q.hoek); return { x: q.x + u * c + v * s, y: hoogte(q.x, q.z) + HOOG + l * TREDE, z: q.z - u * s + v * c, c, s };
}
export function tekenSchatten(R, { blok, rond, T = () => {} }) {
  const n = R.schatten?.length; if (!n || !R.schatplek) return; const q = R.schatplek, y = hoogte(q.x, q.z), c = Math.cos(q.hoek), s = Math.sin(q.hoek);
  for (let l = 0; l <= (n - 1) / RIJ; l++) { const x = q.x - l * DIEP * s, z = q.z - l * DIEP * c, h = .27 + l * .2; T('hout'); blok(x, y + h, z, q.hoek, RIJ * TUSSEN + .2, .07, .44, .62 + l * .05); T('steen'); for (const k of [-1, 1]) blok(x + k * c, y + h / 2 - .06, z - k * s, q.hoek + k * .2, .34, h, .36, .72); }
  R.schatten.forEach(({ id }, i) => { const p = stukPlek(R, i), d = (x, z) => [p.x + x * p.c + z * p.s, p.z - x * p.s + z * p.c]; schat(id)?.teken({ stof: T,
    blok: (x, h, z, sx, sy, sz, g, ry = 0, rz = 0) => { const [a, b] = d(x, z); blok(a, p.y - .04 + h, b, q.hoek + ry, sx, sy, sz, g, 0, rz); }, rond: (x, h, z, r, g, ry) => { const [a, b] = d(x, z); rond(a, p.y - .04 + h, b, r, g, ry); } }); });
}
