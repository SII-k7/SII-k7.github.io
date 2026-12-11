// Small enhancements: copy the email address, and enlarge the WeChat QR code in a dialog.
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
    dialog.addEventListener('close', () => opener.focus());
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
})();
