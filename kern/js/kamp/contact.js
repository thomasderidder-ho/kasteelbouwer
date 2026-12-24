/* Kamp: hoe een lijf de grond raakt en hoe schaduw op een lijf valt.
   1. Vlekken: een zachte, donkere plek onder elke voet of hoef en een lichtere onder het lijf. De zonneschaduw is te grof om een voet aan de grond te binden; onder een zool komt ook geen licht van de hemel.
      Alle vlekken samen zijn één tekenopdracht. Tilt een voet op, dan wordt zijn vlek breder en lichter.
   2. zachteSchaduw: leest de zonneschaduw op een lijf met negen vaste stalen in plaats van vijf wisselende: een gelijkmatige overgang, zonder zaagrand of stippels. */
import * as THREE from 'three';
const T = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3(), P = new THREE.Vector3(), S = new THREE.Vector3(), D = new THREE.Quaternion();
export function maakVlekken(max) {
  const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), a = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); g.setAttribute('iA', a);
  const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, depthWrite: false, /* in de vaste ronde, na de grond en voor de lijven (renderOrder): zo mag de vlek een handbreed naar het oog schuiven en verdwijnt ze niet onder een bult in de grond, zonder op een schoen te vallen */ vertexShader: 'attribute float iA; varying vec2 q; varying float d; void main() { q = uv * 2. - 1.; d = iA; vec4 v = viewMatrix * instanceMatrix * vec4(position, 1.); v.xyz *= 1. - min(.5, .22 / max(.3, length(v.xyz))); gl_Position = projectionMatrix * v; }', fragmentShader: 'varying vec2 q; varying float d; void main() { float r = 1. - min(1., dot(q, q)); gl_FragColor = vec4(.018, .016, .012, d * smoothstep(0., .9, r)); }' }), max); m.frustumCulled = false; m.renderOrder = 1; let n = 0;
  return { mesh: m, begin() { n = 0; },
    /* plaats op de grond, helling (gx, gz), kijkhoek a, halve lengte en breedte, donkerte */
    zet(x, y, z, gx, gz, h, l, b, k) { if (n >= max || k < .01) return; Q.setFromUnitVectors(Y, N.set(-gx, 1, -gz).normalize()).multiply(D.setFromAxisAngle(Y, -h)); m.setMatrixAt(n, T.compose(P.set(x, y, z).addScaledVector(N, .012), Q, S.set(l, 1, b))); a.array[n++] = k; },
    voet(v, l, b, k = .62) { const los = v.k > 0 && v.u >= 0 ? Math.sin(Math.PI * v.u) : v.u >= 0 ? .4 * Math.sin(Math.PI * v.u) : 0, gx = v.gx || 0, gz = v.gz || 0; this.zet(v.x, v.y - (v.u >= 0 ? (v.k || 0) * los * los * .9 : 0), v.z, gx, gz, v.a || 0, l * (1 + .5 * los), b * (1 + .5 * los), k * (1 - .75 * los)); },
    eind() { m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; a.needsUpdate = true; } } }; }
const ZACHT = `#if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF )
float zachtS(sampler2DShadow m, vec2 maat, float sterk, float bias, float straal, vec4 c) { c.xyz /= c.w; c.z += bias; if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1.) return 1.; vec2 t = 1.15 / maat; float s = texture(m, c.xyz) * .25;
  s += (texture(m, vec3(c.xy + vec2(t.x, 0.), c.z)) + texture(m, vec3(c.xy - vec2(t.x, 0.), c.z)) + texture(m, vec3(c.xy + vec2(0., t.y), c.z)) + texture(m, vec3(c.xy - vec2(0., t.y), c.z))) * .125; s += (texture(m, vec3(c.xy + t, c.z)) + texture(m, vec3(c.xy - t, c.z)) + texture(m, vec3(c.xy + vec2(t.x, -t.y), c.z)) + texture(m, vec3(c.xy + vec2(-t.x, t.y), c.z))) * .0625; return mix(1., s, sterk); }
#endif`;
/* verse sneeuw blijft liggen op wat naar boven kijkt: schouders, kap, rug. waarde 0 tot 1, gezet door wie het weer kent */
export const SNEEUW = { value: 0 }, sneeuwOp = (f, plek, waar = 'true') => f.replace('#include <common>', '#include <common>\nuniform float uSnw;').replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
if (uSnw > 0. && (${waar})) { float opw = (vec4(normalize(vNormal), 0.) * viewMatrix).y, sr = texture2D(uRuis, ${plek}.xz * 2.3 + ${plek}.y).r + .5 * texture2D(uRuis, ${plek}.xz * 9. + ${plek}.y * 3.).g; float sn = uSnw * smoothstep(.62, 1.05, opw + (sr - .75) * .45) * (.55 + .6 * texture2D(uRuis, ${plek}.xz * 31. + ${plek}.y * 17.).r); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.70, .75, .81), min(.8, sn)); }`);
/* alles wat een lijf is, komt na de vlekken */
export const naVlekken = g => g.traverse(o => { if (o.isMesh && o.renderOrder < 2) o.renderOrder = 2; });
export const zachteSchaduw = f => f.replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n' + ZACHT).replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getShadow( directionalShadowMap', '\n#ifdef SHADOWMAP_TYPE_PCF\n#define leesS zachtS\n#else\n#define leesS getShadow\n#endif\nleesS( directionalShadowMap'));
