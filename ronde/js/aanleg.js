// Waar gaat de boot aan land? (Thomas, 24-12-2026: per eiland drie aanlegplaatsen met een eigen karakter, elk met drie mogelijke kampplaatsen.)
// Zuivere regels, zonder beeld. Een aanlegplaats komt uit de gegevens van het eiland: { soort, luwte, kamp: [{ kar, weg, water, klim, boom }] } (weg en water in meter).
// Eerlijk en kort: de speler krijgt twee zinnen die je vanaf zee kan zien, en één vraag die pas aan land een antwoord krijgt. Er is geen verborgen straf: het verschil zit in de kampplaatsen zelf.

const KUST = {
  zand: 'Een strand met zand.', baai: 'Een brede baai met zand.', kreek: 'Een smalle kreek tussen de rotsen.', kiezel: 'Een strand met keien, onder een steile wand.',
  rots: 'Rotsen tot aan het water. Je klimt meteen omhoog.', plaat: 'Platte rotsen aan zee.', monding: 'Hier loopt een beek in zee.',
};
const WIND = { 'goed beschut': 'De boot ligt er stil, uit de wind.', 'matig beschut': 'Er staat wat wind.', 'open voor de wind': 'Er staat veel wind.' };

export const GRENS = { weg: 380, water: 110, krap: 46 }; // binnen 46 m is één waterdrager genoeg, verder rekent het spel er altijd twee; voorbij 110 m is dat niet meer geloofwaardig: leg er een kleine bron bij of kies een andere plaats
export function vanOpZee(a) { // wat de speler ziet voor hij kiest
  return { kust: KUST[a.soort] || KUST.zand, wind: WIND[a.luwte] || WIND['matig beschut'], vraag: a.soort === 'monding' ? 'Waar is er een vlakke plek voor het kamp?' : 'Is er drinkwater dichtbij? Dat weten we pas aan land.' };
}
export function kampFout(k) { // waarom een kampplaats geen eerlijk eerste jaar geeft; leeg als ze goed is
  return [k.klim && 'enkel te bereiken met klimmen: ezel en kinderen raken er niet', k.water > GRENS.water && `water op ${k.water} m, hoogstens ${GRENS.water}`, k.weg > GRENS.weg && `${k.weg} m van de boot, hoogstens ${GRENS.weg}`].filter(Boolean);
}
export function aanlegFout(a) { // een aanlegplaats heeft minstens één kampplaats waar het vlot gaat, en geen enkele die niet te halen is
  const uit = a.kamp.flatMap((k, i) => kampFout(k).map(f => `kamp ${i + 1} (${k.kar}): ${f}`)); if (!a.kamp.some(k => !kampFout(k).length && k.water <= GRENS.krap)) uit.push('geen enkele kampplaats met water dichtbij'); return uit;
}
