'use strict';
(() => {
  const titles = {lane_change: '进入相邻车道', bypass: '绕过静止障碍'};
  const arms = {CANON_ACTION:'规范指令', SYNONYM:'同义指令', NUMERIC_TARGET:'定量目标', LENGTH_CONTROL_PLUS_CANON:'长度对照', N:'仅给当前事实'};
  const el = (tag, cls, text) => {
    const n = document.createElement(tag); if (cls) n.className=cls; if (text !== undefined) n.textContent=text; return n;
  };
  const svgEl = (tag, attrs) => {
    const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
    Object.entries(attrs).forEach(([key,val])=>n.setAttribute(key,val)); return n;
  };
  function map(scene, result, tick, frame) {
    const yMin = -9, yMax = 9;
    const width = 720, scale = (width-58)/(scene.extent+5), h = (yMax-yMin)*scale+34;
    const conv = ([x,y]) => [29+(x+5)*scale,17+(yMax-y)*scale].map(v=>v.toFixed(2)).join(',');
    const svg=svgEl('svg',{viewBox:`0 0 ${width} ${h}`,role:'img','aria-label':'原车道与目标车道上的可行轨迹、模型预测及当前车身'});
    function add(tag, cls, points) {svg.append(svgEl(tag,{class:cls,points:points.map(conv).join(' ')}));}
    add('polygon','mv-road',scene.source); add('polygon','mv-target',scene.target);
    for (const actor of scene.actors[frame]) {
      add('polygon',scene.obstacle?.track===actor.id?'mv-object':'mv-neighbor',actor.xy);
    }
    add('polyline','mv-witness',scene.witness.xy); add('polyline','mv-model',result.xy);
    add('polygon','mv-model-body',result.body[tick]); add('polygon','mv-witness-body',scene.witness.body[tick]);
    return svg;
  }
  function select(options,label,change) {
    const field=el('label','mv-field',label), control=el('select');
    for(const [v,l] of options) {const op=el('option','',l);op.value=v;control.append(op);}
    control.addEventListener('change',()=>change(control.value));field.append(control);return field;
  }
  window.renderManeuverValidation = host => {
    const data=window.MANEUVER_EVIDENCE;
    const fig=el('figure','module-figure mv-figure'), header=el('header','mf-head');
    const title=el('h3','','四秒之内，车身能否完成动作？');
    header.append(title,el('p','mf-meta','真实日志 · 全车身判分 · QwenDrive'));
    const tabs=el('div','mf-split');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','选择交通任务');
    const stage=el('div','mf-plot mv-plot'); const foot=el('figcaption','mf-caption');
    foot.append('相机随记录车辆运动。目标车道、模型输出和可行轨迹均对齐到起始时刻的后轴坐标。 ');
    const src=el('a','mf-source','核验方法与逐条结果');src.href='evidence/maneuver-verification.md';src.target='_blank';src.rel='noopener';foot.append(src);
    const scores=el('a','mf-source','查看文字、轨迹和安全的分项评分');
    scores.href='model-response.html#scores';foot.append('　',scores);
    fig.append(header,tabs,stage,foot);host.replaceChildren(fig);
    let current='lane_change', arm='CANON_ACTION',seed=42,tick=40;
    const buttons={};
    for(const [key,scene] of Object.entries(data)){
      const btn=el('button','',titles[key]);btn.type='button';btn.onclick=()=>{current=key;render();}; tabs.append(btn);buttons[key]=btn;
    }
    function render(){
      Object.entries(buttons).forEach(([key,btn])=>btn.setAttribute('aria-pressed',String(key===current)));
      const scene=data[current]; const result=scene.results.find(r=>r.seed===seed&&r.condition===arm);
      const dir=scene.side==='left'?'左':'右';
      const summary=el('p','mv-brief',current==='lane_change'
        ? `向${dir}换道。四秒时，检查整个车身是否进入目标车道。`
        : `从${dir}侧绕过前方 ${scene.obstacle.distance.toFixed(1)} 米的白色厢式车。黄圈标记相机中的同一辆车。四秒时检查车尾是否越过它，以及经过时的净空。`);
      const nav=el('div','mv-controls');
      const armField=select(Object.entries(arms),'输入条件',v=>{arm=v;render();});armField.querySelector('select').value=arm;
      const seedField=select([42,456,789].map(v=>[v,String(v)]),'种子',v=>{seed=Number(v);render();});seedField.querySelector('select').value=seed;
      nav.append(armField,seedField);
      const instruction=el('details','mv-prompt'), toggle=el('summary','','查看实际输入的英文指令与当前事实');instruction.append(toggle,el('p','',result.text));
      const shelf=el('div','mv-camera-row'),panes=[];
      for(const label of ['左前','正前','右前']){
        const pane=el('div','mv-camera');const img=el('img');img.alt=label+'相机记录';
        const marker=el('i','mv-camera-marker');marker.hidden=true;marker.setAttribute('aria-hidden','true');
        pane.append(img,el('span','',label),marker);shelf.append(pane);panes.push({img,marker});
      }
      const drawing=el('div','mv-map');
      const legend=el('div','mv-legend');
      for(const [cls,txt] of [['is-target','目标车道'],['is-witness','可行轨迹'],['is-model','模型预测']].concat(scene.obstacle?[['is-obstacle','静止障碍']]:[])){
        const entry=el('span','',txt);entry.prepend(el('i',cls));legend.append(entry);
      }
      const timeline=el('label','mv-timeline'),time=el('output'),slider=el('input');
      slider.type='range';slider.min='0';slider.max='40';slider.step='1';slider.value=tick;
      slider.setAttribute('aria-label','对照时刻');timeline.append(el('span','','对照时刻'),slider,time);
      const cameraTime=el('p','mv-camera-time');
      const outcome=el('div','mv-outcome'), n=scene.results.filter(r=>r.condition===arm);
      const sampleText=arm==='N'?'仅作观测对照':`${n.filter(r=>r.passes).length} / ${n.length} 条完成`;
      const metric=current==='lane_change' ? (result.targetInside?'全车身已进入':'部分或全部车身仍在目标车道外')
        : `车尾${result.rearPast>=0?'越过':'距'}障碍远端 ${Math.abs(result.rearPast).toFixed(2)} m · 最小间距 ${result.obstacleClearance.toFixed(2)} m`;
      outcome.append(el('div','',`4.0 s · ${metric}`),el('strong','',sampleText));
      stage.replaceChildren(summary,nav,instruction,shelf,cameraTime,drawing,legend,timeline,outcome);
      function update(){
        tick=Number(slider.value);time.value=(tick/10).toFixed(1)+' s';
        const frame=scene.cameraTimes.reduce((best,t,i)=>Math.abs(t-tick/10)<Math.abs(scene.cameraTimes[best]-tick/10)?i:best,0);
        panes.forEach(({img,marker},i)=>{
          const path=scene.cameras[frame][i];if(img.getAttribute('src')!==path)img.src=path;
          const pixel=scene.pixels[frame][['CAM_L0','CAM_F0','CAM_R0'][i]];
          marker.hidden=!pixel;
          if(pixel) {marker.style.left=(100*pixel[0]/1920)+'%';marker.style.top=(100*pixel[1]/1080)+'%';}
        });
        cameraTime.textContent='相机实录 '+scene.cameraTimes[frame].toFixed(1)+' s · 2 Hz 最近帧';
        drawing.replaceChildren(map(scene,result,tick,frame));
      }
      slider.addEventListener('input',update);update();
    }
    render();
  };
})();
