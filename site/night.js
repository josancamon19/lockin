// A low-resolution night sky and pine valley. Repaint only when the layout changes.
(() => {
  const canvas = document.getElementById('night');
  const ctx = canvas.getContext('2d', {alpha:false});
  const windowBox = document.querySelector('.devices');
  let last = '';
  function paint() {
    const width = document.body.clientWidth;
    const height = windowBox.offsetTop + windowBox.offsetHeight + 165;
    canvas.style.height = height + 'px';
    const pixel = Math.max(2, Math.round(width / 550));
    const w = Math.ceil(width / pixel);
    const h = Math.ceil(height / pixel);
    const mobile = width < 965;
    const horizon = Math.round((windowBox.offsetTop + (mobile ? Math.min(55, windowBox.offsetHeight * .24) : windowBox.offsetHeight * .55)) / pixel);
    const key = [w, h, horizon].join('-');
    if (last === key) return;
    last = key;
    canvas.width = w;
    canvas.height = h;
    let seed = 176;
    function random() {
      seed = Math.imul(seed,1664525) + 1013904223 >>> 0;
      return seed / 4294967296;
    }
    const int = n => Math.floor(n * random());
    function rect(x, y, dx, dy, color) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(dx),Math.ceil(dy));
    }
    function fade(top, bottom, colors) {
      const gradient = ctx.createLinearGradient(0, top, 0, bottom);
      colors.forEach(([at, color]) => gradient.addColorStop(at, color));
      rect(0, top, w, bottom - top, gradient);
    }
    const moonX = Math.round(w * (mobile ? .92 : .86));
    const switcher = document.querySelector('.switcher');
    const moonY = Math.round((mobile ? switcher.offsetTop - 7 : windowBox.offsetTop * .60) / pixel);
    const radius = width < 430 ? 6 : mobile ? 8 : 11;
    const land = mobile ? 56 : Math.min(132, Math.round(horizon * .51));
    fade(0,horizon,[
      [0,'#09091a'], [.34,'#100f29'], [.54,'#1d1743'], [.70, mobile ? '#251b48' : '#392564'],
      [.85,'#684595'], [.95,'#b567a5'], [1,'#ffad9f']
    ]);
    for (let i=0; i<w*h/197; i++) {
      const x=int(w), y=int(horizon*.88);
      const edge = Math.abs(x/w-.5);
      if (y*pixel < 72) continue;
      if (edge < (mobile ? .395 : .30) && y*pixel < switcher.offsetTop) continue;
      if (Math.hypot(x-moonX,y-moonY) < radius * 1.5) continue;
      if (mobile && y*pixel < switcher.offsetTop && x > .085*w && x < .915*w) continue;
      const color = ['#565288','#504576','#423966','#6f679e','#aaa1de','#d1c3fa'][int(6)];
      rect(x, y, 1, 1, color);
      if (edge > .3 && random() < .055) {
        rect(x-1, y, 3, 1, '#9386d1');
        rect(x, y-2, 1, 5, '#9386d1');
        rect(x, y-1, 1, 3, '#ede2ff');
      }
    }
    function streak(x,y,size) {
      for (let i=0; i<size; i++) {
        ctx.globalAlpha = (1-i/size)**1.5;
        rect(x+i, y-Math.floor(i/2.4), 1, 1, '#b2a3ff');
      }
      ctx.globalAlpha=1;
      rect(x,y,1,1,'#ffe8f5');
    }
    streak((mobile ? .07 : .115)*w,moonY*.94,mobile?13:27);
    if (!mobile) streak(.79*w,moonY*.52,13);
    const light=ctx.createRadialGradient(moonX,moonY,0,moonX,moonY,radius*4);
    light.addColorStop(0,'#ffacf04d');
    light.addColorStop(1,'#b076ed00');
    rect(moonX-4*radius,moonY-4*radius,8*radius,8*radius,light);
    for(let y=-radius; y<=radius; y++) {
      for(let x=-radius; x<=radius; x++) {
        if(x*x+y*y <= radius*radius && (x-radius*.4)**2+(y+radius*.35)**2 > (radius*.94)**2) {
          rect(moonX+x,moonY+y,1,1,y>radius*.66?'#e9b3e9':'#ffe2ed');
        }
      }
    }
    // Small, stepped horizontal wisps behind the ridges.
    for (let i=0; i<60; i++) {
      const x=int(w), y=horizon-land+int(land*.64);
      if (mobile && x>w*.12 && x<w*.83) continue;
      const length=6+int(32);
      rect(x,y,length,1,'#f5a3e01a');
      for (let j=0; j<5; j++) rect(x+int(length)-4,y-int(4),2+int(length*.5),1,'#e191d119');
    }
    function pine(x, y, size, shade) {
      const start = y-size;
      rect(x,start,1,size,shade);
      for (let i=2; i<size*.94; i++) {
        const extent = Math.floor((i % Math.max(2,Math.floor(size/6)) + i*.63)*.34);
        rect(x-extent,start+i,2*extent+1,1,shade);
        if (i>5) rect(x-extent+int(2*extent+1), start+i+1, 1, 1, shade);
      }
    }
    // Fractal displacement keeps neighbouring peaks connected across screen sizes.
    function ridge(points, roughness, shade, highlight, trees) {
      const heights = [];
      function trace(x0,y0,x1,y1,amp) {
        if(x1-x0<=1) { heights[x0]=Math.round(y0); return; }
        const split=Math.floor((x0+x1)/2);
        const center=(y0+y1)*.5 + (random()-.5)*amp;
        trace(x0,y0,split,center,amp*.6);
        trace(split,center,x1,y1,amp*.6);
      }
      for(let i=1;i<points.length;i++) {
        const [a,ay]=points[i-1], [b,by]=points[i];
        trace(Math.round(a*w),horizon-ay*land,Math.round(b*w),horizon-by*land,roughness*land);
      }
      for (let x=0; x<w; x++) {
        const y=heights[x];
        rect(x,y,1,horizon-y+1,shade);
        const slope=x<w/2?heights[x+2]-y:heights[x-2]-y;
        if (slope>0) rect(x,y,1,1+Math.round(1.5*slope+random()),highlight);
        if (trees && random()<.35) pine(x,y+1,2+int(trees),shade);
      }
    }
    ridge([[0,.63],[.06,.86],[.13,.57],[.18,.72],[.35,.33],[.5,.24],[.72,.35],[.81,.67],[.89,.5],[.96,.84],[1,.6]],.18,'#493277','#82579c',0);
    ridge([[0,.62],[.055,.51],[.092,.58],[.155,.31],[.26,.44],[.52,.09],[.75,.33],[.83,.24],[.93,.51],[1,.47]],.15,'#30235c','#5b438a',0);
    ridge([[0,.43],[.085,.27],[.15,.30],[.23,.12],[.5,.04],[.68,.11],[.81,.14],[.92,.31],[1,.4]],.07,'#201b48','#342760',5);
    fade(horizon,h,[[0,'#7552a4'],[.15,'#372d69'],[.55,'#161430'],[1,'#09091a']]);
    for (let i=0; i<w*1.7; i++) {
      const y=horizon+int((h-horizon)*.67);
      const x=int(w);
      const reflected = Math.abs(x-moonX)<(y-horizon)*random()*.8;
      rect(x,y,1+int(14),1,reflected?'#faa5d865':random()<.5?'#ac87e728':'#120d3738');
    }
    // Pine-covered near banks frame the terminal and sink into the page footer.
    for (const side of [0,1]) {
      for (let i=0;i<w*.37;i++) {
        const x=side?w-i-1:i;
        const depth=i/(w*.37);
        const y=horizon+Math.round(land*(depth*.42-.08)+3*Math.sin(i/9));
        rect(x,y,1,h-y,'#100f27');
        if (random()<.37) pine(x,y+3,Math.round(4+(1-depth)*(8+int(18))),'#100f27');
      }
      for (let i=0;i<w*.28;i++) {
        const x=side?w-i-1:i;
        const depth=i/(w*.28);
        const y=horizon+Math.round(land*(.08+depth*.55)+3*Math.sin(i/11));
        rect(x,y,1,h-y,'#09091a');
        if (random()<.18) pine(x,y+3,Math.round(6+(1-depth)*(23+int(42))),'#09091a');
      }
    }
    fade(horizon,h,[[0,'#09091a00'],[.28,'#09091a73'],[.60,'#09091af2'],[1,'#09091a']]);
  }
  new ResizeObserver(paint).observe(document.body);
  new ResizeObserver(paint).observe(windowBox);
  paint();
})();
