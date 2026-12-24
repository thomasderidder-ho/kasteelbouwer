/* De stof van de vogels: leest de botten uit een tabel op de grafische kaart (elke vogel een rij), en geeft veren hun schacht, zachte rand, onderkant en doorschijnend licht. */
import * as THREE from 'three';
import { U, WOLK } from '../../stof.js';
import { BREED } from './houding.js';
const KOP = `attribute vec3 aBot; attribute vec4 aEx; attribute vec2 iVogel; uniform highp sampler2D tBot; varying vec4 vEx; varying vec3 vRust, vW; varying float vTint;
  vec3 draai(vec4 q, vec3 p) { return p + 2. * cross(q.xyz, cross(q.xyz, p) + q.w * p); }`;
const STAND = `int rij = int(iVogel.x + .5), bA = int(aBot.x + .5) * 2, bB = int(aBot.y + .5) * 2; vec4 qA = texelFetch(tBot, ivec2(bA, rij), 0), qC = texelFetch(tBot, ivec2(bB, rij), 0), pA = texelFetch(tBot, ivec2(bA + 1, rij), 0), pB = texelFetch(tBot, ivec2(bB + 1, rij), 0); if (dot(qA, qC) < 0.) qC = -qC; vec4 qV = normalize(mix(qA, qC, aBot.z)), pV = mix(pA, pB, aBot.z);`;
export function maakVeren(max) {
  const data = new Float32Array(BREED * 4 * max), tabel = new THREE.DataTexture(data, BREED, max, THREE.RGBAFormat, THREE.FloatType); tabel.magFilter = tabel.minFilter = THREE.NearestFilter; tabel.needsUpdate = true;
  const tBot = { value: tabel }, stof = P => { const uOnder = { value: new THREE.Color(P.onder[0]) }, uVeer = { value: new THREE.Vector3(P.onder[1], P.schub ?? 1, P.doorschijn ?? .5) }, m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U, { tBot, uOnder, uVeer });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + KOP).replace('#include <beginnormal_vertex>', STAND + ' vec3 objectNormal = draai(qV, normal); vEx = aEx; vRust = position; vTint = iVogel.y;').replace('#include <begin_vertex>', 'vec3 transformed = draai(qV, position * pV.w) + pV.xyz; vW = transformed;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vEx; varying vec3 vRust, vW; varying float vTint; uniform vec3 uOnder, uVeer; ${WOLK}`)
        .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ?', '(gl_FrontFacing || vEx.x < .5 || vEx.x > 1.5 && vEx.x < 3.5) ?'))
        .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 c = diffuseColor.rgb; float l = dot(c, vec3(.3, .6, .1)), dicht = 1. - smoothstep(4., 16., distance(cameraPosition, vW));
          if (vEx.x > .5 && vEx.x < 1.5 || vEx.x > 3.5) { bool onder = vEx.y > 1.005 || (!gl_FrontFacing && vEx.y > 0.); if (onder) { c = mix(c, uOnder, min(1., vEx.y) * uVeer.x * smoothstep(.015, .11, l)); c *= .93; } }
          if (vEx.x > .5 && vEx.x < 1.5) { float a = abs(vEx.z); c *= mix(1., (1. - .22 * smoothstep(.09, .03, abs(vEx.z)) * step(vEx.w, .93)) * (1. - .2 * smoothstep(.72, 1., a)) * (.975 + .035 * sin((vEx.w * 95. + a * 16.))), dicht); }
          if (vEx.x > 3.5) { vec2 q = vec2(vEx.w * 7., vEx.z * 46.); float r = floor(q.x); q.y += mod(r, 2.) * .5; float d = length(vec2(fract(q.x) * .8, (fract(q.y) - .5) * 1.3)); c *= mix(1., 1. - .17 * smoothstep(.5, .72, d) + .05 * smoothstep(.5, .2, d), dicht * uVeer.y * step(.12, vEx.w)); }
          if (vEx.x < .5) { vec4 rr = texture2D(uRuis, vRust.xz * 2.3 + vRust.y); vec2 q = vec2(vRust.x * 105. + rr.r * 3.5, vEx.z * 15. + rr.g * 1.2); float r = floor(q.x); q.y += mod(r, 2.) * .5; float d = length(vec2(1. - fract(q.x), (fract(q.y) - .5) * 1.25)); c *= mix(1., 1. - .05 * smoothstep(.5, .9, d), dicht * uVeer.y); c *= .95 + .1 * texture2D(uRuis, vRust.xy * 3.1 + vRust.z * 1.7).g; }
          diffuseColor.rgb = c * vTint; }`)
        .replace('#include <aomap_fragment>', `{ float w = wolk(vW); reflectedLight.directDiffuse *= w;
          #if NUM_DIR_LIGHTS > 0
          vec3 lz = directionalLights[0].direction; if (vEx.x > .5 && vEx.x < 1.5 || vEx.x > 3.5) reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * RECIPROCAL_PI * w * uVeer.z * max(0., dot(-normal, lz)) * (vEx.x > 3.5 ? .35 : min(1., vEx.y + .001));
          if (vEx.x > 1.5 && vEx.x < 2.5) { vec3 hv = normalize(lz + normalize(vViewPosition)); reflectedLight.directDiffuse += directionalLights[0].color * w * (.55 * pow(max(0., dot(normal, hv)), 90.) + .05 * pow(max(0., dot(normal, hv)), 12.)); }
          #endif
        }`); };
    m.customProgramCacheKey = () => 'vogel'; m.shadowSide = THREE.DoubleSide; return m; };
  const schaduw = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); /* een vogel is te klein voor zijn eigen schaduw: lijf en gevouwen vleugel krimpen hier een beetje, de losse veren erop doen niet mee */ schaduw.onBeforeCompile = sh => { sh.uniforms.tBot = tBot; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + KOP).replace('#include <begin_vertex>', STAND + ' int dl = int(aBot.x + .5); bool vouw = dl == 12 || dl == 20; vec3 pr = position; if (vouw) pr *= aEx.x > .5 ? 0. : .93; else if (dl < 4) pr.yz *= .9; vec3 transformed = draai(qV, pr * pV.w) + pV.xyz; vEx = aEx; vRust = position; vW = transformed; vTint = 1.;'); }; schaduw.customProgramCacheKey = () => 'vogelschaduw';
  return { data, tabel, stof, schaduw };
}
/* een net dat voor een lijst vogels tegelijk getekend wordt */
export function maakNet(geo, stof, schaduw, max) { const g = new THREE.InstancedBufferGeometry(); g.setIndex(geo.index); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); const lijst = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2); lijst.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iVogel', lijst); g.instanceCount = 0; const m = new THREE.Mesh(g, stof); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.customDepthMaterial = schaduw; m.userData.lijst = lijst; return m; }
