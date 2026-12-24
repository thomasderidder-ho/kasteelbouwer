/* Jaar 1: alle shaders (de kleine programma's waarmee de grafische kaart een stof tekent) vertalen vóór ze nodig zijn.
   Gebeurt dat pas bij het eerste gebruik, dan staat het beeld stil: op de Mac gemiddeld 0,2 s per shader (meting 23 december: 23 stuks in 5,3 s).
   warm(...groepen) neemt alles wat in die groepen zit, ook wat verborgen is, met de shader voor de schaduw erbij, en wacht zonder de pagina te blokkeren. */
import * as THREE from 'three';
const KANT = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide };
export function maakVooraf(KERN) {
  const { ren, sc, cam, beeld } = KERN, gedaan = new Set(), diep = {};
  /* dezelfde shader als three.js in de schaduwpas kiest: de eigen dieptestof van het ding of de gewone, met de kant omgekeerd en met de gaten van het doorzichtige beeld */
  const zoals = (q, m) => { q.side = m.shadowSide ?? KANT[m.side]; q.alphaMap = m.alphaMap ?? null; q.alphaTest = m.alphaTest; q.map = m.map ?? null; return q; };
  const schaduwstof = (o, m) => o.customDepthMaterial ? zoals(o.customDepthMaterial, m) : diep[[m.side, m.shadowSide, m.alphaTest > 0, !!m.map, !!m.alphaMap]] ??= zoals(new THREE.MeshDepthMaterial(), m);
  /* de shader hangt ook af van wat er in het net zit: een net dat nog leeg is, krijgt hier plaats en normaal, zoals het er later uitziet */
  const net = (...namen) => { const g = new THREE.BufferGeometry(); for (const n of namen) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(9), 3)); return g; }, vlak = net('position', 'normal'), lijn = net('position');
  const doos = new THREE.Group(); const vertaal = (o, m) => { const t = Object.create(o); t.material = m; t.children = []; if (!o.geometry?.attributes.position) t.geometry = o.isLine ? lijn : vlak; doos.children = [t]; ren.compile(doos, cam, sc); };
  async function warm(...groepen) {
    let n = 0; const oud = ren.getRenderTarget(); ren.setRenderTarget(beeld.doel);
    try { for (const g of groepen) g.traverse(o => { if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return; for (const m of [].concat(o.material || [])) {
      const s = [m.uuid, m.version, o.isInstancedMesh, o.isBatchedMesh, o.castShadow, o.receiveShadow, !!o.instanceColor, o.customDepthMaterial?.uuid].join(); if (gedaan.has(s)) continue; gedaan.add(s); n++; vertaal(o, m); if ((o.castShadow || o.isInstancedMesh && m.alphaTest > 0) && !o.isSprite) vertaal(o, schaduwstof(o, m)); } }); } finally { doos.children = []; ren.setRenderTarget(oud); }
    /* wachten tot de grafische kaart klaar is; vooraan in beeld loopt alles intussen door */
    for (let k = 0; k < 3000 && n; k++) { if (ren.info.programs.every(p => p.isReady())) break; await new Promise(r => setTimeout(r, 10)); }
    return n;
  }
  return { warm };
}
