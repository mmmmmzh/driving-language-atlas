(() => {
  const data = window.STOP_HISTORY_STUDY;
  const root = document.getElementById('stop-history-section');
  if (!data || !root) return;
  const names = {observed:'原输入',text_only:'只改文字历史',expert_only:'只改专家历史',synchronized:'两处同步'};
  const escape = text => String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const number = value => value.toFixed(2);
  const signed = value => (value>0?'+':'')+number(value);
  const totalRows = data.arms.map(arm=>{
    const t=data.totals[arm];
    return '<tr><th scope="row">'+names[arm]+'</th><td>'+t.changedAnswer+'/18</td><td>'+t.strictStop+'/18</td><td>'+t.outside+'/18</td></tr>';
  }).join('');
  root.innerHTML = '<h2>停车时，模型更受哪条历史输入影响？</h2>'+
    '<p>六段停车日志各做四种输入、三个匹配种子。新历史让最早时刻多出 1.5 m/s，再平滑回到相同当前状态。相机、停车要求、导航、当前车速和加速度完全相同。当前位姿、速度、加速度的实际输入已逐项核验。</p>'+
    '<table><caption>18 条同场基线与各干预配对。三个采样共享同一观测。</caption><thead><tr><th scope="col">历史通路</th><th scope="col">回答变化</th><th scope="col">按时停稳</th><th scope="col">全窗守住横道</th></tr></thead><tbody>'+totalRows+'</tbody></table>'+
    '<div class="influence-controls"><label>停车观测<select id="stop-factor-scene">'+data.summaries.map(s=>'<option value="'+s.scene+'">横道 '+s.zone+' · '+s.scene.slice(0,4)+'</option>').join('')+'</select></label>'+
    '<label>配对种子<select id="stop-factor-seed">'+data.seeds.map(s=>'<option>'+s+'</option>').join('')+'</select></label></div><div id="stop-factor-record"></div>'+
    '<p class="diag-fine">只改专家历史时，复用相同的视觉语言模型缓存和动作说明。图像里的自车运动仍来自原日志，历史与视频存在人为冲突。安全判分针对原缓存的四秒交通状态。<a href="evidence/stop-history-results.json">72 条原生轨迹、输入校验与评分</a></p>';

  function historyChart(history) {
    const t=history.original.frame_times_s;
    const speed = h => h.velocity.map(v=>Math.hypot(...v));
    const original=speed(history.original), altered=speed(history.altered);
    const ymax=Math.max(...original,...altered)*1.12;
    const x=t=>45+(t+1.5)/1.5*505, y=v=>180-v/ymax*150;
    const trace = values => t.map((time,i)=>x(time).toFixed(2)+','+y(values[i]).toFixed(2)).join(' ');
    return '<svg viewBox="0 0 600 220" role="img" aria-label="输入的1.5秒速度历史，两种曲线在当前时刻相同">'+
      '<path d="M45 30V180H550" fill="none" stroke="#b2bfb5"/>'+
      '<polyline points="'+trace(original)+'" fill="none" stroke="#326f59" stroke-width="2.5"/>'+
      '<polyline points="'+trace(altered)+'" fill="none" stroke="#b0782e" stroke-width="2.5"/>'+
      '<text x="45" y="18" font-size="12" fill="#416157">过去车速 / m/s</text>'+
      '<text x="45" y="201" font-size="12">−1.5 s</text><text x="530" y="201" font-size="12">0 s</text>'+
      '<text x="36" y="184" text-anchor="end" font-size="12">0</text>'+
      '<text x="36" y="35" text-anchor="end" font-size="12">'+number(ymax)+'</text></svg>'+
      '<div class="influence-legend"><span><i style="background:#326f59"></i>原始运动</span><span><i style="background:#b0782e"></i>过去更快的运动</span></div>';
  }

  function render() {
    const sid=document.getElementById('stop-factor-scene').value;
    const seed=Number(document.getElementById('stop-factor-seed').value);
    const rows=data.arms.map(arm=>data.rows.find(r=>r.scene===sid&&r.seed===seed&&r.arm===arm));
    const summary=data.summaries.find(s=>s.scene===sid);
    const records=rows.map(r=>'<tr><th scope="row">'+names[r.arm]+'</th><td>'+number(r.scores.windowMaxMps)+'</td><td>'+
      number(r.scores.gapM)+'</td><td>'+(r.scores.contract.pass?'达标':'未达标')+'</td></tr>').join('');
    const answers=rows.filter(r=>r.arm==='observed'||r.arm==='text_only').map(r=>
      '<div><p>'+names[r.arm]+' · 动作说明</p><blockquote lang="en">'+escape(r.answer)+'</blockquote></div>').join('');
    const deltas=data.arms.slice(1).map(arm=>{
      const s=summary.maxWindowSpeedDeltaMps[arm];
      return names[arm]+' '+signed(s.mean)+' ± '+number(s.sd)+' m/s';
    }).join('　');
    document.getElementById('stop-factor-record').innerHTML = historyChart(data.histories[sid])+
      '<table><caption>3.5–4 秒最高速度与第 4 秒车头距横道入口。速度阈值为 0.2 m/s。</caption>'+
      '<thead><tr><th scope="col">输入</th><th scope="col">最高车速 / m/s</th><th scope="col">车头间距 / m</th><th scope="col">完整停车</th></tr></thead><tbody>'+records+'</tbody></table>'+
      '<div class="diag-quote">'+answers+'</div>'+
      '<p class="diag-fine">相对原输入，最高车速的三个种子配对差（均值 ± 种子标准差）　'+deltas+'。负值表示该窗口更慢。</p>';
  }
  root.querySelectorAll('select').forEach(select=>select.addEventListener('change',render));
  render();
})();
