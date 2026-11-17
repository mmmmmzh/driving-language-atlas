'use strict';

(() => {
  const record = window.PAIRED_SPEED_RECORD;
  const entries = [
    { arm: record.conditions.Q_PLUS_05, key: 'faster', name: '快指令', change: '+0.5' },
    { arm: record.conditions.Q_MINUS_05, key: 'slower', name: '慢指令', change: '−0.5' },
  ];
  const byId = id => document.getElementById(id);
  const chart = byId('pair-curve');
  const map = byId('pair-bev');
  const play = byId('pair-play');
  const scrubber = byId('pair-time');
  const svgNS = 'http://www.w3.org/2000/svg';
  const sampleRate = 10;
  let moveCursor;
  let animation = null;
  const mapRows = [];

  function svg(parent, tag, attributes, text) {
    const shape = document.createElementNS(svgNS, tag);
    for (const [key, value] of Object.entries(attributes)) shape.setAttribute(key, value);
    if (text !== undefined) shape.textContent = text;
    parent.append(shape);
    return shape;
  }
  const mark = (tag, attrs, text) => svg(chart, tag, attrs, text);

  const road = record.roadAudit;
  const projectHeading = road.map.displayHeadingRad;
  const degrees = angle => angle * 180 / Math.PI;
  const clipUrl = id => 'url(#' + id + ')';

  function renderMap() {
    const width = map.clientWidth;
    if (!width) return;
    const compact = width < 460;
    const side = compact ? 8 : 15;
    const scale = (width - 2 * side) / 51;
    const mapHeight = 10.9 * scale;
    const header = compact ? 23 : 27;
    const gap = compact ? 4 : 8;
    const rowHeight = header + mapHeight + gap;
    const axisHeight = 24;
    const mapWidth = width - 2 * side;
    const svgHeight = 2 * rowHeight + axisHeight;
    const originX = side + 5.55 * scale;
    const originY = 2.95 * scale;
    const x = metres => metres * scale;
    const y = metres => -metres * scale;
    const points = positions => positions.map(([a,b]) => x(a).toFixed(4) + ',' + y(b).toFixed(4)).join(' ');
    function path(rings) {
      return rings.map(ring => 'M' + points(ring) + ' Z').join(' ');
    }
    map.setAttribute('viewBox', '0 0 ' + width + ' ' + svgHeight);
    map.style.height = svgHeight + 'px';
    map.replaceChildren();
    mapRows.length = 0;
    const defs = svg(map, 'defs', {});
    const adjacent = record.map.lanes.find(lane => lane.id === road.map.rightLaneId);
    for (const [i, {arm,key,name}] of entries.entries()) {
      const top = i * rowHeight + header;
      const rowLabelY = top - 8;
      svg(map, 'circle', {cx:side + 3,cy:rowLabelY - 4,r:3,class:'bev-key-dot ' + key});
      svg(map, 'text', {x:side+13,y:rowLabelY,class:'bev-row-title'}, name);
      const stateLabel = svg(map, 'text', {x:width-side,y:rowLabelY,class:'bev-state-label','text-anchor':'end'});
      const fieldId = 'bridge-field-' + key;
      const fieldClip = svg(defs, 'clipPath', {id:fieldId});
      svg(fieldClip, 'rect', {x:side,y:top,width:mapWidth,height:mapHeight});
      const field = svg(map,'g', {'clip-path':clipUrl(fieldId)});
      svg(field,'rect',{x:side,y:top,width:mapWidth,height:mapHeight,class:'bev-ground'});
      // One rigid view transform for the two roadbeds, the reference and both candidates.
      const layer = svg(field, 'g', {transform:'translate('+originX+' '+(top+originY)+') rotate('+degrees(projectHeading)+')'});
      for (const rings of road.map.roadSurface) {
        svg(layer,'path',{d:path(rings),'fill-rule':'evenodd',class:'bev-surface'});
      }
      for (const lane of record.map.lanes) {
        svg(layer, 'polygon', {points:points(lane.outline),class:lane.id===record.map.currentLaneId?'bev-lane current':'bev-lane'});
      }
      for (const edge of road.map.roadEdges) {
        svg(layer,'polyline',{points:points(edge),class:'bev-road-edge'});
      }
      for (const divider of road.map.laneDivider) {
        svg(layer,'polyline',{points:points(divider),class:'bev-divider'});
      }
      const updateActors = window.LogReplay.trackedActors(layer, record.scene, ([a,b]) => [x(a),y(b)]);
      svg(layer,'polyline',{points:points(road.reference.poses),class:'bev-reference'});
      svg(layer, 'polyline', {points:points(arm.poses),class:'bev-future '+key});
      const trail = svg(layer, 'polyline', {class:'bev-trail '+key});
      const vehicle = svg(layer, 'g', {class:'pair-vehicle '+key,'data-condition':key});
      const {front_length:front,rear_length:rear,width:bodyWidth} = record.vehicle;
      const half = bodyWidth / 2;
      const body = {x:-rear,y:-half,width:front+rear,height:bodyWidth};
      svg(vehicle,'rect',{...body,rx:.14,class:'bev-shell'});
      svg(vehicle,'path',{d:'M-.40,-.79 L1.85,-.76 L2.47,-.57 L2.47,.57 L1.85,.76 L-.40,.79 Z',class:'bev-cabin'});
      svg(vehicle,'line',{x1:1.66,x2:1.66,y1:-.73,y2:.73,class:'bev-glass'});
      svg(vehicle,'line',{x1:front-.26,x2:front-.26,y1:-half+.20,y2:half-.20,class:'bev-nose'});
      svg(vehicle,'circle',{cx:0,cy:0,r:.13,class:'bev-axle'});

      // Draw only the intersection of the actual footprint and right-hand lane.
      const overlapClipId = 'bridge-neighbour-' + key;
      const overlapClip = svg(defs,'clipPath',{id:overlapClipId});
      svg(overlapClip,'polygon',{points:points(adjacent.outline)});
      const clippedBody = svg(layer,'g',{'clip-path':clipUrl(overlapClipId)});
      const intrusion = svg(clippedBody,'rect',{...body,class:'bev-intrusion','data-condition':key});

      const conditionKey = i === 0 ? 'Q_PLUS_05' : 'Q_MINUS_05';
      const auditFrames = road.conditions[conditionKey].frameMeasurements;
      const clearanceGroup = svg(field,'g',{class:'bev-clearance'});
      const clearanceLine = svg(clearanceGroup,'line',{});
      const clearanceTip = svg(clearanceGroup,'circle',{r:2.2});
      const clearanceText = svg(clearanceGroup,'text',{'dominant-baseline':'central'});
      function onScreen([a,b]) {
        const c = Math.cos(projectHeading), s = Math.sin(projectHeading);
        return [originX + scale*(c*a+s*b),top+originY + scale*(s*a-c*b)];
      }
      mapRows.push(index => {
        updateActors(index / sampleRate);
        const [a,b,heading] = arm.poses[index];
        const [depth,area,clearance] = auditFrames[index];
        vehicle.dataset.sample=index;
        vehicle.dataset.x=a;
        vehicle.dataset.y=b;
        vehicle.dataset.heading=heading;
        const [start,end] = road.conditions[conditionKey].nearestEdgeSegments[index].map(onScreen);
        clearanceLine.setAttribute('x1',start[0]);
        clearanceLine.setAttribute('y1',start[1]);
        clearanceLine.setAttribute('x2',end[0]);
        clearanceLine.setAttribute('y2',end[1]);
        clearanceTip.setAttribute('cx',end[0]);
        clearanceTip.setAttribute('cy',end[1]);
        const labelRight = end[0] < width/2;
        clearanceText.setAttribute('text-anchor',labelRight ? 'start' : 'end');
        clearanceText.setAttribute('x',end[0] + (labelRight ? 7 : -7));
        const middle = (start[1]+end[1])/2;
        clearanceText.setAttribute('y',Math.max(top+8,Math.min(top+mapHeight-8,middle)));
        clearanceText.textContent = clearance.toFixed(2)+' m';
        intrusion.dataset.depth=depth;
        intrusion.dataset.area=area;
        intrusion.dataset.clearance=clearance;
        intrusion.style.display = depth > 0 ? '' : 'none';
        stateLabel.textContent = depth > 0 ? '车角越线 '+depth.toFixed(2)+' m' : '车身在起始车道内';
        const transform = 'translate('+x(a)+' '+y(b)+') rotate('+(-degrees(heading))+') scale('+scale+')';
        vehicle.setAttribute('transform',transform);
        intrusion.setAttribute('transform',transform);
        trail.setAttribute('points',points(arm.poses.slice(0,index+1)));
      });
    }
    const axis = svg(map,'g',{class:'bev-ruler'});
    const baseY=2*rowHeight+2;
    for (const distance of [0,10,20,30,40]) {
      const tickX=originX+distance*scale;
      svg(axis,'line',{x1:tickX,x2:tickX,y1:baseY,y2:baseY+3});
      svg(axis,'text',{x:tickX,y:baseY+15,'text-anchor':'middle'},distance + (distance === 40 ? ' m' : ''));
    }
    selectedSample();
  }


  function selectedSample() {
    const index = Math.round(Number(scrubber.value) * sampleRate);
    const time = Number(scrubber.value).toFixed(1);
    window.LogReplay.seekCameras(byId('bridge-cameras'), byId('bridge-camera-caption'), record.scene, Number(time));
    byId('pair-time-value').textContent = time + ' s';
    const speeds = entries.map(({ arm, name }) => name + ' ' + arm.speed[index].toFixed(2) + ' m/s');
    byId('pair-now').textContent = speeds.join('　 /　');
    byId('pair-position').textContent = '沿起点车头方向的位移　' + entries.map(({arm,name})=>name+' '+arm.poses[index][0].toFixed(2)+' m').join('　 /　');
    scrubber.setAttribute('aria-valuetext', time + ' 秒，' + speeds.join('，'));
    if (moveCursor) moveCursor(index);
    for (const update of mapRows) update(index);
  }

  function stop() {
    if (animation !== null) cancelAnimationFrame(animation);
    animation = null;
    play.setAttribute('aria-pressed','false');
    play.setAttribute('aria-label','播放桥面回放');
    play.firstElementChild.textContent='▶';
    play.lastElementChild.textContent='播放';
  }

  play.addEventListener('click', () => {
    if (animation !== null) { stop(); return; }
    const end = record.scoreTimes.at(-1);
    const start = Number(scrubber.value) >= end ? 0 : Number(scrubber.value);
    scrubber.value = String(start);
    selectedSample();
    const epoch = performance.now();
    play.setAttribute('aria-pressed','true');
    play.setAttribute('aria-label','暂停桥面回放');
    play.firstElementChild.textContent='Ⅱ';
    play.lastElementChild.textContent='暂停';
    function advance(now) {
      const seconds = Math.min(end, start + (now-epoch)/1000);
      const next = Math.min(end, Math.floor(seconds*sampleRate)/sampleRate);
      if (Number(scrubber.value) !== next) {
        scrubber.value = String(next);
        selectedSample();
      }
      if (seconds >= end) stop();
      else animation = requestAnimationFrame(advance);
    }
    animation = requestAnimationFrame(advance);
  });

  function drawChart() {
    const width = chart.clientWidth;
    if (!width) return;
    const height = chart.clientHeight;
    const pad = { left: 38, right: 47, top: 28, bottom: 25 };
    const range = entries.flatMap(({ arm }) => [arm.target, ...arm.speed]);
    const min = Math.floor(Math.min(...range) * 2) / 2;
    const max = Math.ceil(Math.max(...range) * 2) / 2;
    const x = t => pad.left + t / 4 * (width - pad.left - pad.right);
    const y = speed => height - pad.bottom - (speed - min) / (max - min) * (height - pad.top - pad.bottom);
    chart.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    chart.replaceChildren();
    mark('rect', { x: x(2), y: pad.top, width: x(4) - x(2), height: y(min) - pad.top, class: 'pair-window' });
    for (let value = min; value <= max; value += .5) {
      mark('line', { x1: x(0), x2: x(4), y1: y(value), y2: y(value), class: 'pair-grid' });
      mark('text', { x: pad.left - 7, y: y(value) + 4, 'text-anchor': 'end' }, value.toFixed(1));
    }
    for (let t = 0; t <= 4; t++) {
      mark('text', { x: x(t), y: height - 6, 'text-anchor': 'middle' }, t + ' s');
    }
    mark('text', { x: 4, y: 14 }, 'm/s');
    mark('text', { x: x(3), y: 15, 'text-anchor': 'middle' }, '判分窗口');
    const markers = [];
    for (const { arm, key } of entries) {
      mark('line', { x1: x(2), x2: x(4), y1: y(arm.target), y2: y(arm.target),
        class: 'pair-target ' + key });
      mark('text', { x: x(4) + 4, y: y(arm.target) + 4, class: 'pair-target-label ' + key },
        arm.target.toFixed(2));
      const points = arm.speed.map((value, index) => x(record.scoreTimes[index]) + ',' + y(value)).join(' ');
      mark('polyline', { points, class: 'pair-trace ' + key, 'data-condition': key });
      markers.push(mark('circle', { r: 4.3, class: 'pair-marker ' + key }));
    }
    const cursor = mark('line', { y1: pad.top, y2: y(min), class: 'pair-cursor' });
    moveCursor = index => {
      const cx = x(record.scoreTimes[index]);
      cursor.setAttribute('x1', cx);
      cursor.setAttribute('x2', cx);
      for (const [i, { arm }] of entries.entries()) {
        markers[i].setAttribute('cx', cx);
        markers[i].setAttribute('cy', y(arm.speed[index]));
      }
    };
    selectedSample();
  }

  for (const { arm, key, change, name } of entries) {
    const row = document.createElement('tr');
    row.className = key;
    const heading = document.createElement('th');
    heading.scope = 'row';
    heading.textContent = change + ' m/s';
    row.append(heading);
    for (const value of [arm.target.toFixed(2), arm.mean.toFixed(2), arm.inBand + '/20']) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }
    byId('pair-summary').append(row);
    const label = document.createElement('strong');
    label.textContent = name;
    const action = document.createElement('p');
    action.lang = 'en';
    action.textContent = arm.actionSentence;
    byId('pair-actions').append(label, action);
  }
  const meanDifference = entries[0].arm.mean - entries[1].arm.mean;
  byId('pair-conclusion').textContent =
    '两次目标相差 1.00 m/s，实测均速只相差 ' + meanDifference.toFixed(2) + ' m/s。这次快指令达标，慢指令未达标。';
  const blob = new Blob([JSON.stringify(record, null, 2)], { type: 'application/json' });
  byId('pair-evidence').href = URL.createObjectURL(blob);
  for (const button of document.querySelectorAll('[data-road-time]')) {
    button.addEventListener('click', () => {
      stop();
      scrubber.value = button.dataset.roadTime;
      selectedSample();
    });
  }
  scrubber.addEventListener('input', () => { stop(); selectedSample(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('hashchange', stop);
  new ResizeObserver(renderMap).observe(map);
  new ResizeObserver(drawChart).observe(chart);
  renderMap();
  drawChart();
})();
