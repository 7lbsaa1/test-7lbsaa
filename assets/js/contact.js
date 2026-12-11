/* Contact form -> Supabase (public.contact_messages).
   The anon key can only INSERT; it cannot read a single row back. */
(function () {
  'use strict';

  var form = document.getElementById('contactForm');
  if (!form) return;
  var msg = document.getElementById('formMsg');
  var btn = form.querySelector('button[type="submit"]');
  var cfg = window.SITE_CONFIG || {};
  var ready = !!(cfg.supabaseUrl && cfg.supabaseAnonKey);

  function show(text, kind) {
    msg.textContent = text;
    msg.className = 'form-msg on ' + kind;
  }

  function clear() {
    msg.textContent = '';
    msg.className = 'form-msg';
  }

  var EMAIL = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    clear();

    var name = form.full_name.value.trim();
    var email = form.email.value.trim();
    var subject = form.subject.value.trim();
    var body = form.message.value.trim();
    var trap = form.website.value.trim();

    if (trap) { show('تم إرسال رسالتك، شكراً!', 'ok'); return; }
    if (name.length < 2) { show('اكتب اسمك الكامل.', 'err'); form.full_name.focus(); return; }
    if (!EMAIL.test(email)) { show('اكتب بريد إلكتروني صحيح.', 'err'); form.email.focus(); return; }
    if (body.length < 5) { show('اكتب رسالتك (٥ حروف على الأقل).', 'err'); form.message.focus(); return; }

    var last = 0;
    try { last = parseInt(sessionStorage.getItem('contactSent') || '0', 10) || 0; } catch (err) { last = 0; }
    if (Date.now() - last < 30000) {
      show('استنى شوية قبل ما تبعت رسالة تانية.', 'err');
      return;
    }

    if (!ready) {
      show('الإرسال مش متاح دلوقتي. جرب تاني بعد شوية.', 'err');
      return;
    }

    btn.disabled = true;
    btn.textContent = 'بيتبعت...';

    fetch(cfg.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/contact_messages', {
      method: 'POST',
      headers: {
        'apikey': cfg.supabaseAnonKey,
        'Authorization': 'Bearer ' + cfg.supabaseAnonKey,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({ full_name: name, email: email, subject: subject, message: body })
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      form.reset();
      try { sessionStorage.setItem('contactSent', String(Date.now())); } catch (err) { /* ignore */ }
      show('وصلتنا رسالتك. شكراً إنك كتبتلنا، هنرد عليك على ' + email, 'ok');
    }).catch(function () {
      show('مش عارفين نبعت الرسالة دلوقتي. جرب تاني، أو كلمنا على فيسبوك.', 'err');
    }).then(function () {
      btn.disabled = false;
      btn.textContent = 'إرسال الرسالة';
    });
  });
})();
