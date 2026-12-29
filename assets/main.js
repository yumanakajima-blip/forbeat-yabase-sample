(function () {
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('gnav');
  function setMenu(open) {
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? '閉じる' : 'メニュー';
    nav.classList.toggle('is-open', open);
  }
  document.documentElement.classList.add('js');
  btn.addEventListener('click', function () { setMenu(btn.getAttribute('aria-expanded') !== 'true'); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setMenu(false); btn.focus(); }
  });

  if ('IntersectionObserver' in window) {
    var seen = new Set();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
      document.documentElement.classList.toggle('cta-in-view', seen.size > 0);
    });
    document.querySelectorAll('.header-cta, main a.btn-primary, .btn-light').forEach(function (el) { io.observe(el); });
  }

  var today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' });
  document.querySelectorAll('[data-until]').forEach(function (el) { if (today > el.dataset.until) el.hidden = true; });
  document.querySelectorAll('[data-after]').forEach(function (el) { el.hidden = today <= el.dataset.after; });

  window.addEventListener('beforeprint', function () { document.querySelectorAll('details').forEach(function (d) { d.open = true; }); });

  var ride = document.getElementById('top-ride');
  if (ride) {
    var stopBtn = document.querySelector('.video-stop');
    var wanted = true;
    var showing = true;
    var starts = ['pointerup', 'touchend', 'keydown'];
    var retry = function (e) {
      if (stopBtn.contains(e.target)) return;
      wanted = true;
      update();
    };
    var listen = function (on) {
      starts.forEach(function (n) { document[on ? 'addEventListener' : 'removeEventListener'](n, retry); });
    };
    var update = function () {
      stopBtn.textContent = wanted ? '動画を止める' : '動画を再生する';
      if (wanted && showing) {
        ride.play().then(function () { listen(false); }, function (e) {
          if (e.name !== 'NotAllowedError') return;
          wanted = false;
          stopBtn.textContent = '動画を再生する';
          listen(true);
        });
      } else { ride.pause(); }
    };
    stopBtn.hidden = false;
    stopBtn.addEventListener('click', function () { wanted = !wanted; listen(false); update(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { showing = entries[entries.length - 1].isIntersecting; update(); }).observe(ride);
    }
    update();
  }

  var form = document.getElementById('contact-form');
  if (!form) return;
  var submit = form.querySelector('[type=submit]');
  var status = document.getElementById('form-status');
  var done = document.getElementById('form-done');
  var sending = false;

  function say(text, isError) {
    status.textContent = text;
    status.hidden = !text;
    status.classList.toggle('is-error', !!isError);
  }
  function setSending(on) {
    sending = on;
    form.querySelectorAll('input, textarea, button').forEach(function (el) { el.disabled = on; });
    form.setAttribute('aria-busy', String(on));
    if (on) { submit.textContent = '送信しています'; say(''); }
  }
  function send() {
    var url = form.dataset.endpoint;
    if (!url) { say('確認用のページのため、まだ送信できません。'); status.focus(); return; }
    var data = new FormData(form);
    setSending(true);
    var stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 15000);
    fetch(url, { method: 'POST', body: data, headers: { Accept: 'application/json' }, signal: stop.signal })
      .then(function (res) { if (!res.ok) throw new Error('failed'); })
      .then(function () {
        setSending(false);
        var viewing = form.elements.kind.value === 'viewing';
        document.getElementById('done-title').textContent = viewing ? '内見の希望を受け取りました' : '内容を受け取りました';
        document.getElementById('done-text').textContent = viewing ? 'まだ予約は確定していません。日時は、入力いただいた連絡先への返信で決めます。' : '入力いただいた連絡先へ返信します。';
        form.hidden = true;
        done.hidden = false;
        done.focus();
      })
      .catch(function () {
        setSending(false);
        applyKind();
        say('送信できませんでした。入力した内容は残っています。通信の状態を確かめて、もう一度送ってください。', true);
        status.focus();
      })
      .finally(function () { clearTimeout(timer); });
  }

  function applyKind() {
    var kind = form.elements.kind.value;
    form.querySelectorAll('[data-for]').forEach(function (el) { el.hidden = el.dataset.for.split(' ').indexOf(kind) < 0;
      el.querySelector('textarea').disabled = el.hidden;
    });
    submit.disabled = false;
    submit.textContent = submit.dataset[{ consult: 'labelConsult', viewing: 'labelViewing', vacancy: 'labelVacancy' }[kind]];
    say('');
  }
  var type = new URLSearchParams(location.search).get('type');
  if (new URLSearchParams(location.search).get('room') === '2ldk') form.elements.body.value = '2LDKの空き予定を知りたいです。';
  if (type === 'viewing' || type === 'vacancy') form.elements.kind.value = type;
  form.querySelectorAll('[name=kind]').forEach(function (r) { r.addEventListener('change', applyKind); });
  applyKind();

  function validContact(raw) {
    var v = raw.normalize('NFKC').trim();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return true;
    var digits = v.replace(/[\s().\-‐−–—ー]/g, '').replace(/^\+81/, '0').replace(/^00/, '0');
    return /^0[1-9]\d{8,9}$/.test(digits);
  }
  function check(input, ok) {
    document.getElementById('e-' + input.name).hidden = ok;
    if (ok) input.removeAttribute('aria-invalid'); else input.setAttribute('aria-invalid', 'true');
    return ok;
  }
  function checkContact() {
    var c = form.elements.contact, e = document.getElementById('e-contact');
    e.textContent = c.value.trim() ? e.dataset.format : e.dataset.empty;
    return check(c, validContact(c.value));
  }
  form.elements.name.addEventListener('input', function () { if (this.hasAttribute('aria-invalid')) check(this, this.value.trim() !== ''); });
  form.elements.contact.addEventListener('input', function () { if (this.hasAttribute('aria-invalid')) checkContact(); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    var n = form.elements.name, c = form.elements.contact;
    var okName = check(n, n.value.trim() !== '');
    var okContact = checkContact();
    if (!okName) n.focus(); else if (!okContact) c.focus(); else send();
  });
})();
