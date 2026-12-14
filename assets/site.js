(function () {
  var btn = document.querySelector('.menu');
  var links = document.getElementById('links');
  if (btn && links) {
    btn.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  document.querySelectorAll('form[data-ajax]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var note = form.querySelector('.form-note');
      var submit = form.querySelector('button[type=submit]');
      submit.disabled = true;
      note.className = 'form-note';
      note.textContent = 'Sending...';
      fetch(form.action, {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: new FormData(form)
      }).then(function (r) {
        if (!r.ok) throw new Error('bad status');
        form.reset();
        note.className = 'form-note ok';
        note.textContent = 'Thank you. We have your message and will reply within one business day.';
        if (window.gtag) gtag('event', 'generate_lead', { form: form.querySelector('[name=_subject]').value });
        if (window.fbq) fbq('track', 'Lead');
      }).catch(function () {
        note.className = 'form-note err';
        note.textContent = 'Sorry, that did not send. Please email info@psfinsolutions.com or message us on WhatsApp.';
      }).finally(function () { submit.disabled = false; });
    });
  });
})();
