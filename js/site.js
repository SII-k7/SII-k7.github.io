// The links, publication posters and disclosures also work without JavaScript.
(() => {
  const status = document.getElementById('copy-status');

  const copyText = async text => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      area.remove();
      return ok;
    }
  };

  document.querySelectorAll('[data-copy]').forEach(button => {
    let timer;
    button.addEventListener('click', async () => {
      const text = button.dataset.copy;
      const ok = await copyText(text);
      button.textContent = ok ? 'Copied' : 'Copy failed';
      button.classList.toggle('done', ok);
      if (status) status.textContent = ok ? `Copied ${text}` : 'Copy failed. Select the address to copy it.';
      clearTimeout(timer);
      timer = setTimeout(() => {
        button.textContent = 'Copy';
        button.classList.remove('done');
      }, 1800);
    });
  });

  const dialog = document.getElementById('qr-dialog');
  const opener = document.querySelector('.qr-open');
  if (dialog && opener && typeof dialog.showModal === 'function') {
    opener.addEventListener('click', () => dialog.showModal());
    dialog.querySelector('.qr-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => opener.focus({preventScroll: true}));
  } else if (opener) {
    opener.addEventListener('click', () => { window.location.href = 'assets/wechat-qr.jpg'; });
  }

  // Live local time in Shanghai for the contact section.
  document.querySelectorAll('.local-time[data-tz]').forEach(el => {
    let format;
    try {
      format = new Intl.DateTimeFormat('en-GB', {timeZone: el.dataset.tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
    } catch {
      return;
    }
    const tz = el.parentElement.querySelector('.tz');
    const tick = () => {
      const now = new Date();
      el.textContent = format.format(now);
      el.dateTime = now.toISOString();
      setTimeout(tick, 60000 - (now.getSeconds() * 1000 + now.getMilliseconds()) + 50);
    };
    if (tz) tz.hidden = false;
    tick();
  });

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Section rules and the education timeline draw themselves the first time they scroll into view.
  // Keep the rules visible when the preference changes during a visit.
  if (!reduceMotion.matches && 'IntersectionObserver' in window) {
    const drawer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('drawn');
        drawer.unobserve(entry.target);
      }
    }, {rootMargin: '0px 0px -5% 0px'});
    document.querySelectorAll('.sec-head, .timeline').forEach(el => {
      const box = el.getBoundingClientRect();
      if (box.bottom <= 0) return;
      el.classList.add('draw-pending');
      if (box.top < window.innerHeight) {
        // Already on screen: draw it as part of the opening sequence.
        requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('drawn')));
      } else {
        drawer.observe(el);
      }
    });
    reduceMotion.addEventListener('change', () => {
      drawer.disconnect();
      document.querySelectorAll('.draw-pending').forEach(el => el.classList.remove('draw-pending', 'drawn'));
    }, {once: true});
  }

  // Leave the still underneath the clip so a slow first frame or a replay never flashes black.
  const pointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  document.querySelectorAll('.pub-video').forEach(video => {
    const clip = video.parentElement;
    const row = video.closest('.pub');
    let visible = !('IntersectionObserver' in window);
    let inView = false;
    let wanted = false;
    let timer;

    const play = () => {
      if (!wanted) return;
      if (video.readyState) video.currentTime = 0;
      clip.style.setProperty('--played', 0);
      video.play().catch(() => {});
    };
    const update = () => {
      const active = pointer.matches ? visible && row.matches(':hover, :focus-within') : inView;
      const next = active && !document.hidden && !reduceMotion.matches;
      if (next === wanted) return;
      wanted = next;
      clearTimeout(timer);
      if (wanted) return play();
      video.pause();
      clip.classList.remove('playing');
    };
    video.addEventListener('playing', () => {
      if (wanted) clip.classList.add('playing');
    });
    video.addEventListener('timeupdate', () => {
      if (video.duration) clip.style.setProperty('--played', video.currentTime / video.duration);
    });
    video.addEventListener('ended', () => {
      // Hold the finish briefly, dissolve back to the still, then start the next shot.
      timer = setTimeout(() => {
        clip.classList.remove('playing');
        timer = setTimeout(play, 750);
      }, 450);
    });
    row.addEventListener('mouseenter', update);
    row.addEventListener('mouseleave', update);
    row.addEventListener('focusin', update);
    row.addEventListener('focusout', event => {
      if (!row.contains(event.relatedTarget)) update();
    });
    reduceMotion.addEventListener('change', update);
    pointer.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        inView = entry.intersectionRatio >= .6;
        update();
      }, {threshold: [0, .6]}).observe(clip);
    }
  });
})();
