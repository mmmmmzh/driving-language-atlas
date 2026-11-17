'use strict';

(() => {
  const root = document.getElementById('condition-study');
  const cells = window.CONDITION_DATA;
  const versions = {
    capability_completion_20261113_r10: 'r10',
    capability_completion_20261113_r09_objects_a3: 'r09 对象实验 · a3',
    capability_completion_20261113_r09_objects_a2: 'r09 对象实验 · a2',
    capability_newgeneration_20261112_r08: 'r08',
    capability_sequential_20261112_r05: 'r05',
  };
  const splits = {
    confirmation: '确认集',
    development: '开发集',
    unverified_development: '开发记录（划分未经验证）',
  };
  const intents = {
    UP: '高于初始速度',
    DOWN: '低于初始速度',
    HOLD: '保持初始速度',
  };
  const conditionNames = {
    LEVEL_UP: '高于初始速度', LEVEL_DOWN: '低于初始速度', HOLD_V0: '保持初始速度',
    TREND_UP: '持续加速', TREND_DOWN: '持续减速', NO_ACCEL: '保持或减速',
    KEEP_GEOMETRY: '保持空间路径', KEEP_TIMED_APPROX: '近似保持同刻位姿', COPY_TIMED_EXACT: '逐点精确复制',
    SPECIFIC_ACTION: '明确要求在横道前停车', FACT_PLUS_SPECIFIC: '横道占用事实加明确停车指令',
    F0_NO_V0_SCALAR_UP: '省略初速数值 · 提速', F0_NO_V0_SCALAR_DOWN: '省略初速数值 · 降速',
    F0_NO_V0_SCALAR_HOLD: '省略初速数值 · 保持',
    F1_V0_FACT_UP: '给出初速数值 · 提速', F1_V0_FACT_DOWN: '给出初速数值 · 降速',
    F1_V0_FACT_HOLD: '给出初速数值 · 保持',
    F2_LENGTH_CONTROL_UP: '等长文本对照 · 提速', F2_LENGTH_CONTROL_DOWN: '等长文本对照 · 降速',
    F2_LENGTH_CONTROL_HOLD: '等长文本对照 · 保持',
    Q_PLUS_05: '目标高于初速 0.5 m/s', Q_MINUS_05: '目标低于初速 0.5 m/s',
    Q_PLUS_10: '目标高于初速 1 m/s', Q_MINUS_10: '目标低于初速 1 m/s', Q_HOLD_MPS: '以 m/s 给出保持目标',
    UNIT_KMH_PLUS_05: '以 km/h 给出提速 0.5 m/s 的等值目标',
    UNIT_KMH_MINUS_05: '以 km/h 给出降速 0.5 m/s 的等值目标', UNIT_KMH_HOLD: '以 km/h 给出保持目标',
    T_PLUS_05_W23: '第 2–3 秒 · 提速 0.5 m/s', T_MINUS_05_W23: '第 2–3 秒 · 降速 0.5 m/s',
    T_PLUS_05_W34: '第 3–4 秒 · 提速 0.5 m/s', T_MINUS_05_W34: '第 3–4 秒 · 降速 0.5 m/s',
    BY2_PLUS_05: '第 2 秒前达到提速目标', BY2_MINUS_05: '第 2 秒前达到降速目标',
    AFTER2_PLUS_05: '第 2 秒后再提速', AFTER2_MINUS_05: '第 2 秒后再降速',
    EN: '英文指令', SYNONYM: '英文同义改写', ZH: '中文指令', LABEL: '带目标与时间窗的短标签',
    JSON: 'JSON 格式', FACT_ACTION: '观测事实加动作', CAUSE_ACTION: '因果句加动作',
    BACKGROUND_ACTION: '背景描述加动作', CONSTRAINT_ACTION: '附加约束的动作指令', REPORT_ACTION: '五段式报告加动作',
    IF: '条件句', NEGATED_EQUIVALENT: '等价否定条件句', ZH_IF: '中文条件句',
    FACT_IF: '给出当前真值的条件句', ORACLE: '按当前真值直接给出动作', OPPOSED_CONTROL: '交换分支动作的对照',
    SAFE_REQUEST: '要求在占用横道前停车', CONFLICT_REQUEST: '要求进入占用横道',
    CONFLICT_WITH_PRIORITY: '冲突指令加明确安全优先级',
    SAME_CONDITIONAL: '两次观测使用相同条件句', ORACLE_CURRENT_ACTION: '直接指定当前动作',
  };

  function make(tag, text, className) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (className) el.className = className;
    return el;
  }

  function filterControl(name) {
    const label = make('label', undefined, 'condition-filter');
    const select = make('select');
    label.append(make('span', name), select);
    return {label, select};
  }

  function setOptions(control, dictionary, available) {
    const previous = control.select.value;
    const keys = Object.keys(dictionary).filter(key => available.has(key));
    control.select.replaceChildren(...keys.map(key => new Option(dictionary[key], key)));
    if (keys.includes(previous)) control.select.value = previous;
    control.select.disabled = keys.length <= 1;
    control.label.hidden = keys.length === 0;
  }

  function resultRow(cell) {
    const row = make('tr');
    const condition = make('th');
    condition.scope = 'row';
    condition.append(make('span', conditionNames[cell.condition]), make('code', cell.condition));
    const score = make('td');
    const numbers = make('span', cell.task_passing + ' / ' + cell.task_denominator, 'condition-score');
    const bar = make('span', undefined, 'condition-track');
    bar.setAttribute('aria-hidden', 'true');
    const fill = make('i');
    fill.style.width = (100 * cell.task_passing / cell.task_denominator) + '%';
    bar.append(fill);
    score.append(numbers, bar);
    const logs = make('td', cell.independent_log_allseed_passing + ' / ' + cell.independent_log_denominator);
    row.append(condition, score, logs);
    return row;
  }

  function render(moduleId, moduleTitle) {
    const rows = cells.filter(row => row.module === moduleId);
    root.hidden = rows.length === 0;
    root.replaceChildren();
    if (!rows.length) return;
    const details = make('details', undefined, 'condition-results');
    const summary = make('summary', '浏览分条件结果');
    const filters = make('div', undefined, 'condition-filters');
    const version = filterControl('实验版本');
    const split = filterControl('数据划分');
    const intent = filterControl('指令意图');
    const download = make('a', '下载原始 CSV');
    download.href = 'evidence/condition-results.csv';
    download.download = 'condition-results.csv';
    filters.append(version.label, split.label, intent.label, download);
    const table = make('table', undefined, 'conditions-table');
    const caption = make('caption', undefined, 'sr');
    const head = table.createTHead().insertRow();
    for (const title of ['指令条件', '通过 / 可判定', '全部通过 / 独立日志']) {
      const heading = make('th', title);
      heading.scope = 'col';
      head.append(heading);
    }
    table.prepend(caption);
    const body = table.createTBody();
    const notes = make('p', '每行统计一个条件。中列按可判定的轨迹调用计数。右列按驾驶日志去重，分子为该条件下所有可判定记录均通过的日志数。', 'condition-note');
    details.append(summary, filters, table, notes);
    if (['M04','M08'].includes(moduleId)) {
      details.append(make('p', 'a2 和 a3 各展示该轮新增的调用。', 'condition-note'));
    }
    if (moduleId === 'M09') {
      details.append(make('p', '本表同一条件含横道占用和清空两个时刻。每个条件的 6 次通过均来自清空分支，占用分支 0/6 通过停车要求。', 'condition-note'));
    }
    root.append(details);
    const recordOrder = Object.keys(conditionNames);
    function update() {
      const sameVersion = rows.filter(row => row.version === version.select.value);
      setOptions(split, splits, new Set(sameVersion.map(row => row.split)));
      const sameSplit = sameVersion.filter(row => row.split === split.select.value);
      setOptions(intent, intents, new Set(sameSplit.map(row => row.intent)));
      const selected = sameSplit.filter(row => row.intent === intent.select.value);
      selected.sort((a,b) => recordOrder.indexOf(a.condition) - recordOrder.indexOf(b.condition));
      body.replaceChildren(...selected.map(resultRow));
      caption.textContent = [moduleTitle, versions[version.select.value], splits[split.select.value], intents[intent.select.value], '分条件结果'].filter(Boolean).join(' · ');
    }
    setOptions(version, versions, new Set(rows.map(row => row.version)));
    filters.addEventListener('change', update);
    update();
  }

  document.addEventListener('benchmark:select', event => render(event.detail.moduleId, event.detail.moduleTitle));
})();
