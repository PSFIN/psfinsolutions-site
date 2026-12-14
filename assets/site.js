(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* header: solid after scroll, hides on scroll down */
  var top = document.querySelector('[data-top]'), lastY = 0;
  function onScroll() {
    var y = window.scrollY;
    top.classList.toggle('scrolled', y > 20);
    top.classList.toggle('hide', y > 300 && y > lastY && !document.body.classList.contains('nav-open'));
    lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* mobile menu */
  var btn = document.querySelector('.menu'), links = document.getElementById('links');
  if (btn) btn.addEventListener('click', function () {
    var open = links.classList.toggle('open');
    document.body.classList.toggle('nav-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    btn.setAttribute('aria-expanded', open);
  });

  /* reveal on scroll + counters */
  function count(el) {
    var end = +el.getAttribute('data-count'), t0 = null, dur = 1600;
    if (reduce) { el.textContent = end.toLocaleString('en-US'); return; }
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(end * e).toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      en.target.querySelectorAll('[data-count]').forEach(count);
      io.unobserve(en.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }) : null;
  document.querySelectorAll('[data-reveal]').forEach(function (el) {
    if (io) io.observe(el); else el.classList.add('in');
  });

  /* live clocks */
  function fmt(tz, opts) {
    try { return new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: tz }, opts)).format(new Date()); }
    catch (e) { return ''; }
  }
  function tick() {
    document.querySelectorAll('[data-clock]').forEach(function (el) {
      el.textContent = fmt(el.getAttribute('data-clock'), { hour: '2-digit', minute: '2-digit', hour12: false });
    });
    document.querySelectorAll('[data-day]').forEach(function (el) {
      var tz = el.getAttribute('data-day');
      var h = +fmt(tz, { hour: '2-digit', hour12: false });
      var part = h < 6 ? 'asleep' : h < 12 ? 'morning' : h < 18 ? 'afternoon' : h < 22 ? 'evening' : 'asleep';
      el.textContent = fmt(tz, { weekday: 'short' }) + ' · ' + part;
    });
    var fi = document.querySelector('[data-clock-inline]');
    if (fi) fi.textContent = 'Nilambur ' + fmt('Asia/Kolkata', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';
  }
  tick(); setInterval(tick, 15000);

  /* hero ledger: rows arrive, get categorised, tick, difference reaches zero */
  var ledger = document.querySelector('[data-ledger]');
  if (ledger) {
    var rows = [].slice.call(ledger.querySelectorAll('li'));
    var status = ledger.querySelector('[data-status]'), cleared = ledger.querySelector('[data-cleared]'),
      diff = ledger.querySelector('[data-diff]'), bar = ledger.querySelector('[data-bar]');
    var total = 48212.40;
    var money = function (n) { return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    var timers = [];
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function typeIn(el, text, done) {
      if (reduce) { el.textContent = text; return done && done(); }
      var i = 0;
      (function t() { el.textContent = text.slice(0, ++i); if (i < text.length) later(t, 28); else if (done) done(); })();
    }
    function setProgress(k) {
      var frac = k / rows.length, c = k === rows.length ? total : total * frac * (0.92 + Math.random() * 0.05);
      cleared.textContent = money(c);
      diff.textContent = money(total - c);
      diff.classList.toggle('zero', k === rows.length);
      bar.style.width = (frac * 100) + '%';
    }
    function run() {
      timers.forEach(clearTimeout); timers = [];
      rows.forEach(function (r) { r.classList.remove('on', 'done'); r.querySelector('.c').textContent = ''; });
      status.textContent = 'Reconciling…'; setProgress(0);
      rows.forEach(function (r, i) { later(function () { r.classList.add('on'); }, 300 + i * 160); });
      var t = 300 + rows.length * 160 + 400;
      rows.forEach(function (r, i) {
        later(function () {
          var c = r.querySelector('.c');
          typeIn(c, c.getAttribute('data-cat'), function () { r.classList.add('done'); setProgress(i + 1); });
        }, t + i * 900);
      });
      later(function () { status.textContent = 'Reconciled ✓'; }, t + rows.length * 900 + 300);
      later(run, t + rows.length * 900 + 5200);
    }
    if (reduce) {
      rows.forEach(function (r) { r.classList.add('on', 'done'); var c = r.querySelector('.c'); c.textContent = c.getAttribute('data-cat'); });
      setProgress(rows.length); status.textContent = 'Reconciled ✓';
    } else {
      var started = false;
      var lio = new IntersectionObserver(function (e) { if (e[0].isIntersecting && !started) { started = true; run(); } });
      lio.observe(ledger);
    }
  }

  /* forms */
  document.querySelectorAll('form[data-ajax]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var note = form.querySelector('.form-note'), submit = form.querySelector('button[type=submit]');
      var data = new FormData(form);
      var svc = data.getAll('service');
      if (svc.length) { data.delete('service'); data.append('service', svc.join(', ')); }
      submit.disabled = true; note.className = 'form-note'; note.textContent = 'Sending…';
      fetch(form.action, { method: 'POST', headers: { 'Accept': 'application/json' }, body: data })
        .then(function (r) {
          if (!r.ok) throw new Error('status');
          form.reset();
          note.className = 'form-note ok';
          note.textContent = 'Thank you. We have your message and will reply within one business day.';
          if (window.gtag) gtag('event', 'generate_lead');
          if (window.fbq) fbq('track', 'Lead');
        })
        .catch(function () {
          note.className = 'form-note err';
          note.textContent = 'Sorry, that did not send. Please email info@psfinsolutions.com or message us on WhatsApp.';
        })
        .finally(function () { submit.disabled = false; });
    });
  });
})();
