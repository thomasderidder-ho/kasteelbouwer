/* Wat er in de Zaaitijd (oktober) onder de bomen ligt, hangt van het gesteente af. Kastanje wil zure grond: graniet, leisteen en verweerde lava. Op kalk staat de steeneik, op zand de parasolden.
   De spelregels houden overal hetzelfde id ('kastanjes'), dezelfde hoeveelheid en hetzelfde seizoen, dus de balans verandert niet; enkel boom, plaats en woorden verschillen.
   Een ontwerp zonder noot heeft gewone kastanjes. bomen = soort en kans in het bosje, met de maat; zoek = begin van de soortnaam waaronder geraapt wordt. Uit algemene kennis, niet nagekeken in een bron. */
export const NOOT = {
  eikels: { bomen: [['steeneik1', .55, 1.15], ['steeneik2', 1, 1.1]], zoek: ['steeneik'], vind: { titel: 'Oude steeneiken', zin: 'De twee andere geiten stonden onder oude steeneiken. In oktober kunnen we daar eikels rapen.', waar: 'in het eikenbos' },
    eten: { naam: 'Eikels', bezig: 'eikels rapen', zin: 'Ver lopen, maar er liggen er heel veel. We koken ze eerst, dan zijn ze niet bitter.', zegt: 'Met een gaatje erin? Dan zit er een worm in.' },
    schat: { naam: 'Een eikel met zijn hoedje', roep: 'Kijk, zijn hoedje past er nog op!', zin: 'Onder het hoedje zat de eikel vast aan de tak.', kleur: 0x8a5a2e, hoed: 0x6f6248 } },
  pitten: { bomen: [['parasolden3', 1, 1.05]], zoek: ['parasolden'], vind: { titel: 'Parasoldennen', zin: 'De twee andere geiten stonden onder parasoldennen. In oktober kunnen we daar pijnboompitten zoeken.', waar: 'in het dennenbos op het zand' },
    eten: { naam: 'Pijnboompitten', bezig: 'pijnboompitten zoeken', zin: 'Ver lopen, maar in elke dennenappel zitten er veel.', zegt: 'Ik kraak ze met een steen. Vanbinnen zijn ze zacht.' },
    schat: { naam: 'Een pijnboompit in haar schil', roep: 'Mijn vingers zijn helemaal zwart!', zin: 'Op de schil zit zwart poeder. Dat komt van de dennenappel.', kleur: 0x4a3a30, hoed: 0x2c2420 } } };
