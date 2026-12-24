import re
p='js/land.js'; s=open(p).read()
s=s.replace("export const HALF = 210, N = 421, STAP = 1;","export const HALF = globalThis.__half || 210, N = 2 * HALF + 1, STAP = 1; const GR = HALF > 210, tri = v => { const t = ((v % 840) + 840) % 840; return t < 420 ? t - 210 : 630 - t; }; export const vx = x => GR ? tri(x) : x, vz = z => GR ? -tri(z) : z;")
names=['langs','perceel','kust','klif','akkerZone','hoogte','dorpZone']
head,rest=s.split("export function reken()"); 
for n in names: head=re.sub(r'\b'+n+r'\b(?=\()',n+'0',head); 
head=head.replace('export const perceel =','export const perceel0 =').replace('export const klif =','export const klif0 =').replace('const dorpZone =','const dorpZone0 =').replace('export const akkerZone =','export const akkerZone0 =')
wr="export const langs=(L,x,z)=>langs0(L,vx(x),vz(z)),perceel=(x,z)=>perceel0(vx(x),vz(z)),kust=(x,z)=>kust0(vx(x),vz(z)),klif=(x,z)=>klif0(vx(x),vz(z)),akkerZone=(x,z)=>akkerZone0(vx(x),vz(z)),hoogte=(x,z)=>hoogte0(vx(x),vz(z)),dorpZone=(x,z)=>dorpZone0(vx(x),vz(z));\n"
s=head+wr+"export function reken()"+rest
open(p,'w').write(s)
p='js/wand.js'; s=open(p).read()
s=s.replace("TEGELS = 5","TEGELS = Math.round(5 * HALF / 210)")
s=s.replace("strook(L, 1, land, S, u, f); strook(L, -1, land, S, u, f); return u; });","strook(L, 1, land, S, u, f); strook(L, -1, land, S, u, f); return u; });",1)
s=s.replace("[[RIVIER.slice(0, 43), .54], [KLOOF, 1]].map(","[[RIVIER.slice(0, 43), .54], [KLOOF, 1]].flatMap(([L, f]) => { if (HALF === 210) return [[L, f]]; const m = Math.ceil(HALF / 420), uit = []; for (let a = -m; a < m; a++) for (let b = -m; b < m; b++) { const Q = L.map(p => [a * 420 + (a & 1 ? 210 - p[0] : 210 + p[0]), b * 420 + (b & 1 ? 210 + p[1] : 210 - p[1]), ...p.slice(2)]).filter(p => Math.max(Math.abs(p[0]), Math.abs(p[1])) < HALF - 6); if (Q.length > 8) uit.push([Q, f]); } return uit; }).map(")
open(p,'w').write(s)
p='js/stof.js'; s=open(p).read(); s=s.replace("T = 5, st = S.raster","T = Math.round(5 * HALF / 210), st = S.raster"); open(p,'w').write(s)
p='js/planten.js'; s=open(p).read(); s=s.replace("const V = 4,","const V = Math.round(4 * HALF / 210),"); open(p,'w').write(s)
p='js/kern.js'; s=open(p).read(); s=s.replace("left: -235, right: 235, top: 175, bottom: -175, near: 10, far: 900","left: -HALF*1.12, right: HALF*1.12, top: HALF*.84, bottom: -HALF*.84, near: 10, far: 900+HALF*2")
s=s.replace("D.r = klem(D.r, WILD ? 5 : 9, 460)","D.r = klem(D.r, 9, 2400)").replace("Math.max(0, land.op(C.x, C.z)) + 1.2","Math.max(0, land.op(C.x, C.z)) + 1.2")
s=s.replace("dorp = kamp ?? maakDorp(land)","dorp = maakDorp(land); dorp.mesh.visible = false; const")
s=s.replace("; const, oogst",", oogst").replace("; const  oogst","; const oogst")
open(p,'w').write(s)
