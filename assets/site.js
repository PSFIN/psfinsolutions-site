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


  /* round table: team seated around Shinod, rotating */
  var rt = document.querySelector('[data-rt]');
  if (rt) {
    var seats = [].slice.call(rt.querySelectorAll('.rt-seat'));
    var nameEl = rt.querySelector('[data-rt-name]'), roleEl = rt.querySelector('[data-rt-role]'), cap = rt.querySelector('.rt-caption');
    var N = seats.length, off = Math.PI / 2, speed = reduce ? 0 : 0.00011, hover = false, drag = null, last = performance.now(), cur = null, W = 0, H = 0;
    function size() {
      W = rt.clientWidth; H = rt.clientHeight;
      rt.style.setProperty('--h', Math.max(44, Math.min(98, W * (W < 700 ? 0.12 : 0.085))) + 'px');
      var tb = rt.querySelector('.rt-table');
      tb.style.left = '50%'; tb.style.top = (H * 0.58) + 'px';
      tb.style.width = (W * (W < 700 ? 0.37 : 0.41) * 2 * 0.86) + 'px'; tb.style.height = (H * 0.25 * 2 * 0.86) + 'px';
    }
    size(); window.addEventListener('resize', size);
    function layout() {
      var cx = W / 2, cy = H * 0.58, rx = W * (W < 700 ? 0.37 : 0.41), ry = H * 0.25, h = parseFloat(getComputedStyle(rt).getPropertyValue('--h'));
      var best = -2, bestSeat = null;
      seats.forEach(function (s, i) {
        var a = off + i * 2 * Math.PI / N, sn = Math.sin(a), depth = (sn + 1) / 2;
        var x = cx + Math.cos(a) * rx, y = cy + sn * ry;
        var sc = 0.62 + depth * 0.5;
        s.style.transform = 'translate(' + (x - h / 2) + 'px,' + (y - h * 0.92) + 'px) scale(' + sc.toFixed(3) + ')';
        s.style.zIndex = sn < 0 ? Math.round(10 + depth * 30) : Math.round(60 + depth * 40);
        s.classList.toggle('back', sn < -0.2);
        if (sn > best) { best = sn; bestSeat = s; }
      });
      if (bestSeat !== cur) {
        if (cur) cur.classList.remove('spot');
        cur = bestSeat; cur.classList.add('spot');
        nameEl.textContent = cur.getAttribute('data-name');
        roleEl.textContent = cur.getAttribute('data-role');
        cap.classList.remove('swap'); void cap.offsetWidth; cap.classList.add('swap');
      }
    }
    function frame(t) {
      var dt = Math.min(t - last, 60); last = t;
      if (!drag) off += (hover ? speed * 0.15 : speed) * dt;
      layout();
      requestAnimationFrame(frame);
    }
    rt.addEventListener('mouseenter', function () { hover = true; });
    rt.addEventListener('mouseleave', function () { hover = false; });
    rt.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, off: off }; rt.classList.add('dragging'); rt.setPointerCapture(e.pointerId); });
    rt.addEventListener('pointermove', function (e) { if (drag) off = drag.off + (e.clientX - drag.x) / (W * 0.41); });
    function end() { drag = null; rt.classList.remove('dragging'); }
    rt.addEventListener('pointerup', end); rt.addEventListener('pointercancel', end);
    seats.forEach(function (s, i) {
      s.addEventListener('focus', function () { off = Math.PI / 2 - i * 2 * Math.PI / N; });
    });
    layout(); requestAnimationFrame(frame);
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
