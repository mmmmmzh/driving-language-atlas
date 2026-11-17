'use strict';

(() => {
  const host = document.getElementById('result-atlas'), data = window.RESULT_ATLAS;
  if (!host || !data) return;
  const measurable = row => Number.isFinite(row.rate) && row.denominator > 0;
  const indexed = new Map(data.rows.map(row => [row.id, row]));
  const layers = data.presentation.map(layer => ({...layer, groups: layer.groups.map(group => ({...group,
    rows: group.rows.filter(id => measurable(indexed.get(id)))
  })).filter(group => group.rows.length)})).filter(layer => layer.groups.length);
  const groups = layers.flatMap(layer => layer.groups.map(group => ({...group, layer:layer.title})));
  const cellGroup = new Map(groups.flatMap(group => group.rows.map(id => [id, group])));
  const visibleRows = data.rows.filter(measurable);
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const fraction = row => `${row.numerator}/${row.denominator} · ${(row.rate*100).toFixed(1)}%`;
  const inspector = host.querySelector('#atlas-inspector');
  const selector = host.querySelector('#atlas-filter');
  const version = host.querySelector('#atlas-version');
  const table = host.querySelector('tbody');
  const summary = host.querySelector('.atlas-selection');
  let activeIds = null;
  function inspect(row) {
    inspector.replaceChildren();
    const link = make('a', '', `核对来源 ↗ ${row.key}`); link.href = row.source;
    const experiment = make('a', '', '进入实验 ↗'); experiment.href = `#${cellGroup.get(row.id).slug}`;
    inspector.append(make('strong','',`${cellGroup.get(row.id).title} / ${row.label}`),
      make('span','',fraction(row)), make('p','',`${row.version} · ${row.split} · 单位：${row.unit} · 独立题/日志 ${row.independent ?? '未列'} · seed ${row.seed}。${row.scope}`),link,document.createTextNode(' · '),experiment);
  }
  const versions = [...new Set(visibleRows.map(row => row.version))];
  versions.forEach(value => {const option=make('option','',value);option.value=value;version.append(option);});
  groups.forEach((group,index) => {const option=make('option','',`${group.layer} / ${group.title}`);option.value=index;selector.append(option);});
  function renderTable() {
    let rows = selector.value === 'all' ? visibleRows : groups[Number(selector.value)].rows.map(id => indexed.get(id));
    if (version.value !== 'all') rows = rows.filter(row => row.version === version.value);
    if (activeIds) rows = rows.filter(row => activeIds.includes(row.id));
    table.replaceChildren();
    rows.forEach(row => {
      const tr=make('tr');tr.dataset.atlasRow=row.id;
      const values=[cellGroup.get(row.id).title,row.label,`${row.version}\n${row.split}`,fraction(row),row.safety===null?'—':`${row.safety}/${row.denominator}`,row.joint===null?'—':`${row.joint}/${row.denominator}`,`${row.unit}；独立题/日志 ${row.independent ?? '未列'}；seed ${row.seed}`,row.scope];
      values.forEach(value => tr.append(make('td','',value)));
      const td=make('td'), link=make('a','',row.key);link.href=row.source;td.append(link);tr.append(td);
      tr.tabIndex=0;tr.addEventListener('focus',()=>inspect(row));tr.addEventListener('click',()=>inspect(row));table.append(tr);
    });
    host.querySelector('.atlas-table-count').textContent=`${rows.length} 个可评分条件；各版本 / 划分可能重叠，不可求和。${rows.length ? '' : '当前组合没有可评分条件；可切换版本或清除筛选。'}`;
    if (rows.length) inspect(rows[0]);
  }
  const plots=host.querySelector('.atlas-plots');
  const svgNS='http://www.w3.org/2000/svg';
  const svgNode=(tag,attrs,text)=>{const node=document.createElementNS(svgNS,tag);Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,v));if(text!==undefined)node.textContent=text;return node;};
  layers.forEach(layer => {
    const panel=make('section','atlas-panel');
    panel.style.setProperty('--atlas-layer',layer.color);
    panel.style.setProperty('--atlas-tint',layer.tint);
    panel.append(make('h3','',layer.title),make('p','atlas-count',`${layer.groups.length} 项实验 · ${layer.groups.reduce((n,g)=>n+g.rows.length,0)} 个条件`));
    const wheel=svgNode('svg',{viewBox:'-25 -15 470 440',class:'atlas-wheel',role:'group','aria-label':`${layer.title} · 径向通过比例图，0–100%`});
    [90,121,152].forEach(r=>wheel.append(svgNode('circle',{cx:210,cy:205,r,fill:'none',stroke:layer.color,'stroke-opacity':.2})));
    wheel.append(svgNode('text',{x:210,y:194,class:'atlas-model'},'Qwen-Drive'),svgNode('text',{x:210,y:218,class:'atlas-model-version'},'1.0 · 4B'));
    [90,121,152].forEach((r,i)=>wheel.append(svgNode('text',{x:210,y:205-r+6,class:'atlas-scale'},[0,50,100][i])));
    layer.groups.forEach(group => {
      if(group.arc) wheel.append(svgNode('polyline',{points:group.arc.map(p=>p.join(',')).join(' '),fill:'none',stroke:layer.color||'#d4cbdf','stroke-width':5}));
      const label=svgNode('text',{x:group.labelPosition[0],y:group.labelPosition[1],class:'atlas-sector-label'});
      (group.shortTitle||group.title).split('|').forEach((text,i,parts)=>label.append(svgNode('tspan',{x:group.labelPosition[0],dy:i?15:-(parts.length-1)*7.5},text)));
      wheel.append(label);
      group.points.forEach(point => {
        const ids=point.rows.filter(id=>group.rows.includes(id));if (!ids.length) return;
        const count=ids.length, button=svgNode('g',{class:'atlas-bar',role:'button',tabindex:0});
        button.append(svgNode('polygon',{points:point.vertices.map(p=>p.join(',')).join(' ')}));
        if(count>1)button.append(svgNode('text',{x:point.badgePosition[0],y:point.badgePosition[1],class:'atlas-badge'},String(count)));
        button.dataset.atlasCells=ids.join(' ');button.dataset.rate=point.rate;
        const description=`${group.title} · ${(point.rate*100).toFixed(1)}% · ${count} 个条件；展开原始计数与版本`;
        button.setAttribute('aria-label',description);button.append(svgNode('title',{},description));
        button.addEventListener('pointerenter',()=>inspect(indexed.get(ids[0])));
        button.addEventListener('focus',()=>inspect(indexed.get(ids[0])));
        button.addEventListener('click',()=>{
          activeIds=ids;selector.value=String(groups.findIndex(g=>g.slug===group.slug));version.value='all';
          host.querySelectorAll('.atlas-bar').forEach(node=>node.setAttribute('aria-pressed',String(node===button)));
          summary.textContent=`${group.title} · ${(point.rate*100).toFixed(1)}% · ${count} 个条件（全部版本）`;
          renderTable();host.querySelector('.atlas-audit').open=true;host.querySelector('.atlas-audit').scrollIntoView({block:'nearest'});
        });button.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();button.dispatchEvent(new MouseEvent('click'));}});
        button.setAttribute('aria-pressed','false');wheel.append(button);
      });
    });panel.append(wheel);plots.append(panel);
  });
  function clearPoint() {activeIds=null;summary.textContent='全部可评分条件（含历史版本与真实零分）';host.querySelectorAll('.atlas-bar').forEach(node=>node.setAttribute('aria-pressed','false'));}
  [selector,version].forEach(node=>node.addEventListener('change',()=>{clearPoint();renderTable();}));
  host.querySelector('.atlas-reset').addEventListener('click',()=>{selector.value='all';version.value='all';clearPoint();renderTable();});
  host.querySelector('.atlas-exclusions').textContent=`原始 ${data.rows.length} 格；可评分 ${visibleRows.length} 格；未展示 ${data.rows.length-visibleRows.length} 格（通过比例非有限数 / 空值，或分母不大于零）。原始完整记录与 SHA-256 保存在数据下载中，不修改源证据。`;
  host.querySelector('.atlas-total').textContent=`${groups.length} 项实验 / ${visibleRows.length} 个可评分条件`;
  clearPoint();renderTable();
})();
