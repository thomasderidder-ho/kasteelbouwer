// Silhouetten van de vogels, zoals een kind ze in het plankje kerft. viewBox 0 0 120 80; zittende vogels kijken naar links, op een takje op hoogte TAK.
// Wat een vogel herkenbaar maakt, zit in de vorm: de staart van de merel, de ronde borst van het roodborstje, de lange staart van de koekoek,
// de zware snavel van de kraai, de gebogen vleugels van de meeuw, de sikkel van de gierzwaluw, de opgewipte staart van de nachtegaal.
export const TAK = 'M4 70 C30 67 60 66 116 69';
export const VORM = {
  merel: { tak: true, d: 'M14 33 L24 30 C26 22 33 18 40 19 C47 20 51 25 52 30 C62 31 72 36 80 43 L106 56 C107 58 106 60 104 60 L82 55 C76 60 66 63 56 62 L52 62 L50 69 L48 69 L49 62 L44 61 L42 69 L40 69 L41 60 C34 56 30 48 30 40 C29 36 27 34 24 34 Z' },
  roodborst: { tak: true, d: 'M18 37 L27 34 C28 26 35 21 43 22 C50 23 55 28 56 34 C65 37 71 43 73 50 L88 55 C89 57 88 59 86 59 L71 58 C65 63 57 65 49 64 L47 70 L45 70 L46 64 L42 63 L40 70 L38 70 L39 62 C32 58 28 51 28 45 C28 41 27 39 25 39 Z' },
  koekoek: { tak: true, d: 'M8 34 L18 31 C20 27 25 25 30 26 C35 27 38 30 40 33 C52 33 66 36 76 40 L112 46 C114 47 114 49 112 50 L80 52 C72 56 60 57 50 56 L48 68 L46 68 L46 56 L42 55 L41 68 L39 68 L39 54 C34 50 30 44 28 38 C24 37 21 36 18 36 Z' },
  kraai: { tak: true, d: 'M5 35 L20 29 C22 22 30 17 38 18 C46 19 51 24 53 30 C66 31 78 38 86 46 L104 54 L102 60 L84 58 C76 63 64 65 54 64 L52 70 L50 70 L50 64 L45 63 L44 70 L42 70 L42 62 C34 57 30 49 30 41 C26 39 16 37 5 35 Z' },
  nachtegaal: { tak: true, d: 'M14 36 L24 34 C26 27 32 24 39 25 C46 26 50 31 51 36 C60 38 68 42 74 46 L96 34 C98 33 100 35 99 37 L80 52 C74 58 64 61 54 60 L52 69 L50 69 L51 60 L46 59 L44 69 L42 69 L43 58 C36 54 31 47 30 41 C28 38 26 37 24 37 Z' },
  meeuw: { tak: false, d: 'M6 42 C20 30 36 27 50 36 C54 38 57 41 59 44 C58 40 59 37 62 36 C64 36 66 38 66 40 C68 38 70 37 72 36 C86 27 102 29 114 40 C100 35 86 38 74 47 C70 50 66 52 62 54 C58 52 54 50 50 48 C38 39 22 36 6 42 Z' },
  gierzwaluw: { tak: false, d: 'M60 28 C63 28 65 31 65 34 C76 33 92 26 114 12 C100 31 84 41 67 45 L72 62 L63 54 L60 59 L57 54 L48 62 L53 45 C36 41 20 31 6 12 C28 26 44 33 55 34 C55 31 57 28 60 28 Z' },
};
/* een SVG-element met het silhouet; kerf = met een rand alsof het in hout gesneden is */
export function vormSvg(v, { kerf = false, klas = '' } = {}) {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), V = VORM[v]; s.setAttribute('viewBox', '0 0 120 80'); s.setAttribute('aria-hidden', 'true'); if (klas) s.setAttribute('class', klas);
  if (V.tak) { const t = document.createElementNS(NS, 'path'); t.setAttribute('d', TAK); t.setAttribute('class', 'tak'); s.append(t); }
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', V.d); p.setAttribute('class', kerf ? 'kerf' : 'vogel'); s.append(p); return s;
}
