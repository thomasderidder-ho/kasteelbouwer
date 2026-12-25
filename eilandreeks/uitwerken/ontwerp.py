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
 # ruggen van gekantelde banken, met daartussen dalen op zachtere steen
 z1=dict(strand=[(-4,-48,44),(-292,96,44),(370,102,34)],kronkel=11,zand=.4,snij=.007,mond=(-4,-52),bron=1500,bronnen=[(-226,-100),(128,186)],kloof=[dict(l=[(-238,-140),(-230,-168),(-216,-194),(-204,-216)],y=(16,13.5),b=4)],strek=-6,banken=[(-255,5,35,14),(-158,9,62,13),(-66,6,40,12),(34,9,55,14),(100,4,26,10),(188,8,58,13),(252,5,30,12)],
   aanleg=dict(A=dict(x=-6,z=-58,naar=(.1,1),soort='zand'),B=dict(x=-294,z=104,naar=(.05,-1),soort='zand'),C=dict(x=368,z=100,naar=(-.1,1),soort='kiezel'))),
 # een lange rug van gekantelde platen met korte beekdalen
 l1=dict(strand=[(-428,-122,34),(-180,172,28),(66,88,48)],kronkel=9,zand=.3,snij=.012,mond=(-428,-128),nietkamp=[(-418,60,16),(-140,-40,60)],
   aanleg=dict(A=dict(x=-428,z=-128,naar=(.15,1),soort='kiezel'),B=dict(x=-182,z=176,naar=(.1,-1),soort='kreek'),C=dict(x=68,z=100,naar=(-.05,-1),soort='zand'))),
 # een droog plateau: water zakt weg en komt laag aan de kust weer boven
 k2=dict(strand=[(-222,-186,34),(330,-36,34),(80,240,28)],kronkel=8,zand=.35,snij=.004,mond=(-222,-192),bron=20000,laag=.05,kloof=[dict(l=[(324,-24),(304,8),(326,46),(300,96)],y=(1.2,34),b=5)],
   aanleg=dict(A=dict(x=-222,z=-192,naar=(.35,.94),soort='zand'),B=dict(x=330,z=-42,naar=(0,1),soort='zand'),C=dict(x=80,z=246,naar=(-.3,-.95),soort='kiezel'))),
 # laag land; de wind uit het westen bouwt duinen langs de open kust
 d1=dict(strand=[(106,90,52),(312,-180,46),(-486,-30,70),(-215,-165,50)],kronkel=14,zand=.8,snij=.004,mond=(104,98),duin=[(-420,-20,125,8.5),(-215,-140,72,6),(470,-150,80,5)],
   aanleg=dict(A=dict(x=106,z=96,naar=(-.1,-1),soort='zand'),B=dict(x=318,z=-186,naar=(-.05,1),soort='zand'),C=dict(x=-486,z=-30,naar=(1,.1),soort='zand'))),
 # een halve maan van aslagen rond de oude krater
 v2=dict(strand=[(-96,14,30),(-292,172,40),(178,-238,30)],kronkel=10,zand=.35,snij=.012,kern=(90,10),mond=(-298,176),
   aanleg=dict(A=dict(x=-94,z=12,naar=(-1,-.05),soort='kreek'),B=dict(x=-296,z=178,naar=(.3,-.95),soort='zand'),C=dict(x=180,z=-240,naar=(-.95,.1),soort='kiezel'))),
)
