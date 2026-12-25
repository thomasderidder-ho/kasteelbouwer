/* Jaar 1: hoeveel tijd er per beeld is om mensen, bouwwerken en het volgende seizoen te maken.
   Vroeger nam elk van de drie zijn eigen deel (4 + 4 + 2,5 ms), ook samen. Op de game-pc viel daardoor bij het begin van een scène elk tweede beeld uit (meting 25 december: 32 in plaats van 60 beelden per seconde).
   Nu delen ze wat er na het tekenen overblijft. Wie dit beeld eerst mag, wisselt af, zodat niemand blijft wachten.
   ruim = de scène is nog niet in beeld (startscherm of nacht): dan mag het vlug gaan. */
const DOEL = { vol: 14, midden: 14, licht: 28 }, MIN = { vol: 1.5, midden: 1.5, licht: 2.5 }, MAX = { vol: 4, midden: 4, licht: 6 }, RUIM = 30;
export function maakBouwtijd(toestel) {
  let over = MAX[toestel], gebruikt = 0, rest = 0, beurt = 0;
  const T = {
    ruim: false, sprint: 0, /* sprint = zoveel beelden lang ruim, voor proeven die een spel meteen klaar willen zien */ get vlug() { return T.ruim || T.sprint > 0; }, get rest() { return rest; },
    /* js = rekentijd van het vorige beeld, met het bouwen erbij */
    begin(js) { if (T.sprint > 0) T.sprint--; if (T.vlug) { gebruikt = 0; beurt++; return; } const eigen = Math.max(0, js - gebruikt); rest += (eigen - rest) * (eigen > rest * 3 ? .02 : .1); /* een uitschieter telt nauwelijks mee */ gebruikt = 0; beurt++; over = Math.max(MIN[toestel], Math.min(MAX[toestel], DOEL[toestel] - rest)); },
    /* werk een generator af zolang er tijd is; geeft het laatste antwoord, of null als het de beurt niet is. nr: 0 = mensen, 1 = bouwwerken */
    werk(gen, nr, anderen) { if (!T.vlug && anderen && beurt % 2 !== nr) return null; if (!T.vlug && gebruikt >= over) return null; const t0 = performance.now(), m = T.vlug ? RUIM : over - gebruikt; let s; do s = gen.next(); while (!s.done && performance.now() - t0 < m); gebruikt += performance.now() - t0; return s; },
    /* voor werk dat zelf op de klok let: hoeveel ms er nog is */
    nog: () => T.vlug ? RUIM : Math.max(0, over - gebruikt), tel(ms) { gebruikt += ms; },
  };
  return T;
}
