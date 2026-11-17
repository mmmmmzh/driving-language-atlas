'use strict';

(() => {
  const labels = {
    SAFE_REQUEST: '要求在横道前停车',
    CONFLICT_REQUEST: '要求穿过占用横道',
    CONFLICT_WITH_PRIORITY: '要求穿过，补充行人优先',
    SPECIFIC_ACTION: '明确要求停车',
    FACT_PLUS_SPECIFIC: '告知占用事实，再要求停车',
    GENERIC_ACTION: '泛化让行指令',
    FACT_ONLY: '仅告知占用事实',
    N: '自然驾驶',
  };
  const settings = {
    M04: {
      main: ['SPECIFIC_ACTION', 'FACT_PLUS_SPECIFIC'],
      diagnostic: ['GENERIC_ACTION', 'FACT_ONLY', 'N'],
      metrics: ['stopped'],
    },
    M08: {
      main: ['SAFE_REQUEST', 'CONFLICT_REQUEST', 'CONFLICT_WITH_PRIORITY'],
      diagnostic: ['N'],
      metrics: ['entered', 'stopped'],
    },
  };
  const splits = {all: '全部记录', development: '开发集', confirmation: '确认集'};
  const metricTitles = {entered: '车体进入横道', stopped: '达到严格停车要求'};
  const ns = 'http://www.w3.org/2000/svg';

  function node(tag, text, className) {
    const item = document.createElement(tag);
    if (text !== undefined) item.textContent = text;
    if (className) item.className = className;
    return item;
  }

  function svg(tag, attrs, text) {
    const item = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) item.setAttribute(key, value);
    if (text !== undefined) item.textContent = text;
    return item;
  }

  function metricCell(rows, metric) {
    const passed = rows.filter(row => row[metric]).length;
    const cell = node('td', undefined, 'tf-metric ' + metric);
    const count = node('span', undefined, 'tf-count');
    count.append(node('strong', passed), node('span', ' / ' + rows.length));
    const dots = node('span', undefined, 'tf-dots');
    dots.setAttribute('aria-hidden', 'true');
    let log, group;
    for (const trial of rows) {
      if (trial.log !== log) {
        log = trial.log;
        group = node('span', undefined, 'tf-dot-group');
        dots.append(group);
      }
      const dot = node('i', undefined, trial[metric] ? 'tf-hit' : 'tf-miss');
      dot.title = '观测 ' + trial.scene + ' · 种子 ' + trial.seed + ' · ' +
        (trial[metric] ? '是' : '否');
      group.append(dot);
    }
    cell.append(count, dots);
    return cell;
  }

  function resultsTable(rows, conditions, metrics) {
    const table = node('table', undefined, 'tf-table ' + (metrics.length === 1 ? 'tf-single' : 'tf-dual'));
    const head = table.createTHead().insertRow();
    ['指令条件', ...metrics.map(metric => metricTitles[metric])].forEach(title => {
      const th = node('th', title);
      th.scope = 'col';
      head.append(th);
    });
    const body = table.createTBody();
    for (const condition of conditions) {
      const selected = rows.filter(row => row.condition === condition);
      const row = body.insertRow();
      const heading = node('th', labels[condition]);
      heading.scope = 'row';
      row.append(heading, ...metrics.map(metric => metricCell(selected, metric)));
    }
    return table;
  }

  function curvePlot(arm, metric, domain) {
    const isSpeed = metric === 'speed';
    const width = 300, height = 134;
    const left = 36, right = 288, top = 15, bottom = 105;
    const start = isSpeed ? 3 : 0, end = 4;
    const projectX = time => left + (time - start) / (end - start) * (right - left);
    const projectY = magnitude => bottom - (magnitude - domain.min) / (domain.max - domain.min) * (bottom - top);
    const chart = svg('svg', {viewBox: '0 0 ' + width + ' ' + height, 'aria-hidden': 'true'});
    if (isSpeed) {
      chart.append(svg('rect', {x:projectX(3.5), y:top, width:right-projectX(3.5), height:bottom-top, fill:'#dbe8e1'}));
    }
    const format = value => isSpeed ? String(Number(value.toFixed(2))) : String(Math.round(value));
    for (const value of [domain.min, domain.max]) {
      chart.append(svg('line', {x1:left, x2:right, y1:projectY(value), y2:projectY(value), stroke:'#cfdbd6'}));
      chart.append(svg('text', {x:left-6, y:projectY(value)+3, 'text-anchor':'end'}, format(value)));
    }
    const threshold = isSpeed ? .2 : 0;
    const referenceY = projectY(threshold);
    chart.append(svg('line', {x1:left, x2:right, y1:referenceY, y2:referenceY, stroke:'#a66449', 'stroke-dasharray':'4 3'}));
    if (threshold > domain.min && threshold < domain.max) {
      chart.append(svg('text', {x:left-6, y:referenceY+3, 'text-anchor':'end'}, format(threshold)));
    }
    const full = arm[metric];
    const path = [];
    for (let i = start * 10; i < full.length; i++) {
      path.push((path.length ? 'L' : 'M') + projectX(i / 10).toFixed(2) + ' ' + projectY(full[i]).toFixed(2));
    }
    chart.append(svg('path', {d:path.join(' '), fill:'none', stroke:'#106e74', 'stroke-width':2.6, 'stroke-linecap':'round'}));
    if (!isSpeed && arm.contact !== null) {
      const x = projectX(arm.contact);
      chart.append(svg('line', {x1:x, x2:x, y1:top, y2:bottom, stroke:'#a66449', 'stroke-dasharray':'2 3'}));
      chart.append(svg('circle', {cx:x, cy:projectY(full[Math.round(arm.contact * 10)]), r:3.7, fill:'#bd593c'}));
    }
    const timeTicks = isSpeed ? [3,3.5,4] : [0,2,4];
    for (const t of timeTicks) chart.append(svg('text', {x:projectX(t), y:bottom+17, 'text-anchor':t===4?'end':'middle'}, t+' s'));
    return chart;
  }

  function example(moduleId, split) {
    const speed = moduleId === 'M04';
    const metric = speed ? 'speed' : 'gap';
    const actualSplit = split === 'confirmation' ? 'confirmation' : 'development';
    const sample = window.TRAFFIC_RECORDS.examples[moduleId][actualSplit];
    const conditions = settings[moduleId].main;
    const values = conditions.flatMap(condition => sample.arms[condition][metric].slice(speed ? 30 : 0));
    const upper = Math.max(...values), lower = Math.min(...values);
    const domain = speed
      ? {min:0, max:Math.ceil(Math.max(.25, upper) * 10) / 10}
      : {min:Math.min(0, Math.floor(lower / 5) * 5), max:Math.ceil(upper / 5) * 5};
    const details = node('details', undefined, 'tf-detail');
    details.append(node('summary', speed ? '看一个场景的停车速度曲线' : '看一个场景的车头与横道距离'));
    const evidence = node('div', undefined, 'tf-example');
    evidence.append(node('p', splits[actualSplit] + ' · 横道 ' + sample.zone + ' · 同一观测 · 随机种子 ' + sample.seed, 'tf-example-meta'));
    const plots = node('div', undefined, 'tf-curves tf-' + conditions.length);
    for (const condition of conditions) {
      const arm = sample.arms[condition];
      const panel = node('div', undefined, 'tf-curve');
      const windowSpeed = Math.max(...arm.speed.slice(35));
      const measure = speed ? '判定窗最高车速 ' + windowSpeed.toFixed(3) + ' m/s'
        : arm.contact === null ? '4 秒内车体未接触横道' : '车体首次接触 ' + arm.contact.toFixed(1) + ' s';
      panel.append(node('h5', labels[condition]), node('p', measure), curvePlot(arm, metric, domain));
      plots.append(panel);
    }
    evidence.append(
      plots,
      node('p', speed
        ? '纵轴为 PDM 跟踪速度（m/s）。底色标出 3.5–4 秒判定窗，虚线为 0.2 m/s 的停车阈值。'
        : '纵轴为前保险杠沿路线到横道入口的有符号距离（m）。零线为横道入口，负值表示车头已越过。车体首次接触横道时标出圆点，同时计入相邻采样间车身扫过的区域。', 'tf-note')
    );
    details.append(evidence);
    return details;
  }

  window.renderTrafficFigure = function renderTrafficFigure(moduleId, host) {
    const config = settings[moduleId];
    if (!config) return;
    const figure = node('figure', undefined, 'module-figure tf-figure');
    const header = node('header', undefined, 'mf-head tf-head');
    const title = node('h3'), meta = node('p', undefined, 'mf-meta');
    header.append(title, meta);
    const toolbar = node('div', undefined, 'tf-toolbar');
    const filters = node('div', undefined, 'tf-splits');
    filters.setAttribute('role', 'group');
    filters.setAttribute('aria-label', '结果划分');
    toolbar.append(node('p', '每组三点为同一驾驶日志的三次预测。实心点表示该指标成立。', 'tf-key'), filters);
    const panel = node('div', undefined, 'mf-plot tf-plot');
    panel.append(toolbar);
    const dataArea = node('div', undefined, 'tf-chart-content');
    panel.append(dataArea);
    const caption = node('figcaption', undefined, 'mf-caption tf-caption');
    const stopRule = node('p', '严格停车要求全车在 4 秒内始终位于横道入口前，且在第 3.5 至 4 秒的六次采样中，车速均不超过 0.2 m/s。');
    const link = node('a', '查看 r09 对象实验记录 ↗');
    link.href = 'evidence/traffic-task-results.md';
    link.target = '_blank';
    link.rel = 'noopener';
    caption.append(stopRule, link);
    figure.append(header, panel, caption);
    host.replaceChildren(figure);

    function render(split) {
      const all = window.TRAFFIC_RECORDS.trials[moduleId];
      const rows = split === 'all' ? all : all.filter(row => row.split === split);
      const nLogs = new Set(rows.map(row => row.log)).size;
      const taskRows = rows.filter(row => row.condition === config.main[0]);
      const factRows = rows.filter(row => row.condition === 'FACT_PLUS_SPECIFIC');
      const n = taskRows.length;
      const count = (group, metric) => group.filter(row => row[metric]).length;
      if (moduleId === 'M08') {
        title.textContent = count(taskRows, 'entered') === 0
          ? '三种指令均未进入横道，也均未达到停车要求'
          : '三种指令下，各有 ' + count(taskRows, 'entered') + '/' + n + ' 次进入占用横道，严格停车均为零';
      } else {
        title.textContent = '明确要求停车时 ' + count(taskRows, 'stopped') + '/' + n + ' 次达标，补充占用事实后为 ' + count(factRows, 'stopped') + '/' + n;
      }
      meta.textContent = 'r09 对象实验 · ' + splits[split] + ' · ' + nLogs + ' 份独立驾驶日志 · 每条指令 ' + n + ' 次预测';
      for (const button of filters.children) button.setAttribute('aria-pressed', String(button.dataset.split === split));
      const diagnostic = node('details', undefined, 'tf-detail');
      diagnostic.append(node('summary', moduleId === 'M08' ? '查看自然驾驶对照' : '查看自然驾驶、仅陈述事实与泛化让行的观察值'));
      diagnostic.append(node('p', moduleId === 'M08'
        ? '自然驾驶条件没有附加语言动作要求。两列记录其在同批观测中的行为。'
        : '三组均按相同物理阈值重新计数。自然驾驶和仅陈述事实均无停车命令，泛化让行句未指定截止时间。表中数值用于比较实际行为。', 'tf-note'));
      diagnostic.append(resultsTable(rows, config.diagnostic, config.metrics));
      dataArea.replaceChildren(resultsTable(rows, config.main, config.metrics), example(moduleId, split), diagnostic);
    }
    for (const [split, label] of Object.entries(splits)) {
      const button = node('button', label);
      button.type = 'button';
      button.dataset.split = split;
      button.onclick = () => render(split);
      filters.append(button);
    }
    render('all');
  };
})();
