/* Terrassen: de tijdlijn. In het echt weken werk (zie dagen in regel.js); hier telkens zestien seconden per terras. */
import { klem, zacht } from './plek.js';
export function maakVerloop(P) {
  const { N, W, RAND } = P, DUUR = 17, T = { lijn: 0, werk: 13 }; T.af = T.werk + 1 + N * DUUR; T.later = T.af + 4; T.jaren = T.later + 11; T.einde = T.jaren + 9; const m = Math.sqrt(P.GAT.r / 7);
  /* bij "Tien jaar later" kijkt de camera naar de breedste begroeide plek van het laagste muurtje */
  const mooi = P.klimplekken(.5).filter(q => q.z > RAND[1] + 1).sort((a, b) => b.breed - a.breed || Math.abs(a.x) - Math.abs(b.x))[0];
  const DELEN = [
    { k: 'lijn', cam: [.55, .3, 13 * m, 0, .4], t: 0, naam: 'De lijn', tekst: 'Op deze helling spoelt de regen losse aarde weg. Bewoners zetten met stokjes en touw lijnen uit die overal even hoog liggen.' },
    ...Array.from({ length: N }, (_, i) => ({ k: 'terras' + i, cam: [i ? -.5 : .5, .34, 10.5 * m, 0, RAND[i] - .4], t: T.werk + (i ? 1 + i * DUUR : 0), naam: i ? 'Het volgende' : 'Het eerste terras', tekst: i ? 'Zo gaat het verder naar boven. Het volgende muurtje staat op de rand van het vorige terras.' : 'Ze beginnen onderaan. Boven graven ze aarde weg, onder vullen ze die aan achter een muurtje. Er moet geen aarde bij of weg.' })),
    { k: 'later', cam: [.45, .33, 13 * m, 0, 0], t: T.later + 1, van: T.later, naam: 'De zomer erna', tekst: 'De grond blijft liggen en houdt het water vast. Trappen in de muren en stapstenen maken één weg naar boven; smalle weggetjes lopen tussen de bedden. Op de kruin van de muur is kruiprozemarijn geplant.' },
    { k: 'jaren', cam: [.35, .3, 7.5, mooi?.x ?? 0, .9], t: T.jaren + 1, van: T.jaren, naam: 'Tien jaar later', tekst: 'De rozemarijn hangt over de muren en houdt met haar wortels de bovenste aarde vast. Op koelere plekken klimt fijnbladige klimop.' }];
  const SPRONG = [[T.werk, 'In de wintertijd'], [T.later, 'De zomer erna'], [T.jaren, 'Tien jaar later']], sluier = t => { const s = SPRONG.find(([u]) => Math.abs(t - u) < 1); return s ? { dicht: 1 - zacht(.35, 1, Math.abs(t - s[0])), tekst: s[1] } : null; };
  const deel = (i, t) => klem((t - T.werk - 1 - i * DUUR) / (DUUR - 2.2)), /* de grond stijgt in stapjes van minder dan een centimeter: zes keer per seconde rekenen volstaat */ grondStand = t => ({ ...Object.fromEntries(Array.from({ length: N }, (_, i) => ['b' + i, Math.round(deel(i, t) * 90) / 90])), bed: t >= T.later ? 1 : 0, oud: t >= T.later ? 1 : 0 });
  return { T, DELEN, DUUR, sluier, deel, grondStand }; }
