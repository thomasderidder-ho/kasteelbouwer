/* Het beeld van de rots per gesteente: zelfde functie rots(plek, normaal) als GRANIET in corsica.js, telkens met de barsten en lagen die bij het gesteente horen. Kleuren zijn schattingen uit algemene kennis.
   kalk: dikke, bijna vlakke banken, lichtgrijs met roestige strepen; lei: dunne, steil gekantelde platen, blauwgrijs; lava: donkere zuilen en slakken; zand: warme, dunne lagen met schuine gelaagdheid */
import { LAAGGLSL } from './lagen.js';
const KOP = `float gVoeg = 1.; vec2 kant(vec3 p) { vec3 vn = abs(cross(dFdx(p), dFdy(p))); return vn.y > max(vn.x, vn.z) * 1.4 ? p.xz : vn.x > vn.z ? p.zy : p.xy; }
float naad(float u, float w) { return smoothstep(w, 0., .5 - abs(fract(u) - .5)); }`;
const NAT = `c = mix(c, vec3(.25, .26, .17), smoothstep(.55, .7, b.g * .6 + g.r * .4) * .4);`;
export const GESTEENTE = {
  /* kalk op klei in schuine lagen: alles hangt aan de afstand tot het bovenvlak van het pakket (lagen.js), dus de banden lopen over het hele eiland door */
  kalkklei: `${KOP} ${LAAGGLSL} vec3 rots(vec3 p, vec3 n) { vec2 q = kant(p); vec4 a = texture2D(uRuis, p.xz * .012 + p.y * .006), b = texture2D(uRuis, q * .05), g = texture2D(uRuis, q * .24 + .3), k = texture2D(uRuis, q * .95), f = texture2D(uRuis, q * 2.9 + .17);
    float s = p.y - laagvlak(p.xz), l = (s + (a.r - .5) * 1.1 + (g.r - .5) * .3) / 2.9, nr = floor(l), t = fract(sin(nr * 12.9) * 437.5), u = (p.x + p.z * .7) * .13 + (a.g - .5) * 2. + (g.b - .5) * .22 + t * 3.; vec3 d = laagdeel(s + (a.b - .5) * .8);
    vec3 c = mix(vec3(.56, .52, .44), vec3(.7, .64, .53), t); c = mix(c, vec3(.62, .43, .25), smoothstep(.56, .72, texture2D(uRuis, vec2((p.x + p.z) * .06, p.y * .012)).b) * .5 * (1. - smoothstep(.5, .8, n.y))); ${NAT}
    /* elke bank breekt in kleinere lagen. De bovenrand vangt licht, onder een uitstekende bank ligt schaduw; de blokken tussen de barsten verschillen elk een beetje van kleur */
    float m = l * 4. + t + (k.g - .5) * .5, mt = fract(sin(floor(m) * 7.3 + 1.7) * 91.7), hard = step(.45, mt), bl = fract(sin(dot(vec2(floor(u * 2. + mt * 5.), floor(m)), vec2(12.9, 78.2))) * 437.5), fl = fract(l), fm = fract(m);
    float zij = 1. - smoothstep(.6, .85, n.y); c *= 1. + zij * ((hard - .5) * .14 + (bl - .5) * .16 + .16 * smoothstep(.72, .96, fl) - .3 * smoothstep(.2, .02, fl) + hard * (.12 * smoothstep(.6, .9, fm) - .22 * smoothstep(.22, .04, fm)));
    c *= 1. - .5 * max(naad(l, .05), max(naad(m, .1) * .3, naad(u, .014) * .7)) * gVoeg * smoothstep(.15, .4, g.g) - .3 * naad(u * 2. + mt * 5., .02) * hard * zij * gVoeg;
    float r = fract(s * .23 + (a.r - .5) * 1.1 + (b.r - .5) * .25); vec3 kl = mix(vec3(.4, .405, .365), vec3(.475, .455, .38), smoothstep(.45, .6, r) * smoothstep(1., .8, r) * (.35 + .65 * b.b)); kl = mix(kl, vec3(.5, .4, .25), smoothstep(-3.5, -.5, s + 16.) * .7); kl *= .9 + .2 * b.g;   /* blauwgrijze klei met lichtere banden, bovenaan roestig waar het water eruit komt */
    { /* regen snijdt geultjes in de klei, recht naar beneden */ float w = (p.x * .8 + p.z * .6), ge = texture2D(uRuis, vec2(w * .31 + (g.r - .5) * .16 + (b.g - .5) * .4, p.y * .05)).g; kl *= 1. - .17 * zij * smoothstep(.54, .38, ge) + .08 * smoothstep(.52, .66, ge) * zij; }
    vec3 me = mix(vec3(.62, .56, .44), vec3(.7, .65, .54), step(.5, fract(s * .4 + (a.r - .5)))) * (1. - .25 * naad(s * .8, .08)) * (1. + zij * (bl - .5) * .14 - zij * .22 * smoothstep(.2, .03, fract(s * .8 + (k.g - .5) * .25)));
    c = c * d.x + kl * d.y + me * d.z; return c * (.62 + .28 * g.b + .28 * k.g + .24 * f.b); }`,
  kalk: `${KOP} vec3 rots(vec3 p, vec3 n) { vec2 q = kant(p); vec4 a = texture2D(uRuis, p.xz * .012 + p.y * .006), b = texture2D(uRuis, q * .05), g = texture2D(uRuis, q * .24 + .3), k = texture2D(uRuis, q * .95);
    float l = (p.y + p.x * .03 - p.z * .02 + (a.r - .5) * 5.) * .42, nr = floor(l), t = fract(sin(nr * 12.9) * 437.5), u = (p.x + p.z * .7) * .13 + (a.g - .5) * 2. + t * 3.;
    vec3 c = mix(vec3(.55, .53, .47), vec3(.66, .62, .53), t); c = mix(c, vec3(.6, .43, .26), smoothstep(.56, .72, texture2D(uRuis, vec2((p.x + p.z) * .06, p.y * .012)).b) * .55 * (1. - smoothstep(.5, .8, n.y)));
    ${NAT} c *= 1. - .5 * max(naad(l, .07), naad(u, .012) * .7) * gVoeg * smoothstep(.2, .45, g.g); return c * (.74 + .28 * g.b + .28 * k.g); }`,
  lei: `${KOP} vec3 rots(vec3 p, vec3 n) { vec2 q = kant(p); vec4 a = texture2D(uRuis, p.xz * .012 + p.y * .009), b = texture2D(uRuis, q * .05), g = texture2D(uRuis, q * .24 + .3), k = texture2D(uRuis, q * .95);
    float l = p.y * .75 + p.x * .5 - p.z * .85 + (a.r - .5) * 1.6 + (b.b - .5) * .35, t = fract(sin(floor(l * .55) * 12.9) * 437.5), d = fract(sin(floor(l * 2.6) * 7.7) * 91.3);
    vec3 c = mix(vec3(.225, .25, .28), vec3(.36, .375, .38), t * .6 + d * .4); c = mix(c, vec3(.33, .285, .235), smoothstep(.55, .7, a.b * .5 + b.r * .5) * .4);
    ${NAT} c *= 1. - .5 * max(naad(l * .55, .05), naad(l * 2.6, .1) * .5) * gVoeg * smoothstep(.15, .4, g.g); return c * (.74 + .3 * g.b + .28 * k.g); }`,
  lava: `${KOP} vec3 rots(vec3 p, vec3 n) { vec2 q = kant(p); vec4 a = texture2D(uRuis, p.xz * .012 + p.y * .009), b = texture2D(uRuis, q * .05), g = texture2D(uRuis, q * .24 + .3), k = texture2D(uRuis, q * .95);
    float laag = (p.y + (a.r - .5) * 9.) * .11, t = fract(sin(floor(laag) * 12.9) * 437.5), u = (p.x * .8 + p.z * .6) * .8 + (b.r - .5) * .9, v = (p.z * .8 - p.x * .6) * .8 + (b.b - .5) * .9, zuil = step(.42, fract(laag));
    vec3 c = mix(vec3(.17, .155, .15), vec3(.27, .24, .225), t); c = mix(c, vec3(.36, .16, .1), (1. - zuil) * .5 * smoothstep(.4, .6, b.g + (t - .5) * .4));
    c = mix(c, vec3(.36, .36, .31), smoothstep(.58, .7, g.b * .5 + b.g * .5) * .45); c *= 1. - .5 * max(naad(u, .07), naad(v, .07)) * zuil * (1. - smoothstep(.6, .85, n.y)) * gVoeg; return c * (.7 + .36 * g.b + .34 * k.g); }`,
  zand: `${KOP} vec3 rots(vec3 p, vec3 n) { vec2 q = kant(p); vec4 a = texture2D(uRuis, p.xz * .012 + p.y * .006), b = texture2D(uRuis, q * .05), g = texture2D(uRuis, q * .24 + .3), k = texture2D(uRuis, q * .95);
    float l = (p.y + p.x * .06 + (a.r - .5) * 6.) * .8, nr = floor(l), t = fract(sin(nr * 12.9) * 437.5), s = (p.y * 2.2 + (p.x + p.z) * (t - .5) * 1.4) * 2.;
    vec3 c = mix(vec3(.6, .45, .28), vec3(.72, .58, .38), t); c = mix(c, vec3(.55, .32, .17), smoothstep(.5, .7, a.b * .4 + t * .6) * .5);
    ${NAT} c *= 1. - .4 * naad(l, .06) * gVoeg * smoothstep(.2, .45, g.g) - .1 * naad(s, .2); return c * (.76 + .28 * g.b + .24 * k.g); }`,
  /* tuf: verharde as in honderden lagen, okergeel tot grijs, met donkere brokjes en hier en daar een band van zwarte slakken; zacht, dus regen snijdt er geultjes in */
  tuf: `${KOP} vec3 rots(vec3 p, vec3 n) { vec2 q = kant(p); vec4 a = texture2D(uRuis, p.xz * .012 + p.y * .006), b = texture2D(uRuis, q * .05), g = texture2D(uRuis, q * .24 + .3), k = texture2D(uRuis, q * .95);
    float l = (p.y + p.x * .05 + (a.r - .5) * 8. + (b.g - .5) * .8) * .5, nr = floor(l), t = fract(sin(nr * 12.9) * 437.5), m = l * 5. + t, d = fract(sin(floor(m) * 7.7) * 91.3), zij = 1. - smoothstep(.6, .85, n.y);
    vec3 c = mix(vec3(.54, .44, .28), vec3(.66, .57, .4), t * .6 + d * .4); c = mix(c, vec3(.23, .2, .185), step(.84, t) * .75 * zij); c = mix(c, vec3(.58, .36, .2), smoothstep(.55, .72, a.b * .5 + b.r * .5) * .35);
    float w = p.x * .8 + p.z * .6, ge = texture2D(uRuis, vec2(w * .22 + (g.r - .5) * .16 + (b.g - .5) * .4, p.y * .04)).g; c *= 1. - .22 * zij * smoothstep(.54, .38, ge); c = mix(c, vec3(.2, .18, .165), smoothstep(.66, .7, k.r) * .6);
    ${NAT} c *= 1. - .3 * naad(l, .06) * gVoeg * smoothstep(.2, .45, g.g) - .12 * naad(m, .12) * zij; return c * (.76 + .28 * g.b + .24 * k.g); }` };
/* losse keien en grind (rotsen op het strand, blokken in de rivier): de tint van hun gesteente; null = het graniet van het eigen eiland */
export const TINT = { kalk: [1.12, 1.06, .93], kalkklei: [1.14, 1.05, .88], klei: [.98, .84, .66], lei: [.62, .67, .72], lava: [.4, .37, .36], zand: [1.18, .93, .66], tuf: [.98, .84, .62] };
export const TINTGLSL = g => TINT[g] ? `c = mix(c, vec3(${TINT[g].map(v => v.toFixed(3))}) * dot(c, vec3(.35, .45, .2)), .85);` : '';
/* de kleur van zand en grind op het strand, als factor op het zand van het eigen eiland: kalk bijna wit (schelpgruis), lei grijs grind, lava zwart, zandsteen goudgeel. zand('.7, .6, .5') geeft de kleur voor de shader */
export const ZAND = { kalk: [1.2, 1.3, 1.46], kalkklei: [1.18, 1.1, 1.0], klei: [.92, .86, .78], lei: [.55, .65, .8], lava: [.24, .255, .3], zand: [1.12, 1.03, .84], tuf: [.62, .57, .5] };
export const zandKleur = g => c => { const f = ZAND[g]; return f ? `vec3(${c.split(',').map((v, i) => Math.min(.92, v * f[i]).toFixed(3))})` : `vec3(${c})`; };
