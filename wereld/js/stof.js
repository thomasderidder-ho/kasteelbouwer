/* Kasteelbouwer – materiaal voor het dorpsmodel: ruwe steen, kalk, plaveisel en droge grond, in één shader (een klein programma dat de
   kleur per beeldpunt berekent). Alles hangt aan de plaats in het rooster en niet aan het vlak: een muur loopt dus zonder naad door
   boven en onder een raam, om een hoek en van huis naar tuinmuur. De contrasten zijn klein en verdwijnen op afstand.
   attribuut plek = [langs, hoogte, dwars] in meter; wit = 0..1 hoe ver een vlak gekalkt is. */
import * as THREE from 'three';
const GEDEELD = /* glsl */`
varying vec3 vPlek; varying float vWit; varying vec3 vNw;
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float ruis(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float wolk(vec2 p){return ruis(p)*.55+ruis(p*2.3+7.1)*.3+ruis(p*5.1+3.7)*.15;}
// gestapelde steen in lagen van ongelijke hoogte: x = toon per steen, y = voeg (0 in de voeg, 1 op de steen)
vec2 steen(vec2 p,float lh,float br){p.y+=(ruis(p*.9)-.5)*.07+(ruis(p*2.6+5.)-.5)*.045;float r=floor(p.y/lh),fy=fract(p.y/lh);float x=p.x/br+h21(vec2(r,3.))*7.+(ruis(vec2(p.x*1.7,r*5.))-.5)*1.1;float k=floor(x),fx=fract(x);float d=h21(vec2(k,r+9.));if(d>.55){fy=fract(fy*2.);r+=.5*step(.5,fract(p.y/lh));}
 vec2 e=min(vec2(fx,fy),1.-vec2(fx,fy))*vec2(br,lh);return vec2(h21(vec2(k,r)),smoothstep(-.01,.06,min(e.x,e.y)+(ruis(p*11.)-.5)*.05));}
// ongelijke, geraapte steen zonder lagen: x = toon per steen, y = voeg (0 in de voeg, 1 op de steen), z = tweede toon
vec3 raap(vec2 p){p+=(vec2(ruis(p*1.3),ruis(p*1.3+17.))-.5)*.5;vec2 n=floor(p),f=fract(p);float a=9.,b=9.;vec2 k=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),c=n+g;vec2 o=g+.12+.76*vec2(h21(c),h21(c+41.3))-f;float d=dot(o,o)*(.75+.5*h21(c+7.7));if(d<a){b=a;a=d;k=c;}else if(d<b)b=d;}return vec3(h21(k+3.1),smoothstep(.0,.16,sqrt(b)-sqrt(a)),h21(k+19.7));}
`;
const KLEUR = {
  // muur: zandkleurige breuksteen met kalkvoeg, daarover een kalklaag die dun begint en per plek afslijt
  muur: `vec3 vk=abs(cross(dFdx(vPlek),dFdy(vPlek)));vec2 q=vNw.y>.7?vPlek.xz:vec2(vk.x>vk.z?vPlek.z+vPlek.x*.4:vPlek.x+vPlek.z*.4,vPlek.y);float ver=1.-smoothstep(18.,70.,vZ);q+=(vec2(ruis(q*2.1),ruis(q*2.1+31.))-.5)*.1;vec2 s=steen(q,.17,.31);float w=wolk(q*.55);
   vec3 st=uSteen*vec3(1.05,1.,.92)*(.95+.12*w)*(1.+ver*(s.x-.5)*.13);st=mix(mix(st,uKalk*vec3(.9,.85,.76),.27),st,mix(.7,s.y,ver));
   // slijt = hoogte boven de grond, afstand tot de as van de dichtste opening, hoogte boven haar dorpel, ouderdom van de laag. Spattend water onderaan,
   // lekstrepen onder de dorpel en handen rond de deur nemen de kalk eerst weg; een oude laag wordt ook warmer van kleur
   float oud=vSlijt.w,rn=wolk(q*vec2(1.5,1.1)+3.),hv=vSlijt.x+(rn-.5)*.8;float sl=oud*(.62*(1.-smoothstep(.1,.85,hv))+.3*(1.-smoothstep(.8,2.4,hv+rn*.6))*rn);float ds=vSlijt.z+(rn-.5)*.3;sl+=oud*.5*(1.-smoothstep(.1,.29,abs(vSlijt.y)+(ruis(q*vec2(9.,1.))-.5)*.12))*(1.-smoothstep(-.08,.05,vSlijt.z))*smoothstep(-1.3,-.1,ds);
   float dek=smoothstep(.0,.34,vWit*1.36-(wolk(q*.8+20.)*.75+(1.-s.y)*-.12*ver+.1)-sl*1.25);
   vec3 ka=uKalk*(.965+.05*w)*(1.+ver*(s.y-.6)*.018);ka=mix(ka,uSteen*1.12,.13*(1.-vWit)+oud*(.1+.2*(1.-smoothstep(.2,1.6,hv)))+.07*smoothstep(.55,.8,wolk(q*vec2(1.6,.35)+9.)));
   c=mix(st,ka,dek*.96);`,
  dak: `vec2 q=vPlek.xz;float w=wolk(q*.5);vec3 a=mix(uSteen*1.13,uKalk*.97,.35+.6*vWit);c=a*(.94+.1*w);c=mix(c,uSteen,.12*smoothstep(.55,.85,wolk(q*1.3+4.)));`,
  // plaveisel: onregelmatige, afgesleten keien met stof in de voegen en in de luwte
  vloer: `vec2 q=vPlek.xz;float ver=1.-smoothstep(14.,50.,vZ),w=wolk(q*.5);vec3 s=raap(q*vec2(1.35,1.6)+5.);vec3 st=uSteen*vec3(1.04,1.03,1.02)*(.94+.1*w)*(1.+ver*(s.x-.5)*.2),sf=mix(vec3(.42,.32,.21),uSteen,.2)*(.95+.12*w);c=mix(sf,st,mix(.72,.05+.95*s.y,ver));c=mix(c,sf,.06+.42*smoothstep(.48,.78,wolk(q*.42+11.)));c=mix(c,uKalk*.93,.12*vWit);`,
  keermuur: `vec3 vk=abs(cross(dFdx(vPlek),dFdy(vPlek)));vec2 q=vNw.y>.5?vPlek.xz:vec2(vk.x>vk.z?vPlek.z+vPlek.x*.4:vPlek.x+vPlek.z*.4,vPlek.y);float ver=1.-smoothstep(20.,75.,vZ);vec3 s=raap(q*vec2(2.7,4.6));float w=wolk(q*.5);vec3 st=uSteen*mix(vec3(.78,.79,.80),vec3(.90,.86,.79),s.z)*(.86+.2*w)*(1.+ver*(s.x-.5)*.42);st=mix(st,vec3(.27,.28,.19),.2*smoothstep(.55,.8,wolk(q*1.1+9.)));c=mix(st*mix(1.,.56+.16*ruis(q*3.),ver),st,mix(.86,s.y,ver));float dek=smoothstep(.0,.36,vWit*1.3-(wolk(q*.8+20.)*.8+(1.-s.y)*.1*ver+.08));c=mix(c,mix(uKalk*(.95+.06*w)*(1.+ver*(s.x-.5)*.05),uSteen*1.12,.16+.14*(1.-vWit)),dek*.95);`,
  // oude, grote blokken in lagen, verweerd: grijzer, met donkere voegen en korstmos
  ruine: `vec3 vk=abs(cross(dFdx(vPlek),dFdy(vPlek)));vec2 q=vNw.y>.7?vPlek.xz:vec2(vk.x>vk.z?vPlek.z+vPlek.x*.4:vPlek.x+vPlek.z*.4,vPlek.y);float ver=1.-smoothstep(25.,95.,vZ);vec2 s=steen(q,.52,.98);float w=wolk(q*.45);vec3 st=uSteen*vec3(.66,.67,.69)*(.82+.3*w)*(1.+ver*(s.x-.5)*.3);st=mix(st,vec3(.30,.31,.23),.35*smoothstep(.5,.8,wolk(q*.9+13.))*(vNw.y>.7?1.6:1.));c=mix(st*.5,st,mix(.85,s.y,ver));`,
  boogsteen: `c=uSteen*vec3(1.02,1.,.96)*(.9+.12*wolk(vPlek.xz*1.3+vPlek.y))*(.95+.1*ruis(vPlek.xz*9.+vPlek.y*7.));`,
  // de voet: verzamelde steen, in lagen gelegd, lichter en fijner dan de ruwe keermuren
  sokkel: `vec3 vk=abs(cross(dFdx(vPlek),dFdy(vPlek)));vec2 q=vNw.y>.7?vPlek.xz:vec2(vk.x>vk.z?vPlek.z+vPlek.x*.4:vPlek.x+vPlek.z*.4,vPlek.y);float ver=1.-smoothstep(18.,70.,vZ);vec2 s=steen(q,.2,.34);vec3 st=uSteen*vec3(1.08,1.06,1.02)*(.92+.16*wolk(q*.6))*(1.+ver*(s.x-.5)*.24);c=mix(st*.72,st,mix(.9,s.y,ver));float w=wolk(q*.55);float dek=smoothstep(.0,.36,vWit*1.3-(wolk(q*.8+20.)*.8+(1.-s.y)*.1*ver+.08));c=mix(c,mix(uKalk*(.95+.06*w)*(1.+ver*(s.x-.5)*.05),uSteen*1.12,.16+.14*(1.-vWit)),dek*.95);`,
  sokkelvloer: `vec2 q=vPlek.xz;c=uSteen*vec3(1.42,1.36,1.24)*(.93+.14*wolk(q*.9));c*=1.+(1.-smoothstep(6.,30.,vZ))*(ruis(q*9.)-.5)*.1;`,
  erf: `vec2 q=vPlek.xz;float w=wolk(q*.8),f=1.-smoothstep(14.,70.,vZ);vec3 a=vec3(.46,.325,.195)*(.86+.26*w);a*=1.+.1*(ruis(q*13.)-.5)*f;c=mix(a,vec3(.2,.21,.095)*(.8+.4*ruis(q*3.)),smoothstep(.5,.74,wolk(q*.42+7.))*.6);float ks=smoothstep(.79,.85,ruis(q*4.7+40.)*.6+ruis(q*11.)*.4);c=mix(c,uSteen*.85,ks*f*.7);`,
  // gebladerte: trossen van licht en donker, met gaten van schaduw ertussen
  blad: `vec3 p=vPlek;float a=ruis(p.xz*4.3+p.y*3.1),b=ruis(p.zy*6.1+p.x*4.7),d=ruis(p.xy*13.+p.z*9.);float t=a*.45+b*.35+d*.2;c=mix(vec3(.045,.06,.02),vec3(.21,.245,.085),smoothstep(.22,.72,t));c=mix(c,vec3(.33,.35,.15),smoothstep(.7,.86,t)*.6);`,
  // vers afgestoken aarde achter een muur in opbouw: laagjes en keien, zonder gras
  afgraving: `vec2 q=vec2(vPlek.x*.8+vPlek.z*.6,vPlek.y*1.3);float w=wolk(q*.8);c=vec3(.36,.245,.14)*(.84+.2*w)*(.92+.16*ruis(q*6.))*(.93+.1*ruis(vec2(q.x*.7,q.y*7.)));c=mix(c,uSteen*.7,smoothstep(.7,.78,ruis(q*3.7+40.)*.6+ruis(q*9.)*.4)*.5);`,
  kant: `float s1=vPlek.x*.8+vPlek.z*.6;vec2 q=vec2(s1,vPlek.y*1.3);float w=wolk(q*.8);vec3 a=vec3(.35,.245,.14)*(.88+.2*w)*(.94+.12*ruis(q*6.));c=mix(a,vec3(.2,.205,.095)*(.9+.2*ruis(q*5.)),smoothstep(.3,.8,wolk(q*.9+7.))*.55);float ks=smoothstep(.66,.74,ruis(q*3.7+40.)*.6+ruis(q*9.)*.4);c=mix(c,uSteen*.8,ks*(1.-smoothstep(14.,70.,vZ))*.12);`,
  pad: `vec2 q=vPlek.xz;float w=wolk(q*.7),f=1.-smoothstep(14.,70.,vZ);c=vec3(.47,.345,.215)*(.86+.28*w);float ks=smoothstep(.7,.8,ruis(q*3.7+40.)*.6+ruis(q*9.)*.4);c=mix(c,uSteen*(.8+.25*ruis(q*7.)),ks*(.35+.45*f));c=mix(c,vec3(.2,.21,.095),smoothstep(.62,.8,wolk(q*.6+3.))*.4);`,
  water: `vec2 q=vPlek.xz;float r=ruis(q*vec2(.9,1.6)+3.)*.6+ruis(q*3.1)*.4;c=mix(vec3(.085,.15,.14),vec3(.15,.225,.2),smoothstep(.3,.8,r));c=mix(c,vec3(.42,.47,.43),smoothstep(.76,.9,r)*.22*(1.-smoothstep(20.,60.,vZ)));`,
  land: `vec2 q=vPlek.xz;float w=wolk(q*.09),k=wolk(q*.75),f=1.-smoothstep(30.,170.,vZ);vec3 a=mix(uSteen*vec3(.78,.76,.62),vec3(.185,.205,.095),smoothstep(.22,.7,w));float pol=smoothstep(.45,.8,k)*f;c=mix(a*(1.-.12*f+.24*f*ruis(q*3.)),vec3(.105,.135,.055)*(.8+.5*ruis(q*2.)),pol*.6);float df=1.-smoothstep(12.,75.,vZ);float gp=smoothstep(.42,.82,ruis(q*2.6)*.5+ruis(q*7.3+9.)*.3+ruis(q*17.)*.2);c=mix(c,vec3(.11,.125,.055)*(.75+.6*ruis(q*9.)),gp*df*.55);float ks=smoothstep(.76,.84,ruis(q*4.7+40.)*.6+ruis(q*11.)*.4);c=mix(c,uSteen*(.7+.3*ruis(q*7.)),ks*df*.6);c=mix(c,uSteen*.8,smoothstep(.93,.72,vNw.y)*.6);c=mix(c,uSteen*vec3(.92,.88,.8)*(.9+.2*ruis(q*2.4)),smoothstep(.1,.6,vWit+.25*(ruis(q*1.3)-.5))*.8);float ro=smoothstep(.15,.6,-vWit+.5*(ruis(q*1.1)-.5));vec3 rk=uSteen*vec3(.66,.70,.77)*(.62+.4*wolk(vec2(q.x*.35+q.y*.2,vPlek.y*2.1))+.28*wolk(q*1.6));float bk=vPlek.y*.62+.9*wolk(q*.13)+.1*wolk(q*.9),be=fract(bk);rk*=(.8+.34*ruis(vec2(floor(bk)*3.7,1.)))*(1.-(.16+.24*wolk(q*.4+floor(bk)))*(1.-smoothstep(30.,130.,vZ))*smoothstep(.8,.97,be)*(1.-smoothstep(.985,1.,be)))*(1.+.16*smoothstep(.3,0.,be));c=mix(c,rk,ro);`,
  aarde: `vec2 q=vPlek.xz;float r=.5+.5*sin(q.y*9.+ruis(q)*2.),f=1.-smoothstep(12.,45.,vZ);c=vec3(.2,.135,.08)*(.85+.3*wolk(q*1.5)-.18*r*f);c=mix(c,vec3(.12,.17,.06),smoothstep(.42,.6,wolk(q*1.7+3.))*.75);` };
export function stofMateriaal(soort, { steen = '#c0a98a', kalk = '#f4efe4', ...opt } = {}) { const m = new THREE.MeshLambertMaterial({ vertexColors: true, shadowSide: THREE.DoubleSide, ...opt }), u = { uSteen: { value: new THREE.Color(steen) }, uKalk: { value: new THREE.Color(kalk) } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    const mu = soort === 'muur'; s.vertexShader = (mu ? 'attribute vec4 slijt; varying vec4 vSlijt;\n' : '') + 'attribute vec3 plek; attribute float wit; varying float vZ;\n' + GEDEELD.split('\n').slice(0, 2).join('\n') + '\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vPlek=plek; vWit=wit; vNw=normal;' + (mu ? ' vSlijt=slijt;' : '') + ' vZ=-mvPosition.z;');
    s.fragmentShader = (mu ? 'varying vec4 vSlijt;\n' : '') + 'uniform vec3 uSteen,uKalk; varying float vZ;\n' + GEDEELD + s.fragmentShader.replace('#include <color_fragment>', `{ vec3 c; ${KLEUR[soort]} float kor=(1.-smoothstep(3.,14.,vZ))*.1; vec2 kq=vec2(vPlek.x+vPlek.z*1.3,vPlek.y+vPlek.z*.7); c*=1.+kor*(ruis(kq*34.)*.6+ruis(kq*13.)*.8-.7); diffuseColor.rgb=c*vColor.rgb; }`); };
  m.customProgramCacheKey = () => 'stof-' + soort; return m; }
export const HEEFT = new Set(Object.keys(KLEUR));

/* een eigen patroon van een piste: GLSL-tekst met vec3 kleur(vec3 basis, vec3 p, vec3 n), p = plaats in de wereld (m), n = normaal.
   De hulpjes h21, ruis, wolk en steen hierboven mogen gebruikt worden. */
export function patroonMateriaal({ patroon, groep, ...opt }) { const m = new THREE.MeshLambertMaterial({ vertexColors: true, shadowSide: THREE.DoubleSide, ...opt }); m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vP3, vN3;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vP3=position; vN3=normal;');
    s.fragmentShader = 'varying vec3 vP3, vN3;\n' + GEDEELD.split('\n').slice(2).join('\n') + patroon + '\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb=kleur(vColor.rgb,vP3,normalize(vN3));'); };
  m.customProgramCacheKey = () => 'patroon-' + groep; return m; }
