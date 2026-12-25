/* Jaar 1: de schaduw in twee lagen. De schaduwkaart is een beeld vanuit de zon; ze werd om de paar beelden helemaal opnieuw getekend, ook alles wat stilstaat.
   Nu blijft wat stilstaat (bouwwerken, rotsen, grot, wal) bewaard in een tweede kaart; enkel wat beweegt (mensen, dieren, los gereedschap) komt er telkens bovenop.
   Het resultaat is punt voor punt gelijk aan de volledige tekening.
   Wat stilstaat, zoekt dit bestand zelf uit: een ding dat een tijd niet verandert, gaat naar de bewaarde kaart; verandert het (er komt een balk bij, een deur gaat open), dan is het meteen weer los.
   Dingen met een eigen schaduwstof (mensen, planten in de wind) gelden als bewegend, behalve met userData.schaduwStil = true. */
import * as THREE from 'three';
const RUST = 6, WACHT = 14;   // beurten zonder verandering voor een ding mag of moet verhuizen naar de bewaarde kaart
export function maakSchaduwlaag({ ren, sc, zon }) {
  const kaart = ren.shadowMap, teken = kaart.render, ER = new Map(); let bewaard = null, geldig = false, licht0 = '', beurt = 0; const tel = { beurten: 0, vol: 0, nieuw: 0, vast: 0, los: 0 };
  const lichtstand = () => { const c = zon.shadow.camera, p = zon.position, d = zon.target.position; return [p.x, p.y, p.z, d.x, d.y, d.z, c.left, c.right, c.top, c.bottom, c.near, c.far, zon.shadow.mapSize.x].join(); };
  const beweegt = o => o.isBatchedMesh || o.isSkinnedMesh || (o.customDepthMaterial && !o.userData.schaduwStil) || !!o.morphTargetInfluences;
  function merk(o) { const g = o.geometry, e = o.matrixWorld.elements, m = o.material; return `${g.id},${g.attributes.position?.version},${g.index?.version},${g.drawRange.start},${g.drawRange.count},${o.instanceMatrix?.version},${o.count},${m.id ?? m.length},${m.visible},${m.alphaTest},${e[0]},${e[1]},${e[2]},${e[5]},${e[8]},${e[10]},${e[12]},${e[13]},${e[14]}`; }
  function loop(o, f) { if (!o.visible) return; if (o.castShadow && (o.isMesh || o.isLine || o.isPoints)) f(o); for (const k of o.children) loop(k, f); }
  const zonder = (lijst, doe) => { for (const o of lijst) o.castShadow = false; try { doe(); } finally { for (const o of lijst) o.castShadow = true; } };
  const erop = doe => { const wis = ren.clear; ren.clear = () => {}; try { doe(); } finally { ren.clear = wis; } };   // bovenop de vorige laag: niet eerst leegmaken
  function maakBewaard() { const m = zon.shadow.map, d = m.depthTexture; bewaard?.dispose(); bewaard = new THREE.WebGLRenderTarget(m.width, m.height, { format: THREE.RedFormat }); /* enkel de diepte telt: het kleurvlak mag zo klein mogelijk */ const t = bewaard.depthTexture = new THREE.DepthTexture(m.width, m.height, d.type); t.format = d.format; t.compareFunction = d.compareFunction; t.minFilter = d.minFilter; t.magFilter = d.magFilter; ren.initRenderTarget(bewaard); }
  kaart.render = function (lichten, scene, cam) {
    if (!kaart.enabled || (!kaart.autoUpdate && !kaart.needsUpdate) || !lichten.length) return;
    const heel = () => teken.call(kaart, lichten, scene, cam); if (scene !== sc || lichten.length !== 1 || lichten[0] !== zon || !T.aan) { geldig = false; return heel(); }
    beurt++; tel.beurten++; const vast = [], los = []; let anders = false, wacht = 0;
    loop(sc, o => { const s = beweegt(o) ? null : merk(o); let q = ER.get(o); if (!q) ER.set(o, q = { s, n: 0, vast: false }); q.b = beurt;
      if (s === null || s !== q.s) { q.s = s; q.n = 0; if (q.vast) { q.vast = false; anders = true; } } else { q.n++; if (!q.vast && q.n >= WACHT) wacht++; }
      (q.vast ? vast : los).push(o); });
    for (const [o, q] of ER) if (q.b !== beurt) { if (q.vast) anders = true; ER.delete(o); }
    if (!zon.shadow.map) { tel.vol++; return heel(); }
    const l = lichtstand(); if (l !== licht0 || bewaard?.width !== zon.shadow.map.width) { licht0 = l; geldig = false; tel.vol++; }   // de zon of het vak verschoof: ook de bewaarde kaart opnieuw
    if (!geldig || anders || wacht) { tel.nieuw++; if (!bewaard || bewaard.width !== zon.shadow.map.width) maakBewaard();
      const rust = vast.length ? RUST : 1; for (let i = los.length; i--;) { const q = ER.get(los[i]); if (q.s !== null && q.n >= rust) { q.vast = true; vast.push(los[i]); los.splice(i, 1); } }
      zonder(los, heel); ren.copyTextureToTexture(zon.shadow.map.depthTexture, bewaard.depthTexture); geldig = true;
    } else ren.copyTextureToTexture(bewaard.depthTexture, zon.shadow.map.depthTexture);
    tel.vast = vast.length; tel.los = los.length; kaart.needsUpdate = true; erop(() => zonder(vast, heel));
  };
  const T = { aan: true, tel, vergeet() { geldig = false; } }; return T;
}
