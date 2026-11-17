'use strict';

(() => {
  const catalog = window.BENCHMARK_CATALOG;
  const probes = window.TEXT_PROBES;
  const byId = id => document.getElementById(id);
  const layerQuestions = {
    understanding: '能判断加减速、时间、条件和否定关系吗？',
    trajectory: '改变速度或路径要求，预测轨迹如何变化？',
    traffic: '面对路口、横道、障碍和冲突请求，车辆如何行动？',
  };
  const caseContext = {
    M03: 'r05 归档 · 1 个观测 · seed 42',
    M05: 'r05 归档 · 1 个观测 · seed 42',
    M09: 'r05 / r06 复评分 · 1 个事件 · seed 42',
  };
  const byModule = new Map(catalog.layers.flatMap(layer =>
    layer.modules.map(module => [module.id, {layer, module}])));
  const idBySlug = new Map(Array.from(byModule.values(), ({module}) => [module.slug, module.id]));
  let currentModule = null;

  function node(tag, text, className) {
    const item = document.createElement(tag);
    if (text !== undefined) item.textContent = text;
    if (className) item.className = className;
    return item;
  }

  function sourceLink(source) {
    const link = node('a', source.label);
    link.href = source.href;
    link.target = '_blank';
    link.rel = 'noopener';
    return link;
  }

  function setCaseHeading(id, tag) {
    const previous = byId(id);
    if (previous.localName === tag) return previous;
    const heading = node(tag, previous.textContent);
    heading.id = id;
    previous.replaceWith(heading);
    return heading;
  }

  function showProbe(probe) {
    const numeric = probe.numericReview;
    byId('text-study-title').textContent = probe.caseTitle || probe.label;
    byId('probe-id').textContent = probe.split === 'dev' ? '开发题' : '确认题';
    byId('probe-question').textContent = probe.question;
    byId('probe-translation').textContent = probe.questionZh;
    byId('probe-answer').textContent = probe.rawAnswer;
    byId('probe-repeat').textContent = '同题在两台设备各答一次' +
      (new Set(probe.repeatAnswers).size === 1 ? '，两次原答一致。' : '。');
    byId('probe-verdict').textContent = numeric
      ? '换算正确 · ' + numeric.repeatCorrect + '/' + probe.repeatCount
      : probe.verdictLabel;
    byId('probe-verdict').dataset.passed = String(numeric ? numeric.repeatCorrect === probe.repeatCount : probe.verdict);
    byId('probe-expected-label').textContent = numeric ? numeric.conversion : '期望答案';
    byId('probe-expected').textContent = probe.expected;
    byId('probe-unit').textContent = numeric ? 'm/s' : '';
    byId('probe-explanation').textContent = numeric
      ? '绝对误差 ' + numeric.absoluteErrorMps + ' m/s，低于 ' + probes.summary.numericAbsoluteToleranceMps + ' m/s 的容差。'
      : probe.explanation;
    byId('probe-format-review').hidden = !numeric;
    byId('probe-format-review').textContent = numeric
      ? '原协议逐字符比较，两次小数回答都与「' + probe.expected + '」的写法不同，字符串匹配为 0/2。数值判分采用归档复核中的绝对误差容差。'
      : '';
    byId('probe-format-review').closest('details').open = false;
    byId('probe-prompt').textContent = probe.prompt;
    byId('probe-source').textContent = probe.source;
    byId('probe-hash').textContent = 'SHA-256 · ' + probe.sha256;
    byId('probe-source').closest('details').open = false;
    for (const button of byId('probe-list').children) {
      button.setAttribute('aria-pressed', String(button.dataset.probe === probe.id));
    }
  }

  function showHistory(layer) {
    byId('history-title').textContent = layer.title + '的相关实验';
    byId('history-note').textContent = catalog.provenanceNote;
    const entries = layer.history.map(experiment => {
      const entry = node('details', undefined, 'history-study');
      const title = node('summary', experiment.title);
      const body = node('div', undefined, 'history-body');
      const modules = node('div', undefined, 'history-modules');
      for (const id of experiment.related) {
        const related = byModule.get(id).module;
        const link = node('a', related.title);
        link.href = '#' + related.slug;
        link.setAttribute('aria-label', '查看' + related.title + '实验');
        modules.append(link);
      }
      const graphic = node('div');
      const result = node('div');
      result.append(node('p', experiment.result), sourceLink(experiment.source));
      body.append(node('p', experiment.description), graphic, result, modules);
      entry.append(title, body);
      entry.addEventListener('toggle', () => {
        if (entry.open && !graphic.firstChild) window.renderHistoryFigure(experiment.id, graphic);
      });
      return entry;
    });
    byId('history-list').replaceChildren(...entries);
  }

  function showPickerLayer(layer) {
    for (const button of byId('layer-list').children) {
      button.setAttribute('aria-pressed', String(button.dataset.layer === layer.id));
    }
    const modules = byId('module-list');
    if (modules.dataset.layer !== layer.id) {
      modules.dataset.layer = layer.id;
      modules.replaceChildren(...layer.modules.map(item => {
        const button = node('button');
        button.type = 'button';
        button.dataset.module = item.id;
        button.textContent = item.title;
        button.onclick = () => {
          setPickerOpen(false);
          if (window.location.hash === '#' + item.slug) {
            byId('module-title').focus({preventScroll:true});
          } else {
            window.location.hash = item.slug;
          }
        };
        return button;
      }));
    }
    for (const button of modules.children) {
      button.setAttribute('aria-pressed', String(button.dataset.module === currentModule));
    }
  }

  function setPickerOpen(open) {
    byId('experiment-picker').hidden = !open;
    byId('choose-experiment').setAttribute('aria-expanded', String(open));
  }

  function selectModule(moduleId, caseSelection) {
    const {layer, module} = byModule.get(moduleId);
    currentModule = moduleId;
    setPickerOpen(false);
    showPickerLayer(layer);
    byId('module-detail').dataset.module = module.id;
    byId('module-kicker').textContent = layer.title;
    byId('module-title').textContent = module.title;
    byId('module-description').textContent = module.description;
    byId('module-status').textContent = module.status;
    byId('module-coverage').textContent = module.coverage;
    byId('module-result').textContent = module.result;
    byId('module-limits').textContent = module.limits;
    byId('module-source').href = module.source.href;
    byId('module-source').textContent = module.source.label;
    byId('module-protocol').replaceChildren(...module.protocol.map(rule => node('li', rule)));
    byId('module-protocol').closest('details').open = false;
    byId('bridge-case-entry').hidden = moduleId !== 'M05';
    byId('case-drawer').open = false;
    byId('text-drawer').open = false;
    byId('history').open = false;
    byId('case-drawer').hidden = !module.caseId;
    byId('text-drawer').hidden = module.id !== 'M10';
    byId('case-context').textContent = caseContext[module.caseId] || '';
    window.renderModuleFigure(moduleId, byId('module-figure'));
    document.dispatchEvent(new CustomEvent('benchmark:select', {
      detail: {caseId: module.caseId, moduleId, moduleTitle: module.title, caseSelection},
    }));
    showHistory(layer);
  }

  for (const [index, layer] of catalog.layers.entries()) {
    const button = node('button', undefined, 'layer-tab');
    button.type = 'button';
    button.dataset.layer = layer.id;
    button.append(node('strong', layer.title));
    button.onclick = () => showPickerLayer(layer);
    byId('layer-list').append(button);

    const chapter = node('section', undefined, 'directory-chapter');
    chapter.dataset.layer = layer.id;
    chapter.id = 'benchmark/' + layer.id;
    chapter.tabIndex = -1;
    const heading = node('div', undefined, 'chapter-heading');
    heading.append(node('h3', layer.title), node('span', layer.modules.length + ' 项实验'));
    chapter.append(node('span', '第' + ['一','二','三'][index] + '层', 'chapter-layer'), heading, node('p', layerQuestions[layer.id]));
    const links = node('ul');
    for (const item of layer.modules) {
      const link = node('a');
      link.href = '#' + item.slug;
      link.append(node('strong', item.title));
      if (item.status === '待资格验证') link.append(node('span', '待验证', 'pending-label'));
      const line = node('li');
      line.append(link);
      links.append(line);
    }
    chapter.append(links);
    if (layer.id === 'understanding') {
      const samples = node('nav', undefined, 'directory-probes');
      samples.setAttribute('aria-label', '六类文本原题');
      samples.append(node('span', '六类原题'));
      for (const probe of probes.categories) {
        const link = node('a', probe.label);
        link.href = '#' + byModule.get('M10').module.slug + '/probe/' + probe.id;
        samples.append(link);
      }
      chapter.append(samples);
    }
    byId('directory-list').append(chapter);
  }

  for (const probe of probes.categories) {
    const button = node('button', probe.label);
    button.type = 'button';
    button.dataset.probe = probe.id;
    button.onclick = () => { window.location.hash = byModule.get('M10').module.slug + '/probe/' + probe.id; };
    byId('probe-list').append(button);
  }
  byId('catalog-model').textContent = window.WORKBENCH_DATA.model;
  byId('probe-model').textContent = probes.summary.model;
  byId('probe-score').textContent = probes.summary.numericSensitivityCorrect + ' / ' + probes.summary.calls;
  byId('probe-summary-note').textContent =
    '240 道题，每题在两台设备各答一次。速度换算按数值、其余五类沿用原评分时为 480/480。原协议严格字符串匹配为 478/480，两次差异来自同一道换算题。';
  showProbe(probes.categories[0]);
  byId('choose-experiment').onclick = () => setPickerOpen(byId('experiment-picker').hidden);
  byId('experiment-picker').onkeydown = event => {
    if (event.key === 'Escape') {
      setPickerOpen(false);
      byId('choose-experiment').focus();
    }
  };
  byId('case-drawer').addEventListener('toggle', () => {
    if (!byId('case-drawer').open) stop();
  });
  const comparisonToggle = byId('case-comparison-toggle');
  const comparison = byId('case-comparison');
  comparisonToggle.onclick = () => {
    comparison.hidden = !comparison.hidden;
    comparisonToggle.setAttribute('aria-expanded', String(!comparison.hidden));
    if (comparison.hidden) stop();
  };

  function showRoute() {
    if (['#paired-example', '#speed-example'].includes(window.location.hash)) {
      window.history.replaceState(window.history.state, '', '#speed-targets/case/bridge');
    }
    const [route, section, itemId] = window.location.hash.slice(1).split('/');
    const legacyStudy = route === 'study';
    const moduleId = legacyStudy ? 'M05' : idBySlug.get(route) || route;
    const isModule = byModule.has(moduleId);
    byId('overview').hidden = isModule;
    byId('explorer').hidden = !isModule;
    const bridgeCase = moduleId === 'M05' && section === 'case' && itemId === 'bridge';
    byId('paired-example').hidden = !bridgeCase;
    if (isModule) {
      const selected = byModule.get(moduleId).module;
      if (!legacyStudy && route === moduleId) {
        const suffix = window.location.hash.slice(1 + route.length);
        window.history.replaceState(window.history.state, '', '#' + selected.slug + suffix);
      }
      const openCase = Boolean(!bridgeCase && (legacyStudy || section === 'case') && selected.caseId);
      const probe = moduleId === 'M10' && section === 'probe' && probes.categories.find(item => item.id === itemId);
      const focusedCase = Boolean(openCase || probe || bridgeCase);
      const hasFeaturedReplay = openCase && (moduleId === 'M03' || moduleId === 'M09');
      comparison.hidden = hasFeaturedReplay;
      comparisonToggle.hidden = !hasFeaturedReplay;
      comparisonToggle.setAttribute('aria-expanded', String(!hasFeaturedReplay));
      byId('explorer').dataset.view = focusedCase ? 'case' : 'experiment';
      const back = byId('explorer-back');
      back.href = openCase || probe ? '#method' : '#benchmark';
      back.textContent = openCase || probe ? '← 评测框架' : '← 实验目录';
      const fullExperiment = byId('full-experiment');
      fullExperiment.hidden = !focusedCase;
      fullExperiment.href = '#' + selected.slug;
      fullExperiment.textContent = bridgeCase ? '返回「' + selected.title + '」实验 →' : '查看完整实验 →';
      fullExperiment.setAttribute('aria-label', '查看完整实验，' + selected.title);
      selectModule(moduleId, openCase ? {itemId} : null);
      let drawer;
      if (openCase) {
        drawer = byId('case-drawer');
      } else if (probe) {
        showProbe(probe);
        drawer = byId('text-drawer');
      }
      if (bridgeCase) {
        byId('case-drawer').hidden = true;
        byId('pair-title').focus({preventScroll:true});
      } else if (drawer) {
        drawer.open = true;
        const caseHeading = setCaseHeading(openCase ? 'case-title' : 'text-study-title', 'h1');
        caseHeading.tabIndex = -1;
        caseHeading.focus({preventScroll:true});
      } else {
        setCaseHeading('case-title', 'h2');
        setCaseHeading('text-study-title', 'h3');
        byId('module-title').focus({preventScroll:true});
      }
      const visibleHeading = bridgeCase ? byId('pair-title') : drawer ? drawer.querySelector('h1') : byId('module-title');
      byId('experiment').setAttribute('aria-labelledby', visibleHeading.id);
      document.title = visibleHeading.textContent + ' · Driving Language Atlas';
      requestAnimationFrame(() => {
        if (focusedCase) byId('experiment').scrollIntoView({behavior:'instant'});
        else window.scrollTo({top:0, behavior:'instant'});
      });
    } else {
      stop();
      currentModule = null;
      document.title = 'Driving Language Atlas · 驾驶语言评测';
      requestAnimationFrame(() => {
        const chapter = route === 'benchmark' && section ? byId('benchmark/' + section) : null;
        if (chapter) {
          chapter.focus({preventScroll:true});
          chapter.scrollIntoView({behavior:'instant',block:'start'});
        } else if (route === 'method' || route === 'benchmark') {
          byId(route).scrollIntoView({behavior:'instant'});
        }
        else window.scrollTo({top:0, behavior:'instant'});
      });
    }
  }
  window.addEventListener('hashchange', showRoute);
  showRoute();
})();
