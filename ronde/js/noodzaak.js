// Wat dit seizoen echt nodig is, met wat er gebeurt als je het laat liggen. Al de rest is vrije keuze.
// nodigNu(R) geeft hoogstens MAX punten, het dringendste eerst: { id, naam, gevolg, klaar, naar of soort, of }.
//   klaar = er staan genoeg mensen op, wie vrij is begint er zelf aan, of het is al in orde. naar = 'eten', 'h-brand', 'h-balk', 'p' + nummer van een plan. soort = nog te plaatsen.
//   of    = het andere antwoord op dezelfde zorg (altijd minstens één).
//   eerst = er ontbreekt een grondstof die nog niemand vond: { wat, wie, n, kost, loopt }. Q.zetEerst(R, id) stuurt de verkenners er recht naartoe; loopt = dat is al gekozen.
// Zuivere regels, geen scherm: het werkbord en de proefspelers lezen hetzelfde.
import * as Q from './jaar.js';
import { SOORTEN, stukkeZeilen } from './kamp.js';
import { mensen, slaapt } from './welzijn.js';
import { ZWAARTE } from './zwaarte.js';
import { waait, staatNat, wind, GRENS, achterMuur, oudeLuwte } from './elementen.js';
import { kanBeter } from './kiesplek.js';
import { neemtOver, wilKuil } from './overname.js';

export const MAX = 4;
const staat = (R, s) => R.plannen.filter(p => p.soort === s && !p.vernield), komt = (R, s) => staat(R, s).filter(p => p.klaar == null && (Q.belofte(R, p).ok && p.ploeg > 0 || Q.komtVanzelf(R, p)));
const plan = (R, s) => { const p = staat(R, s).find(p => p.klaar == null && !komt(R, s).includes(p)); return p ? { naar: 'p' + p.id } : { soort: s }; };

export function etenStraks(R) { return R.eten + Q.nogErbij(R) - Q.eet(R) * (1 - R.t); } // zoveel planken blijven er over op het einde van dit seizoen, zonder oogst en zonder wat de kinderen meebrengen
export function houtStraks(R) { return R.hout + (R.haal.brand ? Q.houtSchatting(R, 'brand', R.haal.brand) : 0) - Q.brandt(R, R.sz); }
export function beddenStraks(R) { return Q.slaapplaats(R) + 3 * (komt(R, 'afdak').length + komt(R, 'hut').length) + (komt(R, 'herstel').length ? 3 * stukkeZeilen(R).length : 0); }

const VRAAGT = { rek: ['riet'], hut: ['riet'] }; // zonder deze grondstof begint het niet, en alleen verkenners kunnen ze vinden
function eerstNood(R, soort) { const wat = VRAAGT[soort]?.find(m => !R.bekend(m)); return wat && { wat, wie: 'verkenners', n: 2, kost: 'Ze zoeken dan nergens anders.', loopt: Q.zoektNaar(R, wat) }; }

export function nodigNu(R) {
  const M = mensen(R), l = [], zet = (id, naam, gevolg, klaar, waar, of) => l.push({ id, naam, gevolg, klaar: !!klaar, ...waar, of });
  if (!staat(R, 'weide').some(p => p.klaar != null)) zet('weide', R.nu ? 'De geitenweide herstellen' : 'Een weide voor de geiten', 'Anders moet er elke dag iemand de geiten vasthouden.', komt(R, 'weide').length, plan(R, 'weide'), 'Hou de geiten nog een seizoen vast.');
  { const n = etenStraks(R), genoeg = R.sz === 4 ? .6 : 1; zet('eten', 'Eten zoeken', 'Is het eten op? Dan worden mensen ziek. Duurt dat lang, dan vertrekken ze.', n >= genoeg, { naar: 'eten' }, n < genoeg && !R.meehelp ? 'Laat de verkenners een seizoen meehelpen.' : 'Kies iets dat meer eten geeft.'); }
  const bed = beddenStraks(R), stuk = stukkeZeilen(R).length;
  if (R.nu === 0 && R.vuur && (wind(R.vuur.x, R.vuur.z) > GRENS.wind || wind(R.kamp.x, R.kamp.z) > GRENS.wind) && !achterMuur(R, R.vuur.x, R.vuur.z) && !oudeLuwte(R) && !staat(R, 'ril').some(p => p.klaar != null)) zet('ril', 'Een takkenril tegen de wind', 'Hier waait het hard. Zonder ril gooit de wind de slaapzeilen om.', komt(R, 'ril').length, plan(R, 'ril'), 'Hang de slaapzeilen op een plek uit de wind.');
  if (R.nu === 0) { if (Q.slaapplaats(R) < 6) zet('slapen', 'Twee slaapzeilen', 'Anders slaapt bijna iedereen zonder dak.', bed >= 6, plan(R, 'afdak'), 'Begin met één zeil en hang de rest later op.'); }
  else if ((R.nu === 1 || R.nu === 2 && !R.stormGeweest) && Q.slaapplaats(R) < M && staat(R, 'afdak').length < 5) zet('slapen', `Slaapzeil voor ${M - Q.slaapplaats(R)} mensen`, 'Wie na de zomer nog zonder dak slaapt, wordt ziek.', bed >= M, plan(R, 'afdak'), 'Doe de rest na de zomer, met een hut.'); // ook in de Droge tijd: een los zeil dat wegwaait, is daarna snel weer opgehangen
  if ((R.nu === 1 || R.nu === 2 && !R.stormGeweest) && Q.kanSoort(R, 'rek') && !staat(R, 'rek').some(p => p.klaar != null)) zet('rek', 'Een voorraadrek', 'Op de grond wordt een deel van ons eten slecht.', komt(R, 'rek').length, plan(R, 'rek'), 'Zoek elk seizoen wat meer eten.');
  if (R.nu === 2 && !R.stormGeweest && Q.slaapplaats(R) >= M) { const los = staat(R, 'afdak').filter(p => p.klaar != null).length - staat(R, 'vast').length, k = komt(R, 'vast').length; if (los > 0 && staat(R, 'vast').filter(p => p.klaar != null).length < 2) { const heb = k + staat(R, 'vast').filter(p => p.klaar != null).length, doel = Math.min(2, staat(R, 'afdak').length); zet('storm', doel > 1 ? `Slaapzeilen vastzetten: ${Math.min(heb, doel)} van ${doel}` : 'Het slaapzeil vastzetten', 'Er komt een storm. Losse zeilen kunnen wegwaaien. Je zet één zeil per keer vast.', heb >= doel, plan(R, 'vast'), 'Hang alles na de storm weer op.'); } }
  if (R.nu >= 3 && stuk && Q.slaapplaats(R) < M) zet('herstel', 'De losgewaaide zeilen ophangen', 'Wie zonder dak slaapt, wordt ziek. Wie lang ziek is, vertrekt.', komt(R, 'herstel').length || bed >= M, plan(R, 'herstel'), 'Bouw een hut in de plaats.');
  if (R.nu === 3 && !staat(R, 'hut').some(p => p.klaar != null) || R.nu === 4 && (Q.slaapplaats(R) + 3 * stuk < M || !staat(R, 'hut').some(p => p.klaar != null))) zet('hut', 'Een hut voor de winter', 'Onder een zeil worden mensen nat. Dan moet er elke dag iemand kleren drogen.', komt(R, 'hut').length, plan(R, 'hut'), 'Zet de slaapzeilen vast met stenen. Dat is minder werk.');
  if (R.nu === 3 && Q.ligt(R, 'balk') < 13 && !staat(R, 'hut').some(p => p.klaar != null) && !komt(R, 'hut').length) zet('balk', 'Balken voor een hut', 'Zonder balken kan je geen hut bouwen.', R.haal.balk > 0, { naar: 'h-balk' }, 'Zet de slaapzeilen vast met stenen.');
  if (wilKuil(R)) zet('water', 'Een waterkuil', 'Nu lopen er elke dag mensen heen en weer om water te halen.', komt(R, 'kuil').length, plan(R, 'kuil'), 'Haal het water voorlopig nog daar.');
  if (R.nu >= 2 && !neemtOver(R, 'brand')) { const n = houtStraks(R), w = R.nu === 3 ? .8 : 0; if (n < w || R.haal.brand) zet('brand', 'Brandhout halen', 'Zonder brandhout moet er elke dag iemand takken zoeken.', n >= w, { naar: 'h-brand' }, R.omgevallen && !staat(R, 'klieven').length ? 'Hak de omgevallen boom in stukken.' : 'Raap takken bij het kamp.'); }
  if (R.nu >= 3 && !stuk && Q.slaapplaats(R) < M && staat(R, 'afdak').length < SOORTEN.afdak.max && Q.kanSoort(R, 'afdak')) zet('slapen', `Een slaapplaats voor nog ${M - Q.slaapplaats(R)} mensen`, 'Wie zonder dak slaapt, wordt ziek. Wie lang ziek is, vertrekt.', bed >= M, plan(R, 'afdak'), 'Bouw een hut in de plaats.');
  { /* een slechte plek kost elk seizoen mensen (elementen.js). Een muurtje of een geul die al gepland is, telt mee als ze op de goede plaats ligt */
    const komtEr = p => komt(R, p.soort).includes(p), tel = (l, een) => l.length > 1 ? `${l.length} slaapplaatsen` : l[0].soort === 'hut' ? 'een hut' : een, kost = l => `Elke dag ${l.length > 2 ? 'moeten twee mensen' : 'moet er iemand'}`, W = R.nu === 2 ? [] : waait(R), N = R.nu < 3 ? [] : staatNat(R), anders = l => { const p = l.find(p => Q.kanVerhangen(R, p)); return p && kanBeter(R, p) && { ook: { naam: 'Hang het zeil ergens anders', zin: 'Dat kost niets.', id: p.id } }; };
    const wRest = waait(R, komtEr), nRest = staatNat(R, komtEr), rest = (l, r) => r.length ? l.filter(p => r.includes(p)) : l, nog = (l, r) => r.length && r.length < l.length ? 'nog ' : ''; // wat al gepland is, telt niet meer mee
    if (W.length) { const n = nog(W, wRest), V = rest(W, wRest); const ril = plan(R, 'ril').naar || staat(R, 'ril').length < SOORTEN.ril.max, m = ril ? 'takkenril' : 'muurtje'; /* een ril is het goedkoopst; liggen er al drie, dan helpt enkel nog een muurtje */ zet('wind', n ? `Nog een ${m} tegen de wind` : `Een ${m} tegen de wind`, `De wind gooit ${n}${V.length > 1 ? `${V.length} slaapzeilen` : 'een slaapzeil'} om. ${kost(V)} ${V.length > 1 ? 'die' : 'het'} rechtzetten.`, !wRest.length, { ...plan(R, ril ? 'ril' : 'muur'), ...anders(V) }, anders(V) ? 'Hang het zeil ergens anders. Dat kost niets.' : ril ? 'Bouw een stenen muurtje. Dat is meer werk, maar het houdt ook de regen tegen.' : 'Leg zware stenen op de rand van het zeil.'); }
    if (N.length) { const n = nog(N, nRest), V = rest(N, nRest); zet('nat', n ? 'Nog een geul tegen het regenwater' : 'Een geul tegen het regenwater', `Er loopt ${n}water onder ${tel(V, 'een slaapzeil')}. ${kost(V)} het wegscheppen.`, !nRest.length, { ...plan(R, 'geul'), ...anders(V) }, anders(V) ? 'Hang het zeil ergens anders. Dat kost niets.' : 'Zet de volgende hut op een drogere plek.'); } }
  if (R.nu === 4 && !l.some(q => q.id === 'wind') && !staat(R, 'muur').some(p => p.klaar != null) && Q.kanSoort(R, 'muur')) { const n = slaapt(R).filter(q => q === 'zeil').length - komt(R, 'hut').length; if (n > 0) zet('muur', 'Een muurtje tegen de regen', 'Onder een los zeil worden mensen nat en ziek. Een muurtje houdt de regen tegen.', komt(R, 'muur').length, plan(R, 'muur'), 'Bouw nog een hut.'); }
  const rang = { storm: 0, herstel: 1, ril: 1.5, slapen: R.nu > 2 ? .5 : 2, eten: etenStraks(R) < .5 ? 0 : 3, weide: R.nu ? 4 : 1, hut: 2.5, muur: 2.7, balk: 5, wind: 5.2, nat: 5.3, water: 5.4, brand: 6, rek: 7 }; // wat nog niet geregeld is, eerst
  if (R.nu === 5 && R.eten < ZWAARTE.voorjaar) { const q = l.find(q => q.id === 'eten'); if (q && !q.klaar) { q.gevolg = 'Er is bijna geen eten meer. Vinden we dit seizoen niets, dan vertrekt iedereen met de boot.'; rang.eten = -2; } }
  for (const q of l) if (!q.klaar) { const e = eerstNood(R, q.soort ?? R.plannen.find(p => 'p' + p.id === q.naar)?.soort); if (e) q.eerst = e; }
  const Z = R.welzijn, g = Z.dreigt.at(-1); if (g != null) { const q = l.filter(q => !q.klaar && (Z.reden[g] === 'honger' ? ['eten'] : ['slapen', 'herstel', 'hut']).includes(q.id)).sort((a, b) => rang[a.id] - rang[b.id])[0]; if (q && rang[q.id] > -2) { q.gevolg = `Gebeurt dit niet, dan vertrekken ${Q.GEZINNEN[g].naam.toLowerCase()} met de boot.`; rang[q.id] = -1; } }
  else if (Z.ziek.length) { const eten = Z.reden.includes('honger'), q = l.find(q => !q.klaar && (eten ? ['eten'] : ['slapen', 'herstel', 'hut']).includes(q.id)); if (q && rang[q.id] > -2) q.gevolg = `Er ${Z.ziek.length > 1 ? `zijn al ${Z.ziek.length} mensen` : 'is al één mens'} ziek. Wie lang ziek is, vertrekt.`; }
  return l.sort((a, b) => rang[a.id] - rang[b.id]).filter((q, i) => i < MAX || q.id === 'eten' || q.id === 'brand'); /* wat de verzamelaars moeten doen, valt nooit weg: anders staat er 'geregeld' terwijl er iets tekort is */
}
/* wat dit seizoen nog niet moet, maar ook nog niet in orde is: één zin, of ''. Zo staat er nooit 'geregeld' terwijl er mensen zonder dak slapen */
export function straks(R) {
  const zonder = mensen(R) - beddenStraks(R), n = (k, een, meer) => `${k === 1 ? een : `${k} ${meer}`}`;
  if (R.nu === 0 && zonder > 0) return `Nog ${n(zonder, 'één mens slaapt', 'mensen slapen')} dan zonder dak. In de lente kan dat. Na de zomer niet meer.`;
  if (R.nu === 2 && !R.stormGeweest) { const vast = staat(R, 'vast').filter(p => p.klaar != null).length + komt(R, 'vast').length, los = staat(R, 'afdak').filter(p => p.klaar != null).length + komt(R, 'afdak').length - vast, w = los > 0 ? Q.stormNeemt(R, vast, los) : 0; if (w) return `De storm kan nog ${n(w, 'één los zeil', 'losse zeilen')} meenemen. Dat hangen we daarna weer op.`; }
  if (R.nu > 2 && zonder > 0) return `Er ${zonder === 1 ? 'slaapt nog één mens' : `slapen nog ${zonder} mensen`} zonder dak.`;
  return '';
}
export const grootsteZorg = R => nodigNu(R).find(q => !q.klaar) || null; // nooit meer dan één tegelijk in beeld
export function vrijeKeuze(R) { const n = new Set(nodigNu(R).map(q => q.soort || q.id)); return Object.keys(SOORTEN).filter(k => !n.has(k) && !['oogst', 'weide'].includes(k) && Q.kanSoort(R, k) && staat(R, k).length < (SOORTEN[k].max || 1)); } // mag, als er handen over zijn
