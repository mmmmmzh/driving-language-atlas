(() => {
  const slider = document.getElementById('actor-frame');
  if (!slider) return;
  const times = ['−1.5 s','−1.0 s','−0.5 s','0.0 s'];
  function show() {
    const slot = Number(slider.value);
    const photo = suffix => 'assets/registered-actor/' + slot + '-' + suffix + '.webp';
    const calibrated = 'assets/registered-actor-lit/' + slot + '-';
    for (const [id, url] of [['original-photo',photo('CAM_F0')],['insert-photo',calibrated+'CAM_F0.webp']]) {
      const link = document.getElementById(id);
      link.href = url;
      link.querySelector('img').src = link.href;
    }
    for (const version of ['real','previous','lit']) {
      document.getElementById('actor-detail-'+version).src = calibrated + version + '-detail.png';
    }
    document.getElementById('actor-left').src = photo('CAM_L0');
    document.getElementById('actor-right').src = photo('CAM_R0');
    document.getElementById('actor-time').textContent = times[slot];
    slider.setAttribute('aria-valuetext', times[slot]);
  }
  slider.addEventListener('input', show);
  show();
})();
