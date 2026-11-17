(() => {
  'use strict';
  const data=window.VISUAL_FACTOR_DATA;
  if (!data || !data.factors.length) return;
  const byId=id=>document.getElementById(id);
  const controls={factor:byId('vf-factor'),scene:byId('vf-scene'),operation:byId('vf-operation'),seed:byId('vf-seed')};
  const times=['−1.5 s','−1.0 s','−0.5 s','0.0 s'];
  const colors=['#326d57','#7a7796','#b2752b'];
  const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fixed=value=>Number(value).toFixed(3);
  const signed=value=>(value>0?'+':'')+fixed(value);
  const mean=values=>values.reduce((a,b)=>a+b,0)/values.length;
  const sd=values=>Math.sqrt(values.reduce((total,x)=>total+(x-mean(values))**2,0)/(values.length-1));
  const settings={factor:data.factors[0].id,scene:null,operation:null,seed:42,slot:3};
  let active=null;

  function options(element,items,value) {
    element.innerHTML=items.map(([id,label])=>'<option value="'+escape(id)+'">'+escape(label)+'</option>').join('');
    element.value=items.some(([id])=>String(id)===String(value))?String(value):String(items[0][0]);
    return element.value;
  }
  function factor() {
    return data.factors.find(f=>f.id===settings.factor);
  }
  function currentCase() {
    return factor().cases.find(c=>c.scene===settings.scene);
  }
  function configure() {
    settings.scene=options(controls.scene,factor().cases.map(c=>[c.scene,c.label]),settings.scene);
    const scene=currentCase();
    const temporal=settings.factor==='visual_history';
    const operators=temporal?[['reverse_past','逆置前三帧'],['repeat_current','重复当前画面']]:[['mask','局部遮挡'],['blur','局部低通']];
    if (!temporal&&scene.arms.some(a=>a.arm===settings.factor+'_inpaint')) operators.push(['inpaint','生成修补（辅助）']);
    settings.operation=options(controls.operation,operators,settings.operation);
    settings.seed=Number(options(controls.seed,scene.seeds.map(s=>[s,s]),settings.seed));
  }
  function armSpecs() {
    const scene=currentCase();
    if (settings.factor==='visual_history') {
      const label=settings.operation==='reverse_past'?'过去三帧逆置':'四槽重复当前';
      return [{arm:'original',label:'原始时序'},{arm:settings.operation,label}];
    }
    const name=settings.factor,blur=settings.operation==='blur',inpaint=settings.operation==='inpaint';
    return [{arm:'original',label:'原始实拍'},
            {arm:name+(inpaint?'_inpaint_background':blur?'_background_blur':'_background'),label:'邻近区域对照'},
            {arm:name+(inpaint?'_inpaint':blur?'_blur':'_region'),label:factor().title+(inpaint?'局部修补':'区域')}];
  }
  function sourceCard(spec) {
    const views=[['front_camera','正前'],['front_left_camera','左前'],['front_right_camera','右前']];
    const frame=(view,label)=>'<figure><a data-photo="'+view+'" href="#"><img width="960" height="540" data-view="'+view+'" alt="'+escape(spec.label+'，'+label+'相机')+'"></a><figcaption>'+label+'</figcaption></figure>';
    return '<article class="vf-card" data-arm="'+spec.arm+'"><h3>'+escape(spec.label)+'</h3>'+
      frame(...views[0])+'<div class="vf-sideviews">'+views.slice(1).map(v=>frame(...v)).join('')+'</div>'+
      '<p class="vf-frame-source"></p></article>';
  }
  function drawImages() {
    const scene=currentCase();
    for (const spec of active.specs) {
      const arm=scene.arms.find(a=>a.arm===spec.arm);
      const card=byId('vf-images').querySelector('[data-arm="'+spec.arm+'"]');
      for (const [view,paths] of Object.entries(arm.images)) {
        const src=paths[settings.slot];
        card.querySelector('[data-view="'+view+'"]').src=src;
        card.querySelector('[data-photo="'+view+'"]').href=src;
      }
      const mapping=arm.details.slotMapping||[0,1,2,3];
      const sourceTime=times[mapping[settings.slot]];
      const operation={mask:'遮挡',blur:'低通',inpaint:'生成修补'}[settings.operation];
      card.querySelector('.vf-frame-source').textContent=spec.arm==='original'?
        '原始相机观测 '+sourceTime:
        settings.factor==='visual_history'?'此槽位使用 '+sourceTime+' 的原始照片':
        '对应 '+sourceTime+' 观测，本帧含局部'+operation;
    }
    byId('vf-time').textContent=times[settings.slot];
    byId('vf-frame').setAttribute('aria-valuetext','输入槽位 '+times[settings.slot]);
  }
  function plot(series,palette) {
    const all=series.flatMap(s=>[[0,0],...s.points.slice(0,40).map(p=>[-p[1],p[0]])]);
    const xs=all.map(p=>p[0]),ys=all.map(p=>p[1]);
    const xmin=Math.min(...xs)-1,xmax=Math.max(...xs)+1,ymin=Math.min(...ys)-1,ymax=Math.max(...ys)+1;
    const width=520,height=420;
    const scale=Math.min(435/(xmax-xmin),338/(ymax-ymin));
    const left=48+(435-(xmax-xmin)*scale)/2,top=25+(338-(ymax-ymin)*scale)/2;
    const xy=([x,y])=>[left+(x-xmin)*scale,top+(ymax-y)*scale];
    const line=points=>points.map((p,i)=>(i?'L':'M')+xy(p).map(n=>n.toFixed(2)).join(',')).join(' ');
    const spacing=Math.max(xmax-xmin,ymax-ymin)>22?5:2;
    let grid='';
    for (let x=Math.ceil(xmin/spacing)*spacing;x<=xmax;x+=spacing) {
      const a=xy([x,ymin]),b=xy([x,ymax]);
      grid+='<path d="M'+a.join(',')+'L'+b.join(',')+'" stroke="#d2ddcf" stroke-width=".7"/>'+
        '<text x="'+a[0]+'" y="385" text-anchor="middle">'+x.toFixed(0)+'</text>';
    }
    for (let y=Math.ceil(ymin/spacing)*spacing;y<=ymax;y+=spacing) {
      const a=xy([xmin,y]),b=xy([xmax,y]);
      grid+='<path d="M'+a.join(',')+'L'+b.join(',')+'" stroke="#d2ddcf" stroke-width=".7"/>'+
        '<text x="37" y="'+(a[1]+4)+'" text-anchor="end">'+y.toFixed(0)+'</text>';
    }
    const lines=series.map((s,index)=>{
      const points=[[0,0],...s.points.slice(0,40).map(p=>[-p[1],p[0]])];
      const end=xy(points.at(-1));
      return '<path d="'+line(points)+'" fill="none" stroke="'+palette[index]+'" stroke-width="'+(index?2.8:4)+'" opacity="'+(index?1:.65)+'"/>'+
        '<circle cx="'+end[0]+'" cy="'+end[1]+'" r="3.8" fill="'+palette[index]+'"/>';
    }).join('');
    const origin=xy([0,0]);
    return '<svg viewBox="0 0 '+width+' '+height+'" role="img" aria-label="同一坐标与等米比例的原生预测叠图">'+
      grid+lines+'<circle cx="'+origin[0]+'" cy="'+origin[1]+'" r="3" fill="#223f32"/>'+
      '<text x="48" y="17">↑ 前方 / m</text><text x="270" y="410" text-anchor="middle">左 ←　横向 / m　→ 右</text></svg>';
  }
  function deviationPlot(rows,palette) {
    const baseline=rows[0].native.slice(0,40);
    const traces=rows.map(r=>r.native.slice(0,40).map((p,i)=>Math.hypot(p[0]-baseline[i][0],p[1]-baseline[i][1])));
    const upper=Math.max(.01,...traces.flat())*1.12;
    const x=t=>48+t/4*435,y=v=>164-v/upper*130;
    let grid='';
    for (let i=0;i<=4;i++) {
      const yy=y(upper*i/4);
      grid+='<path d="M48 '+yy+'H483" stroke="#d5decf" stroke-width=".7"/>'+
        '<text x="40" y="'+(yy+4)+'" text-anchor="end">'+(upper*i/4).toFixed(2)+'</text>';
      grid+='<text x="'+x(i)+'" y="185" text-anchor="middle">'+i+'</text>';
    }
    return '<svg viewBox="0 0 520 208" role="img" aria-label="每个预测时刻相对原图轨迹的位置差">'+
      '<text x="48" y="18">相对原图的同刻位置差 / m</text>'+grid+
      traces.map((points,i)=>'<polyline points="'+[[0,0],...points.map((v,j)=>[(j+1)/10,v])].map(([t,v])=>x(t).toFixed(2)+','+y(v).toFixed(2)).join(' ')+
        '" stroke="'+palette[i]+'" stroke-width="2.5" fill="none"/>').join('')+
      '<text x="500" y="204" text-anchor="end">预测时间 / s</text></svg>';
  }
  function render() {
    const scene=currentCase(),specs=armSpecs();
    const rows=specs.map(spec=>scene.rows.find(r=>r.arm===spec.arm&&r.seed===settings.seed));
    if (rows.some(r=>!r)) throw new Error('The selected trial is absent from the frozen results.');
    active={specs,rows};
    const temporal=settings.factor==='visual_history';
    const palette=temporal?[colors[0],colors[2]]:colors;
    byId('vf-images').classList.toggle('two',temporal);
    byId('vf-images').innerHTML=specs.map(sourceCard).join('');
    drawImages();
    const details=settings.factor==='road'?'只处理前相机的路缘及出口窄带，左右前相机保留原图。匹兹堡邻近对照也包含其他道路线索。':
      temporal?'所有相机使用相同时间映射，当前画面完整保留。拖动时间轴，可以核对过去槽位各自取自哪一张实拍。':
      settings.operation==='inpaint'?'辅助生成修补限定在逐帧核验的局部区域。最终模型输入保留支撑外的实拍像素，局部路面仍有接缝。':
      scene.scene==='4928802ac51c52fb'?'前车使用逐帧人工车身轮廓，邻近区域使用匹配操作。四个输入时刻都处理同一辆车。':
      scene.scene==='129adf77ebe05aa3'?'目标来自三维框投影；近处遮挡已扣除。拥挤画面中的邻近背景用同形状二维平移，高度有所改变。':
      '用三维标注框的相机投影定位目标，在四个时刻的可见视图中处理相同对象。邻近区域采用匹配的编辑形状、面积和高度。';
    byId('vf-condition').textContent=details;
    byId('vf-instruction').textContent=scene.instruction;
    byId('vf-source').href=scene.source;
    byId('vf-plot').innerHTML=plot(rows.map((r,i)=>({name:specs[i].label,points:r.native})),palette);
    byId('vf-deviations').innerHTML=deviationPlot(rows,palette);
    byId('vf-legend').innerHTML=specs.map((s,i)=>'<span><i style="background:'+palette[i]+'"></i>'+escape(s.label)+'</span>').join('');
    byId('vf-answers').innerHTML=rows.map((r,i)=>'<article><h3>'+escape(specs[i].label)+'</h3><blockquote lang="en">'+escape(r.reason)+'</blockquote></article>').join('');
    byId('vf-measures').innerHTML='<table><caption>原生 40 个同刻位置与同种子原图相比，单位为米。</caption><thead><tr>'+
      ['条件','同刻均距','RMS','4 秒端点差','向前 Δ','向左 Δ'].map(h=>'<th scope="col">'+h+'</th>').join('')+
      '</tr></thead><tbody>'+rows.map((r,i)=>'<tr><th scope="row">'+escape(specs[i].label)+'</th>'+
      ['meanDistanceM','rmsDistanceM','endpointDistanceM'].map(k=>'<td>'+fixed(r.metrics[k])+'</td>').join('')+
      ['forwardDeltaM','lateralDeltaM'].map(k=>'<td>'+signed(r.metrics[k])+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
    if (temporal) {
      const group=scene.rows.filter(r=>r.arm===settings.operation);
      const distances=group.map(r=>r.metrics.meanDistanceM);
      byId('vf-paired').textContent='三个匹配种子的同刻均距为 '+fixed(mean(distances))+' ± '+fixed(sd(distances))+
        ' m（均值 ± 种子标准差）。动作说明相对各自原图改变 '+group.filter(r=>r.metrics.reasonChanged).length+'/'+group.length+' 次。';
    } else {
      const control=scene.rows.filter(r=>r.arm===specs[1].arm);
      const target=scene.rows.filter(r=>r.arm===specs[2].arm);
      const differences=scene.seeds.map(seed=>target.find(r=>r.seed===seed).metrics.meanDistanceM-control.find(r=>r.seed===seed).metrics.meanDistanceM);
      byId('vf-paired').textContent='三个匹配种子的同刻均距，目标区域为 '+fixed(mean(target.map(r=>r.metrics.meanDistanceM)))+
        ' m，邻近区域为 '+fixed(mean(control.map(r=>r.metrics.meanDistanceM)))+' m。目标减邻近区域的配对差为 '+
        signed(mean(differences))+' ± '+fixed(sd(differences))+' m（均值 ± 种子标准差）。';
    }
    for (const link of document.querySelectorAll('[data-vf-overview]')) {
      const selected=['factor','scene','operation'].every(key=>link.dataset[key]===settings[key])&&Number(link.dataset.seed)===settings.seed;
      if (selected) link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
    }
  }
  options(controls.factor,data.factors.map(f=>[f.id,f.title]),settings.factor);
  configure();
  for (const [key,element] of Object.entries(controls)) {
    element.addEventListener('change',()=>{
      settings[key]=key==='seed'?Number(element.value):element.value;
      if (key==='factor') {
        settings.slot=settings.factor==='visual_history'?0:3;
        byId('vf-frame').value=String(settings.slot);
      }
      if (key==='factor'||key==='scene') configure();
      render();
    });
  }
  byId('vf-frame').addEventListener('input',event=>{settings.slot=Number(event.target.value);drawImages();});
  for (const link of document.querySelectorAll('[data-vf-overview]')) {
    link.addEventListener('click',()=>{
      settings.factor=link.dataset.factor;
      settings.scene=link.dataset.scene;
      settings.operation=link.dataset.operation;
      settings.seed=Number(link.dataset.seed);
      settings.slot=settings.factor==='visual_history'?0:3;
      controls.factor.value=settings.factor;
      byId('vf-frame').value=String(settings.slot);
      configure();
      render();
      byId('experiment').focus({preventScroll:true});
    });
  }
  render();
})();
