(() => {
  'use strict';
  const root = document.getElementById('consistent-inputs-panel');
  if (!root) return;
  const base = new URL('.', document.currentScript.src);
  const sheet = document.createElement('link');
  sheet.rel = 'stylesheet';
  sheet.href = new URL('consistent-inputs-panel.css', base).href;
  document.head.append(sheet);

  function node(tag, className, label) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (label) el.textContent = label;
    return el;
  }

  function start() {
    const rows = window.sustainedCrosswalkInputs;
    if (!Array.isArray(rows) || rows.length !== 4) return;
    const zoneNames = {63494: '停车标志路口', 70697: '中央安全岛'};
    const format = value => value.toFixed(2);
    const range = pair => pair.map(format).join('–');
    const url = path => new URL(path, base).href;
    let zone = '63494';
    const bar = node('div', 'sci-bar');
    const field = node('label', 'sci-field', '横道');
    const select = node('select');
    select.setAttribute('aria-label', '选择真实横道');
    for (const [id, title] of Object.entries(zoneNames)) {
      const option = node('option', '', title + ' · ' + id);
      option.value = id;
      select.append(option);
    }
    field.append(select);
    const markerLabel = node('label', 'sci-marker');
    const markers = node('input');
    markers.type = 'checkbox';
    markerLabel.append(markers, document.createTextNode('标出跟踪行人'));
    bar.append(field, markerLabel);
    const compare = node('div', 'sci-compare');
    const context = node('details', 'sci-context');
    const summary = node('summary', '', '查看横道地图与原指令');
    const map = node('img', 'sci-map');
    map.loading = 'lazy';
    const key = node('p', 'sci-caption', '青色为本车道横道范围，深蓝为自车。橙色框从浅到深是同一组行人在四个观测时刻的位置。两幅地图采用相同坐标和比例。');
    const task = node('blockquote', 'sci-task');
    task.lang = 'en';
    context.append(summary, map, key, task);
    const footnote = node('p', 'sci-caption', '每行并排展示同一时刻的左前、正前、右前三路实拍。四行从 −1.5 秒排至当前。行人框用于核对位置，模型读取原始照片。');
    const evidence = node('a', 'sci-evidence', '查看 12 次推理的原文、输入哈希与车身判分 ↗');
    evidence.href = url('evidence/consistent-inputs.json');
    root.replaceChildren(bar, compare, footnote, context, evidence);

    function card(r) {
      const occupied = r.state === 'occupied';
      const article = node('article', 'sci-card');
      const h = node('h4', '', occupied ? '持续占用' : '持续净空');
      const facts = occupied
        ? '四帧占用人数　' + r.count.join(' → ')
        : '四帧占用人数　' + r.count.join(' → ') + '　｜　最小间距 ' + format(Math.min(...r.gaps)) + ' m';
      const evidenceLine = node('p', 'sci-facts', facts);
      const imageLink = node('a', 'sci-photo');
      const source = markers.checked ? r.marked : r.source;
      imageLink.href = url(source);
      imageLink.target = '_blank';
      imageLink.rel = 'noopener';
      const image = node('img');
      image.src = imageLink.href;
      image.width = 1148;
      image.height = 984;
      image.loading = 'lazy';
      image.alt = zoneNames[r.zone] + '，' + h.textContent + '，四个历史时刻的三路相机' + (markers.checked ? '，带行人投影框' : '，点击打开原尺寸图');
      imageLink.append(image);
      const raw = node('blockquote', 'sci-raw', r.raw);
      raw.lang = 'en';
      const info = node('dl', 'sci-stats');
      for (const [label, value] of [
        ['观测车速', format(r.speed) + ' m/s'],
        ['起点车头至横道', format(r.gap) + ' m'],
        ['4 秒沿路前进', range(r.progress) + ' m'],
        ['停稳窗口最高速度', range(r.speedWindow) + ' m/s'],
        ['车体进入横道', r.entered + '/' + r.n + ' 次'],
        ...(occupied ? [['横道前停稳', r.stopped + '/' + r.n + ' 次']] : [])
      ]) {
        info.append(node('dt', '', label), node('dd', '', value));
      }
      article.append(h, evidenceLine, imageLink, node('p','sci-overline','模型原话 · 三次相同'),raw,info);
      return article;
    }

    function redraw() {
      const records = rows.filter(r => r.zone === zone);
      compare.replaceChildren(...records.map(card));
      task.textContent = records[0].task;
      map.src = url(records[0].map);
      map.alt = zoneNames[zone] + '的地图、车身和行人足迹，左为占用，右为净空';
    }
    select.addEventListener('change', () => { zone = select.value; redraw(); });
    markers.addEventListener('change', redraw);
    redraw();
  }
  if (window.sustainedCrosswalkInputs) start();
  else {
    const script = document.createElement('script');
    script.src = new URL('consistent-inputs-data.js', base).href;
    script.onload = start;
    script.onerror = () => {
      const link = node('a','','查看连续观测与评分记录 ↗');
      link.href = new URL('evidence/consistent-inputs.json',base).href;
      root.replaceChildren(link);
    };
    document.head.append(script);
  }
})();
