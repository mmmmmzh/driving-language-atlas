'use strict';

(() => {
  const panel = document.getElementById('trajectory-overlay');
  const map = document.getElementById('trajectory-plane');
  const loupe = document.getElementById('trajectory-loupe');
  const scrubber = document.getElementById('overlay-sample');
  const anchor = window.WORKBENCH_DATA.cases.find(item => item.id === 'M03').anchors[0];
  const keep = anchor.arms.find(arm => arm.id === 'KEEP_GEOMETRY');
  const copy = anchor.arms.find(arm => arm.id === 'COPY_TIMED_EXACT');
  const tracks = [
    {poses:anchor.reference50, kind:'reference', color:'#706888', width:6},
    {poses:keep.native50, kind:'keep', color:'#0b6e72', width:3.4},
    {poses:copy.native50, kind:'copy', color:'#a9492e', width:2.1},
  ];
  const firstFourSeconds = copy.native50.slice(0, 40).map((pose, i) =>
    Math.hypot(pose[0] - anchor.reference50[i][0], pose[1] - anchor.reference50[i][1]));
  const peakSample = firstFourSeconds.indexOf(Math.max(...firstFourSeconds)) + 1;
  const allPoses = tracks.flatMap(track => track.poses);
  const maxForward = Math.ceil(Math.max(...allPoses.map(pose => pose[0])) / 5) * 5;
  const byId = id => document.getElementById(id);

  function svg(parent, tag, attrs, text) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    if (text !== undefined) el.textContent = text;
    parent.append(el);
    return el;
  }

  function line(host, x1, y1, x2, y2, attrs = {}) {
    return svg(host, 'line', {x1, y1, x2, y2, ...attrs});
  }

  function label(host, x, y, text, align = 'start') {
    svg(host, 'text', {x, y, 'text-anchor':align, class:'overlay-axis'}, text);
  }

  function projection(host, xMin, yMid, scaleX, baseline) {
    const width = host.clientWidth;
    const height = host.clientHeight;
    host.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    host.replaceChildren();
    return ([x, y]) => [(x - xMin) * scaleX, baseline - (y - yMid) * scaleX];
  }

  function plotTracks(host, project, sample, zoomed) {
    for (const {poses, kind, color, width} of tracks) {
      const points = [[0, 0], ...poses].map(pose => project(pose).map(value => value.toFixed(2)).join(',')).join(' ');
      svg(host, 'polyline', {
        points, fill:'none', stroke:color, 'stroke-width':width, 'stroke-linejoin':'round',
        opacity:kind === 'reference' ? .58 : (zoomed ? .72 : 1),
        'stroke-dasharray':kind === 'copy' ? '5 4' : 'none', 'data-trajectory':kind,
      });
    }
    // A circle, a diamond and a triangle remain distinguishable where ink overlaps.
    for (const {poses, kind, color} of tracks) {
      const [cx, cy] = project(poses[sample] || [0, 0]);
      const size = kind === 'reference' ? 6 : kind === 'keep' ? 5 : 3.8;
      const attrs = {stroke:color, fill:kind === 'copy' ? color : '#fcfcf8', 'stroke-width':1.8, 'data-pose':kind};
      if (kind === 'reference') svg(host, 'circle', {cx, cy, r:size, ...attrs});
      else {
        const points = kind === 'keep'
          ? [[cx,cy-size],[cx+size,cy],[cx,cy+size],[cx-size,cy]]
          : [[cx,cy-size],[cx+size,cy+size],[cx-size,cy+size]];
        svg(host, 'polygon', {points:points.map(point => point.join(',')).join(' '), ...attrs});
      }
    }
  }

  function draw() {
    if (panel.hidden || !map.clientWidth) return;
    const sample = Number(scrubber.value) - 1;
    const seconds = ((sample + 1) / 10).toFixed(1);
    const ref = tracks[0].poses[sample] || [0, 0], copied = copy.native50[sample] || [0, 0];
    const distance = Math.hypot(copied[0] - ref[0], copied[1] - ref[1]);
    byId('overlay-clock').textContent = seconds + ' s';
    byId('overlay-instant').textContent = sample < 0 ? '共同起点' : '第 ' + (sample + 1) + ' / 50 帧';
    byId('overlay-distance').textContent = distance.toFixed(3) + ' m';
    byId('overlay-peak').disabled = sample + 1 === peakSample;
    scrubber.setAttribute('aria-valuetext', seconds + ' 秒，复制位置距参考 ' + distance.toFixed(3) + ' 米');

    const width = map.clientWidth, height = map.clientHeight;
    const scale = (width - 48) / maxForward;
    const base = height * .63;
    const project = projection(map, -26 / scale, 0, scale, base);
    for (let forward = 0; forward <= maxForward; forward += 5) {
      const [x] = project([forward, 0]);
      line(map, x, 14, x, height - 26, {class:'overlay-grid'});
      label(map, x, height - 10, forward, 'middle');
    }
    const yExtent = Math.floor((height - 42) / scale);
    const step = width < 460 ? 2 : 1;
    for (let lateral = -yExtent; lateral <= yExtent; lateral++) {
      if (lateral % step) continue;
      const [,y] = project([0, lateral]);
      if (y < 24 || y > height - 27) continue;
      line(map, 23, y, width - 20, y, {class:'overlay-grid'});
      label(map, 15, y + 4, lateral, 'end');
    }
    label(map, 15, 15, '左向 / m');
    label(map, width - 8, 15, '前向 / m →', 'end');

    // The strip marks the three selected poses' x extent. Keep exact XY coordinates for every trace.
    const selected = tracks.map(track => track.poses[sample] || [0, 0]);
    const xs = selected.map(p => p[0]);
    const ys = selected.map(p => p[1]);
    const xMid = (Math.min(...xs) + Math.max(...xs)) / 2;
    const yMid = (Math.min(...ys) + Math.max(...ys)) / 2;
    const zoomWidth = loupe.clientWidth, zoomHeight = loupe.clientHeight;
    const zoomScale = (zoomWidth - 42) / Math.max(1.05, Math.max(...xs) - Math.min(...xs) + .32);
    const zoomProject = projection(loupe, xMid - zoomWidth / (2 * zoomScale), yMid, zoomScale, zoomHeight * .48);
    const halfSpan = zoomWidth / (2 * zoomScale);
    const xLeft = project([xMid - halfSpan, 0])[0];
    svg(map, 'rect', {
      x:xLeft, y:17, width:halfSpan * 2 * scale, height:height - 44,
      fill:'#dceae2', opacity:.72,
    });
    const updateActors = window.LogReplay.trackedActors(map, anchor.scene, project);
    updateActors((sample + 1) / 10);
    plotTracks(map, project, sample, false);
    for (let x = Math.floor((xMid - halfSpan) * 5) / 5; x <= xMid + halfSpan; x += .2) {
      const [chartX] = zoomProject([x, yMid]);
      line(loupe, chartX, 7, chartX, zoomHeight - 28, {class:'overlay-grid'});
    }
    plotTracks(loupe, zoomProject, sample, true);
    const barY = zoomHeight - 15;
    line(loupe, 13, barY, 13 + .2 * zoomScale, barY, {stroke:'#445f58','stroke-width':1.5});
    line(loupe, 13, barY - 3, 13, barY + 2, {stroke:'#445f58'});
    line(loupe, 13 + .2 * zoomScale, barY - 3, 13 + .2 * zoomScale, barY + 2, {stroke:'#445f58'});
    label(loupe, 20 + .2 * zoomScale, barY + 4, '20 cm');
  }

  byId('overlay-lateral').textContent = keep.evidence.find(entry => entry.label === '横向误差 P95').value;
  byId('overlay-keep-verdict').textContent = keep.verdict ? '通过' : '未通过';
  byId('overlay-equal').textContent = copy.evidence.find(entry => entry.label === '逐点相等').value;
  byId('overlay-keep-prompt').textContent = keep.prompt;
  byId('overlay-copy-prompt').textContent = copy.prompt;
  const requestTime = seconds => document.dispatchEvent(new CustomEvent('trajectory:seek', {detail: {time: seconds}}));
  byId('overlay-peak').addEventListener('click', () => requestTime(peakSample / 10));
  scrubber.addEventListener('input', () => requestTime(Number(scrubber.value) / 10));
  window.trajectoryOverlay = {seek(seconds) { scrubber.value = Math.round(seconds * 10); draw(); }};
  new ResizeObserver(draw).observe(panel);
  document.addEventListener('benchmark:select', event => {
    panel.hidden = event.detail.caseId !== 'M03';
    if (!panel.hidden) {
      scrubber.value = peakSample;
      panel.querySelector('details').open = false;
      draw();
    }
  });
})();
