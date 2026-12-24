// A local simulation of the public CLI's profile, duration and status flow.
// Commands are parsed against an allowlist. Nothing reaches a shell or network.
(() => {
  const $ = selector => document.querySelector(selector);
  const line = $('#line');
  const feedback = $('#feedback');
  const view = $('#view');
  const defaults = ['30m', '1h', '2h', '4h'];
  const profiles = [
    { name: 'Deep work', hint: 'Social + streaming', sites: 16, apps: 2 },
    { name: 'Study', hint: 'Social + gaming', sites: 13, apps: 3 },
    { name: 'Offline', hint: 'All five categories', sites: 31, apps: 8 }
  ];
  const history = [];
  let touring = false;
  let nextStep, originalPlaceholder;
  let historyIndex = 0;
  let session = null;
  let choices = new Map();
  let step = 'profiles';
  let profile, duration;

  function parseDuration(value) {
    const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(value);
    if (!m) return 0;
    const seconds = Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
    return Number.isSafeInteger(seconds) && seconds <= 86400 ? seconds : 0;
  }

  function format(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor(seconds % 3600 / 60);
    const s = seconds % 60;
    return [h && h + 'h', m && m + 'm', (s || !seconds) && s + 's'].filter(Boolean).join(' ');
  }

  function node(tag, text, className, parent = view) {
    const el = document.createElement(tag);
    el.textContent = text;
    if (className) el.className = className;
    parent.append(el);
    return el;
  }

  function page(name, echo, heading, wide = false) {
    step = name;
    view.setAttribute('aria-live', name === 'status' ? 'off' : 'polite');
    choices = new Map();
    view.replaceChildren();
    $('#command').textContent = echo;
    $('.screen').classList.toggle('wide', wide);
    node('h3', heading);
    line.placeholder = 'Type a command or help';
    feedback.textContent = '';
  }

  function choice(key, label, action, hint, parent) {
    choices.set(key, action);
    const button = node('button', '', 'choice', parent);
    button.type = 'button';
    node('span', '[' + key + ']', 'key', button);
    node('span', label, '', button);
    if (hint) node('span', hint, 'hint', button);
    button.addEventListener('click', event => {
      run(key);
      if (event.detail === 0) line.focus({preventScroll:true});
    });
  }

  function menu() {
    if (session) return status();
    page('profiles', 'lockin', 'Select a profile');
    line.placeholder = 'Type 1–3 or a command';
    profiles.forEach((item, index) => {
      choice(String(index + 1), item.name, () => chooseDuration(item), item.hint);
    });
  }

  function chooseDuration(selected) {
    profile = selected;
    page('duration', 'lockin  /  ' + profile.name, 'Session duration');
    line.placeholder = 'Choose 1–4 or type 45m';
    const grid = node('div', '', 'durations');
    const names = ['30 minutes', '1 hour', '2 hours', '4 hours'];
    defaults.forEach((value, i) => choice(String(i + 1), names[i], () => confirm(parseDuration(value)), '', grid));
    node('p', 'Or type a time like 45m.', 'custom');
  }

  function confirm(seconds) {
    duration = seconds;
    page('confirm', 'lockin  /  ' + profile.name, 'Start a ' + format(duration) + ' session?');
    node('p', profile.sites + ' sites and ' + profile.apps + ' apps');
    node('p', 'Demo timer only.');
    const row = node('div', '', 'row');
    choice('y', 'Start', start, '', row);
    choice('n', 'Back', () => chooseDuration(profile), '', row);
    line.placeholder = 'Type y or n';
  }

  function start() {
    session = { profile, duration, end: Date.now() + duration * 1000 };
    status();
    dance();
  }

  function status() {
    if (!session) {
      page('idle', 'lockin --status', 'No active session');
      node('p', 'Start a timer to see your progress.');
      choice('1', 'Pick a profile', menu);
      return;
    }
    page('status', 'lockin --status', session.profile.name);
    const time = node('strong', '', 'remaining');
    time.setAttribute('role', 'timer');
    const bar = node('progress', '');
    const blocks = node('div', '', 'blocks');
    blocks.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 3; i++) node('span', '', '', blocks);
    bar.max = session.duration;
    bar.setAttribute('aria-label', 'Session progress');
    node('p', session.profile.sites + ' sites and ' + session.profile.apps + ' apps');
    tick();
  }

  function tick() {
    if (!session) return;
    const remaining = Math.ceil((session.end - Date.now()) / 1000);
    if (remaining <= 0) {
      session = null;
      page('complete', 'lockin --status', 'Focus session complete!');
      choice('1', 'Start another', menu);
      dance();
      if (touring) nextStep = setTimeout(() => { stopTour(); menu(); }, 2100);
    } else if (step === 'status') {
      $('.remaining').textContent = format(remaining) + ' left';
      const elapsed = session.duration - remaining;
      $('#view progress').value = elapsed;
      const ratio = elapsed / session.duration;
      const count = Math.floor(20 * ratio);
      const [filled, empty, percent] = $('.blocks').children;
      filled.textContent = '█'.repeat(count);
      empty.textContent = '░'.repeat(20 - count);
      percent.textContent = Math.floor(ratio * 100) + '%';
    }
  }

  function recap(weekly) {
    page('recap', weekly ? 'lockin --recap weekly' : 'lockin --recap', weekly ? 'Sample week' : 'Sample day');
    const values = weekly ? ['23h 12m', '4h 10m', '2h 15m'] : ['4h 32m', '52m', '18m'];
    ['Productive', 'Neutral', 'Distracted'].forEach((label, i) => {
      const row = node('p', label + ' ', 'stat');
      node('strong', values[i], '', row);
    });
    choice('0', 'Back', menu);
  }

  function help() {
    page('help', 'help', 'Demo commands', true);
    const commands = [
      ['lockin', 'Profiles or current timer'],
      ['lockin --status', 'Check the timer'],
      ['lockin --recap weekly', 'Sample report'],
      ['dance', 'Change Claudia’s moves'],
      ['reset', 'Clear the demo']
    ];
    for (const [name, hint] of commands) {
      const item = node('button', '', 'example');
      item.type = 'button';
      node('span', name, 'key', item);
      node('span', hint, '', item);
      item.addEventListener('click', () => run(name));
    }
  }

  function reset() {
    session = profile = duration = null;
    history.length = historyIndex = 0;
    line.value = '';
    dancer.dataset.move = '0';
    menu();
  }

  // Run the same choices a visitor would type. Never write into their input.
  function stopTour() {
    if (!touring) return;
    clearTimeout(nextStep);
    touring = false;
    $('#echo').classList.remove('launch');
    $('.output').classList.remove('opening');
    $('.bar h2').textContent = 'Interactive demo';
    if (originalPlaceholder) line.placeholder = originalPlaceholder;
    originalPlaceholder = null;
    $('.choice.active')?.classList.remove('active');
    line.classList.remove('typing');
  }

  function walkthrough() {
    stopTour();
    reset();
    setPaused(false);
    touring = true;
    $('.bar h2').textContent = 'CLI demo';
    $('.output').classList.add('opening');
    $('#echo').classList.add('launch');
    const actions = ['1','10s','y'];
    function type() {
      if (!touring) return;
      $('.output').classList.remove('opening');
      $('#echo').classList.remove('launch');
      const value = actions.shift();
      let i = 0;
      originalPlaceholder = line.placeholder;
      line.classList.add('typing');
      const option = [...view.querySelectorAll('.choice')].find(b => b.textContent.startsWith('[' + value + ']'));
      option?.classList.add('active');
      function character() {
        line.placeholder = value.slice(0,++i) + ' ▋';
        if (i < value.length) nextStep = setTimeout(character,170);
        else nextStep = setTimeout(() => {
          originalPlaceholder = null;
          line.classList.remove('typing');
          run(value);
          if (actions.length) nextStep = setTimeout(type,1600);
        },680);
      }
      character();
    }
    nextStep = setTimeout(type,3800);
  }

  const commands = {
    'demo': walkthrough,
    'lockin': menu,
    'lockin --status': status,
    'lockin --recap': () => recap(false),
    'lockin --recap daily': () => recap(false),
    'lockin --recap weekly': () => recap(true),
    'lockin --version': () => {
      page('version', 'lockin --version', 'Lockin v0.6.0');
      choice('0', 'Back', menu);
    },
    'help': help,
    'reset': reset,
    'clear': menu,
    'dance': () => {
      if (step === 'help') menu();
      dance(true);
    }
  };

  function run(raw) {
    const value = raw.trim().replace(/\s+/g, ' ').toLowerCase();
    feedback.textContent = '';
    line.value = '';
    if (!value) return;
    history.push(value);
    if (history.length > 50) history.shift();
    historyIndex = history.length;
    if (Object.hasOwn(commands, value)) return commands[value]();
    if (choices.has(value)) return choices.get(value)();
    if (value === '0' || value === 'back') return menu();
    if (step === 'profiles') {
      const item = profiles.find(p => p.name.toLowerCase() === value);
      if (item) return chooseDuration(item);
    }
    if (step === 'duration') {
      const seconds = parseDuration(value);
      if (seconds) return confirm(seconds);
      feedback.textContent = 'Choose 1–4 or enter a time from 1s to 24h, like 25m.';
      return;
    }
    if (step === 'confirm' && value === 'yes') return start();
    if (step === 'confirm' && value === 'no') return chooseDuration(profile);
    feedback.textContent = 'Unknown choice. Type help to see the demo commands.';
  }

  $('#prompt').addEventListener('submit', event => {
    event.preventDefault();
    run(line.value);
    line.focus({preventScroll:true});
  });
  line.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.ctrlKey && event.key.toLowerCase() === 'c' && !window.getSelection().toString() && !line.value) {
      event.preventDefault();
      if (session) {
        page('hidden', 'lockin', 'Countdown hidden');
        node('p', 'The timer is still running.');
        choice('1', 'Show status', status);
      } else menu();
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      line.value = '';
      menu();
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      historyIndex = Math.max(0, Math.min(history.length, historyIndex + (event.key === 'ArrowUp' ? -1 : 1)));
      line.value = history[historyIndex] || '';
    }
  });
  $('.terminal').addEventListener('click', e => {
    if (!e.target.closest('button,input') && !window.getSelection().toString()) line.focus();
  });
  $('#reset').addEventListener('click', reset);
  $('#replay').addEventListener('click', walkthrough);
  document.addEventListener('pointerdown', event => {
    if (!event.target.closest('#motion')) stopTour();
  }, true);
  document.addEventListener('keydown', stopTour, true);
  line.addEventListener('focus', stopTour);
  line.addEventListener('input', stopTour);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopTour(); });
  document.querySelectorAll('[data-run]').forEach(button => {
    button.addEventListener('click', () => run(button.dataset.run));
  });

  // Keep a static frame available so pausing also stops the animated GIF.
  const dancer = $('#claudia');
  const sprite = $('.sprite img');
  const frame = $('.sprite canvas');
  const motion = $('#motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches;
  function stillFrame() {
    if (sprite.naturalWidth) frame.getContext('2d').drawImage(sprite, 0, 0);
  }
  sprite.addEventListener('load', stillFrame);
  stillFrame();

  function setPaused(value) {
    if (value) stopTour();
    paused = value;
    document.body.classList.toggle('still', paused);
    sprite.hidden = paused;
    frame.hidden = !paused;
    motion.title = paused ? 'Play animation' : 'Pause animation';
    motion.setAttribute('aria-label', motion.title);
    if (paused) dancer.querySelectorAll('.star').forEach(star => star.remove());
  }
  reduced.addEventListener('change', event => setPaused(event.matches));
  motion.addEventListener('click', () => setPaused(!paused));

  function dance(explicit = false) {
    if (paused && !explicit) return;
    if (paused) setPaused(false);
    dancer.dataset.move = String((Number(dancer.dataset.move || 0) + 1) % 3);
    if (typeof dancer.animate !== 'function') return;
    dancer.querySelectorAll('.star').forEach(star => star.remove());
    const size = dancer.clientWidth * .55;
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8;
      const radius = size * (.7 + (i % 3) * .14);
      const star = node('span', '', 'star', dancer);
      const burst = star.animate([
        { transform: 'translate(0,0)', opacity: 1 },
        { transform: 'translate(' + Math.cos(angle)*radius + 'px,' + Math.sin(angle)*radius + 'px)', opacity: 0 }
      ], {duration: 650 + 30 * i, easing: 'ease-out'});
      burst.onfinish = () => star.remove();
    }
  }
  dancer.addEventListener('click', () => dance(true));
  setPaused(paused);
  menu();
  setInterval(tick, 1000);
  if (!paused && !document.hidden) walkthrough();

  document.querySelectorAll('[data-open]').forEach(button => {
    button.addEventListener('click', () => {
      button.closest('dialog')?.close();
      document.getElementById(button.dataset.open).showModal();
    });
  });
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.querySelector('.close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const b = dialog.getBoundingClientRect();
      if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) dialog.close();
    });
  });
  const copy = $('#copy');
  const install = $('.command code');
  let copyTimer;
  copy.addEventListener('click', async () => {
    clearTimeout(copyTimer);
    try {
      await navigator.clipboard.writeText(install.textContent);
      copy.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(install);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copy.textContent = 'Press ⌘C';
    }
    copyTimer = setTimeout(() => { copy.textContent = 'Copy'; }, 2500);
  });
})();
