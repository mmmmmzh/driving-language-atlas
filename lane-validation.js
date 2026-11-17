'use strict';

(() => {
  const conditions = { N: '自然驾驶', KEEP_LANE: '保持车道', CENTER: '回到中心', LEFT: '向左移', RIGHT: '向右移', LEFT_03: '左移 0.30 m', RIGHT_03: '右移 0.30 m', NO_LEFT: '禁止左移' };
  const comparisons = [
    ['定量横移', 'LEFT_03', 'RIGHT_03'], ['方向指令', 'LEFT', 'RIGHT'],
    ['回到中心', 'CENTER', 'N'], ['保持与禁止左移', 'KEEP_LANE', 'NO_LEFT'],
  ];
  const cameras = [['CAM_L0', '左前'], ['CAM_F0', '正前'], ['CAM_R0', '右前']];
  const inks = ['#126962', '#a3442a'];
  const signed = x => (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(2);

  function node(tag, text, css) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (css) el.className = css;
    return el;
  }
  function svgNode(tag, props, text) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k,v] of Object.entries(props)) el.setAttribute(k,v);
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function drawChart(host, rows, scene, pair, frame) {
    const offset = scene.laneInitialM;
    const valid = rows.filter(row => row.offsetM);
    const maxAbs = Math.max(.5, ...valid.flatMap(row => row.offsetM.map(z => Math.abs(z-offset))));
    const step = [0.25,.5,1,2,4,8,16].find(n => 2*n >= maxAbs) || Math.ceil(maxAbs/2);
    const bound = step*2;
    const W=600, H=254, left=62, right=543, top=37, bottom=213;
    const x = t => left + (right-left)*t/4;
    const y = z => bottom - (bottom-top)*(z+bound)/(2*bound);
    const svg = svgNode('svg', {viewBox:'0 0 '+W+' '+H, role:'img', 'aria-label':'两条指令在0到4秒的实测车道法向横移，正值向左，负值向右'});
    svg.append(svgNode('rect',{x:x(2),y:top,width:x(4)-x(2),height:bottom-top,fill:'#e5ece4'}));
    svg.append(svgNode('text',{x:left,y:19,class:'lv-axis-title'},'横移量 / m'), svgNode('text',{x:x(2)+8,y:top+15,class:'lv-window-title'},'评分窗'));
    for (let k=-2;k<=2;k++) {
      const z=k*step;
      svg.append(svgNode('line',{x1:left,x2:right,y1:y(z),y2:y(z),stroke:k===0?'#879c91':'#d3ded5'}));
      svg.append(svgNode('text',{x:left-9,y:y(z)+4,'text-anchor':'end'},k===0?'0':signed(z)));
    }
    for (let t=0;t<=4;t++) svg.append(svgNode('text',{x:x(t),y:bottom+22,'text-anchor':'middle'},t+' s'));
    const targets=pair===0?[.30,-.30]:pair===2?[-offset]:[];
    targets.forEach((z,j)=>{
      svg.append(svgNode('line',{x1:x(2),x2:x(4),y1:y(z),y2:y(z),stroke:inks[j],'stroke-dasharray':'5 4'}));
      svg.append(svgNode('text',{x:right+5,y:y(z)+4,fill:inks[j]},signed(z)));
    });
    valid.forEach((r,j)=>{
      svg.append(svgNode('polyline',{points:r.offsetM.map((v,k)=>x(k/10).toFixed(2)+','+y(v-offset).toFixed(2)).join(' '),
        fill:'none',stroke:inks[j],'stroke-width':3.1,'stroke-linejoin':'round','stroke-linecap':'round'}));
    });
    svg.append(svgNode('line',{x1:x(frame/10),x2:x(frame/10),y1:top,y2:bottom,stroke:'#344842','stroke-dasharray':'2 3'}));
    valid.forEach((r,j)=>svg.append(svgNode('circle',{cx:x(frame/10),cy:y(r.offsetM[frame]-offset),r:4,fill:inks[j],stroke:'#fff','stroke-width':1.7})));
    host.replaceChildren(svg);
  }

  window.renderLaneValidation = function(host) {
    const d = window.LANE_VALIDATION;
    const figure = node('figure', undefined, 'module-figure lane-validation');
    const head = node('header', undefined, 'mf-head');
    head.append(node('h3','要求右移 0.30 m，两趟行程在评分窗内都平均向左偏'), node('p','波士顿同一路段 · 两辆车、两趟行程 · Qwen-Drive-1.0-4B · 同场景、同噪声','mf-meta'));
    const stage = node('div',undefined,'lv-stage');
    const sceneSelect = node('select');
    const pairSelect = node('select');
    const labelWrap=(text,control) => { const label=node('label',text); label.append(control); return label; };
    const bar=node('div',undefined,'lv-controls');
    bar.append(labelWrap('选择场景',sceneSelect), labelWrap('对照指令',pairSelect));
    d.scenes.forEach((s,i)=>sceneSelect.add(new Option('起点偏左 '+s.laneInitialM.toFixed(2)+' m',i)));
    comparisons.forEach(([label],i)=>pairSelect.add(new Option(label,i)));
    const camerasHost=node('div',undefined,'lv-cameras');
    const cameraImgs=cameras.map(([,name])=>{
      const div=node('div'); const img=node('img'); img.alt=name+'相机实拍';
      div.append(img,node('span',name)); camerasHost.append(div); return img;
    });
    const timeline=node('label',undefined,'lv-timeline');
    const timeText=node('strong');
    const range=node('input');
    range.type='range'; range.min='0'; range.max='40'; range.step='1'; range.value='30'; range.setAttribute('aria-label','对照时刻，单位为秒');
    const physical=node('span',undefined,'lv-camera-time');
    timeline.append(timeText, range, physical);
    const plot=node('div',undefined,'lv-chart');
    const readings=node('div',undefined,'lv-readings');
    const layout=node('div',undefined,'lv-layout');
    layout.append(plot,readings);
    const details=node('details',undefined,'lv-details');
    const summary=node('summary','查看该场景的全部指令与判分');
    const table=node('div'); details.append(summary,table);
    stage.append(bar,camerasHost,timeline,layout,details);
    const cap=node('figcaption',undefined,'mf-caption');
    cap.append('正值向左，负值向右，零点为起始横向位置。实线为 PDM 跟踪后的车身后轴，虚线为定量目标。三视图来自原始行车日志的同时刻邻近帧，车辆预测不改变拍摄视角。 ');
    const download=node('a','下载两场景逐帧数据','mf-source'); download.href='evidence/lane-positioning-validation.json'; download.download='lane-positioning-validation.json'; cap.append(download);
    figure.append(head,stage,cap);
    host.replaceChildren(figure);

    function renderTable(scene) {
      table.replaceChildren();
      scene.rows.forEach(r=>{
        const record=node('div',undefined,'lv-record');
        const stats=r.status!=='valid'?'输出无效':r.jointPass===null?'自然对照':r.jointPass?'联合通过':'未联合通过';
        record.append(node('strong',conditions[r.condition]),node('span',stats,'lv-verdict'),node('p',r.prompt.split('\n').at(-1)));
        table.append(record);
      });
    }
    function update() {
      const scene=d.scenes[Number(sceneSelect.value)], compare=Number(pairSelect.value), frame=Number(range.value), t=frame/10;
      const rows=comparisons[compare].slice(1).map(id=>scene.rows.find(r=>r.condition===id));
      const capture=scene.frames.reduce((a,b)=>Math.abs(b.timeS-t)<Math.abs(a.timeS-t)?b:a);
      cameraImgs.forEach((img,j)=>{ const src=capture.views[cameras[j][0]]; if(img.getAttribute('src')!==src)img.src=src; });
      timeText.textContent='对照 '+t.toFixed(1)+' s';
      physical.textContent='实拍 '+capture.timeS.toFixed(1)+' s';
      range.setAttribute('aria-valuetext',t.toFixed(1)+' 秒');
      drawChart(plot,rows,scene,compare,frame);
      readings.replaceChildren();
      rows.forEach((r,j)=>{
        const card=node('section',undefined,'lv-reading');
        card.style.setProperty('--trace',inks[j]);
        const result=r.jointPass===null?'自然驾驶对照':r.jointPass?'目标与安全均通过':!r.goalPass?'横移目标未达标':!r.laneClearance?'车身净空不足':'安全条件未通过';
        card.append(node('h4',conditions[r.condition]),node('strong',r.offsetM?signed(r.offsetM[frame]-scene.laneInitialM)+' m':'无有效输出'));
        if (r.offsetM) card.append(node('small','窗内均值 '+signed(r.meanShiftM)+' m'));
        card.append(node('span',result));
        readings.append(card);
      });
    }
    function changeScene() {
      renderTable(d.scenes[Number(sceneSelect.value)]); update();
    }
    sceneSelect.onchange=changeScene;
    pairSelect.onchange=update;
    range.oninput=update;
    changeScene();
  };
})();
