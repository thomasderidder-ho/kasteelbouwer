/* Bouwwijze van een dorp: een netwerk van methode, materiaal en doel, geen vormelijk keurslijf (Thomas 21 dec).
   Het gros van de gebouwen volgt één methode, die uit de grondstoffen van het eiland en de ontdekkingen volgt. Afwijken mag, maar
   altijd met een reden:
     - tijd: de oudste huizen hebben nog de vorige techniek (tot ze herdekt worden), een paar nieuwe huizen hebben al de volgende;
     - doel: een stal, schuur, afdak of pergola is eenvoudiger (riet of plat, ongewit); een publiek gebouw krijgt de beste methode;
     - plek: in de kern wordt gewit, aan de rand minder; een tongewelf is (bijna) altijd gewit.
   Gebruik: const bw = bouwwijze({ grond, kent }) → { muur, dak, volgende, vorige, wit }; daarna voor elk gebouw
   bouwwijzeVoor(bw, { soort, ouderdom 0..1 (0 = oudste), zone, kans 0..1 (vast per gebouw), nieuw, oud }) → { dakvorm, dak, wit, bouw }.
   grond: { steen, hout, leem, kalk, riet, klei, lei } 0..1; kent: lijst ontdekkingen ('zadeldak', 'pannen', 'gewelf', 'kalk'). */

export const DAKEN = ['plat', 'riet', 'leien', 'pannen', 'gewelf'];
const VORM = { plat: { dakvorm: 'plat', dak: 'aarde' }, riet: { dakvorm: 'zadel', dak: 'riet' }, leien: { dakvorm: 'zadel', dak: 'steen' }, pannen: { dakvorm: 'zadel', dak: 'pannen' }, gewelf: { dakvorm: 'gewelf' } };

export function bouwwijze({ grond = {}, kent = [], dak = null, helling = 0 } = {}) {
  const g = { steen: .6, hout: .3, leem: .5, kalk: .4, riet: .3, klei: .3, lei: 0, ...grond }, K = new Set(kent);
  const muur = g.steen >= .35 ? 'steen' : g.hout >= .3 ? 'houtskelet' : 'leem';
  // de dakvorm van het gros: wat het land toelaat en wat men kent
  const kan = { plat: true, riet: g.riet >= .35 || muur === 'houtskelet', leien: K.has('zadeldak') && g.lei >= .4, pannen: K.has('pannen') && g.klei >= .3, gewelf: K.has('gewelf') && g.kalk >= .3 && muur === 'steen' };
  const hoofd = dak && kan[dak] !== undefined ? dak : kan.gewelf && g.hout < .3 ? 'gewelf' : kan.pannen ? 'pannen' : kan.leien ? 'leien' : kan.riet && g.hout >= .45 ? 'riet' : 'plat';
  // de volgende techniek (wat er bijkomt) en de vorige (wat de oudste huizen nog hebben)
  const volgende = { plat: kan.gewelf ? 'gewelf' : kan.pannen ? 'pannen' : null, riet: kan.pannen ? 'pannen' : kan.leien ? 'leien' : null, leien: null, pannen: null, gewelf: null }[hoofd];
  const vorige = { plat: null, riet: 'plat', leien: kan.riet ? 'riet' : 'plat', pannen: kan.riet ? 'riet' : 'plat', gewelf: 'plat' }[hoofd];
  const wit = K.has('kalk') || g.kalk >= .4 ? 1 : 0, schouw = wit && hoofd !== 'leien' ? 'kalk' : kan.pannen ? 'klei' : 'steen';   // schouwen in het materiaal van het dorp
  // hellingdorp (Santorini-referenties, Thomas 22 dec): geen regel voor elk dorp, enkel waar de context klopt: een steile plek
  // (helling 0..1, gemiddeld over de bouwgrond), weinig hout, kalk en het gewelf gekend. Dan: gewelven met de kop naar het dal,
  // huizen gestapeld (het dak van het lagere is het voorplein van het hogere), muren als één doorlopend lint met poortjes,
  // ronde randen door laag op laag kalk, kale rots en ruwe keermuren ertussen. Andere dorpen volgen hun eigen grond en kennis.
  const hellingdorp = hoofd === 'gewelf' && helling >= .35 && g.hout < .35 && wit === 1;
  return { muur, dak: hoofd, volgende, vorige, wit, schouw, kan, hellingdorp };
}

const EENVOUDIG = new Set(['stal', 'schuur', 'afdak', 'pergola', 'hut', 'tent']);
export function bouwwijzeVoor(bw, { soort = 'huis', ouderdom = .5, zone = 'kern', kans = .5, nieuw = .15, oud = .15, wit = .6 } = {}) {
  let d = bw.dak;
  if (EENVOUDIG.has(soort)) d = bw.kan.riet ? 'riet' : 'plat';   // lager doel: eenvoudiger
  else if (ouderdom < oud && bw.vorige && kans < .8) d = bw.vorige;   // nog niet herdekt
  else if (ouderdom > 1 - nieuw && bw.volgende) d = bw.volgende;   // de nieuwste huizen: al de nieuwe techniek
  const kern = zone === 'kern', gewit = bw.wit && !EENVOUDIG.has(soort) && (d === 'gewelf' || kans < (kern ? Math.min(1, wit * 1.35) : wit * .6));
  // gewit is gewit: kleine verschillen in ouderdom van de kalklaag, geen lappendeken van half en niet
  return { ...VORM[d], hellingdorp: !!bw.hellingdorp, wit: gewit ? .78 + kans * .22 : kans * .12, bouw: bw.muur, dakNaam: d };
}
