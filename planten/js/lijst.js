/* Alle planten van het spel, per laag. Een nieuwe soort in het spel krijgt hier één regel; de viewer zoekt zelf een plek en legt de rest eromheen.
   [vorm in de code, naam, wetenschappelijke naam, zone, eigen buren (anders die van de zone), andere vormen: [knop, vorm, maat]]
   zone: kust, droog, wei, struweel, bos, beek. Namen waar de code enkel een geslacht of een groep bedoelt, staan zonder soort. */
export const LAGEN = [
  { id: 'kruin', naam: 'Kruin', L: [
    ['kastanje1', 'Tamme kastanje', 'Castanea sativa', 'bos', ['varen1', 'bosaardbei1', 'daslook1'], [['Jong', 'kastanje2', .6], ['Hakhout', 'kastanje2', 1.1], ['Volgroeid', 'kastanje1', 1], ['Oud', 'oudkast1', 1.1], ['Oud 2', 'oudkast2', 1.05], ['Oud 3', 'oudkast3', 1.05]]],
    ['eik1', 'Wintereik', 'Quercus petraea', 'bos', ['varen1', 'smeerwortel1', 'bosaardbei1'], [['Jong', 'eik2', .6], ['Volgroeid', 'eik1', 1.15], ['Oud', 'eik1', 1.7]]],
    ['donzeik1', 'Donzige eik', 'Quercus pubescens', 'bos', ['foetidus1', 'sneeuwbal1', 'steekwinde1'], [['Jong', 'donzeik1', .6], ['Volgroeid', 'donzeik1', 1.1], ['Oud', 'donzeik1', 1.7]]],
    ['steeneik1', 'Steeneik', 'Quercus ilex', 'bos', ['sneeuwbal1', 'nieskruid1', 'arbousier1'], [['Jong', 'steeneik2', .7], ['Volgroeid', 'steeneik1', 1.2], ['Oud, solitair', 'steeneik1', 1.8]]],
    ['kurkeik1', 'Kurkeik', 'Quercus suber', 'struweel', ['cistus1', 'boomheide2', 'lavendel1'], [['Jong', 'kurkeik2', .5], ['Volgroeid', 'kurkeik1', 1], ['Oud, solitair', 'kurkeik1', 1.75]]],
    ['ahorn1', 'Esdoorn', 'Acer', 'bos', ['varen1', 'daslook1', 'hangzegge1'], [['Jong', 'ahorn1', .6], ['Volgroeid', 'ahorn1', 1.1], ['Oud', 'ahorn1', 1.65]]],
    ['laricio1', 'Corsicaanse den', 'Pinus nigra subsp. laricio', 'bos', ['genista1', 'varen1', 'foetidus1'], [['Jong', 'laricio2', .55], ['Volgroeid', 'laricio2', 1], ['Oud', 'laricio1', 1.2]]],
    ['taxus1', 'Taxus', 'Taxus baccata', 'bos', ['nieskruid1', 'varen1', 'daslook1'], [['Zaailing', 'taxus4', 1], ['Jong', 'taxus3', 1.4], ['Struikig', 'taxus5', 1], ['Volgroeid', 'taxus2', 1], ['Oud', 'taxus1', 1.2]]],
    ['zeeden1', 'Zeeden', 'Pinus pinaster', 'droog', ['cistus1', 'mastiek1', 'boomheide2'], [['Jong', 'zeeden1', .45], ['Volgroeid', 'zeeden1', .95], ['Oud', 'zeeden1', 1.35]]],
    ['parasolden2', 'Parasolden', 'Pinus pinea', 'kust', ['jeneverbes1', 'mastiek2', 'cistus2'], [['Jong', 'parasolden2', .5], ['Volgroeid', 'parasolden2', 1.1], ['Oud', 'parasolden3', 1.4]]],
    ['aleppoden1', 'Aleppoden', 'Pinus halepensis', 'droog', ['rozemarijn1', 'kermeseik1', 'tijm1'], [['Jong', 'aleppoden2', .5], ['Volgroeid', 'aleppoden1', 1], ['Oud', 'aleppoden1', 1.4]]],
    ['els1', 'Corsicaanse els', 'Alnus cordata', 'beek', ['hangzegge1', 'varen1', 'engelwortel1'], [['Jong', 'els1', .6], ['Volgroeid', 'els1', 1.2], ['Oud', 'els1', 2]]],
    ['linde1', 'Zomerlinde', 'Tilia platyphyllos', 'bos', ['varen1', 'daslook1', 'foetidus1'], [['Jong', 'linde2', 1], ['Volgroeid', 'linde1', 1], ['Oud', 'linde1', 1.5]]],
    ['cipres1', 'Cipres', 'Cupressus sempervirens', 'wei', null, [['Jong', 'cipres1', .5], ['Volgroeid', 'cipres1', 1]]] ] },
  { id: 'klein', naam: 'Kleine en vruchtbomen', L: [
    ['olijf1', 'Olijf', 'Olea europaea', 'wei', ['asphodel', 'lavendel1', 'silene1'], [['Jong', 'olijf2', .6], ['Volgroeid', 'olijf2', 1.3], ['Open vaas', 'olijf3', 1.15], ['Meerstammig', 'olijf4', 1.1], ['Geknot', 'olijf5', 1.15], ['Oud, solitair', 'olijf1', 1.95]]],
    ['johannesbrood1', 'Johannesbroodboom', 'Ceratonia siliqua', 'droog', null, [['Jong', 'johannesbrood1', .55], ['Volgroeid', 'johannesbrood1', 1.1], ['Oud', 'johannesbrood1', 1.7]]],
    ['vijg1', 'Vijg', 'Ficus carica', 'wei', ['netel1', 'smyrnium1', 'cichorei1'], [['Jong', 'vijg2', .55], ['Struik', 'vijg2', 1], ['Tegen muur', 'vijg3', 1, undefined, [-.35, 2.6]], ['Hoog tegen muur', 'vijg5', 1, undefined, [-.35, 3.6]], ['Volgroeid', 'vijg1', .8], ['Over tuinmuur', 'vijg4', 1, undefined, [.62, 1.3]], ['Hoog over tuinmuur', 'vijg6', 1, undefined, [.75, 1.5]], ['Oud', 'vijg1', 1.1]]],
    ['amandel1', 'Amandel', 'Prunus dulcis', 'wei', ['silene1', 'cichorei1', 'salie1'], [['Jong', 'amandel1', .55], ['Volgroeid', 'amandel1', 1.05], ['Oud', 'amandel2', 1.7]]],
    ['wildepeer1', 'Wilde peer', 'Pyrus spinosa', 'wei', ['meidoorn1', 'distel1', 'cichorei1']],
    ['kweepeer1', 'Kweepeer', 'Cydonia oblonga', 'wei', ['netel1', 'nepita1', 'silene1']],
    ['peerlijsterbes1', 'Peerlijsterbes', 'Sorbus domestica', 'bos', ['foetidus1', 'sneeuwbal1', 'bosaardbei1']],
    ['laurier1', 'Laurier', 'Laurus nobilis', 'beek', ['acanthus1', 'smeerwortel1', 'steekwinde1']],
    ['vlier1', 'Vlier', 'Sambucus nigra', 'beek', ['netel1', 'engelwortel1', 'braam1']],
    ['meidoorn1', 'Meidoorn', 'Crataegus monogyna', 'wei', ['roos1', 'braam1', 'silene1']],
    ['vitex1', 'Monnikspeper', 'Vitex agnus-castus', 'beek', ['rus1', 'tamarisk1', 'riet1'], [['Jong', 'vitex2', .6], ['Lage struik', 'vitex2', 1], ['Volgroeid', 'vitex1', 1], ['Boompje', 'vitex3', 1]]],
    ['etna1', 'Etnabrem', 'Genista etnensis', 'droog', ['cistus1', 'immortelle1', 'polgras1'], [['Jong', 'etna2', .55], ['Lage struik', 'etna2', 1], ['Volgroeid', 'etna1', 1], ['Boompje', 'etna3', 1]]],
    ['granaat1', 'Granaatappel', 'Punica granatum', 'wei', ['salie1', 'acanthus1', 'roos1'], [['Jong', 'granaat2', .6], ['Lage struik', 'granaat2', 1], ['Volgroeid', 'granaat1', 1], ['Boompje', 'granaat3', 1]]],
    ['tamarisk1', 'Tamarisk', 'Tamarix africana', 'kust', ['lamsoor1', 'strandbiet1', 'kustzegge1']] ] },
  { id: 'struik', naam: 'Struik', L: [
    ['arbousier1', 'Aardbeiboom', 'Arbutus unedo', 'struweel'], ['boomheide1', 'Boomheide', 'Erica arborea', 'struweel', null, [['Jong', 'boomheide2', .8, .1], ['Volgroeid', 'boomheide1', .9, .55], ['Oud', 'boomheide1', .95, .95]]],
    ['mastiek1', 'Mastiekstruik', 'Pistacia lentiscus', 'droog', null, [['Jong', 'mastiek2', .8, .1], ['Volgroeid', 'mastiek1', .9, .55], ['Oud', 'mastiek1', 1.1, .95]]], ['mirte1', 'Mirte', 'Myrtus communis', 'struweel'],
    ['filaria1', 'Breedbladige filaria', 'Phillyrea latifolia', 'struweel'], ['sneeuwbal1', 'Laurierachtige sneeuwbal', 'Viburnum tinus', 'struweel', ['nieskruid1', 'acanthus1', 'arbousier1']],
    ['kermeseik1', 'Kermeseik', 'Quercus coccifera', 'droog', null, [['Jong', 'kermeseik1', .7, .1], ['Volgroeid', 'kermeseik1', .95, .55], ['Oud', 'kermeseik1', 1.15, .95], ['Oud boompje', 'kermeseik2', 1]]], ['jeneverbes1', 'Jeneverbes', 'Juniperus', 'kust', ['mastiek2', 'immortelle1', 'cistus2']],
    ['rozemarijn1', 'Rozemarijn', 'Salvia rosmarinus', 'droog'], ['brem2', 'Spaanse brem', 'Spartium junceum', 'droog', ['lavendel1', 'cistusr1', 'polgras1'], [['Jong', 'brem2', .9, .1], ['Volgroeid', 'brem2', .9, .55], ['Oud', 'brem2', .95, .95], ['Lage vorm', 'brem1', .9, .6]]],
    ['cytisus1', 'Behaarde brem', 'Cytisus villosus', 'struweel', ['boomheide2', 'varen1', 'cistus1']], ['wolfsmelk1', 'Boomwolfsmelk', 'Euphorbia dendroides', 'droog'],
    ['cistus1', 'Montpelliercistus', 'Cistus monspeliensis', 'droog'], ['cistusr1', 'Roze cistus', 'Cistus creticus', 'droog'],
    ['vuur1', 'Pruikenboom', 'Cotinus coggygria', 'struweel', ['rozemarijn1', 'cistus1', 'salie1']], ['vlam1', 'Terpentijnboom', 'Pistacia terebinthus', 'struweel', ['filaria1', 'cistus1', 'lavendel1']],
    ['sleedoorn1', 'Sleedoorn', 'Prunus spinosa', 'wei', ['roos1', 'braam1', 'cichorei1']], ['roos1', 'Wilde roos', 'Rosa', 'wei', ['sleedoorn1', 'distel1', 'silene1']],
    ['olijfwilg1', 'Smalle olijfwilg', 'Elaeagnus angustifolia', 'kust', ['tamarisk1', 'polgras1', 'strandbiet1']], ['braam1', 'Braam', 'Rubus ulmifolius', 'struweel', ['varen1', 'netel1', 'roos1']] ] },
  { id: 'laag', naam: 'Lage struik en kussen', L: [
    ['lavendel1', 'Kuiflavendel', 'Lavandula stoechas', 'droog', ['cistus1', 'immortelle1', 'cistus2']], ['immortelle1', 'Strobloem', 'Helichrysum italicum', 'droog', ['lavendel1', 'cistus2', 'affodil1']],
    ['cistus2', 'Saliebladige cistus', 'Cistus salviifolius', 'droog', ['lavendel1', 'mastiek2', 'pkussenc']], ['genista1', 'Corsicaanse brem', 'Genista corsica', 'droog', ['tijm1', 'immortelle1', 'zeeajuin1']],
    ['tijm1', 'Tijm', 'Thymus herba-barona', 'droog', ['genista1', 'pkussenc', 'zeegroen1']], ['salie1', 'Salie', 'Salvia officinalis', 'droog', ['tijm1', 'rozemarijn1', 'esparto1'], [['Jong', 'salie1', .9, .1], ['Volgroeid', 'salie1', .9, .55], ['Oud', 'salie1', .95, .95], ['Breed en kruipend', 'salie2', .95, .8]]],
    ['nepita1', 'Bergsteentijm (nepita)', 'Clinopodium nepeta', 'droog', ['silene1', 'cichorei1', 'pkussen']], ['kappertje1', 'Kappertje', 'Capparis spinosa', 'droog', ['characias1', 'rozemarijn1', 'esparto1']],
    ['pkussen', 'Lage kussens', 'verzamelvorm, geen vaste soort', 'droog', null, [['Groen', 'pkussen', .9, .6], ['Geel', 'pkussenb', .9, .6], ['Grijs', 'pkussenc', .9, .6]]] ] },
  { id: 'kruid', naam: 'Kruid', L: [
    ['daslook1', 'Daslook', 'Allium ursinum', 'bos', ['hangzegge1', 'smeerwortel1', 'varen1']], ['acanthus1', 'Acanthus', 'Acanthus mollis', 'bos', ['sneeuwbal1', 'smyrnium1', 'smeerwortel1'], [['Jong', 'acanthus1', .9, .1], ['Volgroeid', 'acanthus1', .9, .55], ['Oud', 'acanthus1', .95, .95], ['Groot en vol', 'acanthus2', .95, .8]]],
    ['varen1', 'Adelaarsvaren', 'Pteridium aquilinum', 'bos', ['vingerhoed1', 'braam1', 'cytisus1']], ['vingerhoed1', 'Vingerhoedskruid', 'Digitalis purpurea', 'bos', ['varen1', 'bosaardbei1', 'cytisus1']],
    ['foetidus1', 'Stinkend nieskruid', 'Helleborus foetidus', 'bos', ['sneeuwbal1', 'daslook1', 'zeegroen1']], ['nieskruid1', 'Corsicaans nieskruid', 'Helleborus argutifolius', 'bos', ['varen1', 'arbousier1', 'bosaardbei1']],
    ['smeerwortel1', 'Lage smeerwortel', 'Symphytum bulbosum', 'bos', ['daslook1', 'acanthus1', 'hangzegge1'], [['Jong', 'smeerwortel1', .9, .1], ['Volgroeid', 'smeerwortel1', .9, .55], ['Oud', 'smeerwortel1', .95, .95], ['Bloemloos rozet', 'smeerwortel2', .95, .7]]], ['bosaardbei1', 'Bosaardbei', 'Fragaria vesca', 'bos', ['varen1', 'vingerhoed1', 'nieskruid1']],
    ['engelwortel1', 'Gewone engelwortel', 'Angelica sylvestris', 'beek', ['hangzegge1', 'rus1', 'braam1']], ['alant1', 'Griekse alant', 'Inula helenium', 'beek', ['rus1', 'smeerwortel1', 'roos1']],
    ['netel1', 'Netel', 'Urtica', 'beek', ['vlier1', 'braam1', 'look1']], ['look1', 'Driekantig look', 'Allium triquetrum', 'beek', ['hangzegge1', 'netel1', 'smyrnium1']], ['waterkers1', 'Waterkers', 'Nasturtium officinale', 'beek', ['rus1', 'hangzegge1', 'look1']],
    ['kardoen1', 'Kardoen', 'Cynara cardunculus', 'wei', ['distel1', 'cichorei1', 'venkel1'], [['Jong', 'kardoen1', .9, .1], ['Volgroeid', 'kardoen1', .9, .55], ['Oud', 'kardoen1', .95, .95], ['Moederplant', 'kardoen2', .95, .8]]], ['venkel1', 'Venkel', 'Foeniculum vulgare', 'wei', ['kardoen1', 'cichorei1', 'braam1']],
    ['smyrnium1', 'Zwartmoeskervel', 'Smyrnium olusatrum', 'wei', ['netel1', 'acanthus1', 'braam1']], ['cichorei1', 'Cichorei', 'Cichorium intybus', 'wei', ['silene1', 'distel1', 'venkel1']],
    ['silene1', 'Blaassilene', 'Silene vulgaris', 'wei', ['cichorei1', 'nepita1', 'roos1']], ['toorts1', 'Koningskaars', 'Verbascum thapsus', 'wei', ['distel1', 'immortelle1', 'cistus1']],
    ['distel1', 'Melkdistel', 'Galactites tomentosus', 'wei', ['toorts1', 'cichorei1', 'pkussenb']], ['lupine1', 'Smalbladige lupine', 'Lupinus angustifolius', 'wei', ['pkussenb', 'lavendel1', 'cistus1'], [['Volgroeid', 'lupine1', .9, .55], ['Oud', 'lupine1', .95, .95], ['Groot', 'lupine2', .95, .8]]],
    ['affodil1', 'Affodil', 'Asphodelus ramosus', 'droog', ['immortelle1', 'cistus1', 'pkussen']], ['zeeajuin1', 'Zeeajuin', 'Drimia maritima', 'droog', ['mastiek2', 'immortelle1', 'cistus2']],
    ['characias1', 'Mediterrane wolfsmelk', 'Euphorbia characias', 'droog', ['rozemarijn1', 'cistus1', 'polgras1']], ['strandbiet1', 'Strandbiet', 'Beta vulgaris subsp. maritima', 'kust', ['zeevenkel1', 'kustzegge1', 'tamarisk1']], ['zeevenkel1', 'Zeevenkel', 'Crithmum maritimum', 'kust', ['lamsoor1', 'strandbiet1', 'immortelle1']],
    ['lamsoor1', 'Lamsoor', 'Limonium', 'kust', ['zeevenkel1', 'kustzegge1', 'esparto1']] ] },
  { id: 'gras', naam: 'Gras, zegge en riet', L: [
    ['polgras1', 'Diss, groot polgras', 'Ampelodesmos mauritanicus', 'droog', ['mastiek1', 'cistus1', 'characias1']], ['esparto1', 'Espartogras', 'Lygeum spartum', 'droog', ['tijm1', 'salie1', 'lamsoor1']],
    ['zeegroen1', 'Zeegroene zegge', 'Carex flacca', 'wei', ['silene1', 'cichorei1', 'salie1']], ['hangzegge1', 'Hangende zegge', 'Carex pendula', 'beek', ['engelwortel1', 'varen1', 'look1']], ['kustzegge1', 'Kustzegge', 'Carex extensa', 'kust', ['lamsoor1', 'strandbiet1', 'tamarisk1']],
    ['rus1', 'Pitrus', 'Juncus effusus', 'beek', ['waterkers1', 'engelwortel1', 'hangzegge1']], ['riet1', 'Riet', 'Phragmites australis', 'beek', ['rus1', 'tamarisk1', 'hangzegge1']] ] },
  { id: 'klim', naam: 'Klimplant', L: [
    ['bosrank1', 'Scherpe bosrank', 'Clematis flammula', 'struweel', ['filaria1', 'cistus1', 'acanthus1'], 'gast'], ['steekwinde1', 'Steekwinde', 'Smilax aspera', 'struweel', ['arbousier1', 'mirte1', 'nieskruid1'], 'gast'], ['druifklim1', 'Wilde druif over een struik', 'Vitis vinifera subsp. sylvestris', 'beek', ['hangzegge1', 'engelwortel1', 'vlier1'], 'gast'], ['druifklim2', 'Wilde druif in een boom', 'Vitis vinifera subsp. sylvestris', 'beek', ['hangzegge1', 'engelwortel1', 'look1'], 'els1'],
    ['druif1', 'Wilde druif', 'Vitis vinifera subsp. sylvestris', 'beek', ['hangzegge1', 'braam1', 'engelwortel1']] ] } ];
export const SOORTEN = LAGEN.flatMap(g => g.L.map(([id, naam, latijn, zone, buren, vormen]) => ({ id, naam, latijn, zone, buren: buren?.filter(b => b !== 'asphodel') ?? null, gast: vormen === 'gast' ? 'mastiek2' : typeof vormen === 'string' ? vormen : null, /* op welke struik of boom een klimplant ligt */ vormen: Array.isArray(vormen) ? vormen : null, laag: g.id, laagnaam: g.naam })));
/* wat er van nature tussen staat, met gewicht; ook de buren van een soort zonder eigen rij */
export const ZONES = {
  kust: { naam: 'Kust', vul: [['cistus2', 2], ['mastiek2', 1], ['immortelle1', 2], ['tijm1', 1.5], ['polgras1', 1], ['zeevenkel1', 1]] },
  droog: { naam: 'Droge helling', vul: [['cistus1', 2], ['mastiek2', 1.5], ['lavendel1', 1.5], ['rozemarijn1', 1], ['tijm1', 2.5], ['cistus2', 1.5], ['affodil1', 1]] },
  wei: { naam: 'Weide', vul: [['tijm1', 1], ['nepita1', 1], ['silene1', 1], ['affodil1', 1], ['distel1', .6], ['cichorei1', .8], ['roos1', .4], ['zeegroen1', .8]] },
  struweel: { naam: 'Struweel', vul: [['mastiek1', 1], ['mirte1', 1], ['cistus1', 2], ['boomheide2', 1.2], ['filaria1', 1], ['varen1', .8], ['cistus2', 1]] },
  bos: { naam: 'Bos', vul: [['varen1', 2], ['bosaardbei1', 1], ['sneeuwbal1', .8], ['nieskruid1', 1], ['daslook1', 1], ['braam1', .5]] },
  beek: { naam: 'Beek', vul: [['rus1', 2], ['hangzegge1', 1.5], ['varen1', 1], ['netel1', .6], ['braam1', .5], ['smeerwortel1', .8]] } };
