"""Wat per eiland met de hand gekozen is, bovenop de cijfers van reeks.py. strand: x, z, straal; breuk: lijn, diepte, breedte.
   mond: waar de beek in zee komt; bron: zoveel m2 afwatering voor er een bron ontstaat; aanleg: x, z, richting van zee naar land, soort, luwte, vaart (van zee naar het strand), schip."""
ONTWERP=dict(
 # drie kanten van hetzelfde graniet: een zandbaai waar het grootste dal uitkomt, een smalle kreek in een barst, en een keienstrand onder een steile rug
 g2=dict(strand=[(-330,-250,52),(243,18,26),(-182,212,40)],kronkel=11,zand=.6,barst=35,mond=(-335,-254),
   aanleg=dict(A=dict(x=-330,z=-256,naar=(.25,.97),soort='zand'),B=dict(x=250,z=14,naar=(-1,0),soort='kreek'),C=dict(x=-184,z=220,naar=(-.1,-1),soort='kiezel'))),
)
