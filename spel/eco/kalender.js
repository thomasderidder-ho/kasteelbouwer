/* Het jaar in zes seizoenen van 8 dagen (Thomas 21 dec, naar het mediterrane boerenjaar en Bruegel 1565).
   Jaar = 48 speldagen; dag 0 = 1 oktober. Elke maand duurt 4 speldagen.
   De zes seizoenen zijn wat de speler ziet: plannen bij het begin, dan toekijken.
   Onder de motor rekent eco.js de landbouw nog per kwartaal van 12 dagen (s.seizoen 0 herfst, 1 winter, 2 lente, 3 zomer);
   de grenzen vallen zo dat elke speldag precies één plaats heeft in beide: kwartaal herfst begint op dag 44 (september),
   winter op dag 8 (december), lente op dag 20 (maart), zomer op dag 32 (juni). */
export const DAGEN6 = 8, JAAR = 48;
export const ZES = [
  { naam: 'Zaaitijd', maanden: 'oktober en november', tekst: 'De eerste regen maakt de grond zacht. Ploegen en zaaien: het graan groeit in de winter.' },
  { naam: 'Regentijd', maanden: 'december en januari', tekst: 'Regen en storm. Het schip vaart niet. Binnen werken, spinnen, olijven persen.' },
  { naam: 'Bloeitijd', maanden: 'februari en maart', tekst: 'De amandels bloeien, de lammeren komen. Tuinen aanleggen, muren herstellen.' },
  { naam: 'Groeitijd', maanden: 'april en mei', tekst: 'De zee is open en het schip komt. De beste tijd om te bouwen.' },
  { naam: 'Oogsttijd', maanden: 'juni en juli', tekst: 'Het graan wordt gemaaid en gedorst. Iedereen helpt mee.' },
  { naam: 'Droge tijd', maanden: 'augustus en september', tekst: 'Hitte en stof. Leem en kalk drogen goed: witten, druiven plukken.' },
];
export const QSTART = [44, 8, 20, 32];                 // eerste jaardag van kwartaal z (eco s.seizoen)
export const START = 24;                               // het spel begint in de Groeitijd: het schip landt
export const jdag = s => s.jdag ?? (QSTART[s.seizoen] + (s.dagQ || 0)) % JAAR;
export const zesde = j => Math.floor(j / DAGEN6);       // 0..5
export const dagIn = j => j % DAGEN6;                   // 0..7
export const dagInKwartaal = (j, z) => (j - QSTART[z] + JAAR) % JAAR;
/* jaartijd voor de wereld (B.zetTijd yt): 0 = midden van de lente (half april), 1 = midden zomer, …; maand 0 = januari */
export function yt(j, deel = .5) { const maand = (9 + (j + deel) / 4) % 12; return ((maand - 3.5) / 3 + 4) % 4; }
/* het jaar zoals de speler het telt: een nieuw jaar (hoofdstuk) begint met de Groeitijd, als het schip komt */
export const jaarToon = s => { const j = jdag(s); return j >= START && j < QSTART[0] ? s.jaar + 1 : s.jaar; };
