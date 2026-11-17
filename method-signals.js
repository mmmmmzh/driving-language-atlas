'use strict';

(() => {
  const ns = 'http://www.w3.org/2000/svg';
  const source = window.WORKBENCH_DATA;
  const ink = '#395254';
  const teal = '#086e72';
  const clay = '#ac4b32';
  const slate = '#738882';
  const rule = '#cad8d1';
  let serial = 0;

  function add(parent, tag, attributes, text) {
    const child = document.createElementNS(ns, tag);
    for (const [name, value] of Object.entries(attributes)) child.setAttribute(name, value);
    if (text !== undefined) child.textContent = text;
    parent.append(child);
    return child;
  }

  function setup(host, width, height, title, description) {
    const svg = host.namespaceURI === ns && host.localName === 'svg' ? host : add(host, 'svg', {});
    svg.replaceChildren();
    const id = 'method-signal-' + ++serial;
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-labelledby', id + '-title');
    svg.setAttribute('aria-describedby', id + '-desc');
    svg.style.cssText = 'width:100%;height:auto;display:block;font-family:inherit';
    add(svg, 'title', {id:id + '-title'}, title);
    add(svg, 'desc', {id:id + '-desc'}, description);
    return svg;
  }

  function label(svg, x, y, text, anchor = 'start') {
    return add(svg, 'text', {x, y, fill:ink, 'font-size':10.4, 'text-anchor':anchor}, text);
  }

  function line(svg, x1, y1, x2, y2, stroke = rule, width = .9, dash = 'none') {
    return add(svg, 'line', {x1,y1,x2,y2,stroke,'stroke-width':width,'stroke-dasharray':dash});
  }

  function legend(svg, x, text, stroke, dash) {
    line(svg, x, 8, x + 12, 8, stroke, 2, dash);
    label(svg, x + 16, 11.2, text);
  }

  function points(series, projection) {
    return series.map((pose, index) => projection(pose, index).map(value => value.toFixed(2)).join(',')).join(' ');
  }

  function path(svg, series, projection, color, width, dash = 'none') {
    return add(svg, 'polyline', {
      points:points(series, projection), fill:'none', stroke:color,
      'stroke-width':width, 'stroke-dasharray':dash, 'stroke-linejoin':'round',
    });
  }

  function motion(host) {
    const anchor = source.cases.find(study => study.id === 'M03').anchors[0];
    const geometry = anchor.arms.find(arm => arm.id === 'KEEP_GEOMETRY');
    const copy = anchor.arms.find(arm => arm.id === 'COPY_TIMED_EXACT');
    const svg = setup(host,220,91,'保持与复制两条指令的预测，以及固定参考',
      '横轴为时间，纵轴为自车后轴在初始车体前向的位移。图中曲线取自五秒内的五十个原生预测位姿。');
    const x = seconds => 28 + seconds * 36;
    const y = metres => 72 - metres * 1.98;
    const project = (pose, index) => [x(index / 10),y(pose[0])];
    legend(svg, 4, '参考', slate, '2.2 2.2');
    legend(svg, 66, '保持', teal, 'none');
    legend(svg, 129, '复制', clay, '4 3');
    for (const metres of [0, 20]) {
      line(svg, x(0), y(metres), x(5), y(metres));
      label(svg, 1, y(metres) + 3, metres + ' m');
    }
    label(svg, x(0), 86, '0 s');
    label(svg, x(5), 86, '5 s', 'end');
    // native50 starts at 0.1 s; insert the observed origin at t = 0.
    path(svg, [[0,0], ...anchor.reference50], project, slate, 2.9, '2.2 2.2');
    path(svg, [[0,0], ...geometry.native50], project, teal, 1.9);
    path(svg, [[0,0], ...copy.native50], project, clay, 1.35, '4 3');
  }

  function traffic(host) {
    const scenes = source.cases.find(study => study.id === 'M09').anchors;
    const svg = setup(host,220,92,'同一条件句在前后两帧观测下的五秒原生预测',
      '各条预测从其观测时刻的自车后轴出发，在各自车体坐标中绘制。横轴沿车体向前，纵轴向左，纵横比例相同。');
    const x = metres => 31 + metres * 6.6;
    const y = metres => 73 - metres * 6.6;
    const project = pose => [x(pose[0]),y(pose[1])];
    legend(svg, 4, '第一帧', teal, 'none');
    legend(svg, 66, '半秒后', clay, '4 3');
    label(svg, 217, 11, '各自车体坐标', 'end');
    line(svg, x(0), y(5), x(27), y(5));
    line(svg, x(0), y(0), x(27), y(0));
    line(svg, x(0), y(0), x(0), y(7));
    label(svg, 1, y(5) + 3, '左5 m');
    label(svg, x(0), 88, '0', 'middle');
    label(svg, x(25), 88, '前向25 m', 'middle');
    for (const scene of scenes) {
      const arm = scene.arms.find(condition => condition.id === 'SAME_CONDITIONAL');
      const occupied = scene.id === 'before';
      path(svg, [[0,0], ...arm.native50], project, occupied ? teal : clay, occupied ? 2 : 1.5, occupied ? 'none' : '4 3');
    }
  }

  function contact(host) {
    const scene = source.cases.find(study => study.id === 'M09').anchors.find(anchor => anchor.id === 'before');
    const pdm = scene.arms.find(arm => arm.id === 'SAME_CONDITIONAL').pdm;
    const sample = Math.round(pdm.firstBodyContactS * 10);
    const svg = setup(host,180,77,'占用时车体首次接触横道的复判',
      '浅棕斜纹为地图横道，灰色虚线为车道中心线，青线为PDM跟踪的自车后轴。深青轮廓为第一次接触时的完整车体。');
    const defs = add(svg, 'defs', {});
    const patternId = 'crosswalk-hatch-' + serial;
    const hatch = add(defs,'pattern',{id:patternId,patternUnits:'userSpaceOnUse',width:4,height:4,patternTransform:'rotate(22)'});
    add(hatch,'rect',{width:4,height:4,fill:'#f1e0ca'});
    add(hatch,'path',{d:'M0 0 V4',stroke:'#bb9161','stroke-width':1.4});
    const clipId = 'contact-clip-' + serial;
    const clip = add(defs,'clipPath',{id:clipId});
    add(clip,'rect',{x:1,y:11,width:178,height:62});
    const map = add(svg,'g',{'clip-path':'url(#' + clipId + ')'});
    // All map and vehicle geometry share the occupied anchor's local SE(2) frame.
    const project = point => [16 + point[0] * 6.65,57 - point[1] * 6.65];
    for (const outline of scene.map.crosswalks) {
      add(map,'polygon',{points:points(outline,project),fill:'url(#' + patternId + ')',stroke:'#987950','stroke-width':1});
    }
    path(map, scene.map.centerline, project, slate, .9, '3 3');
    path(map, pdm.xy.slice(0,sample + 1), project, teal, 2);
    add(map,'polygon',{
      points:points(pdm.footprints[sample],project),fill:'#a8cdc6', 'fill-opacity':.76,
      stroke:'#155c60','stroke-width':1.6, 'stroke-linejoin':'round',
    });
    const [startX,startY] = project(pdm.xy[0]);
    add(map,'circle',{cx:startX,cy:startY,r:2.4,fill:teal});
    label(svg,startX - 4,startY + 12,'起点');
    const [bodyX,bodyY] = project(pdm.xy[sample]);
    line(svg,bodyX + 4,bodyY - 4,bodyX - 2,bodyY - 15,ink,.85);
    label(svg,bodyX - 3,bodyY - 17,pdm.firstBodyContactS.toFixed(1) + ' s 车体','end');
    label(svg,146,11.5,'横道','middle');
  }

  const signals = {motion,traffic,contact};
  for (const host of document.querySelectorAll('[data-signal]')) {
    const render = signals[host.dataset.signal];
    if (render) render(host);
  }
})();
