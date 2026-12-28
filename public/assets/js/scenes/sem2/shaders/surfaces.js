/** GLSL: how each material is drawn, by its number in MARK (look/pen.js). Part of pen.js. */

export const SURFACES = /* glsl */ `  else if(uMat==1){
    // timber casing: long grain with the odd knot
    vec2 g=q;
    float k=0.;
    vec2 kc=vec2(floor(q.x/1.3)+seed,1.);
    float kx=(fract(q.x/1.3)-.5)*1.3+(h2(kc)-.5)*.6;
    float ky=q.y-(h2(kc+3.)-.5)*.3;
    float kd=length(vec2(kx*.45,ky));
    if(h2(kc+8.)>.45) g.y+=.03*exp(-kd*kd*900.)*sign(ky);
    ink=hatch(g,.026,1.05,.75,.62,.8,seed,5.5)*(.55+.45*dark);
    if(h2(kc+8.)>.45&&fw<.006) ink=max(ink,1.-smoothstep(uPx*.4,uPx*1.4,abs(kd-.012)/fw));
    tone=.03+.13*dark;
    edge=1.5;
  }
  else if(uMat==2){
    // the pods: stacked slats, one long wobbly line for each
    if(top){
      ink=hatch(q,.045,1.,.5,.6,.7,seed,5.);
      tone=.03;
    }
    else {
      float v=(q.y-3.2)/.15;
      float w=(n1(q.x*3.+floor(v)*7.)-.5)*.1;
      float d=abs(fract(v)-.5+w);
      d=.5-d;
      d*=.15/fw;
      float p=uPx*mix(.8,1.6,n1(q.x*5.+floor(v)*3.))*(1.+dark*.4);
      ink=1.-smoothstep(p*.5,p*.5+1.,d);
      ink=max(ink,hatch(q,.03,.95,.4,.35+.4*dark,.8,seed,5.)*.75);
      tone=.03+.1*dark;
    }
    edge=.35;
  }
  else if(uMat==3){
    // glass: three quick flicks, here and there
    vec2 c=vec2(1.25,.8),i=floor(q/c),f=q-(i+.5)*c;
    float r=h2(i+seed);
    f-=(h22(i+seed+2.)-.5)*c*.35;
    vec2 g=turn(f,.92);
    float a=0.;
    for(int k=0;k<4;k++){
      float o=(float(k)-1.5)*.07+(h1(float(k)+r*30.)-.5)*.03;
      float L=mix(.07,.17,h1(float(k)*3.+r*50.));
      float d=length(vec2(max(0.,abs(g.x-(h1(float(k)+r*9.)-.5)*.06)-L),g.y-o))/fw;
      a=max(a,1.-smoothstep(uPx*.5,uPx*1.5,d));
    }
    ink=a*step(.3,r)*step(.5,abs(N.y)<.5?1.:0.);
    if(top) ink=a*step(.2,r);
    tone=.02+.05*sh;
    dark*=.25;
    edge=1.;
    if(uPrio<0.){
      tone=0.;
      dark=0.;
      edge=0.;
    }
  }
  else if(uMat==4){
    ink=chip(q,.17,1.05,.55)*.85;
    ink=max(ink,dots(q,.07,1.2,.25,2.)*.6);
    tone=.02;
  }
  else if(uMat==5||uMat==16){
    ink=hatch(uMat==16?turn(q,1.57):q,.022,.9,.6,.3+.4*dark,.25,seed,6.)*.7;
    tone=.09+.12*dark+.06*(1.-lit);
    edge=1.2;
  }
  else if(uMat==6){
    ink=dots(q,.13,1.4,.35+.35*dark,seed)*.8;
    tone=.0;
    edge=1.4;
  }
  else if(uMat==7){
    tone=.12+.3*dark*(.75+wash)+.1*(1.-lit);
    ink=hatch(turn(q,.8),.11,.9,.9,.3,.8,seed,6.)*.25*dark;
    edge=1.4;
  }
  else if(uMat==8){
    ink=(1.-dot(pc,vec3(.33)))*(1.-smoothstep(.1,.25,sat));
    edge=0.;
    dark=0.;
  }
  else if(uMat==15){
    ink=0.;
    edge=.8;
    dark*=.4;
  }
  else if(uMat==9){
    ink=hatch(turn(q,.5+h2(floor(q/.2))*2.),.05,1.05,.07,.4,1.6,2.,6.);
    tone=.15;
  }
  else if(uMat==17){
    vec2 g=abs(fract(q/.17)-.5)*.17/fw;
    ink=max(1.-smoothstep(uPx*.35,uPx*1.1,.085/fw-g.x),1.-smoothstep(uPx*.35,uPx*1.1,.085/fw-g.y))*.75*smoothstep(3.,8.,.17/fw/uPx);
    ink=max(ink,hatch(turn(q,.8),.05,1.1,.5,.6,.3,seed,5.)*.6);
    tone=.16+.1*dark;
    edge=1.3;
  }
  else if(uMat==10){
    vec2 g=abs(fract(q/.2)-.5)*.2/fw;
    ink=max(1.-smoothstep(uPx*.4,uPx*1.3,.1/fw-g.x),1.-smoothstep(uPx*.4,uPx*1.3,.1/fw-g.y));
    tone=.05;
    edge=1.2;
  }
  else if(uMat==11){
    vec3 c=cells(q/.13);
    ink=1.-smoothstep(uPx*.45,uPx*1.5,c.x*.13/fw);
    ink=max(ink,step(c.y,.08)*.8*step(.12,c.x));
    tone=.1*c.y;
  }
  else if(uMat==12){
    ink=dots(q,.075,1.5,.5,3.)*.85;
    if(!top) ink=max(ink,hatch(turn(q,.95),.06,1.15,.2,.9,.6,5.,6.)*step(.45,n2(q*2.1+3.)));
    tone=.12;
  }
  else if(uMat==13){
    ink=dots(q,.06,1.4,.5,seed);
    tone=.08;
    edge=1.4;
  }
  else if(uMat==14){
    ink=top?dots(q,.22,1.3,.4,seed)*.7:hatch(turn(q,.86),.06,1.1,2.,.85,.4,seed,5.)*.8;
    tone=.02;
    edge=1.5;
  }
`;
