"""Wat per eiland met de hand gekozen is, bovenop de cijfers van reeks.py. strand: x, z, straal; breuk: lijn, diepte, breedte.
   mond: waar de beek in zee komt; bron: zoveel m2 afwatering voor er een bron ontstaat; aanleg: x, z, richting van zee naar land, soort, luwte, vaart (van zee naar het strand), schip."""
ONTWERP=dict(
 # drie kanten van hetzelfde graniet: een zandbaai waar het grootste dal uitkomt, een smalle kreek in een barst, en een keienstrand onder een steile rug
 g2=dict(strand=[(-330,-250,52),(243,18,26),(-182,212,40)],kronkel=11,zand=.6,barst=35,mond=(-335,-254),
   aanleg=dict(A=dict(x=-330,z=-256,naar=(.25,.97),soort='zand'),B=dict(x=250,z=14,naar=(-1,0),soort='kreek'),C=dict(x=-184,z=220,naar=(-.1,-1),soort='kiezel'))),
 # een oude krater met een jongere kegel erin; naar het zuiden is de oude rand weggebroken. Twee stromen zijn jonger dan de dalen: de ene liep in zee, de andere sloot het dal tussen de twee bergen af
 b1=dict(strand=[(15,246,34),(356,142,34),(-292,200,36)],rots=[(430,50,60)],kronkel=10,zand=.3,snij=.011,mond=(15,249),stop=(-88,60,46),bronnen=[(300,150)],nietkamp=[(-88,60,66),(235,76,75),(330,70,60)],droog=[(222,76,60),(10,-36,60),(340,65,75),(-88,60,60),(-60,120,45)],vlak=[(-88,58,40,19.5)],krater=[(10,-36,27,15)],
   slak=[(222,76,56,21,20,.05)],stromen=[dict(l=[(238,78),(275,74),(315,84),(352,70),(384,58),(406,52)],b=(13,34),d=(3,5)),dict(l=[(16,26),(-14,62),(-42,92),(-72,112),(-104,122)],b=(13,24),d=(3,10)),dict(l=[(-48,96),(-44,130),(-40,158)],b=(20,15),d=(9,4))],
   aanleg=dict(A=dict(x=15,z=248,naar=(-.05,-1),soort='zand'),B=dict(x=356,z=142,naar=(-.9,-.4),soort='kreek'),C=dict(x=-294,z=202,naar=(.93,-.35),soort='kiezel'))),
)
