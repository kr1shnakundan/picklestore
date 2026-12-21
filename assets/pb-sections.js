/* Purani Barni redesign – behaviour for the pb-* sections.
   Add to cart is handled by assets/theme.js: any form posting to /cart/add is
   intercepted there, added with AJAX and opens the cart drawer.
   Every init function is safe to run twice (theme editor reloads sections). */
(function () {
  'use strict';

  function once(el, key) {
    if (el.dataset[key]) return false;
    el.dataset[key] = '1';
    return true;
  }
  function root() {
    return (window.Shopify && Shopify.routes && Shopify.routes.root) || '/';
  }
  function money(cents, format) {
    var value = (cents / 100);
    var text = value.toLocaleString('en-IN', {
      minimumFractionDigits: value % 1 ? 2 : 0,
      maximumFractionDigits: 2
    });
    return (format || '₹{{amount}}').replace(/\{\{\s*amount[a-z_]*\s*\}\}/, text);
  }

  /* Reviews quote slider */
  function initSlider(el) {
    if (!once(el, 'pbInit')) return;
    var slides = [].slice.call(el.querySelectorAll('.pb-slide'));
    var dots = [].slice.call(el.querySelectorAll('.pb-dots i'));
    var i = 0;
    if (slides.length < 2) {
      var ctrl = el.querySelector('.pb-ctrl');
      if (ctrl) ctrl.hidden = true;
      return;
    }
    function go(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
      dots.forEach(function (d, k) { d.classList.toggle('is-on', k === i); });
    }
    var p = el.querySelector('[data-prev]'), n = el.querySelector('[data-next]');
    if (p) p.addEventListener('click', function () { go(i - 1); });
    if (n) n.addEventListener('click', function () { go(i + 1); });
  }

  /* Combo slider: scroll-snap track with arrows and dots */
  function initCombo(el) {
    if (!once(el, 'pbInit')) return;
    var tr = el.querySelector('[data-cstrack]');
    var sl = [].slice.call(tr.children);
    var dw = el.querySelector('[data-csdots]');
    var pv = el.querySelector('[data-csprev]');
    var nx = el.querySelector('[data-csnext]');
    if (!sl.length) return;
    function per() { return Math.max(1, Math.round(tr.clientWidth / sl[0].getBoundingClientRect().width)); }
    function pages() { return Math.ceil(sl.length / per()); }
    function gap() { return sl[1] ? sl[1].getBoundingClientRect().left - sl[0].getBoundingClientRect().left : sl[0].getBoundingClientRect().width; }
    function page() { return Math.round(tr.scrollLeft / (gap() * per())); }
    function dots() {
      dw.innerHTML = '';
      for (var k = 0; k < pages(); k++) {
        var d = document.createElement('i');
        if (k === page()) d.className = 'is-on';
        dw.appendChild(d);
      }
      pv.disabled = page() <= 0;
      nx.disabled = page() >= pages() - 1;
      el.querySelector('.pb-ctrl').hidden = pages() < 2;
    }
    function go(k) {
      k = Math.max(0, Math.min(pages() - 1, k));
      var target = sl[Math.min(sl.length - 1, k * per())];
      tr.scrollTo({ left: tr.scrollLeft + target.getBoundingClientRect().left - tr.getBoundingClientRect().left, behavior: 'smooth' });
    }
    pv.addEventListener('click', function () { go(page() - 1); });
    nx.addEventListener('click', function () { go(page() + 1); });
    var t;
    tr.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(dots, 80); });
    window.addEventListener('resize', dots);
    dots();
  }

  /* Founders video: swap the play card for the Shopify-hosted video on click */
  function initFounders(el) {
    if (!once(el, 'pbInit')) return;
    var b = el.querySelector('[data-fd-play]');
    var v = el.querySelector('video');
    if (!b || !v) return;
    v.setAttribute('controlslist', 'nodownload noplaybackrate noremoteplayback');
    v.disablePictureInPicture = true;
    var started = false;
    // The play card stays: it hides while the video plays and comes back,
    // over a 40% black layer, when the video is paused or ends.
    function showCard(on) { b.hidden = !on; el.classList.toggle('is-playing', !on); if (v) v.controls = !on; }
    b.addEventListener('click', function () {
      if (!started) {
        started = true;
        b.classList.add('fd-play--over');
        v.addEventListener('play', function () { showCard(false); });
        v.addEventListener('pause', function () { if (!v.seeking) showCard(true); });
        v.addEventListener('ended', function () { showCard(true); try { v.currentTime = 0; } catch (e) {} });
      }
      showCard(false);
      var p = v.play && v.play();
      if (p && p.catch) p.catch(function () { showCard(true); });
    });
  }

  /* Collection page: filters, sorting and page links swap the grid in place
     (section rendering API); the address bar follows, so links can be shared. */
  function initCollection(el) {
    if (!once(el, 'pbInit')) return;
    var sid = el.getAttribute('data-section');
    var body = el.querySelector('[data-pcol-body]');
    var keepOpen = false, timer = null, reqId = 0;
    var mobile = matchMedia('(max-width: 760px)');
    function panel() { return el.querySelector('[data-pcol-panel]'); }
    function setOpen(on, focus) {
      var p = panel(), btn = el.querySelector('[data-pcol-open]'), shade = el.querySelector('.pcol__shade');
      if (!p) return;
      p.hidden = !on; if (shade) shade.hidden = !(on && mobile.matches);
      if (btn) btn.setAttribute('aria-expanded', on ? 'true' : 'false');
      document.documentElement.classList.toggle('pcol-lock', on && mobile.matches);
      if (on && focus) { var f = p.querySelector('input:not([disabled]),button'); if (f) f.focus({ preventScroll: true }); }
    }
    function formUrl(form) {
      var params = new URLSearchParams();
      new FormData(form).forEach(function (v, k) { if (String(v).trim() !== '') params.append(k, v); });
      var q = params.toString();
      return form.getAttribute('action') + (q ? '?' + q : '');
    }
    function load(url, push) {
      var id = ++reqId;
      el.classList.add('is-loading');
      var sep = url.indexOf('?') > -1 ? '&' : '?';
      fetch(url + sep + 'section_id=' + encodeURIComponent(sid))
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(function (html) {
          if (id !== reqId) return;
          var doc = new DOMParser().parseFromString(html, 'text/html');
          var fresh = doc.querySelector('[data-pcol-body]');
          if (!fresh) throw new Error('no body');
          var wasOpen = keepOpen;
          body.innerHTML = fresh.innerHTML;
          if (push !== false) history.pushState({ pcol: 1 }, '', url);
          el.classList.remove('is-loading');
          if (wasOpen) setOpen(true); else document.documentElement.classList.remove('pcol-lock');
        })
        .catch(function () { window.location.href = url; });
    }
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-pcol-open]')) { var p = panel(); keepOpen = !!(p && p.hidden); setOpen(keepOpen, true); return; }
      if (e.target.closest('[data-pcol-close]')) { keepOpen = false; setOpen(false); return; }
      var a = e.target.closest('a[data-pcol-link]');
      if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
        e.preventDefault();
        if (!a.closest('[data-pcol-panel]')) keepOpen = false;
        load(a.getAttribute('href'));
        if (a.closest('.pcol__pages')) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    el.addEventListener('change', function (e) {
      var form = e.target.closest('[data-pcol-form]');
      if (!form) return;
      if (e.target.matches('[data-pcol-sort]')) { keepOpen = false; setOpen(false); }
      clearTimeout(timer);
      var wait = e.target.type === 'number' ? 450 : 0;
      timer = setTimeout(function () { load(formUrl(form)); }, wait);
    });
    el.addEventListener('submit', function (e) {
      var form = e.target.closest('[data-pcol-form]');
      if (!form) return;
      e.preventDefault();
      keepOpen = false; setOpen(false);
      load(formUrl(form));
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && keepOpen) { keepOpen = false; setOpen(false); } });
    document.addEventListener('click', function (e) {
      var p = panel();
      if (!keepOpen || !p || mobile.matches) return;
      if (!e.target.closest('[data-pcol-panel]') && !e.target.closest('[data-pcol-open]')) { keepOpen = false; setOpen(false); }
    });
    window.addEventListener('popstate', function () { keepOpen = false; load(location.href, false); });
  }

  /* Our story page: milestones slide in and the centre line grows as the
     reader scrolls. Without this script (or with reduced motion) everything
     simply shows. */
  function initJourney(list) {
    if (!once(list, 'pbInit')) return;
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var line = 0;
    list.classList.add('is-anim');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        // also reveal items already scrolled past (page opened further down)
        if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
        var li = e.target;
        io.unobserve(li);
        li.classList.add('is-in');
        line = Math.max(line, li === list.lastElementChild ? 1 : (li.offsetTop + li.offsetHeight) / list.offsetHeight);
        list.style.setProperty('--jr-line', line);
      });
    }, {rootMargin: '0px 0px -12% 0px'});
    [].forEach.call(list.children, function (li) { io.observe(li); });
  }

  /* Our story page: Read more / Read less on the story card */
  function initOsMore() {
    if (document.documentElement._pbOsMore) return;
    document.documentElement._pbOsMore = true;
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-os-more]');
      if (!btn) return;
      var box = document.getElementById(btn.getAttribute('aria-controls'));
      if (!box) return;
      var open = btn.getAttribute('aria-expanded') !== 'true';
      box.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      var label = btn.querySelector('span');
      if (label) label.textContent = open ? (btn.getAttribute('data-less') || 'Read less') : (btn.getAttribute('data-more') || 'Read more');
    });
  }

  /* Name meaning: hand-drawn arrows from the notes to points on the photo */
  function initArrows(svg) {
    var grid = svg.parentNode;
    var photo = grid.querySelector('.mn-photo');
    var notes = [].slice.call(grid.querySelectorAll('[data-mn-target]'));
    if (!photo) return;
    function draw() {
      if (getComputedStyle(svg).display === 'none') return;
      var g = grid.getBoundingClientRect(), ph = photo.getBoundingClientRect(), out = '';
      notes.forEach(function (n, i) {
        var t = n.getAttribute('data-mn-target').split(','), r = n.getBoundingClientRect();
        var sx = r.left - g.left - 10, sy = r.top - g.top + 16;
        var ex = ph.left - g.left + ph.width * (+t[0]), ey = ph.top - g.top + ph.height * (+t[1]);
        var dx = ex - sx, dy = ey - sy, bend = i % 2 ? -1 : 1;
        var c1x = sx + dx * 0.35, c1y = sy - 40 * bend + dy * 0.1, c2x = ex - dx * 0.25, c2y = ey - 30 * bend;
        out += '<path d="M' + sx + ' ' + sy + 'C' + c1x + ' ' + c1y + ' ' + c2x + ' ' + c2y + ' ' + ex + ' ' + ey + '"/>';
        var a = Math.atan2(ey - c2y, ex - c2x), L = 13;
        out += '<path d="M' + (ex - L * Math.cos(a - 0.5)) + ' ' + (ey - L * Math.sin(a - 0.5)) + 'L' + ex + ' ' + ey + 'L' + (ex - L * Math.cos(a + 0.5)) + ' ' + (ey - L * Math.sin(a + 0.5)) + '"/>';
      });
      svg.innerHTML = out;
    }
    draw();
    if (!once(svg, 'pbInit')) return;
    window.addEventListener('resize', draw);
    window.addEventListener('load', draw);
    if (document.fonts) document.fonts.ready.then(draw);
  }

  /* Reels: the centre reel is large and plays; the others shrink and fade
     with their distance. The ring goes round without end: when there are
     few reels, copies fill the ring so a reel never flies across the screen. */
  function initReels(wrap) {
    if (!once(wrap, 'pbInit')) return;
    var stage = wrap.querySelector('[data-rl-stage]');
    var real = [].slice.call(stage.querySelectorAll('[data-rl-card]'));
    var n = real.length;
    if (!n) return;
    var rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var hold = (parseFloat(wrap.getAttribute('data-speed')) || 6) * 1000;
    var copies = n > 1 ? Math.max(0, Math.ceil(9 / n) - 1) : 0;
    for (var c = 0; c < copies; c++) {
      real.forEach(function (card) {
        var d = card.cloneNode(true);
        d.setAttribute('aria-hidden', 'true');
        d.setAttribute('data-rl-copy', '');
        [].slice.call(d.attributes).forEach(function (at) { if (at.name.indexOf('data-shopify') === 0) d.removeAttribute(at.name); });
        d.querySelectorAll('a,button').forEach(function (el) { el.tabIndex = -1; });
        stage.appendChild(d);
      });
    }
    var cards = [].slice.call(stage.querySelectorAll('[data-rl-card]'));
    var m = cards.length, cur = 0, muted = true, held = false, hover = false, until = 0, inView = false, last = [];
    function vid(card) { return card.querySelector('video'); }
    function off(i) { var d = (i - cur + m) % m; if (d > m / 2) d -= m; return d; }
    var overlap = wrap.getAttribute('data-layout') !== 'row';
    var dotsBox = wrap.querySelector('[data-rl-dots]'), dots = [];
    if (dotsBox && n > 1) {
      for (var di = 0; di < n; di++) dots.push(dotsBox.appendChild(document.createElement('i')));
    }
    function layout() {
      var w = cards[0].offsetWidth, gap = parseFloat(getComputedStyle(wrap).getPropertyValue('--g')) || 20;
      var small = innerWidth < 641;
      dots.forEach(function (dot, k) { dot.classList.toggle('is-on', k === cur % n); });
      cards.forEach(function (card, i) {
        var d = off(i), a = Math.abs(d);
        if (overlap) {
          // image 4: three reels, the side ones tucked behind the centre one
          if (last[i] != null && Math.abs(last[i] - d) > 1) { card.style.transition = 'none'; void card.offsetWidth; }
          card.style.setProperty('--x', (d * w * (small ? 0.62 : 0.74)) + 'px');
          card.style.setProperty('--s', d === 0 ? 1 : 0.82);
          card.style.setProperty('--o', a >= 2 ? 0 : 1);
          card.style.setProperty('--z', 10 - a);
          card.classList.toggle('is-side', a === 1);
          if (card.style.transition === 'none') requestAnimationFrame(function () { card.style.transition = ''; });
          last[i] = d;
          playState(card, d === 0);
          return;
        }
        // a reel that changes sides moves without animation (it is hidden then)
        if (last[i] != null && Math.abs(last[i] - d) > 1) { card.style.transition = 'none'; void card.offsetWidth; }
        card.style.setProperty('--x', (d * (w + gap)) + 'px');
        card.style.setProperty('--s', d === 0 ? (small ? 1.04 : 1.08) : 0.86);
        card.style.setProperty('--o', a >= 3 ? 0 : d === 0 ? 1 : a === 1 ? 0.55 : 0.4);
        card.style.setProperty('--z', 10 - a);
        if (card.style.transition === 'none') requestAnimationFrame(function () { card.style.transition = ''; });
        last[i] = d;
        playState(card, d === 0);
      });
    }
    function playState(card, on) {
      card.classList.toggle('is-on', on);
      var v = vid(card);
      if (!v) return;
      if (on) {
        v.muted = muted;
        if (!held && inView && !rm) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      } else if (!v.paused || v.currentTime) {
        v.pause(); v.muted = true;
        try { v.currentTime = 0; } catch (e) {}
      }
      card.classList.toggle('is-paused', !on || v.paused);
    }
    function go(i) { cur = (i % m + m) % m; held = false; layout(); }
    cards.forEach(function (card, i) {
      var v = vid(card);
      if (v) {
        v.addEventListener('play', function () { card.classList.toggle('is-paused', false); });
        v.addEventListener('pause', function () { card.classList.toggle('is-paused', true); });
      }
      card.addEventListener('click', function (e) {
        if (e.target.closest('[data-rl-mute], .rl-tag')) return;
        if (moved) return;
        if (i !== cur) { go(i); return; }
        if (!v) return;
        if (v.paused) { held = false; inView = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else { held = true; v.pause(); }
      });
      var mb = card.querySelector('[data-rl-mute]');
      if (mb) mb.addEventListener('click', function () {
        muted = !muted;
        if (v) { v.muted = muted; if (!muted && v.paused) { held = false; var p = v.play(); if (p && p.catch) p.catch(function () {}); } }
        cards.forEach(function (k) {
          var b = k.querySelector('[data-rl-mute]');
          if (!b) return;
          b.setAttribute('aria-pressed', String(!muted));
          b.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
        });
      });
    });
    wrap.querySelector('[data-rl-prev]').addEventListener('click', function () { until = Date.now() + 8000; go(cur - 1); });
    wrap.querySelector('[data-rl-next]').addEventListener('click', function () { until = Date.now() + 8000; go(cur + 1); });
    // swipe
    var sx = null, sy = 0, moved = false;
    stage.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; moved = false; until = Date.now() + 8000; });
    stage.addEventListener('pointerup', function (e) {
      if (sx == null) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      sx = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { moved = true; go(cur + (dx < 0 ? 1 : -1)); setTimeout(function () { moved = false; }, 50); }
    });
    stage.addEventListener('touchmove', function () {}, {passive: true});
    wrap.addEventListener('mouseenter', function () { hover = true; });
    wrap.addEventListener('mouseleave', function () { hover = false; });
    wrap.addEventListener('focusin', function () { hover = true; });
    wrap.addEventListener('focusout', function () { hover = false; });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { inView = es[0].isIntersecting; layout(); }, {threshold: .4}).observe(stage);
    } else { inView = true; }
    window.addEventListener('resize', layout);
    layout();
    if (!rm && n > 1) setInterval(function () {
      var v = vid(cards[cur]);
      if (!inView || hover || held || Date.now() < until || document.hidden || (v && !v.muted)) return;
      go(cur + 1);
    }, hold);
  }

  /* Product page: gallery, variant pick, price, quantity, free-shipping meter, buy now, sticky bar */
  function initGallery(gal) {
    if (!once(gal, 'pbInit')) return;
    var slides = [].slice.call(gal.querySelectorAll('.pdp-slide'));
    var thumbs = [].slice.call(gal.querySelectorAll('.pdp-gal__thumbs button'));
    var cnt = gal.querySelector('[data-gcount]');
    var i = 0;
    function go(n) {
      if (!slides.length) return;
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
      thumbs.forEach(function (t, k) { t.classList.toggle('is-on', k === i); t.setAttribute('aria-selected', String(k === i)); });
      if (cnt) cnt.textContent = (i + 1) + ' / ' + slides.length;
    }
    gal.pbGo = function (mediaId) {
      slides.forEach(function (s, k) { if (s.getAttribute('data-media-id') === String(mediaId)) go(k); });
    };
    thumbs.forEach(function (t, k) { t.addEventListener('click', function () { go(k); }); });
    var p = gal.querySelector('[data-gprev]'), n = gal.querySelector('[data-gnext]');
    if (p) p.addEventListener('click', function () { go(i - 1); });
    if (n) n.addEventListener('click', function () { go(i + 1); });
    var x0 = null, main = gal.querySelector('.pdp-gal__main');
    main.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    main.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  function initProduct(sec) {
    if (!once(sec, 'pbInit')) return;
    var dataEl = sec.querySelector('[data-pdp-json]');
    var form = sec.querySelector('[data-pdp-form]');
    if (!dataEl || !form) return;
    var data = JSON.parse(dataEl.textContent);
    var $ = function (s) { return sec.querySelector(s); };
    var qty = form.querySelector('[data-qty]');
    var gal = sec.querySelector('[data-gal]');
    var applySticky = function () {};
    function variant() {
      var r = form.querySelector('input[name=id]:checked') || form.querySelector('[name=id]');
      var id = r ? Number(r.value) : 0;
      for (var k = 0; k < data.variants.length; k++) if (data.variants[k].id === id) return data.variants[k];
      return data.variants[0];
    }
    function render(fromChange) {
      var v = variant();
      var q = Math.max(1, Number(qty.value) || 1);
      var fmt = data.money_format;
      var price = $('[data-price]'), mrp = $('[data-mrp]'), save = $('[data-save]');
      if (price) price.textContent = money(v.price, fmt);
      var hasMrp = v.compare_at_price && v.compare_at_price > v.price;
      if (mrp) { mrp.textContent = hasMrp ? money(v.compare_at_price, fmt) : ''; mrp.parentNode.hidden = !hasMrp; }
      if (save) {
        save.hidden = !hasMrp;
        if (hasMrp) save.textContent = 'Save ' + money(v.compare_at_price - v.price, fmt) + ' · ' + Math.round((v.compare_at_price - v.price) / v.compare_at_price * 100) + '% off';
      }
      var unit = $('[data-unit]');
      if (unit) {
        var txt = v.unit_text || (v.grams ? money(Math.round(v.price / v.grams * 100), fmt) + ' / 100 g' : '');
        unit.textContent = txt;
        unit.hidden = !txt;
        var sep = $('[data-unit-sep]');
        if (sep) sep.hidden = !txt;
      }
      var atcPrice = $('[data-atcprice]');
      if (atcPrice) atcPrice.textContent = money(v.price * q, fmt);
      var atc = $('[data-atc]'), lbl = $('[data-atclabel]');
      if (atc) {
        atc.disabled = !v.available;
        if (lbl) lbl.textContent = v.available ? data.labels.add : data.labels.sold_out;
        var sepP = $('[data-atcsep]');
        if (sepP) sepP.hidden = !v.available;
        if (atcPrice) atcPrice.hidden = !v.available;
      }
      if (atc) atc.setAttribute('aria-disabled', String(!v.available));
      sec.classList.toggle('is-soldout', !v.available);
      var now = $('[data-buynow]');
      if (now) now.hidden = !v.available;
      var sAtc = $('[data-stickyatc]');
      var nb = $('[data-pb-notify]');
      if (nb) nb.setAttribute('data-variant', v.id);
      // a sold-out variant turns the sticky bar's button into Notify me
      if (sAtc) { sAtc.disabled = false; sAtc.textContent = v.available ? data.labels.add : data.labels.notify; }
      applySticky();
      var sticky = $('[data-stickyinfo]');
      if (sticky) sticky.textContent = (v.title !== 'Default Title' ? v.title + ' · ' : '') + money(v.price, fmt);
      var bar = $('[data-shipbar]'), msg = $('[data-shipmsg]');
      if (bar && msg && data.free_shipping > 0) {
        var tot = data.cart_total + v.price * q, left = data.free_shipping - tot;
        bar.style.width = Math.min(100, tot / data.free_shipping * 100) + '%';
        msg.innerHTML = left > 0
          ? data.labels.ship_more.replace('[amount]', '<b>' + money(left, fmt) + '</b>')
          : data.labels.ship_done.replace('[free shipping]', '<b>free shipping</b>');
      }
      if (fromChange && v.featured_media_id && gal && gal.pbGo) gal.pbGo(v.featured_media_id);
      if (fromChange) {
        /* Let apps (notify-me, reviews) follow the chosen variant */
        sec.dispatchEvent(new CustomEvent('pb:variant:change', { bubbles: true, detail: { variant: v } }));
      }
      if (fromChange && data.update_url && window.history && history.replaceState) {
        var url = new URL(location.href);
        url.searchParams.set('variant', v.id);
        history.replaceState(history.state, '', url.toString());
      }
    }
    form.addEventListener('change', function (e) { if (e.target.name === 'id') render(true); });
    qty.addEventListener('input', function () { render(false); });
    var minus = form.querySelector('[data-qminus]'), plus = form.querySelector('[data-qplus]');
    if (minus) minus.addEventListener('click', function () { qty.value = Math.max(1, (Number(qty.value) || 1) - 1); render(false); });
    if (plus) plus.addEventListener('click', function () { qty.value = Math.min(Number(qty.max) || 99, (Number(qty.value) || 1) + 1); render(false); });

    /* Buy it now: add the selected variant, then go straight to checkout */
    var now = $('[data-buynow]');
    if (now) now.addEventListener('click', function () {
      now.disabled = true;
      var fd = new FormData(form);
      fetch(root() + 'cart/add.js', { method: 'POST', headers: { Accept: 'application/json' }, body: fd })
        .then(function (r) { if (!r.ok) throw new Error(); location.href = root() + 'checkout'; })
        .catch(function () { now.disabled = false; form.submit(); });
    });

    /* Free-shipping meter follows the cart when other items are added */
    document.addEventListener('pb:cart:updated', function (e) {
      if (e.detail && typeof e.detail.total_price === 'number') { data.cart_total = e.detail.total_price; render(false); }
    });

    /* Sticky add-to-cart bar on small screens */
    var bar = $('[data-sticky]'), atc = $('[data-atc]'), soldWrap = $('.pdp-notify-wrap');
    if (bar && atc && 'IntersectionObserver' in window) {
      // the bar shows once the visible buy control (Add to cart, or Notify me when sold out) has scrolled past the top
      var passed = new Map();
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { passed.set(e.target, !e.isIntersecting && e.boundingClientRect.top < 0); });
        applySticky();
      });
      applySticky = function () {
        var on = !!passed.get(sec.classList.contains('is-soldout') && soldWrap ? soldWrap : atc);
        bar.classList.toggle('is-on', on);
        bar.setAttribute('aria-hidden', String(!on));
      };
      io.observe(atc);
      if (soldWrap) io.observe(soldWrap);
      var sbtn = bar.querySelector('[data-stickyatc]');
      if (sbtn) sbtn.addEventListener('click', function () {
        var nb = $('[data-pb-notify]');
        if (sec.classList.contains('is-soldout') && nb) nb.click(); else atc.click();
      });
    }
    render(false);
  }

  /* Product recommendations: fetched with the section rendering API */
  function initRecs(el) {
    if (!once(el, 'pbInit')) return;
    var url = el.getAttribute('data-url');
    if (!url) return;
    fetch(url).then(function (r) { return r.text(); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var fresh = doc.querySelector('[data-pb-recs]');
      if (fresh && fresh.querySelector('.pb-card')) {
        el.innerHTML = fresh.innerHTML;
        var sec = el.closest('section');
        if (sec) sec.hidden = false;
      }
    }).catch(function () {});
  }

  /* Tree banner: product spots. Hover (or tap on touch screens) opens the card;
     a second tap on the jar goes to the product. */
  function initTree(el) {
    if (!once(el, 'pbInit')) return;
    var spots = [].slice.call(el.querySelectorAll('[data-pb-spot]'));
    var touch = matchMedia('(hover: none)');
    function place(spot) {
      var mobile = matchMedia('(max-width: 760px)').matches;
      var side = spot.getAttribute(mobile ? 'data-mside' : 'data-side') || 'right';
      spot.setAttribute('data-now', side);
      var pop = spot.querySelector('.pb-spot__pop');
      if (!pop) return;
      var r = pop.getBoundingClientRect(), vw = document.documentElement.clientWidth;
      if (side === 'right' && r.right > vw - 8) spot.setAttribute('data-now', 'left');
      else if (side === 'left' && r.left < 8) spot.setAttribute('data-now', 'right');
    }
    function closeAll(except) {
      spots.forEach(function (s) { if (s !== except) s.classList.remove('is-open'); });
    }
    spots.forEach(function (spot) {
      place(spot);
      spot.addEventListener('mouseenter', function () { place(spot); });
      spot.addEventListener('focusin', function () { place(spot); });
      var hit = spot.querySelector('[data-spot-hit]');
      if (hit) hit.addEventListener('click', function (e) {
        if (!touch.matches || spot.classList.contains('is-open')) return;
        e.preventDefault();
        closeAll(spot);
        spot.classList.add('is-open');
        place(spot);
      });
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('[data-pb-spot]')) closeAll();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(); });
    document.addEventListener('pb:cart:added', function () { closeAll(); });
    window.addEventListener('resize', function () { spots.forEach(place); });
    document.addEventListener('shopify:block:select', function (e) {
      var s = e.target.closest && e.target.closest('[data-pb-spot]');
      if (s && el.contains(s)) { closeAll(s); s.classList.add('is-open'); place(s); }
    });
    document.addEventListener('shopify:block:deselect', function () { closeAll(); });
  }

  /* Reviews (pb-testimonials): scattered stack -> row -> endless glide on
     desktop; on phones a swipe row that moves on by itself and loops. */
  function initReviews(root) {
    if (root._pbInit) return; root._pbInit = true;
    var view = root.querySelector('.pb-rvs'), deck = root.querySelector('[data-rvs-deck]');
    var real = [].slice.call(deck.children), n = real.length;
    if (!n) return;
    var hold = (parseFloat(root.getAttribute('data-speed')) || 3) * 1000;
    // Copies (hidden from screen readers) let the row loop without a gap.
    var sets = n < 3 ? 2 : 1;
    if (n * (sets + 1) < 6) sets = Math.ceil(6 / n) - 1;
    for (var s = 1; s <= sets; s++) {
      real.forEach(function (c, k) {
        var d = c.cloneNode(true);
        d.setAttribute('data-clone', String(s));
        d.setAttribute('aria-hidden', 'true');
        [].slice.call(d.attributes).forEach(function (a) { if (a.name.indexOf('data-shopify') === 0) d.removeAttribute(a.name); });
        d.style.setProperty('--i', n * s + k);
        deck.appendChild(d);
      });
    }
    var cards = [].slice.call(deck.children);
    var phone = matchMedia('(max-width: 760px)'), still = matchMedia('(prefers-reduced-motion: reduce)');
    var xs = [], step = 0, raf = 0, paused = false, running = false, seen = false, visible = false, startT;
    function measure() {
      var r0 = cards[0].getBoundingClientRect(), r1 = cards[1].getBoundingClientRect(), d = deck.getBoundingClientRect();
      step = r1.left - r0.left;
      xs = cards.map(function (c) { return c.getBoundingClientRect().left - d.left; });
    }
    function paint(off) { cards.forEach(function (c, k) { c.style.transform = 'translate(' + (xs[k] - (off || 0)) + 'px,-50%)'; }); }
    /* Continuous, even motion (no stop-start): the row drifts left at a
       steady speed of one card per "hold" seconds, slows to a stop on hover
       and picks up again gently. A card that leaves on the left joins the
       right end, so it never runs out. */
    var t0 = 0, vel = 0;
    function tick(t) {
      raf = requestAnimationFrame(tick);
      var dt = t0 ? Math.min(64, t - t0) : 16; t0 = t;
      var target = (paused || !visible || document.hidden) ? 0 : step / hold;
      vel += (target - vel) * Math.min(1, dt / 350);
      if (vel < 0.0005 && target === 0) return;
      var cw = cards[0].offsetWidth, k, d = vel * dt;
      for (k = 0; k < xs.length; k++) xs[k] -= d;
      for (k = 0; k < xs.length; k++) { if (xs[k] < -cw - 4) xs[k] = Math.max.apply(null, xs) + step; }
      paint(0);
    }
    function run() {
      if (running || phone.matches || still.matches || n < 2) return;
      running = true; measure();
      cards.forEach(function (c) { c.style.transition = 'translate .3s ease,box-shadow .3s ease'; });
      paint(0); raf = requestAnimationFrame(tick);
    }
    function stop() {
      running = false; cancelAnimationFrame(raf); clearTimeout(startT);
      cards.forEach(function (c) { c.style.transform = ''; c.style.transition = ''; });
    }
    function spread() {
      if (seen) return; seen = true; root.classList.add('is-row');
      startT = setTimeout(run, 800 + cards.length * 45 + 200);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { visible = e.isIntersecting; if (e.isIntersecting && e.intersectionRatio >= .4) spread(); });
      }, {threshold: [0, .4]}).observe(view);
    } else { visible = true; spread(); }
    if (window.Shopify && Shopify.designMode) spread();
    view.addEventListener('mouseenter', function () { paused = true; });
    view.addEventListener('mouseleave', function () { paused = false; });
    view.addEventListener('focusin', function () { paused = true; });
    view.addEventListener('focusout', function () { paused = false; });
    var touchT;
    view.addEventListener('touchstart', function () { paused = true; clearTimeout(touchT); }, {passive: true});
    view.addEventListener('touchend', function () { touchT = setTimeout(function () { paused = false; }, 2500); }, {passive: true});
    window.addEventListener('resize', function () {
      if (!running) return;
      var g = cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
      var order = xs.map(function (x, k) { return k; }).sort(function (a, b) { return xs[a] - xs[b]; }), x = xs[order[0]];
      step = cards[0].offsetWidth + (parseFloat(getComputedStyle(root).getPropertyValue('--gap')) || 24);
      order.forEach(function (k, j) { xs[k] = x + j * step; }); paint(0);
    });
    function onMode() { if (phone.matches || still.matches) stop(); else if (seen) run(); }
    if (phone.addEventListener) phone.addEventListener('change', onMode);
    if (still.addEventListener) still.addEventListener('change', onMode);
    /* Phones: move one card at a time; after the last real card the copies
       follow, and the row quietly jumps back to the same spot in the first
       set, so it never runs out. */
    function setWidth() { var a = cards[0], b = cards[n]; return b ? b.offsetLeft - a.offsetLeft : 0; }
    function wrap() { var w = setWidth(); if (w && view.scrollLeft >= w - 2) view.scrollLeft -= w; }
    var wrapT;
    view.addEventListener('scroll', function () { if (!phone.matches) return; clearTimeout(wrapT); wrapT = setTimeout(wrap, 140); }, {passive: true});
    // phones: the swipe row drifts the same way; a touch hands it back to the finger
    var acc = 0, last = 0;
    function drift(t) {
      requestAnimationFrame(drift);
      var dt = last ? Math.min(64, t - last) : 16; last = t;
      if (!phone.matches || still.matches || paused || !visible || document.hidden || n < 2) { view.classList.remove('is-drifting'); return; }
      view.classList.add('is-drifting');
      var g = cards[1].offsetLeft - cards[0].offsetLeft;
      acc += g / hold * dt;
      var whole = Math.floor(acc);
      if (whole >= 1) { acc -= whole; view.scrollLeft += whole; wrap(); }
    }
    requestAnimationFrame(drift);
  }


  /* Notify me (every sold-out product): opens the Stoq back-in-stock pop-up for that
     variant. Stoq's script puts window._RestockRocket on the page (its docs also mention
     window.RestockRocket, so both are tried). It can arrive a moment after the page, so the
     button waits up to 1.5 s for it. If Stoq is not on this page type at all, a card opens the
     product page (with the size chosen and ?pb_notify=1), where the pop-up opens by itself. */
  function stoqApi() {
    var api = window._RestockRocket || window.RestockRocket;
    return api && typeof api.openModal === 'function' ? api : null;
  }
  function openStoq(btn) {
    var api = stoqApi();
    if (!api) return false;
    var id = Number(btn.getAttribute('data-variant'));
    try {
      api.openModal({ id: Number(btn.getAttribute('data-product-id')), handle: btn.getAttribute('data-handle'), variants: [{ id: id, available: false }] }, id);
      return true;
    } catch (err) {
      if (window.console) console.warn('[Notify me] Stoq could not open its pop-up:', err);
      return false;
    }
  }
  function whenStoq(btn, ms, done, fail) {
    var waited = 0;
    btn.setAttribute('aria-busy', 'true');
    (function poll() {
      if (openStoq(btn)) { document.documentElement.classList.add('pb-stoq-api'); btn.removeAttribute('aria-busy'); if (done) done(); return; }
      if ((waited += 150) > ms) { btn.removeAttribute('aria-busy'); if (fail) fail(); return; }
      setTimeout(poll, 150);
    })();
  }
  function initNotify() {
    if (document.documentElement._pbNotify) return;
    document.documentElement._pbNotify = true;
    // tell the styles when Stoq's pop-up can be reached (it may take a few seconds to arrive)
    var looked = 0;
    (function look() {
      if (stoqApi()) { document.documentElement.classList.add('pb-stoq-api'); return; }
      if (++looked < 40) setTimeout(look, 300);
    })();
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-pb-notify]');
      if (!btn) return;
      e.preventDefault();
      if (btn.getAttribute('aria-busy') === 'true') return;
      whenStoq(btn, 1500, null, function () {
        if (window.console) console.warn('[Notify me] Stoq is not available on this page (window._RestockRocket is missing). In the Stoq app, turn on its Collection / Home / Search page options.');
        var url = btn.getAttribute('data-url');
        if (!url || btn.closest('[data-pdp]')) return;
        location.href = url + (url.indexOf('?') > -1 ? '&' : '?') + 'variant=' + encodeURIComponent(btn.getAttribute('data-variant')) + '&pb_notify=1';
      });
    });
    // arrived from a card where Stoq was missing: open the pop-up here without another click
    var params = new URLSearchParams(location.search);
    var own = document.querySelector('[data-pdp] [data-pb-notify]');
    if (params.get('pb_notify') === '1' && own) {
      params.delete('pb_notify');
      var rest = params.toString();
      if (history.replaceState) history.replaceState(history.state, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
      whenStoq(own, 6000);
    }
  }

  /* Headings: keep each sentence or clause ("." or "," ends one) together,
     so a heading only breaks to a new line after "." or "," and only when
     the next part does not fit on the line. A part longer than a line still
     wraps inside itself. */
  function chunkHeading(h) {
    if (h._pbChunk) return; h._pbChunk = true;
    [].slice.call(h.childNodes).forEach(function (node) {
      if (node.nodeType !== 3 || !/[.,;:!?]\s+\S/.test(node.nodeValue)) return;
      var parts = node.nodeValue.split(/([.,;:!?]\s+)/), frag = document.createDocumentFragment(), cur = '';
      for (var i = 0; i < parts.length; i++) {
        if (i % 2 === 0) { cur += parts[i]; continue; }
        cur += parts[i].replace(/\s+$/, '');
        var sp = document.createElement('span'); sp.className = 'pb-chunk'; sp.textContent = cur;
        frag.appendChild(sp); frag.appendChild(document.createTextNode(' ')); cur = '';
      }
      if (cur) { var last = document.createElement('span'); last.className = 'pb-chunk'; last.textContent = cur; frag.appendChild(last); }
      h.replaceChild(frag, node);
    });
  }

  /* Product cards (every card in the store): variant buttons. Picking one
     updates the card's price, compare-at price, image and the variant that
     Add to cart / Notify me use. Markup: snippets/pb-variant-pills.liquid. */
  function initCardVariants() {
    if (document.documentElement._pbCardVariants) return;
    document.documentElement._pbCardVariants = true;
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-pb-variant]');
      if (!btn || btn.disabled) return;
      var card = btn.closest('[data-pb-card]');
      if (!card) return;
      e.preventDefault();
      var id = btn.getAttribute('data-id');
      card.querySelectorAll('[data-pb-variant]').forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-checked', String(on));
      });
      card.querySelectorAll('input[name="id"]').forEach(function (i) { i.value = id; });
      card.querySelectorAll('[data-variant-id]').forEach(function (b) { b.setAttribute('data-variant-id', id); });
      card.querySelectorAll('[data-variant]').forEach(function (b) { b.setAttribute('data-variant', id); });
      var price = card.querySelector('[data-pb-price]');
      if (price) price.textContent = btn.getAttribute('data-price');
      var cmp = card.querySelector('[data-pb-compare]'), c = btn.getAttribute('data-compare');
      if (cmp) { cmp.textContent = c || ''; cmp.hidden = !c; }
      var src = btn.getAttribute('data-image'), img = card.querySelector('[data-pb-card-img]');
      if (src && img) {
        if (!img.hasAttribute('data-pb-src0')) img.setAttribute('data-pb-src0', img.currentSrc || img.src);
        img.removeAttribute('srcset'); img.src = src;
      }
      card.dispatchEvent(new CustomEvent('pb:card:variant', {bubbles: true, detail: {id: id}}));
    });
  }

  function boot() {
    document.querySelectorAll('[data-pb-slider]').forEach(initSlider);
    document.querySelectorAll('[data-pb-cs]').forEach(initCombo);
    document.querySelectorAll('[data-fd-reel]').forEach(initFounders);
    document.querySelectorAll('[data-mn-arrows]').forEach(initArrows);
    document.querySelectorAll('[data-rl]').forEach(initReels);
    document.querySelectorAll('[data-gal]').forEach(initGallery);
    document.querySelectorAll('[data-pdp]').forEach(initProduct);
    document.querySelectorAll('[data-pb-recs]').forEach(initRecs);
    document.querySelectorAll('[data-pb-tree]').forEach(initTree);
    document.querySelectorAll('[data-pb-rvs]').forEach(initReviews);
    document.querySelectorAll('[data-pcol]').forEach(initCollection);
    initCardVariants();
    initNotify();
    initOsMore();
    document.querySelectorAll('.os-jr__list').forEach(initJourney);
    document.querySelectorAll('.pb-hero h1, .pb .pb-h2, .pb .pb-head h2, .pb .mn-card h2').forEach(chunkHeading);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  document.addEventListener('shopify:section:load', boot);
})();
