'use strict';

// An original, orthographic street illustration. Positions describe requested
// behaviours in the illustration's own units, independent of any model run.
(() => {
  const canvas = document.getElementById('instruction-scene');
  const figure = document.getElementById('instruction-illustration');
  const context = canvas.getContext('2d');
  if (!context) return;
  const width = 960, height = 510;
  const origin = -15, stopAt = 1.7, continueTo = 16;
  const lane = -2.15;
  const colors = {stop:'#f5d569', continue:'#9ddbd1'};
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const controls = [...figure.querySelectorAll('[data-cover-command]')];
  let command = 'stop', progress = 1, frame = 0;
  let background;

  function project(x, y, z = 0) {
    return [476 + 15*x + 13*y, 257 - 4.6*x + 8.5*y - 14*z];
  }
  function polygon(points, fill, stroke, lineWidth = 1) {
    context.beginPath();
    for (const [i, p] of points.entries()) {
      const [x,y] = project(...p);
      if (i === 0) context.moveTo(x,y);
      else context.lineTo(x,y);
    }
    context.closePath();
    if (fill) { context.fillStyle = fill; context.fill(); }
    if (stroke) { context.strokeStyle = stroke; context.lineWidth = lineWidth; context.stroke(); }
  }
  function line(a, b, color, lineWidth = 1, dash = []) {
    const start = project(...a), end = project(...b);
    context.beginPath();
    context.moveTo(...start); context.lineTo(...end);
    context.lineWidth = lineWidth; context.strokeStyle = color;
    context.setLineDash(dash); context.stroke(); context.setLineDash([]);
  }
  function surface(x1, y1, x2, y2, z, fill, edge) {
    polygon([[x1,y1,z],[x2,y1,z],[x2,y2,z],[x1,y2,z]],fill,edge);
  }
  function block(x, y, w, d, base, top, roof, front, side) {
    const l=x-w/2, r=x+w/2, a=y-d/2, b=y+d/2;
    polygon([[l,a,base],[l,b,base],[l,b,top],[l,a,top]],side);
    polygon([[l,b,base],[r,b,base],[r,b,top],[l,b,top]],front);
    surface(l,a,r,b,top,roof);
  }
  function tree(x,y,size) {
    const [sx,sy] = project(x+.6,y+.4,.27);
    context.fillStyle = '#465953'; context.beginPath();
    context.ellipse(sx,sy,18*size,5*size,-.16,0,Math.PI*2); context.fill();
    block(x,y,.24,.24,.27,1.85*size,'#b4aa8b','#958e75','#777964');
    const [cx,cy] = project(x,y,2.30*size);
    const radius = 19*size;
    const crown = context.createLinearGradient(cx-radius,cy-radius,cx+radius*.8,cy+radius);
    crown.addColorStop(0,'#bac6a1'); crown.addColorStop(.56,'#849f81'); crown.addColorStop(1,'#577466');
    context.fillStyle=crown;
    // Overlapping clusters share a single light direction. Vary their outline
    // by planting position so the canopy reads as foliage at small sizes.
    const tilt = Math.sin(x*2.1)*.3;
    for (const [dx,dy,r] of [[0,.21,.79],[-.39,.04,.60],[.41,.06,.60],[-.16,-.39,.69],[.26,-.34,.56]]) {
      const ox=dx*Math.cos(tilt)-dy*Math.sin(tilt), oy=dy*Math.cos(tilt)+dx*Math.sin(tilt);
      context.beginPath();
      context.ellipse(cx+ox*radius,cy+oy*radius,radius*r,radius*r*1.04,0,0,2*Math.PI);
      context.fill();
    }
    context.lineWidth=.9;
    for (const [dx,dy,r] of [[-.26,-.25,.41],[.23,.05,.37],[.03,.38,.3]]) {
      context.beginPath(); context.strokeStyle='#d9dbb33d';
      context.ellipse(cx+dx*radius,cy+dy*radius,r*radius,r*radius*.86,tilt,3.2,4.9); context.stroke();
    }
  }
  function pavilion() {
    const x=-1.9,y=-9.3,w=4.8,d=1.65;
    block(x,y,w+.65,d+.67,.25,.34,'#a6afa1','#8e988a','#737e74');
    block(x,y+.2,3.6,.47,.45,.79,'#c6ab7f','#897453','#665d51');
    for(const dx of [-w/2,w/2]) {
      for(const dy of [-d/2,d/2]) line([x+dx,y+dy,.3],[x+dx,y+dy,2.6],'#c4c9b1',2);
    }
    polygon([[x-w/2,y-d/2,.6],[x+w/2,y-d/2,.6],[x+w/2,y-d/2,2.48],[x-w/2,y-d/2,2.48]],'#76939390','#bbcac08c');
    block(x,y,w+.44,d+.45,2.57,2.72,'#c5ccbd','#a3b2a4','#86998f');
    for(let i=-2;i<=2;i++) line([x+i*.80,y-d/2,2.73],[x+i*.80,y+d/2,2.73],'#8b9f92',.7);
  }
  function staticScene() {
    context.clearRect(0,0,width,height);
    context.lineJoin='round';
    block(0,0,43,20.3,-.66,0,'#7a8988','#526261','#425457');
    surface(-21.45,-4.45,21.45,4.45,.025,'#56676a');
    for(const [a,b] of [[-10.1,-4.45],[4.45,10.1]]) {
      block(0,(a+b)/2,42.9,b-a,.03,.23,'#a5aea2','#8b968d','#788781');
      for(let x=-20;x<=21;x+=1.8) line([x,a,.235],[x,b,.235],'#91a095',.85);
      line([-21.4,(a+b)/2,.235],[21.4,(a+b)/2,.235],'#92a095',.85);
      line([-21.45,a,.24],[21.45,a,.24],'#c0c5b4',1.4);
    }
    for(let x=-20;x<21;x+=4.1) if(x<2 || x>7) surface(x,-.06,x+1.9,.06,.045,'#d3d3bd');
    for(let y=-3.9;y<4.1;y+=.96) surface(4.55,y,6.95,y+.48,.045,'#f0eed9');
    surface(3.55,-4.08,3.72,-.29,.049,'#e9e7d4');
    surface(7.72,.29,7.89,4.08,.049,'#e9e7d4');
    // Raised planting beds, an unoccupied shelter and a pair of streetlights.
    for(const [x,y,w,d] of [[-11.2,-8.4,10,2.6],[13.2,-8.1,10.1,2.5],[-12.6,8.4,7.4,2.3],[14.4,8.1,7.2,2.6]]) {
      block(x,y,w,d,.24,.44,'#788b70','#879589','#7d8880');
      surface(x-w/2+.16,y-d/2+.13,x+w/2-.16,y+d/2-.13,.45,'#7f906e');
    }
    pavilion();
    // Paint distant street furniture first so nearer objects overlap naturally.
    for(const [x,y,s] of [[15.6,-8,1.09],[11.7,-8.4,.93],[-8.9,-8.2,.99],[-14.1,-8.2,1.12],[16.3,8.1,1.03],[12.9,8.2,.84],[-13.3,8.4,.98]]) tree(x,y,s);
    for(const [x,y] of [[-.7,-5.35],[.7,6.5]]) {
      const side=y<0?1:-1;
      block(x,y,.27,.27,.23,.38,'#9ba8a0','#728781','#677873');
      line([x,y,.37],[x,y,3.1],'#657b79',2.4);
      line([x,y,3.1],[x,y+.92*side,3.29],'#b1c0b6',2.5);
      block(x,y+.92*side,.23,.62,3.22,3.32,'#c3cec0','#c5ceb7','#8a9c93');
    }
    surface(-2.55,7.55,.25,7.95,.75,'#b19878');
    for(const x of [-2.25,-.03]) block(x,7.78,.21,.34,.24,.73,'#8d9686','#6e7c73','#5e6964');
  }

  function car(x) {
    const y=lane;
    polygon([[x-1.65,y-.7,.08],[x+1.9,y-.69,.08],[x+1.84,y+.95,.08],[x-1.68,y+.98,.08]],'#24313588');
    for(const offset of [-.98,1.03]) {
      const [cx,cy]=project(x+offset,y+.77,.29);
      context.beginPath(); context.ellipse(cx,cy,5.5,4.8,-.25,0,Math.PI*2);
      context.fillStyle='#293437'; context.fill();
    }
    const bx=x-1.58, fx=x+1.62;
    polygon([[bx,y-.66,.30],[bx-.08,y+.47,.30],[bx+.10,y+.76,.3],[bx+.10,y+.76,.64],[bx-.10,y+.43,.66],[bx,y-.66,.67]],'#9fa99f');
    polygon([[bx+.10,y+.76,.30],[fx-.22,y+.76,.30],[fx,y+.55,.39],[fx,y+.55,.69],[fx-.22,y+.76,.67],[bx+.1,y+.76,.64]],'#b6bfb4');
    polygon([[bx,y-.66,.67],[fx-.11,y-.68,.68],[fx+.05,y-.48,.70],[fx+.04,y+.46,.70],[fx-.22,y+.76,.67],[bx+.1,y+.76,.64],[bx-.10,y+.43,.66]],'#f2f1df');
    polygon([[x-1.15,y+.59,.66],[x-.72,y+.53,1.07],[x+.43,y+.53,1.07],[x+.95,y+.60,.69]],'#38545a');
    polygon([[x+.43,y-.48,1.07],[x+.43,y+.53,1.07],[x+.95,y+.60,.69],[x+.92,y-.52,.69]],'#577278');
    line([x+.53,y-.38,1.00],[x+.87,y-.03,.74],'#86a5a4',.9);
    line([x+.56,y-.45,.99],[x+.88,y-.12,.74],'#86a5a4',.65);
    polygon([[x-.73,y-.43,1.08],[x+.34,y-.43,1.08],[x+.41,y+.47,1.08],[x-.71,y+.49,1.08]],'#dbe0d3');
    line([x-.15,y+.55,.73],[x-.15,y+.52,1.04],'#9dafa9',1.85);
    line([fx-.23,y+.64,.64],[fx+.01,y+.42,.64],'#fff2c8',2.5);
    line([bx+.04,y+.66,.52],[bx-.04,y+.4,.53],'#e79e78',2);
  }

  function marker(x, highlighted, color) {
    const [sx,sy]=project(x,lane,.08);
    context.beginPath(); context.ellipse(sx,sy,9.2,4.3,-.29,0,Math.PI*2);
    context.fillStyle='#324142'; context.fill(); context.strokeStyle=highlighted?color:'#9eaeaa';
    context.lineWidth=highlighted?2.7:1.4; context.stroke();
  }
  function label(x, y, text, color, left, up) {
    const [sx,sy]=project(x,y,.15);
    const fontSize=canvas.clientWidth<440?24:18;
    const tx=sx+left, ty=sy+up;
    context.strokeStyle=color; context.lineWidth=1.45;
    context.beginPath(); context.moveTo(sx,sy-4); context.lineTo(tx,ty+6); context.stroke();
    context.font='540 '+fontSize+'px Instrument, "Atlas Sans SC", "Microsoft YaHei", sans-serif';
    const labelWidth=context.measureText(text).width;
    context.fillStyle='#152228f5';
    context.fillRect(tx-labelWidth/2-7,ty-fontSize-2,labelWidth+14,fontSize+8);
    context.textAlign='center'; context.textBaseline='alphabetic';
    context.fillStyle=color; context.fillText(text,tx,ty);
  }
  function draw() {
    if (!background || !canvas.clientWidth) return;
    context.clearRect(0,0,width,height);
    context.drawImage(background,0,0,width,height);
    const end= command==='stop'?stopAt:continueTo;
    const t=progress;
    // Approach the stop line with decreasing speed; through traffic keeps moving.
    const distance=command==='stop'?1-(1-t)*(1-t):t;
    const position=origin+(end-origin)*distance;
    const col=colors[command];
    line([origin,lane,.07],[continueTo,lane,.07],'#c3cfc783',2.1,[5,6]);
    line([origin,lane,.08],[end,lane,.08],col,2.7,[5,5]);
    line([origin,lane,.095],[position,lane,.095],col,4.4);
    marker(origin,false,col); marker(stopAt,command==='stop',colors.stop);
    marker(continueTo,command==='continue',colors.continue);
    label(origin,lane,'共同起点','#d0dad4',-43,48);
    if (command==='stop') label(stopAt,lane,'停车目标',col,-33,-69);
    else label(continueTo,lane,'直行目标',col,27,-52);
    car(position);
  }
  function resize() {
    if (!canvas.clientWidth) return;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    const pixels=Math.round(canvas.clientWidth*dpr);
    const rows=Math.round(pixels*height/width);
    if (pixels===canvas.width && rows===canvas.height && background) {draw();return;}
    canvas.width=pixels; canvas.height=rows;
    context.setTransform(pixels/width,0,0,rows/height,0,0);
    staticScene();
    background=document.createElement('canvas');
    background.width=pixels; background.height=rows;
    background.getContext('2d').drawImage(canvas,0,0);
    draw();
  }
  function finish() {
    cancelAnimationFrame(frame); frame=0; progress=1; draw();
  }
  function play(next) {
    cancelAnimationFrame(frame);
    command=next;
    for(const button of controls) button.setAttribute('aria-pressed',String(button.dataset.coverCommand===next));
    canvas.setAttribute('aria-label',next==='stop'?'目标示意：车辆从共同起点驶向横道，减速后停在停止线前。':'目标示意：车辆从相同起点沿原车道驶过清空的横道。');
    if (reduced.matches) {finish();return;}
    progress=0;draw();
    const start=performance.now();
    function advance(now) {
      progress=Math.min(1,(now-start)/3800);
      draw();
      frame=progress<1?requestAnimationFrame(advance):0;
    }
    frame=requestAnimationFrame(advance);
  }
  for(const button of controls) button.addEventListener('click',()=>play(button.dataset.coverCommand));
  document.getElementById('cover-replay').addEventListener('click',()=>play(command));
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(entries=>{if (!entries[0].isIntersecting && frame) finish();}).observe(figure);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) finish();});
  reduced.addEventListener('change',finish);
  if(document.fonts) document.fonts.ready.then(draw);
  resize();
})();
