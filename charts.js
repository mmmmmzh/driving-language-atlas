/* Local, dependency-free renderers for paired trajectories. SVG coordinates use
   metres on both BEV axes; all labels and marker sizes are in screen pixels. */
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const INK = "#173745";
  const MUTED = "#496572";
  const GRID = "#d6e2e4";
  const A = "#087e88";
  const B = "#bf4d32";
  const REFERENCE = "#72678d";
  const SAMPLES_PER_SECOND = 10;
  let instanceCount = 0;

  function svgNode(name, attrs = {}, content) {
    const node = document.createElementNS(SVG_NS, name);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    if (content !== undefined) node.textContent = content;
    return node;
  }

  function htmlNode(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = content;
    return node;
  }

  function line(parent, x1, y1, x2, y2, attrs) {
    parent.append(svgNode("line", { x1, y1, x2, y2, ...attrs }));
  }

  function label(parent, x, y, value, attrs) {
    parent.append(svgNode("text", {
      x, y, fill: MUTED, "font-size": 11, ...attrs
    }, value));
  }

  function pathFrom(points, project) {
    return points.map((point, index) => {
      const [x, y] = project(point);
      return (index === 0 ? "M" : "L") + x.toFixed(2) + " " + y.toFixed(2);
    }).join(" ");
  }

  function path(parent, points, project, attrs) {
    if (points?.length) parent.append(svgNode("path", {
      d: pathFrom(points, project), fill: "none", "stroke-linejoin": "round", ...attrs
    }));
  }

  function clipGroup(svg, id, box) {
    const clip = svgNode("clipPath", { id });
    clip.append(svgNode("rect", box));
    const defs = svgNode("defs");
    defs.append(clip);
    svg.append(defs);
    const group = svgNode("g", { "clip-path": "url(#" + id + ")" });
    svg.append(group);
    return group;
  }

  function svgViewport(width, height, description) {
    return svgNode("svg", {
      width: "100%", height,
      viewBox: "0 0 " + width + " " + height,
      role: "img", "aria-label": description, class: "vwc-svg"
    });
  }

  function installStyles() {
    if (document.getElementById("vla-workbench-chart-style")) return;
    const style = document.createElement("style");
    style.id = "vla-workbench-chart-style";
    style.textContent = [
      ".vwc{min-width:0;color:#173745;font-family:inherit}",
      ".vwc *{box-sizing:border-box}",
      ".vwc .vwc-head,.vwc .vwc-foot{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:5px 12px;font-size:11.5px;line-height:1.5;color:#496572}",
      ".vwc .vwc-head{padding:2px 0 9px}",
      ".vwc .vwc-head strong{font-weight:550;color:#234352}",
      ".vwc .vwc-foot{padding:8px 0 1px;font-variant-numeric:tabular-nums}",
      ".vwc .vwc-foot strong{font-weight:600;color:#173745}",
      ".vwc .vwc-legend{display:flex;align-items:center;gap:5px 12px;flex-wrap:wrap}",
      ".vwc .vwc-swatch{display:inline-flex;align-items:center;gap:5px;white-space:normal}",
      ".vwc .vwc-swatch::before{content:'';width:16px;border-top:2px solid var(--series);flex:none}",
      ".vwc .vwc-swatch[data-dashed]::before{border-top-style:dashed}",
      ".vwc .vwc-frame{background:#f3f7f7;border:1px solid #dce6e7;border-radius:8px;overflow:hidden;min-width:0}",
      ".vwc .vwc-pane{min-width:0}",
      ".vwc .vwc-pane-name{padding:6px 10px 0;font-size:11.5px;font-weight:650;line-height:1.3;color:var(--series)}",
      ".vwc .vwc-svg{display:block;font-family:inherit;font-variant-numeric:tabular-nums;max-width:100%}",
      ".vwc .vwc-empty{padding:16px;background:#f3f7f7;border-radius:6px;font-size:13px}",
      ".vwc .vwc-difference{margin-left:auto}"
    ].join("\n");
    document.head.append(style);
  }

  function legend(parent, entries) {
    const group = htmlNode("div", "vwc-legend");
    for (const { content, color, dashed } of entries) {
      const entry = htmlNode("span", "vwc-swatch", content);
      entry.style.setProperty("--series", color);
      if (dashed) entry.setAttribute("data-dashed", "");
      group.append(entry);
    }
    parent.append(group);
  }

  // Anchor rear axle is the t=0 position. Native output starts at t=0.1.
  // A PDM state series instead contains the physical state at index 0.
  function positions(arm, usePdm, horizon) {
    if (usePdm) return arm.pdm.xy.slice(0, Math.round(horizon * SAMPLES_PER_SECOND) + 1);
    return [[0, 0], ...arm.native50.slice(0, Math.round(horizon * SAMPLES_PER_SECOND))];
  }

  function prepare(options) {
    const { observation, armA, armB, caseId } = options;
    const usePdmSpeed = options.source !== "native" &&
      [armA, armB].every(arm => arm.pdm?.speed?.length > 1);
    const usePdmMap = usePdmSpeed && [armA, armB].every(arm => arm.pdm?.xy?.length > 1);
    const signals = [armA, armB].map(arm => usePdmSpeed ? arm.pdm.speed : arm.nativeSpeed);
    const firstSpeedIndex = usePdmSpeed ? 0 : 1;
    const horizon = (Math.min(...signals.map(values => values.length)) - 1 + firstSpeedIndex) /
      SAMPLES_PER_SECOND;
    const series = [armA, armB].map((arm, index) => ({
      arm, color: index === 0 ? A : B, key: index === 0 ? "A" : "B",
      dashed: index === 1, xy: positions(arm, usePdmMap, horizon), speeds: signals[index]
    }));
    const reference = caseId === "M03" && !usePdmMap && observation.reference50?.length
      ? [[0, 0], ...observation.reference50.slice(0, Math.round(horizon * SAMPLES_PER_SECOND))]
      : null;
    return { ...options, usePdmSpeed, usePdmMap, series, firstSpeedIndex, horizon, reference };
  }

  function mapDomain(config) {
    // All candidate trajectories in the observation share one fixed viewport,
    // including when a different condition, split layout, or clock is selected.
    const map = config.observation.map;
    const points = [[0, 0], ...(map.history || [])];
    for (const arm of config.observation.arms || config.series.map(s => s.arm)) {
      points.push(...arm.native50);
      if (arm.pdm?.xy) points.push(...arm.pdm.xy);
    }
    if (config.reference) points.push(...config.reference);
    for (const crossing of map.crosswalks || []) points.push(...crossing);
    const xs = points.map(p => p[0]);
    const ys = points.map(p => p[1]);
    return {
      minX: Math.min(...xs) - 4, maxX: Math.max(...xs) + 4,
      minY: Math.min(...ys) - 3.5, maxY: Math.max(...ys) + 3.5
    };
  }

  function mapProjection(width, height, domain) {
    const pxPerMetre = Math.min(
      (width - 16) / (domain.maxX - domain.minX),
      (height - 38) / (domain.maxY - domain.minY)
    );
    const midX = (domain.minX + domain.maxX) / 2;
    const midY = (domain.minY + domain.maxY) / 2;
    return {
      scale: pxPerMetre,
      project: ([x, y]) => [width / 2 + (x - midX) * pxPerMetre, height / 2 - (y - midY) * pxPerMetre]
    };
  }

  function mapContext(svg, width, height, projection, map, instanceId, scene) {
    const { project, scale } = projection;
    const [ox, oy] = project([0, 0]);
    const context = clipGroup(svg, instanceId + "-clip", { x: 0, y: 0, width, height });
    const spacing = scale * 5;
    for (let x = ((ox % spacing) + spacing) % spacing; x <= width; x += spacing) {
      line(context, x, 0, x, height, { stroke: GRID, "stroke-width": .7 });
    }
    for (let y = ((oy % spacing) + spacing) % spacing; y <= height; y += spacing) {
      line(context, 0, y, width, y, { stroke: GRID, "stroke-width": .7 });
    }
    const stripe = svgNode("pattern", {
      id: instanceId + "-walk", patternUnits: "userSpaceOnUse", width: 9, height: 9,
      patternTransform: "rotate(28)"
    });
    stripe.append(svgNode("rect", { width: 9, height: 9, fill: "#e9e4d3" }));
    stripe.append(svgNode("rect", { width: 4.5, height: 9, fill: "#fffdf4" }));
    const defs = svgNode("defs");
    defs.append(stripe);
    svg.append(defs);
    for (const crossing of map.crosswalks || []) {
      context.append(svgNode("path", {
        d: pathFrom(crossing, project) + "Z", fill: "url(#" + instanceId + "-walk)",
        stroke: "#bcad85", "stroke-width": 1
      }));
    }
    path(context, map.centerline, project, {
      stroke: "#8398a2", "stroke-width": 1.15, "stroke-dasharray": "5 5"
    });
    const updateActors = window.LogReplay.trackedActors(context, scene, project);
    path(context, map.history, project, { stroke: INK, "stroke-width": 1.6, "stroke-dasharray": "2 3" });
    return {context, updateActors};
  }

  function addScaleAndDirection(svg, width, height, scale) {
    const lengthM = scale * 5 < width * .28 ? 5 : 2;
    const left = 12;
    const right = left + scale * lengthM;
    const y = height - 11;
    svg.append(svgNode("rect", {
      x: left - 5, y: y - 21, width: right - left + 10, height: 26, rx: 3,
      fill: "#f3f7f7", opacity: .94
    }));
    line(svg, left, y, right, y, { stroke: INK, "stroke-width": 1.5 });
    line(svg, left, y - 4, left, y + 1, { stroke: INK, "stroke-width": 1.5 });
    line(svg, right, y - 4, right, y + 1, { stroke: INK, "stroke-width": 1.5 });
    label(svg, left, y - 8, lengthM + " m");
    label(svg, width - 10, height - 10, "行驶方向 +x →", {
      "text-anchor": "end", fill: INK, "paint-order": "stroke",
      stroke: "#f3f7f7", "stroke-width": 3.5
    });
  }

  function marker(parent, item, radius) {
    // A filled circle sits inside B's open diamond if the positions coincide.
    const node = item.dashed
      ? svgNode("path", {
        d: "M0 -" + radius + "L" + radius + " 0L0 " + radius + "L-" + radius + " 0Z",
        fill: "none", stroke: item.color, "stroke-width": 2
      })
      : svgNode("circle", {
        r: radius, fill: item.color, stroke: "#f7faf9", "stroke-width": 1.4
      });
    parent.append(node);
    return node;
  }

  function mapPane(parent, width, height, config, list, domain, id, split) {
    const pane = htmlNode("div", "vwc-pane");
    if (split) {
      pane.append(htmlNode("div", "vwc-pane-name", list[0].key + " · " + list[0].arm.label));
      pane.style.setProperty("--series", list[0].color);
    }
    const svg = svgViewport(width, height, "当前坐标下的轨迹、对象轮廓及地图中心线");
    pane.append(svg);
    parent.append(pane);
    const projection = mapProjection(width, height, domain);
    const { project } = projection;
    const {context: g, updateActors} = mapContext(svg, width, height, projection, config.observation.map, id, config.observation.scene);
    if (config.reference) path(g, config.reference, project, {
      stroke: REFERENCE, "stroke-width": 1.5, "stroke-dasharray": "2 3"
    });
    const updaters = [];
    for (const item of list) {
      const attrs = { stroke: item.color, "stroke-width": item.dashed ? 1.9 : 2.8 };
      if (item.dashed) attrs["stroke-dasharray"] = "6 4";
      path(g, item.xy, project, attrs);
      const end = project(item.xy[item.xy.length - 1]);
      const endMarker = marker(g, item, item.dashed ? 3.6 : 2.4);
      endMarker.setAttribute("transform", "translate(" + end.join(" ") + ")");
    }
    for (const item of list) {
      const footprint = svgNode("path", { fill: item.color, "fill-opacity": .08,
        stroke: item.color, "stroke-width": 1.2, "stroke-dasharray": item.dashed ? "5 3" : "" });
      if (config.usePdmMap) g.append(footprint);
      const current = marker(g, item, item.dashed ? 6.2 : 4);
      updaters.push(index => {
        const xy = project(item.xy[index]);
        current.setAttribute("transform", "translate(" + xy.join(" ") + ")");
        const corners = config.usePdmMap && item.arm.pdm.footprints?.[index];
        if (corners) footprint.setAttribute("d", pathFrom(corners, project) + "Z");
      });
    }
    const [ox, oy] = project([0, 0]);
    g.append(svgNode("circle", { cx: ox, cy: oy, r: 2.2, fill: INK }));
    label(g, ox, oy + 18, "t₀", {
      "text-anchor": "middle", "paint-order": "stroke", stroke: "#f3f7f7", "stroke-width": 3
    });
    addScaleAndDirection(svg, width, height, projection.scale);
    return index => {
      updateActors(index / SAMPLES_PER_SECOND);
      updaters.forEach(update => update(index));
    };
  }

  function makeMap(container, config, width, id) {
    const header = htmlNode("div", "vwc-head");
    const headerLabel = config.usePdmMap ? "PDM 后轴与车体轮廓" : "原生预测 · 后轴";
    header.append(htmlNode("strong", "", headerLabel));
    const legendEntries = config.series.map(s => ({ content: s.key, color: s.color, dashed: s.dashed }));
    if (config.reference) legendEntries.push({ content: "冻结参考 R", color: REFERENCE, dashed: true });
    legend(header, legendEntries);
    const frame = htmlNode("div", "vwc-frame");
    const footer = htmlNode("div", "vwc-foot");
    footer.append(htmlNode("span", "", "灰框 日志车辆 · 粉框 行人 · 虚线 地图中心线"));
    const distance = htmlNode("strong", "vwc-difference");
    footer.append(distance);
    container.replaceChildren(header, frame, footer);
    const split = config.mode === "split";
    const horizontal = split && width >= 455;
    frame.style.display = "grid";
    frame.style.gridTemplateColumns = horizontal ? "repeat(2, minmax(0, 1fr))" : "minmax(0, 1fr)";
    frame.style.gap = split ? "1px" : "0";
    if (split) frame.style.backgroundColor = "#cfdddf";
    const panelWidth = horizontal ? (width - 3) / 2 : width - 2;
    const height = split ? Math.min(174, Math.max(132, panelWidth * .47)) :
      Math.min(244, Math.max(165, panelWidth * .43));
    const domain = mapDomain(config);
    const panes = split ? config.series.map(s => [s]) : [config.series];
    const draws = panes.map((items, index) => mapPane(frame, panelWidth, height, config,
      items, domain, id + "-m" + index, split));
    for (const pane of frame.children) pane.style.backgroundColor = "#f3f7f7";
    return index => {
      draws.forEach(draw => draw(index));
      const [a, b] = config.series.map(s => s.xy[index]);
      const gap = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const formatted = gap > 0 && gap < .01 ? "<0.01" : gap.toFixed(2);
      distance.textContent = "同刻位置差 " + formatted + " m";
    };
  }

  function signalScale(config) {
    const values = [0];
    for (const arm of config.observation.arms) {
      const speeds = config.usePdmSpeed ? arm.pdm?.speed : arm.nativeSpeed;
      if (speeds) values.push(...speeds);
      if (Number.isFinite(arm.target)) values.push(arm.target + (arm.targetTolerance || 0));
    }
    const max = Math.max(...values, 1);
    const exponent = 10 ** Math.floor(Math.log10(max / 4));
    const step = [1, 2, 2.5, 5, 10].find(v => v * exponent >= max / 4) * exponent;
    return { step, max: Math.ceil(max * 1.03 / step) * step };
  }

  function makeSignal(container, config, width, id) {
    const height = width < 360 ? 168 : 186;
    const edges = { left: 33, right: width - 12, top: 27, bottom: height - 27 };
    const yAxis = signalScale(config);
    const sx = t => edges.left + t / config.horizon * (edges.right - edges.left);
    const sy = v => edges.bottom - v / yAxis.max * (edges.bottom - edges.top);
    const header = htmlNode("div", "vwc-head");
    header.append(htmlNode("strong", "", config.usePdmSpeed ? "PDM 跟踪速度 · m/s" : "原生轨迹差分速度 · m/s"));
    const hasTarget = config.caseId === "M05" && config.series.some(s => Number.isFinite(s.arm.target));
    legend(header, config.series.map(s => ({ content: s.key, color: s.color, dashed: s.dashed })));
    const svg = svgViewport(width, height, "指令 A 和 B 的速度对照及当前时刻");
    const frame = htmlNode("div", "vwc-frame");
    frame.style.backgroundColor = "#fbfcfc";
    frame.append(svg);
    const footer = htmlNode("div", "vwc-foot");
    const readouts = config.series.map(item => {
      const value = htmlNode("strong");
      value.style.color = item.color;
      footer.append(value);
      return value;
    });
    if (hasTarget) {
      const tolerance = config.series.find(s => Number.isFinite(s.arm.targetTolerance))?.arm.targetTolerance;
      footer.append(htmlNode("span", "vwc-difference", Number.isFinite(tolerance)
        ? "色带为目标 ±" + tolerance + " m/s" : "点线为目标速度"));
    }
    container.replaceChildren(header, frame, footer);
    const plotWidth = width - 2;
    svg.setAttribute("viewBox", "0 0 " + plotWidth + " " + height);
    if (hasTarget) {
      svg.append(svgNode("rect", { x: sx(2), y: edges.top - 6, width: sx(4) - sx(2),
        height: edges.bottom - edges.top + 6, fill: "#edf1db" }));
      label(svg, (sx(2) + sx(4)) / 2, 15, "目标窗口 2–4 s", {
        "text-anchor": "middle", fill: "#586333", "font-size": 11
      });
    }
    for (let v = 0; v <= yAxis.max + 1e-7; v += yAxis.step) {
      line(svg, edges.left, sy(v), edges.right, sy(v), { stroke: GRID, "stroke-width": .8 });
      label(svg, edges.left - 7, sy(v) + 4, String(Number(v.toFixed(2))), { "text-anchor": "end" });
    }
    for (let i = 0; i <= config.horizon; i += 1) {
      line(svg, sx(i), edges.bottom, sx(i), edges.bottom + 4, { stroke: "#afc3c7" });
      label(svg, sx(i), height - 7, i === config.horizon ? i + " s" : String(i), {
        "text-anchor": i === config.horizon ? "end" : "middle"
      });
    }
    const g = clipGroup(svg, id + "-signal", {
      x: edges.left - 6, y: edges.top - 6, width: edges.right - edges.left + 12,
      height: edges.bottom - edges.top + 12
    });
    for (const item of config.series) {
      if (!hasTarget || !Number.isFinite(item.arm.target)) continue;
      if (Number.isFinite(item.arm.targetTolerance)) {
        const top = sy(item.arm.target + item.arm.targetTolerance);
        const bottom = sy(Math.max(0, item.arm.target - item.arm.targetTolerance));
        g.append(svgNode("rect", {
          x: sx(2), y: top, width: sx(4) - sx(2), height: bottom - top,
          fill: item.color, "fill-opacity": .13
        }));
      }
      line(g, sx(2), sy(item.arm.target), sx(4), sy(item.arm.target), {
        stroke: item.color, "stroke-width": 1.5, "stroke-dasharray": "2 3"
      });
    }
    for (const item of config.series) {
      const samples = item.speeds.map((v, i) => [(i + config.firstSpeedIndex) / SAMPLES_PER_SECOND, v]);
      path(g, samples, ([t, v]) => [sx(t), sy(v)], {
        stroke: item.color, "stroke-width": item.dashed ? 2 : 2.6,
        "stroke-dasharray": item.dashed ? "6 4" : ""
      });
    }
    const cursor = svgNode("line", {
      y1: edges.top, y2: edges.bottom, stroke: "#526e7c", "stroke-width": 1.1
    });
    g.append(cursor);
    const nodes = config.series.map(item => marker(g, item, item.dashed ? 5.5 : 3.7));
    return index => {
      const cx = sx(index / SAMPLES_PER_SECOND);
      cursor.setAttribute("x1", cx);
      cursor.setAttribute("x2", cx);
      for (const [i, item] of config.series.entries()) {
        const v = item.speeds[index - config.firstSpeedIndex];
        readouts[i].textContent = item.key + "  " + (Number.isFinite(v) ? v.toFixed(2) + " m/s" : "—");
        nodes[i].setAttribute("visibility", Number.isFinite(v) ? "visible" : "hidden");
        if (Number.isFinite(v)) nodes[i].setAttribute("transform", "translate(" + cx + " " + sy(v) + ")");
      }
    };
  }

  function create({ map, signal }) {
    if (!map || !signal) throw new TypeError("VLACharts requires map and signal containers.");
    installStyles();
    map.classList.add("vwc");
    signal.classList.add("vwc");
    const id = "vwc" + (++instanceCount);
    let config = null;
    let time = 0;
    let lastSize = "";
    let drawMap, drawSignal;
    function updateTime(seconds) {
      if (!config || !Number.isFinite(seconds)) return;
      time = Math.max(0, Math.min(config.horizon, seconds));
      if (!drawMap || !drawSignal) return;
      const index = Math.round(time * SAMPLES_PER_SECOND);
      drawMap(index);
      drawSignal(index);
    }
    function layout(force) {
      if (!config) return;
      const mapWidth = Math.round(map.clientWidth);
      const signalWidth = Math.round(signal.clientWidth);
      if (mapWidth < 10 || signalWidth < 10) return;
      const size = mapWidth + ":" + signalWidth;
      if (!force && lastSize === size) return;
      lastSize = size;
      drawMap = makeMap(map, config, mapWidth, id);
      drawSignal = makeSignal(signal, config, signalWidth, id);
      updateTime(time);
    }
    const observer = new ResizeObserver(() => layout(false));
    observer.observe(map);
    observer.observe(signal);

    return {
      render(options) {
        drawMap = null;
        drawSignal = null;
        if (!options?.observation || !options.armA?.native50?.length || !options.armB?.native50?.length) {
          config = null;
          for (const container of [map, signal]) {
            container.replaceChildren(htmlNode("p", "vwc-empty", "此配对缺少轨迹记录。"));
          }
          return;
        }
        config = prepare(options);
        time = Number.isFinite(options.time) ? options.time : 0;
        layout(true);
      },
      updateTime,
      destroy() {
        observer.disconnect();
        map.replaceChildren();
        signal.replaceChildren();
        config = null;
      }
    };
  }
  window.VLACharts = { create };
})();
