/* Zoet water van heel dichtbij: plas en stroompje. Overgenomen van kern/js/zoet.js (thread kust, tak 36nu5a), maar met de diepte per punt in plaats van uit de landkaart, want die is hier te grof (één vakje per meter).
   De spiegel is doorzichtig en draagt enkel weerspiegeling, glans, rimpels en schuim; het slib in het water dekt de bodem af naarmate het dieper is. */
import * as THREE from 'three';
import { U, WOLK } from '../../kern/js/stof.js';
import { L } from '../../kern/js/lucht.js';
const HALF = 210, N = 421;
/* aW per punt: x = diepte, y = verval (0 vlak, 1 valt), z = meter langs de stroom, w = meter dwars op de stroom. Het water stroomt naar grotere z */
export function maakWaterStof() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...U, ...L, uSlib: { value: 1 }, uT: { value: 0 }, uPeil: { value: 0 }, uSnel: { value: 1 }, uZicht: { value: 1 }, uRegen: { value: 0 }, uGlans: { value: 0 } },
    vertexShader: 'attribute vec4 aW; uniform float uPeil; varying vec4 vA; varying vec3 vW; void main() { vA = aW; vA.x += uPeil; vec4 q = modelMatrix * vec4(position, 1.); q.y += uPeil; vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
    fragmentShader: `varying vec4 vA; varying vec3 vW; uniform sampler2D uHoogte; uniform vec3 uHemel, uZonK, uTop, uKim, uWolkA, uWolkB; uniform vec2 uDek; uniform float uSlib, uT, uSnel, uZicht, uRegen, uGlans; ${WOLK}
    void main() { vec2 p = vW.xz; float h = vA.x + (texture2D(uRuis, p * .9).r - .5) * .03 + (texture2D(uRuis, p * 3.1).g - .5) * .014; if (h < .001) discard; float val = clamp(vA.y, 0., 1.); vec3 V = cameraPosition - vW; float af = length(V); V /= af; float dun = smoothstep(0., .07, h);
      /* rimpels: gerekt langs de stroom en meegevoerd in twee fasen, zodat ze nooit uitrekken */
      vec2 s = vec2(vA.w * 2.4, vA.z); float snel = uSnel * (.5 + 1.6 * val), f1 = fract(uT * .5), f2 = fract(uT * .5 + .5), wf = abs(2. * f1 - 1.); vec2 m1 = vec2(0., -snel * (f1 - .5) * 2.4), m2 = vec2(0., -snel * (f2 - .5) * 2.4);
      vec2 st = mix(texture2D(uRuis, (s + m1) * vec2(.5, .21)).rg, texture2D(uRuis, (s + m2) * vec2(.5, .21) + .37).rg, wf) - .5, fijn = mix(texture2D(uRuis, (s + m1) * vec2(1.3, .62)).gr, texture2D(uRuis, (s + m2) * vec2(1.3, .62) + .61).gr, wf) - .5;
      vec2 g = (st * .3 + fijn * .28 * smoothstep(26., 6., af)) * uSnel * (.45 + 1.1 * val) * dun; { float w0 = (texture2D(uRuis, p * .3 + uT * .012).r - .5) * 9.; vec2 d1 = vec2(-.9, .44), d2 = vec2(-.64, .77); g += (d1 * .022 * cos(dot(d1, p) * 13. - uT * 4.1 + w0) + d2 * .017 * cos(dot(d2, p) * 21. - uT * 5.2 - w0)) * smoothstep(40., 8., af) * dun; }
      /* regen: kringen die uitdijen, elk vakje op zijn eigen moment */
      if (uRegen > 0. && af < 30.) for (int k = 0; k < 2; k++) { vec2 q = p * (k == 0 ? 4.3 : 6.1) + float(k) * .4, c = floor(q), v = fract(q) - .5; vec3 r = texture2D(uRuis, (c + .5) * .137).rgb; float t = fract(uT * 1.3 + r.r * 7. + float(k) * .5); v -= (r.gb - .5) * .5; float a = length(v), ring = sin((a - t * .42) * 60.) * smoothstep(.06, 0., abs(a - t * .42)) * (1. - t); g += normalize(v + 1e-4) * ring * .3 * uRegen * dun; }
      vec3 dx = dFdx(vW), dy = dFdy(vW), vl = normalize(cross(dx, dy)); vl *= sign(vl.y); vec3 n = normalize(vl + vec3(-g.x, 0., -g.y)); float nv = max(dot(n, V), 0.), fr = min(.03 + .97 * pow(1. - nv, 4.), .88); vec3 r = reflect(-V, n); r.y = abs(r.y); vec3 lucht = mix(uKim, uTop, 1. - exp(-r.y * 3.)); lucht = mix(lucht, mix(uWolkA, uWolkB, .5), uDek.x * uDek.y * .6);
      /* wat boven de oever uitsteekt, weerspiegelt donker: de oever zelf, het gras, en verderop de bomen */
      float oevT = 0.; { vec2 rr = normalize(r.xz + 1e-4); float oev = 0.; for (int i = 0; i < 4; i++) { float a = i == 0 ? .7 : i == 1 ? 2.4 : i == 2 ? 8. : 24.; vec2 q = clamp(p + rr * a, -${HALF - 2}., ${HALF - 2}.); float top = texture2D(uHoogte, (q + ${HALF}.5) / ${N}.).r + (i < 2 ? .22 : i == 2 ? 1. : 4.5 * texture2D(uRuis, q * .09).g) - vW.y - r.y * a; oev = max(oev, smoothstep(-.05 - a * .05, .06 + a * .08, top)); } float bl = texture2D(uRuis, vec2(dot(p, vec2(.7, -.7)) * .3, .3) + g * .8).g; oevT = oev; lucht = mix(lucht, mix(vec3(.1, .11, .05), vec3(.24, .2, .11), bl) * (uHemel * .7 + uZonK * .16), oev * .9); }
      fr = mix(fr, 1., uGlans * (1. - oevT * .6)); fr *= mix(.3, 1., smoothstep(0., .05, h)); fr = max(fr, .1 * smoothstep(0., .008, h) * smoothstep(.03, .012, h));   /* het vlies waar het water de oever raakt vangt altijd wat licht */
      float zs = wolk(vW); vec3 li = uHemel * .55 + uZonK * (.12 + .75 * zs) * max(uZon.y, .12), c = lucht * fr + uZonK * pow(max(dot(n, normalize(V + uZon)), 0.), 420.) * 1.1 * zs * smoothstep(0., .1, uZon.y) * (1. - uRegen); float a = fr;
      /* het water zelf: helder donkert het de bodem wat, met slib dekt het hem af */
      float dicht = 1. - exp(-max(h, 0.) * mix(2.6, 26., uSlib) / max(nv, .35)); vec3 kleur = mix(vec3(.028, .05, .036), mix(vec3(.13, .092, .05), vec3(.2, .15, .09), st.x + .5), uSlib) * li * clamp(1. + g.y * 3.2 + g.x * 1.6, .45, 1.9); c += kleur * dicht * (1. - a); a += dicht * (1. - a);
      /* schuim waar het valt, en losse vlokken die meedrijven */
      float str = mix(texture2D(uRuis, (s + m1) * vec2(.75, .33)).g, texture2D(uRuis, (s + m2) * vec2(.75, .33) + .19).g, wf) * .5 + mix(texture2D(uRuis, (s + m1) * vec2(2.1, 1.2)).r, texture2D(uRuis, (s + m2) * vec2(2.1, 1.2) + .5).r, wf) * .5, sch = clamp(smoothstep(.12, .7, val) * smoothstep(.46, .62, str + val * .1) * .85 + smoothstep(.64, .78, str) * .13 * uSnel * smoothstep(.02, .06, h), 0., .9);
      vec3 sk = mix(vec3(.8, .84, .8), vec3(.56, .48, .37), uSlib) * (uHemel * .6 + uZonK * (.1 + .3 * zs) * .7); c = mix(c, sk, sch); a = mix(a, 1., sch);
      gl_FragColor = vec4(c, a) * smoothstep(.001, .018, h) * uZicht;
      #include <colorspace_fragment>
    }` });
}
