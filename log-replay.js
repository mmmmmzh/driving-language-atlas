/* Both clocks are measured from the prediction anchor. Camera groups use their lidar
   timestamps, while each image retains its own shutter timestamp and original SHA. */
(() => {
  'use strict';
  const names = {left:'左前', front:'正前', right:'右前'};

  function frameAt(frames, stamp, toleranceUs) {
    // A nominal 2.0 s tick can correspond to 2.000336 s on the sensor clock.
    let frame = frames[0];
    for (const next of frames) {
      if (next.timestampUs > stamp + toleranceUs) break;
      frame = next;
    }
    return frame;
  }

  function seekCameras(group, caption, anchor, seconds) {
    const scene = window.LOGGED_SCENES[anchor];
    if (!scene) return;
    const stamp = scene.timestampUs + seconds * 1e6;
    const frame = frameAt(scene.cameras, stamp, 3000);
    const frameTime = (frame.timestampUs - scene.timestampUs) / 1e6;
    const gap = seconds - frameTime >= .497;
    const sceneChanged = group.dataset.scene !== anchor;
    group.dataset.scene = anchor;
    if (sceneChanged || group.dataset.token !== frame.token) {
      group.dataset.token = frame.token;
      group.dataset.timestampUs = frame.timestampUs;
      for (const img of group.querySelectorAll('[data-camera-view]')) {
        const view = img.dataset.cameraView, shot = frame.views[view];
        img.src = shot.src;
        img.dataset.sha256 = shot.sha256;
        img.dataset.timestampUs = shot.timestampUs;
        img.alt = names[view] + '相机实拍，日志帧 ' + frameTime.toFixed(1) + ' 秒';
        const link = img.closest('a');
        if (link) link.href = shot.src;
        const offsetMs = (shot.timestampUs - frame.timestampUs) / 1000;
        img.title = names[view] + ' · 采集时刻 ' + shot.timestampUs + ' µs（相对该组雷达帧 ' + offsetMs.toFixed(1) + ' ms）';
      }
    }
    const kind = frame.token === anchor ? '模型输入' : '日志实拍';
    caption.textContent = '对照 ' + seconds.toFixed(1) + ' s　/　' + kind + ' ' + frameTime.toFixed(1) + ' s' +
      (gap ? ' · 当前相机采样缺失，保留前帧' : '');
    group.dataset.missingSample = String(gap);
  }

  function trackedActors(parent, sceneKey, project) {
    const scene = window.LOGGED_SCENES[sceneKey];
    const layer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    layer.setAttribute('class', 'logged-actors');
    parent.append(layer);
    if (!scene) return () => {};
    return seconds => {
      const stamp = scene.timestampUs + seconds * 1e6;
      const frame = frameAt(scene.states, stamp, 3000);
      if (layer.dataset.token === frame.token) return;
      layer.dataset.token = frame.token;
      layer.dataset.timestampUs = frame.timestampUs;
      layer.replaceChildren();
      for (const [id, kind, x, y, yaw, length, width] of frame.actors) {
        const corners = [[1,1],[1,-1],[-1,-1],[-1,1]].map(([front,left]) => {
          const dx = front * length / 2, dy = left * width / 2;
          return project([x + Math.cos(yaw)*dx - Math.sin(yaw)*dy, y + Math.sin(yaw)*dx + Math.cos(yaw)*dy]);
        });
        const shape = document.createElementNS(layer.namespaceURI, 'polygon');
        shape.dataset.track = id;
        shape.dataset.x = x;
        shape.dataset.y = y;
        shape.setAttribute('points', corners.map(p => p.map(v => v.toFixed(2)).join(',')).join(' '));
        shape.setAttribute('fill', kind === 'pedestrian' ? '#c8a2b2' : '#b8cbcc');
        shape.setAttribute('stroke', kind === 'pedestrian' ? '#80546a' : '#789497');
        shape.setAttribute('stroke-width', '1');
        layer.append(shape);
      }
    };
  }

  window.LogReplay = {seekCameras, trackedActors};
})();
