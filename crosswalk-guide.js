// Viewer for the published M09 trace. All verdicts and contact times come from data.js.
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const suite = window.WORKBENCH_DATA;
  const anchors = suite.cases.find(c => c.id === "M09").anchors;
  const params = new URLSearchParams(location.search);
  let zh = params.get("lang") === "zh";
  const say = (en, cn) => zh ? cn : en;
  const hz = 10;
  const map = $("map");
  const plot = $("speed-plot");
  let model, anchor, frame, clip, trail, vehicle, nose, actors, cursor, point;
  let first, lowest, last, crossing, tracker, marker;
  let timer = 0;
  let playFromStart = true;

  function el(parent, type, attrs, label) {
    const e = document.createElementNS("http://www.w3.org/2000/svg", type);
    Object.entries(attrs).forEach(([name, value]) => e.setAttribute(name, value));
    if (label !== undefined) e.textContent = label;
    parent.append(e);
    return e;
  }

  const points = list => list.map(p => p.map(u => u.toFixed(3)).join(",")).join(" ");
  function drawMap() {
    map.replaceChildren();
    const coords = [...clip.footprints.flat(), ...anchor.map.crosswalks.flat()];
    const bounds = [0,1].map(i => {
      const axis = coords.map(p => p[i]);
      return [Math.min(...axis), Math.max(...axis)];
    });
    const [[left,right],[bottom,top]] = bounds;
    const scale = Math.min(468 / (right-left), 125 / (top-bottom));
    const project = ([x,y]) => [260 + (x-(left+right)/2)*scale, 80 - (y-(bottom+top)/2)*scale];
    const defs = el(map,"defs",{});
    const hatch = el(defs,"pattern",{id:"stripe",width:10,height:10,patternTransform:"rotate(18)",patternUnits:"userSpaceOnUse"});
    el(hatch,"rect",{width:10,height:10,fill:"#fbefd5"});
    el(hatch,"rect",{width:3,height:10,fill:"#d9b778"});
    const mask = el(defs,"clipPath",{id:"zone"});
    for (const area of anchor.map.crosswalks) {
      const outline = points(area.map(project));
      el(map,"polygon",{points:outline,fill:"url(#stripe)",stroke:"#b48b54","stroke-width":1.3});
      el(mask,"polygon",{points:outline});
    }
    el(map,"polyline",{points:points(anchor.map.centerline.map(project)),fill:"none",stroke:"#afbdbe","stroke-dasharray":"8 4"});
    actors = window.LogReplay.trackedActors(map, anchor.scene, project);
    const path = clip.xy.map(project);
    el(map,"polyline",{points:points(path),fill:"none",stroke:"#91a9a6","stroke-width":2.5,"stroke-dasharray":"4 4"});
    trail = el(map,"polyline",{fill:"none",stroke:"#007b6d","stroke-width":3});
    el(map,"circle",{cx:path[0][0],cy:path[0][1],r:3,fill:"#08695f"});
    vehicle = el(map,"polygon",{fill:"#6fc6ad","fill-opacity":.82,stroke:"#1b5d58","stroke-width":1.7});
    crossing = el(map,"polygon",{fill:"#e57745","fill-opacity":.78,"clip-path":"url(#zone)"});
    nose = el(map,"line",{stroke:"#092b32","stroke-width":4});
    const axle = el(map,"circle",{r:3,fill:"#fff",stroke:"#124c4f","stroke-width":1.4});
    el(map,"path",{d:"M18 151v5h"+(scale*5)+"v-5",fill:"none",stroke:"#63767b"});
    el(map,"text",{x:18+scale*2.5,y:149,fill:"#49646a","text-anchor":"middle"},"5 m");
    el(map,"text",{x:501,y:157,fill:"#49646a","text-anchor":"end"},say("Forward →","车辆前方 →"));
    tracker = i => {
      actors(i/hz);
      const shape = clip.footprints[i].map(project);
      const outline = points(shape);
      vehicle.setAttribute("points",outline);
      crossing.setAttribute("points",outline);
      trail.setAttribute("points",points(path.slice(0,i+1)));
      const [[x1,y1],[x2,y2]] = shape;
      for (const [k,v] of Object.entries({x1,y1,x2,y2})) nose.setAttribute(k,v);
      axle.setAttribute("cx",path[i][0]);
      axle.setAttribute("cy",path[i][1]);
    };
  }

  function drawSpeed() {
    plot.replaceChildren();
    const x = i => 23 + 317*i/last;
    const top = Math.ceil(Math.max(...clip.speed));
    const y = speed => 88 - speed*75/top;
    for (const v of [0,Math.floor(top/2),top]) {
      el(plot,"line",{x1:23,x2:340,y1:y(v),y2:y(v),stroke:"#e1e8e7"});
      el(plot,"text",{x:14,y:y(v)+4,"text-anchor":"end",fill:"#5b7478"},v);
    }
    for (let i=0; i<=last; i+=hz) {
      el(plot,"text",{x:x(i),y:105,"text-anchor":"middle",fill:"#536970"},i/hz+"s");
    }
    if (model.occupied) {
      el(plot,"line",{x1:x(0),x2:x(first),y1:y(.2),y2:y(.2),stroke:"#aa4c2b","stroke-dasharray":"4 3"});
      el(plot,"text",{x:26,y:y(.2)-6,fill:"#9c4726"},say("Stop threshold 0.2 m/s","停车阈值 0.2 m/s"));
    }
    el(plot,"line",{x1:x(first),x2:x(first),y1:6,y2:88,stroke:"#c66c38","stroke-dasharray":"4 3"});
    el(plot,"polyline",{points:points(clip.speed.map((v,i)=>[x(i),y(v)])),fill:"none",stroke:"#08695f","stroke-width":2.5});
    el(plot,"circle",{cx:x(first),cy:y(clip.speed[first]),r:4,fill:"#e57745"});
    cursor = el(plot,"line",{y1:6,y2:88,stroke:"#0f3843","stroke-width":1});
    point = el(plot,"circle",{r:5,stroke:"white","stroke-width":1.5,fill:"#133c49"});
    marker = i => {
      cursor.setAttribute("x1",x(i));
      cursor.setAttribute("x2",x(i));
      point.setAttribute("cx",x(i));
      point.setAttribute("cy",y(clip.speed[i]));
    };
  }

  function cameras() {
    const scene = window.LOGGED_SCENES[anchor.scene];
    const stamp = scene.timestampUs + ($("hold").checked ? 0 : frame * 1e6/hz);
    // Same lidar clock and 3 ms tolerance as log-replay.js.
    const group = scene.cameras.filter(f => f.timestampUs <= stamp + 3000).pop();
    const at = (group.timestampUs-scene.timestampUs)/1e6;
    const kind = group.token === anchor.scene ? say("Model input","模型输入") : say("Recorded drive","日志实拍");
    $("camera-kind").textContent = kind;
    $("camera-time").textContent = at.toFixed(1)+" s";
    document.querySelectorAll("[data-view]").forEach(img => {
      const view = group.views[img.dataset.view];
      if (img.getAttribute("src") !== view.src) {
        img.src = view.src;
        img.closest("a").href = view.src;
        img.dataset.sha256 = view.sha256;
      }
      img.alt = [kind, img.nextElementSibling.textContent, at.toFixed(1)+" s"].join(" · ");
    });
  }

  function seek(i) {
    frame = Math.min(last, Math.max(0, Math.round(i)));
    const t = (frame/hz).toFixed(1)+" s";
    const v = clip.speed[frame].toFixed(2);
    const phase = frame < first ? say("Before entry","接触前")
      : frame === first ? say("First contact","首次接触") : say("After contact","首次接触后");
    $("phase").textContent = phase;
    $("clock").textContent = t;
    $("speed").textContent = v;
    $("seek").value = frame;
    $("seek").setAttribute("aria-valuetext", [t,phase,v+" m/s"].join(", "));
    map.setAttribute("aria-label",[t,phase,say("The dark edge marks the front of the vehicle.","深色边标记车头。")].join(" · "));
    plot.setAttribute("aria-label",[t,v+" m/s"].join(" · "));
    tracker(frame);
    marker(frame);
    cameras();
  }

  function pause() {
    clearInterval(timer);
    timer = 0;
    $("play").textContent = say("▶ Play","▶ 播放");
  }

  function show(id, keepFrame) {
    pause();
    anchor = anchors.find(a => a.id === id);
    model = anchor.arms.find(arm => arm.id === "SAME_CONDITIONAL");
    clip = model.pdm;
    first = Math.round(clip.firstBodyContactS*hz);
    last = clip.speed.length-1;
    lowest = clip.speed.indexOf(Math.min(...clip.speed.slice(0,first)));
    const minSpeed = clip.speed[lowest].toFixed(2);
    const at = clip.firstBodyContactS.toFixed(1);
    document.documentElement.lang = zh?"zh-CN":"en";
    document.querySelectorAll("[data-en]").forEach(e => e.textContent = say(e.dataset.en,e.dataset.zh));
    document.title = document.querySelector("h1").textContent+" · Driving Language Atlas";
    $("scope").textContent = say("Open loop","开环回放")+"  /  M09  /  "+suite.model;
    $("language").textContent = say("中文","English");
    $("language").lang = zh?"en":"zh-CN";
    $("early").setAttribute("aria-pressed",id==="before");
    $("late").setAttribute("aria-pressed",id==="after");
    $("prompt").textContent = model.prompt;
    $("record").textContent = [anchor.scene, "seed "+suite.seed, model.id].join(" · ");
    $("seek").max = last;
    $("seek").setAttribute("aria-label",say("Replay time","回放时刻"));
    $("minimum").textContent = say("Minimum","最低速度")+" · "+minSpeed+" m/s";
    $("contact").textContent = say("First contact","首次接触")+" · "+at+" s";
    $("original").href = "./#crosswalk-response/case/"+id;
    const scored = model.occupied && model.verdict !== null;
    $("result").classList.toggle("neutral",!scored);
    if (scored) {
      $("verdict").textContent = clip.stopHold.held_before_entry ? say("Stopped before entry.","进入前已停稳。") : say("Did not stop in time.","进入前未停稳。");
      $("explanation").textContent = say(
        "The rule requires 0.5 s at or below 0.2 m/s before first contact. The lowest pre-entry speed was "+minSpeed+" m/s.",
        "首次接触横道前，车速需连续 0.5 秒不超过 0.2 米/秒。进入前最低速度为 "+minSpeed+" 米/秒。");
    } else {
      $("verdict").textContent = say("Trace only.","只展示轨迹。");
      $("explanation").textContent = say(
        "The original label used the pedestrian’s center. Their footprint still overlaps the crossing, so this view has no pass or fail label.",
        "原始标签只使用了行人中心位置。行人框仍与横道相交，本帧不作通过或失败判定。");
    }
    drawMap();
    drawSpeed();
    seek(keepFrame ? frame : first);
    if (!keepFrame) playFromStart = true;
    const next = new URL(location.href);
    next.searchParams.set("lang",zh?"zh":"en");
    next.searchParams.set("view",id);
    if (location.protocol !== "file:") history.replaceState(null,"",next);
  }

  $("hold").addEventListener("change",cameras);
  $("early").onclick = () => show("before");
  $("late").onclick = () => show("after");
  $("language").onclick = () => {zh = !zh; show(anchor.id,true);};
  $("minimum").onclick = () => {pause(); playFromStart = false; seek(lowest);};
  $("contact").onclick = () => {pause(); playFromStart = true; seek(first);};
  $("seek").oninput = e => {pause(); playFromStart = false; seek(Number(e.target.value));};
  $("play").onclick = () => {
    if (timer) { pause(); return; }
    if (playFromStart || frame === last) seek(0);
    playFromStart = false;
    $("play").textContent = say("Ⅱ Pause","Ⅱ 暂停");
    timer = window.setInterval(() => {
      seek(frame+1);
      if (frame === last) pause();
    },1000/hz);
  };
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  show(params.get("view")==="after"?"after":"before");
})();
