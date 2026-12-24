// Hoe zwaar het spel is, op één plek. Alle regels lezen deze waarden op het moment zelf, dus ze mogen ook tijdens een spel veranderen.
export const ZWAARTE = {
  dak: [0, 0, 1, 1, 2, 1],  // leed voor een gezin zonder dak, van Grastijd tot Bloeitijd. In het begin is het zacht weer
  honger: [.2, .6],         // zo lang van een seizoen was het eten op: 1 of 2 leed
  voorjaar: .5,            // begint de Bloeitijd met minder eten dan dit, en is het op het einde op, dan vertrekt iedereen
  gezinnen: 3,              // met minder gezinnen is het jaar mislukt
  laat: .5,                 // wie pas tijdens het seizoen eten gaat zoeken, vindt zoveel van wat een ander vindt
  avondeten: .3,            // planken eten die iedereen samen 's avonds nog bij elkaar zoekt
  speling: .15,             // zoveel mens kan een ploeg tekortkomen en toch klaar raken
};
