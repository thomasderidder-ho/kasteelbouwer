# Bediening
Het spel draait al, de klok staat stil tussen je opdrachten. Vanuit /home/user/oordeel: `node doe.mjs OP naam=waarde ... POORT=…` (poort als omgevingswaarde: `POORT=8301 node doe.mjs stand`).
- `stand` fase, seizoen, camera, knoppen en tekst op het scherm. `wie` alle mensen en dieren met hun plek.
- `film s=4 n=8 kol=3 [kaal=1]` speelt 4 tellen en geeft een blad met 8 genummerde beelden (open `blad` met Read), plus de klanken in die tijd. Reken 5 s per beeld. `kaal=1` verbergt knoppen en teksten.
- `scherm` één beeld. `loop s=20` laat het spel doorlopen zonder beeld (snel).
- `klik t="tekst van de knop"`, `tik x=400 y=200`, `sleep x=400 y=200 nx=500 ny=250 [knop=middle|right] n=6 beelden=1`, `wiel n=-3` (inzoomen, plus is uit), `toets t=w`.
- `kijk w=3 afst=6 [volg=1]` camera naar mens 3 (k= kind, d= geit, of x= z=), met `yaw`, `kantel` (kleiner of negatief is lager), `hoog`. 
- `meet wat=…`, `flikker`, `maat b=1280 h=720` (scherper, dubbel zo traag), `tempo v=0.8`, `bewaar f=/tmp/x.json`, `laad f=/tmp/x.json`, `fouten`.
- Vastgelopen: `./start.sh MAP POORT` herstart (30 s), daarna `laad`.
Het spel: jaar 1 op een eiland. Aankomst per schip, verkenners kiezen een plek (knop "Meteen naar het eerste plan" slaat over), dan zes seizoenen: plannen (taken geven via Werkers, Verzamelaars, Verkenners; iets plaatsen; bevestigen en beginnen), dan uitvoeren.
