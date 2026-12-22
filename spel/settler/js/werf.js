/* Kasteelbouwer – de bouwplaatsen in beeld. Elke dag tekent dit de projecten uit bouw.js opnieuw:
   uitzetten (paaltjes met een touw), aanvoer (hopen materiaal op de werf), bouwen (lagen die stijgen, steigers),
   klaar (het werk blijft staan; de wereld tekent het niet zelf). Alles in code getekend. */
import * as THREE from 'three';

const KLEUR = { raapsteen: '#b9ad97', steen: '#d8cfbd', hout: '#7a5a3a', takken: '#8a6a44', zand: '#d9c48f', leem: '#b07450', kalk: '#f2efe6', riet: '#c2ad6e' };
const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
const M = { paal: mat('#6b4f35'), touw: new THREE.LineBasicMaterial({ color: '#f0e2c0' }), steiger: mat('#8b6a48'), dak: mat('#a65a3c'), pleister: mat('#f1ece0'), riet: mat('#b89a5c'), mortel: mat('#e6dfd0'), aarde: mat('#7a5a3e'), blad: mat('#5d7a3a'), vlecht: new THREE.MeshLambertMaterial({ color: '#8a6a44', side: THREE.DoubleSide }), leem: new THREE.MeshLambertMaterial({ color: '#c49a70', side: THREE.DoubleSide }) };
const WAND = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true), KEGEL = new THREE.ConeGeometry(1, 1, 10);
const SPOOK = new THREE.MeshBasicMaterial({ color: '#bff3ec', transparent: true, opacity: .42, depthWrite: false });
const MATM = Object.fromEntries(Object.entries(KLEUR).map(([k, c]) => [k, mat(c)]));
const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(.5, .5, 1, 7);

// een eenvoudige toevalsreeks per project, zodat stenen niet verspringen tussen twee dagen
const rnd = seed => { let a = seed >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

export function maakWerf(B, opt = {}) {
  const groep = new THREE.Group(); groep.name = 'werven'; B.scene.add(groep);
  const steenM = mat(opt.steen || '#cfc5b0'), steenD = mat(opt.steenDonker || '#a99f8c');
  const per = new Map();      // project-id → Group
  const xyz = i => new THREE.Vector3(...B.celXYZ(i));
  const grondY = (x, z, y) => B.hoogteOp ? B.hoogteOp(x, z) : y;   // echte terreinhoogte op dat punt (wereld-API), anders celmidden

  function blok(g, geo, m, p, s, ry = 0) { const o = new THREE.Mesh(geo, m); o.position.copy(p); o.scale.set(...s); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; g.add(o); return o; }

  // een droge muur langs een reeks punten, tot hoogte h (in lagen van ~.32 m)
  function muur(g, pts, lagen, R, dik = .55, m = steenM) {
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], b = pts[k + 1], d = b.clone().sub(a), L = Math.hypot(d.x, d.z), ry = -Math.atan2(d.z, d.x);
      const n = Math.max(1, Math.round(L / .7));
      for (let l = 0; l < lagen; l++) for (let j = 0; j < n; j++) {
        const f = (j + .5 + (l % 2) * .4) / n; if (f > 1) continue;
        const p = a.clone().lerp(b, f); p.y = (B.hoogteOp ? grondY(p.x, p.z) - .05 : Math.min(a.y, b.y) + (a.y + (b.y - a.y) * f - Math.min(a.y, b.y)) * .6) + .16 + l * .32;
        blok(g, BOX, R() < .2 ? steenD : m, p, [L / n * (.8 + R() * .25), .3, dik * (.85 + R() * .3)], ry + (R() - .5) * .15);
      }
    }
  }
  function ring(g, c, r, lagen, R, m = steenM) {
    for (let l = 0; l < lagen; l++) for (let j = 0; j < 10; j++) {
      const a = (j + (l % 2) * .5) / 10 * Math.PI * 2, p = c.clone().add(new THREE.Vector3(Math.cos(a) * r, .14 + l * .26, Math.sin(a) * r));
      blok(g, BOX, R() < .2 ? steenD : m, p, [.55, .25, .4], -a + Math.PI / 2);
    }
  }
  // een rechthoekig gebouw: muren tot een deel van de hoogte; klaar = dak
  function gebouw(g, c, bx, bz, hMax, f, klaar, R, dak = 'plat', wit = false) {
    const h = Math.max(.2, hMax * f), m = wit && klaar ? M.pleister : steenM;
    const hoeken = [[-bx, -bz], [bx, -bz], [bx, bz], [-bx, bz], [-bx, -bz]].map(([x, z]) => c.clone().add(new THREE.Vector3(x, 0, z)));
    for (let k = 0; k < 4; k++) { const a = hoeken[k], b = hoeken[k + 1], mid = a.clone().lerp(b, .5), L = a.distanceTo(b); mid.y = c.y + h / 2; blok(g, BOX, m, mid, k % 2 ? [.5, h, L + .5] : [L + .5, h, .5]); }
    if (klaar) {
      if (dak === 'plat') blok(g, BOX, m, c.clone().add(new THREE.Vector3(0, h + .1, 0)), [bx * 2 + .7, .25, bz * 2 + .7]);
      else { const r = new THREE.Mesh(new THREE.CylinderGeometry(.01, Math.hypot(bx, 1) * 1.15, 1.6, 4, 1), M.dak); r.scale.set(1, 1, (bz + .4) / (bx + .4)); r.rotation.y = Math.PI / 4; r.position.copy(c).add(new THREE.Vector3(0, h + .8, 0)); r.castShadow = true; g.add(r); }
    } else if (f > .05) steigers(g, c, bx + .6, bz + .6, h + .6);
  }
  function steigers(g, c, bx, bz, h) {
    for (const [x, z] of [[-bx, -bz], [bx, -bz], [bx, bz], [-bx, bz]]) blok(g, CYL, M.steiger, c.clone().add(new THREE.Vector3(x, h / 2, z)), [.12, h, .12]);
    for (const z of [-bz, bz]) blok(g, BOX, M.steiger, c.clone().add(new THREE.Vector3(0, h * .7, z)), [bx * 2, .08, .1]);
  }
  function paaltjes(g, cellen) {
    const pts = cellen.map(xyz);
    for (const p of pts) blok(g, CYL, M.paal, p.clone().add(new THREE.Vector3(0, .35, 0)), [.08, .7, .08]);
    if (pts.length > 1) { const geo = new THREE.BufferGeometry().setFromPoints(pts.map(p => p.clone().add(new THREE.Vector3(0, .6, 0)))); g.add(new THREE.Line(geo, M.touw)); }
  }
  // hopen materiaal naast de werf: hoe meer er is aangevoerd, hoe hoger
  function hopen(g, pr, R) {
    const w = xyz(pr.werf); let k = 0;
    for (const [m, nodig] of Object.entries(pr.nodig)) {
      const deel = nodig ? Math.min(1, (pr.aanwezig[m] || 0) / nodig) * (1 - pr.gedaan / pr.arbeid) : 0, n = Math.round(deel * 9);
      const a = 1.2 + k * 1.3, base = w.clone().add(new THREE.Vector3(Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6)); k++;
      for (let j = 0; j < n; j++) {
        const p = base.clone().add(new THREE.Vector3((R() - .5) * .9, .12 + Math.floor(j / 4) * .22, (R() - .5) * .9));
        if (m === 'hout' || m === 'takken') { const o = blok(g, CYL, MATM[m], p, [m === 'hout' ? .18 : .07, 1.3, m === 'hout' ? .18 : .07]); o.rotation.z = Math.PI / 2; o.rotation.y = R() * .4; }
        else blok(g, BOX, MATM[m] || steenM, p, [.4, .2, .35], R() * 3);
      }
    }
  }

  function teken(pr, s) {
    const R = rnd(pr.id * 7919 + 13), g = new THREE.Group(), f = pr.lagen ? pr.laag / pr.lagen : 0, klaar = pr.fase === 'klaar';
    const c = xyz(pr.werf);
    if (!klaar && pr.fase !== 'bouwen') paaltjes(g, pr.cellen);
    if (!klaar) hopen(g, pr, R);
    const L = pr.laag;
    switch (pr.soort) {
      case 'veldmuur': case 'terras': if (L) muur(g, pr.cellen.map(xyz), Math.max(1, Math.round(L * (pr.soort === 'terras' ? .8 : 1))), R); break;
      case 'weg': if (L) { for (const i of pr.cellen) { const p = xyz(i); for (let j = 0; j < (L >= 2 ? 7 : 3); j++) blok(g, BOX, j % 3 ? steenM : steenD, p.clone().add(new THREE.Vector3((R() - .5) * 2.2, .05, (R() - .5) * 2.2)), [.6, .1, .5], R() * 3); } } break;
      case 'omheining': if (L) { const pts = pr.cellen.map(xyz); for (let k = 0; k < pts.length; k++) { { const q = pts[k].clone(); q.y = grondY(q.x, q.z, q.y) + .5; blok(g, CYL, M.paal, q, [.1, 1.1, .1]); } if (k && L >= 2) for (let l = 0; l < L; l++) { const a = pts[k - 1], b = pts[k], d = b.clone().sub(a), mid = a.clone().lerp(b, .5); mid.y = grondY(mid.x, mid.z, (a.y + b.y) / 2) + .3 + l * .28; blok(g, BOX, MATM.takken, mid, [Math.hypot(d.x, d.z), .12, .1], -Math.atan2(d.z, d.x)); } } } break;
      case 'put': if (L) ring(g, c, .95, Math.min(L, 4), R); if (klaar) { for (const x of [-1.1, 1.1]) blok(g, CYL, M.paal, c.clone().add(new THREE.Vector3(x, 1.3, 0)), [.12, 1.7, .12]); blok(g, CYL, M.paal, c.clone().add(new THREE.Vector3(0, 2.1, 0)), [.1, 2.4, .1]).rotation.z = Math.PI / 2; blok(g, BOX, M.dak, c.clone().add(new THREE.Vector3(0, 2.35, 0)), [2.6, .1, 1.1]); } break;
      case 'stortbak': if (f > 0) gebouw(g, c, 1.4, 1, 1.1, f, klaar, R, 'plat', !!s.ambacht.pleisteraar || klaar); break;
      case 'graanschuur': gebouw(g, c, 2, 1.5, 2.8, f, klaar, R, 'dak'); break;
      case 'akker': case 'tuin': { // vlak per vlak: eerst stenen rapen, dan omspitten (voren)
        if (klaar) break; const n = Math.ceil(pr.cellen.length * Math.min(1, pr.gedaan / pr.arbeid));
        for (let k = 0; k < n; k++) { const p = xyz(pr.cellen[k]); for (let v = -1; v <= 1; v++) blok(g, BOX, M.aarde, p.clone().add(new THREE.Vector3(0, .04, v * .9)), [2.6, .08, .45], .5);
          if (pr.soort === 'tuin') blok(g, BOX, steenM, p.clone().add(new THREE.Vector3(1.4, .15, 0)), [.4, .3, 2.6]); }
        break; }
      case 'boomgaard': { // vlak per vlak: plantgaten, dan een stek met een steunpaal ernaast
        if (klaar) break; const n = Math.ceil(pr.cellen.length * Math.min(1, pr.gedaan / pr.arbeid));
        for (let k = 0; k < pr.cellen.length; k++) { const p = xyz(pr.cellen[k]); for (const [dx, dz] of [[-.9, -.6], [.9, .6]]) { const q = p.clone().add(new THREE.Vector3(dx, 0, dz)); q.y = grondY(q.x, q.z, p.y);
          blok(g, CYL, M.aarde, q.clone().add(new THREE.Vector3(0, .03, 0)), [.7, .06, .7]);
          if (k < n) { blok(g, CYL, M.paal, q.clone().add(new THREE.Vector3(.18, .55, 0)), [.05, 1.1, .05]); blok(g, CYL, M.blad || M.paal, q.clone().add(new THREE.Vector3(0, .45, 0)), [.22, .7, .22]); } } }
        break; }
      case 'weide': { // palen en takken rond de vlakken
        const n = klaar ? pr.cellen.length : Math.ceil(pr.cellen.length * Math.min(1, pr.gedaan / pr.arbeid)), cel = new Set(pr.cellen.slice(0, n));
        for (const i of cel) { const p = xyz(i); for (const j of B.W.nb[i]) { if (cel.has(j)) continue; const q = xyz(j), m = p.clone().lerp(q, .5), d = q.clone().sub(p), ry = -Math.atan2(d.z, d.x) + Math.PI / 2; m.y = grondY(m.x, m.z, p.y); blok(g, CYL, M.paal, m.clone().add(new THREE.Vector3(0, .45, 0)), [.08, .9, .08]); blok(g, BOX, M.vlecht, m.clone().add(new THREE.Vector3(0, .55, 0)), [1.7, .07, .06], ry); } }
        break; }
      case 'houthakker': { // een stronk met bijl, een stapel blokken, takkenbossen
        blok(g, CYL, M.paal, c.clone().add(new THREE.Vector3(.6, .25, .3)), [.7, .5, .7]);
        if (L || klaar) for (let k = 0; k < (klaar ? 6 : 3); k++) { const o = blok(g, CYL, MATM.hout, c.clone().add(new THREE.Vector3(-.8, .18 + Math.floor(k / 3) * .3, -.6 + (k % 3) * .32)), [.28, 1.4, .28]); o.rotation.z = Math.PI / 2; }
        if (klaar) for (let k = 0; k < 3; k++) { const o = blok(g, CYL, MATM.takken, c.clone().add(new THREE.Vector3(.2 + k * .5, .15, -1.1)), [.45, 1.2, .45]); o.rotation.x = Math.PI / 2; }
        break; }
      case 'leemput': { // een kuil met een rand van uitgegraven aarde en een mand
        const kuil = blok(g, CYL, M.leem, c.clone().add(new THREE.Vector3(0, .02, 0)), [1.8 * (klaar ? 1 : .6), .06, 1.8 * (klaar ? 1 : .6)]);
        for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; blok(g, BOX, M.aarde, c.clone().add(new THREE.Vector3(Math.cos(a) * 1.25, .12, Math.sin(a) * 1.25)), [.6, .22, .45], -a); }
        if (klaar) blok(g, CYL, MATM.takken, c.clone().add(new THREE.Vector3(1.6, .2, .5)), [.5, .4, .5]);
        break; }
      case 'raapplaats': { // een hoop geraapte stenen en een slee
        const n = klaar ? 14 : 5; for (let k = 0; k < n; k++) blok(g, BOX, k % 3 ? steenM : steenD, c.clone().add(new THREE.Vector3((R() - .5) * 1.4, .12 + Math.floor(k / 6) * .2, (R() - .5) * 1.4)), [.4, .22, .34], R() * 3);
        break; }
      case 'plein': { // een organisch plein rond de dorpsboom: plaveisel vlak per vlak, zitstenen langs de rand (de dorpsboom staat er al)
        const fr = klaar ? 1 : Math.min(1, pr.gedaan / pr.arbeid), cel = pr.cellen.slice(1), zet = new Set(pr.cellen), nb = B.W?.nb;
        const tot = Math.round(cel.length * fr);
        cel.slice(0, tot).forEach((i, k) => { const p = xyz(i); for (let j = 0; j < 5; j++) { const x = p.x + (R() - .5) * 2.6, z = p.z + (R() - .5) * 2.6; blok(g, BOX, (k + j) % 3 ? steenM : steenD, new THREE.Vector3(x, grondY(x, z, p.y) + .03, z), [.9 + R() * .5, .07, .7 + R() * .4], R() * 3); }
          if (klaar && nb && nb[i].some(j => !zet.has(j)) && k % 3 === 0) { const x = p.x + (R() - .5), z = p.z + (R() - .5); blok(g, BOX, steenD, new THREE.Vector3(x, grondY(x, z, p.y) + .22, z), [1.6, .42, .5], R() * 3); } });
        break; }
      case 'hut': { // palen in een ring, dan vlechtwerk, dan leem, dan een rieten kegeldak
        const r = 1.15, f2 = klaar ? 1 : Math.min(1, pr.gedaan / pr.arbeid);
        if (f2 > 0 || pr.fase === 'bouwen') for (let j = 0; j < 9; j++) { const a = j / 9 * Math.PI * 2; if (!klaar && j / 9 > f2 * 3) break; blok(g, CYL, M.paal, c.clone().add(new THREE.Vector3(Math.cos(a) * r, .85, Math.sin(a) * r)), [.1, 1.7, .1]); }
        if (f2 > .33) { const h = klaar ? 1.45 : Math.min(1.45, (f2 - .33) / .34 * 1.45), o = blok(g, WAND, f2 > .67 ? M.leem : M.vlecht, c.clone().add(new THREE.Vector3(0, h / 2, 0)), [r, h, r]); }
        if (klaar) { const d = blok(g, KEGEL, M.riet, c.clone().add(new THREE.Vector3(0, 1.45 + .8, 0)), [1.75, 1.6, 1.75]); }
        else if (f2 > .8) for (let j = 0; j < 6; j++) { const a = j / 6 * Math.PI * 2, o = blok(g, CYL, M.paal, c.clone().add(new THREE.Vector3(Math.cos(a) * .6, 2.05, Math.sin(a) * .6)), [.06, 1.5, .06]); o.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); }
        break; }
      case 'huis': gebouw(g, c, 1.5, 1.4, 2.6, f, klaar, R, 'plat'); break;
      case 'kalkoven': if (L) { const h = 2.4 * f, o = blok(g, CYL, steenM, c.clone().add(new THREE.Vector3(0, h / 2, 0)), [2.8, h, 2.8]); if (!klaar) steigers(g, c, 1.8, 1.8, h + .5); } break;
      case 'kapel': gebouw(g, c, 2, 3, 4, f, klaar, R, 'dak', true); break;
      default: if (L) gebouw(g, c, 1.4, 1.4, 2.4, f, klaar, R);
    }
    return g;
  }

  function update(s, skip = null) {
    for (const id of [...per.keys()]) if (!s.projecten.some(p => p.id === id)) weg(id);
    for (const pr of s.projecten) {
      if (skip?.has(pr.molen === 'wind' ? 'windmolen' : pr.soort)) { if (per.has(pr.id)) weg(pr.id); continue; }
      const sleutel = `${pr.fase}|${pr.laag}|${Object.values(pr.aanwezig).map(v => Math.round(v * 2)).join(',')}`;
      const oud = per.get(pr.id); if (oud && oud.userData.sleutel === sleutel) continue;
      if (oud) { groep.remove(oud); oud.traverse(o => { if (o.isLine) o.geometry.dispose(); }); }
      if (pr.verborgen) continue;
      const g = teken(pr, s); g.userData.sleutel = sleutel; per.set(pr.id, g); groep.add(g);
    }
  }
  // de voorvertoning: hetzelfde regelwerk als het afgewerkte bouwwerk, doorzichtig getekend
  let spookG = null;
  function spook(soort, cellen, lagen = 6) {
    if (spookG) { groep.remove(spookG); spookG = null; } if (!soort || !cellen?.length) return;
    const pr = { id: 1, soort, cellen, werf: cellen[Math.floor(cellen.length / 2)], fase: 'klaar', laag: lagen, lagen, gedaan: 1, arbeid: 1, nodig: {}, aanwezig: {} };
    spookG = teken(pr, { ambacht: {} }); spookG.traverse(o => { if (o.isMesh) { o.material = SPOOK; o.castShadow = false; o.renderOrder = 4; } });
    groep.add(spookG);
  }
  function weg(id) { const o = per.get(id); if (o) groep.remove(o); per.delete(id); }
  return { groep, update, weg, spook };
}
