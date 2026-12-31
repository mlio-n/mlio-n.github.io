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

  return { sleigh, deer, legs };
})();
