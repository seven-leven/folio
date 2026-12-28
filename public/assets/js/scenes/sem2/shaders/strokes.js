/** GLSL: the pen's strokes (hatching, dots, stones, chips), where the path, lamps and openings are. Part of pen.js. */

export const STROKES = /* glsl */ `// one family of strokes: spacing in metres, width in pixels, stroke length in metres, how many are drawn
float strokes(vec2 q,float sp,float px,float len,float dens,float wob,float seed){
  float v=q.y/sp,i=floor(v),r=h1(i*1.7+seed);
  float u=q.x/len+r*7.,k=floor(u),f=u-k;
  float c=h2(vec2(i+seed*3.,k));
  float w=(n1(q.x/len*2.6+i*17.+seed)-.5)*.5*wob+(c-.5)*.34*wob;
  float d=abs(v-i-.5-w)*sp/fw; // in pixels
  float e=smoothstep(0.,.05,f)*(1.-smoothstep(.78+.2*c,.8+.2*c,f));
  float p=px*uPx*mix(.55,1.1,n1(q.x/len*5.+i*3.+seed))*(.4+.6*e);
  return (1.-smoothstep(p*.5-.35,p*.5+.75,d))*e*step(c*.999,dens);
}
// the same, thinned out with distance so the page never clogs
float hatch(vec2 q,float sp,float px,float len,float dens,float wob,float seed,float gap){
  float L=max(0.,log2(gap*uPx*fw/sp)),a=floor(L),t=smoothstep(.35,.65,L-a);
  float x=0.;
  int n=t>0.?2:1;
  for(int k=0;k<n;k++){
    float b=a+float(k);
    x+=strokes(q,sp*exp2(b),px,len*exp2(b*.6),dens,wob,seed+9.*float(k))*(k==0?1.-t:t);
  }
  return x;
}
vec2 turn(vec2 q,float a){
  float c=cos(a),s=sin(a);
  return vec2(c*q.x+s*q.y,-s*q.x+c*q.y);
}
float dots(vec2 q,float sp,float px,float dens,float seed){
  float L=max(0.,log2(9.*uPx*fw/sp));
  float s=sp*exp2(floor(L+.5));
  vec2 g=q/s,i=floor(g);
  float r=h2(i+seed);
  vec2 c=.2+.6*h22(i+seed*2.);
  vec2 d=(g-i-c)*s/fw;
  d.x*=mix(.55,1.,h2(i+5.));
  float p=px*uPx*mix(.5,1.2,h2(i+3.));
  return (1.-smoothstep(p*.5-.3,p*.5+.8,length(d)))*step(r,dens);
}
// stones: distance to the edge between neighbours; id of the stone
vec3 cells(vec2 q){
  vec2 n=floor(q),f=q-n,mg,mr;
  float m=9.;
  vec2 mi=vec2(0);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 g=vec2(i,j),o=.12+.76*h22(n+g),r=g+o-f;
    float d=dot(r,r);
    if(d<m){
      m=d;
      mr=r;
      mg=g;
      mi=n+g;
    }
  }
  m=9.;
  for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
    vec2 g=mg+vec2(i,j),o=.12+.76*h22(n+g),r=g+o-f;
    if(dot(mr-r,mr-r)>1e-5)m=min(m,dot(.5*(mr+r),normalize(r-mr)));
  }
  return vec3(m,h2(mi+4.),length(mr));
}
float chip(vec2 q,float s,float px,float keep){
  vec3 c=cells(q/s);
  float w=fw/s;
  float r=.13+.12*c.y;
  float d=abs((c.x-r))/w;
  float on=step(c.y,keep)*step(s/fw,9999.)*smoothstep(5.*uPx,9.*uPx,s/fw);
  return (1.-smoothstep(px*uPx*.5-.3,px*uPx*.5+.8,d))*on;
}
float path(vec3 p){
  float m=99.;
  for(int i=0;i<24;i++){
    vec2 a=uPath[i],b=uPath[i+1]-a,c=p.xz-a;
    m=min(m,length(c-b*clamp(dot(c,b)/dot(b,b),0.,1.)));
  }
  return m-(.78+.13*sin(p.x*1.9+p.z));
}
// how much lamplight reaches a point after dark: rooms, open edges and doorways, no visible glow in the air
float lamp(vec3 p,vec3 n,bool flatOne){
  vec3 q=vec3(abs(p.x),abs(p.x*.5+p.z*.866),abs(p.x*.5-p.z*.866));
  float h=max(q.x,max(q.y,q.z)),r=length(p.xz),a=atan(p.z,p.x),six=cos(a*6.),L=0.;
  vec2 o=p.xz/max(r,.01);
  float wall=flatOne?1.:1.-step(5.3,h)*smoothstep(.1,.5,dot(n.xz,o));
  if(p.y<3.){
    float in0=h<5.62?1.:0.;
    L=in0*(.5+.4*exp(-pow(length(vec2(r-4.3,1.4*(1.+six)))/1.7,2.))+.25*exp(-r*r/6.))*wall;
    L=max(L,(1.-in0)*.8*exp(-(h-5.5)/1.7)*smoothstep(.1,.95,six)*exp(-p.y*.5));
  }
  else if(p.y<6.12){
    L=r<7.6?.34+.56*exp(-pow((r-4.2)/1.7,2.))-.06*(p.y-3.1):0.;
  }
  else if(p.y<9.31){
    float k=floor(degrees(a)/60.+.5)*1.0472;
    vec2 c=vec2(cos(k),sin(k))*4.2;
    L=h<5.6?(.55+.38*exp(-min(dot(p.xz-c,p.xz-c),r*r*.6)/2.4))*wall:.5*exp(-(h-5.6)*1.5)*smoothstep(-1.,.2,cos(a*6.))*(h<5.66&&!flatOne&&dot(n.xz,o)>.5?.3:1.);
  }
  else L=r<1.85?.8:.4*exp(-(r-1.8)*1.6);
  return clamp(L,0.,1.);
}
// whose turn it is to be in front, 0 to 1: by the golden ratio, so pieces made one after the other are never close
float turnOf(){
  return fract(vI*.618034+uSeed*7.31);
}
// a stair opening: a circle, less the landing the stair arrives on
bool gone(vec2 p,vec4 h){
  vec2 d=p-h.xy;
  return length(d)<h.z&&mod(degrees(atan(d.y,d.x))-h.w+720.,360.)>72.;
}
bool window(vec3 p){
  float k=floor(degrees(atan(p.z,p.x))/60.+.5),a=radians(k*60.);
  vec2 c=vec2(cos(a),sin(a));
  float d=dot(p.xz,c),s=p.z*c.x-p.x*c.y;
  if(d>2.5&&d<3.1){
    vec2 o=k==-1.?uDoor.zw:uDoor.xy;
    return s>o.x&&s<o.y&&p.y<8.4;
  }
  return d>5.3&&((s>uWinA.x&&s<uWinA.y&&p.y>uWinA.z&&p.y<uWinA.w)||(s>uWinB.x&&s<uWinB.y&&p.y>uWinB.z&&p.y<uWinB.w));
}
`;
