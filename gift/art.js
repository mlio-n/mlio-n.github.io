// All marks in the scene, including the shaded areas, are printed characters.
const art = (() => {
  const font = 'bold 9px "Courier New", monospace';
  function surface(w, h, density = 2) {
    const c = document.createElement('canvas');
    c.width = w * density;
    c.height = h * density;
    const ctx = c.getContext('2d');
    ctx.scale(density, density);
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    return ctx;
  }

  // Each key is a stitch with its own character and thread colour.
  const key = {
    r: ['#','#d8254b'], R: ['@','#ff4055'], p: ['%','#ff8990'], d: ['+','#862346'],
    g: ['#','#ffba39'], G: ['@','#ffea84'], y: ['+','#dd791e'], w: ['@','#fff9dd'],
    W: ['*','#ffffff'], s: ['o','#bde1ef'], f: ['#','#ffb181'], b: ['%','#97503a'],
    a: ['#','#e69955'], A: ['@','#ffc780'], k: ['#','#87433d'],
    o: ['o','#ffdb83'], n: ['@','#ff304e'], l: ['=','#ffcc67']
  };

  function stamp(rows, spacing = 5) {
    const width = Math.max(...rows.map(r => r.length)) * spacing;
    const height = rows.length * 7;
    const ctx = surface(width + 4, height + 4, 3);
    rows.forEach((line, i) => {
      [...line].forEach((v, j) => {
        if (!key[v]) return;
        const [letter, color] = key[v];
        ctx.fillStyle = color;
        ctx.fillText(letter, 2 + (j + .5) * spacing, 2 + (i + .5) * 7);
      });
    });
    return (target, x, y) => target.drawImage(ctx.canvas, x - 2, y - 2, width + 4, height + 4);
  }

  const sleigh = stamp([
    '                 rRRR',
    '               rRRRRRRr',
    '             rRRRrrrrRRr',
    '            rrrrWWWWWWWW',
    '           W  sswfffkffa',
    '     G   G    wwwfffaffff',
    '      GgG     wwwwRRwwww',
    '    bbbbbbb  Rrwwwwwwww',
    '   aaaaaabbbRRRrpwwwwwrr     wwG',
    '  aaAAaaabbRRRRrrwwwwRRrrrRwwgg',
    'G aaaaaabbbRRRrrrwwrrr   rrww',
    ' GGbaabbbbbRRRrrrwwrrr          GG',
    '  rGGGGGGGGGGGGGGGGGGGGGGGGGGGGGg',
    '  rrRRRRRRRRRRRRRRRRRRRRRRRRRRrr',
    '   rrRrrrrrrrGrrrrrrGrrrrrrrrrr',
    '    drrrrrrrrrGGGGGGrrrrrrrrrd',
    '      ddddddddddddddddddddd         ooo',
    '         yG             yG         o   G',
    '          yG             yG           G',
    '    lllllllllllllllllllllllllllllllllg'
  ]);
  const deer = stamp([
    '            A    A  A  A',
    '             A a  A A A',
    '             aAAAA AAA',
    '                 aA a',
    '             aa  aaaaA',
    '              aaaaaakaA',
    '                aaaaaaaaan',
    '               baaaAAA',
    '               RRRRg',
    '   W          aaaaaA',
    '    waaaaaaaaaaaaaA',
    '     aaAAaaaaaaaaA',
    '     aaaaaaaabbAA',
    '      bbbbbbbb'
  ]);
  const legs = [
    stamp(['     aa     aa', '   aa        aaaa', ' aab            aa', 'b                b']),
    stamp(['     aa     aa', '      aa   aa', '      a     a', '     b       b'])
  ];

  // The lid and the box are separate so that the bouquet can grow between them.
  function wrap(width, height, lid) {
    const half = (width - 1) / 2;
    return stamp(Array.from({length:height}, (_, i) => {
      let row = '';
      for (let j = -half; j <= half; j++) {
        const edge = Math.abs(j);
        let color = j > half - 4 || i === height - 1 ? 'd' : 'r';
        if (j < 0 && j > -half) color = 'R';
        if (i === 0 || j === 1 - half) color = 'p';
        if (!lid && i > 1 && i < height - 2 && (i + edge) % 9 === 0) color = 'p';
        if (!lid && (i === 0 || i === 1)) color = 'd';
        if (edge <= 4) color = edge === 4 || j === 3 ? 'y' : j < 0 ? 'G' : 'g';
        if (i === 0 && edge < 4) color = 'w';
        row += color;
      }
      return row;
    }));
  }
  const box = wrap(47, 18, false);
  const rim = wrap(51, 5, true);
  const bow = stamp([
    '    GGGGG                     GGGGG',
    '  GGGggggGG                 GGggggGGG',
    ' GGgy   gggGG             GGggg   ygGG',
    ' GGg      gggGG         GGggg      gGG',
    ' ggg        gggGGwwwwwGGggg        ggg',
    '  gggggyyyyyygggGGGGGgggyyyyyyggggggg',
    '   yggggggggGGGGGggggGGGGGgggggggggy',
    '          ggGGGgGggggGgGGGgg',
    '        gGGGgg          ggGGGg',
    '       GGGgg              ggGGG'
  ]);
  function present(ctx) { box(ctx, -117.5, 0); }
  function lid(ctx) {
    rim(ctx, -127.5, -35);
    bow(ctx, -92.5, -91);
  }

  const greens = ['#176954','#36a973','#64ce78','#9ede7b','#d3f990'];
  const rose = ['#b9245f','#fa3b7e','#ff749e','#ffabbd','#ffdeca'];
  const peach = ['#b53455','#f45368','#ff8474','#ffb69a','#ffe1b5'];
  const ivory = ['#917fa1','#d5c4d0','#fff0ce','#fff8e9','#ffffff'];
  const lilac = ['#54369e','#8755d8','#ad83ff','#cfafff','#f3dffe'];
  const blue = ['#284ea7','#466adf','#729dff','#a0d6ff','#daeeff'];
  const sun = ['#bb581d','#eb8c20','#ffb825','#ffe582','#fff6c9'];
  const tau = Math.PI * 2;
  const mix = (a,b,t) => a + (b-a)*t;

  function bouquet() {
    // Positive y points up from the opening of the package. Schedule each
    // character once; later strokes in the drawing cover earlier ones.
    const ctx = surface(800, 700);
    const cells = [];
    const top = new Map();
    let seed = 27;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    let layer = 0;
    function put(x, y, char, color, time) {
      const col = Math.round(x / 4.6), row = Math.round(y / 7);
      const id = col + row * 200;
      cells.push({id, x:400 + col * 4.6, y:685 - row * 7, char, color, time, layer:layer++});
    }

    // Quadratic stems, tapered leaves and small side shoots.
    function stem(x, y, bend, t0, time, x0 = 0, y0 = 0) {
      const point = t => [
        mix(x0,x,t) + 4 * bend * t * (1-t), mix(y0,y,t)
      ];
      const count = Math.ceil(Math.max(Math.abs(x-x0)/4.6, Math.abs(y-y0)/7));
      for (let i = 0; i <= count; i++) {
        const t = i / count, [px, py] = point(t);
        const dx = x-x0 + 4*bend*(1-2*t);
        const char = Math.abs(dx) < (y-y0)*.22 ? '|' : dx < 0 ? '\\' : '/';
        put(px, py, char, greens[i%4 === 0 ? 2 : 1], mix(t0,time,t));
      }
      return point;
    }

    function leaf(x, y, dx, dy, width, time, light) {
      const len = Math.hypot(dx,dy);
      const bend = dx < 0 ? -len*.16 : len*.16;
      for(let t = 0; t < 1; t += 2.6/len) {
        const w = width * Math.sin(Math.PI*t) * (1.25-t*.65);
        for (let k = -w; k <= w; k += 3) {
          const d = k + bend * Math.sin(t*Math.PI);
          const vein = Math.abs(k) < 1.6;
          const shade = vein ? light+1 : (k>0 ? light : light-1);
          put(x+dx*t-d*dy/len, y+dy*t+d*dx/len, vein ? (dx < 0 ? '\\' : '/') : 'x+%#'[Math.floor(rand()*4)],
            greens[shade], time + t*.45);
        }
      }
    }

    function sprig(x, y, start, color) {
      const side = Math.sign(x);
      const point = stem(x,y,-side*26,.15,start);
      for(let i=0; i<8; i++) {
        const t = .62 + .05*i;
        const [a,b] = point(t);
        const dx = (i%2 ? -1 : 1)*(16+rand()*29);
        const dy = 18+rand()*38;
        const at = start*t;
        stem(a+dx,b+dy,dx*.12,at,at+.25,a,b);
        for(let j=0;j<4;j++) {
          put(a+dx+rand()*15-7,b+dy+rand()*15-7,'o*+.'[j],color,at+.25+rand()*.22);
        }
      }
    }

    // Each petal has its own curvature, centre vein, rim and unfolding time.
    function flower(x,y,size,petals,palette,at,angle,tilt,wide) {
      for (let i=0; i<petals; i++) {
        const a = angle + i*tau/petals;
        const len = size*(.83+rand()*.23);
        const curl = (rand()-.5)*len*.27;
        const delay = at + rand()*.22;
        const ca = Math.cos(a), sa = Math.sin(a);
        for (let u=0; u<1; u+=2.25/len) {
          const width = len*wide*Math.pow(Math.sin(Math.PI*u),wide>.3 ? .95 : .55)*.80;
          for(let k=-width; k<=width; k+=2.2) {
            const side = k + curl*u*u;
            const px = x + ca*u*len - sa*side;
            const py = y + (sa*u*len + ca*side)*tilt + u*u*len*.12;
            const rim = k < -width*.68;
            const shade = Math.min(4,Math.floor(u*3 + (rim ? 1.55 : .3) + rand()*.8));
            const char = Math.abs(k)<2 ? '+' : rim ? 'o' : '@%#@'[Math.floor(rand()*4)];
            put(px,py,char,palette[shade],delay+u*.58);
          }
        }
      }
      const heart = Math.max(7,size*.23);
      for(let j=-heart; j<=heart; j+=4) {
        for(let k=-heart;k<=heart;k+=3) {
          if(Math.hypot(j,k)<heart) put(x+j,y+k*tilt,'@o#'[Math.floor(rand()*3)],sun[1+Math.floor(rand()*3)],at+.2);
        }
      }
      if (wide>.3) {
        for(let i=0;i<6;i++) {
          const dx=(rand()-.5)*size*.68, dy=rand()*size*.28+7;
          put(x+dx*.5,y+dy*.5,'/',sun[3],at+.52);
          put(x+dx,y+dy,'*',ivory[4],at+.64);
        }
      }
    }

    sprig(-248,435,2.1,ivory[3]);
    sprig(222,461,2.3,sun[3]);
    sprig(-89,565,2.35,ivory[3]);
    sprig(321,298,2.05,ivory[2]);
    sprig(-308,240,2,rose[3]);
    sprig(83,551,2.55,lilac[3]);

    // Tall spikes of lavender behind the lilies.
    for(const [x,y] of [[-193,550],[276,410],[-298,355],[158,575]]) {
      const point = stem(x,y,-x*.23,0,2.2);
      for(let i=0;i<16;i++) {
        const t = .78 + i*.014;
        const [a,b] = point(t);
        const dx = (i%2 ? 1 : -1)*(21-i*.9);
        for(let k=0;k<6;k++) {
          put(a+dx*k/5,b+k*3,'o#@*o.'[k],lilac[1+Math.floor(rand()*4)],t*2.3+k*.045);
        }
      }
    }

    const flowers = [
      // x, y, radius, petals, colour, time, rotation, tilt, petal width
      [-24,551,89,6,rose,2.4,.02,.91,.32],
      [126,482,71,6,peach,2.55,.31,.81,.34],
      [-148,436,82,6,rose,2.18,.53,.73,.33],
      [-267,389,46,10,sun,2.05,.3,.85,.18],
      [292,380,55,9,blue,2.31,.19,.82,.2],
      [31,381,78,10,ivory,2.72,.12,.85,.18],
      [-245,284,55,8,blue,2.5,.05,.89,.22],
      [183,320,83,6,rose,2.87,.43,.82,.33],
      [-118,290,46,9,ivory,2.95,.12,.92,.19],
      [82,242,44,9,sun,3,.28,.78,.2],
      [-21,205,74,6,peach,3.15,.12,.8,.34],
      [267,214,36,8,lilac,2.7,.16,.84,.2],
      [-224,180,36,8,sun,2.84,.1,.79,.2]
    ];
    for (const [x,y,r,n,p,at] of flowers) {
      const point = stem(x,y,-x*.17+(rand()-.5)*50,0,at-.15);
      for(let i=0;i<5;i++) {
        const f=.13+i*.14, [a,b]=point(f);
        const sign=i%2 ? -1 : 1;
        leaf(a,b,sign*(35+rand()*75),38+rand()*78,8+rand()*13,at*f,1+i%2);
      }
    }
    for(const sign of [-1,1]) {
      for(let i=0;i<6;i++) {
        leaf(sign*12,18+i*25,sign*(100+i*24),119-i*10,12+i*1.2,.44+i*.2,1+i%3);
      }
    }
    for(const args of flowers) flower(...args);
    cells.sort((a,b)=>a.time-b.time);
    let cursor = 0;
    return (target, time) => {
      if (time === 0 && cursor) {
        ctx.clearRect(0,0,800,700);
        top.clear();
        cursor = 0;
      }
      while(cursor < cells.length && cells[cursor].time <= time) {
        const c = cells[cursor++];
        if (top.get(c.id) > c.layer) continue;
        top.set(c.id,c.layer);
        ctx.clearRect(c.x-2.3,c.y-3.5,4.6,7);
        ctx.fillStyle = c.color;
        ctx.fillText(c.char,c.x,c.y);
      }
      target.drawImage(ctx.canvas,-400,-685,800,700);
    };
  }
  return { sleigh, deer, legs, present, lid, bouquet };
})();
