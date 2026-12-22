/* Testspeler in de pagina: speelt via de echte knoppen en tikken op het canvas.
   SPELER.start(type, zaad) en daarna herhaald await SPELER.minuut() (één minuut speeltijd, geschat).
   Houdt een logboek bij: acties, meldingen, kaarten, fouten, en tijd per fase. */
(() => {
  const $ = id => document.getElementById(id), K = () => window.KS, G = () => KS.G;
  const slaap = ms => new Promise(r => setTimeout(r, ms));
  let R = Math.random;
  const rnd = n => Math.floor(R() * n), kans = p => R() < p, pick = a => a[rnd(a.length)];
  const TYPES = {
    braaf:     { denk: 7, snel: 1, verkenPunten: 3, varen: false, wensJa: 1, eigenPlannen: .3, wildTik: 0, fouteTik: .05, boek: .1, later: 0 },
    zuinig:    { denk: 5, snel: 2, verkenPunten: 1, varen: false, wensJa: .25, eigenPlannen: 0, wildTik: 0, fouteTik: 0, boek: 0, later: .7 },
    bouwwoede: { denk: 4, snel: 2, verkenPunten: 2, varen: false, wensJa: 1, eigenPlannen: 1, wildTik: 0, fouteTik: .1, boek: .05, later: 0, groot: true },
    haastig:   { denk: 2, snel: 4, verkenPunten: 0, varen: false, wensJa: .8, eigenPlannen: .5, wildTik: 0, fouteTik: .1, boek: 0, later: .1 },
    verkenner: { denk: 6, snel: 1, verkenPunten: 7, varen: true, wensJa: .8, eigenPlannen: .3, wildTik: .05, fouteTik: .05, boek: .2, later: .1, vrijePlek: true },
    kind:      { denk: 8, snel: 2, verkenPunten: 2, varen: true, wensJa: .7, eigenPlannen: .4, wildTik: .2, fouteTik: .3, boek: .3, later: .2 },
    wild:      { denk: 1.5, snel: 4, verkenPunten: 4, varen: true, wensJa: .5, eigenPlannen: 1, wildTik: .6, fouteTik: .5, boek: .4, later: .3, chaos: true, groot: true },
  };
  const L = { acties: [], meldingen: [], kaarten: [], fouten: [], fasen: [], jaren: [], overlap: [], vreemd: [], advies: 0, tekens: {}, wachtLang: {}, wensDuur: {} };
  let T, type, tijd = 0, laatsteFase = null;
  const log = (wat, x) => { L.acties.push([+(tijd / 60).toFixed(1), wat, x]); };
  const vreemd = (wat) => { if (!L.vreemd.some(v => v[1] === wat)) L.vreemd.push([+(tijd / 60).toFixed(1), wat]); };
  // meldingen en kaarten afluisteren
  const mo = new MutationObserver(() => { const m = $('melding').textContent; if (m && L.meldingen.at(-1)?.[1] !== m) L.meldingen.push([+(tijd / 60).toFixed(1), m]); const a = $('advies')?.textContent; if (a && L.laatsteAdv !== a) { L.laatsteAdv = a; L.advies++; } });
  mo.observe($('melding'), { childList: true, characterData: true, subtree: true }); if ($('advies')) mo.observe($('advies'), { childList: true, subtree: true });
  const kaartOpen = () => { const k = $('kaart'); return k && !k.hidden && k.innerHTML.trim() ? k : null; };
  const knop = sel => { const k = document.querySelector(sel); return k && k.offsetParent !== null ? k : null; };
  const klik = (sel, wat) => { const b = typeof sel === 'string' ? knop(sel) : sel; if (!b) return false; b.click(); log('klik', wat || sel); tijd += T.denk; return true; };
  function tik(cel, wat) { if (cel == null || cel < 0) return false; KS.B.naar(cel, 50, true); const p = KS.scherm(cel); if (!p) { vreemd('cel niet in beeld na naar(): ' + cel); return false; }
    const cv = $('cv'), o = { clientX: p[0], clientY: p[1], pointerId: 1, bubbles: true, button: 0 };
    cv.dispatchEvent(new PointerEvent('pointerdown', o)); cv.dispatchEvent(new PointerEvent('pointerup', o)); log('tik', (wat || '') + ' ' + cel); tijd += T.denk * .6; return true; }
  function veeg(cellen, wat) { if (!cellen.length) return false; KS.B.naar(cellen[0], 60, true); const cv = $('cv'); let eerste = true;
    for (const c of cellen) { const p = KS.scherm(c); if (!p) continue; const o = { clientX: p[0], clientY: p[1], pointerId: 1, bubbles: true, button: 0 }; cv.dispatchEvent(new PointerEvent(eerste ? 'pointerdown' : 'pointermove', o)); eerste = false; }
    const p = KS.scherm(cellen.at(-1)); if (p) cv.dispatchEvent(new PointerEvent('pointerup', { clientX: p[0], clientY: p[1], pointerId: 1, bubbles: true })); log('veeg', (wat || '') + ' ' + cellen.length); tijd += T.denk; return true; }
  // overlapping van zichtbare UI-delen
  function overlapCheck(waar) { const ids = ['kaart', 'boek', 'advies', 'melding', 'banner', 'dock', 'top', 'rechts', 'ring'], r = {};
    for (const id of ids) { const e = $(id); if (!e || e.hidden || e.classList.contains('weg') || e.offsetParent === null && id !== 'boek') continue; const b = e.getBoundingClientRect(); if (b.width && b.height && getComputedStyle(e).opacity > .2) r[id] = b; }
    const paren = [['kaart', 'advies'], ['kaart', 'melding'], ['kaart', 'dock'], ['kaart', 'top'], ['advies', 'top'], ['advies', 'rechts'], ['advies', 'ring'], ['melding', 'dock'], ['banner', 'kaart'], ['banner', 'advies'], ['boek', 'advies']];
    for (const [a, b] of paren) if (r[a] && r[b]) { const A = r[a], Bb = r[b]; const ox = Math.min(A.right, Bb.right) - Math.max(A.left, Bb.left), oy = Math.min(A.bottom, Bb.bottom) - Math.max(A.top, Bb.top); if (ox > 8 && oy > 8) { const k = a + '/' + b; if (!L.overlap.some(o => o[1] === k)) L.overlap.push([+(tijd / 60).toFixed(1), k, waar, innerWidth + 'x' + innerHeight]); } } }
  // cellen kiezen
  const s = () => G().s;
  function geldigeCellen(soort, maxD = 8, n = 400) { const o = []; for (let i = 0; i < KS.W.N && o.length < n; i++) if (s().dist[i] <= maxD && !KS.geldig(soort, i)) o.push(i); return o; }
  function besteWin(soort) { let b = -1; for (let i = 0; i < KS.W.N; i++) if (!KS.geldig(soort, i) && (b < 0 || s().reis.d[i] < s().reis.d[b])) b = i; return b; }
  function fouteCel() { const S = s(); return pick([KS.landingCel, S?.c ?? KS.kampCel, rnd(KS.W.N), KS.W.nb[S?.c ?? KS.kampCel][0]]); }
  function rij(start, n) { const o = [start]; let c = start; for (let k = 1; k < n; k++) { const nb = KS.W.nb[c].filter(j => !o.includes(j)); if (!nb.length) break; c = nb[k % nb.length]; o.push(c); } return o; }

  // één plan via de echte interface: Plannen → optie → tikken/vegen → Laat bouwen
  async function planViaUI(soort, cellen) {
    if (G().plaatsen) { klik('#ps', 'stop vorig'); }
    if (!klik('#plannen', 'plannen')) return 'geen plannenknop';
    await slaap(30);
    const opt = document.querySelector(`[data-plan="${soort}"]`); if (!opt) { klik('#sluit'); return 'optie ontbreekt: ' + soort; }
    opt.click(); log('kies', soort); await slaap(30);
    if (!G().plaatsen) return 'geen plaatsmodus';
    if (T.fouteTik && kans(T.fouteTik)) tik(fouteCel(), 'foute tik');
    if (cellen.length > 1) veeg(cellen, soort); else tik(cellen[0], soort);
    await slaap(30);
    if (knop('#pk')) klik('#pk', 'klaar');
    await slaap(30);
    if (T.chaos && kans(.15)) { klik('#anders') || klik('#stop2') || klik('#ps'); return 'wild: afgebroken'; }
    if (klik('#bouw', 'laat bouwen')) { const ew = document.querySelector('[data-eerstwin]'); return ew ? 'ok, maar mist ' + ew.dataset.eerstwin : 'ok'; }
    const ew = document.querySelector('[data-eerstwin]'); if (ew && !T.chaos && kans(.8)) { const w = ew.dataset.eerstwin; ew.click(); log('eerst winplaats', w); await slaap(30); const c = besteWin(w); if (c >= 0) { tik(c, w); await slaap(30); if (knop('#pk')) klik('#pk'); await slaap(30); if (klik('#bouw', 'bevestig ' + w)) return 'eerst ' + w; } klik('#stop2') || klik('#ps'); return 'eerst ' + w + ' lukte niet'; }
    if ((T.chaos || T.groot) && kans(.5) && klik('#toch', 'vraag het toch')) return 'toch';
    const k = kaartOpen(); const waarom = k ? k.textContent.replace(/\s+/g, ' ').slice(0, 160) : 'melding: ' + $('melding').textContent;
    klik('#stop2') || klik('#ps'); return 'niet gebouwd: ' + waarom;
  }
  function eigenPlan() {
    const S = s(), opties = ['akker', 'tuin', 'weide', 'hut', 'veldmuur', 'omheining', 'put', 'terras', 'graanschuur', 'huis', 'weg', 'raapplaats', 'houthakker', 'leemput', 'plein', 'stortbak', 'kalkoven'];
    const soort = T.chaos ? pick(opties) : pick(S.mensen > 18 ? ['akker', 'tuin', 'weide', 'huis', 'veldmuur', 'put', 'terras', 'graanschuur'] : ['akker', 'tuin', 'weide', 'hut', 'omheining']);
    const P = KS.BW.PLAN[soort]; let cellen;
    if (P.win) cellen = [besteWin(soort)];
    else { const g = geldigeCellen(soort, T.chaos ? 30 : 8, 200); if (!g.length) return null; const st = T.chaos ? pick(g) : g[rnd(Math.min(40, g.length))]; cellen = P.per ? rij(st, T.groot ? (T.chaos ? 30 : 12) : 4).filter(c => !KS.geldig(soort, c)) : [st]; }
    return [soort, cellen.filter(c => c >= 0)];
  }

  async function zetSnel() { if (KS.SNEL() !== T.snel) { KS.zetSnel(T.snel); log?.('snelheid ' + T.snel); } }
  async function aankomst() { const k = kaartOpen(); const b = k?.querySelector('.knop.hoofd') || k?.querySelector('button'); if (b) { b.click(); log('klik', 'aankomst'); } else KS.kies(); tijd += 20; await slaap(50); KS.B.boot?.spoel?.(120); tijd += 40; }
  async function kamp() {
    await zetSnel();
    // verkennen
    const kampC = KS.kampCel, doelen = [...KS.TOP.slice(0, 6)];
    if (T.varen && !L.gevaren) { L.gevaren = true; if (!klik('#kz', 'varen')) { klik('#plannen', 'kampkaart'); await slaap(20); klik('#kz', 'varen'); } }
    for (let g = 0; g < Math.min(2, Math.ceil(T.verkenPunten / 3)); g++) {
      if (!klik('#kv', 'verkenners')) { klik('#plannen', 'kampkaart'); await slaap(20); if (!klik('#kv', 'verkenners')) break; }
      await slaap(20); const n = Math.max(1, Math.ceil(T.verkenPunten / 2));
      for (let k = 0; k < n; k++) { const d = T.wildTik && kans(T.wildTik) ? pick(KS.LAND) : doelen[(g * 3 + k) % doelen.length]; tik(d, 'verkendoel'); await slaap(10); }
      klik('#ps', 'klaar verkennen'); await slaap(20);
    }
    // de tijd laten lopen tot de verkenners terug zijn (echte tijd) en wat dagen
    let sec = 0; while (G().verkenners.length && sec < 1800) { KS.loop(30); sec += 30; if (sec % 120 === 0) KS.tik(1); }
    tijd += sec / (KS.SNEL() || 1); if (T.verkenPunten === 0) { KS.tik(2); tijd += 2 * KS.dagS(); }
    if (G().vaart) { KS.tik(4); tijd += 4 * KS.dagS(); }
    L.verkenSec = sec;
    // een plek kiezen
    const pl = G().plekken?.length ? G().plekken : KS.TOP; let plek = T.vrijePlek ? pick(KS.LAND.filter(i => G().ontdekt[i] === 2 && KS.R.bouwbaar[i])) : (pl[0]?.cel ?? pl[0]);
    if (T.chaos && kans(.5)) { tik(fouteCel(), 'wilde plek'); await slaap(20); if (knop('#verder')) klik('#verder'); }
    for (let poging = 0; poging < 6 && G().fase === 'kamp'; poging++) { tik(plek, 'plek'); await slaap(30); if (klik('#hier', 'hier wonen')) break; if (knop('#verder')) klik('#verder'); plek = (pl[poging + 1]?.cel ?? pl[poging + 1]) ?? pick(KS.TOP); }
    if (G().fase === 'kamp') { vreemd('kon geen plek kiezen via de interface; testhaak gebruikt'); KS.trek(KS.TOP[0]); }
  }
  async function trek() { let d = 0; while (G().fase === 'trek' && d < 30) { KS.tik(1); d++; } tijd += d * KS.dagS(); if (G().fase === 'trek') vreemd('trek duurt langer dan 30 dagen'); L.trekDagen = d; }
  async function hutten() {
    await slaap(30);
    const v = document.querySelectorAll('[data-v]'); if (v.length) { const b = T.chaos || type === 'haastig' ? v[v.length - 1] : v[0]; b.click(); log('startkeuze', b.textContent.slice(0, 30)); tijd += T.denk * 2; await slaap(30); }
    for (let n = 0; n < 12 && G().fase === 'hutten'; n++) {
      const P = G().plaatsen; if (!P) { vreemd('hutfase zonder plaatsmodus'); break; }
      if (T.fouteTik && kans(T.fouteTik)) tik(fouteCel(), 'foute tik hut');
      const c = KS.BW.PLAN[P.soort].win ? besteWin(P.soort) : (geldigeCellen(P.soort, 5, 50)[T.chaos ? rnd(20) : 0] ?? KS.vrij(P.soort, 1));
      if (c < 0 || c == null) { vreemd('geen geldige cel voor ' + P.soort + ' in de startfase'); KS.hut(); continue; }
      tik(c, P.soort); await slaap(30);
      if (!klik('#bouw', 'bevestig ' + P.soort)) { vreemd('startplaatsing ' + P.soort + ' niet bevestigd: ' + ($('melding').textContent || kaartOpen()?.textContent?.slice(0, 80))); KS.hut(c); }
      await slaap(30);
    }
  }
  const wensGezien = new Map();
  async function spelSeizoen() {
    const S = s();
    // de wenskaart (komt met vertraging)
    await slaap(900);
    const k = kaartOpen(); if (k) L.kaarten.push([+(tijd / 60).toFixed(1), k.textContent.slice(0, 70)]);
    if (k && k.querySelector('[data-plan]')) {
      const w = G().wensKaart; if (w && !wensGezien.has(w)) wensGezien.set(w, S.jaar * 4 + S.seizoen);
      if (kans(T.wensJa)) { const opts = [...k.querySelectorAll('[data-plan]')]; const b = T.chaos ? pick(opts) : opts[0]; const soort = b.dataset.plan; b.click(); log('wens', soort); await slaap(30);
        const P = KS.BW.PLAN[soort]; let cellen; if (P.win) cellen = [besteWin(soort)]; else { const g = geldigeCellen(soort, 8, 100); cellen = g.length ? (P.per ? rij(g[0], 6).filter(c => !KS.geldig(soort, c)) : [g[T.chaos ? rnd(g.length) : 0]]) : []; }
        if (!cellen.length) { vreemd('wens ' + soort + ': geen geldige plek gevonden'); klik('#ps'); }
        else { if (cellen.length > 1) veeg(cellen, soort); else tik(cellen[0], soort); await slaap(30); if (knop('#pk')) klik('#pk'); await slaap(30); if (!klik('#bouw', 'laat bouwen (wens)')) { const t = kaartOpen()?.textContent?.slice(0, 140) || $('melding').textContent; vreemd('wens ' + soort + ' niet te bouwen: ' + t); klik('#stop2') || klik('#ps'); } }
      } else klik('#later', 'later');
    } else if (k) { const b = k.querySelector('#ok, #rok, #tok, .knop.licht'); if (b) b.click(); }
    // eigen plannen
    const n = T.eigenPlannen >= 1 ? 1 + rnd(3) : kans(T.eigenPlannen) ? 1 : 0;
    for (let i = 0; i < n; i++) { const e = eigenPlan(); if (!e) continue; const r = await planViaUI(...e); if (r !== 'ok') L.plannenNiet = (L.plannenNiet || 0) + 1; else L.plannenOk = (L.plannenOk || 0) + 1; if (r !== 'ok' && !r.startsWith('wild')) vreemd('plan ' + e[0] + ': ' + r.slice(0, 120)); }
    // rondkijken: boek, werk, ring, kroniek, tekens
    if (kans(T.boek)) { klik('#boekKnop', 'boek'); await slaap(30); overlapCheck('boek'); for (const h of ['land', 'bouwen', 'ketens', 'ambachten', 'kunde']) { const b = document.querySelector(`[data-h=${h}]`); if (b) b.click(); } const kk = document.querySelector('[data-k]'); if (kk) kk.click(); const tak = document.querySelector('#boek button[data-tak]'); if (tak && (T.chaos || kans(.5))) { tak.click(); log('kunde keuze', tak.dataset.tak); } klik('#boekDicht', 'boek dicht'); }
    if (kans(T.boek)) { klik('#werk', 'werk'); await slaap(20); overlapCheck('werk'); if (T.chaos) { const e = document.querySelector('[data-eerst]'); if (e) klik(e, 'eerst'); const a = document.querySelector('[data-af]'); if (a && kans(.3)) klik(a, 'afblazen'); } klik('#sluitW'); }
    if (kans(T.boek * .5)) { klik('#ring', 'ring'); await slaap(20); overlapCheck('ring'); const b = kaartOpen()?.querySelector('button'); if (b) b.click(); }
    if (kans(T.boek * .3)) { klik('#kroniekKnop', 'kroniek'); await slaap(20); klik('#ok'); }
    if (G().tekens?.length && kans(.3 + T.boek)) { const t0 = G().tekens[0]; tik(t0.cel, 'teken ' + t0.aard); await slaap(20); overlapCheck('teken'); klik('#tok'); }
    if (T.chaos) { KS.zetSnel([.5, 1, 2, 4][Math.floor(Math.random() * 4)]); if (kans(.2)) klik('#geluid', 'geluid'); if (kans(.3)) { tik(pick(KS.LAND), 'wilde tik'); await slaap(20); const b = kaartOpen()?.querySelector('button.knop.licht'); if (b) b.click(); } }
    if (G().plaatsen) { vreemd('plaatsmodus bleef open hangen'); klik('#ps') || (G().plaatsen = null); }
    if (kaartOpen() && !kaartOpen().querySelector('[data-plan]')) { const b = kaartOpen().querySelector('button.knop.licht, button'); if (b) b.click(); }
    overlapCheck('seizoen');
    // het seizoen laten lopen
    G().loopt = false; for (let d = 0; d < 12; d++) { KS.dagen(1); tijd += KS.dagS(); if (d === 6) overlapCheck('midden seizoen'); }
    // boekhouding
    for (const pr of S.projecten) if (pr.fase !== 'klaar' && pr.wacht) { const k2 = pr.soort + '#' + pr.id; L.wachtLang[k2] = (L.wachtLang[k2] || 0) + 1; }
    for (const t2 of G().tekens || []) L.tekens[t2.aard + t2.urg] = (L.tekens[t2.aard + t2.urg] || 0) + 1;
    if (S.seizoen === 2) { const wz = KS.E.welzijn(S); L.jaren.push({ min: +(tijd / 60).toFixed(1), jaar: S.jaar, mensen: Math.round(S.mensen), huizen: S.huizen, welzijn: +wz.totaal.toFixed(2), stand: $('naam')?.textContent, wensen: S.wensen.join(','), open: S.projecten.filter(p => p.fase !== 'klaar').length, wilWeg: Math.round(S.wilWeg || 0), weg: Math.round(S.weg || 0), kunde: Object.fromEntries(Object.keys(KS.BW.KU.KUNDE).map(l => [l, KS.BW.KU.trap(S, l)])), paden: G().wegZicht.size, ontdekt: G().ontdekt.reduce((a, v) => a + (v > 1), 0), heap: Math.round((performance.memory?.usedJSHeapSize || 0) / 1e6) }); }
  }
  window.SPELER = {
    start(t, zaad = 1) { type = t; T = TYPES[t]; let a = zaad * 9301 + 49297; R = () => (a = (a * 9301 + 49297) % 233280) / 233280; window.onerror = (m) => L.fouten.push([+(tijd / 60).toFixed(1), String(m).slice(0, 200)]); return Object.keys(TYPES); },
    async minuut(tot) {
      while (tijd < tot * 60) {
        G().loopt = false; const f = G().fase; if (f !== laatsteFase) { L.fasen.push([f, +(tijd / 60).toFixed(1)]); laatsteFase = f; }
        try {
          if (f === 'aankomst') await aankomst(); else if (f === 'kamp') await kamp(); else if (f === 'trek') await trek(); else if (f === 'hutten') await hutten(); else if (f === 'spel') await spelSeizoen(); else { vreemd('onbekende fase ' + f); tijd += 60; }
        } catch (e) { L.fouten.push([+(tijd / 60).toFixed(1), 'agent/spel: ' + (e.stack || e).toString().slice(0, 300)]); tijd += 30; }
      }
      return { tijd: +(tijd / 60).toFixed(1), fase: G().fase };
    },
    log: () => L,
  };
})();
