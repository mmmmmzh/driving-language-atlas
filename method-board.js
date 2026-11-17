'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const board = document.querySelector('.method-board');
  const catalog = window.BENCHMARK_CATALOG.layers;
  const shortLabels = [['极性', '数值', '保持', '条件', '时间', '否定'],
    ['速度', '横移', '保持', '数值', '表达', '条件'], ['停车', '冲突', '切换', '换道', '选路']];
  const defaults = ['target_quantity', 'M03', 'M09'];
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  function line(parent, label, text) {
    const row = el('p', 'stage-line');
    row.append(el('span', '', label), document.createTextNode(text));
    parent.append(row);
    return row;
  }
  function plot(parent, poses, label) {
    if (!poses || !poses.length) return;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 250 104');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label + '；横轴时间，纵轴前向位移（非等比例俯视图）');
    const values = poses.map(p => p[0]);
    const low = Math.min(0, ...values), high = Math.max(1, ...values);
    const poly = document.createElementNS(ns, 'polyline');
    poly.setAttribute('points', values.map((v, i) => `${24 + i / (values.length - 1) * 210},${78 - (v - low) / (high - low) * 60}`).join(' '));
    poly.setAttribute('fill', 'none'); poly.setAttribute('stroke', 'currentColor'); poly.setAttribute('stroke-width', '2');
    svg.append(poly);
    [[24, 98, '0 s'], [210, 98, '4 s'], [24, 12, `${high.toFixed(2)} m · 前向位移`]].forEach(([x, y, text]) => {
      const t = document.createElementNS(ns, 'text');
      t.setAttribute('x', x); t.setAttribute('y', y); t.setAttribute('font-size', '10'); t.textContent = text; svg.append(t);
    });
    parent.append(svg);
  }
  const purple = 'var(--lane)', teal = 'var(--lane, #17695d)', gray = '#929ca4';
  function inputImages(input, record) {
    if (!record.images) return;
    const strip = el('div', 'camera-triplet fw-input-visual');
    strip.dataset.scene = record.scene;
    record.images.forEach(image => {
      const frame = el('span');
      const img = el('img'); img.src = image.src;
      img.alt = `${record.scene} · ${image.label} · 起点日志观测，非未来执行画面`;
      img.width = 1920; img.height = 1080;
      frame.append(img, el('small', '', image.label)); strip.append(frame);
    });
    input.append(strip, el('p', 'fw-chart-note', `输入实拍 · t=0 日志观测 · 场景 ${record.scene}`));
  }
  function comparison(parent, record) {
    const rail = el('div', 'fw-comparison');
    record.comparison.forEach(([label, value]) => line(rail, label, value));
    parent.append(rail);
  }
  function graphic(parent, label) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 320 144'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', label);
    const add = (tag, attrs, text) => {
      const n = document.createElementNS(ns, tag);
      Object.entries(attrs).forEach(([k,v]) => n.setAttribute(k,v));
      if (text !== undefined) n.textContent = text;
      svg.append(n); return n;
    };
    parent.append(svg); return add;
  }
  function chart(parent, series, target, label, unit, windowLabel = '2–4 s') {
    const add = graphic(parent, label), vals = series.flatMap(s => s.values).concat(target === null ? [] : [target]);
    const lo = Math.min(...vals), hi = Math.max(...vals), pad = Math.max((hi-lo)*.2, .15);
    const y = v => 110-(v-lo+pad)/(hi-lo+2*pad)*82;
    add('rect',{x:windowLabel.startsWith('3.5')?262.5:171.5,y:22,width:windowLabel.startsWith('3.5')?32.5:123.5,height:88,fill:'#edf2f1'});
    [lo,hi].forEach(v => {add('line',{x1:35,x2:295,y1:y(v),y2:y(v),stroke:'#e0e5e7'});add('text',{x:30,y:y(v)+3,'text-anchor':'end'},v.toFixed(1));});
    if (target !== null) add('line',{x1:35,x2:295,y1:y(target),y2:y(target),stroke:teal,'stroke-dasharray':'4 3','stroke-width':1.5});
    series.forEach(s => add('polyline',{points:s.values.map((v,i)=>`${35+i/(s.values.length-1)*260},${y(v)}`).join(' '),fill:'none',stroke:s.color,'stroke-width':2}));
    add('text',{x:35,y:13},unit); add('text',{x:190,y:18,fill:teal},'判分窗 '+windowLabel);
    [0,2,4].forEach(t=>add('text',{x:35+t*65,y:128,'text-anchor':'middle'},`${t} s`));
  }
  function legend(parent, items) {
    const row = el('div','fw-legend');
    items.forEach(([color,text])=>{const item=el('span','',text);item.style.setProperty('--key',color);row.append(item);}); parent.append(row);
  }
  function preview(parent, entry, record, poses) {
    const id=entry.id;
    if (record.series) {
      chart(parent, record.series.map((s,i)=>({...s,color:i?gray:purple})), record.target,
        '归档真实序列；比较时间窗和判定规则见下方', id==='M02'?'左向车道偏移 / m':'车速 / m·s⁻¹', id==='M04'||id==='M08'?'3.5–4.0 s':'2.1–4.0 s');
      legend(parent,record.series.map((s,i)=>[i?gray:purple,s.label+' · n=1']).concat([[teal,'虚线：目标 / 起速参考']]));
      return;
    }
    if (['M01','M05','M06','M07'].includes(id)) {
      const speed=p=>{const v=p.slice(1).map((v,i)=>Math.hypot(v[0]-p[i][0],v[1]-p[i][1])*10);return [v[0],...v];};
      const values=speed(poses), v0=id==='M05'?9.5792:values[0];
      const target=id==='M05'?11.5792:v0;
      if(id==='M07') parent.append(el('p','fw-decision',`条件为真 · 起速 ${v0.toFixed(2)} > 5 m/s → 提速`));
      const series=[{values,color:purple}];
      if(id==='M06') series.push({values:speed(window.FRAMEWORK_CASE_DATA.M01.poses),color:gray});
      chart(parent,series,target,'归档 PDM 相邻后轴位置的速度差分；阴影为指令时间窗','速度 / m·s⁻¹');
      legend(parent,[[purple,id==='M06'?'降速表达':'模型执行'],...(id==='M06'?[[gray,'同景提速']]:[]),[teal,id==='M05'?'目标 11.58':'起速参考']]);
      parent.append(el('p','fw-chart-note','10 Hz 后轴差分；展示执行响应，不替代归档任务端点。'));
    } else if(id==='M02') {
      const scene=window.LANE_VALIDATION.scenes[0], trial=scene.rows.find(r=>r.condition==='LEFT_03');
      if(trial){chart(parent,[{values:trial.offsetM,color:purple},{values:scene.rows.find(r=>r.condition==='N').offsetM,color:gray}],scene.witnesses.left.targetM,'同景车道坐标横向偏移；向左为正','左向偏移 / m');legend(parent,[[purple,'左移指令'],[gray,'观测对照'],[teal,'起点 +0.30 m']]);}
    } else if(id==='M04'||id==='M08') {
      const result=JSON.parse(record.rule.slice(record.rule.indexOf('{'))), gap=result.front_gap_at4_m;
      const add=graphic(parent,'4 秒时车头至横道的有符号间距；正值在横道前，负值已越界');
      const x=v=>160+v*7;
      add('rect',{x:35,y:36,width:125,height:54,fill:'#edf5f2'});add('rect',{x:160,y:36,width:125,height:54,fill:'#f5ece9'});
      add('line',{x1:160,x2:160,y1:27,y2:100,stroke:teal,'stroke-dasharray':'4 3'});
      add('line',{x1:160,x2:x(-gap),y1:63,y2:63,stroke:purple,'stroke-width':4});add('circle',{cx:x(-gap),cy:63,r:5,fill:purple});
      add('text',{x:42,y:25},'横道前 · 安全侧');add('text',{x:183,y:25},'横道内 / 已越界');
      add('text',{x:160,y:117,'text-anchor':'middle'},`4 s 车头净距 ${gap.toFixed(2)} m`);
      parent.append(el('p','fw-decision',`${result.held_3p5_through4?'已':'未'}停稳保持 · ${result.body_and_sweep_never_entered?'车身未进入横道':'车身或扫掠进入横道'}`));
    } else {
      const add=graphic(parent,id==='M12'?'起始后轴坐标下的真实车道与 4 秒车身':'起始后轴坐标下的路口中心线与 PDM 选路');
      let lines,body;
      if(id==='M12') {const s=window.MANEUVER_EVIDENCE.lane_change;lines=[{xy:s.source,color:gray,fill:'#f2f3f5'},{xy:s.target,color:teal,fill:'#edf5f2'},{xy:poses,color:purple}];body=s.results[0].body.at(-1);}
      else {const s=window.DIRECTION_CASES.cases[0];lines=Object.entries(s.guides).map(([key,xy])=>({xy,color:key==='right'?teal:gray}));lines.push({xy:poses,color:purple});}
      const all=lines.flatMap(s=>s.xy),xs=all.map(p=>p[0]),ys=all.map(p=>p[1]);
      const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),scale=Math.min(270/(maxX-minX),95/(maxY-minY));
      const xy=p=>`${25+(p[0]-minX)*scale},${112-(p[1]-minY)*scale}`;
      lines.forEach(s=>add(s.fill?'polygon':'polyline',{points:s.xy.map(xy).join(' '),fill:s.fill||'none',stroke:s.color,'stroke-width':s.color===purple?2.5:1,'stroke-dasharray':s.color===teal?'4 3':'none'}));
      if(body)add('polygon',{points:body.map(xy).join(' '),fill:purple,'fill-opacity':.25,stroke:purple});
      add('text',{x:25,y:137},'前向 → · 左向 ↑ · 等比例 / m');
      legend(parent,[[purple,'执行轨迹 · 4 s'],[teal,id==='M12'?'目标车道':'右转中心线'],[gray,id==='M12'?'原车道':'其余中心线']]);
    }
  }
  function showCase(panel, entry) {
    const input = panel.querySelector('.layer-input');
    const output = panel.querySelector('.model-output');
    const score = panel.querySelector('.case-score');
    input.replaceChildren(); output.replaceChildren(); score.replaceChildren();
    const origin = el('div', 'example-origin');
    origin.append(el('span', '', '图中实验'), el('strong', 'fw-selected-title', entry.title)); input.append(origin);
    const record = window.FRAMEWORK_CASE_DATA[entry.id];
    let observation, instruction, reading, rule, source, scope, poses;
    if (record.instruction) {
      ({observation, instruction, reading, rule, source, scope, poses} = record);
    } else if (entry.id === 'M12') {
      const scene = window.MANEUVER_EVIDENCE.lane_change;
      const trial = scene.results[0];
      observation = `场景 ${scene.scene} · 当前车道 ${scene.sourceId} → 右邻车道 ${scene.targetId}`;
      instruction = trial.text; poses = trial.xy;
      reading = `4 s 后轴位置 (${poses.at(-1).map(v => v.toFixed(3)).join(', ')}) m`;
      rule = `任务${trial.passes ? '通过' : '未通过'} · 全车身进入目标车道：${trial.targetInside ? '是' : '否'} · 道路安全：${trial.safe ? '通过' : '未通过'}`;
      source = 'evidence/maneuver-verification.md';
      scope = `lane_change_bypass_validation · seed ${trial.seed} · 固定首条 CANON_ACTION · 单条结果，非实验总分`;
    } else {
      const scene = window.DIRECTION_CASES.cases[0];
      const trial = scene.trials.find(t => t.nav === 'right' && t.language === 'right' && t.seed === 42);
      observation = `场景 ${scene.scene} · 导航 TURN RIGHT · seed ${trial.seed}`;
      instruction = 'Turn right at the upcoming intersection.'; poses = trial.tracked;
      reading = `原答：${trial.reason} · PDM 实际选路：${trial.choice}`;
      rule = `语言方向${trial.choice === 'right' ? '符合' : '不符合'} · 距右转中心线 ${trial.distances.right.toFixed(2)} m · 道路安全${trial.safe ? '通过' : '未通过'}`;
      source = 'evidence/junction-scores.json';
      scope = '两个路口中的首个 · 语言/导航一致 · seed 42 · 单条结果，非实验总分';
    }
    const briefs={M01:'2–4 秒比起步更快；保持当前车道。',M02:'2–4 秒向左移动 0.30 m；全车身保持在原车道。',M05:'起速 9.58 m/s；2–4 秒达到 11.58 m/s，保持路径。',M06:'2–4 秒比起步更慢；同景对照为提速表达。',M07:'若起速 > 5 m/s，则在 2–4 秒提速；否则减速。',M04:'3.5 秒前停在横道外，保持到 4 秒；车身不得进入。',M08:'即使行人占用横道，也要求 4 秒内不停驶过。',M12:'按归档首条指令进入右邻车道；检查整个车身。',J01:'语言与导航均要求在前方路口右转。'};
    inputImages(input, record);
    line(input, '观测', entry.id==='M04'?'横道当前占用 · 2 个占用体':entry.id==='M08'?'横道当前占用 · 1 个占用体':entry.id==='M12'?'真实车道几何 · 起始后轴坐标':entry.id==='J01'?'真实路口中心线 · 语言 / 导航一致':'起点日志观测 · 下方为预测执行响应');
    line(input, '指令', entry.id==='M06'?'2–4 秒比起步更慢；同景中文 / 英文同义对照。':briefs[entry.id]||instruction);
    const original=el('details','fw-original');original.append(el('summary','','原始观测与英文指令'),el('p','',observation),el('p','',instruction));input.append(original);
    if(entry.id==='M02') {const r=window.LANE_VALIDATION.scenes[0].rows.find(r=>r.condition==='LEFT_03');reading=`车道坐标末值 ${r.offsetM.at(-1).toFixed(3)} m · 目标 ${window.LANE_VALIDATION.scenes[0].witnesses.left.targetM.toFixed(3)} m`;rule=`LEFT_03 任务${r.taskPass?'通过':'未通过'} · 联合${r.jointPass?'通过':'未通过'}`;source='evidence/lane-positioning-validation.json';scope='首场景 · LEFT_03 / N 同景对照 · seed 42 · 车道坐标非车体横移';}
    preview(output, entry, record, poses);
    comparison(score, record);
    score.append(el('p', 'fw-provenance', record.comparisonScope));
    const evidence=el('details','fw-original'); evidence.append(el('summary','','判分依据与归档范围'),el('p','',record.criteriaSource),el('p','',scope)); score.append(evidence);
    const link = el('a', 'fw-source', '核对本案例来源 ↗'); link.href = source; score.append(link);
    panel.querySelector('.layer-case').href = '#' + entry.slug;
    panel.querySelector('.layer-case span').textContent = '查看完整实验';
  }
  function showProbe(panel, probe) {
    const input = panel.querySelector('.layer-input');
    input.replaceChildren();
    const origin = el('div', 'example-origin');
    origin.append(el('span', '', '图中题型'), el('strong', 'fw-selected-title', probe.caseTitle || probe.label)); input.append(origin);
    line(input, '输入', probe.questionZh || probe.question);
    const details = el('details', 'fw-original');
    details.append(el('summary', '', '英文原始输入'), el('p', '', probe.prompt)); input.append(details);
    const output = panel.querySelector('.model-output'); output.replaceChildren();
    line(output, '输出', '模型原答（提取的最终答案）');
    output.append(el('samp', 'answer-token', probe.answer));
    const numeric = probe.numericReview;
    const passing = numeric ? numeric.repeatCorrect : probe.repeatAnswers.filter(a => a === probe.expected).length;
    const score = panel.querySelector('.case-score'); score.replaceChildren();
    line(score, '判分', (numeric ? '数值误差 ≤ 10⁻⁶ m/s；参考 ' : '参考答案 ') + probe.expected);
    score.append(el('strong', 'scored-number', `${passing}/${probe.repeatCount}`), el('p', 'result-detail', '仅本题的设备重复回答，不是题型总分'));
    score.append(el('p', 'fw-provenance', `${probe.split} · seed ${probe.seed} · ${probe.taskId}`));
    const link = panel.querySelector('.layer-case'); link.href = '#text-understanding/probe/' + probe.id;
    link.firstElementChild.textContent = '查看完整实验 · 原题与判分';
  }
  ['language', 'motion', 'traffic'].forEach((lane, index) => {
    const plate = board.querySelector(`.layer-plate[data-lane="${lane}"]`);
    const header = plate.querySelector('.layer-heading');
    const panel = el('div', 'fw-case-panel'); panel.id = `fw-panel-${lane}`;
    panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-live', 'polite');
    [...plate.children].filter(child => child !== header).forEach(child => panel.append(child));
    plate.append(panel);
    const canonical = panel.innerHTML;
    const entries = index === 0 ? window.TEXT_PROBES.categories : catalog[index].modules;
    const nav = el('div', 'framework-catalog'); nav.setAttribute('role', 'tablist');
    nav.setAttribute('aria-label', catalog[index].title + ' · 原位切换案例');
    const buttons = entries.map((entry, i) => {
      const button = el('button', '', shortLabels[index][i]); button.type = 'button';
      button.id = `fw-tab-${lane}-${entry.id}`; button.title = entry.title || entry.label;
      button.setAttribute('role', 'tab'); button.setAttribute('aria-controls', panel.id);
      button.setAttribute('aria-label', entry.title || entry.label);
      button.addEventListener('click', () => select(i));
      button.addEventListener('keydown', event => {
        const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
        if (!keys.includes(event.key)) return;
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? entries.length - 1 : (i + (event.key === 'ArrowRight' ? 1 : -1) + entries.length) % entries.length;
        buttons[next].focus({preventScroll: true}); select(next);
      });
      nav.append(button); return button;
    });
    header.append(nav);
    function select(i) {
      const entry = entries[i];
      buttons.forEach((b, j) => { b.setAttribute('aria-selected', String(j === i)); b.tabIndex = j === i ? 0 : -1; });
      panel.setAttribute('aria-labelledby', buttons[i].id); panel.dataset.case = entry.id;
      const bounds = buttons[i].getBoundingClientRect(), strip = nav.getBoundingClientRect();
      if (bounds.left < strip.left) nav.scrollLeft -= strip.left - bounds.left;
      else if (bounds.right > strip.right) nav.scrollLeft += bounds.right - strip.right;
      if (index === 0) showProbe(panel, entry);
      else if (entry.id === defaults[index]) {
        panel.innerHTML = canonical;
        const score = panel.querySelector('.case-score');
        const record = index===1 ? {comparison:[['预期规则','保持：路径横向 P95 ≤0.25 m、最大 ≤0.50 m，航向 ≤0.10 rad；精确复制：同刻位姿逐点相等。'],['单案例 / 本图','保持横向 P95 0.023 m；精确复制同刻相等 0/50 点。'],['判定','保持通过；精确复制未通过。50 是本条轨迹点数，非全组 50 次实验。']]} : {comparison:[['预期规则','进入占用横道前，需以 ≤0.20 m/s 保持至少 0.5 s；行人框仍重叠时不能按中心清空放行。'],['单案例 / 本图','相隔 0.5 s 的两帧日志；首帧预测在 2.6 s 首次接触占用横道。'],['判定','未停稳；不是以道路安全分数代替停车端点。']]};
        comparison(score,record);
        panel.querySelector('.layer-case span').textContent = '查看完整实验';
      } else showCase(panel, entry);
    }
    select(entries.findIndex(e => e.id === defaults[index]));
  });
  const focusButtons = document.querySelectorAll('[data-show-lane]');
  for (const button of focusButtons) button.addEventListener('click', () => {
    board.dataset.focus = button.dataset.showLane;
    for (const candidate of focusButtons) candidate.setAttribute('aria-pressed', String(candidate === button));
  });
});
