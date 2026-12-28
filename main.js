/* محمد ياسر — gallery */
(function () {
  'use strict';

  var featuredTrack = document.getElementById('featured-track');
  var sectionsWrap = document.getElementById('sections');
  var lightbox = document.getElementById('lightbox');
  var lbImg = document.getElementById('lb-img');
  var lbCap = document.getElementById('lb-cap');
  var progress = document.getElementById('progress');

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* a card: <figure class="card reveal"> img + caption */
  function makeCard(item, opts) {
    opts = opts || {};
    var fig = el('figure', 'card reveal');
    var media = el('div', 'card-media');
    media.setAttribute('data-ph', 'قريباً');

    var img = new Image();
    img.alt = item.title ? (item.title + (item.meta ? ' — ' + item.meta : '')) : 'تصميم';
    img.loading = opts.lazy ? 'lazy' : 'eager';
    img.decoding = 'async';
    img.addEventListener('error', function () {
      fig.classList.add('is-empty');
      if (img.parentNode) img.parentNode.removeChild(img);
    });
    img.src = item.src;
    media.appendChild(img);

    fig.appendChild(media);
    if (!opts.bare) {
      var cap = el('figcaption');
      cap.appendChild(el('span', 'card-title', item.title || ''));
      if (item.meta) cap.appendChild(el('span', 'card-meta', item.meta));
      fig.appendChild(cap);
    }

    fig.addEventListener('click', function () {
      if (fig.classList.contains('is-empty')) return;
      openLightbox(item);
    });
    return fig;
  }

  function openLightbox(item) {
    lbImg.src = item.src;
    lbImg.alt = item.title || 'تصميم';
    lbCap.textContent = [item.title, item.meta].filter(Boolean).join(' — ');
    lightbox.hidden = false;
    requestAnimationFrame(function () { lightbox.classList.add('open'); });
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.remove('open');
    document.body.style.overflow = '';
    setTimeout(function () { lightbox.hidden = true; lbImg.src = ''; }, 260);
  }

  document.getElementById('lb-close').addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox || e.target.classList.contains('lb-figure')) closeLightbox();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !lightbox.hidden) closeLightbox();
  });

  /* reveal on scroll */
  var io = 'IntersectionObserver' in window
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('in');
            io.unobserve(en.target);
          }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 })
    : null;

  function watchReveals(root) {
    var nodes = (root || document).querySelectorAll('.reveal:not(.in)');
    if (!io) { Array.prototype.forEach.call(nodes, function (n) { n.classList.add('in'); }); return; }
    Array.prototype.forEach.call(nodes, function (n, i) {
      n.style.transitionDelay = Math.min(i % 4, 3) * 70 + 'ms';
      io.observe(n);
    });
  }

  /* scroll progress */
  function onScroll() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    var p = max > 0 ? (h.scrollTop || document.body.scrollTop) / max : 0;
    progress.style.width = (p * 100).toFixed(2) + '%';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* data */
  fetch('designs.json', { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(render)
    .catch(function () { render({ sections: [] }); });

  /* ——— filter chips (نماذج تصميم) ——— */
  var AR_D = ['\u0660','\u0661','\u0662','\u0663','\u0664','\u0665','\u0666','\u0667','\u0668','\u0669'];
  function arNum(n) {
    return String(n).replace(/[0-9]/g, function (d) { return AR_D[+d]; });
  }

  function buildFilter(sec, grid, items, countEl, allCountTxt) {
    var order = [], counts = {}, i, g;
    for (i = 0; i < items.length; i++) {
      g = items[i].group;
      if (!g) continue;
      if (counts[g] == null) { counts[g] = 0; order.push(g); }
      counts[g]++;
    }
    if (order.length < 2) return;

    var figs = Array.prototype.slice.call(grid.children);
    var bar = el('div', 'filter-bar');
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'فلترة النماذج');

    function chip(label, value, count, on) {
      var b = el('button', 'chip');
      b.type = 'button';
      b.setAttribute('data-filter', value);
      b.appendChild(el('span', 'chip-t', label));
      b.appendChild(el('span', 'chip-n', arNum(count)));
      if (on) { b.className += ' is-on'; b.setAttribute('aria-pressed', 'true'); }
      b.addEventListener('click', function () { apply(value, b); });
      return b;
    }

    function apply(value, activeBtn) {
      var kids = bar.children, shown = 0;
      for (var k = 0; k < kids.length; k++) {
        var on = kids[k] === activeBtn;
        kids[k].classList.toggle('is-on', on);
        kids[k].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      for (var j = 0; j < items.length; j++) {
        var fig = figs[j];
        if (!fig) continue;
        var ok = value === '*' || items[j].group === value;
        fig.classList.toggle('is-hidden', !ok);
        if (ok) { shown++; fig.classList.add('in'); }
      }
      if (countEl) countEl.textContent = value === '*' ? allCountTxt : (arNum(shown) + ' نموذج');
    }

    bar.appendChild(chip('الكل', '*', items.length, true));
    order.forEach(function (key) { bar.appendChild(chip(key, key, counts[key], false)); });
    sec.insertBefore(bar, grid);
  }

  function render(data) {
    var bySrc = {};
    (data.sections || []).forEach(function (s) {
      (s.items || []).forEach(function (it) { bySrc[it.src] = it; });
    });

    /* featured strip */
    var feat = (data.featured || []).map(function (f) {
      return typeof f === 'string' ? bySrc[f] || { src: f, title: '' } : f;
    }).filter(Boolean);
    feat.forEach(function (item) { featuredTrack.appendChild(makeCard(item, { eager: true })); });
    if (!feat.length) document.getElementById('showcase').style.display = 'none';

    /* sections */
    (data.sections || []).forEach(function (sec) {
      var s = el('section', 'work-section');
      s.id = sec.id;

      var countEl = null;
      var head = el('div', 'sec-head');
      var top = el('div', 'sec-top');
      top.appendChild(el('h2', 'sec-title', sec.title));
      if (sec.count !== false) {
        var n = (sec.items || []).length;
        var countTxt = sec.countText || (n ? n + ' أعمال' : '');
        countEl = el('span', 'sec-count', countTxt);
        top.appendChild(countEl);
      }
      head.appendChild(top);
      if (sec.desc) head.appendChild(el('p', 'sec-desc', sec.desc));
      s.appendChild(head);

      var grid = el('div', 'grid');
      var items = sec.items || [];
      if (sec.layout === 'gallery') grid.classList.add('is-gallery');
      if (items.length === 1) {
        grid.classList.add('is-solo');
        grid.appendChild(makeCard(items[0], { bare: true }));
        var panel = el('div', 'solo-panel');
        panel.appendChild(el('span', 'solo-kicker', 'هوية'));
        panel.appendChild(el('h3', 'solo-title', items[0].title || ''));
        if (items[0].meta) panel.appendChild(el('p', 'solo-meta', items[0].meta));
        grid.appendChild(panel);
      } else {
        var cardOpts = sec.layout === 'gallery' ? { lazy: true } : {};
        items.forEach(function (item) { grid.appendChild(makeCard(item, cardOpts)); });
      }
      s.appendChild(grid);

      if (sec.layout === 'gallery' && items.length > 1) {
        buildFilter(s, grid, items, countEl, sec.countText || (items.length + ' أعمال'));
      }

      sectionsWrap.appendChild(s);
    });

    watchReveals(document);
    onScroll();
    if (location.hash) {
      var target = document.querySelector(location.hash);
      if (target) {
        setTimeout(function () {
          var root = document.documentElement;
          var prev = root.style.scrollBehavior;
          root.style.scrollBehavior = 'auto';
          var y = target.getBoundingClientRect().top + window.pageYOffset - 74;
          window.scrollTo(0, y);
          root.style.scrollBehavior = prev;
        }, 80);
      }
    }
  }

  /* screenshots / no-JS-observer fallback: ?reveal=all shows everything */
  if (/[?&]reveal=all/.test(location.search)) document.documentElement.classList.add('no-reveal');

  watchReveals(document);
})();
