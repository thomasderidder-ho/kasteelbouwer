// Les "vogels aan hun zang" (doc "Lessen in het spel: jaar 1 en volgorde"). Een kind vroeg wie er zingt; de ouder ging mee en jij ook.
// nieuw:   je hoort de vogel, de ouder zegt wie het is en wat hij je vertelt, het kind kerft hem in het plankje.
// herhaal: je hoort een vogel die je al kent en tikt zijn silhouet op het plankje aan. Fout is geen fout: je hoort beide stemmen naast elkaar.
// Er telt niets mee: geen punten, geen reeks, geen vinkje. Elke keer een andere opname, zodat je de vogel leert en niet het bestand.
import { VOGELS } from './regels.js';
import { vormSvg } from './vorm.js';
import { BRON, opnames } from './bron.js';
import { maakKaart, wacht } from './kaart.js';
import { speel, stop, voorladen } from './klank.js';

const NS = 'http://www.w3.org/2000/svg';
function luisterKnop() {
  const b = document.createElement('button'); b.className = 'luister'; b.setAttribute('aria-label', 'Luister');
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 60 60');
  s.replaceChildren(...[9, 17, 25].map(r => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', 'golf'); p.setAttribute('d', `M${18 + r * .5} ${30 - r * .8} Q ${18 + r * 1.15} 30 ${18 + r * .5} ${30 + r * .8}`); return p; }));
  const kop = document.createElementNS(NS, 'circle'); kop.setAttribute('cx', 14); kop.setAttribute('cy', 30); kop.setAttribute('r', 5); kop.setAttribute('fill', '#2b2a28'); s.prepend(kop); b.append(s); return b;
}

/* c = { soort, vogel, niveau, gekend, G, ouder, kind, eiland } → { soort, vogel, goed, gekozen } */
export async function vogelLes(c) {
  const K = maakKaart(), V = VOGELS[c.vogel], L = opnames(c.vogel), oud = c.niveau === 'oud'; voorladen(c.G, L);
  let beurt = Math.floor(Math.random() * L.length), gestopt = false;
  const volgende = () => L[beurt++ % L.length];
  const knop = luisterKnop(); K.beeld.append(knop);
  const speelHier = async (naam = volgende()) => { knop.classList.add('speelt'); const b = BRON[naam]; K.bron(`Opname: ${b.wat}, ${b.maker} (${b.licentie})`); try { await speel(c.G, naam); } catch (e) { console.info('les: geen geluid', e?.message); await wacht(2500); } knop.classList.remove('speelt'); };
  knop.onclick = () => speelHier();
  const plank = K.onder(document.createElement('div')); plank.className = 'plank'; plank.setAttribute('aria-label', 'Het plankje met de vogels die je kent');
  const klaar = (uit) => new Promise(ja => K.knoppen([['Klaar', () => { stop(); K.sluit(); ja(uit); }, true]]));
  const toonVogel = () => { knop.replaceChildren(vormSvg(c.vogel)); knop.setAttribute('aria-label', 'Nog eens luisteren'); };

  if (c.soort === 'nieuw') {
    for (const v of c.gekend) plank.append(vormSvg(v, { kerf: true }));
    K.kop('Luister goed.'); K.knoppen([['Nu niet meer', () => { gestopt = true; stop(); K.sluit(); }]]);
    await speelHier(); if (gestopt || !K.open) return { soort: 'nieuw', vogel: c.vogel, gestopt: true };
    toonVogel(); K.zeg(c.ouder, `Dat is ${V.naam}. ${V.zin}`); await wacht(2200);
    K.zeg(c.ouder, V.vertelt); if (oud && V.trek) { await wacht(1800); K.zeg(c.ouder, V.trek); }
    await wacht(1400); const n = vormSvg(c.vogel, { kerf: true, klas: 'lnieuw' }); plank.append(n); n.scrollIntoView?.({ inline: 'end', block: 'nearest' });
    K.zeg(c.kind, `Ik kerf ${V.naam} in het plankje.`);
    return new Promise(ja => K.knoppen([['Nog eens luisteren', () => speelHier()], ['Klaar', () => { stop(); K.sluit(); ja({ soort: 'nieuw', vogel: c.vogel }); }, true]]));
  }

  // herhaal: welk silhouet hoort bij deze stem?
  K.kop('Luister. Wie is het?');
  const keuze = new Promise(ja => { for (const v of c.gekend) { const b = document.createElement('button'); b.setAttribute('aria-label', VOGELS[v].naam); b.append(vormSvg(v, { kerf: true })); b.onclick = () => ja({ v, b }); plank.append(b); } });
  K.knoppen([['Nog eens', () => speelHier(L[(beurt - 1 + L.length) % L.length])], ['Nu niet meer', () => { gestopt = true; stop(); K.sluit(); }]]);
  speelHier();
  const { v, b } = await Promise.race([keuze, new Promise(ja => { const t = setInterval(() => { if (!K.open) { clearInterval(t); ja({}); } }, 300); })]);
  if (!v) return { soort: 'herhaal', vogel: c.vogel, gestopt: true };
  stop(); for (const q of plank.querySelectorAll('button')) q.disabled = true; toonVogel();
  if (v === c.vogel) {
    b.firstChild.classList.add('knik'); K.zeg(c.kind, `Ja! ${V.Naam}.`); await wacht(1500); K.zeg(c.ouder, V.vertelt);
    return klaar({ soort: 'herhaal', vogel: c.vogel, goed: true, gekozen: v });
  }
  // fout: beide stemmen naast elkaar, eerst die je koos, dan de juiste
  const W = VOGELS[v]; K.zeg(c.kind, `Nee, dat is ${W.naam} niet. Het is ${V.naam}. Luister naar het verschil.`);
  const rij = K.onder(document.createElement('div')); rij.className = 'lklein';
  for (const [vv, woord] of [[v, W.Naam], [c.vogel, V.Naam]]) { const k = document.createElement('button'); k.setAttribute('aria-label', woord); k.append(vormSvg(vv)); const reeks = opnames(vv); k.onclick = () => speelHier(reeks[Math.floor(Math.random() * reeks.length)]); rij.append(k); }
  voorladen(c.G, opnames(v)); await wacht(900); await speelHier(opnames(v)[0]); await wacht(400); await speelHier();
  return klaar({ soort: 'herhaal', vogel: c.vogel, goed: false, gekozen: v });
}
