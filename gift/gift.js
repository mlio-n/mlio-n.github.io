(() => {
  const canvas = document.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const button = document.querySelector('button');
  const label = button.querySelector('span');
  const status = document.querySelector('[role=status]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const bouquet = art.bouquet();
  const clamp = n => Math.max(0, Math.min(n, 1));
  const smooth = n => clamp(n) ** 2 * (3 - 2 * clamp(n));
  const mix = (a,b,t) => a + (b-a)*t;
  const tau = 2*Math.PI;
  const ready = 4.15;
  let width, height, unit, giftSize, root, stemScale;
  let time = 0, openedAt = null, lastFrame, frame;
  let keyboard = false;

  const snow = Array.from({length:240}, () => ({
    x:Math.random(), y:Math.random(), phase:Math.random()*tau, speed:5+Math.random()*17
  }));
  const sparks = Array.from({length:85}, () => ({
    direction:Math.random()*tau, speed:90+Math.random()*270, delay:Math.random()*.28
  }));

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2.5);
    const {clientWidth:w, clientHeight:h} = canvas;
    canvas.width = Math.round(w*ratio);
    canvas.height = Math.round(h*ratio);
    unit = Math.min(w/800, h/900);
    width = w/unit;
    height = h/unit;
    stemScale = Math.min(1.23, height/900);
    root = 265*stemScale;
    giftSize = Math.min(1.55, height/900);
    ctx.setTransform(unit*ratio,0,0,unit*ratio,canvas.width/2,canvas.height/2);
    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    positionButton();
    draw();
  }

  function positionButton() {
    const opened = openedAt !== null;
    const top = opened ? root - 16 : -125*giftSize;
    const bottom = opened ? root + 155*stemScale : 184*giftSize;
    button.style.top = (height/2+top)*unit+'px';
    button.style.width = Math.max(192, (opened?220:280*giftSize)*unit)+'px';
    button.style.height = (bottom-top)*unit+'px';
  }

  function glyph(char,x,y,color,alpha=1) {
    ctx.globalAlpha = clamp(alpha);
    ctx.fillStyle = color;
    ctx.fillText(char,x,y);
    ctx.globalAlpha = 1;
  }

  function star(x,y,brightness) {
    glyph('+',x,y,'#fff5bb',brightness);
    for(const sign of [-1,1]) {
      glyph('.',x+sign*8,y-3,'#ffcc82',brightness*.85);
      glyph('|',x,y+sign*9,'#ffdc92',brightness*.55);
    }
  }

  function sky(t) {
    const count = Math.min(snow.length, Math.floor(width*height/7500));
    const caption = openedAt === null ? 184*giftSize : root+155*stemScale;
    for(let i=0;i<count;i++) {
      const flake = snow[i];
      const x = (flake.x-.5)*width + 8*Math.sin(flake.phase+t*.4);
      const y = (flake.y*height + t*flake.speed) % height - height/2;
      const nearText = Math.abs(x)*unit < 150 && Math.abs((y-caption)*unit+15)<25;
      const shine = (.57+.38*Math.sin(flake.phase+t*1.4))*(nearText ? .1 : 1);
      if(i%15===0) star(x,y,shine);
      else glyph(i%8===0?'*':'.',x,y,i%3?'#b1d9ec':'#ffd098',shine*.82);
    }
  }

  // The sleigh passes across the upper part of the sky. Release the
  // package when the middle of the sleigh crosses the viewer.
  const release = 2.25;
  function flight(t) {
    const leg = Math.floor(t*5)%2;
    const scale = Math.min(1.12, width/845);
    const x = (t-release)*(width/2+479*scale)/(release-.22);
    const y = -height*.29 + Math.sin((t-release)*4)*13;
    if(x > width/2 + 410*scale) return;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    for(let i=0;i<48;i++) {
      const u = (i/48 + t*.85)%1;
      glyph(i%5 ? '.' : '*',-95-260*u,33+Math.sin(i*6.8+t)*u*68,'#ffcc77',1-u);
    }
    art.sleigh(ctx,-95,-83);
    for(let i=0;i<2;i++) {
      const dx = 139+i*175;
      const dy = -82-i*29+8*Math.sin(t*8+i);
      for(let j=0;j<23;j++) {
        const u = j/23;
        glyph('.',mix(i ? dx-92 : 51,dx+80,u),mix(i?dy+79:-27,dy+56,u)+20*Math.sin(u*Math.PI),'#ffcd76');
      }
      art.deer(ctx,dx,dy);
      art.legs[(leg+i)%2](ctx,dx,dy+98);
      if(i) glyph('*',dx+127,dy+46,'#ff6e71',.6+.4*Math.sin(8*t));
    }
    ctx.restore();
  }

  function burst(age, x, y, strength) {
    for(let i=0;i<sparks.length;i++) {
      const {direction,speed,delay} = sparks[i];
      const t = age-delay;
      if(t<0 || t>1.65) continue;
      const distance = speed*strength*t;
      glyph('+.*o'[i%4],x+Math.cos(direction)*distance,
        y+Math.sin(direction)*distance*.65-t*strength*260+180*t*t,
        ['#ffc969','#ff6f93','#ffefc5','#c5abff'][i%4],1-t/1.65);
    }
  }

  function delivery(t) {
    if(t<release) return;
    const u = clamp((t-release)/1.34);
    const bounce = Math.max(0,t-release-1.34);
    const lift = 54*Math.abs(Math.sin(10*bounce))*Math.exp(-5*bounce);
    const idle = reduced.matches ? 0 : smooth((t-ready)*2)*Math.sin(t*2.3);
    const x = 38*Math.sin(Math.PI*u);
    const y = mix(-height*.29+36,-33*giftSize,u*u)-lift+idle*6;
    const size = mix(.12,giftSize,u*u);
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(.42*Math.sin(t*5)*Math.sin(u*Math.PI)+idle*.018);
    ctx.scale(size,size);
    art.present(ctx);
    art.lid(ctx);
    ctx.restore();
    if(u===1) {
      if(!reduced.matches) burst(bounce,0,y+115*size,.55);
      for(let i=0;i<7;i++) {
        const a = tau*i/7+t*.18;
        star(Math.cos(a)*180*size,Math.sin(a)*155*size-18,.52+.48*Math.sin(t*2+i*2));
      }
    }
  }

  function opening(t) {
    const move = smooth((t-.12)/1.1);
    const y = mix(-33*giftSize,root,move);
    const scale = mix(giftSize,.61,move);
    if(!reduced.matches && t<2) burst(t,0,y,1.26);
    ctx.save();
    ctx.translate(0,y+8);
    ctx.scale(1,stemScale);
    bouquet(ctx,Math.max(0,t-.32));
    ctx.restore();
    ctx.save();
    ctx.translate(0,y);
    ctx.scale(scale,scale);
    art.present(ctx);
    ctx.restore();
    if(t<1.2) {
      ctx.save();
      ctx.translate(t*t*490,-33*giftSize-460*t+565*t*t);
      ctx.rotate(t*3.8);
      ctx.scale(giftSize,giftSize);
      ctx.globalAlpha = 1-smooth((t-.68)/.52);
      art.lid(ctx);
      ctx.restore();
    }
    for(let i=0;i<18;i++) {
      const a = i*tau/18;
      star(365*Math.cos(a),root+(-320+335*Math.sin(a))*stemScale,smooth(t-2.1)*clamp(Math.sin(t*1.5+i*9)));
    }
  }

  function showButton(opened) {
    if(!button.hidden) return;
    label.textContent = opened ? 'Mutlu yıllar!' : '[ hediyeni aç ]';
    button.classList.toggle('opened',opened);
    button.setAttribute('aria-label',opened ? 'Mutlu yıllar! Yeniden oynat' : 'Hediyeni aç');
    button.title = opened ? 'Yeniden oynat' : '';
    positionButton();
    button.hidden = false;
    if(keyboard) button.focus({preventScroll:true});
    status.textContent = opened ? 'Hediyenden rengârenk bir çiçek buketi çıktı. Mutlu yıllar!' : 'Bir hediye geldi. Hediyeni aç.';
  }

  function draw() {
    ctx.clearRect(-width/2-1,-height/2-1,width+2,height+2);
    if(reduced.matches) time = (openedAt ?? 0) + 6;
    sky(time);
    if(openedAt===null) {
      if(time<ready) flight(time);
      delivery(time);
      if(time>=ready) showButton(false);
    } else {
      const age = time-openedAt;
      opening(age);
      if(age>=4.35) showButton(true);
    }
  }

  function tick(now) {
    if(lastFrame!==undefined && now-lastFrame < 30) {
      frame = requestAnimationFrame(tick);
      return;
    }
    if(lastFrame!==undefined) time += Math.min(.09,(now-lastFrame)/1000);
    lastFrame = now;
    draw();
    if(!reduced.matches) frame = requestAnimationFrame(tick);
  }
  function play() {
    cancelAnimationFrame(frame);
    lastFrame = undefined;
    if(!document.hidden) frame = requestAnimationFrame(tick);
  }
  button.addEventListener('click', event => {
    keyboard = event.detail === 0;
    button.hidden = true;
    if(openedAt===null) {
      openedAt = time;
    } else {
      time = 0;
      openedAt = null;
    }
    play();
  });
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',play);
  reduced.addEventListener('change',play);
  resize();
  play();
})();
