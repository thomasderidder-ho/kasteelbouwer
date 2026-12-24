/* Eén stof per soort: de grafische kaart buigt en kleurt het dier. iS per dier = [fase, hoe hard het beweegt (0 tot 1), houding, eigen kleurkeuze]; iK = kleur van de vleugels (vlinder). */
import * as THREE from 'three';
import { U, WOLK } from '../../stof.js';
const BUIG = {
  /* hagedis: lijf en staart kronkelen achterwaarts, poten kruiselings; in rust ligt de staart in een bocht en tilt ze de kop */
  hagedis: `float s = -p.x; float act = iS.y; p.z += act * sin(s * 48. - iS.x) * (.0032 + .0088 * smoothstep(-.02, .13, s)); float st = max(0., s - .012); p.z += (1. - act) * iS.w * (st * st * 3.2 - st * st * st * 34.); p.x += (1. - act) * abs(iS.w) * st * st * 1.6; float kop = smoothstep(.026, .062, p.x) * (1. - step(.5, aD.x) * step(aD.x, 1.5)); p.y += kop * iS.z * .010; p.y += iS.z * .0022 * smoothstep(-.02, .03, p.x) * (1. - step(.5, aD.x) * step(aD.x, 1.5));
    if (aD.x > .5 && aD.x < 1.5) { float f = iS.x + aD.y; p.x += act * .0095 * sin(f) * aD.z; p.y += act * .0055 * max(0., cos(f)) * aD.z; }`,
  kikker: `p = mix(p, position2, iS.y); if (aD.x > 3.5 && aD.x < 4.5) { float w = min(1., aD.z) * iS.z; p.y -= w * .0062; p.x += w * .0030; p.z *= 1. + .45 * w; } p.y *= 1. + .02 * sin(iS.x) * (1. - iS.y);`,
  vlinder: `if (aD.x > 1.5) { float h = iS.z * 1.5, r = abs(p.z); p.z = cos(h) * r * aD.y; p.y += sin(h) * r; float b = iS.y * .35 * cos(iS.x) * aD.z * aD.z; p.y -= b * .010; } else p.y += iS.y * -.002 * iS.z;`,
  bij: `if (aD.x > 1.5) { float h = iS.y * 1.1 * sin(iS.x) - (1. - iS.y) * .1, r = abs(p.z); p.z = cos(h) * r * aD.y; p.y += sin(h) * r; if (iS.y < .5) p.x -= r * .8; }`,
  vis: `p.z += (.0012 + .0050 * iS.y) * sin(-p.x * 95. - iS.x) * smoothstep(.024, -.030, p.x);`,
  forel: `p.y *= .3; p.z += (.004 + .011 * iS.y) * sin(-p.x * 24. - iS.x) * smoothstep(.10, -.12, p.x);`,
};
const VERF = {
  hagedis: `if (vD.x < .5) { float rug = smoothstep(.0068, .0095, vR.y) + smoothstep(-.02, -.05, vR.x); vec4 n = texture2D(uRuis, vR.xz * vec2(46., 62.) + vT * 3.7), n2 = texture2D(uRuis, vR.xy * 71. + vT); float vl = smoothstep(.50, .60, n.r * .55 + n2.g * .45 + .10 * cos(abs(vR.z) * 900.)); vec3 g = mix(c, vec3(.115, .120, .038), .35 + .35 * step(0., vT)) * .55; c = mix(g, vec3(.030, .024, .016), vl * .8); c *= .85 + .3 * n2.r; float zij = smoothstep(.0008, 0., abs(abs(vR.z) - .0052)) * step(vR.x, .04) * step(-.03, vR.x); c = mix(c, vec3(.36, .33, .20), zij * .55); } `,
  kikker: `c *= .84 + .32 * texture2D(uRuis, vR.xz * 24. + vR.y * 9. + vT).r; if (vD.x > 2.5 && vD.x < 3.5) { vec2 q = vec2(vR.x - .0125, (vR.y - .0234) * 1.6); c = mix(vec3(.34, .20, .05), vec3(.006), smoothstep(.0017, .0012, length(q))); }`,
  vlinder: `if (vD.x > 1.5) { float rand = smoothstep(.45, .75, vD.w + .25 * (texture2D(uRuis, vR.xz * 30.).r - .5)); vec3 bov = mix(vK, vec3(.035, .026, .022), rand * vT); vec3 ond = mix(vK, vec3(.42, .40, .33), .62) * (.9 + .2 * texture2D(uRuis, vR.xz * 55.).g); c = gl_FrontFacing ? bov : ond; c *= .86 + .14 * smoothstep(.0, .006, abs(fract(atan(vR.x + .002, abs(vR.z)) * 5.) - .5) * .02); }`,
  forel: `float br = mix(.0235, .008, smoothstep(.04, -.08, vR.x)) * smoothstep(.122, .085, vR.x) + .001, q = abs(vR.z) / br; /* 0 = midden van de rug, 1 = flank */ vec4 n = texture2D(uRuis, vR.xz * vec2(9., 11.) + vT); vec2 g = vR.xz * 105. + vT * 9., id = floor(g), f = fract(g) - .5; float k = fract(sin(dot(id, vec2(12.9, 78.2))) * 43758.5), st = smoothstep(.34, .20, length(f - (k - .5) * .4)) * step(.38, k) * step(-.09, vR.x); c = mix(vec3(.050, .052, .024), vec3(.20, .17, .075), smoothstep(.35, 1., q)) * (.7 + .6 * n.r); c = mix(c, q > .55 && k > .72 ? vec3(.26, .035, .015) : vec3(.010, .010, .007), st * .85); /* zwarte stippen, op de flank enkele rode */ bool vin = vR.x < -.092 || q > 1.25; if (vin) c = vec3(.13, .11, .055); diffuseColor.a = (vin ? .34 : .66) * (1. - vK.x);`,
  bij: '', vis: `c *= vT > 1.5 ? 1.15 : .42; c *= .85 + .3 * texture2D(uRuis, vR.xy * 40. + vT).r;`,
};
export function maakStof(soort) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: soort === 'vlinder' || soort === 'bij' || soort === 'vis' || soort === 'forel' ? THREE.DoubleSide : THREE.FrontSide }); if (soort === 'forel') { m.transparent = true; m.depthWrite = false; }
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aD, iS; attribute vec3 iK; ${soort === 'kikker' ? 'attribute vec3 position2;' : ''} varying vec4 vD; varying vec3 vR, vWk, vK; varying float vT;`).replace('#include <begin_vertex>', `vec3 p = position; vD = aD; vR = position; vT = iS.w; vK = iK; ${BUIG[soort]} vec3 transformed = p; vWk = (modelMatrix * instanceMatrix * vec4(p, 1.)).xyz;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vD; varying vec3 vR, vWk, vK; varying float vT; ${WOLK}`).replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 c = diffuseColor.rgb; ${VERF[soort]} diffuseColor.rgb = c; }`)
      .replace('#include <aomap_fragment>', `{ float w = wolk(vWk); reflectedLight.directDiffuse *= w;
        #if NUM_DIR_LIGHTS > 0
        vec3 lz = directionalLights[0].direction, vk = normalize(vViewPosition), hv = normalize(lz + vk); ${soort === 'vlinder' ? 'if (vD.x > 1.5) reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * RECIPROCAL_PI * w * .55 * max(0., dot(-normal, lz)); /* licht door het vlies */' : `reflectedLight.directDiffuse += directionalLights[0].color * w * ${soort === 'kikker' ? '(.035 * pow(max(0., dot(normal, hv)), 24.) + step(2.5, vD.x) * step(vD.x, 3.5) * .6 * pow(max(0., dot(normal, hv)), 80.))' : soort === 'vis' ? '.09 * pow(max(0., dot(normal, hv)), 16.)' : '(.035 * pow(max(0., dot(normal, hv)), 18.) + step(2.5, vD.x) * .5 * pow(max(0., dot(normal, hv)), 60.))'};`}
        #endif
      }`); };
  m.customProgramCacheKey = () => 'klein ' + soort; return m;
}
export function maakTroep(geo, soort, max) { const g = geo.clone(), m = new THREE.InstancedMesh(g, maakStof(soort), max), S = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), K = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); S.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iS', S); g.setAttribute('iK', K); m.count = 0; m.visible = false; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.renderOrder = soort === 'forel' ? 7 : 2; m.name = 'klein ' + soort; return { m, S, K }; }
