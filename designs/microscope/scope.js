// The optics. One quad per body, each shape a distance field, every stain multiplied over the
// lamp light the way real dyes darken it. A second pass bends the colours apart near the rim.

export const TYPE = { cell: 0, rod: 0, core: 1, body: 2, grain: 3, crystal: 4, shard: 4, blot: 5, paper: 6, cluster: 7, link: 8 }
const FLOATS = 20
const MOST = 700

const NOISE = `
float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*37.7); }
vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
// octaves are added until one is finer than a pixel, so the grain stays sharp at every power
float fbm(vec2 p,float px){ float a=.5,s=0.,t=0.;
  for(int i=0;i<8;i++){ float w=1.-smoothstep(.25,.7,px); if(w<=0.) break; s+=a*w*vn(p); t+=a*w; a*=.55; px*=2.03; p=mat2(1.62,1.22,-1.22,1.62)*p+7.3; }
  return t>0.? s/t : .5; }
// nearest and second nearest cell of a scattered grid
vec3 vor(vec2 p){ vec2 i=floor(p),f=p-i; float a=9.,b=9.,id=0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=h2(i+g); vec2 r=g+o-f; float d=dot(r,r);
    if(d<a){ b=a; a=d; id=o.x; } else if(d<b) b=d; }
  return vec3(sqrt(a),sqrt(b),id); }
`

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 q;
layout(location=1) in vec4 box;
layout(location=2) in vec4 a;
layout(location=3) in vec4 b;
layout(location=4) in vec4 c;
layout(location=5) in vec4 d;
out vec2 p; flat out vec4 A,B,C,D;
void main(){ p=box.xy+q*box.zw; A=a;B=b;C=c;D=d; gl_Position=vec4(p.x,-p.y,0,1); }`

const BODY = `#version 300 es
precision highp float;
in vec2 p; flat in vec4 A,B,C,D;
uniform float px; uniform vec3 cCell,cCore,cLink;
out vec4 o;
${NOISE}
#define TAU 6.2831853
vec2 rot(vec2 v,float a){ float c=cos(a),s=sin(a); return vec2(c*v.x+s*v.y,-s*v.x+c*v.y); }
float cap(vec2 v,float h,float r){ v.x-=clamp(v.x,-h,h); return length(v)-r; }
float smin(float a,float b,float k){ if(k<=0.) return min(a,b); float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float sq(float x){ return x*x; }
vec3 dye(vec3 c,float d){ return pow(c,vec3(max(d,0.))); }

void main(){
  int type=int(C.z+.5); float s=C.w*61.7, fade=D.x, tone=D.y;
  vec2 v=rot(p-A.xy,C.x); float r=A.w, e=px/r; vec2 n=v/r;
  vec3 T=vec3(1.);

  if(type==5){                                   // a stained sample, seen from far off
    float ang=atan(n.y,n.x), len=length(n);
    float soak=D.z;
    vec2 w=n+.34*vec2(fbm(n*2.1+s,e*2.),fbm(n*2.1+s+9.,e*2.))-.17;
    float shape=len+(fbm(vec2(cos(ang),sin(ang))*1.7+s,.01)-.5)*.62+(fbm(n*6.+s,e*6.)-.5)*.13;
    float edge=.86*soak, in_=1.-smoothstep(edge-.05-e,edge+.02+e,shape);
    float rim=exp(-sq((shape-edge+.055)/.035))*in_;
    if(tone<.5){                                 // folded tissue, rose with violet seams
      float f=fbm(w*2.6+s,e*2.6), g=abs(fbm(w*3.4+s+4.,e*3.4)-.5)*2.;
      vec3 k=vor(w*23.+s); float dots=(1.-smoothstep(.16,.3+e*20.,k.x))*step(.35,k.z);
      float seam=1.-smoothstep(.02,.16,g);
      T=dye(cCell,in_*(.5+1.1*f*f+.35*rim))*dye(cCore,in_*(seam*.75+dots*(.35+.6*seam)*(1.-smoothstep(.02,.1,e*2.))+rim*.35));
    } else if(tone<1.5){                         // a smear drawn one way across the glass
      vec2 l=rot(n,-.3); float st=fbm(vec2(l.x*1.4,l.y*11.)+s,e*9.); float lo=fbm(vec2(l.x*.9,l.y*3.)+s+3.,e*3.);
      float tail=smoothstep(.25,.62,lo+.35*(1.-len));
      T=dye(cCell,in_*(tail*1.05*st*1.5+.22+rim*.5))*dye(cCore,in_*(smoothstep(.55,.78,st)*tail*.8+rim*.2));
    } else if(tone<2.5){                         // loose grains, thick in the middle
      vec3 k=vor(w*13.+s); float near=smoothstep(1.05,.15,shape+.3*fbm(n*3.+s,e*3.));
      float dot_=1.-smoothstep(.26,.36+e*12.,k.x); dot_*=step(1.-near,k.z*.9+.12);
      T=dye(cCore,in_*(.13+.1*rim)+dot_*in_*(.55+.6*k.z))*dye(cCell,in_*(.2+.35*fbm(w*2.+s,e*2.)));
    } else if(tone<3.5){                         // a dry mount, frosted with crystals
      vec3 k=vor(rot(w,.5)*vec2(5.5,8.)+s); float ln=1.-smoothstep(.0,.09+e*6.,k.y-k.x);
      float f=fbm(n*3.+s,e*3.);
      T=dye(cLink,in_*(.1+.42*k.z*f+ln*.42+rim*.25))*dye(cCore,in_*(ln*.3+.32*fract(k.z*7.)*f))*dye(cCell,in_*.3*fract(k.z*3.));
    } else {                                     // hardly anything: the wash round a single cell
      T=dye(cCell,in_*(.16+.16*fbm(w*2.6+s,e*2.6)+rim*.25));
    }
    T=mix(vec3(1.),T,fade); o=vec4(T,1.); return;
  }

  if(type==6){                                   // a paper label, gummed to the glass
    vec2 h=abs(v)-vec2(A.z,A.w)+.012; float d=length(max(h,0.))+min(max(h.x,h.y),0.)-.012+(vn(v*90.)-.5)*.002;
    float in_=1.-smoothstep(-px,px,d);
    float f=fbm(v*26.+s,px*26.)*.6+fbm(v*vec2(9.,60.),px*60.)*.4;
    T=mix(vec3(1.),vec3(.95,.90,.79)*(.94+.1*f),in_);
    T*=1.-.22*exp(-abs(d)/.005)*step(d,.004)-.2*exp(-max(d,0.)/.02)*(1.-in_);
    o=vec4(mix(vec3(1.),T,fade),1.); return;
  }

  if(type==4){                                   // a crystal: flat faces, each with its own tint
    float m1=-9.,m2=-9.,id=0.; vec2 nn=n+(fbm(n*1.5+s,.02)-.5)*.02;
    for(int i=0;i<7;i++){ float a=(float(i)+.55*h1(vec2(float(i),s))) *TAU/7.; float c=.80+.2*h1(vec2(s,float(i)));
      float d=dot(nn,vec2(cos(a),sin(a)))-c; if(d>m1){ m2=m1; m1=d; id=float(i);} else if(d>m2) m2=d; }
    float in_=1.-smoothstep(-e*1.2,e*1.2,m1);
    float lw=max(e*1.4,.012); float table=smoothstep(-.36-e,-.36+e,m1);
    float ridge=exp(-sq((m1-m2)/lw))*table+exp(-sq((m1+.36)/lw));
    float t=mix(.35+.12*n.x-.1*n.y,h1(vec2(id,s+2.)),table);
    float grain=fbm(rot(n,.6)*vec2(2.,9.)+s,e*9.);
    vec3 k=dye(cLink,(.12+.62*smoothstep(.45,1.,t)))*dye(cCell,.12+.8*smoothstep(.55,.1,t))*dye(cCore,.03+.13*sq(1.-abs(t-.5)*2.)+.08*grain);
    k*=1.-.05*(grain-.5)*2.;
    T=mix(vec3(1.),k,in_*.92)*dye(cCore,in_*ridge*.55+exp(-sq((m1+.012)/max(.016,e*1.5)))*1.05);
    T*=1.-.10*exp(-max(m1,0.)*16.)*(1.-in_);
    o=vec4(mix(vec3(1.),T,fade),1.); return;
  }

  // everything else is soft: a round or a rod, or two of them still joined
  float d=cap(v,A.z,r);
  if(B.w>0.){ vec2 u=rot(p-B.xy,D.w); d=smin(d,cap(u,B.z,B.w),C.y); }
  float wob=(vn(n*1.6+s)-.5)*.13+(vn(n*4.3+s+3.)-.5)*.035;
  float u=d/r+wob*(type==3?.5:1.);
  float soft=max(e*1.2,type==1?.035:.02);
  float in_=1.-smoothstep(-soft,soft*.6,u);
  float deep=smoothstep(0.,-.32,u);
  float halo=exp(-max(u,0.)*13.)*(1.-in_);

  if(type==0){
    float big=fbm(n*2.1+s,e*2.1), fine=fbm(n*9.+s,e*9.), web=abs(fbm(n*3.7+s+5.,e*3.7)-.5)*2.;
    float dens=.2+.42*big+.42*fine*fine+.16*(1.-smoothstep(0.,.2,web));
    dens*=mix(1.18,.86,deep); dens-=.16*exp(-sq((u+.13)/.05));
    float m=exp(-sq((u+.035)/max(.024,e*1.3)));
    T=dye(cCell,in_*dens*1.18+m*1.25+halo*.16)*dye(cCore,m*.42+in_*.10*fine);
  } else if(type==7){
    float big=fbm(n*2.4+s,e*2.4), fine=fbm(n*10.+s,e*10.);
    float m=exp(-sq((u+.03)/max(.018,e*1.3)));
    T=dye(cCore,in_*(.05+.16*big+.12*fine)+m*.5+halo*.06)*dye(cCell,in_*.22*big+m*.2);
  } else if(type==1){
    float big=fbm(n*3.1+s,e*3.1), fine=fbm(n*8.+s+2.,e*8.);
    float clump=smoothstep(.4,.74,big);
    float m=exp(-sq((u+.05)/max(.045,e*1.3)));
    float eye=1.-smoothstep(.13,.21,length(n-vec2(.28,-.2))+(fine-.5)*.1);
    T=dye(cCore,in_*(.5+.5*clump+.4*fine*fine+eye*.6)+m*.75+halo*.12)*dye(cCell,in_*.32+m*.2);
  } else if(type==2||type==8){
    vec3 c=type==8?cLink:mix(cCore,cCell,.5);
    vec2 w=n+.34*vec2(fbm(n*1.3+s,.5),fbm(n*1.3+s+5.,.5))-.17;
    float len=length(w), fine=fbm(n*7.+s,e*7.), wide=fbm(w*2.2+s,e*2.2);
    // growth rings in one kind, petals in the other
    float wave=type==8? sin(atan(w.y,w.x)*7.+len*2.6+s)*smoothstep(.12,.4,len) : sin(len*17.+wide*3.4+s);
    float line=smoothstep(-.35-e*3.,.95,wave)*smoothstep(-.06,-.24,u);
    float m=exp(-sq((u+.045)/max(.03,e*1.3)));
    float gap=exp(-sq((u+.135)/.05));
    T=dye(c,in_*(.16+.26*fine+.22*wide)*(1.-.45*gap)+line*in_*.46+exp(-len*len*42.)*.7+m*.92+halo*.1)*dye(cCell,type==8?0.:in_*(.22+.2*wide));
  } else {                                       // a grain, round enough to bend the light
    float len=length(n); vec2 g=n-vec2(-.28,-.3);
    float lens=smoothstep(-1.,0.,u); float fine=fbm(n*6.+s,e*6.);
    vec3 c=mix(cCore,mix(cCore,cCell,.75),tone);
    float glow=exp(-dot(g,g)*7.);
    float ring=smoothstep(-.2,1.,sin(len*13.+fbm(n*2.+s,e*2.)*4.+s));
    T=dye(c,in_*(.2+.62*lens*lens+.34*(fine-.3)+.2*ring*(1.-lens))*(1.-.7*glow)+exp(-sq((u+.045)/max(.04,e*1.3)))*.85+halo*.12)*dye(cCell,in_*.18);
  }
  o=vec4(mix(vec3(1.),T,fade),1.);
}`

const GROUND = `#version 300 es
precision highp float;
in vec2 p; uniform float px; uniform vec3 cam,cField; uniform vec4 slide; out vec4 o;
${NOISE}
void main(){
  vec2 w=cam.xy+p*cam.z; float e=px*cam.z;
  vec3 c=cField*(1.015-.045*dot(p,p));
  vec2 h=abs(w)-slide.xy+.02; float d=length(max(h,0.))+min(max(h.x,h.y),0.)-.02;
  float on=1.-smoothstep(-e,e,d);
  c*=mix(vec3(.925,.93,.93),vec3(1.),on);
  // the cut edge of the glass, and the thinner line of the cover slip
  c*=1.-.42*exp(-pow((d+.006)/max(.0045,e),2.))*vec3(1.,.72,.75)-.10*exp(-max(d,0.)/.03)*(1.-on);
  c*=1.+.03*exp(-pow((d+.02)/.006,2.));
  vec2 g=abs(w)-slide.zw+.01; float k=length(max(g,0.))+min(max(g.x,g.y),0.)-.01;
  c*=1.-.13*exp(-pow(k/max(.002,e*.9),2.))*vec3(1.,.8,.82);
  // threads of the mounting medium
  float f=fbm(w*7.,e*7.), t=abs(fbm(w*vec2(5.,8.)+3.,e*8.)-.5);
  c*=1.-.018*(f-.5)-.02*(1.-smoothstep(0.,.02+e*4.,t))*on;
  o=vec4(c,1.);
}`

const LENS = `#version 300 es
precision highp float;
in vec2 p; uniform sampler2D tex; uniform float px,fit; out vec4 o;
vec3 at(vec2 q){ return texture(tex,(vec2(q.x,-q.y)*.5+.5)*fit).rgb; }
void main(){
  float r=length(p), k=smoothstep(.55,1.,r); k*=k*.008;
  vec3 c=vec3(at(p*(1.-k)).r,at(p).g,at(p*(1.-k*-1.)*min(1.,.999/max(r*(1.+k),.001))).b);
  c*=1.-.34*pow(smoothstep(.88,1.,r),2.4);
  // a warm and a cold line where the field ends
  c+=vec3(.05,-.01,-.09)*exp(-pow((r-.981)/.006,2.))+vec3(-.14,-.02,.05)*exp(-pow((r-.995)/.005,2.));
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;
  float a=1.-smoothstep(1.-px*2.,1.,r);
  o=vec4(clamp(c,0.,1.)*a,a);
}`

function program(gl, frag) {
  const pr = gl.createProgram()
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
    const sh = gl.createShader(kind)
    gl.shaderSource(sh, text)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(sh))
    gl.attachShader(pr, sh)
  }
  gl.linkProgram(pr)
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(pr))
  const at = {}
  const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS) || 0
  for (let i = 0; i < n; i++) {
    const { name } = gl.getActiveUniform(pr, i)
    at[name] = gl.getUniformLocation(pr, name)
  }
  return { pr, at }
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)

export function createScope(canvas, colors, slide, cover) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true })
  if (!gl) return null
  const ground = program(gl, GROUND)
  const body = program(gl, BODY)
  const lens = program(gl, LENS)

  const quad = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, quad)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const data = new Float32Array(MOST * FLOATS)
  const store = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, store)
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW)
  for (let i = 0; i < 5; i++) {
    gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, FLOATS * 4, i * 16)
    gl.vertexAttribDivisor(i + 1, 1)
  }
  const instanced = (on) => {
    for (let i = 1; i <= 5; i++) on ? gl.enableVertexAttribArray(i) : gl.disableVertexAttribArray(i)
    if (!on) gl.vertexAttrib4f(1, 0, 0, 1, 1)
  }

  const tex = gl.createTexture()
  const fbo = gl.createFramebuffer()
  let size = 0
  const resize = (n) => {
    if (n === size) return
    size = n
    canvas.width = canvas.height = n
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
  }

  // `quality` below 1 draws the moving picture on fewer pixels; a still one is always drawn whole
  const draw = (list, cam, quality = 1) => {
    if (!size || gl.isContextLost()) return
    const n = Math.max(1, Math.round(size * quality))
    const px = 2 / n
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
    gl.viewport(0, 0, n, n)
    gl.disable(gl.BLEND)
    instanced(false)
    gl.useProgram(ground.pr)
    gl.uniform1f(ground.at.px, px)
    gl.uniform3f(ground.at.cam, cam.x, cam.y, cam.s)
    gl.uniform3fv(ground.at.cField, rgb(colors.field))
    gl.uniform4f(ground.at.slide, slide.w, slide.h, cover.w, cover.h)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

    const m = Math.min(MOST, list.length)
    for (let i = 0; i < m; i++) data.set(list[i], i * FLOATS)
    if (m) {
      instanced(true)
      gl.bindBuffer(gl.ARRAY_BUFFER, store)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, m * FLOATS))
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.DST_COLOR, gl.ZERO)
      gl.useProgram(body.pr)
      gl.uniform1f(body.at.px, px)
      gl.uniform3fv(body.at.cCell, rgb(colors.cell))
      gl.uniform3fv(body.at.cCore, rgb(colors.nucleus))
      gl.uniform3fv(body.at.cLink, rgb(colors.link))
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m)
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, size, size)
    gl.disable(gl.BLEND)
    instanced(false)
    gl.useProgram(lens.pr)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.uniform1f(lens.at.px, 2 / size)
    gl.uniform1f(lens.at.fit, n / size)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  const destroy = () => gl.getExtension('WEBGL_lose_context')?.loseContext()
  return { draw, resize, destroy }
}
