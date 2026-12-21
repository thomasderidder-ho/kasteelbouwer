/* Kasteelbouwer – het leven rond je burcht. De regels staan in reactie.js (pure data); hier lopen ze in beeld.
   Bewoners lopen elke dag van huis naar werk. Bouw je een muur over hun pad, dan wachten ze ervoor en keren terug.
   Dragers brengen elke nieuwe steen vanaf de groeve. Wie in de buurt is, blijft even kijken.
   Na een gelukte proef, en in vrij bouwen na elke zes stenen, groeit de nederzetting tegen de burcht: huizen, een plein, een kraam.
   Een kudde graast aan de beschermde kant. 's Nachts gaat iedereen naar huis, behalve wie bij een fakkel woont. */
import * as R from './reactie.js';
import { rng, isWater, nb6, lightSources, litBy, dist } from './core.js';

const SPEED = 1.15, SHEEP_SPEED = .45, MAX_PEOPLE = 14, MAX_DRAGERS = 3;

export class Leven {
  constructor(view) { this.view = view; this.people = []; this.dragers = []; this.sheep = []; this.mem = { huizen: [], plein: [], kraam: -1, gen: 0 }; }

  /* echt: gegroeide huizen worden deel van de bouwplaats (vrij bouwen) of alleen beeld (levels) */
  start(lv, s, opt = {}) {
    this.stop(); this.lv = lv; this.s = s; this.echt = !!opt.echt; this.R = rng(lv.seed * 31 + 7); this.stenen = 0;
    this.mem = opt.mem ? JSON.parse(JSON.stringify(opt.mem)) : { huizen: [], plein: [], kraam: -1, gen: 0 };
    this.mem.huizen = this.mem.huizen.filter(i => i < lv.N);
    if (!this.echt) this.view.setGrowth(this.mem);
    else this.view.setGrowth({ plein: this.mem.plein, kraam: this.mem.kraam }); // de huizen zitten al in de kaart
    const P = R.bewonersVan(lv, this.R).filter(p => this.echt || p.job !== 'dorpeling'); // dorpelingen van een level staan klaar voor de zandstorm
    const fields = this.fields();
    for (let k = 0; P.length < 3 && k < 3 && fields.length && lv.entries.length; k++) P.push({ id: 100 + k, home: lv.entries[Math.floor(this.R() * lv.entries.length)], work: fields[Math.floor(this.R() * fields.length)], job: 'boer' });
    for (const p of P.slice(0, MAX_PEOPLE)) this.addPerson(p, this.R());
    const nSheep = Math.min(6, Math.max(3, Math.round(lv.N / 40)));
    for (let k = 0; k < nSheep; k++) this.sheep.push({ f: this.view.sheep(), cell: -1, pts: null, t: 0, wait: this.R() * 3 });
    this.replan(true);
  }
  stop() { this.view.clearPeople(); this.people = []; this.dragers = []; this.sheep = []; }
  fields() { const lv = this.lv, o = []; for (let i = 0; i < lv.N; i++) if (lv.terrain[i] === 'gras' && !lv.marks.H.includes(i) && !lv.marks.V.includes(i) && !this.mem.huizen.includes(i)) o.push(i); return o; }
  adapter() { return R.siteAdapter(this.lv, this.echt ? new Set() : new Set(this.mem.huizen)); }
  water() { return i => isWater(this.s, i); }

  addPerson(p, phase = 0) {
    const f = this.view.person(p.job), o = this.R;
    const per = { ...p, f, ox: (o() - .5) * 1.1, oz: (o() - .5) * 1.1, goal: 'work', path: [p.home], k: 0, pause: phase * 4, wacht: false, look: 0, home: p.home };
    this.people.push(per); this.place(per); return per;
  }
  /* routes opnieuw: na elke bouwdaad. Wie onderweg is, gaat van waar hij staat. */
  replan(first = false) {
    const A = this.adapter(), W = this.water(), s = this.s;
    for (const p of this.people) {
      const here = first ? p.home : p.path[Math.min(p.path.length - 1, Math.round(p.k))];
      const from = R.passable(A, s, W, here) ? here : this.nearestFree(A, W, here);
      const to = p.goal === 'work' ? p.work : p.home, r = R.route(A, s, W, from, to);
      p.path = r.path.length ? r.path : [from]; p.k = 0; p.wacht = r.wacht;
      if (first && this.R() < .6 && p.path.length > 2) p.k = Math.floor(this.R() * (p.path.length - 1)); // al onderweg bij het begin
    }
    // de kudde: blijf op de weide; wie op een muur staat, gaat ergens anders grazen
    this.weide = R.weide(A, s, W, 10);
    for (const sh of this.sheep) if (sh.cell < 0 || !R.passable(A, s, W, sh.cell)) { sh.cell = this.weide.length ? this.weide[Math.floor(this.R() * this.weide.length)] : this.lv.entries[0]; sh.pts = null; this.placeSheep(sh); }
  }
  nearestFree(A, W, i) { const d = R.hexField(A, i); let best = i, bd = 1e9; for (let j = 0; j < A.N; j++) if (d[j] < bd && R.passable(A, this.s, W, j)) { bd = d[j]; best = j; } return best; }

  /* de speler bouwde: wat verandert er voor de bewoners? */
  onBuild(op, cells) {
    if (!this.lv) return;
    this.replan();
    // kijkers: wie dichtbij is, blijft even staan en kijkt
    const c = cells[cells.length - 1];
    for (const p of this.people) { const here = p.path[Math.min(p.path.length - 1, Math.round(p.k))]; if (dist(this.lv, here, c) <= 4) { p.look = 1.6 + this.R() * .8; p.lookAt = c; } }
    if (op === 'optrekken' && cells.length) {
      this.drager(cells);
      if (this.echt) { this.stenen += cells.length; if (this.stenen >= 6) { this.stenen -= 6; return this.groei(1); } }
    }
    return [];
  }
  drager(cells) {
    if (this.dragers.length >= MAX_DRAGERS) return;
    const A = this.adapter(), W = this.water(), t = cells[cells.length - 1], q = R.groeve(A, this.s, W, t); if (q < 0) return;
    const heen = R.drager(A, this.s, W, t, q); if (!heen || heen.length < 2) return;
    const f = this.view.person('drager'), d = { f, path: [...heen, ...heen.slice(0, -1).reverse()], k: 0, drop: heen.length - 1, pause: 0, ox: (this.R() - .5) * .6, oz: (this.R() - .5) * .6 };
    this.dragers.push(d); this.placeAt(d, 0);
  }

  /* de nederzetting groeit; geeft de nieuwe huizen terug */
  groei(n = 2) {
    const lv = this.lv, s = this.s; let walls = 0; for (let i = 0; i < lv.N; i++) if (s.h[i]) walls++;
    if (!walls) return [];
    const cap = Math.min(24, 2 + Math.floor(walls / 3)); if (this.mem.huizen.length >= cap) n = 0;
    const A = this.adapter(), W = this.water(), routes = this.people.filter(p => !p.wacht).map(p => ({ id: p.id, path: R.route(A, s, W, p.home, p.work).path, wacht: false }));
    // wat overbouwd is, verdwijnt van het plein
    this.mem.plein = this.mem.plein.filter(i => !s.h[i] && !s.dug[i]); if (this.mem.kraam >= 0 && (s.h[this.mem.kraam] || s.dug[this.mem.kraam])) this.mem.kraam = -1;
    const A2 = { ...A, grow: i => A.grow(i) && !lv.entries.includes(i) && !nb6(lv, i).some(j => lv.marks.E.includes(j)) };
    const g = R.groei(A2, s, W, routes, this.mem, Math.max(n, 0));
    this.mem = { huizen: g.huizen, plein: g.plein, kraam: g.kraam, gen: g.gen };
    if (this.echt) for (const i of g.nieuw) { lv.marks.H.push(i); lv.zone[i] = 0; lv.terrain[i] = 'gras'; }
    this.view.setGrowth(this.echt ? { huizen: [...lv.marks.H], plein: this.mem.plein, kraam: this.mem.kraam } : this.mem);
    for (const i of g.nieuw) this.view.puff(i);
    // nieuwe gezinnen
    const fields = this.fields();
    for (const h of g.nieuw) { if (this.people.length >= MAX_PEOPLE) break; const door = nb6(lv, h).find(j => R.passable(A, s, W, j)); if (door == null) continue; const work = this.R() < .5 && this.mem.plein.length ? this.mem.plein[0] : fields[Math.floor(this.R() * fields.length)]; if (work == null) continue; const p = this.addPerson({ id: 200 + this.people.length, home: door, work, job: this.R() < .5 ? 'boer' : 'waterhaler' }); p.pause = 1; }
    if (g.nieuw.length) this.replan();
    return g.nieuw;
  }
  /* bouwde de speler op een plek waar (in een level) een huis gegroeid was? Dan maakt het huis plaats. */
  sync() {
    if (this.echt || !this.mem.huizen.length) return;
    const s = this.s, keep = this.mem.huizen.filter(i => !s.h[i] && !s.dug[i] && !s.bridge[i]);
    if (keep.length !== this.mem.huizen.length) { this.mem.huizen = keep; this.view.setGrowth(this.mem); }
  }

  /* ---------- in beeld ---------- */
  pt(i, ox = 0, oz = 0) { const v = this.view, s = this.s, [x, z] = v.cellXZ(i); let y = v.groundY(i); if (s.bridge[i]) y += (s.dug[i] ? 1.3 : .75) + .08; return [x + ox, y, z + oz]; }
  place(p) { this.placeAt(p, p.k); }
  placeAt(p, k) {
    const n = p.path.length - 1, k0 = Math.max(0, Math.min(n, Math.floor(k))), k1 = Math.min(n, k0 + 1), e = Math.min(1, k - k0);
    const a = this.pt(p.path[k0], p.ox, p.oz), b = this.pt(p.path[k1], p.ox, p.oz);
    p.f.position.set(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e);
    if (k1 !== k0) p.f.rotation.y = Math.atan2(b[0] - a[0], b[2] - a[2]);
  }
  placeSheep(sh) { const [x, y, z] = this.pt(sh.cell, (this.R() - .5) * 1.2, (this.R() - .5) * 1.2); sh.f.position.set(x, y, z); sh.f.rotation.y = this.R() * 6; }

  frame(dt) {
    if (!this.lv) return;
    const v = this.view, night = v.night > .55, t = v.t;
    const lit = night ? this.litFn() : null;
    for (const p of this.people) {
      const out = night && !(lit && p.path.some(lit));
      p.f.userData.lamp.visible = v.night > .4;
      if (p.look > 0) { p.look -= dt; const [x, , z] = this.pt(p.lookAt); p.f.rotation.y = Math.atan2(x - p.f.position.x, z - p.f.position.z); continue; }
      if (p.pause > 0) { p.pause -= dt; if (p.wacht) p.f.rotation.y += Math.sin(t * 5 + p.id) * .03; // schudt het hoofd aan de muur
        if (p.pause <= 0) this.turn(p, out); continue; }
      const n = p.path.length - 1;
      if (p.k >= n) { p.pause = p.wacht ? 3 : 2 + this.R() * 4; if (out && p.goal === 'home') p.f.visible = false; continue; }
      p.f.visible = true;
      p.k = Math.min(n, p.k + dt * SPEED * (night ? .7 : 1)); this.placeAt(p, p.k);
      p.f.position.y += Math.abs(Math.sin(p.k * Math.PI * 2.2)) * .06;
    }
    for (const d of [...this.dragers]) {
      if (d.pause > 0) { d.pause -= dt; continue; }
      const before = d.k; d.k = Math.min(d.path.length - 1, d.k + dt * SPEED * 1.3); this.placeAt(d, d.k);
      if (before < d.drop && d.k >= d.drop) { d.k = d.drop; d.pause = .7; d.f.userData.load.visible = false; }
      if (d.k >= d.path.length - 1) { v.peopleGroup.remove(d.f); this.dragers.splice(this.dragers.indexOf(d), 1); }
    }
    for (const sh of this.sheep) {
      if (sh.pts) { sh.t += dt * SHEEP_SPEED; const e = Math.min(1, sh.t); const [a, b] = sh.pts; sh.f.position.set(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e); if (e >= 1) { sh.pts = null; sh.wait = 2 + this.R() * 5; } continue; }
      sh.wait -= dt; sh.f.userData.head.position.y = .55 - (Math.sin(t * 1.3 + sh.cell) > .3 ? .22 : 0); // grazen
      if (sh.wait > 0) continue;
      const A = this.adapter(), W = this.water(), nbs = A.nb(sh.cell).filter(j => A.step(sh.cell, j) && R.passable(A, this.s, W, j) && A.kind(j) === 'gras' && (this.weide.includes(j) || this.R() < .3));
      if (!nbs.length) { sh.wait = 3; continue; }
      const j = nbs[Math.floor(this.R() * nbs.length)], a = [sh.f.position.x, sh.f.position.y, sh.f.position.z], b = this.pt(j, (this.R() - .5) * 1.2, (this.R() - .5) * 1.2);
      sh.cell = j; sh.pts = [a, b]; sh.t = 0; sh.f.rotation.y = Math.atan2(b[0] - a[0], b[2] - a[2]);
    }
  }
  /* aangekomen: draai om en ga de andere kant op */
  turn(p, out) {
    const A = this.adapter(), W = this.water(), here = p.path[p.path.length - 1];
    if (p.wacht) p.goal = 'home'; else p.goal = p.goal === 'work' ? 'home' : 'work';
    if (out && p.goal === 'work') { p.goal = 'home'; }
    const r = R.route(A, this.s, W, R.passable(A, this.s, W, here) ? here : this.nearestFree(A, W, here), p.goal === 'work' ? p.work : p.home);
    p.path = r.path.length ? r.path : [here]; p.k = 0; p.wacht = r.wacht;
    if (p.path.length < 2) p.pause = 3 + this.R() * 3;
  }
  litFn() { const src = lightSources(this.s); return src.length ? i => src.some(([j, r]) => litBy(this.lv, i, j, r)) : null; }
}
