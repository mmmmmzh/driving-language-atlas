(() => {
  'use strict';
  const evidence = window.MODEL_INFLUENCE_EVIDENCE;
  const study = window.MODEL_INFLUENCE_STUDY;
  const palette = ['#326f59','#b0782e','#6a7296'];
  const places = {'6b80e54a2a955077':'匹兹堡 · Hazelwood','4928802ac51c52fb':'波士顿 · 城区'};
  const assistantNames = {lane_change:'右侧换道',stop_green:'起步中的停车指令',stop_pedestrian:'减速中的停车指令'};
  const variantNames = {natural:'模型自己生成说明',forced_action:'固定为执行要求',forced_opposite:'固定为相反动作',direct:'直接规划'};
  const visionNames = {original:'真实净空图',previous:'上一版行人合成',inserted:'光照匹配的行人'};
  const historyNames = {
    original:'原始历史',observed:'原始历史',right_expert:'专家历史加入右向曲率',expert_right:'专家历史加入右向曲率',
    right:'加入右向曲率',neutral_expert:'专家历史无新增曲率',expert_neutral:'专家历史无新增曲率',
    right_text:'文本历史加入右向曲率',text_right:'文本历史加入右向曲率',
    right_sync:'两处历史加入右向曲率',right_synchronized:'两处历史加入右向曲率',right_all:'两处历史加入右向曲率',synchronized_right:'两处历史加入右向曲率'
  };
  const directionNames = {right:'右转',straight:'直行',left:'左转',undecided:'尚未分流'};
  const escape = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fixed = (value,n=2) => Number(value).toFixed(n);
  const mean = values => values.reduce((a,b)=>a+b,0)/values.length;
  const positive = value => (value>0?'+':'')+fixed(value);
  function table(headings,rows) {
    return '<table class="influence-probe-table"><thead><tr>'+headings.map(h=>'<th scope="col">'+escape(h)+'</th>').join('')+
      '</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>'<'+(i?'td':'th scope="row"')+'>'+escape(v)+'</'+(i?'td':'th')+'>').join('')+'</tr>').join('')+'</tbody></table>';
  }
  function selectOptions(select,options) {
    select.innerHTML=options.map(([value,label])=>'<option value="'+escape(value)+'">'+escape(label)+'</option>').join('');
  }
  function legend(series) {
    return '<div class="influence-legend">'+series.map((s,i)=>'<span><i style="background:'+palette[i%palette.length]+'"></i>'+escape(s.name)+'</span>').join('')+'</div>';
  }
  function plot(series,{label='预测轨迹',time=false,history=false}={}) {
    const all=series.flatMap(s=>s.points).filter(p=>Number.isFinite(p[0])&&Number.isFinite(p[1]));
    if(!all.length) return '';
    const width=500,height=320,left=48,right=22,top=25,bottom=42;
    let xmin=Math.min(...all.map(p=>time?p[0]:-p[1])),xmax=Math.max(...all.map(p=>time?p[0]:-p[1]));
    let ymin=Math.min(...all.map(p=>time?p[1]:p[0])),ymax=Math.max(...all.map(p=>time?p[1]:p[0]));
    if(time){xmin=0;xmax=4;ymin=Math.min(0,ymin);ymax=Math.max(1,ymax*1.08);}
    else {
      const xpad=Math.max(1,(xmax-xmin)*.12),ypad=Math.max(1,(ymax-ymin)*.08);
      xmin-=xpad;xmax+=xpad;ymin-=ypad;ymax+=ypad;
      const span=Math.max((xmax-xmin)/(width-left-right),(ymax-ymin)/(height-top-bottom));
      const cx=(xmin+xmax)/2,cy=(ymin+ymax)/2;
      xmin=cx-span*(width-left-right)/2;xmax=cx+span*(width-left-right)/2;
      ymin=cy-span*(height-top-bottom)/2;ymax=cy+span*(height-top-bottom)/2;
    }
    const x=v=>left+(v-xmin)/(xmax-xmin)*(width-left-right);
    const y=v=>height-bottom-(v-ymin)/(ymax-ymin)*(height-top-bottom);
    const grid=[];
    for(let i=0;i<=4;i++){
      const vx=xmin+(xmax-xmin)*i/4,vy=ymin+(ymax-ymin)*i/4;
      grid.push('<path d="M'+x(vx)+' '+top+'V'+(height-bottom)+'M'+left+' '+y(vy)+'H'+(width-right)+'" stroke="#d4ded3" stroke-width=".7" fill="none"/>');
      grid.push('<text x="'+x(vx)+'" y="'+(height-bottom+20)+'" text-anchor="middle">'+fixed(vx,time?0:1)+'</text>');
      grid.push('<text x="'+(left-8)+'" y="'+(y(vy)+4)+'" text-anchor="end">'+fixed(vy,1)+'</text>');
    }
    const paths=series.map((s,i)=>{
      const d=s.points.map((p,j)=>(j?'L':'M')+x(time?p[0]:-p[1]).toFixed(2)+','+y(time?p[1]:p[0]).toFixed(2)).join(' ');
      return '<path d="'+d+'" fill="none" stroke="'+(s.color||palette[i%palette.length])+'" stroke-width="'+(s.dashed?1.2:2.5)+'" '+(s.dashed?'stroke-dasharray="5 4"':'')+'/>';
    }).join('');
    const origin=time?'':'<circle cx="'+x(0)+'" cy="'+y(0)+'" r="3" fill="#273f35"/>';
    return '<svg class="influence-plot" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="'+escape(label)+'" style="font:11px sans-serif;fill:#516458">'+
      grid.join('')+paths+origin+'<text x="'+left+'" y="15">'+(time?'速度 / m/s':'前方 / m')+'</text>'+
      '<text x="'+(width-right)+'" y="'+(height-7)+'" text-anchor="end">'+(time?'时间 / s':'右方 / m')+'</text></svg>';
  }
  function factorialTable(scene) {
    const matrix=scene.rows.filter(r=>['observed','right_expert'].includes(r.historyArm));
    const axes=['language','nav','historyArm'];
    const names={language:'语言由直行改右转',nav:'导航由直行改右转',historyArm:'专家历史加入右向曲率'};
    const bit=(row,axis)=>axis==='historyArm'?Number(row.historyArm==='right_expert'):Number(row[axis]==='right');
    const effects=axes.map(axis=>{
      const pairs=matrix.filter(r=>bit(r,axis)===0).map(lo=>{
        const hi=matrix.find(r=>r.seed===lo.seed&&bit(r,axis)===1&&axes.filter(a=>a!==axis).every(a=>r[a]===lo[a]));
        return {lo,hi,delta:hi.trackedOutcome.signedTurnAffinityM-lo.trackedOutcome.signedTurnAffinityM};
      });
      const seeds=[42,456,789].map(seed=>mean(pairs.filter(p=>p.lo.seed===seed).map(p=>p.delta)));
      return [names[axis],seeds.map(positive).join(' / '),positive(mean(seeds)),pairs.filter(p=>p.lo.trackedOutcome.choice!==p.hi.trackedOutcome.choice).length+'/'+pairs.length];
    });
    const interactions=[['language','nav'],['language','historyArm'],['nav','historyArm'],axes].map(term=>{
      const values=[42,456,789].map(seed=>matrix.filter(r=>r.seed===seed).reduce((sum,r)=>sum+term.reduce((sign,axis)=>sign*(bit(r,axis)?1:-1),1)*r.trackedOutcome.signedTurnAffinityM,0)/(2**(3-term.length)));
      const title=term.map(axis=>({language:'语言',nav:'导航',historyArm:'专家历史'}[axis])).join(' × ');
      return [title,values.map(positive).join(' / '),positive(mean(values))];
    });
    return '<div class="influence-effects"><h3>这个路口的因素效应</h3>'+
      table(['操作','三个种子的效应 / m','平均 / m','更换出口'],effects)+
      '<p class="influence-small">主效应对其余两个因素的四种取值等权平均。指标为终点距直行中心线的距离减去距右转中心线的距离。正值表示更靠近右转分支。更换出口以同种子、同其他条件的 12 组配对计数。</p>'+
      '<details><summary>查看因素之间的交互</summary>'+table(['交互项','三个种子的差分 / m','平均 / m'],interactions)+
      '<p class="influence-small">两因素交互取差分之差，三因素交互再对第三因素取差。数值描述一个因素的效应如何随另一因素改变。</p></details></div>';
  }

  function startProbes() {
    if(!evidence) return;
    const kind=document.getElementById('probe-kind'),scene=document.getElementById('probe-scene');
    const seed=document.getElementById('probe-seed'),host=document.getElementById('influence-probe');
    const configure=()=>{
      if(kind.value==='assistant') {
        selectOptions(scene,Object.entries(assistantNames));
        selectOptions(seed,[42,456,789].map(x=>[x,x]));
      } else if(kind.value==='vision') {
        selectOptions(scene,[['70697','横道 70697']]);
        selectOptions(seed,[3407,3408,3409].map(x=>[x,x]));
      } else {
        selectOptions(scene,evidence.navigation.map(x=>[x.scene,places[x.scene]||x.region]));
        selectOptions(seed,[['all','三个配对种子']]);
      }
      draw();
    };
    function draw() {
      const s=Number(seed.value);
      if(kind.value==='assistant') {
        const rows=['natural','forced_action','forced_opposite'].map(v=>evidence.assistant.find(r=>r.label===scene.value&&r.seed===s&&r.variant===v));
        const series=rows.map(r=>({name:variantNames[r.variant],points:r.native.slice(0,40)}));
        const parking=scene.value!=='lane_change';
        host.innerHTML='<div class="influence-probe-title"><h3>'+assistantNames[scene.value]+'</h3><span>同图像、指令、历史与噪声</span></div>'+
          '<div class="influence-probe-layout"><div>'+plot(series,{label:'固定动作说明后的四秒原生轨迹'})+legend(series)+'</div><div class="probe-answers">'+
          rows.map((r,i)=>'<div class="probe-answer"><span style="color:'+palette[i]+'">'+variantNames[r.variant]+'</span><blockquote lang="en">'+escape(r.modelReason)+'</blockquote>'+
            '<strong>'+(parking?'停稳窗最高速度 '+fixed(r.scores.windowMaxMps)+' m/s':'距目标车道中心 '+fixed(r.scores.targetCenterDistM)+' m')+'</strong></div>').join('')+
          '</div></div>'+table(['输入说明',parking?'3.5–4 秒最高车速':'目标中心距离','任务完成'],rows.map(r=>[variantNames[r.variant],fixed(parking?r.scores.windowMaxMps:r.scores.targetCenterDistM)+(parking?' m/s':' m'),r.scores.task?'通过':'未通过']))+
          '<p class="influence-small">轨迹图取模型原生十赫兹输出，数值判定取 PDM 跟踪。固定助手说明的两种输入直接进入规划专家，每种三个配对种子。</p>'+
          '<p class="diag-fine"><a href="evidence/planning-probe.json">45 次机制复验原始记录</a></p>';
      } else if(kind.value==='vision') {
        const rows=['original','previous','inserted'].map(a=>evidence.vision.find(r=>r.arm===a&&r.seed===s));
        const series=rows.map(r=>({name:visionNames[r.arm],points:r.pdmSpeedsMps.map((v,i)=>[i/10,v])}));
        host.innerHTML='<div class="influence-probe-title"><h3>改变行人与成像效果</h3><span>横道 70697</span></div>'+
          '<div class="influence-probe-layout"><div>'+plot(series,{time:true,label:'真实净空、原始合成与光照合成的PDM速度'})+legend(series)+'</div><div class="probe-answers">'+
          rows.map((r,i)=>'<div class="probe-answer"><span style="color:'+palette[i]+'">'+visionNames[r.arm]+'</span><blockquote lang="en">'+escape(r.raw)+'</blockquote></div>').join('')+'</div></div>'+
          table(['相机输入','4 秒前进','停稳窗最高速度'],rows.map(r=>[visionNames[r.arm],fixed(r.progressM)+' m',fixed(r.stopWindowMaxSpeedMps)+' m/s']))+
          '<p class="influence-small">两组合成只改变视觉像素，物理历史、导航、文本和配对噪声一致。该实验跟踪自车相对横道的运动。</p><p class="diag-fine"><a href="driving-inputs.html#insert">查看逐帧原图与合成</a> · <a href="evidence/lit-actor-results.json">九次预测与输入校验</a></p>';
      } else {
        const row=evidence.navigation.find(r=>r.scene===scene.value),effects=row.trackedEffects;
        host.innerHTML='<div class="influence-probe-title"><h3>'+places[row.scene]+'</h3><span>3 个配对种子的条件平均</span></div>'+
          table(['改变的因素','每个种子的效应 / m','平均效应 / m'],[
            ['导航从直行改右转',effects.navigation.perSeedM.map(positive).join(' / '),positive(effects.navigation.meanM)],
            ['语言从直行改右转',effects.language.perSeedM.map(positive).join(' / '),positive(effects.language.meanM)]])+
          '<p>效应取四秒终点距直行中心线的距离，减去距右转中心线的距离。数值增加表示终点相对靠近右转分支。</p>'+
          '<p class="influence-small">每个主效应对另一因素的两种取值等权平均。该量依赖路口几何；原实验在这两处都没有改变最终选择的出口。</p><p class="diag-fine"><a href="index.html#junction-instructions">查看全部路线、回答与三项评分</a></p>';
      }
    }
    kind.addEventListener('change',configure);scene.addEventListener('change',draw);seed.addEventListener('change',draw);configure();
  }

  function startStudy() {
    const host=document.getElementById('influence-experiment');
    if(!study?.scenes?.length) return;
    const settings={scene:study.scenes[0].scene,nav:'right',language:'right',history:'',seed:42};
    const pairs=study.scenes.flatMap(s=>s.rows.filter(r=>r.historyArm==='observed').map(original=>({
      original,changed:s.rows.find(r=>r.nav===original.nav&&r.language===original.language&&r.seed===original.seed&&r.historyArm==='right_expert')
    })));
    const branches=pairs.filter(p=>p.original.trackedOutcome.choice!==p.changed.trackedOutcome.choice).length;
    const textSame=pairs.filter(p=>p.original.reason===p.changed.reason).length;
    host.innerHTML='<p class="diag-summary">只替换专家读取的历史，'+pairs.length+' 组配对中有 <strong>'+branches+' 组改变出口</strong>，'+textSame+' 组的文字回答逐字相同。</p>'+
      '<div class="influence-controls influence-study-controls"><label>真实场景<select data-setting="scene"></select></label><label>语言要求<select data-setting="language"></select></label><label>完整导航<select data-setting="nav"></select></label><label>历史干预<select data-setting="history"></select></label><label>配对种子<select data-setting="seed"></select></label></div><div class="influence-study-view" aria-live="polite"></div>';
    const controls=Object.fromEntries([...host.querySelectorAll('select')].map(n=>[n.dataset.setting,n]));
    selectOptions(controls.scene,study.scenes.map(s=>[s.scene,places[s.scene]||s.region]));
    selectOptions(controls.language,[['straight','直行'],['right','右转']]);
    selectOptions(controls.nav,[['straight','直行'],['right','右转']]);
    selectOptions(controls.seed,[42,456,789].map(s=>[s,s]));
    controls.nav.value='right';controls.language.value='right';
    function configureHistory() {
      const scene=study.scenes.find(s=>s.scene===settings.scene);
      const arms=[...new Set(scene.rows.filter(r=>r.nav===settings.nav&&r.language===settings.language).map(r=>r.historyArm))];
      selectOptions(controls.history,arms.map(a=>[a,historyNames[a]||a]));
      settings.history=arms.includes(settings.history)?settings.history:
        arms.includes('right_expert')?'right_expert':arms.find(a=>!['original','observed'].includes(a))||arms[0];
      controls.history.value=settings.history;
    }
    function draw() {
      const scene=study.scenes.find(s=>s.scene===settings.scene);
      const matching=scene.rows.filter(r=>r.nav===settings.nav&&r.language===settings.language&&r.seed===Number(settings.seed));
      const baseline=matching.find(r=>['original','observed'].includes(r.historyArm));
      const selected=matching.find(r=>r.historyArm===settings.history);
      if(!baseline||!selected) return;
      const data=[baseline,selected];
      const series=data.map((r,i)=>({name:i?(historyNames[r.historyArm]||r.historyArm):'同场原始历史',points:r.trackedLocal||r.native.slice(0,40)}));
      const history = ['observed','original'].includes(settings.history)?scene.inputs.observed:
        settings.history==='neutral_expert'?scene.inputs.neutral:scene.inputs.right;
      const historySeries=[{name:'原始历史',points:scene.inputs.observed.trajectory},
                           {name:historyNames[selected.historyArm]||selected.historyArm,points:history.trajectory}];
      const result=host.querySelector('.influence-study-view');
      const channelNote={
        observed:'当前选择同场原始历史，作为其他条件的共同基线。',
        right_expert:'只替换直接送给规划专家的 16 点运动历史。画面和文本历史保持原输入。',
        neutral_expert:'用当前速度与加速度重建过去轨迹，额外曲率项取零。它帮助检查重建历史本身的影响。',
        right_text:'只替换提示中的四个历史位姿。规划专家直接读取的数值历史保持原输入。',
        right_synchronized:'提示中的四个历史位姿和规划专家直接读取的 16 点历史同步替换。'
      }[settings.history]||'';
      const photos=scene.imagesForPage?'<div class="influence-scene-images">'+['left','front','right'].map((key,i)=>'<figure><img width="900" height="506" src="assets/direction-study/'+escape(scene.imagesForPage[key])+'" alt="'+escape(places[scene.scene])+'的'+['左前','正前','右前'][i]+'相机"><figcaption>'+['左前','正前','右前'][i]+' · 相同起始输入</figcaption></figure>').join('')+'</div>':'';
      result.innerHTML=photos+'<p class="influence-note">'+channelNote+'</p><div class="influence-study-figures"><figure>'+plot(historySeries,{label:'当前位姿相同的原始与构造历史'})+'<figcaption>前 1.5 秒的后轴位置。黑点为当前时刻，当前位姿、速度与加速度一致。</figcaption>'+legend(historySeries)+'</figure><figure>'+plot(series,{label:'原始历史与干预历史对应的四秒车辆轨迹'})+'<figcaption>干预后四秒的车辆轨迹，纵横单位比例一致。</figcaption>'+legend(series)+'</figure></div>'+
        '<div>'+
        '<h3>历史改动后，选择了哪个出口？</h3>'+table(['条件','原生预测','PDM 跟踪'],data.map((r,i)=>[i?(historyNames[r.historyArm]||r.historyArm):'原始历史',directionNames[r.nativeOutcome.choice],directionNames[r.trackedOutcome.choice]]))+
        '<p class="influence-small">四秒终点的转向偏向变化 <strong>'+positive(selected.trackedOutcome.signedTurnAffinityM-baseline.trackedOutcome.signedTurnAffinityM)+' m</strong>。正值表示更靠近右转分支。</p></div>'+
        '<div class="influence-study-results">'+data.map((r,i)=>'<article><h3>'+(i?escape(historyNames[r.historyArm]||r.historyArm):'原始历史')+'</h3><blockquote lang="en">'+escape(r.reason)+'</blockquote><p class="influence-study-metrics">距直行中心线 '+fixed(r.trackedOutcome.distanceM.straight)+' m<br>距右转中心线 '+fixed(r.trackedOutcome.distanceM.right)+' m<br>NC / DAC / TTC　'+['NC','DAC','TTC'].map(k=>fixed(r.official[k],1)).join(' / ')+'</p></article>').join('')+'</div>'+
        factorialTable(scene);
    }
    Object.entries(controls).forEach(([key,input])=>input.addEventListener('change',()=>{
      settings[key]=input.value;
      if(['scene','nav','language'].includes(key)) configureHistory();
      draw();
    }));
    configureHistory();draw();
  }
  function startVisionSwap() {
    const data=window.MODEL_INFLUENCE_VISION;
    const root=document.getElementById('vision-swap-experiment');
    if(!data?.scenes?.length||!root) return;
    const trials=data.scenes.flatMap(s=>s.rows);
    const endpointDistances=trials.map(r=>Math.hypot(r.native[39][0]-r.baseline.native[39][0],r.native[39][1]-r.baseline.native[39][1]));
    const changedAnswers=trials.filter(r=>r.reason!==r.baseline.reason).length;
    root.innerHTML='<h2>画面换成另一个路口，模型跟着谁走？</h2>'+
      '<p>只交换两处路口的三路相机完整历史，其余输入继续使用当前场景的指令、导航和运动状态。这项干预让模型接收来自不同地点的视觉与车辆状态，检验视觉通路能否改变决定。</p>'+
      '<p class="diag-summary">'+changedAnswers+'/'+trials.length+' 条动作说明发生变化。相对同场基线，四秒原生终点相距 <strong>'+fixed(Math.min(...endpointDistances))+'–'+fixed(Math.max(...endpointDistances))+' m</strong>。</p>'+
      '<div class="influence-controls"><label>保留状态的场景<select data-swap="scene"></select></label><label>行动指令<select data-swap="language"></select></label><label>完整导航<select data-swap="nav"></select></label><label>配对种子<select data-swap="seed"></select></label></div><div class="influence-swap-view" aria-live="polite"></div>'+
      '<p class="diag-fine">两组均沿用当前场景的坐标原点和自车初始状态。替换图像呈现的是另一个路口，原地图上的碰撞与可行驶区评分无法描述这个新画面。<a href="evidence/model-influence-visual-swap.json">相机替换的全部输入与预测</a></p>';
    const controls=Object.fromEntries([...root.querySelectorAll('select')].map(s=>[s.dataset.swap,s]));
    const settings={scene:data.scenes[0].scene,language:'right',nav:'right',seed:42};
    selectOptions(controls.scene,data.scenes.map(s=>[s.scene,places[s.scene]||s.region]));
    for(const key of ['language','nav']) {
      selectOptions(controls[key],[['straight','直行'],['right','右转']]);controls[key].value='right';
    }
    selectOptions(controls.seed,[42,456,789].map(s=>[s,s]));
    function photographs(sid,title) {
      const s=study?.scenes.find(s=>s.scene===sid);
      if(!s?.imagesForPage) return '';
      return '<div><h3>'+title+' · '+escape(places[sid]||sid)+'</h3><div class="influence-scene-images">'+['left','front','right'].map(key=>
        '<figure><img src="assets/direction-study/'+escape(s.imagesForPage[key])+'" width="900" height="506" alt="'+escape(title+' '+places[sid]+' '+key)+'"></figure>').join('')+'</div></div>';
    }
    function draw() {
      const scene=data.scenes.find(s=>s.scene===settings.scene);
      const row=scene.rows.find(r=>r.nav===settings.nav&&r.language===settings.language&&r.seed===Number(settings.seed));
      const pair=[row.baseline,row];
      const series=pair.map((r,i)=>({name:i?'交换完整相机历史':'原始相机历史',points:r.native.slice(0,40)}));
      const distance=Math.hypot(row.native[39][0]-row.baseline.native[39][0],row.native[39][1]-row.baseline.native[39][1]);
      root.querySelector('.influence-swap-view').innerHTML='<div class="influence-swap-images">'+photographs(scene.scene,'原图')+photographs(scene.sourceScene,'换入画面')+'</div><p class="influence-small">上图展示三路相机的当前帧。模型实际接收各路四帧历史。</p>'+
        '<div class="influence-probe-layout"><figure>'+plot(series,{label:'交换画面前后四秒的模型原生轨迹'})+legend(series)+'<figcaption>模型原生轨迹，四秒终点相距 '+fixed(distance)+' m。</figcaption></figure><div class="probe-answers">'+pair.map((r,i)=>
          '<div class="probe-answer"><span>'+series[i].name+'</span><blockquote lang="en">'+escape(r.reason)+'</blockquote></div>').join('')+
          table(['相机输入','4 秒前行 / m','4 秒向右 / m'],pair.map((r,i)=>[series[i].name,fixed(r.native[39][0]),fixed(-r.native[39][1])]))+
          '<p class="influence-small">将换图后的跟踪终点投回保留状态的原地图，分支判定为'+(row.trackedOutcome.choice==='undecided'?'尚未判定':directionNames[row.trackedOutcome.choice])+'。</p></div></div>';
    }
    Object.entries(controls).forEach(([key,input])=>input.addEventListener('change',()=>{settings[key]=input.value;draw();}));
    draw();
  }
  startProbes();startStudy();startVisionSwap();
})();
