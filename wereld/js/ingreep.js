/* Kasteelbouwer – ingrepen in het landschap (spoor 1, voor het spel van spoor 2): wat de bewoners wegnemen in plaats van bijbouwen.
   Alles volgt uit regels en een voortgang, geen vaste animaties.
     api.ingreep.vel(boom, { richting, hakken })  → { fase, klaar: Promise, snoei(), weg(), stronkWeg() }
        boom: een element van W.trees, zijn index, of { x, z } (de dichtste echte boom). richting in radialen (standaard bergaf).
        hakken: seconden bijlslagen voor hij valt (standaard 3). De boom valt als een staaf om zijn voet (versnelt), de kruin slaat neer,
        veert even op en zakt wat in; blad en stof vliegen op. Er blijft een stronk staan. snoei() = takken eraf: een kale stam en een takkenhoop;
        weg() = stam en takken weggedragen (de stronk blijft); stronkWeg() = ook de stronk weg. De boom verdwijnt uit W.trees zodra hij valt.
     api.ingreep.hak(id, cellen, { voortgang, diepte })  steen hakken: de cellen worden groeve; van boven naar beneden wordt bank na bank
        weggehakt tot een vlakke vloer 'diepte' niveaus (1,2 m) onder de laagste cel (standaard 2). In een helling blijft zo een steile wand
        achter. Naast de groeve groeit een stapel gekapte blokken; op de bodem ligt gruis.
     api.ingreep.effen(id, cellen, { voortgang, niveau })  plaatselijk effenen (bv. voor een huis): wat hoger ligt wordt afgegraven, wat lager
        ligt opgehoogd, tot alle cellen op 'niveau' liggen (standaard het middelste niveau). Tijdens het werk ligt er een hoop losse grond;
        bij voortgang 1 is de plek vlak (W.leveled) en tekent het terrein zelf een keerrand waar het hoogteverschil groot is.
     api.ingreep.graaf(id, cellen, { voortgang, water })  irrigatiegracht langs een rij cellen (in volgorde, de eerste is de inlaat): een geul
        met de uitgegraven grond als wal aan beide kanten, het front schuift op met de voortgang; water: true (bij voortgang 1) laat het
        water er traag in lopen. grachtWeg(id) haalt hem weg. Wat de gracht oplevert (vocht voor de akkers) beslist de sim.
     api.ingreep.klaar(id) vergeet de werfresten (blokken, gruis, grondhoop) van een groeve of effening; het terrein blijft zoals het is.
     api.ingreep.puin(id, voortgang)  het puin voor de poort van het vervallen kasteel ruimen (0 = alles ligt er, 1 = poort vrij); ook api.puin.
     api.ingreep.ruineAf(cel, v)  stenen uit een kleine ruïne halen (0..1): muren brokkelen af, het puin slinkt; ook api.ruineAf.
     api.ingreep.bomenBij(cel, ringen) → de echte bomen (geen struiken) binnen zoveel ringen, om te kiezen wat geveld wordt.
     api.ingreep.jaar(j)  trage verwering: zie onderaan ('trage verwering'). */
import { K, T, LEVEL } from './world.js';
import { figuur, maakFiguren } from './figuur.js';
export function maakIngrepen({ THREE, V, wereld, scene, herbouwCellen, bomen, geluid, camera, props = () => [], meld = () => {} }) {
  const C = s => new THREE.Color(s), { M, PAL } = V;
  const groep = new THREE.Group(); groep.name = 'ingrepen'; scene.add(groep);
  const W = () => wereld.W, terr = () => wereld.terr;
  // eigen werkvolk: houthakkers, zagers, dragers en wie struiken uittrekt. Elke taak tekent zijn mensen in figs(F, t).
  const FIG = maakFiguren({ max: 60 }); groep.add(FIG.group); FIG.begin(); FIG.eind(); FIG.group.visible = false; const taken = []; let KLOK = 0, figsAan = false;
  const mens = (rol, id) => figuur({ rol }, id);
  const gy = (x, z) => V.terrainY(W(), terr(), x, z);
  const hh = k => ((Math.imul((k | 0) + 1, 2654435761) >>> 0) % 10000) / 10000;
  const mat = V.patch(new THREE.MeshLambertMaterial({ vertexColors: true }), {});
  const KLEIN = new Set(['struik', 'kussen', 'wijnrank', 'tijm', 'asfodel', 'kapper', 'brem', 'riet', 'mastiek', 'ferula', 'mirte', 'wegedoorn'].map(n => T[n]));
  const klank = (naam, x, z, v = .6) => { const a = geluid(); if (!a || !a.werk) return; const d = Math.hypot(camera.position.x - x, camera.position.y - gy(x, z), camera.position.z - z); a.werk(naam, v * Math.min(1, 30 / (d + 10))); };

  /* ---------- deeltjes: blad, schors en stof ---------- */
  const NP = 400, pg = new THREE.BoxGeometry(.09, .03, .09), pm = new THREE.MeshLambertMaterial({ vertexColors: false }), dl = new THREE.InstancedMesh(pg, pm, NP);
  dl.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NP * 3), 3); dl.count = 0; dl.frustumCulled = false; groep.add(dl);
  const sg = new THREE.IcosahedronGeometry(1, 1), sm = new THREE.MeshBasicMaterial({ color: C('#cfc2a8'), transparent: true, opacity: .22, depthWrite: false });
  const deel = [], wolk = [];
  function strooi(x, y, z, n, kleuren, kracht = 2.5) {
    for (let k = 0; k < n && deel.length < NP; k++) deel.push({ p: [x + (Math.random() - .5) * 2, y + Math.random() * 1.5, z + (Math.random() - .5) * 2], v: [(Math.random() - .5) * kracht, Math.random() * kracht, (Math.random() - .5) * kracht], r: Math.random() * 6, w: (Math.random() - .5) * 8, t: 0, life: 1.6 + Math.random() * 2, c: kleuren[k % kleuren.length], drijf: kleuren === BLAD });
  }
  function stof(x, y, z, n = 6, s = 1) { for (let k = 0; k < n; k++) { const m = new THREE.Mesh(sg, sm.clone()); m.position.set(x + (Math.random() - .5) * 3 * s, y + .3, z + (Math.random() - .5) * 3 * s); m.scale.setScalar(.4 * s); groep.add(m); wolk.push({ m, t: 0, life: 2.2 + Math.random(), g: (.8 + Math.random()) * s, vy: .25 + Math.random() * .3 }); } }
  const BLAD = [C('#5d7040'), C('#6f8048'), C('#4e6236'), C('#8a7a44')], SCHORS = [C('#6b5038'), C('#8a6a48'), C('#d9c49a')], GRUIS = [C('#cfc6b4'), C('#bdb3a0'), C('#e2dccd')], AARDE = [C('#8a6e50'), C('#9c7c58'), C('#7a5e44')];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), vv = new THREE.Vector3(), sc = new THREE.Vector3();
  function deeltjes(dt) {
    for (let k = deel.length - 1; k >= 0; k--) { const d = deel[k]; d.t += dt; if (d.t > d.life) { deel.splice(k, 1); continue; }
      const drag = d.drijf ? 2.2 : .3; d.v[0] -= d.v[0] * drag * dt; d.v[2] -= d.v[2] * drag * dt; d.v[1] -= (d.drijf ? 2.5 : 9.8) * dt; if (d.drijf && d.v[1] < -.8) d.v[1] = -.8;
      d.p[0] += d.v[0] * dt; d.p[1] += d.v[1] * dt; d.p[2] += d.v[2] * dt; const g = gy(d.p[0], d.p[2]) + .02; if (d.p[1] < g) { d.p[1] = g; d.v = [0, 0, 0]; d.w = 0; } d.r += d.w * dt; }
    dl.count = deel.length;
    deel.forEach((d, k) => { e.set(d.r, d.r * .7, 0); q.setFromEuler(e); const f = Math.min(1, (d.life - d.t) / .5); m4.compose(vv.set(...d.p), q, sc.set(f, f, f)); dl.setMatrixAt(k, m4); dl.setColorAt(k, d.c); });
    dl.instanceMatrix.needsUpdate = true; if (dl.instanceColor) dl.instanceColor.needsUpdate = true;
    for (let k = wolk.length - 1; k >= 0; k--) { const o = wolk[k]; o.t += dt; const u = o.t / o.life; if (u >= 1) { groep.remove(o.m); o.m.material.dispose(); wolk.splice(k, 1); continue; }
      o.m.scale.setScalar(o.g * (.5 + u * 2.2)); o.m.position.y += o.vy * dt; o.m.material.opacity = .2 * (1 - u) * Math.min(1, u * 6); }
  }

  /* ---------- bomen vellen ---------- */
  const vallend = [];
  function zoekBoom(b) {
    const w = W(); if (b == null) return null;
    if (typeof b === 'number') return w.trees[b] || null;
    if (w.trees.includes(b)) return b;
    let best = null, bd = 1e9; for (const t of w.trees) { if (KLEIN.has(t.type)) continue; const d = (t.x - b.x) ** 2 + (t.z - b.z) ** 2; if (d < bd) { bd = d; best = t; } }
    return bd < 36 ? best : null;
  }
  function bomenBij(cel, ringen = 3) {
    const w = W(), x = w.cx(cel), z = w.cz(cel), r = (ringen + .5) * 3;
    return w.trees.filter(t => !KLEIN.has(t.type) && Math.hypot(t.x - x, t.z - z) <= r);
  }
  function vel(b, opt = {}) {
    const w = W(), T = bomen(), t = zoekBoom(b); if (!t || !T || !T.boom) return null;
    const info = T.boom(t); if (!info) return null;
    const pos = new THREE.Vector3(), rot = new THREE.Quaternion(), schaal = new THREE.Vector3(); info.m.decompose(pos, rot, schaal);
    // richting: bergaf, of zoals gevraagd
    let dir = opt.richting;
    if (dir == null) { const a = gy(t.x + 2, t.z) - gy(t.x - 2, t.z), c = gy(t.x, t.z + 2) - gy(t.x, t.z - 2); dir = Math.hypot(a, c) > .05 ? Math.atan2(-c, -a) : hh(t.x * 7 + t.z) * 6.28; }
    const g = info.geo.clone(); g.setAttribute('igr', new THREE.InstancedBufferAttribute(new Float32Array([0, 99]), 2));
    g.computeBoundingBox(); const L = Math.max(1.5, g.boundingBox.max.y * schaal.y);
    const boom = new THREE.InstancedMesh(g, info.mat, 1); boom.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(info.col), 3);
    boom.setMatrixAt(0, new THREE.Matrix4().compose(new THREE.Vector3(), rot, schaal)); boom.castShadow = true; boom.frustumCulled = false;
    const kantel = new THREE.Group(); kantel.add(boom);
    const voet = new THREE.Group(); voet.position.copy(pos); voet.rotation.y = -dir; voet.add(kantel); groep.add(voet);
    // de stronk: een korte stomp met een licht snijvlak
    const r0 = Math.max(.1, .13 * schaal.x * (t.old ? 1.4 : 1)), stronk = maakStronk(pos.x, pos.y, pos.z, r0, JAAR).m; vers(w.cx ? V.heightAt(w, terr(), pos.x, pos.z).i : -1, .5);
    T.verberg(t); const i = w.trees.indexOf(t); if (i >= 0) w.trees.splice(i, 1); meld('vel', t);
    // waar de kruin neerkomt: de grond iets verder in de valrichting kan hoger of lager liggen
    const dx = Math.cos(dir), dz = Math.sin(dir), yv = gy(pos.x + dx * L * .7, pos.z + dz * L * .7);
    const eind = Math.max(1.25, Math.min(1.85, Math.PI / 2 + Math.atan2(pos.y - yv, L * .7)));
    let klaar; const pr = new Promise(r => { klaar = r; });
    const o = { t, voet, kantel, boom, stronk, L, dir, eind, th: 0, om: 0, fase: 'hakken', tijd: 0, hakken: opt.hakken ?? 3, volgendeSlag: 0, zak: 0, klaar, r0, pos: pos.clone(), log: null };
    vallend.push(o);
    // de houthakkers: een of (bij een grote boom) twee man aan de kant tegenover de valrichting; als hij kraakt, stappen ze opzij en kijken
    const id0 = 70000 + Math.floor(hh(t.x * 31 + t.z) * 9000) * 4, nH = L > 6 ? 2 : 1, hakkers = Array.from({ length: nH }, (_, k) => ({ f: mens('houthakker', id0 + k), zij: k ? -1 : 1, d: 0 }));
    o.figs = (F, tt) => { if (o.fase !== 'hakken' && o.fase !== 'valt' && o.fase !== 'veert' && o.fase !== 'ligt') return; for (const hk of hakkers) {
      if (o.fase !== 'hakken') hk.d = Math.min(1, hk.d + .025); const wijk = hk.d, a = dir + Math.PI + hk.zij * (.9 + wijk * .6), r = .95 + wijk * 2.6, x = pos.x + Math.cos(a) * r, z = pos.z + Math.sin(a) * r;
      F.teken(hk.f, { x, y: gy(x, z), z, ang: wijk > 0 && wijk < 1 ? a : Math.atan2(pos.z - z, pos.x - x), t: tt + hk.zij, werk: o.fase === 'hakken' ? 'hakken' : wijk < 1 ? undefined : o.fase === 'ligt' ? 'praten' : 'wijzen', dist: wijk > 0 && wijk < 1 ? wijk * 3 : undefined }); } };
    taken.push(o);
    const h = { get fase() { return o.fase; }, klaar: pr, boom: t,
      snoei() { if (o.fase !== 'ligt') return false; voet.remove(kantel); boom.geometry.dispose();
        // de kale stam en een hoop takken ernaast
        const lg = new V.Geo(), len = L * .55, r = r0 * .9;
        lg.prism(Array.from({ length: 7 }, (_, k) => [Math.cos(k / 7 * 6.283) * r, Math.sin(k / 7 * 6.283) * r]), 0, len, C('#6b5038'), M.HOUT, [0, 99], { topCol: C('#d8c296') });
        const stam = new THREE.Mesh(lg.geometry(), mat); stam.castShadow = true; stam.rotation.z = -Math.PI / 2; stam.position.set(.3, r, 0);
        const hoop = new V.Geo(); for (let k = 0; k < 9; k++) { const a = hh(k * 13 + 1) * 6.28, ln = 1 + hh(k * 7) * 1.5, x0 = len * .6 + hh(k * 3) * 1.5, z0 = 1 + hh(k * 5) * .8;
          hoop.box(x0, z0, .05 + k * .04, .1 + k * .04, ln, .07, a, C('#7a5c40').multiplyScalar(.85 + hh(k) * .3), M.HOUT, [0, 99]); }
        for (let k = 0; k < 6; k++) hoop.box(len * .6 + 1 + hh(k * 11) * 1.2, 1.2 + hh(k * 17) * .6, .1, .35 + hh(k * 19) * .2, .5, .4, hh(k) * 3, C('#5d6e40').multiplyScalar(.8 + hh(k * 2) * .3), M.LOOF, [0, 99]);
        const hm = new THREE.Mesh(hoop.geometry(), mat); hm.castShadow = true;
        const lig = new THREE.Group(); lig.add(stam, hm); o.stam = stam; o.hoop = hm; o.len = len; o.rs = r; lig.position.copy(o.pos); lig.position.y = gy(o.pos.x, o.pos.z); lig.rotation.y = -o.dir; groep.add(lig); groep.remove(voet); o.log = lig; o.fase = 'stam';
        klank('stenen', o.pos.x, o.pos.z, .3); strooi(o.pos.x + dx * L * .5, o.pos.y, o.pos.z + dz * L * .5, 30, BLAD, 1.5); return true; },
      /* zaag({ naar: {x,z} | cel, helpers, zaagTijd }) → Promise (aantal stukken): de kale stam wordt in stukken gezaagd (twee man aan een
         trekzaag), dan tilt een ploeg elk stuk op de schouders, draagt het naar 'naar' en stapelt het daar; één persoon brengt intussen de
         takken naar een hoop ernaast. Een stuk vraagt h.hulp mensen (hoe dikker en langer de stam, hoe meer; 2 tot 8). Geeft het spel minder
         helpers dan nodig, dan wacht de ploeg bij de stam (fase 'wacht-hulp') tot h.helpers(n) er genoeg geeft. snoei() hoeft niet eerst.
         h.stapelWeg() haalt de houtstapel later weg (opgebruikt). */
      zaag(z = {}) { if (o.fase === 'ligt') h.snoei(); if (o.fase !== 'stam') return Promise.resolve(0); return zagen(o, z, h); },
      get hulp() { return hulpVoor(o); },
      helpers(n) { o.helpers = n; },
      weg() { if (o.log) { groep.remove(o.log); o.log.traverse(m => m.geometry?.dispose()); o.log = null; } else if (o.fase === 'ligt') { groep.remove(voet); boom.geometry.dispose(); } o.fase = 'stronk'; return true; },
      stronkWeg() { meld('rooi', t); h.weg(); groep.remove(stronk); stronk.geometry.dispose(); const sk = stronken.findIndex(x => x.m === stronk); if (sk >= 0) stronken.splice(sk, 1); o.fase = 'weg'; const k = vallend.indexOf(o); if (k >= 0) vallend.splice(k, 1); return true; } };
    return h;
  }
  function bomenUpdate(dt) {
    for (const o of vallend) {
      if (o.fase === 'hakken') { o.tijd += dt;
        if (o.tijd >= o.volgendeSlag) { o.volgendeSlag += .55 + Math.random() * .2; klank('bijl', o.pos.x, o.pos.z, .7); strooi(o.pos.x + Math.cos(o.dir) * .2, o.pos.y + .5, o.pos.z + Math.sin(o.dir) * .2, 4, SCHORS, 1.5); o.th = .012 * Math.min(1, o.tijd / o.hakken); }
        else o.th *= .9;
        if (o.tijd > o.hakken) { o.fase = 'valt'; o.th = .05; o.om = .14; klank('kraak', o.pos.x, o.pos.z, .8); } }
      else if (o.fase === 'valt' || o.fase === 'veert') {
        const k = 1.5 * 9.81 / o.L, ns = Math.max(1, Math.ceil(Math.min(dt, .25) * 120)), st = Math.min(dt, .25) / ns;
        for (let s = 0; s < ns; s++) { o.om += k * Math.sin(o.th) * st; o.th += o.om * st;
          if (o.th >= o.eind) { o.th = o.eind;
            if (o.fase === 'valt') { o.fase = 'veert'; o.om = -o.om * .16; klank('plof', o.pos.x, o.pos.z, 1); const cx = o.pos.x + Math.cos(o.dir) * o.L * .65, cz = o.pos.z + Math.sin(o.dir) * o.L * .65;
              strooi(cx, gy(cx, cz), cz, 70, BLAD, 3); stof(cx, gy(cx, cz), cz, 7, 1.2); }
            else if (Math.abs(o.om) < .25) { o.om = 0; o.fase = 'ligt'; o.klaar('ligt'); }
            else o.om = -o.om * .2; } }
      }
      if (o.fase === 'veert' || o.fase === 'ligt') o.zak = Math.min(1, o.zak + dt * 2.5);   // de kruin zakt in: takken breken en buigen
      if (o.kantel.parent) { o.kantel.rotation.z = -o.th; o.boom.scale.set(1 - .2 * o.zak, 1, 1 + .08 * o.zak); o.voet.position.y = o.pos.y - .12 * o.zak; }
    }
  }

  /* ---------- struiken uittrekken, stammen zagen en wegdragen, cellen ruimen ----------
     api.ingreep.trek(plant, { richting, duur, naar, weg, rol }) → { fase, klaar, weg() }
        een struik, kruid of jong boompje uittrekken: iemand hurkt erbij en rukt; de plant schudt, buigt mee en komt bij elke ruk wat meer los,
        dan scheurt hij uit de grond met zijn wortelkluit (aarde vliegt op, er blijft een kuiltje). Daarna draagt de trekker hem over de
        schouder weg (naar: {x,z} of een cel; weg: false laat hem liggen). fase: rukken → los → ligt → dragen → weg.
     h.zaag(...) bij een gevelde boom: zie vel(). Grote bomen vragen veel helpers (h.hulp).
     api.ingreep.ruim(cellen, { naar, helpers, stronken }) → { klaar }  alles wat op die cellen groeit: struiken uittrekken (twee mensen),
        bomen vellen, zagen en wegdragen, en tot slot gras en bloemen weg. stronken: true rooit ook de stronken.
     api.ingreep.propsWeg(cellen)  enkel gras, bloemen en losse steentjes op die cellen weghalen. */
  const getrokken = [], zaagwerk = [], AARDEC = C('#6e5640');
  const punt = n => n == null ? null : typeof n === 'number' ? { x: W().cx(n), z: W().cz(n) } : n;
  function zoekPlant(b) { const w = W(); if (b == null) return null; if (typeof b === 'number') return w.trees[b] || null; if (w.trees.includes(b)) return b;
    let best = null, bd = 1e9; for (const t of w.trees) { const d = (t.x - b.x) ** 2 + (t.z - b.z) ** 2; if (d < bd) { bd = d; best = t; } } return bd < 9 ? best : null; }
  function kuiltje(x, z, r) { const g = new V.Geo(), y = gy(x, z);
    g.prism(Array.from({ length: 7 }, (_, k) => [x + Math.cos(k / 7 * 6.283) * r * (.8 + hh(k * 3 + x) * .4), z + Math.sin(k / 7 * 6.283) * r * (.8 + hh(k * 5 + z) * .4)]), y - .05, y + .025, AARDEC.clone(), M.AARDE, [0, 99], {});
    const m = new THREE.Mesh(g.geometry(), mat); m.receiveShadow = true; groep.add(m); kuilen.push({ m, x, z, r }); return m; }
  const kuilen = [], stapels = [], propsCel = { get s() { const w = W(); return w.propsWeg || (w.propsWeg = new Set()); } };   // voor bewaren: kuiltjes, gestapelde stamstukken; cellen zonder gras staan in W.propsWeg (overleeft een nieuwe opbouw van de weergave)
  function trek(b, opt = {}) {
    const w = W(), T = bomen(), t = zoekPlant(b); if (!t || !T || !T.boom) return null;
    const info = T.boom(t); if (!info) return null;
    const pos = new THREE.Vector3(), rot = new THREE.Quaternion(), schaal = new THREE.Vector3(); info.m.decompose(pos, rot, schaal);
    const g = info.geo.clone(); g.setAttribute('igr', new THREE.InstancedBufferAttribute(new Float32Array([0, 99]), 2)); g.computeBoundingBox();
    const H = Math.max(.3, g.boundingBox.max.y * schaal.y), Rb = Math.max(.25, Math.max(g.boundingBox.max.x, g.boundingBox.max.z) * schaal.x * .8);
    const plant = new THREE.InstancedMesh(g, info.mat, 1); plant.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(info.col), 3);
    plant.setMatrixAt(0, new THREE.Matrix4().compose(new THREE.Vector3(), rot, schaal)); plant.castShadow = true; plant.frustumCulled = false;
    // de wortelkluit: aarde en wortels onder de voet, pas te zien als de plant loskomt
    const wg = new V.Geo(), rk = Math.min(.45, Rb * .45);
    wg.prism(Array.from({ length: 6 }, (_, k) => [Math.cos(k * 1.047 + .3) * rk, Math.sin(k * 1.047 + .3) * rk]), -rk * .8, .02, AARDEC.clone(), M.AARDE, [0, 99], {});
    for (let k = 0; k < 5; k++) { const a = k * 1.3 + .4; wg.box(Math.cos(a) * rk * .7, Math.sin(a) * rk * .7, -rk * 1.3, -rk * .3, .035, .035, a, C('#7a5e44'), M.HOUT, [0, 99]); }
    const kluit = new THREE.Mesh(wg.geometry(), mat); kluit.castShadow = true;
    const draai = new THREE.Group(); draai.add(plant, kluit); const voet = new THREE.Group(); voet.position.copy(pos); voet.add(draai); groep.add(voet);
    T.verberg(t); const i = w.trees.indexOf(t); if (i >= 0) w.trees.splice(i, 1); meld('trek', t);
    const a = opt.richting ?? hh(t.x * 3 + t.z * 7) * 6.28, groot = Math.min(2.5, H * Rb * 2 + .4);
    voet.rotation.y = -a;   // lokaal +x wijst naar de trekker
    let klaar; const pr = new Promise(r => { klaar = r; });
    const o = { t, voet, draai, pos: pos.clone(), a, H, Rb, fase: 'rukken', tijd: 0, duur: opt.duur ?? 1.4 + groot * 1.3, klaar, f: mens(opt.rol || 'boer', 80000 + Math.floor(hh(t.x + t.z * 9) * 9000)), weg: opt.weg !== false, naar: punt(opt.naar), loop: 0, vorige: 0 };
    o.figs = (F, tt) => { if (o.fase === 'weg') return;
      const d = Rb * .6 + .5 + (o.fase === 'rukken' ? 0 : .3);
      let x = o.pos.x + Math.cos(a) * d, z = o.pos.z + Math.sin(a) * d, ang = a + Math.PI, pose = { werk: o.fase === 'rukken' ? 'trekken' : 'rapen' };
      if (o.fase === 'dragen') { x = o.dx; z = o.dz; ang = o.da; pose = { dist: o.loop, last: 'takken' }; }
      F.teken(o.f, { x, y: gy(x, z), z, ang, t: tt, ...pose }); };
    getrokken.push(o); taken.push(o);
    return { get fase() { return o.fase; }, klaar: pr, plant: t, weg() { eindTrek(o); } };
  }
  function eindTrek(o) { if (o.fase === 'weg') return; groep.remove(o.voet); o.voet.traverse(m => m.geometry?.dispose()); o.fase = 'weg'; const k = getrokken.indexOf(o); if (k >= 0) getrokken.splice(k, 1); o.klaar('weg'); }
  function trekUpdate(dt) {
    for (const o of [...getrokken]) { o.tijd += dt;
      if (o.fase === 'rukken') { const u = Math.min(1, o.tijd / o.duur), c = (KLOK * .9 + (o.f.id % 97) / 97) % 1, ruk = c < .25 ? c / .25 : 1 - (c - .25) / .75;
        // bij elke ruk buigt de plant naar de trekker en komt hij wat verder los; tussendoor trilt hij na
        o.draai.rotation.z = -ruk * (.1 + u * .28) + Math.sin(KLOK * 23) * .025 * u; o.draai.position.y = ruk * u * .07;
        if (c < o.vorige) { strooi(o.pos.x, o.pos.y, o.pos.z, 2 + Math.round(u * 6), AARDE, 1.1); if (u > .5) strooi(o.pos.x, o.pos.y + o.H * .6, o.pos.z, 3, BLAD, .8); klank('ruk', o.pos.x, o.pos.z, .4); }
        o.vorige = c;
        if (u >= 1) { o.fase = 'los'; o.tijd = 0; o.kuil = kuiltje(o.pos.x, o.pos.z, Math.min(.5, o.Rb * .5)); vers(V.heightAt(W(), terr(), o.pos.x, o.pos.z).i, .4);
          strooi(o.pos.x, o.pos.y, o.pos.z, 16, AARDE, 2); stof(o.pos.x, o.pos.y, o.pos.z, 3, .6); klank('kraak', o.pos.x, o.pos.z, .35); } }
      else if (o.fase === 'los') { const u = Math.min(1, o.tijd / .7), e2 = u * u * (3 - 2 * u);
        // los: omhoog uit de grond en omver naar de trekker, de kluit komt boven
        o.draai.rotation.z = -(.38 + e2 * 1.12); o.draai.position.set(e2 * (o.Rb * .4 + .15), Math.sin(u * Math.PI) * .3 + e2 * Math.min(.45, o.Rb * .45) * .6, 0);
        if (u >= 1) { o.fase = 'ligt'; o.tijd = 0; } }
      else if (o.fase === 'ligt') { if (o.tijd > 1 && o.weg) { o.fase = 'dragen'; o.tijd = 0; o.loop = 0; const n = o.naar;
          o.da = n ? Math.atan2(n.z - o.pos.z, n.x - o.pos.x) : o.a; o.dist = n ? Math.max(1, Math.hypot(n.x - o.pos.x, n.z - o.pos.z) - .8) : 9;
          o.dx = o.pos.x + Math.cos(o.a) * (o.Rb * .6 + .8); o.dz = o.pos.z + Math.sin(o.a) * (o.Rb * .6 + .8); } }
      else if (o.fase === 'dragen') { const sp = 1.05 * dt; o.loop += sp; o.dx += Math.cos(o.da) * sp; o.dz += Math.sin(o.da) * sp;
        // over de schouder: de top hangt achter de drager, de kluit voor zijn borst; aan het eind krimpt hij weg op de hoop
        o.voet.position.set(o.dx - Math.cos(o.da) * .2, gy(o.dx, o.dz) + 1.15, o.dz - Math.sin(o.da) * .2); o.voet.rotation.y = -o.da + Math.PI;
        o.draai.position.set(0, 0, 0); o.draai.rotation.z = -1.3; o.draai.scale.setScalar(Math.max(.01, Math.min(1, (o.dist - o.loop) / 1.2)) * .7);
        if (o.loop >= o.dist) { if (o.naar) hoopBij(o.naar, .25); eindTrek(o); } }
    }
  }
  // hopen waar geruimd groen en takken naartoe gaan: ze groeien met elke vracht
  const hopen = new Map();
  function hoopBij(p, f) { const key = Math.round(p.x) + ',' + Math.round(p.z); let h = hopen.get(key);
    if (!h) { const g = new V.Geo(); for (let k = 0; k < 10; k++) { const a = hh(k * 13 + p.x) * 6.28, ln = .8 + hh(k * 7 + p.z) * 1.2; g.box(Math.cos(a) * .3, Math.sin(a) * .3, .05 + k * .05, .12 + k * .05, ln, .07, a, C('#7a5c40').multiplyScalar(.8 + hh(k) * .3), M.HOUT, [0, 99]); }
      for (let k = 0; k < 7; k++) { const a = k * .9; g.box(Math.cos(a) * .5, Math.sin(a) * .5, .05, .3 + hh(k * 3) * .25, .55, .45, a, C('#6a7448').multiplyScalar(.8 + hh(k * 5) * .3), M.LOOF, [0, 99]); }
      const m = new THREE.Mesh(g.geometry(), mat); m.castShadow = true; m.position.set(p.x, gy(p.x, p.z), p.z); m.scale.setScalar(.01); groep.add(m); h = { m, v: 0 }; hopen.set(key, h); }
    h.v = Math.min(2.2, h.v + f); h.m.scale.set(.6 + h.v * .5, .3 + h.v * .45, .6 + h.v * .5); return h; }

  // hoeveel mensen een stuk stam vragen: het gewicht (dikte² × lengte), minstens twee, hoogstens acht
  function hulpVoor(o) { const r = o.rs || o.r0, len = o.len || o.L * .55, n = Math.max(1, Math.ceil(len / 1.7)); return Math.max(2, Math.min(8, Math.ceil(Math.PI * r * r * (len / n) * 26))); }
  function zagen(o, z, h) {
    const n = Math.max(1, Math.ceil(o.len / 1.7)), pl = o.len / n, lig = o.log, nodig = hulpVoor(o);
    lig.remove(o.stam); o.stam.geometry.dispose();
    const stukken = [];
    for (let k = 0; k < n; k++) { const g = new V.Geo(), r = o.rs * (1 - k * .07);
      g.prism(Array.from({ length: 7 }, (_, j) => [Math.cos(j / 7 * 6.283) * r, Math.sin(j / 7 * 6.283) * r]), 0, pl - .05, C('#6b5038').multiplyScalar(.9 + hh(k) * .2), M.HOUT, [0, 99], { topCol: C('#d8c296') });
      const m = new THREE.Mesh(g.geometry(), mat); m.castShadow = true; m.rotation.z = -Math.PI / 2; m.position.set(.3 + k * pl, r, 0); lig.add(m); stukken.push({ m, r, x0: .3 + k * pl }); }
    // de trekzaag: een blad met twee handvatten, dwars over de stam
    const zg = new V.Geo(); zg.box(0, 0, -.05, .05, .03, 1.5, 0, C('#9a9690'), M.HOUT, [0, 99]); zg.box(0, .78, -.15, .15, .05, .05, 0, C('#6b5038'), M.HOUT, [0, 99]); zg.box(0, -.78, -.15, .15, .05, .05, 0, C('#6b5038'), M.HOUT, [0, 99]);
    const zaagM = new THREE.Mesh(zg.geometry(), mat); zaagM.castShadow = true;
    const naar = punt(z.naar) || { x: o.pos.x - Math.cos(o.dir) * 11, z: o.pos.z - Math.sin(o.dir) * 11 };
    const id0 = 74000 + Math.floor(hh(o.pos.x * 17 + o.pos.z * 3) * 9000) * 12;
    const j = { o, h, n, pl, stukken, nodig, naar, fase: n > 1 ? 'zagen' : 'tillen', cut: 1, tijd: 0, zaagT: z.zaagTijd ?? 2.2 + o.rs * 9, zaagM, stuk: 0, loop: 0,
      zagers: [mens('houthakker', id0), mens('houthakker', id0 + 1)], ploeg: Array.from({ length: nodig }, (_, k) => mens(k % 3 === 2 ? 'drager' : 'houthakker', id0 + 2 + k)),
      takken: mens('drager', id0 + 11), tTrip: 0, trips: 0, tripN: 3, stapelAs: null, stapel: [], cx: 0, cz: 0, as: o.dir };
    o.helpers = z.helpers; o.fase = 'zagen';
    if (j.fase === 'zagen') lig.add(zaagM);
    let klaar; j.klaar = new Promise(r => { klaar = r; }); j.af = klaar;
    j.figs = (F, tt) => tekenZaagwerk(j, F, tt);
    zaagwerk.push(j); taken.push(j);
    h.stapelWeg = () => { for (const s of j.stapel) { groep.remove(s); s.traverse(m => m.geometry?.dispose()); const k = stapels.findIndex(q => q.d === s); if (k >= 0) stapels.splice(k, 1); } j.stapel.length = 0; };
    return j.klaar;
  }
  const naW = (j, lx, lz) => { const c = Math.cos(j.o.dir), s = Math.sin(j.o.dir); return [j.o.pos.x + c * lx - s * lz, j.o.pos.z + s * lx + c * lz]; };   // lokaal (langs de gevelde stam) naar wereld
  function stukMidden(j, k) { const st = j.stukken[k]; return naW(j, st.x0 + j.pl / 2, 0); }
  function zaagUpdate(dt) {
    for (const j of [...zaagwerk]) { j.tijd += dt; const o = j.o;
      // de takken: één persoon brengt ze in drie vrachten naar de hoop
      if (j.trips < j.tripN) { j.tTrip += dt; const [hx, hz] = naW(j, o.len * .6 + 1.2, 1.2), d = Math.hypot(j.naar.x + 1.8 - hx, j.naar.z + 1.2 - hz), heen = d / 1.1, rond = heen * 2 + 1.5;
        if (j.tTrip > rond) { j.tTrip = 0; j.trips++; } if (Math.abs(j.tTrip - heen - .75) < dt / 2 + .001 || (j.tTrip > heen + .75 && !j.gestort)) { if (!j.gestort) { hoopBij({ x: j.naar.x + 1.8, z: j.naar.z + 1.2 }, .5); j.gestort = 1; } } if (j.tTrip < heen) j.gestort = 0;
        if (o.hoop) o.hoop.scale.setScalar(Math.max(.01, 1 - (j.trips + (j.tTrip > .8 ? 1 : 0)) / j.tripN)); }
      if (j.fase === 'zagen') { const u = j.tijd / j.zaagT, cx = .3 + j.cut * j.pl;
        j.zaagM.position.set(cx - .02, j.stukken[j.cut].r * 2 + .05 - Math.min(1, u) * j.stukken[j.cut].r * 1.8, Math.sin(KLOK * 2.6) * .28);
        if (Math.random() < dt * 8) { const [x, z2] = naW(j, cx, 0); strooi(x, gy(x, z2) + .2, z2, 2, [SCHORS[2], C('#e6d6b0')], .8); }
        { const ph = (KLOK * .414) % 1; if (ph < j.vph) klank('zaag', o.pos.x, o.pos.z, .6); j.vph = ph; }
        if (u >= 1) { for (let k = j.cut; k < j.n; k++) { j.stukken[k].x0 += .12; j.stukken[k].m.position.x += .12; } strooi(...(() => { const [x, z2] = naW(j, cx, 0); return [x, gy(x, z2) + .1, z2]; })(), 10, [C('#e6d6b0')], 1);
          j.cut++; j.tijd = 0; if (j.cut >= j.n) { j.fase = 'tillen'; j.o.log.remove(j.zaagM); } } }
      else if (j.fase === 'tillen' || j.fase === 'wacht-hulp') {
        if ((o.helpers ?? j.nodig) < j.nodig) { j.fase = 'wacht-hulp'; j.tijd = 0; continue; }
        if (j.fase === 'wacht-hulp') { j.fase = 'tillen'; j.tijd = 0; }
        const st = j.stukken[j.stuk];
        if (!st.drag) { const [x, z2] = stukMidden(j, j.stuk), d = new THREE.Group(); j.o.log.remove(st.m); st.m.position.set(-j.pl / 2, 0, 0); st.m.rotation.set(0, 0, -Math.PI / 2); d.add(st.m); d.position.set(x, gy(x, z2) + st.r, z2); d.rotation.y = -o.dir; groep.add(d); st.drag = d; j.cx = x; j.cz = z2; j.as = o.dir; }
        const u = Math.min(1, j.tijd / 1.3), e2 = u * u * (3 - 2 * u); st.drag.position.y = gy(j.cx, j.cz) + st.r + e2 * (1.5 - st.r);
        if (u >= 1) { j.fase = 'dragen'; j.tijd = 0; j.loop = 0; j.wa = Math.atan2(j.naar.z - j.cz, j.naar.x - j.cx); j.dist = Math.max(.5, Math.hypot(j.naar.x - j.cx, j.naar.z - j.cz)); if (j.stapelAs == null) j.stapelAs = j.wa; } }
      else if (j.fase === 'dragen') { const st = j.stukken[j.stuk], sp = .62 * dt; j.loop += sp; j.cx += Math.cos(j.wa) * sp; j.cz += Math.sin(j.wa) * sp;
        let da = j.wa - j.as; da = Math.atan2(Math.sin(da), Math.cos(da)); j.as += da * Math.min(1, dt * 1.5);   // de stam draait mee in de looprichting
        st.drag.position.set(j.cx, gy(j.cx, j.cz) + 1.5 + Math.sin(j.loop * 5.5) * .025, j.cz); st.drag.rotation.y = -j.as;
        if (j.loop >= j.dist) { j.fase = 'neer'; j.tijd = 0; } }
      else if (j.fase === 'neer') { const st = j.stukken[j.stuk], k = j.stapel.length, laag = Math.floor(k / 3), plek = (k % 3) - 1 + (laag % 2) * .5, pa = j.stapelAs + Math.PI / 2;
        const tx = j.naar.x + Math.cos(pa) * plek * st.r * 2.3, tz = j.naar.z + Math.sin(pa) * plek * st.r * 2.3, ty = gy(j.naar.x, j.naar.z) + st.r + laag * st.r * 1.8;
        const u = Math.min(1, j.tijd / 1.1), e2 = u * u * (3 - 2 * u); st.drag.position.set(j.cx + (tx - j.cx) * e2, gy(j.cx, j.cz) + 1.5 + (ty - gy(j.cx, j.cz) - 1.5) * e2, j.cz + (tz - j.cz) * e2);
        let da = j.stapelAs - j.as; da = Math.atan2(Math.sin(da), Math.cos(da)); st.drag.rotation.y = -(j.as + da * e2);
        if (u >= 1) { klank('plof', tx, tz, .5); stof(tx, ty - st.r, tz, 2, .5); j.stapel.push(st.drag); stapels.push({ d: st.drag, r: st.r, pl: j.pl }); j.stuk++;
          if (j.stuk >= j.n) { j.fase = 'terug'; j.tijd = 0; j.wa += Math.PI; j.loop = 0; j.dist = 0; }
          else { const [x, z2] = stukMidden(j, j.stuk); j.fase = 'terug'; j.tijd = 0; j.wa = Math.atan2(z2 - j.cz, x - j.cx); j.dist = Math.hypot(x - j.cx, z2 - j.cz); j.loop = 0; } } }
      else if (j.fase === 'terug') { const sp = 1.0 * dt; j.loop += sp; j.cx += Math.cos(j.wa) * sp; j.cz += Math.sin(j.wa) * sp;
        if (j.loop >= j.dist) { if (j.stuk >= j.n) { if (j.trips >= j.tripN) { j.fase = 'weg'; o.fase = 'stronk'; if (o.log) { groep.remove(o.log); o.log = null; } const k = zaagwerk.indexOf(j); zaagwerk.splice(k, 1); j.af(j.stapel.length); } }
          else { j.fase = 'tillen'; j.tijd = 0; const [x, z2] = stukMidden(j, j.stuk); j.cx = x; j.cz = z2; j.as = o.dir; } } }
    }
  }
  function tekenZaagwerk(j, F, tt) {
    if (j.fase === 'weg') return; const o = j.o;
    if (j.fase === 'zagen') { const cx = .3 + j.cut * j.pl; j.zagers.forEach((f, k) => { const [x, z] = naW(j, cx, k ? -.95 : .95); F.teken(f, { x, y: gy(x, z), z, ang: o.dir + (k ? Math.PI / 2 : -Math.PI / 2), t: tt + k * .19, werk: 'zagen' }); });
      // de ploeg staat intussen bij de stam te wachten
      j.ploeg.forEach((f, k) => { const [x, z] = naW(j, -1 - (k % 3) * .8, 1.6 + Math.floor(k / 3) * .9); F.teken(f, { x, y: gy(x, z), z, ang: o.dir, t: tt + k, werk: k % 2 ? 'praten' : 'wachten' }); }); }
    else { const n = j.ploeg.length, rij = Math.ceil(n / 2), c = Math.cos(j.as), s = Math.sin(j.as);
      const lopend = j.fase === 'dragen' || j.fase === 'terug', last = j.fase === 'dragen';
      j.ploeg.forEach((f, k) => { const al = (rij > 1 ? (Math.floor(k / 2) / (rij - 1) - .5) * (j.pl - .5) : 0), zij = (k % 2 ? -.4 : .4) * (j.fase === 'terug' ? 1.6 : 1);
        if (j.fase === 'wacht-hulp' && k >= (o.helpers ?? 0)) return;   // wie er niet is, staat er niet
        const x = j.cx + c * al - s * zij, z = j.cz + s * al + c * zij;
        const ang = lopend ? j.wa : j.as + (k % 2 ? Math.PI / 2 : -Math.PI / 2);
        F.teken(f, { x, y: gy(x, z), z, ang, t: tt + k * .13, dist: lopend ? j.loop + k * .21 : undefined, last: last ? 'stam' : undefined,
          werk: lopend ? undefined : j.fase === 'wacht-hulp' ? (k ? 'wachten' : 'wijzen') : j.fase === 'neer' ? 'tillen' : 'tillen', til: j.fase === 'neer' ? 1 - Math.min(1, j.tijd / 1.1) : Math.min(1, j.tijd / 1.3) }); }); }
    // de takkendrager
    if (j.trips < j.tripN) { const [hx, hz] = naW(j, o.len * .6 + 1.2, 1.2), tx = j.naar.x + 1.8, tz = j.naar.z + 1.2, d = Math.hypot(tx - hx, tz - hz), heen = d / 1.1, u = j.tTrip;
      let f2, x, z, ang, pose;
      if (u < .75) { x = hx - .5; z = hz; ang = 0; pose = { werk: 'rapen' }; }
      else if (u < heen + .75) { f2 = (u - .75) / heen; x = hx + (tx - hx) * f2; z = hz + (tz - hz) * f2; ang = Math.atan2(tz - hz, tx - hx); pose = { dist: (u - .75) * 1.1, last: 'takken' }; }
      else if (u < heen + 1.5) { x = tx; z = tz; ang = Math.atan2(tz - hz, tx - hx); pose = { werk: 'rapen' }; }
      else { f2 = Math.min(1, (u - heen - 1.5) / heen); x = tx + (hx - tx) * f2; z = tz + (hz - tz) * f2; ang = Math.atan2(hz - tz, hx - tx); pose = { dist: (u - heen) * 1.1 }; }
      F.teken(j.takken, { x, y: gy(x, z), z, ang, t: tt, ...pose }); }
  }
  // gras, bloemen en steentjes van bepaalde cellen weghalen (hun plek wordt een lege matrix)
  function propsWeg(cellen) { const set = new Set(cellen); for (const c of cellen) propsCel.s.add(c); const nul = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const m of props()) { const cl = m.userData.cel; if (!cl) continue; let ok = false; for (let k = 0; k < cl.length; k++) if (set.has(cl[k])) { m.setMatrixAt(k, nul); ok = true; } if (ok) m.instanceMatrix.needsUpdate = true; } }
  function ruim(cellen, opt = {}) {
    const w = W(), set = new Set(cellen), cel = t => V.heightAt(w, terr(), t.x, t.z).i;
    const planten = w.trees.filter(t => set.has(cel(t))), klein = planten.filter(t => KLEIN.has(t.type)), groot = planten.filter(t => !KLEIN.has(t.type));
    const naar = punt(opt.naar); let n = 0;
    const struiken = async lijst => { for (const t of lijst) { const h = trek(t, { naar: naar || undefined }); if (h) { await h.klaar; n++; } } };
    const bomenRij = async () => { for (const t of groot) { const h = vel(t, {}); if (!h) continue; await h.klaar; await h.zaag({ naar: naar || undefined, helpers: opt.helpers }); if (opt.stronken) h.stronkWeg(); n++; } };
    const klaar = Promise.all([struiken(klein.filter((_, k) => k % 2 === 0)), struiken(klein.filter((_, k) => k % 2)), bomenRij()]).then(() => { propsWeg(cellen); return n; });
    return { klaar, get gedaan() { return n; }, planten: planten.length };
  }

  /* ---------- steen hakken en effenen ---------- */
  const werven = new Map(), orig = new Map();   // orig: cel → [lev, hm, kind, leveled] van voor de eerste ingreep (voor bewaren)
  const onthoud = (w, cellen) => { for (const c of cellen) if (!orig.has(c)) orig.set(c, [w.lev[c], w.hm[c], w.kind[c], w.leveled[c]]); };
  const blokGeo = new THREE.BoxGeometry(1, 1, 1);
  function werfResten(id, w, punten, soort, n) {
    const o = werven.get(id); if (!o) return;
    if (o.rest) { groep.remove(o.rest); o.rest.geometry?.dispose(); o.rest.traverse(m => m.geometry?.dispose()); o.rest = null; }
    if (!n) return; const gg = new V.Geo();
    if (soort === 'blokken') {   // gekapte blokken op een stapel naast het front, en gruis op de bodem
      const [bx, bz, a] = punten.blok;
      for (let k = 0; k < Math.min(n, 30); k++) { const laag = Math.floor(k / 6), p = k % 6, ox = ((p % 3) - 1) * .75, oz = (Math.floor(p / 3) - .5) * .55, y0 = gy(bx, bz) + laag * .42;
        const x = bx + Math.cos(a) * ox - Math.sin(a) * oz, z = bz + Math.sin(a) * ox + Math.cos(a) * oz, col = V.rockCol(w.geo[o.cellen[0]]).lerp(PAL.wit, .25).multiplyScalar(.9 + hh(k * 7) * .15);
        gg.box(x, z, y0, y0 + .4, .7, .5, a + (hh(k) - .5) * .12, col, M.ROTSTOP, [0, 99]); }
      for (const c of o.cellen) for (let k = 0; k < 6; k++) { const x = w.cx(c) + (hh(c * 9 + k) - .5) * 2.4, z = w.cz(c) + (hh(c * 11 + k) - .5) * 2.4, y = gy(x, z), s = .08 + hh(c + k) * .14;
        gg.prism(Array.from({ length: 5 }, (_, s2) => [x + Math.cos(s2 * 1.26 + k) * s, z + Math.sin(s2 * 1.26 + k) * s]), y - .03, y + s * .6, GRUIS[k % 3].clone(), M.ROTSTOP, [0, 99], {}); }
    } else {   // een hoop losse grond
      const [hx, hz] = punten.hoop, r = .8 + Math.sqrt(n) * .5, y = gy(hx, hz);
      for (let k = 0; k < 3; k++) { const rr = r * (1 - k * .3); gg.prism(Array.from({ length: 9 }, (_, s2) => [hx + Math.cos(s2 / 9 * 6.283) * rr * (.85 + hh(s2 + k * 9) * .3), hz + Math.sin(s2 / 9 * 6.283) * rr * (.85 + hh(s2 * 3 + k) * .3)]), y - .1 + k * r * .18, y + (k + 1) * r * .18, AARDE[k].clone(), M.AARDE, [0, 99], {}); }
    }
    const m = new THREE.Mesh(gg.geometry(), mat); m.castShadow = m.receiveShadow = true; groep.add(m); o.rest = m;
  }
  function rondom(w, cellen) { const s = new Set(cellen); for (const c of cellen) for (const j of w.nb[c]) s.add(j); return [...s]; }
  function hak(id, cellen, opt = {}) {
    const w = W(); let o = werven.get(id);
    if (!o) { onthoud(w, cellen); o = { soort: 'hak', cellen: cellen.slice(), lev: cellen.map(c => w.lev[c]), kind: cellen.map(c => w.kind[c]), d: 0, rest: null }; werven.set(id, o); }
    const stil = !!opt.stil; if (opt.diepte != null) o.diepte = opt.diepte;
    // een groeve in een helling: de steenkappers hakken van boven naar beneden, bank na bank, tot een gemeenschappelijke vloer
    // 'diepte' niveaus onder de laagste cel; zo ontstaat een vlakke werkvloer met een steile wand erachter
    const v = Math.max(0, Math.min(1, opt.voortgang ?? 1)), diepte = Math.max(1, o.diepte ?? 2), n = o.cellen.length;
    const top = Math.max(...o.lev), vloer = Math.min(...o.lev) - diepte, snede = Math.round(top - v * (top - vloer)), gedaan = top - snede;
    if (gedaan === o.d && o.v === v) return o;
    o.cellen.forEach((c, k) => { w.lev[c] = Math.min(o.lev[k], snede); if (v > 0) { w.kind[c] = K.GROEVE; w.hm[c] = w.lev[c] * LEVEL + .6; if (!stil) { vers(c, 1, 8); for (const j of w.nb[c]) vers(j, .7, 8); } } });
    if (gedaan > o.d && !stil) { const c = o.cellen[gedaan % n]; klank('beitel', w.cx(c), w.cz(c), .7); setTimeout(() => klank('beitel', w.cx(c), w.cz(c), .6), 180); strooi(w.cx(c), V.cellTop(w, c), w.cz(c), 12, GRUIS, 2); stof(w.cx(c), V.cellTop(w, c), w.cz(c), 3, .7); }
    o.d = gedaan; o.v = v;
    herbouwCellen(rondom(w, o.cellen));
    // de blokkenstapel: aan de buitenkant van de eerste cel, weg van de groeve
    const c0 = o.cellen[0], mx = o.cellen.reduce((s, c) => s + w.cx(c), 0) / n, mz = o.cellen.reduce((s, c) => s + w.cz(c), 0) / n, ax = w.cx(c0) - mx, az = w.cz(c0) - mz, al = Math.hypot(ax, az) || 1;
    const buur = w.nb[c0].filter(j => !o.cellen.includes(j)).sort((a, b) => ((w.cx(b) - mx) * ax + (w.cz(b) - mz) * az) - ((w.cx(a) - mx) * ax + (w.cz(a) - mz) * az))[0] ?? c0;
    werfResten(id, w, { blok: [w.cx(buur), w.cz(buur), Math.atan2(az, ax)] }, 'blokken', Math.round(o.cellen.reduce((s2, c, k) => s2 + o.lev[k] - w.lev[c], 0) * 1.2));
    return o;
  }
  function effen(id, cellen, opt = {}) {
    const w = W(); let o = werven.get(id);
    if (!o) { onthoud(w, cellen); const lv = cellen.map(c => w.lev[c]).sort((a, b) => a - b); o = { soort: 'effen', cellen: cellen.slice(), lev: cellen.map(c => w.lev[c]), hm: cellen.map(c => w.hm[c]), lv: cellen.map(c => w.leveled[c]), niveau: opt.niveau ?? lv[lv.length >> 1], rest: null, v: -1 }; werven.set(id, o); }
    const v = Math.max(0, Math.min(1, opt.voortgang ?? 1)), stil = !!opt.stil; if (Math.abs(v - o.v) < .02 && v < 1) return o;
    const doel = o.niveau * LEVEL + .6; let af = 0;
    o.cellen.forEach((c, k) => { if (v >= 1) { w.lev[c] = o.niveau; w.leveled[c] = 1; w.hm[c] = doel; }
      else { const h = o.hm[k] + (doel - o.hm[k]) * v; w.hm[c] = h; w.lev[c] = Math.floor(h / LEVEL); w.leveled[c] = o.lv[k]; }
      if (o.lev[k] > o.niveau) af += o.lev[k] - o.niveau; if (v > 0 && !stil) vers(c, 1, 3); });
    if (v > o.v && !stil) { const c = o.cellen[Math.floor(v * 7) % o.cellen.length]; klank('spade', w.cx(c), w.cz(c), .6); strooi(w.cx(c), V.cellTop(w, c), w.cz(c), 8, AARDE, 1.6); }
    o.v = v;
    herbouwCellen(rondom(w, o.cellen));
    // de grondhoop ligt naast de plek, aan de lage kant; hij groeit tijdens het afgraven en slinkt als de grond weer gebruikt is
    const n = o.cellen.length, mx = o.cellen.reduce((s, c) => s + w.cx(c), 0) / n, mz = o.cellen.reduce((s, c) => s + w.cz(c), 0) / n;
    let laag = o.cellen[0]; for (const c of o.cellen) for (const j of w.nb[c]) if (!o.cellen.includes(j) && w.kind[j] !== K.ZEE && V.cellTop(w, j) < V.cellTop(w, laag)) laag = j;
    const hx = w.cx(laag) + (w.cx(laag) - mx) * .3, hz = w.cz(laag) + (w.cz(laag) - mz) * .3;
    werfResten(id, w, { hoop: [hx, hz] }, 'hoop', v >= 1 ? 0 : Math.max(1, (af + n * .5)) * Math.sin(Math.PI * Math.min(1, v * 1.15)) * 3);
    return o;
  }
  // irrigatiegracht: een geul langs een rij cellen, met de uitgegraven grond als lage wal aan beide kanten. Het front schuift op met de
  // voortgang; met water: true en voortgang 1 loopt het water er traag in vanaf de eerste cel (de inlaat bij beek, bron of bekken).
  const watMat = new THREE.MeshLambertMaterial({ color: C('#5f8f98'), emissive: C('#1d3438'), transparent: true, opacity: .85, side: THREE.DoubleSide });
  const grachten = new Map();
  function graaf(id, cellen, opt = {}) {
    const w = W(), v = Math.max(0, Math.min(1, opt.voortgang ?? 1));
    let o = grachten.get(id); if (!o) { o = { cellen: cellen.slice(), mesh: null, water: null, vul: 0, v: -1, metWater: false }; grachten.set(id, o); }
    o.metWater = !!opt.water && v >= 1;
    if (Math.abs(v - o.v) < .01 && !opt.opnieuw) return o; const vooruit = v > o.v && !opt.stil; o.v = v; o.opt = { ...opt, opnieuw: false, stil: false };
    // het tracé: door de celmiddens, afgerond (Chaikin), elke halve meter een punt op de grond
    let P = o.cellen.map(c => [w.cx(c), w.cz(c)]);
    for (let it = 0; it < 2 && P.length > 2; it++) { const q2 = [P[0]]; for (let k = 0; k + 1 < P.length; k++) { const a = P[k], b = P[k + 1]; q2.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } q2.push(P[P.length - 1]); P = q2; }
    const pts = [P[0]]; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / .5)); for (let s2 = 1; s2 <= n; s2++) pts.push([a[0] + (b[0] - a[0]) * s2 / n, a[1] + (b[1] - a[1]) * s2 / n]); }
    const nTot = pts.length, nV = Math.max(0, Math.round(nTot * v)); o.pts = pts;
    // de wallen begroeien: vers bruin, na een jaar of drie groen; de bodem blijft donker
    const oud = o.jaar0 == null ? 0 : Math.min(1, (JAAR - o.jaar0) / 3), GR = C('#7a8a4c');
    const g = new V.Geo(), bodem = C('#5e4a36').lerp(C('#56603a'), oud * .4), wal = C('#8a6e50').lerp(GR, oud * .85), rand = C('#76603f').lerp(GR, oud * .6);
    const Y = pts.map(([x, z]) => gy(x, z)); o.Y = Y;
    for (let k = 0; k + 1 < nV; k++) {
      const [ax, az] = pts[k], [bx, bz] = pts[k + 1], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, ya = Y[k], yb = Y[k + 1];
      const Q = (x, z, s2, y) => [x + nx * s2, y, z + nz * s2];
      g.ref = [(ax + bx) / 2, Math.min(ya, yb) - 4, (az + bz) / 2];   // alle vlakken naar boven gericht
      // bodem van de geul (iets onder het maaiveld), schuine wanden, en de wallen
      g.quad(Q(ax, az, -.3, ya + .05), Q(bx, bz, -.3, yb + .05), Q(bx, bz, .3, yb + .05), Q(ax, az, .3, ya + .05), bodem, M.AARDE, [0, 99], bodem);
      for (const sd of [-1, 1]) {
        g.quad(Q(ax, az, .3 * sd, ya + .05), Q(bx, bz, .3 * sd, yb + .05), Q(bx, bz, .5 * sd, yb + .3), Q(ax, az, .5 * sd, ya + .3), rand, M.AARDE, [0, 99], rand);
        g.quad(Q(ax, az, .5 * sd, ya + .3), Q(bx, bz, .5 * sd, yb + .3), Q(bx, bz, .8 * sd, yb + .34), Q(ax, az, .8 * sd, ya + .34), wal, M.AARDE, [0, 99], wal);
        g.quad(Q(ax, az, .8 * sd, ya + .34), Q(bx, bz, .8 * sd, yb + .34), Q(bx, bz, 1.2 * sd, yb + .01), Q(ax, az, 1.2 * sd, ya + .01), wal, M.AARDE, [0, 99], wal);
      }
    }
    g.ref = null;
    if (v > 0 && v < 1 && nV > 1) { const [fx, fz] = pts[nV - 1]; const r = .6, y = Y[nV - 1]; g.prism(Array.from({ length: 7 }, (_, s2) => [fx + Math.cos(s2 / 7 * 6.283) * r, fz + Math.sin(s2 / 7 * 6.283) * r]), y - .05, y + .35, wal, M.AARDE, [0, 99], {}); }   // verse hoop aan het front
    if (o.mesh) { groep.remove(o.mesh); o.mesh.geometry.dispose(); o.mesh = null; }
    if (o.jaar0 == null && v > 0) o.jaar0 = JAAR; if (!opt.stil) for (let k = 0; k < Math.ceil(o.cellen.length * v); k++) vers(o.cellen[k], .8, 3);
    if (nV > 1) { o.mesh = new THREE.Mesh(g.geometry(), mat); o.mesh.receiveShadow = true; o.mesh.castShadow = true; groep.add(o.mesh); }
    if (vooruit && nV > 1) { const [fx, fz] = pts[nV - 1]; klank('spade', fx, fz, .7); strooi(fx, Y[nV - 1], fz, 8, AARDE, 1.6); }
    return o;
  }
  function grachtWater(dt) {
    for (const o of grachten.values()) {
      const doel = o.metWater ? 1 : 0; if (o.vul === doel && (o.water || !doel)) continue;
      o.vul = Math.max(0, Math.min(1, o.vul + (doel ? dt / 8 : -dt / 3)));
      if (o.water) { groep.remove(o.water); o.water.geometry.dispose(); o.water = null; }
      if (!o.pts || o.vul <= 0) continue;
      const n = Math.max(2, Math.round(o.pts.length * o.vul)), g = new THREE.BufferGeometry(), pos = [];
      for (let k = 0; k + 1 < n; k++) { const [ax, az] = o.pts[k], [bx, bz] = o.pts[k + 1], l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l * .34, nz = (bx - ax) / l * .34, ya = o.Y[k] + .16, yb = o.Y[k + 1] + .16;
        pos.push(ax - nx, ya, az - nz, bx - nx, yb, bz - nz, bx + nx, yb, bz + nz, ax - nx, ya, az - nz, bx + nx, yb, bz + nz, ax + nx, ya, az + nz); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      o.water = new THREE.Mesh(g, watMat); o.water.renderOrder = 3; groep.add(o.water);
    }
  }
  function grachtWeg(id) { const o = grachten.get(id); if (!o) return; for (const m of [o.mesh, o.water]) if (m) { groep.remove(m); m.geometry.dispose(); } grachten.delete(id); }
  function klaar(id) { const o = werven.get(id); if (!o) return; if (o.rest) { groep.remove(o.rest); o.rest.geometry.dispose(); } werven.delete(id); }

  /* ---------- trage verwering: wat de bewoners deden, verweert een beetje elk jaar ----------
     api.ingreep.jaar(j): het spel zegt welk jaar het is (een geheel getal, bv. bij de lente). Elk werk weet in welk jaar het gebeurde.
     - groeve: het verse, witte breukvlak vergrijst over ~8 jaar; gruis en blokken blijven liggen tot klaar(id)
     - geëffende of omgewoelde grond: kaal en bruin, het gras komt in ~3 jaar terug
     - gracht: de wallen begroeien in ~3 jaar
     - stronk: donkert, na 3 jaar rot en zakt hij in, na 6 jaar is hij weg (tenzij eerder gerooid)
     De versheid staat per cel in W.vers (0..1), de weergave tekent ze (spellaag, kanaal B). */
  let JAAR = 0; const stronken = [], versJaar = new Map();   // cel → [jaar0, duur]
  function maakStronk(x, y, z, r0, jaar0) { const sg2 = new V.Geo();
    sg2.prism(Array.from({ length: 7 }, (_, k) => [Math.cos(k / 7 * 6.283) * r0, Math.sin(k / 7 * 6.283) * r0]), -.2, .32, C('#5e4632'), M.HOUT, [0, 99], { topCol: C('#d8c296') });
    const m = new THREE.Mesh(sg2.geometry(), mat); m.position.set(x, y, z); m.castShadow = true; groep.add(m);
    const st = { m, jaar0, x, z, r0 }; stronken.push(st); return st; }
  // een stronk verweert: na 3 jaar rot en zakt hij in, na 6 jaar is hij weg; de kleur schuift naar grijsbruin
  function stronkVerweer(k, j) { const st = stronken[k], a = j - st.jaar0;
    st.m.scale.set(1, a >= 3 ? Math.max(.25, 1 - (a - 3) * .25) : 1, 1);
    if (a >= 6) { groep.remove(st.m); st.m.geometry.dispose(); stronken.splice(k, 1); return; }
    const col = st.m.geometry.getAttribute('color'); if (col && !st.c0) st.c0 = Float32Array.from(col.array);
    if (col) { const f = Math.min(1, a / 3) * .45; for (let q = 0; q < col.count; q++) { const r = st.c0[q * 3], g2 = st.c0[q * 3 + 1], b = st.c0[q * 3 + 2], gr = (r + g2 + b) / 3 * .7; col.setXYZ(q, r + (gr - r) * f, g2 + (gr - g2) * f, b + (gr - b) * f); } col.needsUpdate = true; } }
  function vers(c, f, duur = 3) {
    const w = W(); if (c == null || c < 0) return; if (!w.vers) w.vers = new Float32Array(w.N);
    if (f >= w.vers[c] - .01) { w.vers[c] = Math.max(w.vers[c], f); versJaar.set(c, [JAAR, duur, Math.max(f, versJaar.get(c)?.[2] || 0)]); w.verkeerV = (w.verkeerV || 0) + 1; }
  }
  function jaar(j) {
    const w = W(); if (j === JAAR) return; JAAR = j;
    if (w.vers) { for (const [c, [j0, duur, f0]] of versJaar) { const f = Math.max(0, f0 * (1 - (j - j0) / duur)); w.vers[c] = f; if (f <= 0) versJaar.delete(c); } w.verkeerV = (w.verkeerV || 0) + 1; }
    for (const [id, o] of grachten) if (o.opt) graaf(id, o.cellen, { ...o.opt, voortgang: o.v, opnieuw: true });
    for (let k = stronken.length - 1; k >= 0; k--) stronkVerweer(k, j);
  }

  /* ---------- ruïnes (spelwereld): kleine ruïnes en het puin voor de poort van het kasteel ---------- */
  const ruinMesh = new Map(); let puinMesh = null, puinV = 0;
  /* Kleine ruïnes. Zoals echte ruïnes vervallen: eerst het dak weg, dan brokkelt de muurkroon (getrapt, laag na laag), de rommelkern
     komt bloot, de hoekstenen en deuromlijstingen zijn het eerst weggehaald, lateien breken, bogen zakken; op de kroon groeit gras,
     vijg en kapper wortelen in de voegen; wat viel ligt als puin aan de voet en in het huis groeit een heuvel aarde. Het langst houden
     stand: de koepel van een apsis, het hydraulisch pleister van een stortbak, een torenhoek. */
  function ruineGeo(w, r) {
    const g = new V.Geo(), x0 = w.cx(r.cel), z0 = w.cz(r.cel), y0 = V.cellTop(w, r.cel), a = r.hoek || 0, ca = Math.cos(a), sa = Math.sin(a), af = r.af || 0;
    const P = (u, v) => [x0 + ca * u - sa * v, z0 + sa * u + ca * v];
    const steen = V.rockCol(w.geo[r.cel]).lerp(C('#cdb790'), .6).multiplyScalar(.92), r0 = r.id * 101 + 7, oud = r.ouder ?? .5, mt = r.maat ?? .5;
    const kern = steen.clone().multiplyScalar(.86).lerp(C('#a8957a'), .25);   // de blote kern: iets donkerder, niet zwart
    // een vrij gedraaid blok (gevallen stukken muur, boogstenen): midden, maten, draaiing om y, kanteling om de lengte- en dwarsas
    const blok = (cx, cy, cz, sx, sy, sz, yaw, rx, rz, col, m = M.DROOG) => {
      const cy_ = Math.cos(yaw), sy_ = Math.sin(yaw), cxr = Math.cos(rx), sxr = Math.sin(rx), czr = Math.cos(rz), szr = Math.sin(rz);
      const T = (u, v, w2) => { let X = u * czr - v * szr, Y = u * szr + v * czr, Z = w2; const Y2 = Y * cxr - Z * sxr, Z2 = Y * sxr + Z * cxr; return [cx + X * cy_ - Z2 * sy_, cy + Y2, cz + X * sy_ + Z2 * cy_]; };
      const hx = sx / 2, hy = sy / 2, hz = sz / 2, q = [T(-hx, -hy, -hz), T(hx, -hy, -hz), T(hx, -hy, hz), T(-hx, -hy, hz), T(-hx, hy, -hz), T(hx, hy, -hz), T(hx, hy, hz), T(-hx, hy, hz)];
      const ref = g.ref; g.ref = [cx, cy, cz];
      for (const [A, B, Cc, D] of [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]]) g.quad(q[A], q[B], q[Cc], q[D], col, m, [0, 99]);
      g.ref = ref; };
    // een muur als rij kolommen van een halve meter, elk met zijn eigen breukhoogte (getrapt per laag van ~30 cm). Openingen: deur
    // (gat tot de grond, latei als de muur hoog genoeg is) en raam (gat tussen 1,1 en 1,8 m). Op de kroon gras of de blote kern.
    const muur = (u0, v0, u1, v1, hoogte, o = {}) => {
      const L = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(L / .5)), an = Math.atan2(v1 - v0, u1 - u0) + a, dik = o.dik || .55, kol = o.kleur || steen;
      for (let k = 0; k < n; k++) {
        const t = (k + .5) / n, u = u0 + (u1 - u0) * t, v = v0 + (v1 - v0) * t, [x, z] = P(u, v);
        let h = Math.max(.15, hoogte(t, k) * (1 - af * .85) + (hh(r0 + k * 13 + Math.round(u0 * 7)) - .5) * .45); h = Math.max(.15, Math.round(h / .3) * .3 + (hh(r0 + k * 3) - .5) * .08);
        const yb = gy(x, z) - .3, yt = (o.basis ?? y0) + h; if (yb < (o.basis ?? y0) - 1.9) continue;   // aan een kloofrand is de muur mee naar beneden gestort
        const c1 = kol.clone().multiplyScalar(.88 + hh(r0 + k * 7) * .16);
        const top = hh(r0 + k * 17) < oud * .7 ? { topCol: C('#9a9468'), topMat: M.GRAS } : { topCol: kern.clone().multiplyScalar(.95 + hh(k) * .1), topMat: M.DROOG };
        const deur = o.deur && t > o.deur[0] && t < o.deur[1], raam = o.raam && t > o.raam[0] && t < o.raam[1];
        if (deur) { if (yt > (o.basis ?? y0) + 2.4) { g.box(x, z, (o.basis ?? y0) + 2.0, yt, L / n + .02, dik, an, c1, M.DROOG, [0, 99], top); if (k === Math.ceil(o.deur[0] * n)) g.box(x, z, (o.basis ?? y0) + 1.85, (o.basis ?? y0) + 2.05, (o.deur[1] - o.deur[0]) * L + .5, dik + .04, an, C('#6a5a48'), M.HOUT, [0, 99]); } continue; }
        if (raam && yt > (o.basis ?? y0) + 1.9) { g.box(x, z, yb, (o.basis ?? y0) + 1.1, L / n + .02, dik, an, c1, M.DROOG, [0, 99], {}); g.box(x, z, (o.basis ?? y0) + 1.8, yt, L / n + .02, dik, an, c1, M.DROOG, [0, 99], top); continue; }
        // de deklaag is aan de voet vaak weggeroofd: dan zie je de kern (donkerder, ruwer)
        const geroofd = hh(r0 + k * 29) < .25 * oud;
        if (geroofd && yt - yb > 1) { g.box(x, z, yb, yb + .9, L / n + .02, dik * .8, an, kern, M.DROOG, [0, 99], {}); g.box(x, z, yb + .9, yt, L / n + .02, dik, an, c1, M.DROOG, [0, 99], top); }
        else g.box(x, z, yb, yt, L / n + .02, dik, an, c1, M.DROOG, [0, 99], top);
      }
    };
    // puin: brokken en gruis aan de voet, meer waar de muur het diepst gebroken is; gevallen stukken muur liggen gekanteld
    const puin = (n, rx, rz, groot = 0) => { n = Math.round(n * (1 - af * .7));
      for (let k = 0; k < n; k++) { const u = (hh(r0 + k * 3) - .5) * rx * 2, v = (hh(r0 + k * 5 + 1) - .5) * rz * 2, [x, z] = P(u, v), y = gy(x, z), sz = .16 + hh(r0 + k * 11) * .32;
        g.prism(Array.from({ length: 5 }, (_, q) => [x + Math.cos(q * 1.26 + k) * sz, z + Math.sin(q * 1.26 + k) * sz * .8]), y - .08, y + sz * .6, steen.clone().multiplyScalar(.78 + hh(r0 + k) * .2), M.ROTSTOP, [0, 99], {}); }
      for (let k = 0; k < Math.round(groot * (1 - af)); k++) { const u = (hh(r0 + k * 41) - .5) * rx * 1.8, v = (hh(r0 + k * 43) - .5) * rz * 1.8, [x, z] = P(u, v), sx = .9 + hh(r0 + k * 47) * 1.1;
        blok(x, gy(x, z) + .2, z, sx, .55, .5, a + hh(k * 9) * 3, (hh(k * 51) - .5) * .7, (hh(k * 53) - .5) * .5, steen.clone().multiplyScalar(.85), M.DROOG); } };
    // een heuvel aarde met gras in een huis zonder dak: wat de wind en de regen er eeuwenlang in brachten
    const heuvel = (rx, rz, hoog) => { const y = gy(x0, z0); g.prism(Array.from({ length: 8 }, (_, q) => { const [x, z] = P(Math.cos(q * .785) * rx, Math.sin(q * .785) * rz); return [x, z]; }), y - .2, y + hoog, C('#8a7a5a'), M.AARDE, [0, 99], { topCol: C('#a39a6e'), topMat: M.GRAS }); };

    const A = 2.1 + mt * 1.2, B = 1.7 + mt * .8;
    if (r.soort === 'half') {   // half ingestort: de achtermuur nog hoog met een stuk geveltop, zijmuren aflopend, voorkant met deurgat
      muur(-A, -B, A, -B, t => 2.9 + Math.sin(t * Math.PI) * .9 - Math.abs(t - .5) * 1.2, { raam: [.62, .74] });
      muur(-A, -B, -A, B, t => 2.7 - t * 1.9);
      muur(A, -B, A, B, t => 1.9 - t * 1.4);
      muur(-A, B, A, B, t => .5 + hh(r0 + Math.round(t * 9)) * .9 + (t < .3 ? 1.2 : 0), { deur: [.42, .62] });
      for (let k = 0; k < 2; k++) { const [x1, z1] = P(-1.8 + k * 2.2, -1.6), [x2, z2] = P(-.6 + k * 2.4, 1.2); const yA = y0 + 1.4 - k * .6, yB = y0 + .15;
        const L = Math.hypot(x2 - x1, z2 - z1), an = Math.atan2(z2 - z1, x2 - x1), sl = Math.atan2(yA - yB, L);
        blok((x1 + x2) / 2, (yA + yB) / 2, (z1 + z2) / 2, L, .16, .16, an, 0, sl, C('#4e3b2a'), M.HOUT); }
      if (oud > .5) heuvel(A * .55, B * .5, .35);
      puin(34, 4, 3.5, 2);
    } else if (r.soort === 'grond') {   // alleen de fundering: een rechthoek van een halve meter, het binnenste vol aarde en gras
      for (const [u0, v0, u1, v1] of [[-A, -B, A, -B], [A, -B, A, B], [A, B, -A, B], [-A, B, -A, -B]]) muur(u0, v0, u1, v1, () => .25 + hh(r0 + u0 * 9 + v1 * 5) * .45, { deur: u0 === A && v0 === B ? [.35, .55] : null });
      heuvel(A * .7, B * .65, .22);
      puin(12, 3.5, 3);
    } else if (r.soort === 'muren') {   // de hoek van een huis of een erfmuur, soms met een stuk van een derde muur
      muur(-A, -B, A, -B, t => .6 + Math.sin(t * 2.4 + 1) * .9 + .3);
      muur(-A, -B, -A, B, t => 1.3 - t * 1.0);
      if (mt > .5) muur(A, -B, A, B * .2, t => .8 - t * .5);
      { const [x, z] = P(.4, B); g.box(x, z, gy(x, z) - .1, gy(x, z) + .1, 1.1, .45, a, steen.clone().multiplyScalar(.95), M.ROTSTOP, [0, 99]); }
      puin(18, 3.5, 3, 1);
    } else if (r.soort === 'terras') {   // een oude terrasmuur langs de hoogtelijn, droog gestapeld, met bressen waar ze uitzakte
      const L = 3.4 + mt * 2.2, n = Math.round(L * 2 / .5); const hu = [Math.cos(a - Math.PI / 2), Math.sin(a - Math.PI / 2)];   // bergaf
      for (let k = 0; k < n; k++) { const t = (k + .5) / n, u = -L + 2 * L * t, [xm, zm] = P(u, 0), x = xm + hu[0] * 1.2, z = zm + hu[1] * 1.2;
        const ylo = Math.min(gy(x, z), gy(x + hu[0] * .8, z + hu[1] * .8)) - .2, yhi = Math.max(gy(x - hu[0] * .8, z - hu[1] * .8), ylo + .5) + .05;
        const bres = Math.sin(t * 9 + r0) * .5 + hh(r0 + k) * .6 > .85 - oud * .3;
        const top = bres ? ylo + .25 + hh(k) * .3 : yhi - hh(r0 + k * 5) * .25 * oud;
        g.box(x, z, ylo, top, .52, .6, a, steen.clone().multiplyScalar(.84 + hh(r0 + k * 7) * .18), M.DROOG, [0, 99], { topCol: oud > .4 && hh(k * 3) < .5 ? C('#9a9468') : steen.clone().multiplyScalar(.8), topMat: oud > .4 && hh(k * 3) < .5 ? M.GRAS : M.ROTSTOP });
        if (bres) for (let q = 0; q < 3; q++) { const d = .5 + q * .45 + hh(k * 7 + q) * .3, xs = x + hu[0] * d + (hh(q + k) - .5) * .4, zs = z + hu[1] * d, ys = gy(xs, zs), sz = .18 + hh(k + q * 3) * .2;
          g.prism(Array.from({ length: 5 }, (_, e) => [xs + Math.cos(e * 1.26 + q) * sz, zs + Math.sin(e * 1.26 + q) * sz * .8]), ys - .06, ys + sz * .55, steen.clone().multiplyScalar(.82), M.ROTSTOP, [0, 99], {}); } }
    } else if (r.soort === 'muurlijn') {   // een stuk van de buitenste ringmuur, de helling af, met bressen en de stomp van een toren
      const pts = r.cellen.map(c => [w.cx(c), w.cz(c)]), mid = pts.length >> 1;
      for (let k = 0; k + 1 < pts.length; k++) { const [xa, za] = pts[k], [xb, zb] = pts[k + 1], L = Math.hypot(xb - xa, zb - za), an = Math.atan2(zb - za, xb - xa), n = Math.max(1, Math.round(L / .6));
        for (let q = 0; q < n; q++) { const t = (q + .5) / n, x = xa + (xb - xa) * t, z = za + (zb - za) * t, yb = gy(x, z) - .4, f = (k + t) / pts.length;
          if (yb + .4 < Math.min(gy(xa, za), gy(xb, zb)) - 1.6) continue;   // waar de grond wegvalt (kloof, wand) is de muur mee naar beneden gestort: geen muur van de kloofbodem op
          const ruis = Math.sin(f * 17 + r0) * .5 + .5, bres = hh(r0 + k * 13 + q) < .12 || Math.sin(f * 7.3 + r0 * .3) > .82;
          let h = bres ? .3 + hh(q) * .4 : (.8 + ruis * 2.6 + (1 - f) * 1.2) * (1 - af * .8); h = Math.round(h / .35) * .35 + .1;
          g.box(x, z, yb, gy(x, z) + h, L / n + .04, 1.5, an, steen.clone().multiplyScalar(.86 + hh(k * 31 + q) * .16), M.DROOG, [0, 99], { topCol: hh(q * 7 + k) < .6 ? C('#9a9468') : kern, topMat: hh(q * 7 + k) < .6 ? M.GRAS : M.DROOG }); } }
      if (pts.length >= 5) { const [tx, tz] = pts[mid], ty = gy(tx, tz), s2 = 1.9;
        for (let e = 0; e < 4; e++) { const an = e * Math.PI / 2 + .3, n = 7; for (let q = 0; q < n; q++) { const t = (q + .5) / n - .5, ox = Math.cos(an) * s2 - Math.sin(an) * t * s2 * 2, oz = Math.sin(an) * s2 + Math.cos(an) * t * s2 * 2, h = [3.8, 2.4, 1.1, 1.8][e] * (1 - af * .8) - Math.abs(t) * (e === 0 ? 1.4 : .6) + hh(q + e * 9) * .5;
          g.box(tx + ox, tz + oz, gy(tx + ox, tz + oz) - .4, ty + Math.max(.3, Math.round(h / .35) * .35), s2 * 2 / n + .03, .9, an + Math.PI / 2, steen.clone().multiplyScalar(.9 + hh(q * 5 + e) * .12), M.DROOG, [0, 99], { topCol: kern, topMat: M.DROOG }); } } }
      for (let k = 0; k < Math.round(30 * (1 - af)); k++) { const c = pts[Math.floor(hh(r0 + k * 7) * pts.length)], x = c[0] + (hh(k * 3) - .5) * 4, z = c[1] + (hh(k * 5) - .5) * 4, y = gy(x, z), sz = .2 + hh(k * 11) * .35;
        g.prism(Array.from({ length: 5 }, (_, q) => [x + Math.cos(q * 1.26 + k) * sz, z + Math.sin(q * 1.26 + k) * sz * .8]), y - .08, y + sz * .6, steen.clone().multiplyScalar(.8), M.ROTSTOP, [0, 99], {}); }
      for (let k = 0; k < 3; k++) { const c = pts[Math.floor(hh(r0 + k * 19) * pts.length)], x = c[0] + (hh(k * 23) - .5) * 3, z = c[1] + (hh(k * 29) - .5) * 3; blok(x, gy(x, z) + .3, z, 1.6 + hh(k) * .8, .7, 1.2, hh(k * 3) * 3, (hh(k * 7) - .5) * .9, (hh(k * 9) - .5) * .6, steen.clone().multiplyScalar(.85)); }
    } else if (r.soort === 'toren' && (r.cel * 2654435761 >>> 0) % 2) {   // ronde uitkijktoren: een gespleten cilinder, de hoge flank aan de bergkant
      const Rt = 2.6, nT = 16, steenT = steen;
      for (let k = 0; k < nT; k++) { const th = (k + .5) / nT * 6.2832, d = Math.abs(((th - 1.2 + 9.42) % 6.2832) - 3.1416) / 3.1416, h = .5 + Math.pow(1 - d, 1.6) * 6.6 + hh(k) * .5, [x, z] = P(Math.cos(th) * Rt, Math.sin(th) * Rt);
        if (k === 9 || k === 10) { g.box(x, z, gy(x, z) - .3, y0 + .3, 1.1, 1, a + th + Math.PI / 2, steenT.clone().multiplyScalar(.9), M.DROOG, [0, 99], { topCol: kern, topMat: M.DROOG }); continue; }   // de deur: tot op de drempel
        g.box(x, z, gy(x, z) - .3, y0 + h, 1.12, 1, a + th + Math.PI / 2, steenT.clone().multiplyScalar(.9 + hh(k * 3) * .1), M.DROOG, [0, 99], { topCol: kern, topMat: M.DROOG }); }
      puin(60, 5, 5, 4);
    } else if (r.soort === 'toren') {   // uitkijktoren: één hoek staat nog hoog, de rest is tot op een paar meter afgebroken
      const S2 = 2.3, hoek = [6.8, 3.6, 1.4, 2.2];
      for (let e = 0; e < 4; e++) { const c0 = [[-S2, -S2], [S2, -S2], [S2, S2], [-S2, S2]][e], c1 = [[-S2, -S2], [S2, -S2], [S2, S2], [-S2, S2]][(e + 1) % 4], h0 = hoek[e], h1 = hoek[(e + 1) % 4];
        muur(c0[0], c0[1], c1[0], c1[1], t => (h0 + (h1 - h0) * t) * (1 - .3 * Math.sin(t * Math.PI)) , { dik: 1.0, raam: e === 0 ? [.4, .52] : null, deur: e === 2 ? [.4, .6] : null }); }
      puin(60, 5, 5, 4);
    } else if (r.soort === 'kapel') {   // een kapel: schip zonder dak, de apsis (oosten) staat het hoogst, binnen nog wat wit pleister
      const L = 2.8 + mt * .8, Bk = 1.8 + mt * .4, wit = PAL.kalk.clone().lerp(C('#f2ece0'), .6);
      muur(-L, -Bk, L, -Bk, t => 1.4 + t * 1.4 + Math.sin(t * 7 + r0) * .4);
      muur(-L, Bk, L, Bk, t => .9 + t * 1.8 + Math.sin(t * 5 + r0) * .5, { raam: [.55, .66] });
      muur(-L, -Bk, -L, Bk, t => 2.2 + Math.sin(t * Math.PI) * 1.2 - (t > .35 && t < .65 ? 2 : 0), { deur: [.38, .62] });
      const nA = 11; for (let k = 0; k < nA; k++) { const th = -Math.PI / 2 + (k + .5) / nA * Math.PI, u = L + Math.cos(th) * Bk * .95, v = Math.sin(th) * Bk * .95, [x, z] = P(u, v), h = (3.7 - Math.abs(Math.sin(th)) * .6) * (1 - af * .8) + hh(k) * .2;
        g.box(x, z, gy(x, z) - .3, y0 + h, .62, .6, a + th + Math.PI / 2, (k > 2 && k < nA - 3 ? wit : steen).clone().multiplyScalar(.92 + hh(k * 3) * .1), M.DROOG, [0, 99], { topCol: kern, topMat: M.DROOG }); }
      // de aanzet van de halve koepel boven de apsis: enkele gekantelde stenen die naar binnen hellen
      for (let k = 2; k < nA - 2; k++) { const th = -Math.PI / 2 + (k + .5) / nA * Math.PI, u = L + Math.cos(th) * Bk * .75, v = Math.sin(th) * Bk * .75, [x, z] = P(u, v);
        blok(x, y0 + 3.85, z, .55, .35, .5, a + th, 0, -.5, steen.clone().multiplyScalar(.9)); }
      puin(26, L + 1, Bk + 1.5, 1);
    } else if (r.soort === 'stortbak') {   // stortbak: een rechthoekig bekken met roze hydraulisch pleister, de tongewelf half ingestort
      const L = 1.7 + mt * .6, Bs = 1.15, roze = C('#c9a493');
      for (const [u0, v0, u1, v1] of [[-L, -Bs, L, -Bs], [L, -Bs, L, Bs], [L, Bs, -L, Bs], [-L, Bs, -L, -Bs]]) muur(u0, v0, u1, v1, () => .75 + hh(r0 + u0 * 3) * .2, { dik: .5, kleur: roze.clone().lerp(steen, .35) });
      { const [x, z] = P(0, 0); g.box(x, z, gy(x, z) - .3, y0 + .2, L * 2 - .5, Bs * 2 - .5, a, roze.clone().multiplyScalar(.78), M.PLEISTER, [0, 99], { topCol: C('#6f7d72'), topMat: M.GRIND }); }   // bodem met wat stilstaand water en slib
      const nb2 = 9, Lv = L * (1 - mt * .5) * 1.1; for (let k = 0; k < nb2; k++) { const th = (k + .5) / nb2 * Math.PI, v = Math.cos(th) * Bs, y = y0 + .75 + Math.sin(th) * Bs * .9;
        if (hh(r0 + k) < .2) continue; const [x, z] = P(-L + Lv / 2, v); blok(x, y, z, Lv, .28, .42, a, th - Math.PI / 2, 0, steen.clone().multiplyScalar(.88)); }
      puin(10, 3, 2.5, 1);
    } else if (r.soort === 'dorsvloer') {   // dorsvloer: een ronde vloer van platte stenen met een rand van rechtop gezette platen, het gras kruipt erover
      const Rr = 3.3; for (let k = 0; k < 40; k++) { const rr = Math.sqrt(hh(r0 + k * 3)) * (Rr - .3), th = hh(r0 + k * 5) * 6.283, x = x0 + Math.cos(th) * rr, z = z0 + Math.sin(th) * rr; if (hh(k * 7) < oud * .45) continue; const y = gy(x, z), sz = .35 + hh(k * 9) * .25;
        g.prism(Array.from({ length: 6 }, (_, q) => [x + Math.cos(q * 1.047 + k) * sz, z + Math.sin(q * 1.047 + k) * sz]), y - .05, y + .05, steen.clone().multiplyScalar(.95 + hh(k) * .1), M.PLAVEI, [0, 99], {}); }
      const nR = 28; for (let k = 0; k < nR; k++) { if (hh(r0 + k * 11) < .2 + oud * .2) continue; const th = k / nR * 6.283, x = x0 + Math.cos(th) * Rr, z = z0 + Math.sin(th) * Rr, y = gy(x, z);
        blok(x, y + .15, z, .7, .45, .18, th + Math.PI / 2, (hh(k) - .5) * .3, 0, steen.clone().multiplyScalar(.9)); }
    }
    return g.geometry();
  }
  function puinGeo(w, v) {
    const f = w.fort; if (!f || f.gate < 0 || v >= 1) return null;
    // de puinkegel ligt voor de poort, tussen de poortcel en het fort; hij slinkt en zakt uiteen naarmate er geruimd wordt
    const gc = f.gate; let fc = -1; for (const j of w.nb[gc]) if (w.kind[j] === K.FORT) { fc = j; break; }
    const gx = w.cx(gc), gz = w.cz(gc), mx = fc >= 0 ? gx * .62 + w.cx(fc) * .38 : gx, mz = fc >= 0 ? gz * .62 + w.cz(fc) * .38 : gz;
    const g = new V.Geo(), steen = PAL.kalk.clone().multiplyScalar(.86), rest = 1 - v, R0 = 4.6 * Math.sqrt(rest) + .9, H = 4.6 * Math.sqrt(rest);
    // dichte kegel: lagen van blokken, onderaan breed, bovenaan smal, met enkele grote brokken muur erin
    const lagen = Math.max(1, Math.round(7 * rest)); let k = 0;
    for (let l = 0; l < lagen; l++) { const f = l / lagen, rl = R0 * (1 - f * .85), yl = H * f, n = Math.round(10 + rl * rl * 2.2);
      for (let q = 0; q < n; q++, k++) { const t = hh(k * 3 + 1), a2 = hh(k * 7 + 2) * 6.283, rr = Math.sqrt(t) * rl, x = mx + Math.cos(a2) * rr, z = mz + Math.sin(a2) * rr;
        const big = k % 11 === 0, sx = big ? 1.3 : .5 + hh(k * 11) * .4, sy = big ? .8 : .3 + hh(k * 13) * .25, yb = gy(x, z) + yl * (1 - .5 * rr / Math.max(rl, .1)) + sy * .2;
        g.box(x, z, yb - sy, yb, sx, sx * .75, a2, steen.clone().multiplyScalar(.8 + hh(k) * .22), M.ROTSTOP, [0, 99]); } }
    // gruis onderaan als zachte aanloop
    if (rest > .05) g.prism(Array.from({ length: 9 }, (_, q) => [mx + Math.cos(q * .698) * R0 * 1.05, mz + Math.sin(q * .698) * R0 * 1.05]), gy(mx, mz) - .2, gy(mx, mz) + H * .14, steen.clone().multiplyScalar(.72), M.GRIND, [0, 99], { topCol: steen.clone().multiplyScalar(.78), topMat: M.GRIND });
    return g.geometry();
  }
  function ruinesTekenen() {
    const w = W(); for (const m of ruinMesh.values()) { groep.remove(m); m.geometry.dispose(); } ruinMesh.clear();
    if (!w.ruines) return;
    for (const r of w.ruines) { if (r.soort === 'kasteel') continue; const m = new THREE.Mesh(ruineGeo(w, r), mat); m.castShadow = m.receiveShadow = true; m.userData.pick = 'ruine'; m.userData.id = r.id; groep.add(m); ruinMesh.set(r.id, m); }
    puin(0, w.fort?.puin != null ? 1 - w.fort.puin : 0, true);
  }
  // het puin voor de poort ruimen: voortgang 0 = alles ligt er nog, 1 = de poort is vrij
  function puin(id, voortgang = 1, stil) {
    const w = W(); if (!w.fort) return; const v = Math.max(0, Math.min(1, voortgang)); if (!stil && Math.abs(v - puinV) < .01 && puinMesh) return;
    if (!stil && v > puinV && w.fort.gate >= 0) { const x = w.cx(w.fort.gate), z = w.cz(w.fort.gate); klank('stenen', x, z, .8); stof(x, gy(x, z), z, 3, .8); }
    puinV = v; w.fort.puin = 1 - v;
    if (puinMesh) { groep.remove(puinMesh); puinMesh.geometry.dispose(); puinMesh = null; }
    const g = puinGeo(w, v); if (g) { puinMesh = new THREE.Mesh(g, mat); puinMesh.castShadow = puinMesh.receiveShadow = true; groep.add(puinMesh); }
  }
  // stenen uit een ruïne halen: 0..1 van wat er staat; de muren brokkelen af en het puin slinkt
  function ruineAf(cel, v) {
    const w = W(), r = (w.ruines || []).find(q => q.cel === cel || q.cellen.includes(cel)); if (!r || r.soort === 'kasteel') return null;
    const nv = Math.max(0, Math.min(1, v)); if (nv > (r.af || 0)) { const x = w.cx(r.cel), z = w.cz(r.cel); klank('stenen', x, z, .6); strooi(x, gy(x, z) + .5, z, 10, GRUIS, 1.5); }
    r.af = nv; const m = ruinMesh.get(r.id); if (m) { m.geometry.dispose(); m.geometry = ruineGeo(w, r); }
    return r;
  }

  function figurenTekenen(dt) {
    KLOK += dt; if (!taken.length && !figsAan) return; FIG.group.visible = true; FIG.begin(); for (const o of taken) o.figs && o.figs(FIG, KLOK); FIG.eind(); figsAan = taken.length > 0; if (!figsAan) FIG.group.visible = false;
    for (let k = taken.length - 1; k >= 0; k--) if (['weg', 'stronk', 'stam'].includes(taken[k].fase) && !taken[k].stukken) taken.splice(k, 1); else if (taken[k].fase === 'weg') taken.splice(k, 1);
  }
  /* ---------- bewaren en terugzetten ----------
     api.ingreep.staat() → gewone data (JSON-baar) met alles wat de ingrepen aan de wereld veranderden: het terrein van groeves en effeningen
     (ook afgeronde, na klaar(id)), lopende werven met hun voortgang, grachten (met water en ouderdom), stronken, kuiltjes, gestapelde
     stamstukken, cellen zonder gras, ruineAf en het puin voor de poort, versheid (W.vers) en verkeer (W.verkeer), en het jaar.
     api.ingreep.herstel(staat) zet dat meteen terug, zonder animatie, geluid of stof. Bedoeld bij het laden, op een vers gemaakte wereld
     met hetzelfde zaad (of op dezelfde wereld: wat er al veranderd was, wordt eerst teruggedraaid).
     Niet bewaard: werk dat op dat moment nog bezig is (een vallende boom, een stam die gezaagd of gedragen wordt, een struik die
     uitgetrokken wordt). Die boom is al uit W.trees en zijn stronk staat er; het spel geeft de klus na het laden opnieuw of boekt hem af.
     De gevelde en uitgetrokken bomen zelf en de plantengroei zitten in api.groei.staat() (W.trees). */
  const r3 = v => Math.round(v * 1000) / 1000;
  function staat() {
    const w = W(), vk = [];
    if (w.verkeer) for (let i = 0; i < w.verkeer.length; i++) if (w.verkeer[i] > .002) vk.push(i, r3(w.verkeer[i]));
    return { v: 1, jaar: JAAR,
      terrein: [...orig.keys()].map(c => [c, w.lev[c], r3(w.hm[c]), w.kind[c], w.leveled[c]]),
      werven: [...werven].map(([id, o]) => ({ id, soort: o.soort, cellen: o.cellen, lev: o.lev, kind: o.kind, hm: o.hm, lv: o.lv, niveau: o.niveau, diepte: o.diepte, v: o.v, d: o.d })),
      grachten: [...grachten].map(([id, o]) => ({ id, cellen: o.cellen, v: o.v, water: o.metWater, jaar0: o.jaar0, opt: o.opt })),
      stronken: stronken.map(q => [r3(q.x), r3(q.z), r3(q.r0), q.jaar0]),
      kuilen: kuilen.map(q => [r3(q.x), r3(q.z), r3(q.r)]),
      stapels: stapels.map(q => [r3(q.d.position.x), r3(q.d.position.y), r3(q.d.position.z), r3(q.d.rotation.y), r3(q.r), r3(q.pl)]),
      props: [...propsCel.s],
      vers: [...versJaar].map(([c, [j0, duur, f0]]) => [c, j0, duur, r3(f0)]),
      ruines: (w.ruines || []).filter(r => r.af).map(r => [r.id, r3(r.af)]), puin: r3(puinV),
      verkeer: w.verkeer ? { n: w.verkeer.length, l: vk } : null };
  }
  function allesWeg() {
    const w = W(), weg = m => { if (!m) return; groep.remove(m); m.parent?.remove(m); m.traverse?.(q => q.geometry?.dispose()); };
    for (const o of vallend) { weg(o.voet); weg(o.log); } vallend.length = 0;
    for (const o of getrokken) weg(o.voet); getrokken.length = 0;
    for (const j of zaagwerk) { weg(j.o.log); for (const st of j.stukken) weg(st.drag); } zaagwerk.length = 0; taken.length = 0;
    for (const q of stronken) weg(q.m); stronken.length = 0;
    for (const q of kuilen) weg(q.m); kuilen.length = 0;
    for (const q of stapels) weg(q.d); stapels.length = 0;
    for (const o of werven.values()) weg(o.rest); werven.clear();
    for (const o of grachten.values()) { weg(o.mesh); weg(o.water); } grachten.clear();
    versJaar.clear(); if (w.vers) w.vers.fill(0);
    const cel = [...orig.keys()]; for (const [c, [lev, hm, kind, lv]] of orig) { w.lev[c] = lev; w.hm[c] = hm; w.kind[c] = kind; w.leveled[c] = lv; } orig.clear();
    return cel;
  }
  function herstel(st) {
    const w = W(); if (!st) return false;
    const fouten = [], deel = (naam, f) => { try { f(); } catch (e) { fouten.push(naam + ': ' + e.message); console.warn('ingreep.herstel', naam, e); } };
    const terug = allesWeg(); JAAR = st.jaar ?? 0;
    deel('props', () => { propsCel.s.clear(); if (st.props?.length) propsWeg(st.props); });
    // terrein: eerst wat afgerond is, dan de lopende werven (die tekenen hun resten opnieuw)
    const cellen = new Set(terug);
    deel('terrein', () => { for (const [c, lev, hm, kind, lv] of st.terrein || []) { onthoud(w, [c]); w.lev[c] = lev; w.hm[c] = hm; w.kind[c] = kind; w.leveled[c] = lv; cellen.add(c); } });
    for (const q of st.werven || []) deel('werf ' + q.id, () => {
      const o = { soort: q.soort, cellen: q.cellen.slice(), lev: q.lev, kind: q.kind, hm: q.hm, lv: q.lv, niveau: q.niveau, diepte: q.diepte, d: -1, v: -1, rest: null };
      for (let k = 0; k < o.cellen.length; k++) { const c = o.cellen[k]; if (!orig.has(c)) orig.set(c, [q.lev[k], q.hm ? q.hm[k] : w.hm[c], q.kind ? q.kind[k] : w.kind[c], q.lv ? q.lv[k] : w.leveled[c]]); }
      werven.set(q.id, o); (q.soort === 'hak' ? hak : effen)(q.id, o.cellen, { voortgang: q.v, stil: true });
      for (const c of o.cellen) cellen.delete(c); });
    deel('herbouw', () => { if (cellen.size) herbouwCellen(rondom(w, [...cellen])); });
    for (const q of st.grachten || []) deel('gracht ' + q.id, () => { const o = graaf(q.id, q.cellen, { ...(q.opt || {}), voortgang: q.v, water: q.water, stil: true }); o.jaar0 = q.jaar0;
      graaf(q.id, q.cellen, { ...(q.opt || {}), voortgang: q.v, water: q.water, stil: true, opnieuw: true }); if (q.water) o.vul = 1; });
    deel('stronken', () => { for (const [x, z, r0, j0] of st.stronken || []) maakStronk(x, gy(x, z), z, r0, j0); for (let k = stronken.length - 1; k >= 0; k--) stronkVerweer(k, JAAR); });
    deel('kuilen', () => { for (const [x, z, r] of st.kuilen || []) kuiltje(x, z, r); });
    deel('stapels', () => { for (const [x, y, z, ry, r, pl] of st.stapels || []) { const g = new V.Geo();
      g.prism(Array.from({ length: 7 }, (_, j) => [Math.cos(j / 7 * 6.283) * r, Math.sin(j / 7 * 6.283) * r]), 0, pl - .05, C('#6b5038'), M.HOUT, [0, 99], { topCol: C('#d8c296') });
      const m = new THREE.Mesh(g.geometry(), mat); m.castShadow = true; m.rotation.z = -Math.PI / 2; m.position.set(-pl / 2, 0, 0);
      const d = new THREE.Group(); d.add(m); d.position.set(x, y, z); d.rotation.y = ry; groep.add(d); stapels.push({ d, r, pl }); } });
    deel('vers', () => { if (!w.vers) w.vers = new Float32Array(w.N);
      for (const [c, j0, duur, f0] of st.vers || []) { const f = Math.max(0, f0 * (1 - (JAAR - j0) / duur)); if (f <= 0) continue; versJaar.set(c, [j0, duur, f0]); w.vers[c] = f; } });
    deel('verkeer', () => { if (st.verkeer) { const a = new Float32Array(st.verkeer.n); for (let k = 0; k < st.verkeer.l.length; k += 2) a[st.verkeer.l[k]] = st.verkeer.l[k + 1]; w.verkeer = a; } });
    w.verkeerV = (w.verkeerV || 0) + 1;
    deel('ruines', () => { const af = new Map(st.ruines || []); for (const r of w.ruines || []) r.af = af.get(r.id) || 0; if (w.fort) w.fort.puin = 1 - (st.puin || 0); ruinesTekenen(); });
    return fouten.length ? { ok: false, fouten } : true;
  }
  function update(dt) { if (getrokken.length) trekUpdate(dt); if (zaagwerk.length) zaagUpdate(dt); figurenTekenen(dt); if (vallend.length) bomenUpdate(dt); if (grachten.size) grachtWater(dt); if (deel.length || wolk.length) deeltjes(dt); }
  // ruïnes waarop een huis verder gebouwd wordt: niet meer apart tekenen (de bouwplaats tekent de oude muren onder het huis)
  function ruineBebouwd(ids) { for (const [id, m] of ruinMesh) m.visible = !ids.has(id); }
  return { ruineBebouwd, groep, vel, trek, ruim, propsWeg, hak, effen, graaf, grachtWeg, klaar, bomenBij, update, ruinesTekenen, puin, ruineAf, jaar, staat, herstel, get jaarNu() { return JAAR; }, get vallend() { return vallend.length; } };
}
