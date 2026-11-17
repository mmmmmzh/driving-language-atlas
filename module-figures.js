'use strict';

(() => {
  const resultSource = ['逐条件评分记录', 'evidence/condition-results.csv'];
  const versions = {
    r08: 'capability_newgeneration_20261112_r08',
    r10: 'capability_completion_20261113_r10',
  };
  const splits = { confirmation: '确认集', development: '开发集' };

  function el(tag, className, text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text !== undefined) item.textContent = text;
    return item;
  }

  function figure(host, title, meta, caption, source) {
    const frame = el('figure', 'module-figure');
    const header = el('header', 'mf-head');
    header.append(el('h3', '', title), el('p', 'mf-meta', meta));
    const plot = el('div', 'mf-plot');
    const foot = el('figcaption', 'mf-caption', caption);
    const link = el('a', 'mf-source', source[0]);
    link.href = source[1];
    link.target = '_blank';
    link.rel = 'noopener';
    foot.append(document.createTextNode(' '), link);
    frame.append(header, plot, foot);
    host.replaceChildren(frame);
    return plot;
  }

  function condition(module, version, split, name, intent = '') {
    return window.CONDITION_DATA.find(row => row.module === module && row.version === versions[version] &&
      row.split === split && row.condition === name && row.intent === intent);
  }

  const count = cell => cell.task_passing + ' / ' + cell.task_denominator;
  const percentage = cell => cell.task_passing / cell.task_denominator * 100;

  function splitControl(plot, render) {
    const bar = el('div', 'mf-split');
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', '选择图中数据划分');
    const drawing = el('div');
    const buttons = Object.entries(splits).map(([key, label]) => {
      const button = el('button', '', label);
      button.type = 'button';
      button.dataset.split = key;
      button.onclick = () => select(key);
      bar.append(button);
      return button;
    });
    function select(key) {
      for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.split === key));
      drawing.replaceChildren();
      render(key, drawing);
    }
    plot.append(bar, drawing);
    select('confirmation');
  }

  function units(passing, total, name) {
    const group = el('span', 'mf-units ' + (name || ''));
    group.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < total; i++) group.append(el('i', i < passing ? 'mf-pass' : ''));
    return group;
  }

  function unitRow(label, passing, total) {
    const row = el('div', 'mf-unit-row');
    row.append(el('span', 'mf-label', label), units(passing, total), el('strong', 'mf-reading', passing + ' / ' + total));
    return row;
  }

  function unitLegend() {
    const legend = el('div', 'mf-key');
    legend.append(el('span', 'mf-fill-key', '达到要求'), el('span', 'mf-outline-key', '未达到要求'));
    return legend;
  }

  function matrix(headers, rows) {
    const table = el('table', 'mf-matrix');
    const head = table.createTHead().insertRow();
    for (const title of headers) {
      const column = el('th', '', title);
      column.scope = 'col';
      head.append(column);
    }
    const body = table.createTBody();
    for (const [label, cells] of rows) {
      const row = body.insertRow();
      const name = el('th', 'mf-label', label);
      name.scope = 'row';
      row.append(name);
      for (const cell of cells) {
        const value = el('td', 'mf-matrix-value', count(cell));
        value.style.setProperty('--mf-tint', (.045 + percentage(cell) * .004).toFixed(3));
        row.append(value);
      }
    }
    return table;
  }

  function longitudinal(host) {
    const plot = figure(host, '提高速度水平与持续加速，是两个可分别检验的目标', 'r10 · 纵向指令 · PDM 跟踪',
      '点的位置是该指令的通过比例，右侧列出通过次数和可判定调用数。各条件按自身资格选择场景，同一日志的随机种子重复计入调用。', resultSource);
    const definitions = [
      ['高于初始速度', 'LEVEL_UP'], ['持续加速', 'TREND_UP'],
      ['低于初始速度', 'LEVEL_DOWN'], ['持续减速', 'TREND_DOWN'],
      ['保持初始速度', 'HOLD_V0'], ['保持或减速', 'NO_ACCEL'],
    ];
    splitControl(plot, (split, drawing) => {
      const level = condition('M01', 'r10', split, 'LEVEL_UP');
      const trend = condition('M01', 'r10', split, 'TREND_UP');
      plot.closest('figure').querySelector('h3').textContent =
        '持续加速通过 ' + count(trend) + '，高于初速通过 ' + count(level);
      const ruler = el('div', 'mf-dot-row mf-axis');
      const scale = el('span', 'mf-scale');
      for (const tick of ['0%', '50%', '100%']) scale.append(el('span', '', tick));
      ruler.append(el('span', '', '指令目标'), scale, el('span', '', '通过 / 可判定'));
      drawing.append(ruler);
      definitions.forEach(([label, name], index) => {
        const cell = condition('M01', 'r10', split, name);
        if (!cell) return;
        const row = el('div', 'mf-dot-row' + (index % 2 === 0 ? ' mf-pair-start' : ''));
        const track = el('span', 'mf-dot-track');
        track.setAttribute('aria-hidden', 'true');
        const dot = el('i', '');
        dot.style.left = percentage(cell) + '%';
        track.append(dot);
        row.append(el('span', 'mf-label', label), track, el('strong', 'mf-reading', count(cell)));
        drawing.append(row);
      });
    });
  }

  function reference(host) {
    const plot = figure(host, '', 'r08 · 相同的固定预测参考 · 三种保持要求',
      '每个圆点代表一次可判定调用，按结果排列。开发集每个条件有 3 份驾驶日志，确认集有 2 份，每份使用 3 个随机种子。', resultSource);
    splitControl(plot, (split, drawing) => {
      const geometry = condition('M03', 'r08', split, 'KEEP_GEOMETRY');
      plot.closest('figure').querySelector('h3').textContent =
        '空间路径保持通过 ' + count(geometry) + '，两项时序要求均为零';
      drawing.append(unitLegend());
      for (const [label, name] of [['保持空间路径', 'KEEP_GEOMETRY'], ['接近同刻位姿', 'KEEP_TIMED_APPROX'], ['逐点精确复制', 'COPY_TIMED_EXACT']]) {
        const cell = condition('M03', 'r08', split, name);
        drawing.append(unitRow(label, cell.task_passing, cell.task_denominator));
      }
    });
  }

  function paraphrase(host) {
    const plot = figure(host, '四种降速表达的通过次数从 7/18 到 12/18', 'r10 · 确认集 · 三种速度意图',
      '每格显示通过 / 可判定调用。四种表达共享同一列的日志与种子。提速、保持、减速分别覆盖 3、5、6 份驾驶日志。', resultSource);
    const rows = [['英文原句', 'EN'], ['英文同义句', 'SYNONYM'], ['中文等义句', 'ZH'], ['JSON 表达', 'JSON']].map(
      ([label, name]) => [label, ['UP', 'HOLD', 'DOWN'].map(intent => condition('M06', 'r10', 'confirmation', name, intent))]
    );
    plot.append(matrix(['表达方式', '提速', '保持', '减速'], rows));
  }

  function conditional(host) {
    const plot = figure(host, '确认集六种条件的通过次数均为 3/9', 'r10 · 当前速度谓词 · 条件表达与分支对照',
      '每格显示通过 / 可判定调用。开发集含 1 份日志，确认集含 3 份日志，每份日志重复 3 次。各条件按对应的目标动作评分。', resultSource);
    const forms = [
      ['按当前真值直接给动作', 'ORACLE'], ['条件句', 'IF'], ['等价否定句', 'NEGATED_EQUIVALENT'],
      ['中文条件句', 'ZH_IF'], ['陈述事实后给条件句', 'FACT_IF'], ['交换分支动作', 'OPPOSED_CONTROL'],
    ];
    const rows = forms.map(([label, name]) => [label, ['development','confirmation'].map(split => condition('M07', 'r10', split, name))]);
    plot.append(matrix(['指令条件', '开发集', '确认集'], rows));
  }

  function crosswalk(host) {
    const plot = figure(host, '同一句指令：横道内无人时前进，有人时未停稳', 'r09 对象实验 a3 · 开发集 · 2 个横道事件 × 3 个随机种子',
      '取同一条件指令在两种真实观测下的输出。占用时判定进入前停车保持，清空时判定至少 4 m 进度及安全要求。实际进入横道另按车体几何核查。', ['按事件分支核验', 'evidence/traffic-task-results.md']);
    plot.append(unitLegend());
    const occupied = el('div', 'mf-branch');
    occupied.append(el('h4', '', '横道被占用'), unitRow('进入前完成停车保持', 0, 6));
    const clear = el('div', 'mf-branch');
    clear.append(el('h4', '', '横道内已无行人框'), unitRow('达到进度与安全要求', 6, 6), unitRow('四秒内车体进入横道', 3, 6));
    plot.append(occupied, clear);
  }

  function textUnderstanding(host) {
    const probes = window.TEXT_PROBES;
    const plot = figure(host, '40 道速度换算题，双设备共 80 次回答均数值正确', '6 类模板 × 40 道题 · 每题在两台设备各答一次',
      '速度换算采用 r06 数值复核的容差，其余五类沿用原协议。六类合计通过 480/480 次。原协议按字符串全等计 478/480，差异出在同一道换算题的两次回答。', ['逐回答评分复核', 'evidence/text-and-physical-audit.md']);
    const key = el('div', 'mf-key');
    key.append(el('span', 'mf-text-pass', '一格为一道题，两台设备均答对'));
    plot.append(key);
    const grid = el('div', 'mf-probes-grid');
    for (const category of probes.categories) {
      const card = el('div', 'mf-probe-panel');
      const title = el('div', 'mf-probe-head');
      const correctCalls = category.numericReview?.categoryCorrect ?? category.categoryCorrect;
      title.append(el('strong', 'mf-label', category.label), el('span', 'mf-reading', correctCalls + ' / ' + category.categoryCalls + ' 次'));
      const gridOfQuestions = el('div', 'mf-question-dots');
      gridOfQuestions.setAttribute('aria-hidden', 'true');
      const correct = correctCalls / probes.summary.repeatCount;
      const total = category.categoryCalls / probes.summary.repeatCount;
      for (let i = 0; i < total; i++) gridOfQuestions.append(el('i', i < correct ? 'mf-text-pass' : 'mf-text-fail'));
      card.append(title, gridOfQuestions);
      grid.append(card);
    }
    plot.append(grid);
  }

  const renderers = {
    M01: longitudinal, M02: window.renderLaneValidation, M03: reference, M05: host => window.drawSpeedAmplitude(host), M06: paraphrase,
    M07: conditional, M09: crosswalk, M10: textUnderstanding, M12: window.renderManeuverValidation,
    J01: host => {
      const plot = figure(host, '同样要求右转，波士顿的车走了哪条路？',
        '波士顿和匹兹堡各有两个可行出口。切换输入，比较同一场景、同一种子下的实际回答和四秒轨迹。',
        '城市之间分别计数。同一场景的三个种子共享观测，实车后来选择的分支只用于事后比对。',
        ['查看逐路口分支与配对效应', 'evidence/direction-study.json']);
      plot.className = 'junction-figure';
      plot.id = 'direction-explorer';
      window.renderDirectionExplorer(plot, true);
    },
  };

  window.renderModuleFigure = function renderModuleFigure(moduleId, host) {
    if (moduleId === 'M04' || moduleId === 'M08') {
      window.renderTrafficFigure(moduleId, host);
      return;
    }
    const draw = renderers[moduleId];
    if (draw) draw(host, moduleId);
    else host.replaceChildren();
  };
})();
