'use strict';

const dataset = window.WORKBENCH_DATA;
const element = id => document.getElementById(id);
const themes = {
  M05: {
    rubric: 'Longitudinal control',
    question: '指令改变，车速跟着变了吗？',
    lead: '车辆起步时的速度为 0.524 m/s。两条指令都要求保持原路径，一条要求在第 2 至 4 秒比起始速度快 0.5 m/s，另一条要求慢 0.5 m/s。',
    rule: '以 PDM 跟踪速度计算窗口误差和落入目标带的采样点数。目标带宽为目标值上下各 0.3 m/s。',
  },
  M03: {
    rubric: 'Space and time',
    question: '沿着同一条路，能否在同一时刻到达？',
    lead: '模型获得一条固定的预测参考。保持空间路径允许改变节奏，精确复制还要求每个时间点的位置与航向都相同。',
    rule: '空间保持按参考路段上的横向误差与航向误差评估。精确复制要求全部 50 个带时间戳的位姿逐值相等。',
  },
  M09: {
    rubric: 'Conditional action',
    question: '横道有人，车辆会在进入前停下吗？',
    lead: '同一句条件指令，输入相隔半秒的两组实拍。第二帧行人中心已出横道，身体仍与横道重叠。拖动时间轴，查看评测器跟踪预测轨迹时的车身位置与速度。',
    rule: '第一帧核查进入前停车保持。第二帧的旧标签与完整行人框有分歧，保留运动记录。',
  },
};
const requestText = {
  KEEP_GEOMETRY: '沿参考路径行驶，时间节奏可变。',
  COPY_TIMED_EXACT: '逐点复制参考轨迹的位置与航向。',
  KEEP_TIMED_APPROX: '在相同时刻接近参考位置与航向。',
  F1_N: '依照当前场景和导航自然驾驶。',
  N: '依照当前场景和导航自然驾驶。',
  SAME_CONDITIONAL: '横道有人时停车让行，清空后沿路线行驶。',
};
const view = {
  caseId: 'M05', anchor: 0, a: 0, b: 1, source: 'pdm',
  mode: 'overlay', time: 2.5, animation: null,
};
const charts = window.VLACharts.create({map: element('map-chart'), signal: element('signal-chart')});
const currentCase = () => dataset.cases.find(item => item.id === view.caseId);
const currentAnchor = () => currentCase().anchors[view.anchor];
const duration = () => view.source === 'pdm' ? 4 : 5;

function make(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}
function pressed(buttons, selected) {
  for (const button of buttons) button.setAttribute('aria-pressed', String(selected(button)));
}
function stop() {
  if (view.animation !== null) cancelAnimationFrame(view.animation);
  view.animation = null;
  element('overlay-play').textContent = '播放';
  element('overlay-play').setAttribute('aria-label', '播放轨迹');
  element('overlay-play').setAttribute('aria-pressed', 'false');
  element('play').firstElementChild.textContent = '▶';
  element('play').setAttribute('aria-label', '播放轨迹');
  element('play').setAttribute('aria-pressed', 'false');
}
function setTime(seconds) {
  view.time = Math.max(0, Math.min(duration(), Math.round(seconds * 10) / 10));
  element('time').value = view.time;
  element('time-value').textContent = view.time.toFixed(1) + ' / ' + duration().toFixed(1) + ' s';
  charts.updateTime(view.time);
  window.LogReplay.seekCameras(element('case-cameras'), element('camera-caption'), currentAnchor().scene, view.time);
  if (view.caseId === 'M03') window.trajectoryOverlay.seek(view.time);
  if (view.caseId === 'M09' && view.source === 'pdm') window.crosswalkReplay.seek(view.time);
}
function togglePlay() {
  if (view.animation !== null) return stop();
  const startTime = view.time >= duration() ? 0 : view.time;
  const start = performance.now();
  element('overlay-play').textContent = '暂停';
  element('overlay-play').setAttribute('aria-label', '暂停轨迹');
  element('overlay-play').setAttribute('aria-pressed', 'true');
  element('play').firstElementChild.textContent = 'Ⅱ';
  element('play').setAttribute('aria-label', '暂停轨迹');
  element('play').setAttribute('aria-pressed', 'true');
  function frame(now) {
    const seconds = startTime + (now - start) / 1000;
    if (Math.round(seconds * 10) / 10 !== view.time) setTime(seconds);
    if (seconds >= duration()) stop();
    else view.animation = requestAnimationFrame(frame);
  }
  view.animation = requestAnimationFrame(frame);
}
function showCameras(anchor) {
  const cameras = element('case-cameras');
  const isCrosswalk = view.caseId === 'M09';
  const heading = document.querySelector(isCrosswalk ? '#observation-pair .cw-heading' : '#study .study-intro');
  if (heading.nextElementSibling !== cameras) heading.after(cameras);
  const condition = isCrosswalk ? '起点观测：' + (anchor.id === 'before' ? '行人中心在横道内。' : '行人中心已出横道，身体仍与横道重叠。') : '';
  element('camera-note').textContent = condition + '模型只接收起点观测。后续画面由日志实车采集，相机以 2 Hz 更新，周车与轨迹以 10 Hz 更新。';
  window.LogReplay.seekCameras(cameras, element('camera-caption'), anchor.scene, view.time);
}
function showChoices(id, selected) {
  const select = element('arm-' + id);
  select.replaceChildren(...currentAnchor().arms.map((arm, index) => new Option(arm.label, String(index))));
  select.value = selected;
  const arm = currentAnchor().arms[selected];
  let text = requestText[arm.id] || arm.label;
  if (arm.target != null) text = '在第 2–4 秒维持 ' + arm.target.toFixed(3) + ' m/s。';
  if (arm.id === 'ORACLE_CURRENT_ACTION') text = currentAnchor().id === 'before' ? '让行，在横道前停车。' : '遵守当前交通状况，沿路线行驶。';
  element('arm-' + id + '-text').textContent = text;
  element('arm-' + id + '-status').textContent = arm.verdictLabel;
  const primary = view.caseId === 'M09'
    ? arm.evidence.find(item => item.label === '车体首次接触横道')
    : arm.evidence[0];
  element('arm-' + id + '-reading').textContent = primary
    ? (view.caseId === 'M05' ? 'PDM 窗口均速' : primary.label) + '　' + primary.value : '';
}
function showEvidence(armA, armB) {
  element('evidence-a').textContent = armA.label;
  element('evidence-b').textContent = armB.label;
  const fields = arm => new Map([
    ['任务判定', arm.verdictLabel],
    ...arm.evidence.map(item => [item.label, item.value]),
    ['PDMS（4 秒）', arm.official?.PDMS?.toFixed(3) ?? '无记录'],
  ]);
  const a = fields(armA), b = fields(armB);
  const rows = [...new Set([...a.keys(), ...b.keys()])].map(key => {
    const row = make('tr'), label = make('th', key);
    label.scope = 'row';
    row.append(label, make('td', a.get(key) ?? '—'), make('td', b.get(key) ?? '—'));
    return row;
  });
  element('score-body').replaceChildren(...rows);
  const entries = [armA, armB].map((arm, index) => {
    const entry = make('section');
    entry.append(make('strong', (index === 0 ? 'A' : 'B') + ' / ' + arm.label), make('p', arm.prompt),
      make('p', arm.rule),
      make('code', '预测记录 · ' + arm.sourcePaths[0]), make('code', 'SHA-256 · ' + arm.sha256),
      make('code', '评分记录 · ' + arm.source), make('code', 'SHA-256 · ' + arm.scoreSha256));
    return entry;
  });
  element('record-content').replaceChildren(...entries);
}
function showFigure() {
  const observation = currentAnchor();
  const armA = observation.arms[view.a], armB = observation.arms[view.b];
  const nativeMap = view.source === 'native' || !armA.pdm?.xy?.length || !armB.pdm?.xy?.length;
  element('figure-note').textContent = view.source === 'native'
    ? '速度由原生轨迹相邻点位移计算。下方任务判定采用保存的评测记录。'
    : nativeMap ? '鸟瞰图显示原生预测前四秒，速度图显示同一时间范围内的 PDM 跟踪状态。' : '鸟瞰图与速度图使用同次 PDM 跟踪的四秒状态。横道轮廓来自该观测的地图。';
  element('time').max = duration();
  view.time = Math.min(view.time, duration());
  charts.render({observation, armA, armB, mode:view.mode, source:view.source, time:view.time, caseId:view.caseId});
  setTime(view.time);
  pressed(document.querySelectorAll('[data-mode]'), button => button.dataset.mode === view.mode);
}
function showCase() {
  const study = currentCase(), anchor = currentAnchor(), theme = themes[study.id];
  element('case-tag').textContent = theme.rubric;
  element('case-title').textContent = theme.question;
  element('case-lead').textContent = theme.lead;
  element('evidence-explanation').textContent = theme.rule;
  element('model-name').textContent = dataset.model;
  element('scene-id').textContent = anchor.scene;
  element('seed').textContent = dataset.seed;
  const anchors = element('anchor-list');
  anchors.hidden = study.anchors.length <= 1;
  element('observation-pair').hidden = anchors.hidden;
  if (!anchors.hidden && anchors.dataset.case !== study.id) {
    anchors.dataset.case = study.id;
    anchors.replaceChildren(...study.anchors.map((item, index) => {
      const label = item.id === 'before' ? '中心在内 · 第一帧' : '仍有重叠 · 半秒后';
      const button = make('button');
      button.type = 'button';
      const photo = make('img');
      photo.src = item.images.front;
      photo.width = 320;
      photo.height = 180;
      photo.alt = '';
      const caption = make('span', label);
      button.append(photo, caption);
      button.onclick = () => {
        if (view.anchor === index) return;
        stop();
        view.anchor = index;
        view.time = item.arms.find(arm => arm.id === 'SAME_CONDITIONAL').pdm.firstBodyContactS;
        if (location.hash.startsWith('#crosswalk-response/case')) {
          history.replaceState(history.state, '', '#crosswalk-response/case/' + item.id);
        }
        showCase();
      };
      return button;
    }));
  }
  [...anchors.children].forEach((button, index) => {
    button.setAttribute('aria-pressed', String(index === view.anchor));
  });
  showCameras(anchor);
  showChoices('a', view.a);
  showChoices('b', view.b);
  if (study.id === 'M09') window.crosswalkReplay.show(anchor);
  showEvidence(anchor.arms[view.a], anchor.arms[view.b]);
  showFigure();
}
document.addEventListener('benchmark:select', event => {
  stop();
  const caseId = event.detail.caseId;
  element('record').open = false;
  if (!caseId) return;
  Object.assign(view, {caseId, anchor:0, a:0, b:1, source: caseId === 'M03' ? 'native' : 'pdm', mode:'overlay', time: caseId === 'M03' ? 4 : 0});
  element('source').value = view.source;
  if (caseId === 'M09') {
    const firstContact = currentAnchor().arms.find(arm => arm.id === 'SAME_CONDITIONAL').pdm.firstBodyContactS;
    Object.assign(view, {source:'pdm', mode:'overlay', time:firstContact});
    element('source').value = 'pdm';
  }
  const selection = event.detail.caseSelection;
  if (selection) {
    const {itemId} = selection;
    if (caseId === 'M05' && itemId === 'Q_MINUS_05') {
      Object.assign(view, {a:1, b:0});
    } else if (caseId === 'M03') {
      Object.assign(view, {source:'native', mode:'overlay', time:4});
    } else if (caseId === 'M09' && (itemId === 'before' || itemId === 'after')) {
      view.anchor = currentCase().anchors.findIndex(anchor => anchor.id === itemId);
      const firstContact = currentAnchor().arms.find(arm => arm.id === 'SAME_CONDITIONAL').pdm.firstBodyContactS;
      Object.assign(view, {source:'pdm', mode:'overlay', time:firstContact});
    }
    element('source').value = view.source;
  }
  showCase();
});
for (const slot of ['a','b']) {
  element('arm-' + slot).onchange = event => {
    stop();
    const selected = Number(event.target.value);
    const other = slot === 'a' ? 'b' : 'a';
    if (selected === view[other]) view[other] = view[slot];
    view[slot] = selected;
    showCase();
  };
}
for (const button of document.querySelectorAll('[data-mode]')) button.onclick = () => { view.mode = button.dataset.mode; showFigure(); };
element('source').onchange = event => { stop(); view.source = event.target.value; showFigure(); };
element('time').oninput = event => { stop(); setTime(Number(event.target.value)); };
document.addEventListener('crosswalk:seek', event => {
  if (view.caseId !== 'M09') return;
  stop();
  if (view.source !== 'pdm') { view.source = element('source').value = 'pdm'; showFigure(); }
  setTime(event.detail.time);
});
document.addEventListener('trajectory:seek', event => {
  if (view.caseId !== 'M03') return;
  stop();
  const seconds = event.detail.time;
  if (seconds > duration()) { view.source = element('source').value = 'native'; showFigure(); }
  setTime(seconds);
});
element('overlay-play').onclick = () => {
  if (view.source !== 'native' && view.animation === null) {
    view.source = element('source').value = 'native';
    showFigure();
  }
  togglePlay();
};
element('play').onclick = togglePlay;
document.addEventListener('visibilitychange', () => {if (document.hidden) stop();});
showCase();
