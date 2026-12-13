// Cards are known rounded rectangles, so shadows, glow and the line where a card
// cuts the display are solved exactly instead of using shadow maps.
export const CARD_FIELD = /* glsl */ `
uniform mat4 uCardInv[3];
uniform vec3 uCardGlow[3];
uniform vec2 uCardHalf;
uniform vec3 uKey;
float sdRR(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float cardShadow(vec3 wp, int self){
  float s=1.;
  for(int i=0;i<3;i++){
    if(i==self) continue;
    vec3 o=(uCardInv[i]*vec4(wp,1.)).xyz;
    vec3 d=(uCardInv[i]*vec4(uKey,0.)).xyz;
    if(abs(d.z)<.02) continue;
    float t=-o.z/d.z;
    if(t<.004) continue;
    float pen=.015+t*.24;
    float k=1.-smoothstep(-pen,pen,sdRR(o.xy+d.xy*t,uCardHalf,.09));
    s*=1.-k*.68*exp(-t*.42);
  }
  return s;
}
`

export const HOLE_VERT = /* glsl */ `
varying vec3 vW; varying vec3 vN; varying vec2 vP;
void main(){ vP=position.xy; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*vec3(0.,0.,1.)); gl_Position=projectionMatrix*viewMatrix*w; }
`

// Transparent window onto the HTML display. Output is premultiplied:
// alpha darkens the display (shadow), rgb adds light (glass, glow, seam).
export const HOLE_FRAG = /* glsl */ `
${CARD_FIELD}
uniform float uOn; uniform float uSeam;
varying vec3 vW; varying vec3 vN; varying vec2 vP;
void main(){
  vec3 V=normalize(cameraPosition-vW);
  vec3 R=reflect(-V,vN);
  float shade=1.-cardShadow(vW+vN*.003,-1);
  vec3 light=vec3(0.);
  for(int i=0;i<3;i++){
    vec3 q=(uCardInv[i]*vec4(vW,1.)).xyz;
    float d=sdRR(q.xy,uCardHalf,.09);
    float inside=1.-smoothstep(-.01,.03,d);
    float z=abs(q.z);
    light+=uCardGlow[i]*inside*(exp(-z*70.)*2.6+exp(-z*9.)*.55)*uSeam;
    light+=uCardGlow[i]*exp(-max(d,0.)*6.)*exp(-z*5.)*.12;
  }
  float band=smoothstep(.0,.5,R.x*.8+R.y*.6-.15)*(1.-smoothstep(.5,.62,R.x*.8+R.y*.6-.15));
  float fres=pow(1.-max(dot(V,vN),0.),3.);
  light+=vec3(1.,.93,.86)*(band*.035+fres*.16);
  float a=max(shade,1.-uOn);
  gl_FragColor=vec4(light*uOn,a);
}
`

export const HALO_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uAmt; uniform vec2 uHalf;
varying vec2 vP;
float sdRR(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){
  float d=sdRR(vP,uHalf,.09);
  float g=exp(-max(d,0.)*17.)*.42+exp(-max(d,0.)*4.6)*.16;
  g*=smoothstep(.62,.2,d)*step(-.02,d);
  gl_FragColor=vec4(uColor*g*uAmt,0.);
}
`

export const BACKDROP_VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,1.,1.); }`

// Wine-coloured folds lit from one side, like heavy satin in a dark room.
export const BACKDROP_FRAG = /* glsl */ `
varying vec2 vUv;
uniform float uT; uniform float uAspect; uniform vec2 uFocus; uniform float uAmt; uniform vec2 uMouse;
float fold(vec2 p){
  p+=.34*sin(p.yx*1.7+vec2(uT*.05,-uT*.04));
  p+=.22*sin(p.yx*2.9+vec2(1.7,uT*.06));
  return sin(p.x*2.6+p.y*1.5+.5*sin(p.y*2.1-uT*.05));
}
void main(){
  vec2 p=vec2(vUv.x*uAspect,vUv.y)*1.55+uMouse*.04;
  float e=.02;
  float h=fold(p);
  vec3 n=normalize(vec3(h-fold(p+vec2(e,0.)),h-fold(p+vec2(0.,e)),e*1.9));
  float dif=max(dot(n,normalize(vec3(-.55,.6,.6))),0.);
  float rim=pow(max(dot(n,normalize(vec3(.75,.25,.5))),0.),7.);
  vec2 f=(vUv-uFocus)*vec2(min(uAspect,1.3),1.);
  float m=exp(-dot(f,f)*2.9);
  vec3 ink=vec3(.098,.090,.086);
  vec3 satin=mix(vec3(.19,.075,.105),vec3(.60,.262,.345),smoothstep(.15,1.,dif));
  satin+=vec3(.80,.52,.46)*rim*.22;
  vec3 c=mix(ink,satin,m*uAmt);
  c=mix(ink,c,smoothstep(0.,.2,vUv.y)*smoothstep(1.,.82,vUv.y));
  gl_FragColor=vec4(c,1.);
}
`

// The folds are soft, so they are drawn small and stretched. Grain is added at full size against banding.
export const STRETCH_FRAG = /* glsl */ `
varying vec2 vUv; uniform sampler2D uTex;
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ gl_FragColor=vec4(texture2D(uTex,vUv).rgb+(hash(gl_FragCoord.xy)-.5)/255.*1.6,1.); }
`

export const DUST_VERT = /* glsl */ `
attribute float aS; uniform float uT; uniform float uPx; uniform float uP; varying float vA;
void main(){
  vec3 q=position;
  q.y=mod(q.y+uT*.05*aS+uP*1.6*aS+3.,6.)-3.;
  q.x+=sin(uT*.16+aS*40.)*.12;
  vec4 mv=viewMatrix*vec4(q,1.);
  vA=(.35+.65*abs(sin(uT*.5*aS+aS*90.)))*smoothstep(3.,2.,abs(q.y));
  vec4 cp=projectionMatrix*mv;
  vA*=mix(smoothstep(-.35,.1,cp.x/cp.w),1.,.12);
  gl_PointSize=uPx*(.5+aS*1.6)*9./-mv.z;
  gl_Position=projectionMatrix*mv;
}`
export const DUST_FRAG = /* glsl */ `
varying float vA; uniform float uAmt;
void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.0,d); gl_FragColor=vec4(vec3(.95,.79,.54)*a*a*vA*uAmt,0.); }`
