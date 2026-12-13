/* Only one player may drive the page. User input always takes priority. */
(() => {
  const timing = CenturyFilmTiming;
  const players = [];
  let driver = null, scheduled = 0, autoTimer = 0, inputUntil = 0, layoutRevision = 0;
  const dialogs = Array.from(document.querySelectorAll('dialog'));
  const dialogOpen = () => dialogs.some(dialog => dialog.open);
  function invalidateLayout() { layoutRevision++; schedule(); }
  new ResizeObserver(invalidateLayout).observe(document.body);
  window.addEventListener('hashchange', invalidateLayout);
  document.fonts?.ready.then(invalidateLayout);
  const now = () => performance.now();
  function schedule() {
    if (!scheduled) scheduled = requestAnimationFrame(update);
  }
  function update() {
    scheduled = 0;
    clearTimeout(autoTimer);
    if (driver || document.hidden || dialogOpen()) return;
    // Read all panel geometry before any progress/UI writes.
    for (const player of players) player.measure();
    const scroll = window.scrollY;
    for (const player of players) player.followScroll(scroll);
    const candidate = players.find(player => player.canAuto());
    if (candidate) autoTimer = setTimeout(() => {
      if (!driver && candidate.canAuto()) candidate.start(true);
    }, Math.max(350, inputUntil - now()));
  }
  function interrupt() {
    inputUntil = now() + 1000;
    if (driver) driver.stop(false);
    schedule();
  }
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', invalidateLayout, {passive:true});
  window.addEventListener('wheel', interrupt, {passive:true});
  window.addEventListener('touchmove', interrupt, {passive:true});
  window.addEventListener('pointerdown', event => {
    if (event.clientX >= document.documentElement.clientWidth - 2) interrupt();
  }, {passive:true});
  window.addEventListener('keydown', event => {
    if (event.target.closest('input,textarea,select,button')) return;
    if (['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(event.key)) interrupt();
  });
  document.addEventListener('click', event => {
    if (driver && event.target.closest('a[href^="#"]')) {
      driver.stop(false);
      inputUntil = now() + 350;
    }
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && driver) driver.stop(false);
    schedule();
  });

  window.CenturyFilmCoordinator = {
    register(player) { players.push(player); invalidateLayout(); },
    claim(player) { if (driver && driver !== player) driver.stop(false); driver = player; },
    release(player) { if (driver === player) driver = null; },
    owns: player => driver === player,
    blocked: () => document.hidden || dialogOpen(),
    schedule, invalidate:invalidateLayout
  };

  window.createScrollFilm = (section, {motion, compact}) => {
    const pin = section.querySelector('[data-pin]');
    const video = section.querySelector('[data-film-video]');
    const range = section.querySelector('[data-film-range]');
    const button = section.querySelector('[data-film-play]');
    const onward = pin.querySelector('.scroll-cue');
    const page = section.closest('main');
    const slot = pin.querySelector('.house-word-slot');
    const band = slot?.querySelector('.garden-words');
    const effect = band ? createLetterEnding({pin, video, slot, band}) : null;
    const house = section.hasAttribute('data-house-scroll');
    const share = timing.videoShare(!!effect);
    const maximum = Number(range.max);
    const feedback = document.createElement('p');
    feedback.className = 'film-status';
    feedback.setAttribute('role', 'status');
    pin.append(feedback);
    if (video.dataset.copy) {
      const original = document.getElementById(video.dataset.copy);
      video.dataset.src = original.dataset.src || original.currentSrc || original.src;
      if (original.dataset.srcDesktop) video.dataset.srcDesktop = original.dataset.srcDesktop;
      if (original.dataset.buffered) video.dataset.buffered = original.dataset.buffered;
      video.poster = original.poster;
    }
    video.muted = true;
    video.playsInline = true;
    let progress = 0, state = 'scrub', explicitPause = false, failed = false;
    let frame = 0, token = 0, abort = null, endingStart = 0, endingFrom = 0;
    let advanceStart = 0, advanceFrom = 0, advanceTo = 0, advanceDuration = 700, advanceSlope = 0;
    let geometry = null, measuredRevision = -1, lastUI = -Infinity;
    let buttonLabel = '', buttonPressed = '', percentLabel = '';
    function measure() {
      if (page.hidden) { geometry = null; return; }
      if (geometry && measuredRevision === layoutRevision) return;
      const rect = section.getBoundingClientRect();
      geometry = {top:window.scrollY+rect.top,height:rect.height,distance:Math.max(0,section.offsetHeight-pin.offsetHeight)};
      measuredRevision = layoutRevision;
    }
    const desktop = () => !compact.matches && !motion.matches;
    const lastTime = () => Number.isFinite(video.duration) ? Math.max(0, video.duration - 1 / 24) : 0;
    const inView = () => {
      if (page.hidden || document.hidden) return false;
      measure();
      const top = geometry.top-window.scrollY;
      return top <= window.innerHeight*.28 && top+geometry.height >= window.innerHeight*.72;
    };
    function setState(value) {
      state = value;
      section.dataset.filmState = value;
      updateControls();
    }
    function updateControls() {
      const running = ['starting','playing','ending','advancing'].includes(state);
      const label = running ? 'Pause' : progress >= .99 ? 'Replay' : progress > .01 ? 'Resume' : 'Play';
      if (label !== buttonLabel) { button.textContent = label; buttonLabel = label; }
      if (String(running) !== buttonPressed) { buttonPressed = String(running); button.setAttribute('aria-pressed',buttonPressed); }
    }
    function setProgress(value) {
      const next = timing.clamp(value);
      if (next === progress && section.dataset.filmProgress !== undefined) return;
      progress = next;
      const time = now();
      // Keep playback at display cadence, while the small progress bar needs
      // only 30 updates/second. Labels change only when their value changes.
      if (time-lastUI >= 32 || progress === 0 || progress === 1 || !['playing','ending'].includes(state)) {
        lastUI = time;
        range.value = String(Math.round(progress * maximum));
        const label = `${Math.round(progress * 100)}% complete`;
        if (label !== percentLabel) { range.setAttribute('aria-valuetext',label); percentLabel = label; }
        section.dataset.filmProgress = progress.toFixed(4);
        updateControls();
      }
      effect?.update(timing.ending(progress), motion.matches || failed);
    }
    function load() {
      if (page.hidden) return;
      if (video.dataset.src) {
        CenturyFilmSource.load(video, compact.matches);
      }
    }
    function seek() {
      if (['starting','playing'].includes(state) || video.seeking || video.readyState < 1 || !lastTime()) return;
      const target = timing.video(progress, !!effect) * lastTime();
      if (Math.abs(video.currentTime - target) > 1 / 48) video.currentTime = target;
    }
    function scrollTarget(value) {
      measure();
      return geometry ? geometry.top+timing.toScroll(value,house)*geometry.distance : window.scrollY;
    }
    function align(value = progress) {
      if (!motion.matches && section.classList.contains('ready')) {
        const target = scrollTarget(value);
        if (Math.abs(window.scrollY-target) > .75) window.scrollTo({top:target,behavior:'instant'});
      }
    }
    function stop(user = false) {
      token++;
      abort?.abort();
      abort = null;
      cancelAnimationFrame(frame);
      frame = 0;
      video.pause();
      if (driver === player) driver = null;
      if (user) explicitPause = true;
      setState(user ? 'paused' : 'scrub');
    }
    function waitForMedia(predicate, signal) {
      if (predicate()) return Promise.resolve();
      return new Promise((resolve, reject) => {
        const events = ['loadedmetadata','loadeddata','canplay','seeked'];
        const cleanup = () => {
          clearTimeout(timeout);
          events.forEach(event => video.removeEventListener(event, check));
          video.removeEventListener('error', error);
          signal.removeEventListener('abort', cancelled);
        };
        const check = () => { if (predicate()) { cleanup(); resolve(); } };
        const error = () => { cleanup(); reject(new Error('Unable to load film')); };
        const cancelled = () => { cleanup(); reject(new DOMException('Cancelled', 'AbortError')); };
        const timeout = setTimeout(() => { cleanup(); reject(new Error('Film loading timed out')); }, 12000);
        events.forEach(event => video.addEventListener(event, check));
        video.addEventListener('error', error, {once:true});
        signal.addEventListener('abort', cancelled, {once:true});
      });
    }
    function beginEnding(time) {
      video.pause();
      if (!effect) {
        setProgress(1);
        align();
        finish(time);
      } else {
        endingStart = time;
        endingFrom = Math.max(share, progress);
        setState('ending');
      }
    }
    function finish(time) {
      if (!desktop() || !onward) {
        stop(false);
        setState('complete');
        return;
      }
      const target = document.querySelector(onward.getAttribute('href'));
      if (!target) { stop(false); setState('complete'); return; }
      advanceStart = time;
      advanceFrom = window.scrollY;
      advanceTo = window.scrollY + target.getBoundingClientRect().top;
      const distance = advanceTo - advanceFrom;
      const speed = geometry.distance * (house ? .86 : 1) * share / Math.max(.01, lastTime()) / 1000;
      advanceDuration = Math.max(700, Math.min(1800, Math.abs(distance) / Math.max(.1, speed)));
      advanceSlope = distance > 0 ? speed * advanceDuration / distance : 0;
      setState('advancing');
    }
    function tick(time) {
      frame = 0;
      measure();
      if (driver !== player || page.hidden || document.hidden || dialogOpen()) {
        stop(false); return;
      }
      if (state === 'playing') {
        setProgress(share * Math.min(1, video.currentTime / Math.max(.01, lastTime())));
        // Continue from the last displayable frame; do not wait for a delayed
        // media ended event before allowing the page to move again.
        if (video.ended || video.currentTime >= lastTime()) beginEnding(time);
      }
      if (state === 'ending') {
        setProgress(timing.tail(endingFrom, time-endingStart, lastTime()));
      }
      // Explicit Play on phones also keeps the scroll position in sync, so a
      // subsequent swipe cannot jump back to an earlier frame or hide the words.
      if (['playing','ending'].includes(state)) align();
      if (state === 'ending' && progress === 1) finish(time);
      if (state === 'advancing') {
        const fraction = timing.clamp((time - advanceStart) / advanceDuration);
        const eased = timing.advance(fraction, advanceSlope);
        window.scrollTo({top:advanceFrom + (advanceTo - advanceFrom) * eased, behavior:'instant'});
        if (fraction === 1) { stop(false); setState('complete'); schedule(); return; }
      }
      if (driver === player) frame = requestAnimationFrame(tick);
    }
    async function start(automatic = false) {
      if (automatic && !player.canAuto()) return;
      if (driver && driver !== player) driver.stop(false);
      stop(false);
      explicitPause = false;
      if (failed) { failed = false; section.classList.toggle('ready', !motion.matches); video.load(); }
      if (progress >= .99) setProgress(0);
      driver = player;
      const request = ++token;
      abort = new AbortController();
      setState('starting');
      feedback.textContent = '';
      measure(); load(); effect?.prepare();
      const next = players[players.indexOf(player)+1];
      if (next?.section.closest('main') === page) next.preload();
      try {
        if (progress < share) {
          if (video.readyState < 2) feedback.textContent = 'Loading film…';
          await waitForMedia(() => video.readyState >= 2 && Number.isFinite(video.duration), abort.signal);
          if (request !== token) return;
          const target = timing.video(progress, !!effect) * lastTime();
          if (Math.abs(video.currentTime - target) > 1 / 48) {
            video.currentTime = target;
            await waitForMedia(() => !video.seeking && video.readyState >= 2, abort.signal);
          }
          if (request !== token) return;
          video.playbackRate = 1;
          await video.play();
          if (request !== token) return;
          setState('playing');
        } else {
          setState('ending');
          seek();
          beginEnding(now());
        }
        feedback.textContent = '';
        frame = requestAnimationFrame(tick);
      } catch (error) {
        if (request !== token || error.name === 'AbortError') return;
        stop(true);
        feedback.textContent = error.name === 'NotAllowedError' ? 'Press Play to start the film.' : 'Press Play to retry. Scrolling still reveals the design and wording.';
      }
    }
    const player = {
      section, start, stop, measure, preload:load,
      canAuto: () => desktop() && !explicitPause && !failed && progress < .98 && inView() && !dialogOpen(),
      followScroll(scroll = window.scrollY) {
        if (page.hidden || motion.matches || failed || driver === player) return;
        measure();
        if (!geometry?.distance) return;
        const top = geometry.top-scroll;
        const nearby = top < window.innerHeight*1.5 && top+geometry.height > -window.innerHeight*.5;
        const next = timing.fromScroll(-top/geometry.distance,house);
        if (Math.abs(next-progress) > .0005) { setProgress(next); if (nearby) seek(); }
        if (nearby) effect?.prepare();
      },
      open() { stop(false); explicitPause = false; geometry = null; invalidateLayout(); load(); setProgress(0); seek(); schedule(); },
      pause() { stop(false); }
    };
    range.addEventListener('input', () => {
      const value = Number(range.value) / maximum;
      if (driver) driver.stop(false);
      stop(true);
      load(); setProgress(value); seek(); align();
    });
    button.addEventListener('click', () => {
      if (driver === player) stop(true);
      else start(false);
    });
    onward?.addEventListener('click', event => {
      if (effect && progress < .93 && !motion.matches) {
        event.preventDefault();
        stop(false); setProgress(share); seek(); start(false);
      } else if (driver === player) stop(false);
    });
    video.addEventListener('loadedmetadata', () => { seek(); schedule(); });
    video.addEventListener('loadeddata', () => { if (state !== 'starting') feedback.textContent = ''; effect?.prepare(); schedule(); });
    video.addEventListener('seeked', () => { seek(); effect?.update(timing.ending(progress), motion.matches || failed); });
    video.addEventListener('ended', () => { if (driver === player && state === 'playing') beginEnding(now()); });
    video.addEventListener('error', () => {
      failed = true; stop(true); section.classList.remove('ready');
      feedback.textContent = 'The film could not load. Press Play to retry.';
      effect?.update(1, true);
    });
    const setMode = () => {
      stop(false);
      section.classList.toggle('ready', !motion.matches && !failed);
      invalidateLayout();
      effect?.update(timing.ending(progress), motion.matches || failed);
      schedule();
    };
    motion.addEventListener('change', setMode);
    compact.addEventListener('change', setMode);
    for (const dialog of dialogs) {
      dialog.addEventListener('toggle', () => { if (dialog.open && driver === player) stop(false); else schedule(); });
      dialog.addEventListener('close', schedule);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) load();
        else if (driver === player) stop(false);
        schedule();
      }, {rootMargin:'1400px 0px'}).observe(section);
    } else load();
    players.push(player);
    setMode();
    return player;
  };
})();
