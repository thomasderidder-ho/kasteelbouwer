// Elk eiland heeft in jaar 1 één voordeel en één nadeel (Thomas, 26-12-2026: "ja, elk eiland één voordeel en één nadeel"): leem, water of steen, dichtbij of ver.
// Ze gelden op elke aanlegplaats en elke kampplaats van het eiland, dus wat je bij het kiezen leest, klopt altijd. De regels zelf staan in aardplek.js.
// Welk eiland wat krijgt, volgt uit het gesteente (algemene kennis, vereenvoudigd). Het zijn keuzes van Claude, in één tabel, dus makkelijk te veranderen.
// Dit bestand laadt niets van het land in: het raster met de eilanden komt voor er een eiland geladen is.
export const EILANDAARD = {
  dalen: { goed: 'steen', slecht: 'leem' }, // Graniet breekt in losse blokken en wordt zand, bijna nooit leem.
  schuin: { goed: 'water', slecht: 'steen' }, // Regen zakt door de kalk en komt boven de klei weer naar buiten. Op de klei liggen weinig stenen.
  vulkaan: { goed: 'steen', slecht: 'water' }, // Overal ligt lava. Regen zakt er meteen in weg.
  leirug: { goed: 'water', slecht: 'leem' }, // In elk dal loopt een beek. De grond op de leisteen is dun en vol steentjes.
  kommen: { goed: 'leem', slecht: 'water' }, // In de kommen ligt rode leem. Regen verdwijnt in spleten in de kalk.
  ruggen: { goed: 'water', slecht: 'leem' }, // Zandsteen houdt water vast als een spons. Als hij verweert, wordt hij zand.
  duinen: { goed: 'leem', slecht: 'steen' }, // Onder het zand zit klei. Er zijn bijna geen rotsen.
  krater: { goed: 'steen', slecht: 'water' }, // Tufsteen is zacht en ligt overal. De wanden zijn steil, dus het regenwater loopt snel naar zee.
};
const ZIN = { // hoogstens 45 tekens
  goed: { steen: 'Stenen dichtbij: een muurtje is snel klaar.', leem: 'Leem dichtbij: een hut is sneller klaar.', water: 'Ook in de zomer is er genoeg water.' },
  slecht: { steen: 'Stenen ver: een muurtje kost meer werk.', leem: 'Leem ver: een hut kost meer werk.', water: 'In de zomer is water halen meer werk.' },
};
export const aardVan = naam => { const A = EILANDAARD[naam]; return A ? { ...A, voordeel: ZIN.goed[A.goed], nadeel: ZIN.slecht[A.slecht] } : null; };
