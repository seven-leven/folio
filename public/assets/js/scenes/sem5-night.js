/**
 * The lagoon after dark. The print darkens the collage, and each lit room gives back the colours of what it
 * holds, in this house and the neighbours'. Stars, lamps and the sea's own glow are drawn brighter than paper,
 * so they come through the dark by themselves.
 */
import * as T from "three";

export function afterDark(houses, float) {
  const uniforms = {
    night: { value: 0 },
    back: { value: new T.Matrix4() },
    level: { value: new T.Matrix4() }, // undoes the float's heave and tilt
    cutaway: { value: 0 }, // 1 when the hull is open
    homes: { value: houses.map(([x, z, a]) => new T.Vector4(x, z, Math.cos(a), Math.sin(a))) },
  };
  const glsl = `uniform float night,cutaway;uniform mat4 back,level;uniform vec4 homes[${houses.length}];
float within(float y,float a,float b){return smoothstep(a,a+.08,y)*(1.-smoothstep(b-.08,b,y));}
vec3 lamps(vec3 w,vec3 n){vec3 sum=vec3(0.);for(int i=0;i<${houses.length};i++){vec4 h=homes[i];vec2 d=w.xz-h.xy;if(dot(d,d)>62.)continue;
vec2 q=vec2(d.x*h.z-d.y*h.w,d.x*h.w+d.y*h.z);vec2 m=vec2(n.x*h.z-n.z*h.w,n.x*h.w+n.z*h.z);float y=i==0?(level*vec4(w,1.)).y:w.y,r=length(q),s=0.;
float out_=smoothstep(.25,.6,dot(m,q)/max(r,.01)); // the outside of a wall keeps the dark
s+=within(y,-.25,2.78)*(r<3.6?1.05*exp(-r*r*.03)*(1.-.85*out_):.42*exp(-(r-3.4)*.9)*(1.-smoothstep(.0,2.,y)));
if(r>3.3&&y>-.25){ // eight uplights at the foot of the wall, and a lamp on each bollard: on the plaster and on the boards
float c=mod(atan(q.y,q.x),.7854)-.3927,p=c*r,face=max(dot(m,q)/r,0.),wide=.30+.42*max(y,0.);
s+=face*within(y,-.25,2.78)*(1.-smoothstep(4.2,4.6,r))*1.5*exp(-p*p/(wide*wide))*exp(-max(y,0.)*.62)*(.55+.45*smoothstep(0.,.25,y));
if(i==0){vec2 g=vec2(p,r-4.1),b=vec2(p,r-6.15);float flat_=n.y*n.y*(1.-smoothstep(.2,.5,y));s+=flat_*(1.05*exp(-dot(g,g)*1.5)+1.25*exp(-dot(b,b)*1.35));s+=.5*exp(-dot(b,b)*1.6)*(1.-flat_)*(1.-smoothstep(.3,1.7,y));}}
s+=within(y,2.82,8.5)*exp(-r*r*.16)*.6; // the open middle
s+=within(y,2.82,5.86)*(1.-smoothstep(3.3,4.3,r))*1.15*exp(-dot(vec2(r,y-4.7),vec2(r,y-4.7))*.045);
for(int k=0;k<3;k++){float a=1.5708+2.0944*float(k);vec2 v=q-3.55*vec2(cos(a),sin(a));float p=length(v);s+=within(y,5.94,8.5)*.95*exp(-p*p*.20)*(1.-.88*smoothstep(.2,.55,dot(m,v)/max(p,.01)));}
if(i==0)s+=cutaway*within(y,-2.95,-.12)*(1.-smoothstep(5.,6.2,r))*.78;
sum+=s*vec3(1.08,.88,.62);}return sum;}
vec3 place(vec2 u){vec4 h=back*vec4(vec3(u,texture2D(z,u).r)*2.-1.,1.);return h.xyz/h.w;}
vec3 least(vec3 a,vec3 b){return dot(a,a)<dot(b,b)?a:b;}
vec3 paint(vec3 k,float raw,vec2 u){if(raw>.99999)return mix(k,k*vec3(.27,.34,.50),night);vec3 w=place(u);vec2 e=vec2(dFdx(u.x),0.),f=vec2(0.,dFdy(u.y));
vec3 n=normalize(cross(least(place(u+e)-w,w-place(u-e)),least(place(u+f)-w,w-place(u-f)))+1e-9);vec4 o=back*vec4(0.,0.,-1.,1.);n*=sign(dot(n,o.xyz/o.w-w)+1e-6);
vec3 lit=lamps(w,n);
return mix(k,k*mix(vec3(.27,.34,.50),vec3(1.,.94,.82),1.-exp(-lit*1.8)),night);}`;
  const m = new T.Matrix4();
  return {
    uniforms,
    glsl,
    set(dark, cam, open) {
      uniforms.night.value = dark;
      if (dark < 0.001) return;
      cam.updateMatrixWorld();
      uniforms.back.value.copy(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).invert();
      uniforms.cutaway.value = open;
      float.updateMatrixWorld();
      uniforms.level.value.copy(float.matrixWorld).invert();
    },
  };
}
