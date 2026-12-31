(() => {
  'use strict';
  const canvas = document.querySelector('canvas');
  const ctx = canvas.getContext('2d', {alpha:false});
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const {sin, cos, PI, abs, hypot, min, max, floor, exp} = Math;
  const tau = PI * 2;
  const clamp = (x,l=0,h=1) => max(l,min(h,x));
  const smooth = x => clamp(x)**2 * (3-2*clamp(x));
  const mix = (a,b,t) => a+(b-a)*t;
  let seed = 2027;
  function random() { seed = seed*16807%2147483647; return seed/2147483647; }

  // Each 3D sample competes for one cell. Only the closest character is printed.
  const red=0, gold=1, pine=2, pink=3, pearl=4, orchid=5, coral=6, ice=7;
  const inks = [
    ['#47091d','#80102d','#ae1234','#df163e','#ff304d','#ff5c6b','#ff9295','#ffd2b9'],
    ['#763313','#ad5515','#d67b1f','#f9a52f','#ffc94d','#ffe27a','#fff2ab','#fffde5'],
    ['#073a36','#095548','#13805e','#26a86b','#58c979','#9ae493','#cbe6a4','#f0ffdf'],
    ['#77143e','#b42259','#e53876','#ff5584','#ff7d9e','#ffaabc','#ffd2cd','#fff0da'],
    ['#724365','#b08191','#dbaba5','#efcdb7','#ffe4c8','#fff4d7','#fffbea','#ffffff'],
    ['#43266e','#693697','#9853ca','#ba74ed','#d493ff','#ecbaff','#f9daff','#fff4ff'],
    ['#902137','#d12f40','#ff4956','#ff745d','#ff9d73','#ffba92','#ffdbb6','#fff4d4'],
    ['#11294a','#23567a','#4088b1','#6daacf','#86cbd9','#9de6eb','#ccf7ff','#ffffff']
  ];
  const chars = '.:+=x*%#@MWo/|\\-~8^';
  const cellW=4.8, cellH=7;
  let unit, W,H, dpr, cols, rows, depth, ink, occupied, n, atlas, backdrop, scale;
  let clock=0, openedAt=null, yaw=-.56, pitch=.32, spin=0, tilt=0, drag=null;
  const release = 5.1, landed = 7.1;
  let frame, last, lastDrag=-9, openTimer=null;

  function buildAtlas() {
    const tile=22, sheet=document.createElement('canvas');
    sheet.width=tile*chars.length; sheet.height=tile*64;
    const a=sheet.getContext('2d');
    a.font='bold 19px "Courier New", monospace';
    a.textAlign='center'; a.textBaseline='middle';
    inks.flat().forEach((color,row)=>{
      a.fillStyle=color;
      a.shadowColor=color;
      a.shadowBlur=2.4;
      for(let j=0;j<chars.length;j++) a.fillText(chars[j],j*tile+11,row*tile+12);
    });
    return sheet;
  }
  atlas=buildAtlas();
  const cam={};
  function camera(x,y,zoom,focus,angle,elev) {
    Object.assign(cam,{x,y,zoom,focus,ca:cos(angle),sa:sin(angle),ce:cos(elev),se:sin(elev)});
    depth.fill(-Infinity);
    n=0;
  }
  function dot(x,y,z,palette,value,mark) {
    const dx=x*cam.ca+z*cam.sa, dz=z*cam.ca-x*cam.sa;
    y-=cam.focus;
    const d=dz*cam.ce+y*cam.se;
    const k=cam.zoom*1550/(1550-d);
    const i=Math.round((cam.x+dx*k)/cellW)+cols/2;
    const j=Math.round((cam.y-(y*cam.ce-dz*cam.se)*k)/cellH)+rows/2;
    if(i<0||i>=cols||j<0||j>=rows) return;
    const id=j*cols+i;
    if(depth[id]>=d) return;
    if(depth[id]===-Infinity) occupied[n++]=id;
    depth[id]=d;
    ink[id]=(palette*8+clamp(value|0,0,7))*32+mark;
  }
  function print() {
    for(let k=0;k<n;k++){
      const id=occupied[k], code=ink[id];
      const x=(id%cols-cols/2)*cellW, y=(floor(id/cols)-rows/2)*cellH;
      ctx.drawImage(atlas,(code%32)*22,(code>>5)*22,22,22,x-5.5,y-5.5,11,11);
    }
  }

  // Folded paper, cross ribbon and snowflake embroidery on all four sides.
  const flake = ['*  |  *',' x | x ','  xxx  ','---*---','  xxx  ',' x | x ','*  |  *'];
  function parcel(size,lidAge,t) {
    const lid = lidAge<1.47;
    const jump = max(0,lidAge);
    const c=cos(jump*3.2), s=sin(jump*3.2);
    const kick=jump*jump*490, lift=jump*(615-320*jump), shrink=1-smooth((jump-.75)/.72);
    function point(isLid,x,y,z,color,v,ch){
      if(isLid && jump>0){
        const h=y-108;
        y=108+(h*c-x*s)*shrink+lift;
        x=(x*c+h*s)*shrink+kick;
        z=z*shrink+jump*145;
      }
      dot(x*size,y*size,z*size,color,v,ch);
    }
    const step=clamp(2.75/(size*cam.zoom),1.6,7);
    function textile(a,b,y,top,shade,edge,hidden) {
      const r=top?min(abs(a),abs(b)):abs(a);
      if(r<24) {
        const glint=cos(a*.11+t*1.6+(top?b*.02:y*.009));
        const line=r>20||r<2;
        return [gold,line?6:shade+1.4+glint,line?8:7];
      }
      if(edge) return [red,shade+2,8];
      if(hidden) return [red,0,2];
      const u=Math.round((abs(a)-82)/5)+3;
      const v=Math.round((y+19)/7)+3;
      const ch=flake[v]?.[u];
      if(!top && ch && ch!==' ') return [gold,5,chars.indexOf(ch)];
      const pattern=Math.round(a/5)+Math.round((top?b:y)/7);
      if(pattern%12===0 && !top) return [red,shade+1.65,11];
      return [red,shade+sin(a*.027)*.28,shade<2.3?6:8];
    }
    function sides(isLid,r,lo,hi) {
      for(let side=0;side<4;side++){
        const a=side*PI/2, sn=sin(a), cs=cos(a);
        const front=cos(a+yaw);
        if(front<-.22 && jump===0) continue;
        const shade=2.88+1.78*cos(yaw+a+.88)+(isLid ? .85 : 0);
        for(let h=lo;h<hi+step;h+=step){
          const y=min(hi,h);
          for(let u=-r;u<r+step;u+=step){
            const x=min(u,r);
            const edge=abs(x)>r-3||hi-y<3||y-lo<3;
            const material=textile(x,0,y,false,shade,edge,!isLid&&y>69&&jump===0);
            point(isLid,x*cs+r*sn,y,r*cs-x*sn,material[0],material[1],material[2]);
          }
        }
      }
    }
    sides(false,139,-131,88);
    if(!lid) return;
    sides(true,146,85,128);
    for(let x=-146;x<=146;x+=step) for(let z=-146;z<=146;z+=step){
      const material=textile(x,z,128,true,4.55,abs(x)>143||abs(z)>143,false);
      point(true,x,128,z,material[0],material[1],material[2]);
    }
    // Two looping ribbons, a pair of curled tails and the knot between them.
    for(const sign of [-1,1]){
      for(let i=0;i<=100;i++){
        const u=i/100, a=u*tau;
        const x=sign*(13+51*(1-cos(a))), y=148+32*(1-cos(a))+23*sin(a);
        for(let v=-24;v<=24;v+=2){
          const gleam=cos(a*2-.7+v*.05);
          point(true,x+v*.13,y+v*.29*sin(a),v+sign*x*.12+16*sin(a),gold,
            abs(v)>21?7:4.15+gleam*1.9,abs(v)>21?8:7);
          const tail=sign*(11+u*68+12*sin(6*u));
          if(u>.86+abs(v)*.005) continue;
          point(true,tail+v,139+8*sin(u*PI)-max(0,u-.82)*130,152*u,gold,abs(v)>21?6:3+cos(v*.15+u*3),7);
        }
      }
    }
    for(let i=0;i<54;i++)for(let j=0;j<25;j++){
      const a=tau*i/54,b=PI*j/24;
      point(true,26*cos(a)*sin(b),153+20*cos(b),29*sin(a)*sin(b),gold,4+2*cos(b-.3)+sin(a),8);
    }
  }


  // A radial arrangement: each stem lives in its own vertical plane. The
  // flowers have an outward-facing local frame for their petals and stamens.
  const stems=[];
  function ring(count,radius,height,angle,rise,flowers) {
    for(let i=0;i<count;i++){
      const a=angle+i*tau/count, type=flowers[i%flowers.length];
      stems.push({a,r:radius+random()*15,y:height+random()*27,phase:random()*tau,
        delay:rise+random()*.25,type});
    }
  }
  ring(3,91,449,.13,1.68,['lily','ivory','rose']);
  ring(6,219,370,.11,1.45,['ivory','rose','honey','lily','ivory','ruby']);
  ring(7,244,254,.58,1.12,['ruby','snow','ivory','honey','rose','snow','honey']);
  ring(4,158,179,.18,1.24,['rose','lily']);
  ring(8,281,374,.57,1.49,['spray','stars']);
  ring(9,275,161,.21,.96,['fir','holly','fir']);
  ring(6,179,458,.65,1.66,['spray','stars']);
  const blossoms={
    // colour, radius, petals, relative width, layers
    lily:[pink,88,6,.25,1],rose:[coral,76,6,.235,2],
    ruby:[red,77,7,.22,2],ivory:[pearl,68,11,.155,1],
    honey:[gold,51,10,.18,1],snow:[orchid,57,8,.19,1]
  };
  function flower(x,y,z,a,type,open,phase,t) {
    const [color,r,count,wide,layers]=blossoms[type];
    const nx=sin(a),nz=cos(a);
    const up=(type==='lily' ? .46 : .32)+.09*sin(phase+t*1.4), out=Math.sqrt(1-up*up);
    // right, up and depth projected onto the three world axes
    function petal(u,v,d,palette,value,char) {
      const radial=d*out-v*up;
      dot(x+nz*u+nx*radial,y+v*out+d*up,z-nx*u+nz*radial,palette,value,char);
    }
    for(let layer=0;layer<layers;layer++){
      for(let i=0;i<count;i++){
        const bloom=smooth((open-.12*layer-.07*sin(i*5+phase))/.82);
        if(!bloom) continue;
        const angle=i*tau/count+phase+layer*PI/count+.042*sin(t+phase);
        const ca=cos(angle),sa=sin(angle);
        const length=r*(1-.37*layer)*(.95+.09*cos(i*6.9+phase));
        const curl=sin(phase+i*13.56+t*.84)*.085;
        const fold=(1-bloom)*1.17+.08+layer*.22;
        for(let f=.05;f<=1;f+=2.3/length){
          const w=length*wide*Math.pow(sin(PI*f),count>8?.56:.85)*bloom;
          const span=length*f*(.35+.65*bloom);
          const dist=span*cos(fold);
          const centre=span*sin(fold)+length*(sin(f*PI)*.14+curl*f*f)+layer*8;
          for(let k=-w;k<=w;k+=2.55){
            const edge=abs(k)/(w+.05);
            const sideways=k+span*f*curl;
            const shade=1.5+3.93*f+edge*1.5+sa*.52+layer*.9+.38*sin(k*.58);
            const mark=abs(k)<1.6?2:(edge>.84?11:(f<.4?6:8));
            petal(dist*ca-sideways*sa,dist*sa+sideways*ca,centre+edge*edge*w*.28,color,shade,mark);
          }
        }
      }
    }
    const core=r*.24*smooth(open*1.8);
    for(let i=0;i<114;i++){
      const d=core*Math.sqrt(i/114), angle=i*2.4;
      petal(d*cos(angle),d*sin(angle),core*(1.48-.53*i/114),gold,3+i%5,i%2?8:11);
    }
    if(count<9 && open>.67)for(let i=0;i<7;i++){
      const u=cos(phase+i*tau/7)*core*1.18,v=sin(phase+i*tau/7)*core*1.18;
      for(let j=0;j<=6;j++) petal(u*j/6,v*j/6,core*(1.26+j*.13),gold,6,j===6?5:1);
    }
  }

  function topper(age,t) {
    const rise=smooth((age-2.15)/1.65), emerge=smooth((age-3.45)/.94);
    for(let y=52;y<rise*591;y+=3)dot(0,y,0,gold,3,13);
    if(!emerge)return;
    const turn=sin(t*1.44)*.68-yaw;
    for(let i=0;i<10;i++){
      const vertex=j=>[sin(j*PI/5)*(j%2?22:50),cos(j*PI/5)*(j%2?22:50)];
      const [a,b]=vertex(i), [c,d]=vertex(i+1);
      for(let side of [-1,1])for(let j=0;j<=22;j++){
        for(let k=0;k<=22-j;k++){
          const u=j/22,v=k/22;
          const x=(a*u+c*v)*emerge,z=(1-u-v)*side*15;
          dot(x*cos(turn)+z*sin(turn),591*rise+(b*u+d*v)*emerge,z*cos(turn)-x*sin(turn),
            gold,5+2*cos(i*3+t*1.4),i%2?8:7);
        }
      }
    }
  }
  function bouquet(age,t){
    topper(age,t);
    for(const {a,r,y,phase,delay,type} of stems){
      const growth=smooth((age-.14-delay*.28)/(delay+.65));
      if(!growth) continue;
      const breath=.43*Math.pow(.5+.5*cos(t*.93+phase),5)*smooth((age-5)/2);
      const bloom=clamp((age-1.21-delay*1.36)/1.13)-breath;
      const angle=a+.036*sin(t*.91+phase), dx=sin(angle),dz=cos(angle);
      const height=y+5.2*cos(phase+t*1.21);
      const fir=type==='fir', berries=type==='holly', spray=type==='spray'||type==='stars';
      function path(u) {
        const v=r*u*(.51+.49*u)+14*sin(phase)*sin(u*PI);
        return [dx*v,41+(height-41)*u+sin(u*PI)*(fir?18:24),dz*v];
      }
      const steps=Math.ceil(growth*hypot(r,height)/2.9);
      for(let i=0;i<=steps;i++){
        const u=growth*i/steps, [x,b,z]=path(u);
        dot(x,b,z,pine,2+2*u,dx>.24?12:dx<-.24?14:13);
        if(!spray)dot(x+2,b,z+1,pine,1+u*2,13);
      }
      for(let i=0;i<(fir?16:6);i++){
        const u=fir ? .37+i*.041 : .16+i*.128;
        if(growth<u) break;
        const [x,b,z]=path(u), sign=i%2?1:-1;
        const amount=clamp((growth-u)*8);
        const L=(fir?41*(1.4-u):48+(i%3)*12)*amount;
        if(L<1)continue;
        const branch=spray && i>2;
        const spread=angle+sign*(1.22+.26*sin(phase+i));
        const sx=sin(spread),sz=cos(spread);
        for(let j=0;j<=L;j+=2.3){
          const f=j/L;
          const width=(branch?0:fir?3:11)*sin(f*PI);
          for(let v=-width;v<=width;v+=2.65) {
            const ridge=abs(v)<1.5;
            const lift=f*(fir?24:43)+sin(PI*f)*12+v*.3;
            dot(x+sx*j+sz*v,b+lift,z+sz*j-sx*v,pine,
              (ridge?3:1)+f*2+(i%2)*.7, ridge?(sx>0?12:14):6);
          }
        }
        if(branch && growth>u+.05){
          const sparkle=type==='stars';
          for(let j=0;j<8;j++) {
            const d=j*2.4;
            dot(x+sx*L+cos(d)*9,b+47+sin(d)*9,z+sz*L+cos(i+d)*6,sparkle?gold:pearl,
              5+2*sin(t*2+j+phase),j%2?11:5);
          }
        }
        if(berries&&i>=3){
          for(let j=0;j<52;j++){
            const f=1-j/26, size=12*Math.sqrt(1-f*f);
            dot(x+cos(j*2.4)*size,b+f*12+9,z+sin(j*2.4)*size,red,3+f*3+sin(j*2.4),8);
          }
        }
      }
      if(blossoms[type] && bloom>0)flower(...path(growth),angle,type,bloom,phase,t);
    }
  }


  const flakes=Array.from({length:360},()=>[random(),random(),random()*tau,9+random()*24]);
  const sparks=Array.from({length:96},()=>[random()*tau,random(),random(),random()]);
  const lights=['#ff545e','#ffcb57','#5ae2bb','#fff1ac','#ff7451'];
  function setup(c){
    c.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);
    c.font='bold 13px "Courier New", monospace';
    c.textAlign='center'; c.textBaseline='middle';
  }
  function inkAt(c,ch,x,y,color,alpha=1){
    c.globalAlpha=clamp(alpha); c.fillStyle=color;
    c.fillText(ch,x,y); c.globalAlpha=1;
  }
  function glyph(ch,x,y,color,alpha) { inkAt(ctx,ch,x,y,color,alpha); }

  function landscape(){
    const bg=document.createElement('canvas');
    bg.width=canvas.width; bg.height=canvas.height;
    const c=bg.getContext('2d'); setup(c);
    c.fillStyle='#000'; c.fillRect(-W/2,-H/2,W,H);
    seed=1227;
    function tree(x,base,size,glow){
      c.save(); c.translate(x,base); c.scale(size,size);
      for(let i=0;i<7;i++){
        const peak=-329+i*39,r=30+i*13;
        for(let y=0;y<80+i*5;y+=7){
          const edge=r*(y/(80+i*5))**1.15;
          for(let u=-edge;u<=edge;u+=5.6){
            const snow=abs(u)>edge-7&&random()>.32;
            const col=snow? '#a8ddd9': ['#095048','#187554','#206658'][floor(random()*3)];
            inkAt(c,snow?'*':'+x/^\\'[floor(random()*5)],u,peak+y+7*sin(u*.075),col,glow*(.46+.5*random()));
          }
        }
        if(glow>.5)for(let j=0;j<3+i;j++){
          const u=(j/(2+i)-.5)*r*1.3;
          inkAt(c,'o',u,peak+58+10*cos(u*.05),lights[(i+j)%5],glow*.98);
        }
      }
      if(glow>.5) inkAt(c,'*',0,-335,'#ffe3a1');
      c.restore();
    }
    const space=W/2-300;
    for(const side of [-1,1]){
      const h=H/2;
      for(let x=0;x<space;x+=71) tree(side*(W/2-x),h-6,.28+random()*.29,.35);
      tree(side*(W/2-space*.52),h-15,.61,.62);
      tree(side*(W/2-space*.18),h+16,min(1.19,.82+space*.0007),.94);
      for(let j=0;j<540;j++){
        const x=random()*(space+125);
        inkAt(c,j%4?'.':'-',side*(W/2-x),h-((1-x/(space+125))*(random()*44+6)),'#abdeec',random()*.62);
      }
    }
    return bg;
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    dpr=min(devicePixelRatio||1,2.5,3000/max(w,h));
    canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
    unit=min(w/800,h/940);
    W=w/unit; H=h/unit; scale=unit*dpr;
    cols=2*Math.ceil(W/cellW/2); rows=2*Math.ceil(H/cellH/2);
    depth=new Float32Array(cols*rows);
    ink=new Uint16Array(cols*rows);
    occupied=new Uint32Array(cols*rows);
    setup(ctx);
    backdrop=landscape();
    draw();
  }
  function star(x,y,level,color='#ffda8b'){
    if(level<.04) return;
    glyph('+',x,y,color,level);
    for(const sign of [-1,1]){
      glyph('-',x+8*sign,y,color,level*.57);
      glyph('|',x,y+10*sign,color,level*.77);
    }
  }
  function sky(t){
    ctx.drawImage(backdrop,-W/2,-H/2,W,H);
    for(let i=0;i<min(flakes.length,W*H/5200);i++){
      const [u,v,p,s]=flakes[i];
      const x=(u-.5)*W+sin(p+t*.49)*16;
      const y=((v*H+t*s)%H)-H/2;
      const l=.48+.34*sin(p+t*1.63);
      if(i%19===0) star(x,y,l);
      else glyph(i%8===0?'*':'.',x,y,i%3?'#c4e3fc':'#ffdb94',l);
    }
  }
  function fireworks(age){
    for(let i=0;i<3;i++){
      const t=(age+i*2.4)%7.2;
      if(t>2.8) continue;
      const cycle=floor((age+i*2.4)/7.2);
      const cx=((cycle+i)%2?1:-1)*min(W*.365,635),cy=-H*(.14+.097*i);
      const palette=[gold,pink,ice,coral][(cycle+i)%4];
      for(let j=0;j<60;j++){
        const [a,b,r,p]=sparks[j];
        const f=t-.22*r; if(f<=0)continue;
        const radius=(1-exp(-f*2.36))*(87+b*99);
        const x=cx+cos(a)*radius,y=cy+sin(a)*radius+32*f*f;
        const brightness=(1-smooth((f-1)/1.65))*(.75+.24*sin(15*f+p*6));
        glyph(j%3?'+':'*',x,y,inks[palette][4+j%4],brightness);
        glyph('.',x-13*cos(a),y-13*sin(a)-8,inks[palette][4],brightness*.7);
        glyph('.',x-26*cos(a),y-26*sin(a)-14,inks[palette][3],brightness*.5);
      }
    }
  }
  function glitter(t){
    if(t>2.6)return;
    for(const [a,s,r,p] of sparks){
      const u=t-r*.38;if(u<0)continue;
      const x=cos(a)*u*(115+248*s);
      const y=-87+sin(a)*u*217-u*(140+180*r)+u*u*201;
      glyph(p>.6?'*':'+',x,y,inks[p>.24?gold:pink][6],1-smooth((u-.7)/1.45));
    }
  }

  function flight(t){
    const k=min(1.33,W/826);
    const x=(t-release)*(W/2+462*k)/(release-.18);
    const y=-H*.245+max(0,1100-H)*.35+17*sin((t-release)*2.24);
    if(x>W/2+366*k) return;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(k,k);
    for(let i=0;i<64;i++){
      const u=(i/64+t*.36)%1;
      glyph(i%5?'.':'*',-85-310*u,25+sin(i*4.6+t)*u*69,'#ffda7c',1-u);
    }
    art.sleigh(ctx,-95,-83);
    for(let i=0;i<2;i++){
      const dx=139+i*175,dy=-82-i*29+7*sin(t*5+i);
      for(let j=0;j<25;j++){
        const u=j/25;
        glyph('.',mix(i?dx-92:51,dx+80,u),mix(i?dy+79:-27,dy+56,u)+22*sin(u*PI),'#ffd56c');
      }
      art.deer(ctx,dx,dy);
      art.legs[(floor(t*3.8)+i)%2](ctx,dx,dy+98);
      if(i)glyph('*',dx+127,dy+46,'#ff6e71',.64+.34*sin(8*t));
    }
    ctx.restore();
  }


  function openGift(){
    if(clock<landed || openedAt!==null)return;
    clearTimeout(openTimer);
    openTimer=null;
    openedAt=clock;
    canvas.setAttribute('aria-label','Hediye kutusundan bir çiçek buketi çıkıyor.');
    play();
  }

  function draw(){
    const still=reduced.matches;
    const t=clock, open=openedAt!==null;
    const age=open?t-openedAt:0;
    sky(t);
    if(!still && t<11)flight(t);
    if(t<release)return;
    if(open && !still){
      glitter(age);
      if(age>2.25)fireworks(age-2.25);
    }
    const drop=clamp((t-release)/(landed-release));
    const p=smooth(age/1.59);
    const boxZoom=clamp(H/940,1,1.27);
    const settle=max(0,t-landed);
    const bounce=still?0:abs(sin(8*settle))*66*exp(-4.9*settle);
    const hover=still?0:sin(t*1.65)*6;
    const targetY=mix(9+hover,2+hover*.38,p);
    const x=42*sin(drop*PI);
    const y=mix(-H*.245+max(0,1100-H)*.35+38,targetY,drop**2)-bounce;
    const size=mix(.072,boxZoom,smooth(drop));
    const zoom=mix(size,min(1.12,H/1025),p);
    const yawNow=yaw+(1-drop)*4.5;
    camera(x,y,zoom,p*243,yawNow,pitch-.13*p);
    if(drop===1 && !still && !open){
      for(let i=0;i<12;i++){
        const a=t*.24+i*tau/12;
        star(cos(a)*295*boxZoom,214*sin(a)*boxZoom-6,.48+.48*sin(3*a+t*2));
      }
    }
    parcel(mix(1,.47,p),age,t);
    if(open){
      bouquet(age,t);
      // Sweeping pinpoints curl up around the flowers, disappearing behind leaves.
      if(!still && age>1.6){
        for(let j=0;j<58;j++){
          const f=(age*.12+j/58)%1;
          const a=f*12+t*.79;
          const r=90+245*sin(PI*f);
          const y=f*522+55+15*sin(j*47);
          if(y>150*(age-1.6))continue;
          const light=sin(t*2+j*6.8);
          dot(r*sin(a),y,r*cos(a),gold,4+light*3,light>.56?5:1);
        }
      }
    }
    print();
    // Start the two seconds on the first landed frame, even with reduced motion.
    if(!open && drop===1 && openTimer===null){
      document.body.classList.add('ready');
      canvas.setAttribute('aria-label','Hediye iki saniye içinde açılacak. Hemen açmak için dokun veya Enter tuşuna bas.');
      openTimer=setTimeout(openGift,2000);
    }
  }

  function tick(now){
    if(last!==undefined && now-last<30){frame=requestAnimationFrame(tick);return;}
    const dt=last===undefined?0:min((now-last)/1000,.095);
    last=now;
    clock+=dt;
    if(reduced.matches){
      clock=openedAt===null?landed:openedAt+7;
    }else if(!drag){
      const auto=smooth((clock-lastDrag-1.1)/1.75);
      const speed=openedAt===null ? .13 : .17;
      yaw+=(spin+speed*auto*smooth((clock-landed)/.85))*dt;
      pitch=clamp(pitch+tilt*dt+(.32-pitch)*auto*dt*.9,.05,.77);
      spin*=exp(-4*dt);
      tilt*=exp(-5*dt);
    }
    draw();
    if(!reduced.matches)frame=requestAnimationFrame(tick);
  }
  function play(){
    cancelAnimationFrame(frame);
    last=undefined;
    if(!document.hidden)frame=requestAnimationFrame(tick);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(clock<landed || !e.isPrimary || e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    spin=tilt=0;
    drag={x:e.clientX,y:e.clientY,yaw,pitch,time:e.timeStamp,moved:false,id:e.pointerId};
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&hypot(dx,dy)<6)return;
    drag.moved=true;
    const sensitivity=PI/clamp(386*unit,185,480);
    const a=drag.yaw+dx*sensitivity;
    const b=clamp(drag.pitch-dy*sensitivity*.52,.05,.77);
    const dt=max(.016,(e.timeStamp-drag.time)/1000);
    spin=clamp((a-yaw)/dt,-3,3);
    tilt=clamp((b-pitch)/dt,-.7,.7);
    yaw=a; pitch=b; drag.time=e.timeStamp;
    if(reduced.matches)draw();
  });
  function endDrag(e){
    if(!drag||e.pointerId!==drag.id)return;
    const x=(e.clientX-canvas.clientWidth/2)/unit;
    const y=(e.clientY-canvas.clientHeight/2)/unit;
    const hit=abs(x)<228*cam.zoom && y>-265*cam.zoom && y<215*cam.zoom;
    if(e.type==='pointerup'&&!drag.moved&&hit&&openedAt===null)openGift();
    if(e.timeStamp-drag.time>110)spin=tilt=0;
    lastDrag=clock;
    drag=null;
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,endDrag);
  canvas.addEventListener('wheel',e=>{
    if(clock<landed||e.ctrlKey||drag)return;
    e.preventDefault();
    const delta=abs(e.deltaX)>abs(e.deltaY)?e.deltaX:e.deltaY;
    yaw+=clamp(delta*(e.deltaMode===0 ? .003 : .085),-.42,.42);
    lastDrag=clock;
    spin=0;
    if(reduced.matches)draw();
  },{passive:false});
  window.addEventListener('keydown',e=>{
    if(clock<landed||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      yaw+=e.key==='ArrowLeft'?-.22:.22;
      lastDrag=clock;spin=0;e.preventDefault();
      if(reduced.matches) draw();
    }else if(e.key==='Enter' && !e.repeat){
      if(openedAt===null)openGift();
      else if(clock-openedAt>=4.93){
        openedAt=null; clock=0; yaw=-.56; pitch=.32; spin=tilt=0; lastDrag=-9;
        document.body.classList.remove('ready');
        canvas.setAttribute('aria-label','Karlı bir gecede Noel Baba bir hediye getiriyor.');
        play();
      }
    }
  });
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',play);
  reduced.addEventListener('change',play);
  resize();
  play();
})();
