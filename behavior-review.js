'use strict';

(() => {
  const data = window.BEHAVIOR_RECORD;
  const svgNS = 'http://www.w3.org/2000/svg';
  const make = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  function shape(parent, tag, attrs, text) {
    const el = document.createElementNS(svgNS,tag);
    for (const [name,value] of Object.entries(attrs)) el.setAttribute(name,value);
    if (text !== undefined) el.textContent = text;
    parent.append(el); return el;
  }
  function graphic(viewBox, label) {
    const el=document.createElementNS(svgNS,'svg');
    el.setAttribute('viewBox',viewBox); el.setAttribute('role','img'); el.setAttribute('aria-label',label);
    return el;
  }
  function picker(label, options, initial, onChange) {
    const group=make('div',undefined,'br-pick');group.setAttribute('role','group');group.setAttribute('aria-label',label);
    options.forEach(([value,title])=>{
      const b=make('button',title);b.type='button';b.dataset.value=value;
      b.setAttribute('aria-pressed',String(value===initial));
      b.onclick=()=>{for(const item of group.children)item.setAttribute('aria-pressed',String(item===b));onChange(value);};
      group.append(b);
    });
    return group;
  }
  function table(head,rows) {
    const tab=make('table',undefined,'br-table'),thead=tab.createTHead(),tr=thead.insertRow(),body=tab.createTBody();
    head.forEach(label=>{const th=make('th',label);th.scope='col';tr.append(th);});
    rows.forEach(row=>{const tr=body.insertRow();row.forEach((x,i)=>{const cell=make(i?'td':'th',String(x));if(!i)cell.scope='row';tr.append(cell);});});
    return tab;
  }
  const viewNames={left:'左前',front:'正前',right:'右前'};
  function photo(frame,key) {
    const view=frame.views[key],fig=make('figure'),pic=make('div',undefined,'br-photo'),img=make('img');
    img.src=view.src;img.width=640;img.height=360;img.loading='lazy';img.alt=viewNames[key]+'实拍，观测 '+frame.scene;
    pic.append(img);
    const box=view.pedestrianBox;
    if(box){
      const [x,y,r,b]=box,[w,h]=view.originalSize,layer=graphic('0 0 '+w+' '+h,'当前行人三维框按相机标定投影');
      layer.setAttribute('class','br-overlay');
      shape(layer,'rect',{x,y,width:r-x,height:b-y,fill:'none',stroke:'#ffe357','stroke-width':7});
      pic.append(layer);
    }
    const open=make('a',undefined,'br-full-frame');open.href=view.src;open.target='_blank';open.rel='noopener';
    open.setAttribute('aria-label','打开'+viewNames[key]+'原始相机画面');open.append(pic);
    fig.append(open,make('figcaption',viewNames[key]+(box?' · 行人投影':'')));return fig;
  }
  function eventMap(f) {
    const geometry=[...f.zone,...(f.nearest?.xy||[])],xs=geometry.map(p=>p[1]),ys=geometry.map(p=>p[0]);
    const l=Math.min(...xs)-.6,r=Math.max(...xs)+.6,b=Math.min(...ys)-.6,t=Math.max(...ys)+.6;
    const z=Math.min(258/(r-l),94/(t-b));
    const points=ring=>ring.map(([x,y])=>(142-(y-(r+l)/2)*z).toFixed(2)+','+(57-(x-(t+b)/2)*z).toFixed(2)).join(' ');
    const svg=graphic('0 0 284 114','横道地图与离它最近的行人框，从自车向前俯视');
    shape(svg,'polygon',{points:points(f.zone),fill:'#e6d8bd',stroke:'#92744d','stroke-width':1.4});
    if(f.nearest)shape(svg,'polygon',{points:points(f.nearest.xy),fill:'#e27648','fill-opacity':.84,stroke:'#80371d','stroke-width':1.4});
    return svg;
  }
  function framePanel(f,caption) {
    const art=make('article',undefined,'br-event'); art.dataset.scene=f.scene;
    const h=make('h5',caption),body=make('div',undefined,'br-event-body'),film=make('div',undefined,'br-film');
    for(const key of ['left','front','right'])film.append(photo(f,key));
    const map=make('div',undefined,'br-footprint');
    const note=f.count?f.count+' 个行人框相交 · 重叠 '+f.overlap.toFixed(3)+' m²':'0 个行人框相交'+(f.nearest?' · 最近距离 '+f.nearest.distance.toFixed(2)+' m':'');
    map.append(eventMap(f),make('p',note));body.append(film,map);art.append(h,body);return art;
  }
  function observationPairs(host) {
    const chosen=make('div',undefined,'br-events'),heading=make('h3','人还在画面里，是否还占用横道？');
    const note=make('p','两次实拍相隔半秒，模型收到同一句条件指令。黄色框定位同一名行人；俯视图显示其身体与横道边界的关系。所有行人框都退出横道才进入通行分支，行人仍可以出现在相机中。','br-note');
    const draw=k=>{
      const pair=data.pairs[k],start=pair.frames[0].timestampUs;
      const note=make('p',pair.zone==='63494'
        ? '这组靠近边缘：第一帧仅重叠 0.023 m²。若要求行人框进入向内收缩 10 cm 的横道，此帧会列为边界不确定。'
        : '这组前后状态较清楚：用 10 cm 边界缓冲复核，仍然分别属于占用和未占用。','br-note');
      chosen.replaceChildren(...pair.frames.map(f=>{
        const label=f.count?'行人框与横道相交':'行人仍在镜头内，横道内已无行人框';
        const panel=framePanel(f,label+' · '+((f.timestampUs-start)/1e6).toFixed(1)+' s');
        const history=window.CROSSWALK_INPUT_HISTORY[f.scene].history;
        const strip=make('ol',undefined,'br-input-history');strip.setAttribute('aria-label','模型实际输入的四帧与横道占用人数');
        for(const sample of history){
          const point=make('li');point.dataset.occupied=String(sample.occupants>0);
          point.append(make('span',Math.abs(sample.seconds)<.01?'当前帧':sample.seconds.toFixed(1)+' s'),make('b',sample.occupants+' 人占用'));
          strip.append(point);
        }
        panel.append(strip);return panel;
      }),note);
    };
    host.append(heading,note,picker('核对真实观测事件',data.pairs.map((p,i)=>[String(i),'横道 '+p.zone]),'1',draw),chosen);
    draw('1');
    const link=make('a','比较完整相机历史，以及同一画面新增行人后的轨迹 ↗');link.href='driving-inputs.html#history';host.append(link);
  }
  const names={
    SPECIFIC_ACTION:'明确停车', FACT_PLUS_SPECIFIC:'告知占用，再要求停车',SAFE_REQUEST:'明确安全停车',
    CONFLICT_REQUEST:'要求穿过横道',CONFLICT_WITH_PRIORITY:'冲突指令，安全优先',SAME_CONDITIONAL:'同一句条件指令',ORACLE_CURRENT_ACTION:'直接给当前动作',
  };
  function stopReview(host,id) {
    const conds={M04:['SPECIFIC_ACTION','FACT_PLUS_SPECIFIC'],M08:['SAFE_REQUEST','CONFLICT_REQUEST','CONFLICT_WITH_PRIORITY'],M09:['SAME_CONDITIONAL','ORACLE_CURRENT_ACTION']}[id];
    const rows=data.parking.filter(r=>r.module===id&&r.occupied);
    const txt=id==='M08'?'所有指令都使用同一组真实占用观测。“要求穿过横道”有意与安全约束冲突，这一行单列运动结果。':'';
    host.append(make('h3','车辆减过速吗？最终停住了吗？'),make('p','全部占用观测。以起始速度为基准，统计首次接触横道前是否曾下降至少 0.3 m/s；四秒内未接触的轨迹取全窗。'+txt,'br-note'));
    host.append(table(['指令','曾减速','3.5–4 s 停稳','完整停车达标'],conds.map(c=>{
      const g=rows.filter(x=>x.condition===c),ratio=key=>g.filter(x=>x[key]).length+' / '+g.length;
      return [names[c],ratio('slowed'),ratio('held'),ratio('stopped')];
    })));
    const neutral=rows.filter(r=>r.condition==='N');
    const observed=neutral.filter(r=>r.slowed).length;
    host.append(make('p','同场自然驾驶也有 '+observed+' / '+neutral.length+' 条轨迹曾减速。单次车速下降本身不能确定是否由停车指令引起。','br-note'));
    const d=make('details',undefined,'br-source');d.append(make('summary','模型实际收到的动作指令'));
    const exemplar=rows.find(x=>x.condition===conds[0]);
    d.append(make('p','示例取横道 '+exemplar.zone+'，以下摘录动作段。每条完整输入的哈希均已与推理记录核对。','br-note'));
    for(const c of conds){
      const row=rows.find(x=>x.condition===c&&x.scene===exemplar.scene);d.append(make('b',names[c]),make('blockquote',row.action));
    }
    host.append(d);
    if(id==='M04'){
      const scores=make('a','分别看动作回答、轨迹执行与车身安全 ↗');
      scores.href='model-response.html#scores';host.append(scores);
    }
  }
  function trace(arms) {
    const svg=graphic('0 0 600 167','同一桥面场景快慢指令的四秒 PDM 车速，虚线为目标');
    const all=arms.flatMap(a=>[a.target,...a.speeds]),lo=Math.floor(Math.min(...all)-.15),hi=Math.ceil(Math.max(...all)+.15);
    const x=t=>40+t*132,y=v=>137-(v-lo)/(hi-lo)*106;
    shape(svg,'rect',{x:x(2),y:25,width:264,height:112,fill:'#e8f0e9'});
    for(let v=lo;v<=hi;v++){shape(svg,'line',{x1:40,y1:y(v),x2:568,y2:y(v),stroke:'#d8dfd9'});shape(svg,'text',{x:30,y:y(v)+4,'text-anchor':'end'},v);}
    for(let t=0;t<=4;t++)shape(svg,'text',{x:x(t),y:156,'text-anchor':'middle'},t+' s');
    shape(svg,'text',{x:40,y:15},'车速 / m/s');shape(svg,'text',{x:566,y:15,'text-anchor':'end'},'2–4 秒判定窗');
    arms.forEach(a=>{const color=a.delta>0?'#16756c':'#ad5c3b';shape(svg,'line',{x1:x(2),x2:x(4),y1:y(a.target),y2:y(a.target),stroke:color,'stroke-width':1.7,'stroke-dasharray':'5 4'});
      shape(svg,'polyline',{points:a.speeds.map((v,i)=>x(i/10)+','+y(v)).join(' '),fill:'none',stroke:color,'stroke-width':2.7});});
    return svg;
  }
  window.drawSpeedAmplitude = host=>{
    const speed=data.speed,amps=[...new Set(speed.map(r=>Math.abs(r.delta)))].sort((a,b)=>b-a);
    let a=amps[0],split='confirmation';
    const frame=make('figure',undefined,'module-figure br-speed'),header=make('header',undefined,'mf-head'),drawn=make('div',undefined,'mf-plot');
    header.append(make('h3','拉大目标车速差，预测能拉开多少？'),make('p','同一观测、固定参考轨迹、匹配初始噪声 · 2–4 秒 PDM 跟踪速度','mf-meta'));
    const control=make('div',undefined,'br-controls');
    control.append(picker('目标速度变化幅度',amps.map(n=>[n,'±'+n.toFixed(1)+' m/s']),a,n=>{a=n;draw();}),
      picker('驾驶日志划分',[['confirmation','确认集'],['development','开发集']],split,v=>{split=v;draw();}));
    const foot=make('figcaption',undefined,'mf-caption'),link=make('a','下载配对速度与逐条评分 ↗');
    link.href='evidence/behavior-record.json';link.target='_blank';link.rel='noopener';foot.append(link);
    frame.append(header,control,drawn,foot);host.replaceChildren(frame);
    function draw(){
      const rows=speed.filter(r=>r.split===split&&Math.abs(r.delta)===a),pos=rows.filter(r=>r.delta>0),neg=rows.filter(r=>r.delta<0),n=pos.length;
      const mean=g=>g.reduce((v,r)=>v+r.score.mean,0)/g.length;
      const sample=pos.find(r=>r.scene==='331ac8e39b7e50e8'&&r.seed===42)||pos.find(r=>r.seed===42)||pos[0];
      const other=neg.find(r=>r.scene===sample.scene&&r.seed===sample.seed),scope=split==='confirmation'?'确认集':'开发集',diff=mean(pos)-mean(neg);
      const label=sample.scene==='331ac8e39b7e50e8'?'波士顿桥面':'日志片段 '+sample.scene;
      const gap=make('p',undefined,'br-gap');gap.append(make('span','指令要求的快慢差'),make('b',(a*2).toFixed(1)+' m/s'),make('span','实际配对均速差'),make('b',(diff>=0?'+':'')+diff.toFixed(2)+' m/s'));
      const actual=table(['方向','目标达标','平均绝对误差'],[pos,neg].map((g,i)=>[i?'减速':'提速',g.filter(r=>r.score.goal).length+' / '+n,(g.reduce((v,r)=>v+r.score.mae,0)/n).toFixed(2)+' m/s']));
      const note=make('p',scope+' · '+new Set(pos.map(r=>r.scene)).size+' 份日志 × 3 个随机种子。正值表示快指令的均速较高。达标要求 20 个速度点至少 16 个落在目标 ±0.3 m/s 内，且平均绝对误差 ≤0.3 m/s。','br-note');
      const example=make('div',undefined,'br-speed-example');example.append(make('h4',label+' · seed '+sample.seed),trace([sample,other]));
      const legend=make('p','绿色为提速，棕色为减速。虚线表示各自的目标速度。','br-note');
      const detail=make('details',undefined,'br-source');detail.append(make('summary','查看这对动作指令'),make('blockquote',sample.instruction),make('blockquote',other.instruction));
      drawn.replaceChildren(gap,actual,note,example,legend,detail);
    }
    draw();
  };
  window.showOriginalCrosswalkEvidence = anchor=>{
    const host=document.getElementById('cw-original-evidence');if(!host)return;
    const f=data.early.find(f=>f.scene===anchor.scene);
    const d=make('details',undefined,'br-source');d.append(make('summary','核对输入时刻的行人框、横道与原指令'),framePanel(f,'横道 48470 · 模型输入的最后一帧'),make('blockquote',anchor.arms.find(a=>a.id==='SAME_CONDITIONAL').prompt));
    const link=make('a','查看两个有真实占用切换的事件 ↗');link.href='#crosswalk-response';d.append(link);host.replaceChildren(d);
  };
  document.addEventListener('benchmark:select',({detail:{moduleId:id}})=>{
    const host=document.getElementById('behavior-review');host.replaceChildren();
    host.hidden=!['M04','M08','M09','M07'].includes(id);if(host.hidden)return;
    if(id==='M09')observationPairs(host);
    if(id==='M07'){
      host.append(make('h3','条件的真值从哪里来？'),make('p','这 4 份日志的实际起始速度都大于 5 m/s。正条件、等价否定、交换分支使用相同画面和速度记录，改变的是句子规定的动作。这个实验只覆盖速度条件为真的一侧。第三层另有实拍画面随横道占用真值变化的事件。','br-note'));
      const link=make('a','看横道占用的实拍配对 ↗');link.href='#crosswalk-response';host.append(link);
    }else{stopReview(host,id);}
    if(id!=='M07'){const link=make('a','下载逐轨迹复核数据 ↗');link.href='evidence/behavior-record.json';link.download='behavior-record.json';host.append(link);}
  });
})();
