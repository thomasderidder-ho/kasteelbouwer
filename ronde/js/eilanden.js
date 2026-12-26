/* De acht eilanden waaruit je kiest bij een nieuw spel (Thomas, 26-12-2026: raster met vogelvlucht, fictieve naam, korte uitleg en geologie).
   naam = verzonnen naam, soort = hoe het eiland tot nu heette. Het voordeel en het nadeel in jaar 1 staan bij de regels, in eilandaard.js.
   snede = hoogtes uit het echte land in meter: van = beginplaats, stap = afstand tussen twee punten. De geologie en de betekenis van de namen steunen op algemene kennis. */
export const EILANDEN = [
  { id: 'dalen', naam: 'Granella', soort: 'Granieten dalen', steen: 'Graniet',
    kort: 'Ronde koppen, bos en beken.', uitleg: 'Een breed eiland met zachte dalen, die op kleine stranden uitkomen. Er staat veel bos.',
    geologie: 'Graniet is gesmolten steen die diep onder de grond heel traag hard werd. Daarom zie je er korrels in. Er zakt bijna geen water door: de regen loopt in beken naar zee.', woord: 'granello is Italiaans voor korrel',
    snede: { van: -560, stap: 10, h: [-2.5,-1.5,-2,-1.5,1.5,1.5,2,3.5,4.5,6,6.5,7,7,7,7.5,6.5,5.5,6.5,8,9.5,11.5,15.5,19.5,24.5,29,31,39.5,45,45.5,46,42.5,39,37.5,34,35.5,37,36.5,38,37.5,36.5,37,36.5,36.5,37.5,38.5,39.5,39,40.5,42,41,40,43.5,45.5,42,47.5,52.5,51.5,42,40.5,39.5,37,37,37,38,38,38,37,37,36.5,35,34,30.5,29,28,24.5,20.5,10.5,5.5,3.5,2.5,3,1.5,1,-0.5,-1.5,-2.5,-3] } },
  { id: 'schuin', naam: 'Pendara', soort: 'Schuine lagen', steen: 'Kalk op klei',
    kort: 'Aan één kant een hoge klif, daarna daalt het land.', uitleg: 'De hoge kant ligt in het westen. Naar het oosten loopt het land lang en zacht naar beneden.',
    geologie: 'Hier liggen schuine lagen kalk op klei. Regen zakt door de kalk, maar niet door de klei. Daar komt hij als bron weer buiten. Natte klei kan schuiven.', woord: 'pendere is Italiaans voor hellen',
    snede: { van: -540, stap: 10, h: [-2.5,-2,-1,-0.5,0.5,3,5.5,7.5,11,13,17,20.5,24.5,27.5,29.5,32.5,36,40,43.5,42,40.5,40.5,40.5,41,41.5,41,40,39,38,37.5,37,37,37,37,35.5,34.5,33,30.5,28.5,27.5,22,21,18.5,17,17,15,14.5,14.5,7,10.5,14,19.5,24,23,21,22.5,22,21.5,21.5,21.5,21.5,22.5,22.5,22.5,22.5,22,21.5,21,20.5,20,20,18,14.5,12.5,12.5,13,13.5,13,11.5,10,9.5,10,10,10,9.5,9,9,8,7.5,7,6.5,6,5.5,5.5,6,5,4.5,3.5,3,2.5,2.5,2,1.5,1,-2,-4,-4,-5] } },
  { id: 'vulkaan', naam: 'Focarna', soort: 'Kegelvulkaan', steen: 'Lava',
    kort: 'Eén hoge berg met een smalle strook eromheen.', uitleg: 'Het midden is steil en kaal. Wonen kan enkel onderaan, rond de berg.',
    geologie: 'De berg is opgebouwd uit lava en as van oude uitbarstingen. Lava zit vol gaten en barsten, dus regen zakt snel weg. Oude lava wordt goede, donkere grond.', woord: 'fuoco is Italiaans voor vuur',
    snede: { van: -440, stap: 10, h: [-8,-8,-4.5,-2,1,2,2.5,3,4.5,7.5,9.5,12,15,19,26,34.5,41,48.5,55,59.5,62.5,65.5,63.5,60,58.5,55.5,52.5,49,46.5,45.5,41.5,40.5,43.5,44,45,45,42.5,47,50.5,59,63,68.5,81,92,98,101,106,113,126.5,136,135.5,129.5,124,120.5,119,116.5,113.5,107.5,105,100,91,86.5,81.5,75.5,68,64,61.5,58,56,54.5,52,45,42,39,37,34,31,27.5,22,14.5,11.5,7,3.5,2,0.5,-1,-2.5,-8,-8] } },
  { id: 'leirug', naam: 'Ardesa', soort: 'Leistenen rug', steen: 'Leisteen',
    kort: 'Eén lange rug met korte beekdalen.', uitleg: 'De rug loopt over het hele eiland. Naar beide kanten gaan korte dalen naar zee.',
    geologie: 'Leisteen was ooit modder op de zeebodem. Onder grote druk werd het steen die in platte platen breekt. Hier staan die platen schuin.', woord: 'ardesia is Italiaans voor leisteen',
    snede: { van: -72, stap: 8, h: [-3,-2,-1.5,-0.5,2.5,4.5,4.5,10,15.5,19,22.5,24,27,31.5,33.5,33,34.5,37,39,39.5,40.5,40.5,38.5,32.5,28.5,28.5,25,26.5,24,22.5,21,15.5,10.5,8.5,8,5,2,-2,-3,-5,-8] } },
  { id: 'kommen', naam: 'Concara', soort: 'Kalk met kommen', steen: 'Kalksteen',
    kort: 'Een droog plateau met ronde kommen.', uitleg: 'Bovenop is het vlak en droog. De goede grond ligt in de kommen.',
    geologie: 'Regen lost kalk heel traag op. Zo ontstaan kommen, spleten en grotten. Het water zakt weg in de steen en komt pas laag aan de kust weer boven.', woord: 'conca is Italiaans voor kom',
    snede: { van: -470, stap: 10, h: [-8,-3.5,-2,-1.5,21,31,33.5,33,34,33.5,33.5,33.5,33,33,32.5,31.5,31.5,31,28.5,22,19.5,17,16.5,17,17.5,17.5,20,23,25,27,26.5,25.5,27.5,29,30.5,29.5,28,28,25.5,28.5,31.5,33.5,35,35,33.5,33,33.5,34,34,34.5,34.5,34.5,34,34.5,34.5,33.5,34,34.5,35.5,35.5,31.5,25.5,24.5,25,36,36,35,35,34,28.5,18.5,7,-1,-2,-3.5,-5] } },
  { id: 'ruggen', naam: 'Dorsana', soort: 'Zandsteenruggen', steen: 'Zandsteen',
    kort: 'Lage ruggen met natte laagtes ertussen.', uitleg: 'Op de ruggen staan dennen. In de laagtes ligt moeras.',
    geologie: 'Zand werd in lagen tot steen geperst en daarna gekanteld. De harde lagen bleven staan als ruggen. De zachte lagen ertussen sleten uit, en daar blijft het nat.', woord: 'dorso is Italiaans voor rug',
    snede: { van: -440, stap: 10, h: [-4,-3,-2.5,-1,1,1,1.5,1,0.5,1,1,1,1,0.5,0.5,0.5,0.5,1,2,3,4,6,8,9,9.5,9.5,11.5,11.5,11.5,11.5,11,11.5,12,11.5,12,12,11,7,5.5,3.5,2.5,2.5,1,1,0.5,-0.5,-1,-1.5,-2,-1.5,0.5,0.5,0.5,1,1.5,3.5,4.5,4.5,4.5,5.5,7.5,10,11,10.5,10.5,10.5,11.5,21.5,12.5,8,3.5,2,1,1.5,2,2,2.5,3,2,1,0.5,0.5,1,2,3.5,8,4.5,3,2,1.5,1,-0.5,-2.5,-7.5,-8] } },
  { id: 'duinen', naam: 'Sabiola', soort: 'Laag eiland met duinen', steen: 'Klei en zand',
    kort: 'Vlak land met duinen en riet.', uitleg: 'Een laag eiland met een zachte kust en natte weiden. Je kan er bijna overal bouwen.',
    geologie: 'Hier ligt bijna geen harde steen. Klei houdt het water vast, daarom zijn de weiden nat. De wind blies het zand van het strand op tot duinen.', woord: 'sabbia is Italiaans voor zand',
    snede: { van: -530, stap: 10, h: [-3.5,-3,-2,-1,0.5,0.5,2,3.5,6,7,7.5,5,4.5,6,8.5,8,8,8,8,8,7.5,11,16.5,18.5,20,20.5,21,21,20.5,19.5,19.5,20.5,21.5,21.5,21,20,19.5,19,18.5,17,16.5,16,15.5,15,14.5,13,12.5,12,11,10.5,10.5,10,9.5,9,9,9,8.5,8,6.5,7.5,6.5,6,5,6.5,8.5,10.5,13,14,15,15.5,15.5,16.5,17,17.5,17.5,17.5,17.5,17.5,18,16.5,14.5,13.5,11.5,10,7,6.5,6.5,7,8.5,7,7,7,5.5,5.5,6,6,5,3.5,2.5,2,0.5,-2.5,-4,-4.5,-5] } },
  { id: 'krater', naam: 'Lunara', soort: 'Halve krater', steen: 'Tufsteen',
    kort: 'Een halve maan rond een diepe baai.', uitleg: 'De baai ligt goed beschut. Rondom staat de oude rand van de krater.',
    geologie: 'De zee liep een oude vulkaankrater binnen. De as van de vulkaan werd samengeperst tot tufsteen. Die is zacht en makkelijk te kappen, maar regen slijt ze ook snel uit.', woord: 'luna is Italiaans voor maan',
    snede: { van: -416, stap: 8, h: [-8,-8,-3.5,-2,1,2.5,2.5,2.5,2,2.5,4,5.5,6,6,6.5,7,8.5,8.5,10,11.5,12,13,16,20,29.5,26,22,19.5,16,14,10.5,9,5,-2.5,-3.5,-4,-5,-6,-7.5,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-8,-7,-5.5,-4.5,-4,-3.5,-2.5,-1.5,1,1.5,2,2.5,5,9.5,18,25.5,30,36.5,45.5,44.5,38.5,23.5,19,13,10.5,7,5,4,-1,-2.5,-5.5,-8] } },
];
/* bovenkant van het schuine pakket kalk op klei, om de 50 m vanaf -650 m: 16 m kalk, 15 m klei, 11 m kalk, dan mergel */
export const PAKKET = [65.7,62.5,59.3,56.2,53.1,50.1,47.3,44.6,42,39.5,37.2,34.9,32.6,30.4,28.1,25.7,23.2,20.6,17.8,14.9,11.9,8.8,5.6,2.4,-0.7,-3.8,-6.9];
export const eilandNaam = id => EILANDEN.find(e => e.id === id)?.naam;
