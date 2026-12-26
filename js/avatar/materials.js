/* Materials of the avatar. Lips, makeup and clothes are drawn by position on the original body, so they stay sharp at any zoom. */
import * as T from "../vendor/three.min.js";

const lin = (hex) => new T.Color(hex);
export const NOISE = `
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vnoise(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
/* Same curves as character.py: lids() and the lip outline. */
const FACE = `
uniform vec4 uEye; uniform vec2 uMouth;
vec2 lids(float x){ float hw=.0181; float t=clamp(x/hw,-1.,1.); float a=1.-t*t; float tilt=.0021*t;
  return vec2(.0079*pow(a,.62)*(1.+.1*t)+tilt, -.0055*pow(a,.75)*(1.+.16*t)+tilt); }
float lipMask(vec3 r){ float x=abs(r.x), t=x/uMouth.y, y=r.y-uMouth.x; if(r.z<.045||t>1.15) return 0.; float q=min(t,1.);
  float up=mix(.0110,.0038,pow(q,1.7))-.0016*exp(-pow(x/.0026,2.));
  float lo=mix(-.0130,.0011,pow(q,2.3)); float e=.0007;
  return smoothstep(up+e,up-e,y)*smoothstep(lo-e,lo+e,y)*smoothstep(1.06,.98,t); }
float spot(vec3 r, vec3 c, vec3 s){ vec3 q=(vec3(abs(r.x),r.yz)-c)/s; return exp(-dot(q,q)); }
`;

function patch(m, uniforms, { vertexPars = "", vertex = "", pars = "", color = "", rough = "", normal = "", soft = false, ao = true }) {
  m.userData.uniforms = uniforms; m.customProgramCacheKey = () => pars + color;      // three would otherwise reuse one program for all of them
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 rest; attribute float ao; varying vec3 vRest; varying float vAo;\n" + vertexPars)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = rest; vAo = ao;\n" + vertex);
    let f = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vRest; varying float vAo; float gAo;\n" + NOISE + pars);
    f = f.replace("#include <color_fragment>", "#include <color_fragment>\ngAo = vAo;\n" + color)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n" + rough)
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + normal);
    if (ao) f = f.replace("#include <aomap_fragment>", `
      vec3 aoTint = pow(vec3(gAo), ${soft ? "vec3(.80, 1.08, 1.12)" : "vec3(1.)"});
      reflectedLight.indirectDiffuse *= aoTint; reflectedLight.directDiffuse *= mix(vec3(1.), aoTint, .55);
      reflectedLight.indirectSpecular *= vAo * vAo; reflectedLight.directSpecular *= mix(1., vAo, .6);`);
    if (soft) f = f.replace("#include <lights_physical_pars_fragment>", T.ShaderChunk.lights_physical_pars_fragment.replace(
      "reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );",
      `{ const vec3 w = vec3(.42, .16, .08); vec3 wrap = saturate((dot(geometryNormal, directLight.direction) + w) / (1. + w)); wrap *= wrap * (3. - 2. * wrap) * .25 + .75;
         reflectedLight.directDiffuse += wrap * directLight.color * diffuseBRDF * (1.0 - F); }`));
    s.fragmentShader = f;
  };
  return m;
}

export function skinMaterial(info) {
  const u = {
    uEye: { value: new T.Vector4(...info.eye.centre, info.eye.k) }, uMouth: { value: new T.Vector2(info.mouth.y, info.mouth.hw) },
    uNostril: { value: new T.Vector3(.0047, 1.5300, .0838) }, uSkin: { value: lin("#e8b697") }, uWarm: { value: lin("#c9705a") }, uLip: { value: lin("#c4776a") }, uLipA: { value: .55 }, uLipGloss: { value: .35 },
    uBlush: { value: lin("#e0705f") }, uBlushA: { value: .25 }, uShadow: { value: lin("#8a5a4a") }, uShadowA: { value: 0 }, uLiner: { value: 0 }, uFreckles: { value: 0 },
    uBrow: { value: lin("#3a2418") }, uBrowA: { value: 1 }, uBrowShape: { value: new T.Vector4(0, 0, 1, 1) }, uScalp: { value: 0 }, uBeard: { value: 0 }, uLash: { value: 0 }, uMan: { value: 0 }, uRaised: { value: 0 }, uNipple: { value: lin("#c4776a") }, uScalpColor: { value: lin("#2a1a12") }
  };
  const m = new T.MeshPhysicalMaterial({ roughness: .52, sheen: .18, sheenRoughness: .45, sheenColor: lin("#ffd9c4"), specularIntensity: .75 });
  return patch(m, u, {
    soft: true, vertexPars: "attribute vec3 chest; varying vec3 vChest; attribute float cover; varying float vCover;", vertex: "vChest = chest; vCover = cover;",
    pars: FACE + `
varying float vCover; varying vec3 vChest; uniform float uMan; uniform vec3 uNipple; float gChest;
uniform vec3 uNostril, uSkin, uWarm, uLip, uBlush, uShadow, uBrow, uScalpColor; uniform float uRaised; uniform float uLipA, uLipGloss, uBlushA, uShadowA, uLiner, uFreckles, uBrowA, uScalp, uBeard, uLash; uniform vec4 uBrowShape;
float gLip, gShadow, gScalp;
/* Same outline as chin() in hair.py: x is the beard, y the moustache. */
vec2 beard(vec3 r){ float ax=abs(r.x), e=.0035; float lip=smoothstep(.92,1.12,pow(r.x/.0275,2.)+pow((r.y-1.5030)/.0132,2.));
  float top=1.5075+.95*max(ax-.0290,0.), low=1.4540+.55*max(.035-r.z,0.); float jaw=smoothstep(top+e,top-e*2.,r.y)*smoothstep(low-e,low+e*2.,r.y)*smoothstep(-.012,.004,r.z);
  float lash=smoothstep(1.5110,1.5140,r.y)*smoothstep(.0015,-.0015,r.y-1.5270+.30*max(ax-.012,0.))*smoothstep(.0325,.0275,ax)*smoothstep(.050,.058,r.z); return vec2(jaw,lash)*lip; }
float browMask(vec3 r){ if(r.z<.02||r.y<1.575||r.y>1.625) return 0.; float x=abs(r.x);
  float t=(x-.0125)/.0385; if(t<-.06||t>1.05) return 0.; float tc=clamp(t,0.,1.);
  float mid=1.5980+uBrowShape.x*.001+(.0072+.0030*uBrowShape.y)*sin(1.5708*min(tc/.66,1.)) -(.0068+.0022*uBrowShape.y)*pow(max(tc-.60,0.)/.40,1.5);
  float th=.0031*uBrowShape.z*mix(1.,.20,smoothstep(.45,1.,tc))*smoothstep(-.06,.10,t);
  float slope=mix(1.1,-.35,smoothstep(0.,.75,tc)); vec2 q=vec2(x-(r.y-mid)*slope*-.9, r.y);
  float hair=vnoise(vec3(q.x*2600.,q.y*330.,3.+sign(r.x))); float fine=vnoise(vec3(q.x*5200.,q.y*600.,9.));
  float d=abs(r.y-mid)/max(th,1e-4); float body=smoothstep(1.25,.45,d+(hair-.5)*.55);
  return clamp(body*mix(.80,1.,hair)*mix(.88,1.,fine)*uBrowShape.w,0.,1.); }
`,
    color: `
if(vCover<-.024) discard;      // under clothes
vec3 r=vRest; float ax=abs(r.x); gScalp=0.; if(uRaised>0.) gAo=mix(gAo,1.,uRaised*.85*step(0.,r.x)*(1.-smoothstep(.055,.115,length((r-vec3(.150,1.285,-.02))*vec3(1.,.8,1.)))));
vec3 c=uSkin;
float mott=vnoise(r*55.)*.6+vnoise(r*170.)*.4; c*=mix(vec3(.965,.95,.94),vec3(1.02,1.015,1.01),mott);
float warm=.42*spot(r,vec3(.040,1.545,.060),vec3(.020,.015,.03))+.45*spot(r,vec3(0.,1.537,.095),vec3(.012,.010,.014))+.30*spot(r,vec3(.075,1.564,-.012),vec3(.012,.03,.03))
  +.22*spot(r,vec3(0.,1.470,.066),vec3(.018,.010,.02))+.30*spot(r,vec3(.0865,.490,.035),vec3(.035,.035,.03));
float hands=smoothstep(.90,.80,r.y)*smoothstep(.20,.25,ax); warm+=.30*hands+.28*smoothstep(.05,.015,r.y);
c=mix(c,c*uWarm*1.9,clamp(warm*.55,0.,.6));
if(r.y>1.44){
  vec2 e=(vec2(ax,r.y)-uEye.xy)/uEye.w; vec2 L=lids(e.x); float front=step(.03,r.z);
  c=mix(c,uBlush,uBlushA*front*exp(-pow((ax-.0475)/.020,2.)-pow((r.y-1.5455-(ax-.045)*.45)/.0125,2.))*.75);
  float over=e.y-L.x; float sh=smoothstep(-.001,.001,over)*smoothstep(.0125,.001,over-(e.x/.0181)*.002)*smoothstep(.026,.016,abs(e.x-.0015))*front; gShadow=sh*uShadowA;
  c=mix(c,uShadow,gShadow*.85);
  float th=.00075+.0009*smoothstep(-.012,.016,e.x); float ln=smoothstep(th+.0004,th,over)*smoothstep(-.0016,-.0009,over)*smoothstep(-.0172,-.012,e.x)*smoothstep(.0186,.0175,e.x);
  vec2 w=vec2(e.x-.0173,e.y-.0019); float wing=smoothstep(.0009,.0004,abs(w.y-w.x*.62)+max(w.x,0.)*.10)*step(0.,w.x)*step(w.x,.0062);
  c=mix(c,vec3(.012,.009,.008),clamp(max(ln,wing)*uLiner,0.,1.)*front);
  float rim=smoothstep(.0021,.0004,min(abs(e.y-L.x),abs(e.y-L.y)))*smoothstep(.0185,.0165,abs(e.x))*front*step(length(vec3(e,(r.z-uEye.z)/uEye.w)),.0184);
  c=mix(c,uWarm*.9,rim*.45*(1.-uLiner*step(0.,e.y)));
  gLip=lipMask(r); c=mix(c,mix(c*vec3(.86,.60,.58),uLip,uLipA),gLip*(.80+.2*uLipA)); c*=1.-.35*gLip*exp(-pow((r.y-uMouth.x-.0002-.0028*pow(ax/uMouth.y,2.))/.0008,2.));
  c=mix(c,uBrow,browMask(r)*uBrowA*.95);
  c*=1.-.86*smoothstep(1.25,.55,length((vec3(ax,r.yz)-uNostril)/vec3(.0036,.0030,.0056)));
  c=mix(c,vec3(.05,.03,.025),.62*(1.-uLiner)*front*smoothstep(.00115,.0003,abs(over-.0002))*smoothstep(-.0170,-.010,e.x)*smoothstep(.0184,.0172,e.x));
  if(uBeard+uLash>0.){ vec2 b=beard(r); float dots=smoothstep(.38,.72,vnoise(r*vec3(1500.,1100.,1500.))*.6+vnoise(r*vec3(3400.,2600.,3400.))*.4); float k=max(b.x*uBeard,b.y*max(uBeard,uLash)); c=mix(c,uBrow*.9+.01,k*mix(.55,1.,dots)*(1.-gLip)); }
  if(uScalp>0.){ float line=1.6365-.006*smoothstep(.022,.050,ax)-.024*smoothstep(-.066,-.030,-r.z)*smoothstep(.030,.052,ax)-.055*smoothstep(-.027,-.010,-r.z)-.050*smoothstep(.010,.045,-r.z)+.0045*vnoise(r*260.); float sc=smoothstep(line-.004,line+mix(.030,.010,smoothstep(.02,.05,r.z)),r.y)*smoothstep(1.50,1.52,r.y); float ear=mix(.0768,.0803,smoothstep(1.56,1.606,r.y)); sc*=1.-smoothstep(ear,ear+.0010,ax)*step(r.y,1.612);
    float hr=vnoise(r*vec3(1500.,1100.,1500.))*.55+vnoise(r*vec3(3400.,2600.,3400.))*.45; sc*=mix(smoothstep(.30,.62,hr+sc*.35),1.,smoothstep(.0004,.0016,length(fwidth(r))));
    gScalp=sc*uScalp; c=mix(c,uScalpColor*(.55+.9*hr),gScalp); }
}
gChest=length(vChest*vec3(1.,1.1,1.)); if(uMan>0.&&gChest<.02){ float n=vnoise(r*900.), ring=smoothstep(.0142,.0108,gChest+(n-.5)*.0022), tip=smoothstep(.0036,.0024,gChest);
  c=mix(c,mix(c*vec3(.86,.68,.64),uNipple*.82,.42),ring*uMan*.86*(.88+.12*n)); c=mix(c,c*vec3(.84,.74,.72),tip*uMan); }
if(uFreckles>0.){ vec3 g=r*340.; vec3 i=floor(g); float n=h31(i); vec3 o=vec3(h31(i+7.),h31(i+13.),h31(i+29.))*.6+.2; float d=length(fract(g)-o);
  float where=spot(r,vec3(.028,1.548,.072),vec3(.030,.014,.05))+.7*spot(r,vec3(0.,1.553,.09),vec3(.02,.012,.03))+.32*spot(r,vec3(.14,1.38,0.),vec3(.08,.07,.12));
  c=mix(c,c*vec3(.62,.44,.34),uFreckles*smoothstep(.36,.12,d)*step(1.-.55*clamp(where,0.,1.),n)*(1.-gLip)); }
diffuseColor.rgb=c;`,
    rough: `roughnessFactor=mix(roughnessFactor,.30,.55*spot(vRest,vec3(0.,1.55,.09),vec3(.02,.04,.03))); roughnessFactor=mix(roughnessFactor,mix(.46,.16,uLipGloss),gLip); roughnessFactor+=.10*(vnoise(vRest*700.)-.5); roughnessFactor=mix(roughnessFactor,.92,gScalp);`,
    normal: `{ float h=uMan*(.0021*smoothstep(.0040,.0016,gChest)+.0005*smoothstep(.0145,.0095,gChest)+.00022*vnoise(vRest*1300.)*smoothstep(.0135,.0095,gChest));
      vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1), hx=dFdx(h), hy=dFdy(h); if(uMan>0.&&gChest<.016) normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2)); }
      { float e1=.00035; vec3 q=vRest*2600.; vec3 g=vec3(vnoise(q+vec3(.5,0,0))-vnoise(q-vec3(.5,0,0)),vnoise(q+vec3(0,.5,0))-vnoise(q-vec3(0,.5,0)),vnoise(q+vec3(0,0,.5))-vnoise(q-vec3(0,0,.5)));
      float fade=smoothstep(.0006,.00015,length(fwidth(vRest))); normal=normalize(normal+(viewMatrix*vec4(g,0.)).xyz*.055*fade*(1.-gLip*.6)); }`
  });
}

/** A smooth cut edge. The part of a pixel that cloth does not fill shows what is behind it; without the blending the canvas itself would get see-through there and a light line would run along every hem. */
const SOFT_EDGE = { alphaToCoverage: true, blending: T.CustomBlending, blendSrc: 204, blendDst: 205, blendSrcAlpha: 201, blendDstAlpha: 205 };      // three's SrcAlpha, OneMinusSrcAlpha, One, OneMinusSrcAlpha

/** Underwear: the same body, lifted off the skin and cut out along smooth seams. */
export function clothMaterial() {
  const u = { uCloth: { value: lin("#2b2b30") }, uTop: { value: 1 }, uBottom: { value: 1 }, uBoxer: { value: 0 } };
  const m = new T.MeshPhysicalMaterial({ ...SOFT_EDGE, roughness: .82, sheen: .5, sheenRoughness: .5, sheenColor: lin("#ffffff") });
  return patch(m, u, {
    vertexPars: "", vertex: "transformed += objectNormal * .0016;",
    pars: `uniform vec3 uCloth; uniform float uTop, uBottom, uBoxer; float gHem;
float inside(vec3 r){ float ax=abs(r.x); float back=smoothstep(.02,-.03,r.z);
  float brief=max(r.y-(.985-.010*cos(ax*9.)), max((mix(.800,.812,back)+mix(1.02,.62,back)*max(ax-.018,0.)*mix(1.,1.,back))-r.y, -1.));
  float boxer=max(r.y-.990, .715-r.y); float bot=mix(brief,boxer,step(.5,uBoxer));
  float neck=mix(1.244+.050*smoothstep(.010,.080,ax)-.058*smoothstep(.090,.142,ax),1.246-.010*smoothstep(.09,.14,ax),back);
  float strap=max(abs(ax-mix(.082,.070,back))-mix(.0095,.0085,back),1.20-r.y);
  float arm=ax-.158+.10*max(r.y-1.22,0.); float cup=max(max(r.y-neck,1.146-r.y),arm); float top=min(cup,max(strap,arm-.03));
  float d=9.; if(uBottom>.5) d=bot; if(uTop>.5) d=min(d,top); return d; }
`,
    color: `float dIn=inside(vRest); float cover=clamp(.5-dIn/max(fwidth(dIn),1e-5),0.,1.); diffuseColor.a=cover; if(cover<=0.||abs(vRest.x)>mix(.200,.172,smoothstep(1.02,1.14,vRest.y))&&vRest.y<1.30) discard; gHem=smoothstep(-.0065,-.0055,dIn);
float knit=.5+.5*sin(vRest.y*5200.+sin(vRest.x*5200.)); float fade=smoothstep(.0009,.0002,length(fwidth(vRest)));
diffuseColor.rgb=uCloth*mix(1.,.86+.22*knit,fade*.7)*mix(1.,.80,gHem)*mix(1.,.72,smoothstep(.0008,.0,abs(dIn+.0062)));`,
    rough: "", normal: ""
  });
}

/** Everyday clothes. `cut` is the distance to the nearest edge (below zero inside) and to the collar. */
export function fabricMaterial() {
  const u = { uCloth: { value: lin("#ece7e2") }, uDenim: { value: 0 } };
  const m = new T.MeshPhysicalMaterial({ ...SOFT_EDGE, side: T.DoubleSide, shadowSide: T.DoubleSide, roughness: .90, sheen: .35, sheenRoughness: .6, sheenColor: lin("#ffffff"), specularIntensity: .35 });
  m.userData.uniforms = u; m.customProgramCacheKey = () => "fabric";
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 rest; attribute vec2 cut; varying vec3 vRest; varying vec2 vCut;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest=rest; vCut=cut;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vRest; varying vec2 vCut; uniform vec3 uCloth; uniform float uDenim;\n" + NOISE + `
float folds(vec3 r){ vec2 e=normalize(vec2(r.x,r.z+.008)+1e-5); vec3 q=vec3(e*2.3,r.y*4.2+e.x*.9); float f=vnoise(q*2.1)*.62+vnoise(q*vec3(4.7,4.7,3.4)+7.)*.38; return f; }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
{ float d=vCut.x; diffuseColor.a=clamp(.5-d/max(fwidth(d),1e-5),0.,1.); if(diffuseColor.a<=0.) discard; float w=length(fwidth(vRest)), fade=smoothstep(.0009,.0002,w);
  float knit=.5+.5*sin(vRest.y*4200.+sin(vRest.x*4200.+vRest.z*4200.)*1.2), twill=.5+.5*sin((vRest.x+vRest.z)*2600.+vRest.y*3400.); vec3 c=uCloth*mix(1.,mix(.90+.16*knit,.72+.50*twill,uDenim),fade);
  c*=mix(1.,.80+.42*vnoise(vRest*vec3(38.,16.,38.)),uDenim);
  float stitch=smoothstep(.0011,.0005,abs(d+.0105)), dash=mix(1.,step(.30,fract((atan(vRest.z,vRest.x)*30.+vRest.y*90.))),smoothstep(.0008,.0003,w)); c*=1.-.30*stitch*dash; c=mix(c,vec3(.62,.36,.14),stitch*dash*uDenim*.75);
  float neck=step(vCut.y,.5), band=smoothstep(-.0165,-.0155,vCut.y)*neck; c*=1.-.10*band*(.5+.5*sin(atan(vRest.z+.012,vRest.x)*150.))-.16*neck*smoothstep(.0012,.0004,abs(vCut.y+.0160));
  c*=mix(.80,1.,smoothstep(0.,-.0035,d)); if(!gl_FrontFacing) c*=.45; diffuseColor.rgb=c; }`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{ float h=folds(vRest)*.0085*smoothstep(-.005,-.05,vCut.x); vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1); normal=normalize(abs(det)*normal-sign(det)*(dFdx(h)*r1+dFdy(h)*r2)); }`);
  };
  return m;
}

export function eyeMaterial() {
  const u = { uIris: { value: lin("#6b4526") }, uShade: { value: 1 } };
  const m = new T.MeshPhysicalMaterial({ roughness: .22, clearcoat: 1, clearcoatRoughness: .02, specularIntensity: .5 });
  m.userData.uniforms = u; m.customProgramCacheKey = () => "eye";
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vO; varying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvO=position; vW=mat3(modelMatrix)*position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vO; varying vec3 vW; uniform vec3 uIris; uniform float uShade;\n" + NOISE)
      .replace("#include <color_fragment>", `#include <color_fragment>
vec3 o=normalize(vO); float a=acos(clamp(o.z,-1.,1.)); float R=.655; float t=a/R; float ang=atan(o.y,o.x);
float fib=vnoise(vec3(cos(ang)*9.,sin(ang)*9.,t*1.2))*.6+vnoise(vec3(cos(ang)*26.,sin(ang)*26.,t*2.))*.4;
vec3 iris=uIris*.82*mix(.55,1.75,fib)*mix(1.45,.75,smoothstep(.35,.95,t)); iris=mix(iris,iris*1.5+uIris*.25,smoothstep(.62,.42,t)*.6); iris*=mix(.72,1.35,smoothstep(.35,-.45,o.y/.55));
iris*=mix(1.,.22,smoothstep(.80,1.0,t)); iris=mix(vec3(.006),iris,smoothstep(.36,.42,t));
vec3 white=mix(vec3(.80,.765,.75),vec3(.80,.62,.57),smoothstep(.75,1.35,a)); vec3 ec=mix(iris,white,smoothstep(.95,1.06,t));
float lid=smoothstep(.62,.12,vW.y/.0170); ec*=mix(.40,1.,lid); diffuseColor.rgb=ec;`)
      .replace("#include <opaque_fragment>", `{ vec3 n=normalize(vNormal); float g=smoothstep(.9935,.9960,dot(n,normalize(vec3(-.17,.22,.95))))+.25*smoothstep(.9975,.9990,dot(n,normalize(vec3(.16,-.13,.97)))); outgoingLight=mix(outgoingLight,vec3(1.),clamp(g,0.,1.)*.92); }
#include <opaque_fragment>`);
  };
  return m;
}

/** Hair: long soft highlights across the strands. `along` runs root (0) to tip (1), `tone` varies per lock. */
export function hairMaterial() {
  const u = { uHair: { value: lin("#4a2c1a") }, uTips: { value: lin("#4a2c1a") }, uMix: { value: 0 } };
  const m = new T.MeshPhysicalMaterial({ roughness: .46, side: T.DoubleSide, specularIntensity: .55, sheen: .35, sheenRoughness: .4 });
  m.userData.uniforms = u; m.customProgramCacheKey = () => "hair";
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 strand; attribute vec3 flow; varying vec4 vS; varying vec3 vFlow;")
      .replace("#include <skinnormal_vertex>", "#include <skinnormal_vertex>\nvec3 fl=flow;\n#ifdef USE_SKINNING\nfl=(skinMatrix*vec4(fl,0.)).xyz;\n#endif\nvFlow=(modelViewMatrix*vec4(fl,0.)).xyz; vS=strand;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vS; varying vec3 vFlow; uniform vec3 uHair,uTips; uniform float uMix; float gStr;\n" + NOISE)
      .replace("#include <color_fragment>", `#include <color_fragment>
float ac=vS.y*26.+vS.z*90.; float s1=vnoise(vec3(ac*1.3,vS.x*2.2,vS.z*50.)), s2=vnoise(vec3(ac*4.1,vS.x*3.,vS.z*90.)); gStr=s1*.6+s2*.4;
vec3 hc=mix(uHair,uTips,uMix*smoothstep(.25,.80,vS.x)); hc*=mix(.66,1.34,gStr)*mix(.82,1.18,vS.z); hc*=mix(.62,1.,smoothstep(0.,.20,vS.x))*mix(.35,1.,vS.w); diffuseColor.rgb=hc;`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{ vec3 tg=normalize(vFlow); vec3 side=normalize(cross(normal,tg)); normal=normalize(normal+side*(vnoise(vec3(ac*1.3+.35,vS.x*2.2,vS.z*50.))-s1)*1.1); }`)
      .replace("#include <aomap_fragment>", `
{ vec3 tg=normalize(vFlow), V=normalize(vViewPosition); vec3 Ld=normalize((viewMatrix*vec4(-.45,.85,.75,0.)).xyz); vec3 H=normalize(Ld+V);
  float sh=(gStr-.5)*.22; vec3 t1=normalize(tg+normal*(.10+sh)), t2=normalize(tg+normal*(-.16+sh));
  float a1=sqrt(max(0.,1.-pow(dot(t1,H),2.))), a2=sqrt(max(0.,1.-pow(dot(t2,H),2.))); float vis=smoothstep(-.25,.55,dot(normal,Ld));
  reflectedLight.directSpecular*=.25; reflectedLight.indirectSpecular*=.12;
  reflectedLight.directSpecular+=vis*vS.w*(pow(a1,130.)*(vec3(.045)+uHair*.22)+pow(a2,30.)*(diffuseColor.rgb*1.05+.010)*1.1);
  reflectedLight.indirectDiffuse*=mix(.75,1.55,vS.w); }`);
  };
  return m;
}

export function nailMaterial() {
  const u = { uNail: { value: lin("#c8323c") }, uFinish: { value: 0 }, uTip: { value: lin("#ffffff") } };
  const m = new T.MeshPhysicalMaterial({ roughness: .18, clearcoat: 1, clearcoatRoughness: .05, side: T.DoubleSide });
  m.userData.uniforms = u; m.customProgramCacheKey = () => "nail";
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 nail; varying vec3 vN2;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvN2=nail;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vN2; uniform vec3 uNail,uTip; uniform float uFinish;\n" + NOISE)
      .replace("#include <color_fragment>", `#include <color_fragment>
vec3 nc=uNail; if(uFinish>3.5&&uFinish<4.5){ nc=mix(vec3(.86,.60,.54),uTip,smoothstep(-.03,.03,vN2.y-.68+.35*vN2.x*vN2.x*-1.)); }
if(uFinish>4.5) nc=mix(vec3(.86,.60,.54),uNail,smoothstep(.15,.95,vN2.y));
if(uFinish>1.5&&uFinish<2.5) nc=mix(nc,nc*2.2+.25,step(.80,h31(floor(vec3(vN2.xy*vec2(22.,40.),vN2.z*9.)))));
diffuseColor.rgb=nc;`);
  };
  return m;
}
