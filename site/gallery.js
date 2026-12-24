(() => {
  const sets = [
    [
      ['mac-overview', 'Mac overview', 'Daily timeline and time spent in each app'],
      ['iphone-limits', 'iPhone limits', 'Daily app opens left for Messages and WhatsApp']
    ],
    [
      ['mac-calendar', 'Mac calendar', 'A week of work and meetings by category'],
      ['iphone-rules', 'iPhone rules', 'Schedule, daily limits and app opening rules']
    ],
    [
      ['mac-activity', 'Mac activity', 'An activity log filtered by app and device'],
      ['iphone-opens', 'iPhone activity', 'Opening history and quick returns for two messaging apps']
    ]
  ];
  const tabs = [...document.querySelectorAll('.switcher button')];
  const devices = [...document.querySelectorAll('.preview')];
  const zoom = document.querySelector('#zoom');
  const large = zoom.querySelector('img');
  const scale = zoom.querySelector('#scale');
  function magnify(value) {
    large.classList.toggle('magnified', value);
    scale.textContent = value ? 'Fit image' : 'Zoom in';
    scale.setAttribute('aria-pressed', String(value));
  }
  scale.addEventListener('click', () => magnify(!large.classList.contains('magnified')));
  let section = 0;
  let platform = 0;

  function select(index) {
    section = (index + sets.length) % sets.length;
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === section)));
    devices.forEach((link, i) => {
      const [file, name, alt] = sets[section][i];
      link.href = '/screens/' + file + '.png';
      link.setAttribute('aria-label', 'Enlarge ' + name);
      const img = link.querySelector('img');
      img.src = link.href;
      img.alt = name + '. ' + alt;
    });
    if (zoom.open) showPhoto();
  }

  function showPhoto() {
    const link = devices[platform];
    const title = sets[section][platform][1];
    zoom.querySelector('h2').textContent = title;
    zoom.querySelector('#original').href = link.href;
    scale.hidden = platform !== 0;
    magnify(false);
    large.alt = link.querySelector('img').alt;
    large.src = link.href;
    zoom.querySelector('.enlarged').scrollLeft = 0;
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(i));
    tab.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      select(i + (event.key === 'ArrowLeft' ? -1 : 1));
      tabs[section].focus();
    });
  });

  devices.forEach((link, i) => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      platform = i;
      showPhoto();
      zoom.showModal();
    });
  });
  zoom.querySelector('#previous').addEventListener('click', () => select(section - 1));
  zoom.querySelector('#next').addEventListener('click', () => select(section + 1));
  zoom.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') select(section - 1);
    if (event.key === 'ArrowRight') select(section + 1);
  });
})();
