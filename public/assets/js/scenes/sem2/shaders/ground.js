/** GLSL: the ground, seen from above and cut through. Parts of pen.js. */
import { glsl } from "../../kit/colour.js";
import { CRAYON } from "../palette.js";

// The soil, layer by layer, where the section cuts it
export const EARTH = /* glsl */ `      float w=.16*(fb(vec2(q.x*.55,2.))-.5)+.05*(n1(q.x*2.3)-.5),y=P.y-w;
      vec2 g=turn(q,.95); // the ground, layer by layer
      if(y>-.32){
        ink=max(dots(q,.045,1.7,.75,3.),hatch(turn(q,1.35),.07,1.1,.16,.5,1.6,5.,6.)*.8);
        tone=.2;
      }
      // topsoil and roots
      else if(y>-.95){
        ink=max(dots(q,.09,1.7,.5,3.)*.85,hatch(g,.085,1.1,.34,.9,.6,5.,7.)*step(.55,n2(q*1.15+3.)));
        tone=.07;
      }
      // compacted fill
      else if(y>-1.9){
        ink=dots(q,.07,1.4,.45,9.)*.8;
        tone=.02;
      }
      // coral sand
      else if(y>-2.65){
        vec3 c=cells(q/.17);
        ink=(1.-smoothstep(uPx*.4,uPx*1.3,abs(c.x-.1)*.17/fw))*step(.3,c.y)*smoothstep(4.,9.,.17/fw/uPx);
        ink=max(ink,dots(q,.08,1.4,.4,4.)*.7);
        tone=.05+.07*c.y;
      }
      // coral rubble
      else {
        vec3 c=cells(q*vec2(1.6,2.6));
        ink=1.-smoothstep(uPx*.5,uPx*1.6,c.x*.45/fw);
        ink=max(ink,hatch(turn(q,.5+c.y*1.6),.06,1.,.4,.7,.5,6.,6.)*.7);
        tone=.12+.05*c.y;
      }
      // coral rock
      for(int i=0;i<4;i++){
        float b=i==0?-.32:i==1?-.95:i==2?-1.9:-2.65;
        ink=max(ink,(1.-smoothstep(uPx*.7,uPx*1.8,abs(y-b)/fw))*step(.12,n1(q.x*3.+b*9.)));
      }
      float r=P.y+1.5;
      if(r<0.) ink=max(ink,hatch(q,.16,1.,.3,.35,.5,8.,9.)*.6);
      ink=max(ink,(1.-smoothstep(uPx*.9,uPx*2.,abs(r)/fw))*step(.3,fract(q.x*2.2)));
`;

// Grass, the mosaic path, and the floor inside with a pattern for each kind of art
export const PARK = /* glsl */ `    if(length(P.xz)>31.+5.*n2(P.xz*.22)+1.5*n2(P.xz*1.7)) discard; // park: grass flicks, and the mosaic path that runs through the building
    float d=path(P),w=smoothstep(1.,.86,length(P.xz)/(uCut<50.?30.:26.));
    float hexa=max(abs(P.x),max(abs(P.x*.5+P.z*.866),abs(P.x*.5-P.z*.866)));
    if(d<0.){
      vec3 c=cells(P.xz/.42);
      ink=(1.-smoothstep(uPx*.45,uPx*1.4,(c.x-.055)*.42/fw))*step(.055,c.x)*.75*smoothstep(4.,9.,.42/fw/uPx);
      tone=c.y>.7?.13:c.y>.5?.05:0.;
    }
    else {
      float patchy=n2(P.xz*.42+3.);
      vec2 g=turn(P.xz,1.45);
      ink=hatch(g,.16,1.15,.16,.3*smoothstep(.45,.75,patchy),1.6,3.,9.)*.8;
      tone=.1*smoothstep(.4,.8,fb(P.xz*.35));
    }
    ink=max(ink,(1.-smoothstep(uPx*.5,uPx*1.5,abs(d)/fw))*.8*step(.3,n1(P.x*2.+P.z)));
    if(hexa<6.4&&d>0.){
      float c=chip(P.xz,.17,.95,.4);
      ink=c*.6;
      ink=max(ink,dots(P.xz,.09,1.1,.3,2.)*.5);
      tone=.02; // epoxy terrazzo, and a floor for each kind of art
      for(int i=2;i<6;i++){
        float a=(float(i)*60.-90.)*.0174533;
        vec2 o=vec2(cos(a),sin(a));
        float dd=dot(P.xz,o),s=dot(P.xz,vec2(-o.y,o.x));
        vec2 z=vec2(s,dd-4.95);
        if(i==4&&abs(s)<1.55&&dd>3.85&&dd<6.15-.55*abs(s)){
          vec2 g=.5-abs(fract(z/.32)-.5);
          ink=max(1.-smoothstep(uPx*.4,uPx*1.2,g.x*.32/fw),1.-smoothstep(uPx*.4,uPx*1.2,g.y*.32/fw))*.55;
          tone=.05;
        }
        if(i==2&&abs(s)<1.55&&dd>3.85&&dd<6.15-.55*abs(s)){
          ink=hatch(z,.15,1.1,1.5,1.,.15,2.,6.)*.6;
          tone=.03;
        }
        if(i==3){
          float r=length(z+vec2(0,.05));
          if(r<1.32){
            float k=fract(r/.13);
            ink=(1.-smoothstep(uPx*.5,uPx*1.3,min(k,1.-k)*.13/fw))*.6*step(.18,n1(atan(z.y,z.x)*5.+floor(r/.13)*9.));
            tone=.04;
          }
        }
        if(i==5&&abs(s)<1.6&&abs(dd-4.6)<.95&&dd<6.15-.55*abs(s)){
          vec2 e=vec2(1.6-abs(s),.95-abs(dd-4.6));
          float q2=min(e.x,e.y)/fw;
          ink=(1.-smoothstep(uPx*.6,uPx*1.6,abs(q2-uPx*3.)))*.9;
          vec2 sp=z*2.2;
          vec3 b=cells(sp);
          float sz=.07+.12*h2(vec2(b.y,3.));
          if(b.z<sz&&b.y>.45){
            ink=0.;
          }
        }
      }
    }
    ink=max(ink,hatch(turn(P.xz,.6),.17,1.3,1.6,.95,.6,8.,7.)*sh*.75);
    tone+=.13*sh;
    ink*=w;
    tone*=w;
    edge=.0;
    dark=0.;
`;

// The splashes of paint on that floor
export const SPLASHES = /* glsl */ `  if(uMat==0&&uPrio==0.){
    float a=2.094395*0.+(210.)*.0174533;
    vec2 o=vec2(cos(a),sin(a));
    float dd=dot(P.xz,o),s=dot(P.xz,vec2(-o.y,o.x));
    if(abs(s)<1.6&&abs(dd-4.6)<.95&&dd<6.15-.55*abs(s)&&path(P)>0.){
      vec3 b=cells(vec2(s,dd-4.95)*2.2);
      float sz=.07+.12*h2(vec2(b.y,3.));
      if(b.z<sz&&b.y>.45){
        float h=fract(b.y*37.);
        col=vec4(h<.25?${glsl(CRAYON.red)}:h<.5?${glsl(CRAYON.yellow)}:h<.75?${glsl(CRAYON.green)}:${glsl(CRAYON.pink)},.9*uHatch);
      }
    }
  }
`;
