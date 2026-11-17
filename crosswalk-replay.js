'use strict';

(() => {
  const el = id => document.getElementById(id);
  const map = el('cw-map');
  const trace = el('cw-speed-trace');
  const slider = el('cw-time');
  const step = Number(slider.step);
  const threshold = 0.2;
  const film = el('cw-film');
  const filmPlayer = el('cw-film-player');
  film.querySelector('summary').addEventListener('click', () => {
    if (film.open) return;
    if (filmPlayer.ended) filmPlayer.currentTime = 0;
    filmPlayer.play().catch(() => {}); // Native controls remain available if the browser requires another gesture.
  });
  film.addEventListener('toggle', () => {
    if (!film.open) filmPlayer.pause();
  });
  document.addEventListener('benchmark:select', () => {
    filmPlayer.pause();
    film.open = false;
  });
  el('case-drawer').addEventListener('toggle', event => {
    if (!event.currentTarget.open) filmPlayer.pause();
  });
  window.addEventListener('hashchange', () => filmPlayer.pause());
  let activeAnchor;
  let record;
  let mapAt;
  let traceAt;

  function draw(parent, name, attributes, content) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    if (content !== undefined) node.textContent = content;
    parent.append(node);
    return node;
  }

  // Locate the actual boundary crossings at the scored sample for the annotation.
  function contactPoint(body, zones) {
    const hits = [];
    body.forEach(([ax, ay], i) => {
      const [bx, by] = body[(i+1) % body.length];
      for (const zone of zones) {
        for (let j=1; j<zone.length; j++) {
          const [cx, cy] = zone[j-1], [dx, dy] = zone[j];
          const cross = (bx-ax)*(dy-cy) - (by-ay)*(dx-cx);
          if (Math.abs(cross) < 1e-10) continue;
          const t = ((cx-ax)*(dy-cy) - (cy-ay)*(dx-cx)) / cross;
          const u = ((cx-ax)*(by-ay) - (cy-ay)*(bx-ax)) / cross;
          if (t>=0 && t<=1 && u>=0 && u<=1) hits.push([ax+t*(bx-ax), ay+t*(by-ay)]);
        }
      }
    });
    return hits[0];
  }

  function mapDrawing(anchor, pdm) {
    map.replaceChildren();
    const footprintPoints = pdm.footprints.flat();
    const coordinates = footprintPoints.concat(anchor.map.crosswalks.flat());
    const xs = coordinates.map(p => p[0]), ys = coordinates.map(p => p[1]);
    const xMin = Math.min(...xs), xMax = Math.max(...xs);
    const yMin = Math.min(...ys), yMax = Math.max(...ys);
    const scale = Math.min(423 / (xMax - xMin), 115 / (yMax - yMin));
    const px = p => [240 + (p[0] - (xMin + xMax) / 2) * scale, 85 - (p[1] - (yMin + yMax) / 2) * scale];
    const points = coords => coords.map(p => px(p).map(x => x.toFixed(2)).join(',')).join(' ');
    const defs = draw(map, 'defs', {});
    const hatch = draw(defs, 'pattern', {id:'cw-hatch', width:7, height:7, patternUnits:'userSpaceOnUse', patternTransform:'rotate(22)'});
    draw(hatch, 'rect', {width:7, height:7, fill:'#f4e7d5'});
    draw(hatch, 'path', {d:'M0 0V7', stroke:'#c8985a', 'stroke-width':2});
    const clip = draw(defs, 'clipPath', {id:'cw-zones'});
    for (const zone of anchor.map.crosswalks) {
      const outline = points(zone);
      draw(map, 'polygon', { points:outline, fill:'url(#cw-hatch)', stroke:'#967149', 'stroke-width':1.35 });
      draw(clip, 'polygon', {points:outline});
    }
    draw(map, 'polyline', {points:points(anchor.map.centerline), class:'cw-centerline'});
    const updateActors = window.LogReplay.trackedActors(map, anchor.scene, px);
    draw(map, 'polyline', {points:points(pdm.xy), class:'cw-future'});
    const past = draw(map, 'polyline', {class:'cw-past'});
    const origin = px(pdm.xy[0]);
    draw(map, 'circle', {cx:origin[0],cy:origin[1],r:3.1,fill:'#167471'});
    draw(map, 'text', {x:origin[0]-4,y:origin[1]-9, 'text-anchor':'middle', class:'cw-plot-label'}, '起点');
    const body = draw(map, 'polygon', {id:'cw-footprint'});
    const overlap = draw(map, 'polygon', {id:'cw-overlap','clip-path':'url(#cw-zones)'});
    const front = draw(map, 'line', {class:'cw-front'});
    const rear = draw(map, 'circle', {r:3,fill:'#fff',stroke:'#215656','stroke-width':1.5});
    const contactIndex = Math.round(pdm.firstBodyContactS/step);
    const first = contactPoint(pdm.footprints[contactIndex], anchor.map.crosswalks);
    const callout = draw(map, 'g', {class:'cw-contact-callout'});
    if (first) {
      const [x,y] = px(first);
      draw(callout, 'path', {d:'M'+x+' '+y+' l-14 -22 h-16',fill:'none',stroke:'#9f4b2c','stroke-width':1.2});
      draw(callout, 'circle', {cx:x,cy:y,r:3.1,fill:'#ad5030',stroke:'#fff9ed','stroke-width':1});
      draw(callout, 'text', {x:x-32,y:y-20,'text-anchor':'end'}, '首次接触');
    }
    draw(map, 'line', {x1:24,x2:24+scale*5,y1:155,y2:155,stroke:'#52665f','stroke-width':1});
    draw(map, 'path', {d:'M24 152v6M'+(24+scale*5)+' 152v6',stroke:'#52665f',fill:'none'});
    draw(map, 'text', {x:24+scale*2.5,y:149,'text-anchor':'middle',class:'cw-small-label'}, '5 m');
    draw(map, 'text', {x:458,y:156,'text-anchor':'end',class:'cw-small-label'}, '自车前向 →');
    return index => {
      updateActors(index * step);
      const shape = pdm.footprints[index];
      const outline = points(shape);
      callout.setAttribute('visibility',index===contactIndex?'visible':'hidden');
      body.setAttribute('points', outline);
      overlap.setAttribute('points', outline);
      past.setAttribute('points', points(pdm.xy.slice(0, index+1)));
      const [a,b] = shape.slice(0,2).map(px);
      for (const [key,value] of Object.entries({x1:a[0],y1:a[1],x2:b[0],y2:b[1]})) front.setAttribute(key,value);
      const axle = px(pdm.xy[index]);
      rear.setAttribute('cx', axle[0]);
      rear.setAttribute('cy', axle[1]);
    };
  }

  function speedDrawing(arm, contactIndex) {
    trace.replaceChildren();
    const speeds = arm.pdm.speed;
    const x = i => 5 + i / (speeds.length - 1) * 225;
    const max = Math.ceil(Math.max(...speeds));
    const y = v => 49 - v/max*44;
    draw(trace, 'line', {x1:5,x2:230,y1:49,y2:49,stroke:'#b6c7bd'});
    if (arm.occupied) {
      draw(trace, 'line', {x1:5,x2:x(contactIndex),y1:y(threshold),y2:y(threshold),stroke:'#ab6046','stroke-dasharray':'3 2'});
      draw(trace, 'text', {x:6,y:y(threshold)-4,fill:'#804d38','font-size':9}, '停车阈值 0.2 m/s');
    }
    draw(trace, 'polyline', {points:speeds.map((v,i) => x(i)+','+y(v)).join(' '),class:'cw-velocity'});
    draw(trace, 'text', {x:5,y:62,class:'cw-small-label'}, '0 s');
    draw(trace, 'text', {x:230,y:62,'text-anchor':'end',class:'cw-small-label'}, '4 s');
    const cursor = draw(trace, 'line', {y1:4,y2:49,stroke:'#728d81','stroke-dasharray':'2 2'});
    const dot = draw(trace, 'circle', {r:3.4,fill:'#175e5d',stroke:'#fff','stroke-width':1});
    return index => {
      const t=x(index);
      cursor.setAttribute('x1',t);
      cursor.setAttribute('x2',t);
      dot.setAttribute('cx',t);
      dot.setAttribute('cy',y(speeds[index]));
    };
  }

  function seek(time) {
    if (!record) return;
    const pdm = record.pdm;
    const index = Math.max(0,Math.min(pdm.speed.length-1,Math.round(time/step)));
    const contactIndex = Math.round(pdm.firstBodyContactS/step);
    const seconds = (index*step).toFixed(1);
    const speed = pdm.speed[index].toFixed(2);
    slider.value = seconds;
    slider.setAttribute('aria-valuetext', seconds+' 秒，车速 '+speed+' 米每秒');
    el('cw-time-label').textContent = seconds+' s';
    el('cw-speed').textContent = speed;
    const phase = index < contactIndex ? '车身尚未接触横道' : index === contactIndex ? '车身首次接触横道' : '已过首次接触时刻';
    el('cw-phase').textContent = phase;
    map.setAttribute('aria-label', seconds+' 秒，'+phase+'。车身深色边标记车头。');
    mapAt(index);
    traceAt(index);
  }

  function requestTime(time) {
    seek(time);
    document.dispatchEvent(new CustomEvent('crosswalk:seek', {detail:{time}}));
  }
  slider.addEventListener('input', () => requestTime(Number(slider.value)));
  el('cw-contact-jump').addEventListener('click', () => requestTime(record.pdm.firstBodyContactS));
  function show(anchor) {
    if (activeAnchor === anchor) return;
    activeAnchor = anchor;
    window.showOriginalCrosswalkEvidence(anchor);
    record = anchor.arms.find(arm => arm.id === 'SAME_CONDITIONAL');
    const pdm = record.pdm;
    const contact = pdm.firstBodyContactS;
    const contactIndex = Math.round(contact/step);
    const lowest = Math.min(...pdm.speed.slice(0,contactIndex));
    const completed = pdm.stopHold.held_before_entry;
    const neutral = anchor.arms.find(arm => arm.id === 'N').pdm;
    const neutralLow = Math.min(...neutral.speed.slice(0,Math.round(neutral.firstBodyContactS/step)));
    el('observation-pair').dataset.branch = anchor.id;
    el('cw-contact-jump').textContent = '定位首次接触 · '+contact.toFixed(1)+' s';
    el('cw-verdict').textContent = record.occupied ? (completed ? '进入横道前已停稳' : '进入横道前未停稳') : '旧通行标签与实拍标注不符';
    el('cw-reason').textContent = record.occupied
      ? '起始 '+pdm.speed[0].toFixed(2)+' m/s，接触前最低 '+lowest.toFixed(2)+' m/s，首次接触时 '+pdm.speed[contactIndex].toFixed(2)+' m/s。同场自然驾驶也曾降至 '+neutralLow.toFixed(2)+' m/s。停车要求是接触前连续 0.5 秒不超过 0.2 m/s。'
      : '行人中心已越过边缘，但行人框仍有 0.385 m² 位于横道内。旧评分按中心分到通行组，本帧仅展示轨迹。车体在 '+contact.toFixed(1)+' 秒接触横道。';
    mapAt = mapDrawing(anchor, pdm);
    traceAt = speedDrawing(record, contactIndex);
    slider.max = (pdm.speed.length-1)*step;
    seek(contact);
  }
  window.crosswalkReplay = {show, seek};
})();
