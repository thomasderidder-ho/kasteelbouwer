// Waar elke vogelopname van de les vandaan komt. Enkel CC0 of CC BY (de regel van het geluid); bij CC BY de maker vermelden.
// Elk stuk is 7 s, gekozen op de meeste vogelklank, geknipt, in- en uitgevaagd en even luid gezet (ronde/hulp/lessen-knip.py). De licentie is per opname op freesound nagekeken op 26-12-2026.
// Gaten: geen vrije opname van de boerenzwaluw gevonden; de gierzwaluw heeft er één, de nachtegaal twee. Twee kraaiopnames zijn zwarte kraaien (roep bijna gelijk aan de bonte kraai).
const C = 'https://commons.wikimedia.org/wiki/File:', F = 'https://freesound.org/s/';
export const BRON = {
  'merel-1': { wat: 'Merel, Utrecht', maker: 'Tak', licentie: 'CC BY 2.5', url: C + 'Turdus_merula_(06_02_16).ogg' },
  'merel-2': { wat: 'Merel', maker: 'Benboncan', licentie: 'CC BY 4.0', url: F + '72947/' },
  'merel-3': { wat: 'Merel, bos in Zuid-Frankrijk', maker: 'Sacha.Julien', licentie: 'CC0', url: F + '725332/' },
  'roodborst-1': { wat: 'Roodborst, Finland', maker: 'YleArkisto', licentie: 'CC BY 4.0', url: F + '350968/' },
  'roodborst-2': { wat: 'Roodborst', maker: 'Sparrer', licentie: 'CC BY 4.0', url: F + '49985/' },
  'roodborst-3': { wat: 'Roodborst, Zuid-Frankrijk', maker: 'Sacha.Julien', licentie: 'CC0', url: F + '725330/' },
  'roodborst-4': { wat: 'Roodborst, Zuid-Frankrijk', maker: 'Sacha.Julien', licentie: 'CC0', url: F + '725323/' },
  'meeuw-1': { wat: 'Zilvermeeuw, Normandië', maker: 'Sonothèque ADVL', licentie: 'CC0', url: C + 'XC707075_-_European_Herring_Gull_-_Larus_argentatus.mp3' },
  'meeuw-2': { wat: 'Meeuw aan de kust', maker: 'klankbeeld', licentie: 'CC BY 4.0', url: F + '623933/' },
  'meeuw-3': { wat: 'Zilvermeeuw', maker: 'Canardo55', licentie: 'CC0', url: F + '538016/' },
  'koekoek-1': { wat: 'Koekoek', maker: 'Benboncan', licentie: 'CC BY 4.0', url: F + '72699/' },
  'koekoek-2': { wat: 'Koekoek in het bos, Finland', maker: 'YleArkisto', licentie: 'CC BY 4.0', url: F + '352125/' },
  'koekoek-3': { wat: 'Koekoek', maker: 'jaromarsalek', licentie: 'CC0', url: F + '377213/' },
  'koekoek-4': { wat: 'Koekoek', maker: 'Walking.With.Microphones', licentie: 'CC BY 4.0', url: F + '556377/' },
  'kraai-1': { wat: 'Bonte kraai, Finland', maker: 'YleArkisto', licentie: 'CC BY 4.0', url: F + '256440/' },
  'kraai-2': { wat: 'Bonte kraai', maker: 'Walking.With.Microphones', licentie: 'CC0', url: F + '556219/' },
  'kraai-3': { wat: 'Zwarte kraaien', maker: 'Benboncan', licentie: 'CC BY 4.0', url: F + '96950/' },
  'nachtegaal-1': { wat: 'Nachtegaal', maker: 'reinsamba', licentie: 'CC BY 4.0', url: F + '120226/' },
  'nachtegaal-2': { wat: 'Nachtegaal', maker: 'naturenotesuk', licentie: 'CC0', url: F + '394336/' },
  'gierzwaluw-1': { wat: 'Gierzwaluwen, Finland', maker: 'YleArkisto', licentie: 'CC BY 4.0', url: F + '267266/' },
};
export const opnames = v => Object.keys(BRON).filter(k => k.startsWith(v + '-'));
