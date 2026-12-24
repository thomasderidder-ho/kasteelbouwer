"""STEEN: gedrag en kleur per gesteente. REEKS: 30 ontwerpen, enkel cijfers. top = hoogste punt (m); vorm = ellipsen [x,z,straal,straal,draai]; baai = happen uit de kust."""
G=dict(boom=[74,88,52],muur=[196,180,160],dak=[150,104,80])
STEEN=dict(
 graniet=dict(G,naam='Graniet',hard='barsten',K=.0042,stap=26,zacht=.03,talud=.95,kaal=.5,rots=.45,nat=.5,beek=60000,kleur=[176,158,144],gras=[124,130,76],droog=[158,148,98],maquis=[86,96,56],zand=[226,210,178]),
 leisteen=dict(G,naam='Leisteen',hard='strepen',K=.0068,stap=30,zacht=.05,talud=.7,kaal=.55,rots=.2,nat=.62,beek=45000,kleur=[110,112,112],gras=[116,134,74],droog=[146,142,92],maquis=[78,96,54],zand=[168,164,152],muur=[136,134,128],dak=[92,96,100]),
 kalk=dict(G,naam='Kalksteen',hard='lagen',laag=11,K=.0022,stap=20,zacht=.015,talud=1.6,kaal=.42,rots=.42,nat=.44,beek=220000,kleur=[214,206,188],gras=[146,146,92],droog=[182,172,124],maquis=[98,108,68],zand=[240,232,212],muur=[234,226,208],dak=[206,188,158]),
 kalkklei=dict(G,naam='Kalk op klei',hard='lagen',laag=17,K=.0062,stap=20,zacht=.05,talud=.8,kaal=.5,rots=.12,nat=.56,beek=50000,kleur=[212,196,164],gras=[132,144,80],droog=[172,160,106],maquis=[90,108,60],zand=[230,216,184],muur=[222,204,170],dak=[186,120,86]),
 zandsteen=dict(G,naam='Zandsteen',hard='lagen',laag=8,K=.0055,stap=24,zacht=.06,talud=.75,kaal=.5,rots=.18,nat=.46,beek=70000,kleur=[206,170,122],gras=[134,138,80],droog=[176,158,102],maquis=[92,104,60],zand=[236,210,158],muur=[210,178,132],dak=[184,112,78]),
 klei=dict(G,naam='Klei en zand',hard='zacht',K=.007,stap=22,zacht=.12,talud=.4,kaal=.6,rots=.0,nat=.6,beek=60000,kleur=[186,166,132],gras=[128,146,80],droog=[176,162,106],maquis=[92,112,62],zand=[232,214,172],muur=[206,180,140],dak=[178,150,96]),
 tuf=dict(G,naam='Tufsteen',hard='lagen',laag=7,K=.006,stap=18,zacht=.03,talud=1.1,kaal=.6,rots=.1,nat=.48,beek=80000,kleur=[204,176,128],gras=[132,138,76],droog=[174,156,100],maquis=[90,104,58],zand=[122,112,102],muur=[222,198,152],dak=[214,196,164]),
 lava=dict(G,naam='Lava',hard='zacht',K=.0034,stap=18,zacht=.03,talud=.8,kaal=.55,rots=.42,nat=.42,beek=110000,kleur=[92,82,78],gras=[120,128,68],droog=[142,124,84],maquis=[82,96,52],zand=[84,78,76],muur=[112,102,98],dak=[222,216,204]))
def E(id,naam,steen,relief,top,zaad,tekst,soort='gewoon',**k): return dict(id=id,naam=naam,steen=steen,relief=relief,top=top,zaad=zaad,tekst=tekst,soort=soort,**k)
REEKS=[
 E('g1','Lange granietrug','graniet','rug',62,11,'Lage rug over de hele lengte, met ronde granietkoppen en kleine baaien.',vorm=[[-190,40,270,190,20],[190,-30,290,170,-12]],baai=[[330,190,130,90,30]],klif=.45),
 E('g2','Granieten dalen','graniet','heuvels',74,22,'Breed eiland met zachte dalen die in kleine stranden eindigen.',vorm=[[-60,-40,380,300,0],[200,140,220,170,30]],baai=[[60,400,90,150,10]],klif=.4),
 E('g3','Blokkenland','graniet','laag',26,33,'Heel laag. Losse blokken en kleine zandbaaien, weinig beschutting tegen de wind.',vorm=[[-150,-60,300,190,-15],[210,60,250,170,25]],grillig=1.5,blok=1.5,klif=.2,eilandjes=1),
 E('g4','Ingesneden graniet','graniet','heuvels',66,47,'Diepe smalle inhammen waar de zee in de dalen is gelopen, veel beschutte plekken voor boten.',vorm=[[0,0,470,270,-8]],grillig=1.5,diep=22,klif=.3),
 E('l1','Leistenen rug','leisteen','rug',78,51,'Eén lange zachte rug met veel korte beekdalen naar beide kanten.',vorm=[[-160,20,330,190,8],[240,-20,270,150,-6]],klif=.5,strek=10),
 E('l2','Leistenen vingers','leisteen','heuvels',58,63,'Ruggen lopen als vingers in zee, met lange baaien ertussen.',vorm=[[-180,-60,290,230,10],[170,60,300,200,20]],baai=[[-60,300,60,220,20],[330,-190,60,190,40]],diep=18,klif=.35,strek=60),
 E('l3','Leistenen waaier','leisteen','rug',70,74,'Rond eiland, de dalen lopen als een waaier van het midden naar zee.',vorm=[[0,0,370,340,0]],klif=.4,strek=140),
 E('l4','Laag leisteen','leisteen','laag',36,85,'Rustig golvend land met veel akkergrond en een grillige rotskust.',vorm=[[-120,60,340,210,-20],[230,-60,240,180,0]],grillig=1.2,klif=.45),
 E('k1','Kalkplateau','kalk','tafel',44,91,'Open, zacht plateau met lage witte kliffen en weinig bos.',vorm=[[-30,0,430,260,-10]],kant=200,klif=1.,wind=200),
 E('k2','Kalk met kommen','kalk','tafel',38,102,'Droog plateau met ronde kommen waar de goede grond ligt. Water komt uit bronnen aan de kust.',vorm=[[-90,-20,330,270,15],[230,60,240,200,0]],doline=13,klif=.6),
 E('k3','Golvende kalk','kalk','heuvels',55,117,'Witte ruggen, droge dalen en veel kleine inhammen.',vorm=[[-180,60,270,220,0],[160,-40,320,200,-20]],grillig=1.3,diep=16,klif=.5,stap=34),
 E('c1','Schuine lagen','kalkklei','schuin',72,121,'Hoge kant in het westen, daarna lang en zacht dalend naar stranden in het oosten. Bronnen onder de klif.',vorm=[[0,0,460,280,0]],kant=180,klif=.9,wind=180),
 E('c2','Dubbele trap','kalkklei','dubbel',64,133,'Twee steile randen achter elkaar met een groen kleidal ertussen.',vorm=[[-20,10,440,300,12]],kant=195,klif=.6,wind=200),
 E('c3','Zachte klei-heuvels','kalkklei','heuvels',46,144,'Ronde heuvels met een kalken kapje, veel akkergrond en modderige beken.',vorm=[[-120,-40,330,250,0],[230,70,250,190,20]],klif=.5),
 E('z1','Zandsteenruggen','zandsteen','heuvels',60,155,'Evenwijdige ruggen van warme zandsteen, dennen op de hoogte en moes in de laagte.',vorm=[[-100,0,360,240,25],[230,120,220,170,0]],klif=.5),
 E('z2','Zandsteentafel','zandsteen','tafel',48,166,'Tafelland met gele kliffen en goede grond bovenop.',vorm=[[0,0,420,270,-25]],klif=.7,stap=46),
 E('d1','Laag eiland met duinen','klei','laag',22,177,'Vlak en zacht land met lage kust en natte weiden, bijna overal bebouwbaar.',vorm=[[-140,0,320,200,10],[230,-40,260,150,-20]],baai=[[60,210,130,70,0]],klif=.1,grillig=.8),
 E('t1','Tuftafel','tuf','schuin',58,188,'Restant van een oude vulkaan: een schuin plateau van zachte gele steen met een lange klif aan één kant.',vorm=[[0,0,470,210,-30]],kant=150,klif=.9,wind=160),
 E('v1','Oude lava met kleine kegels','lava','kegels',72,199,'Vlak lavaland met drie lage, uitgedoofde kegels. Donkere vruchtbare grond.',vorm=[[-60,0,390,290,0],[230,90,200,160,0]],kegels=[[-170,-70,190,1.],[120,-110,150,.75],[70,130,130,.6]],klif=.5,grillig=.8),
 E('v2','Halve krater','tuf','ring',84,204,'De zee is de oude krater binnengelopen: een halve maan rond een diepe, beschutte baai.',vorm=[[-30,0,380,350,0]],baai=[[150,20,190,150,0]],ring=[90,10,220,120],open=0,klif=.55,wind=20,grillig=.8),
 E('m1','Graniet en leisteen','leisteen','rug',68,215,'Zachte leisteenheuvels tegen een harde granieten kop in het westen.',vorm=[[-200,-20,260,220,0],[150,20,330,200,8]],torens=[],kam=[[-300,-60,.9],[-200,10,1.05],[-120,60,.7]],kambreed=95,klif=.5,tweede='Graniet'),
 E('m2','Kalk op leisteen','kalkklei','tafel',66,226,'Een kalken kap boven groene leistenen flanken. Op de grens komen bronnen uit.',vorm=[[-40,0,420,280,10]],klif=.35,stap=34,tweede='Leisteen'),
 E('b1','Kegelvulkaan','lava','kegel',165,231,'Eén kegel. Wonen kan enkel op een smalle strook rondom, het midden blijft kaal en steil.','bijzonder',vorm=[[0,0,410,390,0]],top_xz=[-10,-10],straal=440,klif=.35,grillig=.55,dorp='rand',dorpen=(3,9),krater=1),
 E('b2','Rotseiland met gehuchten','graniet','heuvels',82,244,'Vooral kale rots. Geen plaats voor een groot dorp, wel voor een handvol gehuchten in de luwte.','bijzonder',vorm=[[-120,-30,360,250,15],[220,80,250,190,-10]],grillig=1.4,blok=2.4,rots=1.2,klif=.6,dorpen=(5,6),nat=.42,diep=14),
 E('b3','Droog eiland','kalk','heuvels',58,258,'Dor en stenig. Enkel in een paar valleitjes staat water, daar is het groen.','bijzonder',vorm=[[-60,0,420,260,-12],[260,-60,200,160,0]],nat=.12,beek=60000,oase=12000,rots=.6,dal=1.6,stap=46,klif=.45,dorpen=(3,9)),
 E('b4','Kalk met één kloof','kalk','tafel',74,263,'Een kalkplateau, bijna middendoor gesneden door een kloof met water en bomen.','bijzonder',vorm=[[0,0,430,300,0]],kloof=[[60,420,0],[40,240,0],[-40,110,0],[10,-20,0],[-70,-150,0]],klif=1.,wind=250),
 E('b5','Gebroken kraterring','lava','ring',52,279,'Een oude kraterring rond een binnenzee, in twee stukken gebroken. Je raakt enkel per boot aan de overkant.','bijzonder',vorm=[[0,0,430,400,0]],baai=[[0,0,215,195,0],[250,60,190,42,14]],ring=[0,0,290,110],klif=.35,grillig=.7,open=14),
 E('b6','Twee eilanden, één strand','leisteen','heuvels',60,286,'Twee verschillende helften, verbonden door een smalle strook zand.','bijzonder',vorm=[[-330,-40,240,210,0],[320,50,250,190,20],[0,10,200,34,4]],klif=.45,grillig=.8,dorpen=(2,13)),
 E('b7','Steile rotsplateaus','zandsteen','laag',88,297,'Laag groen land met twee steile rotsplateaus. Bovenop is plaats voor hoogstens een paar huizen.','bijzonder',vorm=[[-60,0,380,280,0],[210,90,230,180,0]],klif=.35,torens=[[-215,-60,78,66],[-120,-120,46,40],[-150,20,34,20],[150,-50,50,44],[60,-110,30,16]]),
 E('b8','Hoge muur','kalk','schuin',118,303,'Een lange witte kam met hoge steile wanden en smalle stroken grond aan de voet.','bijzonder',vorm=[[0,0,520,170,-14]],kant=258,klif=1.1,wind=258,grillig=.8),
]

for e in REEKS:   # groter en lager: gewone eilanden 1,12 x breder en 22 % lager
    f=1. if e['id'] in('b1','b5') else 1.17
    for k in('vorm','baai'):
        if k in e: e[k]=[[a*f for a in v[:4]]+[v[4]] for v in e[k]]
    for k in('kam','kloof'):
        if k in e: e[k]=[[v[0]*f,v[1]*f,v[2]] for v in e[k]]
    for k in('kegels','torens'):
        if k in e: e[k]=[[a*f for a in v[:3]]+[v[3]] for v in e[k]]
    if 'ring' in e: e['ring']=[a*f for a in e['ring']]
    if e['soort']=='gewoon' and e['top']>40: e['top']=round(e['top']*.78)
for e in REEKS: e.update({'b1':dict(slijt=.45,klif=.2,top=150),'b8':dict(top=96,slijt=1.5,klif=.9),'l1':dict(top=54),'v2':dict(top=62),'b4':dict(top=62),'b7':dict(top=72),'b2':dict(top=74)}.get(e['id'],{}))
for v in STEEN.values(): v['beek']*=.55

for i,h in dict(g3=6,g4=7,l2=5,k1=3,k3=6,b1=2,b5=0,b6=1,b8=3,v2=2,c1=3,t1=3,l3=5,m1=5,l4=5,d1=3,b4=3).items(): next(e for e in REEKS if e['id']==i)['happen']=h

for i,q in dict(m1=dict(steen2=('graniet','west',-190)),m2=dict(steen2=('leisteen','onder',24)),b1=dict(slijt=.1,happen=1),b7=dict(happen=2,zaad=299)).items(): next(e for e in REEKS if e['id']==i).update(q)
q=next(e for e in REEKS if e['id']=='b6');q['vorm']=[[a*.86 for a in v[:4]]+[v[4]] for v in q['vorm']]

for i,q in dict(b1=dict(slijt=.35,top=140),b4=dict(top=50,klif=.7,zoom=1.5,slijt=1.6),b8=dict(top=80,klif=.8,happen=4),b7=dict(top=62),m2=dict(top=48,relief='tafel',zoom=1.3),c2=dict(slijt=1.3),l3=dict(happen=4),z2=dict(slijt=1.4),l4=dict(happen=4),b5=dict(top=46,happen=2),v2=dict(top=56,happen=3),b2=dict(top=66)).items(): next(e for e in REEKS if e['id']==i).update(q)
