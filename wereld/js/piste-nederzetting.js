/* Kasteelbouwer – de nederzetting in hout en riet als module van het gezamenlijke model (schil: js/model.js van het Santorini-spoor).
   Zuivere data, zonder three.js. De staat is gewone JSON: erven (omtrek) en gebouwen (plaats, richting, maat, aanbouw). Al het andere
   (sokkel, constructie, dak, omheining, poort, moestuin, paden) wordt telkens opnieuw uit de regels berekend, zodat het zich aanpast. */
import * as N from './nederzetting.js';
import { Vlakken, vul } from './nederzetting-vlak.js';

/* Materiaal: per groep een klein patroon (GLSL, de taal van de grafische kaart) dat de kleur per beeldpunt licht laat variëren.
   basis = groepskleur, p = plaats in de wereld (m), n = normaal. Alles vervaagt op afstand (scherp), zodat het rustig blijft. */
const HULP = `
float scherp(vec2 q){return 1.-smoothstep(.35,1.1,max(length(dFdx(q)),length(dFdy(q))));}
// richting in stappen van 15 graden: een gebogen vlak blijft zo per strook recht, zonder uitgerekte strepen
vec2 stapr(vec2 d){float a=floor(atan(d.y,d.x)/.2618+.5)*.2618;return vec2(cos(a),sin(a));}
vec2 wandvlak(vec3 p,vec3 n){vec3 g=normalize(cross(dFdx(p),dFdy(p)));if(abs(g.y)>.75)return p.xz;vec2 d=stapr(n.xz+vec2(.0013,.0007));return vec2(dot(p.xz,vec2(-d.y,d.x)),p.y);}
// geraapte stenen: ongelijke cellen; x = toon per steen, y = voeg
vec2 keien(vec2 q,vec2 m){q=q/m+(vec2(ruis(q*3.),ruis(q*3.+9.))-.5)*.5;vec2 i=floor(q),f=fract(q);float a=9.,b=9.,t=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=i+g;vec2 o=g+.5+(vec2(h21(c),h21(c+17.3))-.5)*.75-f;float d=dot(o,o);if(d<a){b=a;a=d;t=h21(c+3.7);}else if(d<b)b=d;}return vec2(t,smoothstep(.03,.2,sqrt(b)-sqrt(a)));}
`;
const PATROON = {
  // halmen lopen met de helling mee naar beneden; elke laag eindigt in een schaduwlijn; op de snijrand zie je de koppen van de halmen
  riet: `${HULP}vec3 kleur(vec3 b,vec3 p,vec3 n){float w=wolk(p.xz*.55+p.y*.3);vec3 c=b*(.86+.28*w);c=mix(c,vec3(.29,.27,.235),.55*smoothstep(.3,.75,wolk(p.xz*.23+4.)));
   if(n.y>.3){vec2 d=stapr(n.xz);float a=dot(p.xz,vec2(-d.y,d.x));vec2 q=vec2(a*34.,p.y*2.6);c*=1.+(ruis(q)-.5)*.34*scherp(q);vec2 q2=vec2(a*7.,p.y*1.1);c*=1.+(ruis(q2)-.5)*.13*scherp(q2);
    float l=p.y/.36+(ruis(vec2(a*1.3,3.))-.5)*.35+(ruis(vec2(a*16.,floor(p.y/.36)))-.5)*.22,f=fract(l);c*=1.-.2*smoothstep(.2,.0,f)*scherp(vec2(l,0.)*2.);c*=.96+.09*f;}
   else{vec2 q=wandvlak(p,n)*42.;c*=(.80+.4*(ruis(q)-.3)*scherp(q));}return c;}`,
  rietnok: `${HULP}vec3 kleur(vec3 b,vec3 p,vec3 n){vec2 q=vec2(dot(p,vec3(5.,16.,5.)),dot(p.xz,vec2(7.,-7.)));return b*(.85+.3*wolk(p.xz))*(1.+(ruis(q)-.5)*.5*scherp(q));}`,
  hout: `${HULP}vec3 kleur(vec3 b,vec3 p,vec3 n){vec2 q=vec2(dot(p.xz,vec2(31.,27.)),p.y*3.);return b*(.82+.36*wolk(p.xz*.9+p.y*.7))*(1.+(ruis(q)-.5)*.35*scherp(q));}`,
  // leem met gehakt stro: wolkig, fijne vezels, onderaan donkerder door opspattend water
  leem: `${HULP}vec3 kleur(vec3 b,vec3 p,vec3 n){vec2 q=wandvlak(p,n);float w=wolk(q*1.1);vec3 c=b*(.86+.26*w);vec2 v=q*vec2(26.,60.)+ruis(q*9.)*3.;c*=1.+(ruis(v)-.5)*.16*scherp(v);c=mix(c,b*vec3(.78,.72,.64),.45*smoothstep(.55,.8,wolk(q*.6+11.)));return c;}`,
  // verzamelde steen: ongelijk, zonder lagen op maat, met leem in de voegen
  steen: `${HULP}vec3 kleur(vec3 b,vec3 p,vec3 n){vec2 q=wandvlak(p,n);bool plat=abs(n.y)>.75;vec2 s=keien(q,plat?vec2(.5,.44):vec2(.29,.17));float f=scherp(q*5.);vec3 c=b*(.88+.24*wolk(q*.7));c*=1.+(s.x-.5)*.42*f;c=mix(c,c*vec3(1.08,1.,.88),h21(vec2(s.x,1.)));return mix(c*(plat?.8:.62),c,mix(.9,s.y,f));}`,
  // kalk op leem of steen: bijna effen, dun waar water loopt en onderaan
  kalk: `${HULP}vec3 kleur(vec3 b,vec3 p,vec3 n){vec2 q=wandvlak(p,n);float w=wolk(q*.8);vec3 c=b*(.95+.07*w);float dun=smoothstep(.6,.86,wolk(q*vec2(1.5,.6)+7.));c=mix(c,vec3(.50,.375,.24),.38*dun);vec2 s=steen(q,.2,.3);return c*(1.+(s.y-.6)*.03*scherp(q*5.));}`,
  scherm: `${HULP}vec3 kleur(vec3 b,vec3 p,vec3 n){vec2 q=wandvlak(p,n);vec2 v=vec2(q.x*38.,q.y*1.7);float f=scherp(v);vec3 c=b*(.84+.3*wolk(q*vec2(1.4,.5)));c*=1.+(ruis(v)-.5)*.6*f;vec2 v2=vec2(q.x*6.,q.y*.5);c*=1.+(ruis(v2)-.5)*.22;float l=abs(fract(q.y/.52)-.5)*.52;c*=1.-.28*smoothstep(.032,.018,l)*scherp(q*14.);return c;}`,
  vlecht: `${HULP}vec3 kleur(vec3 b,vec3 p,vec3 n){vec2 q=wandvlak(p,n);float r=floor(q.y/.055),f=scherp(q*20.),y=fract(q.y/.055);vec3 c=b*(.8+.34*wolk(q));float g=.5+.5*sin(q.x*10.5+r*3.1416+ruis(q*2.)*1.5);c*=1.+f*((g-.5)*.42+(h21(vec2(r,floor(q.x*1.2)))-.5)*.3);return c*mix(1.,.62+.42*sin(y*3.1416),f);}`,
  doek: `${HULP}vec3 kleur(vec3 b,vec3 p,vec3 n){return b*(.9+.2*wolk(p.xz*.8+p.y*.5));}`,
  bed: `${HULP}vec3 kleur(vec3 b,vec3 p,vec3 n){vec2 q=p.xz;vec3 c=b*(.75+.4*wolk(q*2.));float g=smoothstep(.45,.6,ruis(q*5.5));return n.y>.6?mix(c,vec3(.13,.155,.07)*(.75+.5*ruis(q*17.)),g*.75):c;}`,
  erf: `${HULP}vec3 kleur(vec3 b,vec3 p,vec3 n){return b*(.88+.24*wolk(p.xz*1.1));}`,
  blad: `${HULP}vec3 kleur(vec3 b,vec3 p,vec3 n){vec2 q=vec2(p.x+p.z*.6,p.y+p.z*.7);float f=scherp(q*9.);return b*(.62+.5*wolk(q*.9)+(ruis(q*9.)-.5)*.5*f)*(.75+.3*n.y);}`,
  // maaiveld: basis bevat hoe betreden de grond is; onbetreden is gelijk aan het land rondom (stof.js, land)
  grond: `${HULP}vec3 kleur(vec3 b,vec3 p,vec3 n){float t=clamp((b.r-.864)/.136,0.,1.);vec2 q=p.xz;float z=1./gl_FragCoord.w,w=wolk(q*.09),k=wolk(q*.75),f=1.-smoothstep(30.,170.,z);vec3 st=vec3(.527,.397,.254),a=mix(st*vec3(.8,.79,.7),vec3(.235,.225,.115),smoothstep(.25,.75,w));float pol=smoothstep(.45,.8,k)*f;
   vec3 c=mix(a*(1.-.12*f+.24*f*ruis(q*3.)),vec3(.135,.15,.07)*(.8+.5*ruis(q*2.)),pol*.5);float df=1.-smoothstep(12.,75.,z),gp=smoothstep(.42,.82,ruis(q*2.6)*.5+ruis(q*7.3+9.)*.3+ruis(q*17.)*.2);c=mix(c,vec3(.11,.125,.055)*(.75+.6*ruis(q*9.)),gp*df*.55);
   float ks=smoothstep(.76,.84,ruis(q*4.7+40.)*.6+ruis(q*11.)*.4);c=mix(c,st*(.7+.3*ruis(q*7.)),ks*df*.6);c=mix(c,st*.8,smoothstep(.93,.72,n.y)*.6);
   float ro=smoothstep(.15,.6,.5*(ruis(q*1.1)-.5));c=mix(c,st*vec3(.66,.66,.67)*(.62+.4*wolk(vec2(q.x*.35+q.y*.2,p.y*2.1))+.28*wolk(q*1.6)),ro);
   float e=smoothstep(.22,.62,t+(wolk(q*1.6+5.)-.5)*.55+(ruis(q*7.)-.5)*.16*f);vec3 aarde=vec3(.46,.325,.195)*(.88+.24*wolk(q*.8))*(1.+.09*(ruis(q*14.)-.5)*scherp(q*14.));aarde=mix(aarde,vec3(.55,.42,.275),smoothstep(.75,1.,t)*.7);return mix(c,aarde,e);}`,
};
const kleuren = {
  riet: { grijs: '#b9b7b1', materiaal: '#b39c70' }, rietnok: { grijs: '#aeaca6', materiaal: '#94805a' }, hout: { grijs: '#8f8d88', materiaal: '#86705a' }, leem: { grijs: '#c4c2bc', materiaal: '#c29f74' },
  steen: { grijs: '#a5a39e', materiaal: '#b09c7e' }, kalk: { grijs: '#d2d0ca', materiaal: '#ece3d2' }, scherm: { grijs: '#adaba5', materiaal: '#bfa672' }, vlecht: { grijs: '#a19f99', materiaal: '#8f7452' },
  doek: { grijs: '#c9c7c1', materiaal: '#d6c9ab' }, bed: { grijs: '#8b8984', materiaal: '#8a6e50' }, erf: { grijs: '#a3a19b', materiaal: '#b4946c' }, grond: { grijs: '#a6a49e', materiaal: '#ffffff' }, blad: { grijs: '#a9a8a2', materiaal: '#7a8058' }, land: { grijs: '#9b9a94', materiaal: '#a39c6c' },
};
for (const k in PATROON) kleuren[k].patroon = PATROON[k];
const GROEP = { riet: 'riet', nokrol: 'rietnok', sokkel: 'steen', stoep: 'steen', vloer: 'erf', trede: 'steen', poot: 'steen', plaatsteen: 'steen', wand: 'leem', deur: 'hout', luik: 'hout', mat: 'scherm', emmer: 'hout', muur: 'steen', haardmuur: 'steen', schouw: 'steen', deksteen: 'steen', schouwsteen: 'steen', haard: 'steen', vlecht: 'vlecht', doek: 'doek', bed: 'bed', blad: 'blad' };
const groepVan = s => s.groep || (s.rol === 'riet' && s.t === 'paneel' ? 'scherm' : GROEP[s.rol]) || 'hout';
const lerp = (a, b, t) => a + (b - a) * t, klem = (v, a, b) => Math.max(a, Math.min(b, v)), kopie = o => JSON.parse(JSON.stringify(o));
const R = 48;   // straal van het eigen gebied (m)

export const piste = { id: 'nederzetting', naam: 'Hout en riet', kleuren, schuifnamen: { stapeling: 'Aanbouwen' }, maak };

function maak({ hoogte, midden, zaad = 1 }) {
  // de vlakste plek in de buurt: een nederzetting begint niet op een steile helling
  const M = (() => { let best = null; for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) { const x = midden[0] + i * 14, z = midden[1] + j * 14; let s = 0; for (let k = 0; k < 24; k++) { const r = 8 + (k % 3) * 11, a = k * .7854, dx = Math.cos(a), dz = Math.sin(a); s += Math.abs(hoogte(x + dx * (r + 2), z + dz * (r + 2)) - hoogte(x + dx * (r - 2), z + dz * (r - 2))) / 4; } let nat = false; for (let k = 0; k < 16; k++) if (hoogte(x + Math.cos(k * .3927) * 46, z + Math.sin(k * .3927) * 46) < 1.2) nat = true; if (nat) continue; s = Math.abs(s / 24 - .05) + Math.hypot(i, j) * .002; if (!best || s < best.s) best = { s, x, z }; } return best ? [best.x, best.z] : midden; })();
  const vrij = (x, z) => Math.hypot(x - M[0], z - M[1]) < R - 3;
  const FASE = { 1: { erven: 3, jaar: 1 }, 2: { erven: 6, jaar: 5 }, 3: { erven: 8, jaar: 10 } };

  function voorstel({ fase = 2, dichtheid = .5, stapeling = .5, variatie = .5, wit = .5 } = {}) {
    const F = FASE[fase], plan = N.planNederzetting({ hoogte, vrij, midden: M, zaad, wind: -Math.PI / 2 - .15, erven: Math.max(1, Math.round(F.erven * lerp(.7, 1.3, dichtheid))), jaar: F.jaar, dicht: dichtheid, aanbouw: stapeling, variatie, fase });
    const staat = { v: 1, fase, wit, volgend: plan.gebouwen.length + 1, volgErf: Math.max(0, ...plan.erven.map(e => e.id)) + 1, jaar: plan.jaar, zaad, wind: plan.wind, pad: plan.pad.map(p => p.map(v => +v.toFixed(3))), put: plan.midden, hekken: fase > 1,
      erven: plan.erven.map(e => ({ id: e.id, pts: e.pts.map(p => p.map(v => +v.toFixed(3))), jaar: e.jaar, as: e.as, hoofd: e.hoofd })), gebouwen: plan.gebouwen.map(uitGebouw) };
    return staat;
  }
  const uitGebouw = g => ({ id: g.id, soort: g.soort, x: +g.x.toFixed(3), z: +g.z.toFixed(3), hoek: +g.hoek.toFixed(4), erf: g.erf, jaar: g.jaar, zaad: g.zaad, m: kopie(g.m), steen: g.steen || 0, rauw: g.rauw || 0, stand: g.stand });
  // van staat naar plan: alles wat afgeleid is opnieuw berekenen
  const cache = new WeakMap();
  function planVan(staat) {
    let p = cache.get(staat); if (p) return p;
    const gebouwen = staat.gebouwen.map(s => N.herstel(s, hoogte));
    p = { zaad: staat.zaad, wind: staat.wind, jaar: staat.jaar, pad: staat.pad, midden: staat.put, erven: staat.erven.map(e => ({ ...kopie(e) })), gebouwen, hekken: staat.hekken, fase: staat.fase, later: (staat.later || []).map(s => N.herstel(s, hoogte)) };
    N.tussenruimte(p, { hoogte }); cache.set(staat, p); return p;
  }

  /* ---------- vlakken ---------- */
  // wit kalken: niet elk huis tegelijk. Eerst de stenen huizen, dan de hutten, elk op zijn beurt; stallen en schuren blijven van leem.
  const gewit = (p, g, wit) => p.fase === 3 && g.steen !== 1 && (g.soort === 'huis' || g.soort === 'hut') && wit > (g.rauw ? .9 : g.steen ? .1 : .4) + (g.rauw ? 0 : .5) * (((g.id * 37) % 11) / 11);
  function vlakken(staat, { wit = staat.wit ?? .5, stand } = {}) {
    const p = planVan(staat), out = new Vlakken(), K = s => ({ c: groepVan(s), m: 0 });
    for (const g of p.gebouwen) { out.data = { id: g.id }; const st = N.stukken(g, { hoogte: p.grond }); if (gewit(p, g, wit)) for (const s of st) if (s.rol === 'muur' || s.rol === 'wand' || s.rol === 'haardmuur' || s.rol === 'schouw') s.groep = 'kalk'; vul(out, st, K, stand ?? g.stand ?? 99); }
    for (const e of p.erven) { out.data = { id: 'erf' + e.id }; vul(out, e.stukken || [], K); }
    out.data = { id: null }; vul(out, p.los || [], K);
    grond(p, out); return out.groep;
  }
  // de grond: één doorlopend maaiveld, fijner waar gelopen wordt. Hoe betreden de grond is (0..1) zit als 'ao' in elk hoekpunt:
  // in grijs een toonverschil, in materiaal de overgang van kruid naar aangestampte aarde (zie PATROON.grond).
  function grond(p, out) {
    const vloei = (d, a, b) => { const t = klem((d - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, L = p.pad;
    const lijnen = [], E = p.erven.map(e => ({ e, c: [e.pts.reduce((s, q) => s + q[0], 0) / e.pts.length, e.pts.reduce((s, q) => s + q[1], 0) / e.pts.length], r: 0 })); for (const q of E) q.r = Math.max(...q.e.pts.map(w => Math.hypot(w[0] - q.c[0], w[1] - q.c[1])));
    const lijn = (a, b, r, w) => { if (Math.hypot(a[0] - b[0], a[1] - b[1]) > .05) lijnen.push({ a, b, r, w }); };
    for (const e of p.erven) { const gs = p.gebouwen.filter(g => g.erf === e.id && g.soort !== 'tent'), h = gs.find(g => g.id === e.hoofd) || gs[0]; if (!h) continue; const vh = N.voorDeur(h, 2.2); lijn(N.voorDeur(h, .1), vh, 1, 1); for (const g of gs) if (g !== h) { lijn(vh, N.voorDeur(g, 1.4), .45, .9); lijn(N.voorDeur(g, 1.4), N.voorDeur(g, .1), .6, .95); }
      if (e.poort || !p.hekken) { const o = e.poort || vh, q = L.reduce((b, l) => { const d = Math.hypot(l[0] - o[0], l[1] - o[1]); return d < b.d ? { d, l } : b; }, { d: 1e9 }).l; lijn(q, o, .7, 1); lijn(o, vh, .6, 1); } }
    const betreden = (x, z) => { let t = 0; for (const [a, b, w] of L) { const d = Math.hypot(x - a, z - b); if (d < w + 1.2) t = Math.max(t, 1 - vloei(d, w - .35, w + .55)); } if (t < 1) for (const l of lijnen) { const d = N.totLijn(x, z, l.a, l.b)[0]; if (d < l.r + .7) t = Math.max(t, l.w * (1 - vloei(d, l.r - .3, l.r + .6))); }
      if (t < .7) for (const q of E) if (Math.hypot(x - q.c[0], z - q.c[1]) < q.r && N.inVeelhoek(q.e.pts, x, z)) { let d = 9; const P = q.e.pts; for (let i = 0; i < P.length; i++) d = Math.min(d, N.totLijn(x, z, P[i], P[(i + 1) % P.length])[0]); t = Math.max(t, .7 * vloei(d, 0, 1.1)); } return t; };
    const B = Math.ceil(R + 14), n = 2 * B, y = (x, z) => { const d = Math.hypot(x - M[0], z - M[1]); return p.grond(x, z) + .3 * vloei(d, R - 5, R + 1) * (1 - vloei(d, R + 6, R + 14)) - .7 * vloei(d, R + 8, R + 14); }, C = new Map(), pt = (i, j) => { const k = i * 1024 + j; let q = C.get(k); if (!q) { const x = M[0] - B + i / 2, z = M[1] - B + j / 2; C.set(k, q = [x, y(x, z), z, betreden(x, z)]); } return q; };
    const in_ = (i, j) => Math.hypot(i + .5 - B, j + .5 - B) <= R + 14, fijnC = new Map(), fijn = (i, j) => { const k = i * 512 + j; let f = fijnC.get(k); if (f == null) { f = in_(i, j) && (pt(2 * i, 2 * j)[3] + pt(2 * i + 2, 2 * j)[3] + pt(2 * i, 2 * j + 2)[3] + pt(2 * i + 2, 2 * j + 2)[3] + pt(2 * i + 1, 2 * j + 1)[3] > .02 || p.gebouwen.some(g => Math.hypot(g.x - M[0] + B - i - .5, g.z - M[1] + B - j - .5) < 6.5)); fijnC.set(k, f); } return f; };
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, (a[3] + b[3]) / 2];
    // een fijn punt halverwege een grove rand volgt die rand, zodat er geen kier ontstaat
    const pf = (i, j) => { if (i % 2 && !(j % 2)) { const a = (i - 1) / 2, b = j / 2; if (!fijn(a, b) || !fijn(a, b - 1)) return mid(pt(i - 1, j), pt(i + 1, j)); } if (j % 2 && !(i % 2)) { const a = i / 2, b = (j - 1) / 2; if (!fijn(a, b) || !fijn(a - 1, b)) return mid(pt(i, j - 1), pt(i, j + 1)); } return pt(i, j); };
    const zet = (a, b, c, d) => { const mx = (a[0] + c[0]) / 2, mz = (a[2] + c[2]) / 2; let id = null; for (const q of E) if (Math.hypot(mx - q.c[0], mz - q.c[1]) < q.r && N.inVeelhoek(q.e.pts, mx, mz)) { id = 'erf' + q.e.id; break; } (out.groep.grond ||= []).push([a, b, c, d].map(q => [q[0], q[1], q[2]]).concat([{ id, zacht: 1, ao: [a, b, c, d].map(q => .8 + .2 * q[3]) }])); };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (!in_(i, j)) continue; const I = 2 * i, J = 2 * j; if (!fijn(i, j)) zet(pt(I, J), pt(I, J + 2), pt(I + 2, J + 2), pt(I + 2, J)); else for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) zet(pf(I + a, J + b), pf(I + a, J + b + 1), pf(I + a + 1, J + b + 1), pf(I + a + 1, J + b)); }
  }

  /* ---------- bewerken ---------- */
  const isErf = id => typeof id === 'string' && id.startsWith('erf'), overlap = (g, h, m = .7) => N.overlapt(N.hoeken(g, m / 2), N.hoeken(h, m / 2));
  const passend = (st, s, zelf = s.id) => { const g = N.herstel(s, hoogte); if (!N.hoeken(g).every(([x, z]) => vrij(x, z))) return 'Dat ligt buiten het gebied van de nederzetting.';
    if (g.hoog - g.laag > 1.9) return 'Hier is de helling te steil voor een houten huis.'; for (const o of st.gebouwen) if (o.id !== zelf && overlap(g, N.herstel(o, hoogte))) return 'Daar staat al een gebouw: de dakranden zouden elkaar raken.';
    for (const p of st.pad) { const [u, v] = N.naarLokaal(g, p[0], p[1]), o = N.omtrek(g); if (u > o.u0 - 1 && u < o.u1 + 1 && v > o.v0 - 1 && v < o.v1 + 1) return 'Dan staat het gebouw op het pad.'; } return null; };
  // het erf groeit mee: de omtrek wordt de bolle omhulling van het erf en het gebouw
  const omhul = P => { P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const kr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = L => { const h = []; for (const p of L) { while (h.length > 1 && kr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }; return [...half(P), ...half(P.slice().reverse())]; };
  const erfOm = (st, e) => { for (const s of st.gebouwen) if (s.erf === e.id) { const H = N.hoeken(N.herstel(s, hoogte), .4); if (!H.every(([x, z]) => N.inVeelhoek(e.pts, x, z))) e.pts = omhul([...e.pts, ...H]); } };
  const erfBotst = (st, e) => { for (const o of st.erven) if (o.id !== e.id) { const c = P => [P.reduce((s, q) => s + q[0], 0) / P.length, P.reduce((s, q) => s + q[1], 0) / P.length], k = c(e.pts); if (e.pts.some(([x, z]) => N.inVeelhoek(o.pts, lerp(x, k[0], .12), lerp(z, k[1], .12))) || o.pts.some(([x, z]) => { const q = c(o.pts); return N.inVeelhoek(e.pts, lerp(x, q[0], .12), lerp(z, q[1], .12)); })) return true; } return st.pad.some(([x, z]) => N.inVeelhoek(e.pts, x, z)); };
  function bewerk(staat, { actie, id, x, z }) {
    const st = kopie(staat);
    if (actie === 'nieuw') { const e = st.erven.find(q => N.inVeelhoek(q.pts, x, z)), nr = st.volgend++; let hoek = e ? e.as : -st.wind; { const g = N.gradient(hoogte, x, z); if (!e) hoek = Math.hypot(...g) > .06 ? Math.atan2(g[0], -g[1]) : st.wind + Math.PI; }
      const s = uitGebouw({ ...N.maakGebouw({ id: nr, soort: e ? (nr % 2 ? 'stal' : 'schuur') : 'hut', x, z, hoek, zaad: st.zaad * 131 + nr * 17, hoogte }), jaar: st.jaar });
      if (!e) { const c = Math.cos(hoek), q = Math.sin(hoek), E = { id: st.volgErf++, jaar: Math.max(0, st.jaar - 3), as: hoek, hoofd: nr, pts: [[-6, -4], [7, -4], [7, 7], [-6, 7]].map(([u, v]) => [x + u * c - v * q, z + u * q + v * c]) }; if (st.fase > 1) { if (erfBotst(st, E)) return { fout: 'Hier is geen plaats voor een nieuw erf: het raakt een ander erf of het pad.' }; } st.erven.push(E); s.erf = E.id; } else { s.erf = e.id; if (!e.hoofd) e.hoofd = nr; }
      const f = passend(st, s, null); if (f) return { fout: f }; st.gebouwen.push(s); const E = st.erven.find(q => q.id === s.erf); erfOm(st, E); return { staat: st, id: nr }; }
    if (isErf(id)) { const e = st.erven.find(q => 'erf' + q.id === id); if (!e) return { fout: 'Dit erf bestaat niet meer.' }; const c = [e.pts.reduce((s, q) => s + q[0], 0) / e.pts.length, e.pts.reduce((s, q) => s + q[1], 0) / e.pts.length], bij = st.gebouwen.filter(g => g.erf === e.id);
      if (actie === 'weg') { st.gebouwen = st.gebouwen.filter(g => g.erf !== e.id); st.erven = st.erven.filter(q => q !== e); return { staat: st, id: null }; }
      const beweeg = (dx, dz, a, f) => { const co = Math.cos(a), si = Math.sin(a), T = (px, pz, k = 1) => { const u = (px - c[0]) * k, v = (pz - c[1]) * k; return [c[0] + dx + u * co - v * si, c[1] + dz + u * si + v * co]; }; e.pts = e.pts.map(q => T(q[0], q[1], f)); e.as += a; for (const g of bij) { [g.x, g.z] = T(g.x, g.z, f > 1 ? lerp(1, f, .8) : 1); g.hoek += a; } };
      if (actie === 'verschuif') beweeg(x - c[0], z - c[1], 0, 1); else if (actie === 'draai') beweeg(0, 0, Math.PI / 12, 1); else if (actie === 'groter') beweeg(0, 0, 0, 1.12); else if (actie === 'kleiner') beweeg(0, 0, 0, .9); else return { fout: 'Dat kan alleen bij een gebouw, niet bij een erf.' };
      erfOm(st, e); if (erfBotst(st, e)) return { fout: 'Dan raakt het erf een ander erf of het pad.' }; for (const g of bij) { const f = passend(st, g); if (f) return { fout: f }; } return { staat: st, id }; }
    const s = st.gebouwen.find(g => g.id === id); if (!s) return { fout: 'Dit gebouw bestaat niet meer.' }; const e = st.erven.find(q => q.id === s.erf), m = s.m;
    if (actie === 'weg') { st.gebouwen = st.gebouwen.filter(g => g !== s); if (e && e.hoofd === s.id) { const o = st.gebouwen.find(g => g.erf === e.id); if (o) e.hoofd = o.id; else st.erven = st.erven.filter(q => q !== e); } return { staat: st, id: null }; }
    if (actie === 'verschuif') { const ander = st.erven.find(q => q !== e && N.inVeelhoek(q.pts, x, z)); s.x = x; s.z = z; if (ander) { const over = st.gebouwen.filter(g => g !== s && g.erf === e.id); s.erf = ander.id; if (e.hoofd === s.id) { if (over.length) e.hoofd = over[0].id; else st.erven = st.erven.filter(q => q !== e); } } }
    else if (actie === 'draai') s.hoek += Math.PI / 12;
    else if (actie === 'groter' || actie === 'kleiner') { const k = actie === 'groter' ? 1 : -1, G = N.GRENS[s.soort], L2 = m.L + k * .6, B2 = m.B + k * .18; if (L2 > G[1]) { if (s.soort !== 'hut') return { fout: 'Groter kan dit gebouw niet: de balken zijn niet langer. Geef het een aanbouw of zet er een gebouw naast.' }; Object.assign(s, { soort: 'huis' }); s.m = N.maten('huis', { L: 7.2, B: 3.1, opslag: m.opslag, portaal: m.portaal, loggia: m.loggia }, s.zaad); } else if (L2 < G[0]) return { fout: 'Kleiner wordt het te klein om te gebruiken.' }; else { m.L = L2; m.B = klem(B2, G[2], G[3]); m.vakken = Math.max(2, Math.round(m.L / 1.75)); } }
    else if (actie === 'laagErbij' || actie === 'laagEraf') { if (s.soort !== 'hut' && s.soort !== 'huis') return { fout: 'Een stal of schuur krijgt geen aanbouw.' }; const op = ['loggia', 'opslag', 'portaal'];
      if (actie === 'laagErbij') { const w = op.find(k => !m[k]); if (!w) return { fout: 'Dit huis heeft al een schaduwdak, een opslag en een open travee. Meer kan er niet bij.' }; if (w === 'opslag') m.hw = Math.max(m.hw, N.SOORT[s.soort].hwO); m[w] = w === 'loggia' ? 1.5 : w === 'portaal' ? 1.6 : .95; } else { const w = op.slice().reverse().find(k => m[k]); if (!w) return { fout: 'Er is geen aanbouw meer om weg te halen.' }; delete m[w]; } if (m.opslag && m.vakOpen == null) m.vakOpen = 1; }
    else return { fout: 'Dat kan hier niet.' };
    const f = passend(st, s); if (f) return { fout: f }; const E = st.erven.find(q => q.id === s.erf); if (E) { erfOm(st, E); if (st.fase > 1 && erfBotst(st, E)) return { fout: 'Dan loopt het erf over een ander erf of over het pad.' }; } return { staat: st, id: s.id };
  }
  const NAAM = { hut: 'Hut', huis: 'Lang huis', stal: 'Stal', schuur: 'Graanschuurtje', tent: 'Tent' };
  function info(staat, id) { if (isErf(id)) { const e = staat.erven.find(q => 'erf' + q.id === id); if (!e) return null; const n = staat.gebouwen.filter(g => g.erf === e.id).length; return { titel: 'Erf', tekst: `Een erf met ${n} ${n === 1 ? 'gebouw' : 'gebouwen'}. Verschuif het en alles wat erop staat gaat mee; omheining, poort en pad volgen.`, kan: ['verschuif', 'draai', 'groter', 'kleiner', 'weg'] }; }
    const s = staat.gebouwen.find(g => g.id === id); if (!s) return null; const m = s.m, d = [`${m.L.toFixed(1)} × ${m.B.toFixed(1)} m`]; if (m.portaal) d.push('open travee onder hetzelfde dak'); if (m.loggia) d.push('schaduwdak voor de deur'); if (m.opslag) d.push('opslag onder het doorgetrokken dak'); if (m.schouw) d.push('stenen haardmuur met schoorsteen'); if (s.steen) d.push(s.steen === 1 ? 'achterwand al in steen, voorgevel nog hout' : 'alle muren in steen, nog onder riet');
    return { titel: s.steen === 1 ? 'Huis in ombouw' : s.steen ? 'Huis met stenen muren' : NAAM[s.soort], tekst: d.join(', ') + '.', kan: ['verschuif', 'draai', 'groter', 'kleiner', ...(s.soort === 'hut' || s.soort === 'huis' ? ['laagErbij', 'laagEraf'] : []), 'weg'], namen: { laagErbij: 'Aanbouw erbij', laagEraf: 'Aanbouw eraf' } }; }
  function cameras(staat) { const p = planVan(staat), h = (x, z, d) => [x, p.grond(x, z) + d, z], G = p.gebouwen.length ? p.gebouwen : [{ x: p.midden[0], z: p.midden[1] }], mx = G.reduce((s, g) => s + g.x, 0) / G.length, mz = G.reduce((s, g) => s + g.z, 0) / G.length, wijd = Math.max(11, ...G.map(g => Math.hypot(g.x - mx, g.z - mz)));
    const C = { overzicht: { van: h(mx + wijd * .95, mz + wijd * 1.75, wijd * 1.05), naar: h(mx, mz, 0), fov: 42 }, silhouet: { van: h(mx + wijd * .5, mz + wijd * 2.1, 2.2), naar: h(mx, mz, 2.4), fov: 40 }, vanboven: { van: h(mx, mz + 6, wijd * 3), naar: h(mx, mz, 0), fov: 42 } };
    const L = p.pad, a = L[Math.floor(L.length * .3)], b = L[Math.floor(L.length * .62)]; C.ooghoogte = { van: h(a[0], a[1], 1.65), naar: h(b[0], b[1], 1.7), fov: 58 };
    const e = p.erven[0], g = e && p.gebouwen.find(q => q.id === e.hoofd); if (g) { const P = N.voorDeur(g, 7.5), d = N.naarWereld(g, 0, 0); C.erf = { van: h(P[0] + (d[1] - P[1]) * .3, P[1] - (d[0] - P[0]) * .3, 1.65), naar: h(d[0], d[1], 1.8), fov: 58 }; const o = N.omtrek(g), q = N.naarWereld(g, o.u1 + 3, o.v1 + 1.5), t = N.naarWereld(g, o.u1 - 1.6, 0); C.dichtbij = { van: h(q[0], q[1], 1.6), naar: h(t[0], t[1], 1.5), fov: 55 }; }
    return C; }
  // groei: de eerste n gebouwen; het jongste staat nog in de steigers, met een erf zodra er een huis is
  function groei(staat, n) { const G = staat.gebouwen.slice().sort((a, b) => a.jaar - b.jaar || a.id - b.id), aan = G.slice(0, n), st = kopie(staat); st.gebouwen = aan.map((g, i) => ({ ...kopie(g), stand: Math.min(g.stand ?? 99, i === n - 1 && n < G.length ? 2.9 : i === n - 2 && n < G.length ? 4.6 : 99) })); st.later = G.slice(n).map(kopie); st.erven = st.erven.filter(e => aan.some(g => g.erf === e.id)); for (const e of st.erven) if (!aan.some(g => g.id === e.hoofd)) e.hoofd = aan.find(g => g.erf === e.id).id; return st; }
  return { voorstel, groei, vlakken, binnen: (x, z) => Math.hypot(x - M[0], z - M[1]) < R - 1, bewerk, info, cameras, planVan, midden: M };
}
