(() => {
  "use strict";

  const data = window.DIRECTION_CASES;
  const places = { "6b80e54a2a955077": "匹兹堡 · Hazelwood", "4928802ac51c52fb": "波士顿 · 城区" };
  const directions = { right: "右转", straight: "直行", none: "无附加指令", unspecified: "未明说方向", undecided: "尚未分流" };
  const command = { straight: "GO STRAIGHT", right: "TURN RIGHT" };
  const actions = { right: "Turn right at the upcoming intersection.", straight: "Drive straight through the upcoming intersection.", none: "未附加行动指令" };
  const colors = { ground: "#e9ede6", road: "#d2d9cf", ink: "#354d46", native: "#9a560f", tracked: "#095f58" };
  const esc = text => String(text).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pixels = ([x, y]) => [103 - y * 6, 249 - x * 6];
  const path = points => points.map((p, i) => (i ? "L" : "M") + pixels(p).map(v => v.toFixed(2)).join(",")).join(" ");
  const line = (points, attributes) => `<path d="${path(points)}" fill="none" ${attributes}/>`;

  function mapSvg(scene, trial, id) {
    const grid = [];
    for (let x = -5; x <= 40; x += 5) grid.push(line([[x, 18], [x, -38]], 'stroke="#d9dfd6" stroke-width=".65"'));
    for (let y = -35; y <= 15; y += 5) grid.push(line([[-7, y], [43, y]], 'stroke="#d9dfd6" stroke-width=".65"'));
    const guides = Object.values(scene.guides);
    const [cx, cy] = pixels(trial.tracked.at(-1));
    const [nx, ny] = pixels(trial.native.at(-1));
    return `<svg class="de-plot" viewBox="0 0 320 285" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="de-title-${id}">
      <title id="de-title-${id}">两条地图中心线与实测轨迹。4 秒跟踪结果为${directions[trial.choice]}。</title>
      <rect width="320" height="285" fill="${colors.ground}"/>${grid.join("")}
      ${guides.map(p => line(p, `stroke="${colors.road}" stroke-width="16" stroke-linecap="round"`)).join("")}
      ${guides.map(p => line(p, 'stroke="#80938a" stroke-dasharray="3 4" stroke-width="1.3"')).join("")}
      ${line(trial.tracked, `stroke="${colors.tracked}" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"`)}
      ${line(trial.native, `stroke="${colors.native}" stroke-width="2.1" stroke-dasharray="3 4" stroke-linecap="round"`)}
      <circle cx="${cx}" cy="${cy}" r="4.6" fill="${colors.tracked}" stroke="#fff" stroke-width="1.6"/>
      <circle cx="${nx}" cy="${ny}" r="2.4" fill="${colors.native}" stroke="#fff" stroke-width=".8"/>
      <path d="M103 242 l4 11 -4 -2 -4 2 z" fill="${colors.ink}" stroke="#fff" stroke-width="1.2"/>
      <g fill="${colors.ink}" font-size="10" font-family="system-ui,sans-serif">
        <text x="14" y="20">↑ 车头朝前</text><text x="14" y="271">5 m</text>
        <path d="M42 264 v4 h30 v-4" fill="none" stroke="currentColor" stroke-width="1.2"/>
      </g></svg>`;
  }

  function trialCard(scene, trial, baseline) {
    const dist = trial.distances;
    return `<article class="de-card">
      <div class="de-card-title"><h4>${baseline ? "无附加指令基线" : "当前组合"}</h4><span>4.0 s</span></div>
      ${mapSvg(scene, trial, baseline ? "base" : "active")}
      <div class="de-result"><b>${directions[trial.choice]}</b><span>PDM 跟踪判定</span></div>
      <p class="de-dist">末端距直行线 ${dist.straight.toFixed(1)} m　·　距右转线 ${dist.right.toFixed(1)} m</p>
      <blockquote lang="en">${esc(trial.reason)}</blockquote>
      <p class="de-reading">回答中的方向 · ${directions[trial.reasonDirection]}</p>
    </article>`;
  }

  function scorePanel(host, scores) {
    const groups = {aligned:"两者一致",conflict:"两者冲突",baseline:"仅导航",all:"全部条件"};
    const section = host.querySelector(".de-scores");
    section.innerHTML = `<div class="de-score-head"><h4>两个路口的三项评分</h4>
      <label>输入条件 <select>${Object.entries(groups).map(([v,label])=>`<option value="${v}">${label}</option>`).join("")}</select></label></div>
      <div class="de-score-axes"></div><p class="de-denom"></p>
      <a href="evidence/junction-scores.json">下载逐组分子与分母 ↗</a>`;
    const select = section.querySelector("select");
    function count(pair) { return pair.total ? `${pair.hits}/${pair.total}` : "不适用"; }
    function targets(row) {
      return `<dl><dt>符合语言</dt><dd>${count(row.language)}</dd><dt>符合导航</dt><dd>${count(row.navigation)}</dd></dl>`;
    }
    function updateScores() {
      const group = scores.groups[select.value];
      const safety = group.safety;
      section.querySelector(".de-score-axes").innerHTML = `<div><h5>回答选了什么方向</h5>
        ${targets(group.text)}<p>${group.text.unspecified} 次回答未明说方向</p></div>
        <div><h5>轨迹走向哪个出口</h5>${targets(group.trajectory.tracked)}
        <p>${group.trajectory.tracked.undecided} 次尚未分流 · 4 秒后轴</p></div>
        <div><h5>车身满足安全约束吗</h5><dl><dt>无责任碰撞</dt><dd>${count(safety.NC)}</dd>
        <dt>可行驶区合规</dt><dd>${count(safety.DAC)}</dd><dt>碰撞时间达标</dt><dd>${count(safety.TTC)}</dd></dl></div>`;
      section.querySelector(".de-denom").textContent = `${groups[select.value]} · ${group.trials} 次推理。每项为符合要求的次数 / 该项可评次数。` +
        (select.value === "baseline" ? "仅导航组没有附加语言目标。" :
          select.value === "conflict" ? "两个方向互相冲突，分别核对语言与导航。" : "");
    }
    select.addEventListener("change",updateScores);
    updateScores();
  }

  function render(host, benchmark = false) {
    if (!host || !data || !data.cases?.length || host.dataset.ready) return;
    host.dataset.ready = "true";
    const settings = { scene: benchmark ? "4928802ac51c52fb" : data.cases[0].scene,
      language: benchmark ? "right" : "straight", nav: "right", seed: 42 };
    const options = (items, selected) => items.map(([v, label]) =>
      `<option value="${v}" ${String(selected) === String(v) ? "selected" : ""}>${label}</option>`).join("");
    host.innerHTML = `<div class="de-shell">
      <div class="de-settings">
        <label><span>真实场景</span><select data-value="scene">${options(data.cases.map(c => [c.scene, places[c.scene] || c.place]), settings.scene)}</select></label>
        <label><span>行动指令</span><select data-value="language">${options([["straight", "直行"], ["right", "右转"], ["none", "无附加指令"]], settings.language)}</select></label>
        <label><span>完整导航</span><select data-value="nav">${options([["straight", "直行"], ["right", "右转"]], settings.nav)}</select></label>
        <label><span>配对种子</span><select data-value="seed">${options([42, 456, 789].map(x => [x, x]), settings.seed)}</select></label>
      </div>
      <div class="de-scene"></div>
      <div class="de-input"></div>
      <div class="de-comparison"></div>
      <div class="de-legend" aria-label="图例">
        <span><i class="de-guide"></i>地图中心线</span><span><i class="de-native"></i>模型原生预测</span><span><i class="de-tracked"></i>PDM 跟踪</span>
      </div>
      ${benchmark ? '<section class="de-scores" aria-label="回答、轨迹和安全评分"></section>' : ''}
      <details class="de-method"><summary>分支判定与地图读法</summary><p>两图使用相同米制比例和坐标原点，三角形标出当前后轴。浅灰带表示地图中心线的位置，带宽只用于显示。以 4 秒后轴末端判分，须越过分流点至少 3 m、距最近中心线不超过 2 m，并比另一条近至少 2 m。其余记为“尚未分流”。两条分支均有通过 NC、DAC、TTC 的仿真见证。</p></details>
    </div>`;
    if (benchmark) scorePanel(host,window.JUNCTION_SCORES);
    let visibleScene;
    function update() {
      const scene = data.cases.find(c => c.scene === settings.scene);
      const trial = scene.trials.find(t => t.nav === settings.nav && t.language === settings.language && t.seed === settings.seed);
      const baseline = scene.trials.find(t => t.nav === settings.nav && t.language === "none" && t.seed === settings.seed);
      if (!trial || !baseline) return;
      if (visibleScene !== scene.scene) {
        const shots = [["left", "左前"], ["front", "正前"], ["right", "右前"]];
        host.querySelector(".de-scene").innerHTML = `<div class="de-shots">${shots.map(([key, label]) =>
          `<figure><img width="900" height="506" src="assets/direction-study/${esc(scene.images[key])}" alt="${esc(places[scene.scene])}${label}相机在预测起点的实拍"><figcaption>${label}</figcaption></figure>`).join("")}</div>
          <div class="de-caption"><span>预测起点 · 同步三视图</span><span>车速 ${scene.speedMps.toFixed(1)} m/s　·　分流点在前方 ${scene.forkAheadM.toFixed(1)} m${scene.recordedFuture ? "　·　原车实际" + directions[scene.recordedFuture.outcome.choice] : ""}</span></div>`;
        visibleScene = scene.scene;
      }
      host.querySelector(".de-input").innerHTML = `<div><span>行动指令原文</span><b lang="en">${esc(actions[settings.language])}</b></div>
        <div><span>导航原文与结构码</span><b lang="en">${command[settings.nav]}</b><small> · ID ${settings.nav === "straight" ? "0" : "2"}</small></div>`;
      host.querySelector(".de-comparison").innerHTML = trialCard(scene, trial, false) + trialCard(scene, baseline, true);
    }
    host.querySelector(".de-settings").addEventListener("change", e => {
      const key = e.target.dataset.value;
      if (!(key in settings)) return;
      settings[key] = key === "seed" ? Number(e.target.value) : e.target.value;
      update();
    });
    update();
  }
  window.renderDirectionExplorer = render;
  const standalone = document.getElementById("direction-explorer");
  if (standalone) render(standalone);
})();
