/* Welke kwaliteit krijgt dit toestel? Dit staat apart omdat sommige bestanden het al bij het laden moeten weten.
   Volgorde: ?k= in het adres, dan de bewaarde keuze, dan het toestel zelf. ZWAAR = enkel op de game-pc: boomkronen en struiken met echte takken, fijne grond en graspollen (vergelijken: ?fijn=0 of ?fijn=1) */
const Q = new URLSearchParams(globalThis.__q ?? globalThis.location?.search ?? ''), STANDEN = ['licht', 'midden', 'vol'];
const kaartnaam = () => { try { const gl = document.createElement('canvas').getContext('webgl2'), e = gl.getExtension('WEBGL_debug_renderer_info'), naam = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; gl.getExtension('WEBGL_lose_context')?.loseContext(); return naam; } catch { return ''; } };
const kies = () => { if (STANDEN.includes(Q.get('k'))) return Q.get('k'); let bewaard = null; try { bewaard = localStorage.getItem('kern-kwaliteit'); } catch {} if (STANDEN.includes(bewaard)) return bewaard; if (/iPhone|iPad|Android/.test(globalThis.navigator?.userAgent ?? '')) return 'midden'; return /NVIDIA|Radeon RX|RTX|GeForce/i.test(kaartnaam()) ? 'vol' : 'licht'; };
export const STAND = kies();
export const ZWAAR = Q.has('fijn') ? Q.get('fijn') !== '0' : STAND === 'vol' || !globalThis.__jaar1;
