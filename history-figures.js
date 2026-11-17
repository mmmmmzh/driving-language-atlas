'use strict';

(() => {
  // Figure IDs match the archived studies in benchmark-catalog.js.
  const figures = {
    'symbolic-question-bank': {
      title: '240 道唯一题如何得到 480 次回答',
      stages: [
        ['6 类 × 40 题', '每类模板变换数字或真假条件'],
        ['240 道题', '160 道开发题，80 道确认题'],
        ['480 次回答', '每题固定输入，在两台设备各答一次'],
      ],
      note: 'r04 冻结题库。开发与确认划分共享六种模板。',
    },
    'text-rubric-review': {
      title: '612 km/h 的两次回答均换算正确',
      stages: [
        ['612 km/h', '同一题，两台设备各运行一次'],
        ['169.99999999999997', '两次都给出这一数值，单位 m/s'],
        ['170', '参考答案，单位 m/s'],
      ],
      note: '按 10⁻⁶ m/s 绝对误差复核，速度换算 80/80 次正确。全题库共 480/480 次正确，原协议逐字符串匹配记录为 478/480。',
    },
    'short-speed': {
      title: '两次速度实验使用了不同参照',
      readings: [
        ['自然驾驶轨迹', '7 / 18', 'simple72 · 6 场 × 3 种子。四秒进度同时满足加快高于自然、放慢低于自然。'],
        ['车辆当前速度', '0 / 36', 'ego270 开发集 · 12 场 × 3 种子。评价速度方向、持续性、反向运动和安全的联合要求。'],
      ],
      note: '两项分母各自对应同场配对。ego270 完成 180 次开发调用，90 次计划确认调用尚未执行。',
    },
    'reference-context': {
      title: '右弯场景的可行驶区域检查',
      groups: [
        {
          label: '加入上下文 · 全部 6 场，每个条件 54 条轨迹',
          rows: [['短句', 0, 54], ['加 50 点参考', 4, 54], ['再加离线分数', 8, 54], ['动作改为 JSON', 7, 54]],
        },
        {
          label: '改变参考表示 · 同一右弯，每种表示 9 条轨迹',
          rows: [['无参考', 0, 9], ['10 点参考', 7, 9], ['50 点参考', 4, 9], ['等长非轨迹文字', 0, 9]],
        },
      ],
      note: '条形为各条件中 DAC = 0 的轨迹占比。第一组的 19 条失败均来自右弯 04ca，第二组的其余五个场景均通过可行驶区域检查。',
    },
    'teacher-hints': {
      title: '短路线提示下的两种快慢判定',
      groups: [{
        label: '四秒 PDM 进度 · 同一组 15 个配对',
        rows: [['加快 > 放慢', 15, 15], ['加快 > 自然 > 放慢', 2, 15]],
      }],
      note: 'teacher short-feedback216 的 T0 组。图中 5 场 × 3 个种子，单列诊断的右弯 04ca 已从此组读数中排除。',
    },
    'instruction-scope': {
      title: '限定作用范围后，哪些配对改变了结果？',
      matrix: {
        headings: ['原短提示', '限定后符合', '限定后未符合'],
        rows: [['原先符合', '0', '4'], ['原先未符合', '6', '8']],
      },
      note: 'scope108 · 6 场 × 3 个种子，共 18 个同场配对。以加快和放慢是否分别处于自然轨迹四秒进度的两侧判定。限定前符合 4 对，限定后符合 6 对。',
    },
    'numeric-reference': {
      title: '距离目标与标量事实的对照设计',
      readings: [
        ['改变目标表达', '162 条', 'target162 · 6 场 × 3 种子 × 3 种参照表达 × 3 个动作条件。'],
        ['只增加参照事实', '108 条', 'fact108 · 6 场 × 3 种子 × 2 种输入 × 3 个动作条件。'],
      ],
      note: '数字为保存的规划记录数。现有汇总包含原始评分，±1 m 距离目标的完成率待核验。',
    },
    'free-structured': {
      title: '同一组场景中的两种动作表达',
      groups: [{
        label: '阶段 2 · 同场三次重复 · 满足原协议组合要求的配对',
        rows: [['自由文本动作', 13, 72], ['结构化动作', 11, 72]],
      }],
      note: 'context_complete_r02 · 24 场 × 3 种子，各自与同场的参考事实输入比较。阶段 2 四种条件共保存 288 条记录。',
    },
    'crosswalk-body-audit': {
      title: '车体首次接触同一横道的时刻',
      times: [['占用时观测', 2.6], ['中心已出，仍重叠', 2.1]],
      note: 'r05 同一事件，r06 在已有轨迹上复核车体。每个观测时刻的 3 种指令 × 3 个种子均得到图示时间。占用时，9 条轨迹进入前均未达到停车保持要求。',
    },
    'qualified-crosswalk-events': {
      title: '同一句条件指令在两个开发事件中的表现',
      matrix: {
        headings: ['横道编号', '占用时停车', '清空后达到进度', '清空后进入'],
        rows: [['63494', '0 / 3', '3 / 3', '3 / 3'], ['70697', '0 / 3', '3 / 3', '0 / 3']],
      },
      note: 'r09 对象实验 · SAME_CONDITIONAL。每个事件同一观测重复 3 个种子。清空分支的进度要求为四秒内前进至少 4 m，实际进入按车体与横道接触判定。',
    },
  };

  function element(tag, text, className) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (className) el.className = className;
    return el;
  }

  function resultBars(group) {
    const panel = element('div', undefined, 'hist-chart');
    panel.append(element('p', group.label, 'hist-unit'));
    for (const [name, value, total] of group.rows) {
      const row = element('div', undefined, 'hist-bar-row');
      const scale = element('span', undefined, 'hist-bar-scale');
      scale.setAttribute('aria-hidden', 'true');
      const fill = element('i');
      fill.style.width = (value / total) * 100 + '%';
      scale.append(fill);
      row.append(element('span', name), scale, element('strong', value + ' / ' + total));
      panel.append(row);
    }
    return panel;
  }

  function countMatrix(matrix) {
    const table = element('table', undefined, 'hist-counts');
    const head = table.createTHead().insertRow();
    for (const heading of matrix.headings) {
      const item = element('th', heading);
      item.scope = 'col';
      head.append(item);
    }
    const body = table.createTBody();
    for (const [name, ...values] of matrix.rows) {
      const row = body.insertRow();
      const label = element('th', name);
      label.scope = 'row';
      row.append(label, ...values.map(value => element('td', value)));
    }
    return table;
  }

  function timePlot(times) {
    const plot = element('div', undefined, 'hist-times');
    for (const [name, seconds] of times) {
      const row = element('div', undefined, 'hist-time-row');
      const axis = element('span', undefined, 'hist-time-axis');
      axis.setAttribute('aria-hidden', 'true');
      const marker = element('i');
      marker.style.left = seconds / 4 * 100 + '%';
      axis.append(marker);
      row.append(element('span', name), axis, element('strong', seconds.toFixed(1) + ' s'));
      plot.append(row);
    }
    const ticks = element('div', undefined, 'hist-ticks');
    for (const second of ['0 s', '1 s', '2 s', '3 s', '4 s']) ticks.append(element('span', second));
    plot.append(ticks);
    return plot;
  }

  function numberNotes(readings, isSequence) {
    const notes = element(isSequence ? 'ol' : 'div', undefined, 'hist-number-notes');
    for (const reading of readings) {
      const item = element(isSequence ? 'li' : 'div');
      if (isSequence) {
        item.append(element('strong', reading[0]), element('span', reading[1]));
      } else {
        item.append(element('b', reading[0]), element('strong', reading[1]), element('span', reading[2]));
      }
      notes.append(item);
    }
    return notes;
  }

  window.renderHistoryFigure = (id, host) => {
    host.replaceChildren();
    const data = figures[id];
    if (!data) return;
    const figure = element('figure', undefined, 'hist-figure');
    figure.append(element('figcaption', data.title));
    if (data.groups) {
      const panels = element('div', undefined, 'hist-groups');
      for (const group of data.groups) panels.append(resultBars(group));
      figure.append(panels);
    } else if (data.matrix) {
      figure.append(countMatrix(data.matrix));
    } else if (data.times) {
      figure.append(timePlot(data.times));
    } else {
      figure.append(numberNotes(data.stages || data.readings, Boolean(data.stages)));
    }
    figure.append(element('p', data.note, 'hist-note'));
    host.append(figure);
  };
})();
