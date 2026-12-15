/* Феофанія City — interactions (vanilla JS, no deps) */
(function () {
  'use strict';
  var d = document, w = window, root = d.documentElement;
  root.classList.remove('no-js');
  var CFG = w.FEO_CONFIG || {};
  var reduced = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };

  /* ---------- UTM capture ---------- */
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  try {
    var qs = new URLSearchParams(w.location.search);
    UTM_KEYS.forEach(function (k) { if (qs.get(k)) sessionStorage.setItem(k, qs.get(k)); });
  } catch (e) {}
  function utm() { var o = {}; UTM_KEYS.forEach(function (k) { try { o[k] = sessionStorage.getItem(k) || ''; } catch (e) { o[k] = ''; } }); return o; }

  /* ---------- analytics only on production domain ---------- */
  var isProd = (CFG.prodHosts || []).indexOf(w.location.hostname) !== -1;
  w.dataLayer = w.dataLayer || [];
  if (isProd && CFG.gtm) {
    w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    var s = d.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtm.js?id=' + CFG.gtm; d.head.appendChild(s);
  }
  if (isProd && CFG.ga) {
    var g = d.createElement('script'); g.async = true; g.src = 'https://www.googletagmanager.com/gtag/js?id=' + CFG.ga; d.head.appendChild(g);
    w.gtag = function () { w.dataLayer.push(arguments); }; w.gtag('js', new Date()); w.gtag('config', CFG.ga);
  }

  /* ---------- header ---------- */
  var header = $('.header');
  var mobileCta = $('.mobile-cta');
  var hero = $('.hero, .page-hero');
  function onScroll() {
    var y = w.scrollY || w.pageYOffset;
    if (header && !header.classList.contains('header--light')) header.classList.toggle('is-solid', y > 40);
    if (mobileCta) {
      var limit = hero ? hero.offsetHeight * 0.6 : 300;
      mobileCta.classList.toggle('is-visible', y > limit);
    }
  }
  w.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- mobile nav ---------- */
  var burger = $('.burger');
  if (burger) {
    burger.addEventListener('click', function () {
      var open = !d.body.classList.contains('nav-open');
      d.body.classList.toggle('nav-open', open);
      d.body.classList.toggle('is-locked', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Закрити меню' : 'Відкрити меню');
    });
    $$('.drawer a').forEach(function (a) { a.addEventListener('click', function () { d.body.classList.remove('nav-open', 'is-locked'); burger.setAttribute('aria-expanded', 'false'); }); });
  }

  /* ---------- reveal on scroll ---------- */
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in w && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else { revealEls.forEach(function (el) { el.classList.add('is-in'); }); }

  /* ---------- chapter tabs (accordion + image sync) ---------- */
  $$('[data-tabs]').forEach(function (group) {
    var btns = $$('.tab__btn', group);
    var media = group.closest('.chapter') ? $$('.chapter__media img', group.closest('.chapter')) : [];
    btns.forEach(function (btn, i) {
      btn.addEventListener('click', function () {
        btns.forEach(function (b, j) { b.setAttribute('aria-expanded', String(i === j)); });
        media.forEach(function (m, j) { m.classList.toggle('is-active', i === j); });
      });
    });
  });

  /* ---------- advantages explorer ---------- */
  var adv = $('[data-adv]');
  if (adv) {
    var items = $$('.adv__item', adv), imgs = $$('.adv__stage img', adv), cap = $('.adv__caption', adv);
    var set = function (i) {
      items.forEach(function (it, j) { it.classList.toggle('is-active', i === j); it.setAttribute('aria-pressed', String(i === j)); });
      imgs.forEach(function (im, j) {
        if (i === j && im.dataset.src) { im.src = (w.innerWidth < 900 && im.dataset.srcSm) ? im.dataset.srcSm : im.dataset.src; im.removeAttribute('data-src'); }
        im.classList.toggle('is-active', i === j);
      });
      if (cap) cap.textContent = (i + 1 < 10 ? '0' : '') + (i + 1) + ' / ' + items.length;
    };
    items.forEach(function (it, i) {
      it.addEventListener('click', function () { set(i); });
      it.addEventListener('mouseenter', function () { if (w.matchMedia('(hover: hover)').matches) set(i); });
    });
    // warm up the next image when the user starts interacting with the list
    adv.addEventListener('pointerenter', function () { imgs.forEach(function (im) { if (im.dataset.src && w.innerWidth >= 900) { var p = new Image(); p.src = im.dataset.src; } }); }, { once: true });
  }

  /* ---------- flats filter ---------- */
  $$('[data-filter]').forEach(function (bar) {
    var target = $(bar.getAttribute('data-filter'));
    if (!target) return;
    $$('button', bar).forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-value');
        $$('button', bar).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        $$('[data-cat]', target).forEach(function (card) {
          var show = v === 'all' || card.getAttribute('data-cat').split(' ').indexOf(v) !== -1;
          card.classList.toggle('is-hidden', !show);
        });
      });
    });
  });

  /* ---------- generic accordions (FAQ, months) ---------- */
  $$('[data-accordion] > * > button[aria-expanded], [data-accordion] button[aria-expanded].month__head').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      if (open) {
        var body = btn.nextElementSibling;
        if (body) $$('img[data-src]', body).forEach(function (im) { im.src = im.dataset.src; im.removeAttribute('data-src'); });
      }
    });
  });

  /* ---------- modal ---------- */
  var lastFocus = null;
  function openModal(id, opts) {
    var m = d.getElementById(id); if (!m) return;
    opts = opts || {};
    lastFocus = d.activeElement;
    var t = $('[data-modal-title]', m), x = $('[data-modal-text]', m), subj = $('input[name="subject"]', m);
    if (t && opts.title) t.textContent = opts.title; else if (t && t.dataset.default) t.textContent = t.dataset.default;
    if (x && opts.text) x.textContent = opts.text; else if (x && x.dataset.default) x.textContent = x.dataset.default;
    if (subj) subj.value = opts.subject || subj.defaultValue || '';
    var wrap = $('.form-wrap', m); if (wrap) { wrap.classList.remove('is-sent'); }
    if (m.hasAttribute('data-quiz')) quizReset(m);
    m.classList.add('is-open'); m.setAttribute('aria-hidden', 'false');
    d.body.classList.add('is-locked');
    setTimeout(function () { var f = $('input:not([type=hidden]):not([type=radio]), button.chip-first, .modal__close', m); if (f) f.focus(); }, 60);
  }
  function closeModal(m) {
    m.classList.remove('is-open'); m.setAttribute('aria-hidden', 'true');
    if (!d.body.classList.contains('nav-open')) d.body.classList.remove('is-locked');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  d.addEventListener('click', function (e) {
    var trg = e.target.closest('[data-modal]');
    if (trg) {
      e.preventDefault();
      openModal(trg.getAttribute('data-modal'), { title: trg.getAttribute('data-title'), text: trg.getAttribute('data-text'), subject: trg.getAttribute('data-subject') });
      return;
    }
    var cl = e.target.closest('[data-close]');
    if (cl) { var m = cl.closest('.modal'); if (m) closeModal(m); }
  });
  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var m = $('.modal.is-open'); if (m) closeModal(m);
      if (lb.el && lb.el.classList.contains('is-open')) lbClose();
      if (d.body.classList.contains('nav-open') && burger) burger.click();
    }
    if (e.key === 'Tab') { // focus trap
      var mm = $('.modal.is-open .modal__dialog'); if (!mm) return;
      var f = $$('a[href], button:not([disabled]), input:not([type=hidden]), select, textarea', mm).filter(function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && d.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && d.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  /* ---------- quiz ---------- */
  function quizReset(m) {
    m._step = 0; quizShow(m);
    $$('input[type=radio]', m).forEach(function (r) { r.checked = false; });
  }
  function quizShow(m) {
    var steps = $$('.quiz__step', m);
    steps.forEach(function (s, i) { s.classList.toggle('is-active', i === m._step); });
    $$('.quiz__progress i', m).forEach(function (p, i) { p.classList.toggle('is-done', i <= m._step); });
  }
  $$('[data-quiz]').forEach(function (m) {
    m._step = 0;
    $$('.quiz__step input[type=radio]', m).forEach(function (r) {
      r.addEventListener('change', function () { setTimeout(function () { m._step++; quizShow(m); var f = $('.quiz__step.is-active input', m); if (f) f.focus(); }, 220); });
    });
    $$('[data-quiz-back]', m).forEach(function (b) { b.addEventListener('click', function () { m._step = Math.max(0, m._step - 1); quizShow(m); }); });
  });

  /* ---------- phone mask ---------- */
  function fmtPhone(v) {
    var dg = v.replace(/\D/g, '');
    if (!dg) return '';
    if (dg.indexOf('38') === 0) dg = dg.slice(2);          // drop country code
    dg = ('0' + dg.replace(/^0+/, '')).slice(0, 10);        // exactly one leading zero
    var out = '+38 (' + dg.slice(0, 3);
    if (dg.length > 3) out += ') ' + dg.slice(3, 6);
    if (dg.length > 6) out += '-' + dg.slice(6, 8);
    if (dg.length > 8) out += '-' + dg.slice(8, 10);
    return out;
  }
  $$('input[type=tel]').forEach(function (inp) {
    inp.addEventListener('input', function (e) {
      if (e.inputType && e.inputType.indexOf('delete') === 0) return; // let users erase freely
      inp.value = fmtPhone(inp.value);
    });
    inp.addEventListener('blur', function () { inp.value = inp.value.replace(/\D/g, '').length <= 3 ? '' : fmtPhone(inp.value); });
  });

  /* ---------- lead forms ---------- */
  function validate(form) {
    var ok = true;
    $$('[required]', form).forEach(function (inp) {
      var field = inp.closest('.field'); var valid = true;
      if (inp.type === 'tel') valid = inp.value.replace(/\D/g, '').length === 12;
      else if (inp.type === 'email') valid = !inp.value || /.+@.+\..+/.test(inp.value);
      else valid = inp.value.trim().length >= 2;
      if (field) field.classList.toggle('is-invalid', !valid);
      if (!valid && ok) { inp.focus(); ok = false; }
    });
    return ok;
  }
  function collectExtra(form) {
    var scope = form.closest('.modal, [data-lead-scope]') || form;
    var parts = [];
    $$('input[type=radio]:checked, select[data-extra], input[data-extra]', scope).forEach(function (el) {
      var label = el.getAttribute('data-label') || el.name; var v = el.value; if (v) parts.push(label + ': ' + v);
    });
    return parts.join('; ');
  }
  $$('form[data-lead]').forEach(function (form) {
    form.setAttribute('novalidate', '');
    $$('input', form).forEach(function (i) { i.addEventListener('input', function () { var f = i.closest('.field'); if (f) f.classList.remove('is-invalid'); }); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = $('.form-error', form); if (err) err.classList.remove('is-visible');
      if (!validate(form)) return;
      var btn = $('button[type=submit]', form); var label = btn ? btn.innerHTML : '';
      if (btn) { btn.disabled = true; btn.textContent = 'Надсилаємо…'; }
      var subject = ($('input[name=subject]', form) || {}).value || form.getAttribute('data-lead') || 'Заявка';
      var extra = collectExtra(form);
      var payload = Object.assign({
        name: ($('input[name=name]', form) || {}).value || '',
        tel: ($('input[name=tel]', form) || {}).value || '',
        email: ($('input[name=email]', form) || {}).value || '',
        forma_name: subject + (extra ? ' — ' + extra : ''),
        type: form.getAttribute('data-lead') || '',
        url: w.location.href
      }, utm());
      var done = function () {
        var wrap = form.closest('.form-wrap'); if (wrap) wrap.classList.add('is-sent');
        form.reset();
        w.dataLayer.push({ event: 'formSubmission', formName: subject });
        if (btn) { btn.disabled = false; btn.innerHTML = label; }
      };
      var fail = function () {
        if (btn) { btn.disabled = false; btn.innerHTML = label; }
        if (err) err.classList.add('is-visible');
      };
      if (!isProd || !CFG.endpoint) { // preview mode: no backend on this host
        if (w.console) console.info('[FEO] Preview mode — lead payload:', payload);
        setTimeout(done, 600); return;
      }
      var url = CFG.endpoint + (CFG.endpoint.indexOf('?') === -1 ? '?' : '&') + new URLSearchParams(payload).toString();
      fetch(url, { method: 'GET', credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json().catch(function () { return { result: 1 }; }); })
        .then(function (data) { if (data && (data.result == 1 || data.result === true)) done(); else fail(); })
        .catch(fail);
    });
  });

  /* ---------- countdown ---------- */
  $$('[data-countdown]').forEach(function (el) {
    var end = new Date(el.getAttribute('data-countdown')).getTime();
    var box = el.closest('[data-countdown-box]') || el;
    var parts = { d: $('[data-d]', el), h: $('[data-h]', el), m: $('[data-m]', el), s: $('[data-s]', el) };
    var pad = function (n) { return n < 10 ? '0' + n : String(n); };
    var tick = function () {
      var left = Math.max(0, end - Date.now());
      if (left <= 0) { box.classList.add('is-expired'); var exp = $('[data-expired]', box); if (exp) exp.hidden = false; el.hidden = true; clearInterval(timer); return; }
      var s = Math.floor(left / 1000);
      parts.d.textContent = pad(Math.floor(s / 86400)); parts.h.textContent = pad(Math.floor(s % 86400 / 3600));
      parts.m.textContent = pad(Math.floor(s % 3600 / 60)); parts.s.textContent = pad(s % 60);
    };
    var timer = setInterval(tick, 1000); tick();
  });

  /* ---------- lightbox ---------- */
  var lb = { el: null, img: null, list: [], i: 0 };
  function lbBuild() {
    if (lb.el) return;
    lb.el = d.createElement('div'); lb.el.className = 'lightbox'; lb.el.setAttribute('role', 'dialog'); lb.el.setAttribute('aria-modal', 'true'); lb.el.setAttribute('aria-label', 'Перегляд зображення');
    lb.el.innerHTML = '<img class="lightbox__img" alt=""><button class="lightbox__close" type="button" aria-label="Закрити"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 5l14 14M19 5L5 19"/></svg></button><button class="lightbox__prev" type="button" aria-label="Попереднє"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M15 4l-8 8 8 8"/></svg></button><button class="lightbox__next" type="button" aria-label="Наступне"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9 4l8 8-8 8"/></svg></button><div class="lightbox__count"></div>';
    d.body.appendChild(lb.el); lb.img = $('.lightbox__img', lb.el);
    $('.lightbox__close', lb.el).addEventListener('click', lbClose);
    $('.lightbox__prev', lb.el).addEventListener('click', function () { lbGo(-1); });
    $('.lightbox__next', lb.el).addEventListener('click', function () { lbGo(1); });
    lb.el.addEventListener('click', function (e) { if (e.target === lb.el) lbClose(); });
    d.addEventListener('keydown', function (e) { if (!lb.el.classList.contains('is-open')) return; if (e.key === 'ArrowLeft') lbGo(-1); if (e.key === 'ArrowRight') lbGo(1); });
    var sx = 0; lb.el.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.el.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) lbGo(dx < 0 ? 1 : -1); });
  }
  function lbRender() {
    var a = lb.list[lb.i];
    lb.img.src = a.getAttribute('href'); lb.img.alt = a.getAttribute('data-alt') || ($('img', a) || {}).alt || '';
    lb.img.classList.toggle('is-plan', a.hasAttribute('data-plan'));
    var many = lb.list.length > 1;
    $('.lightbox__prev', lb.el).hidden = !many; $('.lightbox__next', lb.el).hidden = !many;
    $('.lightbox__count', lb.el).textContent = many ? (lb.i + 1) + ' / ' + lb.list.length : '';
  }
  function lbGo(dir) { lb.i = (lb.i + dir + lb.list.length) % lb.list.length; lbRender(); }
  function lbClose() { lb.el.classList.remove('is-open'); d.body.classList.remove('is-locked'); if (lastFocus) lastFocus.focus(); }
  d.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-lightbox]'); if (!a) return;
    e.preventDefault(); lbBuild(); lastFocus = a;
    var group = a.getAttribute('data-lightbox');
    lb.list = $$('a[data-lightbox="' + group + '"]').filter(function (x) { return !x.closest('.is-hidden'); });
    lb.i = Math.max(0, lb.list.indexOf(a)); lbRender();
    lb.el.classList.add('is-open'); d.body.classList.add('is-locked'); $('.lightbox__close', lb.el).focus();
  });

  /* ---------- installment calculator ---------- */
  var calc = $('[data-calc]');
  if (calc) {
    var price = $('input[name=price]', calc);
    var fmt = function (n) { return Math.round(n).toLocaleString('uk-UA').replace(/,/g, ' ') + ' грн'; };
    var parse = function (v) { return parseInt(String(v).replace(/\D/g, ''), 10) || 0; };
    var run = function () {
      var p = parse(price.value);
      var opt = $('input[name=plan]:checked', calc);
      var first = parseFloat(opt.getAttribute('data-first')), months = parseInt(opt.getAttribute('data-months'), 10);
      var down = p * first, rest = p - down;
      $('[data-out=down]', calc).textContent = fmt(down);
      $('[data-out=rest]', calc).textContent = fmt(rest);
      $('[data-out=monthly]', calc).textContent = fmt(months ? rest / months : 0);
      $('[data-out=months]', calc).textContent = months;
      var lead = $('[data-calc-lead]'); if (lead) lead.setAttribute('data-subject', 'Розрахунок розстрочки: ' + opt.value + ', вартість ' + fmt(p));
    };
    price.addEventListener('input', function () { var v = parse(price.value); price.value = v ? v.toLocaleString('uk-UA').replace(/,/g, ' ') : ''; run(); });
    $$('input[name=plan]', calc).forEach(function (r) { r.addEventListener('change', run); });
    run();
  }

  /* ---------- news: year filter + "show more" ---------- */
  var list = $('[data-news-list]');
  if (list) {
    var perPage = parseInt(list.getAttribute('data-page'), 10) || 12, shown = perPage, year = 'all';
    var more = $('[data-news-more]');
    var apply = function () {
      var match = $$('.news-card', list).filter(function (c) { var ok = year === 'all' || c.getAttribute('data-year') === year; c.classList.toggle('is-hidden', !ok); return ok; });
      match.forEach(function (c, i) { if (i >= shown) c.classList.add('is-hidden'); else c.classList.add('is-in'); });
      if (more) more.hidden = match.length <= shown;
    };
    if (more) more.addEventListener('click', function () { shown += perPage; apply(); });
    var yf = $('[data-year-filter]');
    if (yf) $$('button', yf).forEach(function (b) {
      b.addEventListener('click', function () {
        year = b.getAttribute('data-value'); shown = perPage;
        $$('button', yf).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        apply();
      });
    });
    apply();
  }

  /* ---------- lazy map ---------- */
  $$('[data-map]').forEach(function (box) {
    var load = function () {
      if (box.querySelector('iframe')) return;
      var f = d.createElement('iframe');
      f.src = box.getAttribute('data-map'); f.title = box.getAttribute('data-map-title') || 'Карта'; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
      box.appendChild(f); var ph = $('.map__placeholder', box); if (ph) ph.remove();
    };
    var b = $('button', box); if (b) b.addEventListener('click', load);
    if ('IntersectionObserver' in w) {
      var mo = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { load(); mo.disconnect(); } }, { rootMargin: '200px' });
      mo.observe(box);
    }
  });

  /* ---------- cookie notice ---------- */
  var ck = $('.cookie');
  if (ck) {
    var seen = false; try { seen = localStorage.getItem('feo_cookie') === '1'; } catch (e) {}
    if (!seen) setTimeout(function () { ck.classList.add('is-visible'); }, 1800);
    $('button', ck).addEventListener('click', function () { try { localStorage.setItem('feo_cookie', '1'); } catch (e) {} ck.classList.remove('is-visible'); });
  }

  /* ---------- current year ---------- */
  $$('[data-year-now]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
