/** The drawing code (GLSL) of ../life/people.js. A shader that needs something from the scene is a function that asks for it. */

export const personVertex = ({ kind }) => /* glsl */ `
in vec2 kind;
in vec4 at,mv,look;
in vec3 tint,skin,hair;
uniform float uTime,uGrow;
uniform vec4 uCut;
out vec3 wp,vn,vc;
out float vy;
flat out float hide;
void bend(inout vec3 p,inout vec3 n,vec3 c,float a){
  float s=sin(a),k=cos(a);
  p-=c;
  p=vec3(p.x,k*p.y-s*p.z,s*p.y+k*p.z);
  n=vec3(n.x,k*n.y-s*n.z,s*n.y+k*n.z);
  p+=c;
}
void tilt(inout vec3 p,inout vec3 n,vec3 c,float a){
  float s=sin(a),k=cos(a);
  p-=c;
  p=vec3(k*p.x-s*p.y,s*p.x+k*p.y,p.z);
  n=vec3(k*n.x-s*n.y,s*n.x+k*n.y,n.z);
  p+=c;
}
void main(){
  vec3 p=position,n=normal;
  float part=kind.x,t=kind.y,L=mod(part,2.)<.5?-1.:1.,ph=mv.x+(L>0.?3.1416:0.),sw=sin(ph)*mv.y,sit=mv.w;
  if(part>.5&&part<4.5){
    if(part>2.5)bend(p,n,vec3(0,.45,0),max(0.,cos(ph))*mv.y*.95+sit*(look.w>.5?2.75:1.5));
    bend(p,n,vec3(0,.84,0),-sw*.52-sit*1.5);
  }
  if(part>4.5&&part<8.5){
    float wave=(L>0.?mv.z:0.);
    if(part>6.5){
      bend(p,n,vec3(0,1.1,0),-.22-abs(sw)*.3-sit*.7);
      if(wave>0.)tilt(p,n,vec3(-.24,1.1,0),-wave*(.1+.4*sin(uTime*7.)));
    }
    bend(p,n,vec3(0,1.36,0),sw*.42-wave*2.75-sit*.35);
    if(wave>0.)tilt(p,n,vec3(-.21,1.36,0),-wave*.28);
  }
  if(part>8.5){
    float a=look.z,s=sin(a),k=cos(a);
    p.xz=mat2(k,-s,s,k)*p.xz;
    n.xz=mat2(k,-s,s,k)*n.xz;
  }
  if(${kind === 1 ? "part<.5&&p.y<.8" : "false"}){
    p.z+=sin(mv.x)*mv.y*.07*(1.-p.y);
  }
  ${kind === 1 ? "if(part<.5&&sit>.5&&p.y<.84){if(p.y<.5)bend(p,n,vec3(0,.45,0),look.w>.5?2.75:1.5);bend(p,n,vec3(0,.84,0),-1.5);}" : ""}p.y+=abs(cos(mv.x))*mv.y*.035-sit*.4;
  p*=look.y*uGrow;
  float c=cos(at.w),s=sin(at.w);
  p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)+at.xyz;
  n=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);
  vec3 full=t<.5?tint:t<1.5?skin:t<2.5?hair:t<3.5?mix(tint*.32,vec3(.27,.26,.31),.6):vec3(.2,.18,.17);
  float y=(position.y+.15)/1.95;
  vc=mix(vec3(.60,.585,.555)*(t<.5?1.:t<1.5?1.12:.82),full,smoothstep(y-.12,y+.02,look.x*1.14));
  hide=uGrow<.02||(uCut.w<90.&&dot(uCut.xyz,at.xyz)>uCut.w-.3)?1.:0.;
  vn=n;
  wp=p;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`;

export const personFragment = /* glsl */ `if(hide>.5)discard;vec3 n=normalize(vn);put(toon(vc,n,wp),n,.2+.02*floor(vc.r*9.)+.1*vc.g,.75);`;
