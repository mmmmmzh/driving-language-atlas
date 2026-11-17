'use strict';

(() => {
  const section = document.getElementById('experiment-films');
  const jump = document.getElementById('film-jump');
  const diagnosis = document.getElementById('diagnosis-entry');
  const caseFilm = document.getElementById('trajectory-case-film');

  function element(tag, text, className) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  }

  // Some local static servers can stream an MP4 but do not support byte ranges.
  // Fetch only the visible film, so the native timeline can seek over its local bytes.
  async function prepareSeeking(video, url) {
    if (!['http:', 'https:'].includes(location.protocol)) return;
    try {
      const response = await fetch(url, {method:'HEAD'});
      if (!response.ok || response.headers.get('Accept-Ranges')?.includes('bytes') || !video.isConnected) return;
      const media = await fetch(url);
      if (!media.ok) return;
      const blob = await media.blob();
      if (!video.isConnected || section.hidden && !caseFilm.contains(video)) return;
      const resume = !video.paused;
      const position = video.currentTime;
      const local = URL.createObjectURL(blob);
      video.dataset.blob = local;
      video.src = local;
      video.addEventListener('loadedmetadata', () => {
        video.currentTime = position;
        if (resume) video.play().catch(() => {});
      }, {once:true});
    } catch { /* The original MP4 remains available when prefetch is unavailable. */ }
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      observer.unobserve(entry.target);
      prepareSeeking(entry.target, entry.target.getAttribute('src'));
    }
  }, {rootMargin:'150px'});
  function buildFilm(film) {
    const figure = element('figure');
    const heading = element('h3', film.title);
    const video = element('video');
    video.controls = true;
    video.playsInline = true;
    video.preload = 'none';
    video.setAttribute('aria-label', film.title);
    video.src = film.src;
    video.poster = film.poster;
    observer.observe(video);
    video.append('浏览器无法内嵌播放时，可通过下方链接打开视频。');

    const caption = element('figcaption');
    caption.append(element('p', film.caption));
    const links = element('div', '', 'film-links');
    const download = element('a', '下载 MP4');
    download.href = film.src;
    download.download = film.src.split('/').pop();
    links.append(download);
    if (film.evidence) {
      const source = element('a', film.evidenceLabel || '核对实验记录 ↗');
      source.href = film.evidence;
      source.target = '_blank';
      source.rel = 'noopener';
      links.append(source);
    }
    caption.append(links);
    figure.append(heading, video, caption);
    return figure;
  }
  function pause() {
    for (const host of [section,caseFilm]) for (const video of host.querySelectorAll('video')) video.pause();
  }
  jump.addEventListener('click', () => {
    section.scrollIntoView({block:'start'});
    section.querySelector('video')?.focus({preventScroll:true});
  });
  document.addEventListener('benchmark:select', ({detail}) => {
    const id = detail.moduleId;
    const films = window.TRAJECTORY_FILMS?.[id] || window.TRAFFIC_FILMS?.[id];
    pause();
    for (const host of [section,caseFilm]) for (const video of host.querySelectorAll('video')) {
      observer.unobserve(video);
      if (video.dataset.blob) URL.revokeObjectURL(video.dataset.blob);
    }
    section.replaceChildren();
    caseFilm.replaceChildren();
    section.hidden = jump.hidden = !films;
    diagnosis.hidden = !['M04','M08','M09','M12'].includes(id);
    if (films) {
      const selected = [films].flat();
      section.append(...selected.map(buildFilm));
      if (id === 'M03' && detail.caseSelection) {
        const fold = element('details');
        fold.append(element('summary','观看这个案例的轨迹视频'), ...selected.map(buildFilm));
        fold.addEventListener('toggle', () => { if (!fold.open) pause(); });
        caseFilm.append(fold);
      }
    }
  });
  window.addEventListener('hashchange', pause);
})();
