(() => {
  'use strict';
  const TAU = 2 * Math.PI, {sin,cos,abs,round,max,min} = Math;
  const clamp = x => min(1,max(0,x));
  const smooth = x => { x=clamp(x); return x*x*(3-2*x); };
  const back = '#080809';
  const palettes = {
    Solar: ['#bb260e','#ff7e3b','#fff1d9','#a7cde9','#4595d5','#16448c','#bda2f7'],
    Fjord: ['#004568','#16c4af','#e9ffdf','#a8f9de','#00adad','#085088','#78ebea'],
    Iris:  ['#7524a4','#fa87b7','#ffe1cb','#d2c3ff','#9177eb','#36206f','#e18cf3'],
    Ember: ['#9e180e','#ff5927','#fff1c1','#feb579','#e15832','#75152b','#fca99b'],
    Silver:['#525354','#b8b9ba','#fcfcf8','#d1d3d6','#91969b','#35393e','#bdc7d4']
  };
  const forms = ['Prism','Halo','Flare','Veil','Bloom'];
  const initial = {form:0, palette:'Solar', seed:241, structure:54, glow:54, grain:22};
  function random(seed) {
    let x=(seed ^ 0xd9b4ec5)>>>0;
    return () => {
      x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
      return (x>>>0)/4294967296;
    };
  }
  function rgb(hex) {
    const n=parseInt(hex.slice(1),16);
    return [n>>16,(n>>8)&255,n&255];
  }
  function mix(a,b,t) {
    const av=rgb(a), bv=rgb(b);
    return '#'+av.map((c,i)=>round(c+(bv[i]-c)*clamp(t)).toString(16).padStart(2,'0')).join('');
  }
  const tone = (a,n) => mix(back,a,n);
  function gradient(g,stops) {
    for(const [k,v] of stops) g.addColorStop(k,v);
    return g;
  }
  function disk(c,x,y,r,stops) {
    c.fillStyle=gradient(c.createRadialGradient(x,y,0,x,y,r),stops);
    c.fillRect(x-r,y-r,2*r,2*r);
  }
  const pool=new WeakMap();
  function makeCanvas() { return document.createElement('canvas'); }
  function setup(canvas) {
    if(!pool.has(canvas)) {
      const layer=makeCanvas(), grit=makeCanvas();
      pool.set(canvas,{c:canvas.getContext('2d',{alpha:false}),layer,lc:layer.getContext('2d'),grit});
    }
    const obj=pool.get(canvas);
    if(obj.layer.width!==canvas.width || obj.layer.height!==canvas.height) {
      obj.layer.width=canvas.width; obj.layer.height=canvas.height;
      obj.pixels=null;
    }
    return obj;
  }
  function film(obj,w,h,grain,seed) {
    if(!grain) return;
    const {c,grit}=obj;
    const n=317;
    if(obj.seed!==seed) {
      obj.seed=seed;
      grit.width=grit.height=n;
      const gc=grit.getContext('2d'), im=gc.createImageData(n,n), f=random(seed+194);
      for(let i=0;i<im.data.length;i+=4) {
        const k=127.5+107*(f()+f()+f()-1.5);
        im.data[i]=im.data[i+1]=im.data[i+2]=k; im.data[i+3]=255;
      }
      gc.putImageData(im,0,0);
      obj.pattern=c.createPattern(grit,'repeat');
    }
    c.save();
    const sc=max(1,min(w,h)/1060);
    c.scale(sc,sc);
    c.fillStyle=obj.pattern;
    c.globalCompositeOperation='overlay';
    c.globalAlpha=grain*.66;
    c.fillRect(0,0,w/sc,h/sc);
    c.globalCompositeOperation='source-over';
    c.globalAlpha=grain*.062;
    c.fillRect(0,0,w/sc,h/sc);
    c.restore();
  }

  function prism(c,p,t,k,g,R) {
    const angle=R()*TAU, offset=sin(angle+t);
    const layers=round(k*26+19)+Math.floor(R()*5);
    const h=.632+R()*.062, step=h*2/layers;
    const full=.81+.016*sin(t+angle);
    const spread=.085+.024*offset, cut=.39+.045*sin(t+angle*2);
    const white='#e7e8e6';
    const band=gradient(c.createLinearGradient(0,-h,0,h),[
      [0,tone(p[0],.24)],[.16,p[0]],[.33,p[1]],[.53,p[2]],[.68,p[3]],[.84,p[4]],[1,tone(p[5],.76)]
    ]);
    for(let j=0;j<layers;j++){
      const y=-h+(j+.5)*step, q=abs(y/h);
      const edge=(1-.50*q)*full, inner= q<cut/full ? cut-q*full*.50 : 0;
      const drift=spread*(1-.32*cos(y*3+t+angle));
      const bh=step*(.52+.14*g+.05*sin(y*3+t));
      const strip=(x1,x2,paint,alpha) => {
        if(x2<=x1) return;
        c.globalAlpha=alpha;c.fillStyle=paint;c.fillRect(x1,y-bh/2,x2-x1,bh);
      };
      for(const sign of inner ? [-1,1]:[0]){
        const a=sign<=0?-edge:inner, b=sign<0?-inner:edge;
        strip(a+drift,b+drift,white,.60+.23*cos(q*3+t));
        strip(a-drift,b-drift,band,.88);
        strip(a+drift,b-drift,white,.10+.4*smooth(.5+.55*sin(y*6+sign+t*1.0)));
        if(sign<0) strip(a-drift,min(a+drift,b-drift),band,.75);
      }
    }
    c.globalAlpha=1;
  }

  function halo(c,p,t,k,g,R) {
    const a=R()*TAU, b=R()*TAU, r=.815+.025*sin(t+b);
    const r0=.25+.35*k+.033*cos(t+a);
    disk(c,0,0,r*1.43,[[0,p[5]],[.63,tone(p[5],.54+g*.42)],[.74,tone(p[4],.20+g*.38)],[.89,tone(p[5],.12)],[1,back]]);
    const f=.048+R()*.095;
    const x=f*cos(t+a),y=f*sin(t+a);
    const grad=c.createRadialGradient(x,y,0,0,0,r*1.022);
    gradient(grad,[
      [0,tone(p[5],.77)],[r0*.48,mix(p[4],p[5],.4)],[r0,p[4]],
      [r0+(1-r0)*.31,p[3]],[r0+(1-r0)*.54,mix(p[2],p[3],.05)],
      [r0+(1-r0)*.77,mix(p[1],p[2],.28)],[r0+(1-r0)*.9,p[0]],
      [.991,tone(p[0],.21)],[1,back]
    ]);
    c.beginPath();c.arc(0,0,r,0,TAU);c.fillStyle=grad;c.fill();
    c.globalCompositeOperation='screen';
    c.globalAlpha=.13+g*.095;
    disk(c,.38*cos(t+b),.38*sin(t+b),.65,[[0,p[2]],[1,p[2]+'00']]);
  }

  function flare(c,p,t,k,g,R) {
    const a=R()*TAU,b=R()*TAU;
    const n=2*round(6+10*k+R()*3);
    const gap=.48+R()*.28, start=gap;
    const inc=(TAU-gap*2)/(n-1);
    c.translate(0,.055);
    c.rotate(.08*sin(t+a));
    disk(c,0,0,.69,[[0,p[1]],[.25,p[0]],[.4,tone(p[6],.59)],[.62,tone(p[5],.14)],[1,back]]);
    const rays=[];
    for(let j=0;j<n;j++){
      const ang=start+inc*j,r=.845+.042*cos(ang*4+t+a)+.024*sin(ang*3+t+b);
      rays.push([ang,r]);
    }
    for(const [ang,r] of rays) {
      c.save();c.rotate(ang);
      const width=inc*(.18+.013*sin(t+b+ang*2));
      const grad=c.createLinearGradient(0,0,0,r);
      gradient(grad,[[0,p[2]],[.19,p[1]],[.34,p[6]],[.62,mix(p[3],p[2],.33)],[1,p[3]+'a8']]);
      c.beginPath();c.moveTo(0,0);c.lineTo(-width,.305);c.lineTo(0,r);c.lineTo(width,.305);c.closePath();
      c.fillStyle=grad;c.fill();c.restore();
    }
    c.save();c.globalCompositeOperation='screen';
    disk(c,0,0,.405,[[0,p[2]],[.35,p[1]+'b4'],[1,p[6]+'00']]);
    c.beginPath();
    for(let i=0;i<16;i++) {
      const ang=TAU*i/16, r=(i%2)?.029:(i%4?.14:.208);
      c.lineTo(r*cos(ang),r*sin(ang));
    }
    c.closePath();c.fillStyle=p[2];c.globalAlpha=.86;c.fill();c.restore();
    c.beginPath();c.moveTo(0,.042);c.lineTo(-1.4*sin(gap),1.4*cos(gap));c.lineTo(1.4*sin(gap),1.4*cos(gap));c.closePath();c.fillStyle=back;c.fill();
  }

  function veil(c,p,t,k,g,R){
    const n=2*round(14+16*k), gap=1.55/n, phase=R()*TAU;
    const drift=.037*sin(t+phase);
    const colors=gradient(c.createLinearGradient(-.78,0,.78,0),[
      [0,tone(p[5],.6)],[.18,p[4]],[.34,p[3]],[.5,p[2]],[.67,mix(p[2],p[1],.55)],[.84,p[1]],[1,tone(p[0],.72)]
    ]);
    for(let i=0;i<n;i++){
      const x=(i-(n-1)/2)*gap, d=abs(x)/.775;
      const outer=.85*(1-.72*d), inner=.52*(1-d)**2.25;
      const bend=.105*sin(d*3.4+drift*4), shift=(x>0?1:-1)*(.093+bend*.38);
      for(const sign of [-1,1]){
        const h=outer-inner;
        const y=sign===1?inner:-outer;
        c.fillStyle='#ebe5e1';
        c.globalAlpha=.38+.45*d;
        c.fillRect(x-gap*.32,y+shift,gap*.64,h);
        c.fillStyle=colors;
        c.globalAlpha=.97;
        c.fillRect(x-gap*.32,y-shift*.6,gap*.64,h);
        c.fillStyle=colors;
        c.globalAlpha=.33;
        c.fillRect(x-gap*.32,y+shift,gap*.64,h);
      }
    }
    c.globalAlpha=1;
  }

  function bloom(c,p,t,k,g,R){
    const phase=R()*TAU;
    const n=round(4+k*4);
    disk(c,0,0,.98,[[0,tone(p[5],.62)],[.48,tone(p[5],.29)],[1,back]]);
    for(let j=0;j<n;j++){
      c.save();
      c.rotate(TAU*j/n+.06*sin(phase+t));
      const reach=.86+.025*cos(2*TAU*j/n+t);
      const grad=c.createLinearGradient(0,0,0,reach);
      gradient(grad,[[0,p[2]],[.17,p[1]],[.33,p[0]],[.49,p[6]],[.7,p[3]],[.92,mix(p[2],p[3],.35)],[1,tone(p[4],.6)]]);
      c.beginPath();
      c.moveTo(0,0);
      c.bezierCurveTo(-.04,.23,-.44,.72,0,reach);
      c.bezierCurveTo(.44,.72,.04,.23,0,0);
      c.fillStyle=grad;
      c.fill();
      c.restore();
    }
    c.globalCompositeOperation='screen';
    disk(c,0,0,.57,[[0,p[2]],[.32,p[1]+'da'],[.72,p[0]+'52'],[1,p[6]+'00']]);
    c.beginPath();
    for(let i=0;i<2*n;i++){
      const a=i*TAU/(2*n), r=i%2?.035:.29;
      c.lineTo(r*sin(a),r*cos(a));
    }
    c.closePath();c.fillStyle=p[2];c.fill();
  }
  // A seed defines a family of radial folds. The same boundary generates both
  // prints, so spectral separation never obscures the central opening.
  function signature(c,p,t,k,g,R) {
    // Mix adjacent numeric seeds before selecting the outer contour.
    for(let i=0;i<4;i++) R();
    const lobes=3+Math.floor(R()*6), angle=R()*TAU, twist=R()*2-1;
    const depth=.12+R()*.26, inner=.14+R()*.21, eccentricity=.68+R()*.32;
    const cut=R(), skew=.1+R()*.25, phase=R()*TAU;
    const count=round(cut<.5 ? 22+62*k : 9+29*k);
    c.rotate(angle+.025*sin(t));
    c.scale(1,eccentricity);
    const pos=(a,q)=>{
      const fold=cos(a*lobes+phase+twist*q*1.4);
      const edge=.86-depth*(1-fold)*.5+.045*cos(a*2+phase+t);
      const r=inner+(edge-inner)*q+skew*(1-q)*.16*sin(a*lobes+phase+t);
      const u=a+twist*1.4*q/lobes;
      return [r*cos(u),r*sin(u)];
    };
    const color=gradient(c.createLinearGradient(-.1,-.86,.18,.86),
      [[0,p[0]],[.25,p[1]],[.48,p[2]],[.6,p[3]],[.81,p[4]],[1,p[5]]]);
    c.globalCompositeOperation='screen';
    function band(a,b,q0,q1){
      c.beginPath();
      for(let j=0;j<=8;j++) c.lineTo(...pos(a+(b-a)*j/8,q1));
      for(let j=8;j>=0;j--) c.lineTo(...pos(a+(b-a)*j/8,q0));
      c.closePath();
    }
    for(let pass=0;pass<2;pass++){
      c.save();
      if(!pass) c.translate(.034+.013*sin(t),-.026);
      c.fillStyle=pass?color:p[6];
      for(let i=0;i<count;i++){
        c.globalAlpha=pass ? .98 : .39;
        const a=TAU*i/count;
        if(cut<.5){
          band(a,a+TAU*(.56+.25*g)/count,0,1);c.fill();
        }else{
          for(let j=0;j<8;j++){
            const start=TAU*j/8;
            band(start,start+TAU/8,i/count,(i+.43+.26*g)/count);c.fill();
          }
        }
      }
      c.restore();
    }
    const [x,y]=pos(-phase/lobes,.44);
    disk(c,x,y,.24,[[0,p[2]],[.25,p[2]+'90'],[1,p[1]+'00']]);
  }
  function paint(canvas,recipe={},phase=0) {
    const s={...initial,...recipe};
    const obj=setup(canvas), {c,layer,lc}=obj;
    const w=canvas.width,h=canvas.height,scale=min(w,h)/2;
    const p=s.colors||palettes[s.palette]||palettes.Solar;
    const t=(phase%1)*TAU, R=random(s.seed), k=s.structure/100, g=s.glow/100;
    lc.save();
    lc.fillStyle=back; lc.fillRect(0,0,w,h);
      lc.translate(w/2,h/2);lc.scale(scale,scale);
      [prism,halo,flare,veil,bloom,signature][s.form](lc,p,t,k,g,R);
    lc.restore();
    c.save();
    c.fillStyle=back;c.fillRect(0,0,w,h);
    const softness=[.003,.012,.011,.003,.022,.0028][s.form]*(.25+g*1.4);
    if(scale*softness>.42)c.filter='blur('+(scale*softness)+'px)';
    c.drawImage(layer,0,0);
    if(g>.01) {
      c.globalCompositeOperation='screen';
      c.filter='blur('+(scale*(.015+.085*g))+'px)';
      c.globalAlpha=g*[.27,.24,.52,.26,.36,.34][s.form];
      c.drawImage(layer,0,0);
    }
    c.restore();
    film(obj,w,h,s.grain/100,s.seed);
    return canvas;
  }
  window.LumaForms={paint, signature:5, forms, initial, palettes};
})();
