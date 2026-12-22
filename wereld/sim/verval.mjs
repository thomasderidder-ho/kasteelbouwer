// vervalsimulatie van een burchtmuur: raster kolommen (0,5 m) x lagen (0,4 m); per cel buitenhuid, kern, binnenhuid (mortel 0..1)
let s = +process.argv[2] || 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
const NI = 60, NJ = 25, DX = .5, DY = .4, JAREN = +process.argv[3] || 800;
const OPEN = [[10, 12, 0, 6], [26, 27, 10, 14], [40, 41, 10, 14], [50, 51, 4, 7]];   // deur, 2 schietgaten, raam: [i0,i1,j0,j1]
const isOpen = (i, j) => OPEN.some(([a, b, c, d]) => i >= a && i <= b && j >= c && j <= d);
const lateiBoven = (i, j) => OPEN.find(([a, b, c, d]) => i >= a && i <= b && j === d + 1);
const C = [];   // C[i][j] = {o, k, b} mortel; null = weg
for (let i = 0; i < NI; i++) { C[i] = []; for (let j = 0; j < NJ; j++) C[i][j] = isOpen(i, j) ? null : { o: 1, k: 1, b: 1, hoek: i < 3 || i >= NI - 3, latei: !!lateiBoven(i, j), plant: 0 }; }
let puinB = 0, puinI = 0, latRot = 60 + R() * 40;
const top = i => { for (let j = NJ - 1; j >= 0; j--) if (C[i][j]) return j; return -1; };
const steun = (i, j) => { if (j === 0) return true; const c = C[i][j - 1]; if (c && (c.k > .15)) return true; if (C[i][j].latei && JAAR < latRot) return true;
  // boogwerking: links en rechts in dezelfde laag dragen, hoogstens over 1 gat
  const l = C[i - 1]?.[j], r = C[i + 1]?.[j]; if (l && r && C[i - 1][j - 1] && C[i + 1][j - 1]) return true;
  // uitkraging: in verband met een buur die zelf op iets staat (één cel per laag) -> boven een gat een driehoek, geen spleet
  return !!((l && C[i - 1][j - 1] && C[i][j + 1]) || (r && C[i + 1][j - 1] && C[i][j + 1])); };
let JAAR = 0; const log = [];
for (JAAR = 1; JAAR <= JAREN; JAAR++) {
  const beving = R() < 1 / 160;
  for (let i = 0; i < NI; i++) { const t = top(i);
    for (let j = t; j >= 0; j--) { const c = C[i][j]; if (!c) continue;
      const diep = t - j, nat = Math.exp(-diep / 1.5) * .006 + .0004, hk = c.hoek ? .45 : 1;   // water zakt vanaf de kroon in de kern
      c.k -= nat * hk * (1 + c.plant * 2) * (.6 + R() * .8);
      c.o -= (nat * .5 + (j < 2 ? .001 : 0)) * hk * (.5 + R()); c.b -= (nat * .4) * hk * (.5 + R());   // voet: opspattend water en zout
      if (diep < 2 && c.k < .7 && R() < .01) c.plant = Math.min(1, c.plant + .2);   // kruid en vijg op de kroon en in open voegen
      // roof: buitenhuid tot ~2 m aan de dorpskant (kolommen 0-35), vanaf jaar 150
      if (JAAR > 150 && i < 36 && j * DY < 2.2 && c.o > 0 && R() < .004) { c.o = 0; }
      if (c.o <= 0 && c.k < .5) c.k -= .002;   // blote kern spoelt sneller uit
    }
    // instorten: cellen zonder steun of zonder mortel vallen; bij een beving valt een slanke kop in één stuk
    for (let j = 0; j < NJ; j++) { const c = C[i][j]; if (!c) continue;
      if (c.k <= 0 || !steun(i, j)) { C[i][j] = null; (R() < .65 ? puinB++ : puinI++); }
    }
    if (beving) { const tt = top(i); const brk = Math.floor(tt * (.4 + R() * .5)); if (tt > 6 && R() < .5 * (1 - (C[i][0]?.hoek ? .7 : 0))) for (let j = brk; j <= tt; j++) if (C[i][j]) { C[i][j] = null; puinB++; } }
  }
  if ([100, 300, 500].includes(JAAR)) {
    const H = Array.from({ length: NI }, (_, i) => (top(i) + 1) * DY);
    let blootKern = 0, huid = 0; for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) { const c = C[i][j]; if (!c) continue; huid++; if (c.o <= 0) blootKern++; }
    const prof = '\n' + Array.from({length: 6}, (_, r) => H.map(h => h >= (6 - r) * 1.6 ? '█' : ' ').join('')).join('\n') + '\n' + H.map(h => ' ▁▂▃▄▅▆▇█'[Math.min(8, Math.round(h / 10 * 8))]).join('');
    const vol = (puinB + puinI) * DX * DY * 2.4, kegel = Math.sqrt(puinB * DX * DY * 2.4 / NI / DX / Math.tan(35 * Math.PI / 180));   // driehoekige kegel per m muur: A = h^2/tan
    log.push(`${String(JAAR).padStart(4)} ${prof}  gem ${(H.reduce((a, b) => a + b) / NI).toFixed(1)} m  min ${Math.min(...H).toFixed(1)}  hoeken ${H.slice(0, 3).concat(H.slice(-3)).map(h => h.toFixed(1)).join('/')}  blote kern ${(blootKern / huid * 100) | 0}%  puinkegel buiten ~${kegel.toFixed(1)} m hoog`);
  }
}
console.log(log.join('\n'));
