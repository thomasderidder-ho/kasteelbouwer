# Dorpssoorten: waar, waarom, en hoe ze de helling volgen

Regels in `js/ligging.js` (waar kan het), `js/stratenplan.js` (straten), `js/omgeving.js` (TYPE: maten per soort).
Toets op dertig grove eilanden: `node dorp/hulp/reekstoets.mjs`.

| Soort | Waar | Reden | Straten en huizen |
|---|---|---|---|
| kom, vlak | vlakke plek bij een bron | akkers voor de deur | hoofdstraat met zijstraten |
| flank | gelijke helling van 30 tot 85 %, goede grond eronder | akkers sparen, zon, droog, luw | straten boven elkaar op de hoogtelijn, trap ertussen, huizen enkel aan de bergkant, soms een deur boven en een onder |
| rug (kam) | smalle rug | altijd droog, zicht, geen akkergrond kwijt | één straat over de kam, diepe kelders aan twee kanten |
| rotstop (kop) | top met rondom verval | te verdedigen, grond waar niets groeit | ringen rond de top, buitenmuren vormen samen de omwalling |
| klif | voet van een wand | rots is achtermuur, luw, bron vlakbij | één rij hoge huizen tegen de wand, een rij eronder |
| oever | 5 tot 16 m van een beek, of vlak boven zee | water voor de deur, vis | kade met één rij huizen, tweede straat erachter, trappen naar het water |
| gehucht | rots met zakken grond | geen plaats voor een groot dorp | vijf groepjes van 3 tot 6 huizen, paden ertussen |

Drie bouwlagen: beslissing van de dorpsraad in jaar 14 (RAAD in omgeving.js), enkel op muren van steen en waar bouwgrond schaars is.

## Wat uit bronnen komt
- Cap Corse: dorpen zijn groepjes gehuchten op de helling boven de akkers en de aanlegplaats, om veiligheid en omdat men zo land en zee samen gebruikt; aan de westkust op smalle richels en in trappen; Erbalunga met de voeten in het water. corse.developpement-durable.gouv.fr, fiche 2.01.
- Alta Rocca (graniet): dorpen op kleine vlakke stukken, een rug of een uitsteeksel, compact, zichtbare granietsteen. Fiche 3.18.
- Balagne: Sant'Antonino op een heuveltop met zicht rondom, Speloncato tegen de flank, dorpen boven hun terrassen. Fiche 6.01.
- Boziu: dorpen op uitlopers en kleine kammen, half op de helling. Fiche 3.07.
- Provence: op de hoogte uit veiligheid, in streken met weinig water waar enkel de dalbodem vruchtbaar was; stal beneden, wonen boven, zolder erboven. en.wikipedia.org/wiki/Village_perché.
- Calabrië: straten volgen de helling met trappen, knikken en kleine verbredingen; huizen soms tegen de rotswand. Canonaco en Bilotta, riunet.upv.es/bitstream/10251/189012.
- Setenil: huizen onder een overhangende rots, die schaduw en koelte geeft. atlasobscura.com/places/setenil-de-las-bodegas.
- Kabylië: huizen in trappen op de helling, het dak van het ene is het terras van het volgende. Blog mohamedaily, zwakke bron.

## Wat eigen aanname is
Alle getallen (hellingen, afstanden tussen straten, aantal huizen per gehucht, jaar van de raadsbeslissing), en de uitleg "de rots geeft de warmte terug" (algemene kennis, niet nagezocht).
