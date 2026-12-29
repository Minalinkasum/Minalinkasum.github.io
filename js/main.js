(function () {
  'use strict';

  var cfg = window.KASUMILAND_CONFIG || {};

  /* ==================== 1. 昼夜色彩模式切换（零卡顿双图层预热） ==================== */
  var bgLayerDay = document.getElementById('bg-layer-day');
  var bgLayerNight = document.getElementById('bg-layer-night');

  function getTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function preloadOppositeBg() {
    var dark = getTheme() === 'dark';
    var targetSrc = dark ? '/img/odaiba-day.jpg' : '/img/odaiba-night.jpg';
    var targetLayer = dark ? bgLayerDay : bgLayerNight;
    if (!targetLayer || targetLayer.classList.contains('is-ready')) return;
    var img = new Image();
    img.decoding = 'async';
    function markReady() {
      targetLayer.classList.add('is-ready');
    }
    img.onload = function () {
      if (img.decode) {
        img.decode().then(markReady, markReady);
      } else {
        markReady();
      }
    };
    img.src = targetSrc;
  }

  function setTheme(next) {
    document.documentElement.setAttribute('data-theme', next);
    if (next === 'dark' && bgLayerNight) bgLayerNight.classList.add('is-ready');
    if (next === 'light' && bgLayerDay) bgLayerDay.classList.add('is-ready');
    try {
      localStorage.setItem('kasumiland-theme', next);
    } catch (e) {}
    syncAmbientMode(next);
  }

  function toggleTheme() {
    var next = getTheme() === 'dark' ? 'light' : 'dark';
    setTheme(next);
    showL2dMessage(
      next === 'dark'
        ? '已切换至「冬夜初雪」模式——Snow Halation 暖橙夜色亮起。'
        : '已切换至「台场晴空」模式——晴风花瓣与海景一起展开♪'
    );
  }

  var themeToggleBtn = document.getElementById('theme-toggle');
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', toggleTheme);
  }

  // 空闲时静默预加载另一昼夜形态的背景图，确保点击切换瞬间完成无白屏无卡顿
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(preloadOppositeBg, { timeout: 2000 });
  } else {
    setTimeout(preloadOppositeBg, 1000);
  }

  /* ==================== 2. 移动端导航抽屉 ==================== */
  var navToggle = document.getElementById('nav-toggle');
  var siteNav = document.getElementById('site-nav');
  if (navToggle && siteNav) {
    navToggle.addEventListener('click', function () {
      var open = siteNav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* ==================== 3. 昼夜双态轻氛围 Canvas（日间晴风花瓣 / 夜间冬夜初雪） ==================== */
  var ambientCanvas = document.getElementById('snow-canvas');
  var ambientCtx = ambientCanvas ? ambientCanvas.getContext('2d') : null;
  var ambientRaf = null;
  var ambientMode = getTheme();
  var ambientParticles = [];
  var ambientLastTs = 0;
  var ambientW = 0;
  var ambientH = 0;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var petalPalette = [
    'rgba(241, 170, 188, ',  // 蔷薇浅粉
    'rgba(248, 204, 214, ',  // 樱粉微光
    'rgba(235, 198, 112, ',  // 中须霞柔金
    'rgba(252, 232, 236, '   // 晴空淡白粉
  ];

  function resizeAmbientCanvas() {
    if (!ambientCanvas) return;
    ambientW = window.innerWidth;
    ambientH = window.innerHeight;
    if (ambientCanvas.width !== ambientW) ambientCanvas.width = ambientW;
    if (ambientCanvas.height !== ambientH) ambientCanvas.height = ambientH;
  }

  function buildAmbientParticles(mode) {
    var w = ambientW || window.innerWidth;
    var h = ambientH || window.innerHeight;
    ambientParticles = [];
    var i;
    if (mode === 'dark') {
      var snowCount = Math.min(44, Math.max(22, Math.floor(w / 34)));
      for (i = 0; i < snowCount; i++) {
        ambientParticles.push({
          kind: 'snow',
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.random() * 2.2 + 1.1,
          vy: Math.random() * 0.58 + 0.28,
          vx: (Math.random() - 0.5) * 0.34,
          phase: Math.random() * Math.PI * 2,
          alpha: Math.random() * 0.42 + 0.36
        });
      }
    } else {
      // 日间：台场海风中的轻盈蔷薇花瓣 + 少量晴空暖光浮尘
      var petalCount = Math.min(24, Math.max(12, Math.floor(w / 62)));
      for (i = 0; i < petalCount; i++) {
        ambientParticles.push({
          kind: 'petal',
          x: Math.random() * w,
          y: Math.random() * h,
          size: Math.random() * 4.2 + 4.4,
          vx: Math.random() * 0.48 + 0.32,
          vy: Math.random() * 0.42 + 0.26,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.028,
          tilt: Math.random() * Math.PI * 2,
          vtilt: Math.random() * 0.032 + 0.016,
          color: petalPalette[i % petalPalette.length],
          alpha: Math.random() * 0.26 + 0.34
        });
      }
      var moteCount = Math.min(10, Math.max(6, Math.floor(w / 160)));
      for (i = 0; i < moteCount; i++) {
        ambientParticles.push({
          kind: 'mote',
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.random() * 2.6 + 1.6,
          vx: Math.random() * 0.16 + 0.06,
          vy: -(Math.random() * 0.14 + 0.05),
          phase: Math.random() * Math.PI * 2,
          alpha: Math.random() * 0.18 + 0.16
        });
      }
    }
  }

  function drawAmbientFrame(ts) {
    if (document.hidden || reduceMotion || !ambientCtx) {
      ambientRaf = null;
      return;
    }
    // 约 40fps 轻节流，视觉流畅同时大幅降低低配设备 CPU 占用
    if (ambientLastTs && ts - ambientLastTs < 24) {
      ambientRaf = requestAnimationFrame(drawAmbientFrame);
      return;
    }
    var dt = ambientLastTs ? Math.min(2.2, (ts - ambientLastTs) / 16.67) : 1;
    ambientLastTs = ts;

    var w = ambientW;
    var h = ambientH;
    var ctx = ambientCtx;
    ctx.clearRect(0, 0, w, h);

    for (var i = 0; i < ambientParticles.length; i++) {
      var p = ambientParticles[i];
      if (p.kind === 'snow') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 245, 228, ' + p.alpha + ')';
        ctx.fill();
        p.y += p.vy * dt;
        p.x += (p.vx + Math.sin(p.y * 0.01 + p.phase) * 0.18) * dt;
        if (p.y > h + 6) { p.y = -6; p.x = Math.random() * w; }
        if (p.x > w + 6) p.x = -6;
        if (p.x < -6) p.x = w + 6;
      } else if (p.kind === 'petal') {
        p.rot += p.vrot * dt;
        p.tilt += p.vtilt * dt;
        var scaleY = 0.42 + Math.abs(Math.cos(p.tilt)) * 0.58;
        var s = p.size;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, scaleY);
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.7);
        ctx.bezierCurveTo(s * 0.75, -s * 0.45, s * 0.7, s * 0.55, 0, s * 0.75);
        ctx.bezierCurveTo(-s * 0.7, s * 0.55, -s * 0.75, -s * 0.45, 0, -s * 0.7);
        ctx.fillStyle = p.color + p.alpha + ')';
        ctx.fill();
        ctx.restore();

        p.x += (p.vx + Math.sin(p.tilt) * 0.24) * dt;
        p.y += p.vy * dt;
        if (p.y > h + 14 || p.x > w + 14) {
          if (Math.random() < 0.65) {
            p.x = Math.random() * w * 0.85;
            p.y = -12;
          } else {
            p.x = -12;
            p.y = Math.random() * h * 0.7;
          }
        }
      } else {
        // 晴空柔和暖金微光粒子
        p.phase += 0.025 * dt;
        var pulse = p.alpha * (0.62 + 0.38 * Math.sin(p.phase));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(244, 212, 128, ' + pulse.toFixed(3) + ')';
        ctx.fill();
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y < -8) { p.y = h + 8; p.x = Math.random() * w; }
        if (p.x > w + 8) p.x = -8;
      }
    }

    ambientRaf = requestAnimationFrame(drawAmbientFrame);
  }

  function startAmbient() {
    if (reduceMotion || !ambientCanvas || !ambientCtx || ambientRaf) return;
    resizeAmbientCanvas();
    if (!ambientParticles.length) buildAmbientParticles(ambientMode);
    ambientLastTs = 0;
    ambientRaf = requestAnimationFrame(drawAmbientFrame);
  }

  function syncAmbientMode(mode) {
    ambientMode = mode;
    if (reduceMotion || !ambientCanvas || !ambientCtx) return;
    resizeAmbientCanvas();
    buildAmbientParticles(mode);
    if (!ambientRaf && !document.hidden) {
      ambientLastTs = 0;
      ambientRaf = requestAnimationFrame(drawAmbientFrame);
    }
  }

  var resizeDebounce = null;
  window.addEventListener('resize', function () {
    if (resizeDebounce) clearTimeout(resizeDebounce);
    resizeDebounce = setTimeout(function () {
      resizeAmbientCanvas();
      buildAmbientParticles(ambientMode);
    }, 180);
  }, { passive: true });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (ambientRaf) {
        cancelAnimationFrame(ambientRaf);
        ambientRaf = null;
      }
    } else if (!reduceMotion) {
      startAmbient();
    }
  });

  if (!reduceMotion && ambientCanvas) {
    startAmbient();
  }

  /* ==================== 4. 阅读进度条 & 回到顶部 ==================== */
  var progressBar = document.getElementById('reading-progress');
  var backToTop = document.getElementById('back-to-top');

  function onScroll() {
    var scrollTop = window.scrollY || document.documentElement.scrollTop;
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar && docHeight > 0) {
      var pct = Math.min(100, Math.max(0, (scrollTop / docHeight) * 100));
      progressBar.style.width = pct + '%';
    }
    if (backToTop) {
      if (scrollTop > 320) {
        backToTop.classList.add('is-visible');
      } else {
        backToTop.classList.remove('is-visible');
      }
    }
    highlightActiveToc();
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  if (backToTop) {
    backToTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ==================== 5. TOC 折叠与滚动高亮 ==================== */
  var tocCollapseBtn = document.getElementById('toc-collapse-btn');
  var tocBody = document.getElementById('toc-body');
  if (tocCollapseBtn && tocBody) {
    tocCollapseBtn.addEventListener('click', function () {
      var collapsed = tocBody.classList.toggle('is-collapsed');
      tocCollapseBtn.textContent = collapsed ? '展开' : '收起';
    });
  }

  var tocLinks = tocBody ? Array.prototype.slice.call(tocBody.querySelectorAll('a')) : [];
  var headingEls = tocLinks
    .map(function (a) {
      var id = decodeURIComponent((a.getAttribute('href') || '').replace(/^#/, ''));
      return id ? document.getElementById(id) : null;
    });

  function highlightActiveToc() {
    if (!tocLinks.length) return;
    var activeIdx = 0;
    for (var i = 0; i < headingEls.length; i++) {
      var el = headingEls[i];
      if (el && el.getBoundingClientRect().top <= 120) {
        activeIdx = i;
      }
    }
    for (var j = 0; j < tocLinks.length; j++) {
      if (j === activeIdx) {
        tocLinks[j].classList.add('is-active');
      } else {
        tocLinks[j].classList.remove('is-active');
      }
    }
  }
  highlightActiveToc();

  /* ==================== 6. 站内搜索弹窗 (search.xml) ==================== */
  var searchModal = document.getElementById('search-modal');
  var searchTrigger = document.getElementById('search-trigger');
  var searchBackdrop = document.getElementById('search-backdrop');
  var searchClose = document.getElementById('search-close');
  var searchInput = document.getElementById('search-input');
  var searchResults = document.getElementById('search-results');
  var searchCache = null;

  function loadSearchData() {
    if (searchCache) return Promise.resolve(searchCache);
    var path = cfg.searchPath || '/search.xml';
    return fetch(path)
      .then(function (res) { return res.text(); })
      .then(function (str) {
        var parser = new DOMParser();
        var xml = parser.parseFromString(str, 'text/xml');
        var entries = xml.querySelectorAll('entry');
        searchCache = Array.prototype.map.call(entries, function (entry) {
          var titleEl = entry.querySelector('title');
          var urlEl = entry.querySelector('url');
          var contentEl = entry.querySelector('content');
          var rawContent = contentEl ? contentEl.textContent : '';
          var plain = rawContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
          return {
            title: titleEl ? titleEl.textContent.trim() : '未命名',
            url: urlEl ? urlEl.textContent.trim() : '/',
            content: plain
          };
        });
        return searchCache;
      })
      .catch(function () {
        searchCache = [];
        return [];
      });
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function renderSearch(keyword) {
    if (!searchResults) return;
    var q = keyword.trim();
    if (!q) {
      searchResults.innerHTML = '<p class="search-hint">输入关键词即可检索全站文章与笔记。</p>';
      return;
    }
    var lower = q.toLowerCase();
    var hits = (searchCache || []).filter(function (item) {
      return item.title.toLowerCase().indexOf(lower) !== -1 || item.content.toLowerCase().indexOf(lower) !== -1;
    }).slice(0, 20);

    if (!hits.length) {
      searchResults.innerHTML = '<p class="search-hint">未找到与「' + escapeHtml(q) + '」相关的内容。</p>';
      return;
    }

    var safeRegex = new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
    var html = hits.map(function (item) {
      var idx = item.content.toLowerCase().indexOf(lower);
      var start = idx > 36 ? idx - 36 : 0;
      var snippet = item.content.slice(start, start + 110);
      if (start > 0) snippet = '…' + snippet;
      if (start + 110 < item.content.length) snippet += '…';
      var titleHtml = escapeHtml(item.title).replace(safeRegex, '<mark>$1</mark>');
      var snippetHtml = escapeHtml(snippet).replace(safeRegex, '<mark>$1</mark>');
      return '<a class="search-hit" href="' + encodeURI(item.url) + '">' +
        '<div class="search-hit-title">' + titleHtml + '</div>' +
        '<div class="search-hit-snippet">' + snippetHtml + '</div>' +
        '</a>';
    }).join('');
    searchResults.innerHTML = html;
  }

  function openSearch() {
    if (!searchModal) return;
    searchModal.classList.add('is-open');
    searchModal.setAttribute('aria-hidden', 'false');
    loadSearchData().then(function () {
      if (searchInput && searchInput.value.trim()) {
        renderSearch(searchInput.value);
      }
    });
    if (searchInput) {
      setTimeout(function () { searchInput.focus(); }, 30);
    }
  }

  function closeSearch() {
    if (!searchModal) return;
    searchModal.classList.remove('is-open');
    searchModal.setAttribute('aria-hidden', 'true');
  }

  if (searchTrigger) searchTrigger.addEventListener('click', openSearch);
  if (searchBackdrop) searchBackdrop.addEventListener('click', closeSearch);
  if (searchClose) searchClose.addEventListener('click', closeSearch);
  if (searchInput) {
    searchInput.addEventListener('input', function () {
      if (!searchCache) {
        loadSearchData().then(function () { renderSearch(searchInput.value); });
      } else {
        renderSearch(searchInput.value);
      }
    });
  }
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    } else if (e.key === 'Escape') {
      closeSearch();
    }
  });

  /* ==================== 7. Live2D 优化层（气泡 + 快捷工具 + 显隐） ==================== */
  var l2dBubble = document.getElementById('l2d-bubble');
  var l2dSay = document.getElementById('l2d-say');
  var l2dTheme = document.getElementById('l2d-theme');
  var l2dHide = document.getElementById('l2d-hide');
  var l2dWake = document.getElementById('l2d-wake');
  var bubbleTimer = null;
  var quotes = (cfg.quotes && cfg.quotes.length) ? cfg.quotes : ['欢迎来到 Kasumiland！'];

  function showL2dMessage(text, duration) {
    if (!l2dBubble || document.body.classList.contains('l2d-hidden')) return;
    l2dBubble.textContent = text;
    l2dBubble.classList.add('is-visible');
    if (bubbleTimer) clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () {
      l2dBubble.classList.remove('is-visible');
    }, duration || 4800);
  }

  function getTimeGreeting() {
    var h = new Date().getHours();
    if (h >= 5 && h < 9) return '早安！愿今天也有东西线晴空般的好心情。';
    if (h >= 9 && h < 12) return '上午好，欢迎来到 Kasumiland。';
    if (h >= 12 && h < 14) return '午安，吃过饭后稍微小憩一下吧。';
    if (h >= 14 && h < 18) return '下午好！来看看随笔或课程笔记吧。';
    if (h >= 18 && h < 23) return '晚上好，今晚不妨切换「冬夜初雪」模式看看？';
    return '夜深了，早点休息哦——明天依然是新的一天。';
  }

  function sayRandomQuote() {
    var msg = quotes[Math.floor(Math.random() * quotes.length)];
    showL2dMessage(msg);
  }

  try {
    if (localStorage.getItem('kasumiland-l2d-hidden') === '1') {
      document.body.classList.add('l2d-hidden');
    }
  } catch (e) {}

  if (l2dSay) {
    l2dSay.addEventListener('click', function (e) {
      e.stopPropagation();
      triggerKasumiReaction(true);
    });
  }
  if (l2dTheme) {
    l2dTheme.addEventListener('click', function (e) {
      e.stopPropagation();
      toggleTheme();
    });
  }
  if (l2dHide) {
    l2dHide.addEventListener('click', function (e) {
      e.stopPropagation();
      if (bubbleTimer) clearTimeout(bubbleTimer);
      if (l2dBubble) l2dBubble.classList.remove('is-visible');
      document.body.classList.add('l2d-hidden');
      try { localStorage.setItem('kasumiland-l2d-hidden', '1'); } catch (err) {}
    });
  }
  if (l2dWake) {
    l2dWake.addEventListener('click', function (e) {
      e.stopPropagation();
      document.body.classList.remove('l2d-hidden');
      try { localStorage.setItem('kasumiland-l2d-hidden', '0'); } catch (err) {}
      showL2dMessage('我回来啦！とっておきの笑顔で Wonderhoy!');
    });
  }

  // 「中须霞 × 课桌」轻量看板娘：空闲预加载三组表情与肢体差分，点击即时触发对应动作与台词
  var kasumiDeskBtn = document.getElementById('kasumi-desk-btn');
  var kasumiDeskImg = document.getElementById('kasumi-desk-img');
  var kasumiDefaultSrc = '/img/kasumi-desk.png';
  var kasumiPoses = [
    {
      key: 'wink',
      src: '/img/kasumi-desk-wink.png',
      anim: 'anim-wink',
      lines: [
        'L-O-V-E かすみん！眨眼一击，今天也要元气满满哦♪',
        'とっておきの笑顔で Wonderhoy! 哼哼，是不是很可爱？',
        '点到霞霞啦～要不要顺便看看最新的随笔或课程笔记？'
      ]
    },
    {
      key: 'pout',
      src: '/img/kasumi-desk-pout.png',
      anim: 'anim-pout',
      lines: [
        'むーっ！不许一直戳霞霞啦，人家在认真看笔记呢！',
        '喂——不要叫我霞霞子！是世界第一可爱的かすみん！',
        '看累了长文就老老实实休息一下嘛，真是拿你没办法。'
      ]
    },
    {
      key: 'happy',
      src: '/img/kasumi-desk-happy.png',
      anim: 'anim-happy',
      lines: [
        '欸嘿嘿，你能常来 Kasumiland 逛逛，霞霞超级开心的♪',
        'Neo Sky, Neo Map！雨过天晴后一定会遇见彩虹的！',
        '慢慢走，欣赏啊！每一篇文字都藏着闪闪发光的回忆呢。'
      ]
    }
  ];
  var kasumiPoseIdx = -1;
  var kasumiResetTimer = null;
  var kasumiAnimTimer = null;
  var kasumiReactionToken = 0;
  var kasumiPreloadCache = {};

  function preloadKasumiPoses() {
    if (window.innerWidth <= 720) return;
    kasumiPoses.forEach(function (pose) {
      if (kasumiPreloadCache[pose.key]) return;
      var img = new Image();
      img.decoding = 'async';
      img.src = pose.src;
      if (img.decode) {
        img.decode().catch(function () {});
      }
      kasumiPreloadCache[pose.key] = img;
    });
  }

  function clearKasumiAnimClasses() {
    if (!kasumiDeskBtn) return;
    kasumiDeskBtn.classList.remove('is-bouncing', 'anim-wink', 'anim-pout', 'anim-happy', 'is-reacting');
  }

  function triggerKasumiReaction(useSiteQuote) {
    if (!kasumiDeskBtn || !kasumiDeskImg) {
      sayRandomQuote();
      return;
    }
    var token = ++kasumiReactionToken;
    kasumiPoseIdx = (kasumiPoseIdx + 1) % kasumiPoses.length;
    var pose = kasumiPoses[kasumiPoseIdx];
    var cached = kasumiPreloadCache[pose.key];
    var msg = useSiteQuote
      ? quotes[Math.floor(Math.random() * quotes.length)]
      : pose.lines[Math.floor(Math.random() * pose.lines.length)];

    var applied = false;
    function applyPose() {
      if (applied || token !== kasumiReactionToken) return;
      applied = true;
      kasumiDeskImg.src = pose.src;
      kasumiDeskImg.setAttribute('data-pose', pose.key);
      clearKasumiAnimClasses();
      void kasumiDeskBtn.offsetWidth;
      kasumiDeskBtn.classList.add(pose.anim, 'is-reacting');
      showL2dMessage(msg, 4600);

      if (kasumiAnimTimer) clearTimeout(kasumiAnimTimer);
      kasumiAnimTimer = setTimeout(function () {
        if (kasumiDeskBtn) kasumiDeskBtn.classList.remove('anim-wink', 'anim-pout', 'anim-happy');
      }, 560);

      if (kasumiResetTimer) clearTimeout(kasumiResetTimer);
      kasumiResetTimer = setTimeout(function () {
        if (token !== kasumiReactionToken) return;
        kasumiDeskImg.src = kasumiDefaultSrc;
        kasumiDeskImg.setAttribute('data-pose', 'default');
        clearKasumiAnimClasses();
      }, 3000);
    }

    if (cached && cached.complete && cached.naturalWidth > 0) {
      applyPose();
    } else {
      var loader = cached || new Image();
      kasumiPreloadCache[pose.key] = loader;
      loader.onload = applyPose;
      loader.onerror = applyPose;
      if (!loader.src) loader.src = pose.src;
      if (loader.complete && loader.naturalWidth > 0) applyPose();
    }
  }

  if (kasumiDeskBtn) {
    kasumiDeskBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      triggerKasumiReaction(false);
    });
  }

  // 首屏渲染完成后在浏览器空闲时静默预加载三组差分，零首屏加载负担
  if (kasumiDeskImg && window.innerWidth > 720) {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(preloadKasumiPoses, { timeout: 2200 });
    } else {
      setTimeout(preloadKasumiPoses, 1200);
    }
  }

  if (l2dBubble && window.innerWidth > 720) {
    setTimeout(function () {
      showL2dMessage(getTimeGreeting(), 5200);
    }, 900);
  }

  /* ==================== 8. 虹咲学园 13 人跨页伴读挂件（预加载 + 图文同步 + 入站随机台词） ==================== */
  var nijiMembers = [
    {
      id: '01', name: '高咲侑', color: '#444444',
      lines: [
        '大家闪闪发光的梦想，就由我来应援！',
        'ヒトリダケナンテエラベナイヨー！每一个人的闪光都同样珍贵。'
      ]
    },
    {
      id: '02', name: '上原步梦', color: '#ed7d95',
      lines: [
        '一步一步地，和大家一起向前迈进吧♪',
        '能和你一起走过这四年的风景，真的很开心。'
      ]
    },
    {
      id: '03', name: '中须霞', color: '#e7d600',
      lines: [
        '欢迎来到世界第一可爱的 Kasumiland！L-O-V-E かすみん！',
        'とっておきの笑顔で Wonderhoy! 今天也要开开心心逛网站哦～',
        '哼哼，霞霞可是 Kasumiland 的头号看板，可不许只看右下角！',
        'Neo Sky, Neo Map！雨过天晴后一定会遇见彩虹的！',
        '点一下霞霞，就能把同好会的其他伙伴也叫出来一起玩哦♪'
      ]
    },
    {
      id: '04', name: '樱坂雫', color: '#01b7ed',
      lines: [
        '欢迎来到 Kasumiland！今天也来细细品味文字与戏剧的魅力吧。',
        '每一篇随笔与归档，都是演给未来自己看的一幕剧。',
        '小霞在右下角干劲十足呢，我也在这里陪你慢慢读吧♪',
        '从文学史到旅途随记，翻开下一页就能遇见新的风景。',
        '轻点一下我，也可以把同好会的其他伙伴请出来一起伴读哦♪'
      ]
    },
    {
      id: '05', name: '朝香果林', color: '#485ec6',
      lines: [
        '迷路也没关系，顺着自己的节奏走下去。',
        '偶尔停下来看看风景，也算是一种优雅吧。'
      ]
    },
    {
      id: '06', name: '宫下爱', color: '#ff5800',
      lines: [
        '开心最重要！读累了就伸个懒腰吧～',
        '爱酱的冷笑话时间——要不要听一个提提神？'
      ]
    },
    {
      id: '07', name: '近江彼方', color: '#a664a0',
      lines: [
        '慢慢读也没关系哦……困了记得小睡一会儿 zzZ',
        '彼方已经帮大家泡好热茶啦，舒舒服服看文章吧。'
      ]
    },
    {
      id: '08', name: '优木雪菜', color: '#d81c2f',
      lines: [
        '全力奔跑的「喜欢」，一定能跨越山海！CHASE!',
        'どんな時も、夢が僕らの太陽さ——把热爱燃烧到最后吧！'
      ]
    },
    {
      id: '09', name: '艾玛·维尔德', color: '#84c36e',
      lines: [
        '像晴朗午后的微风一样，放松心情读几首诗吧。',
        '微风拂过台场海面，今天也是温柔的一天呢。'
      ]
    },
    {
      id: '10', name: '天王寺璃奈', color: '#9ca5b9',
      lines: [
        '璃奈酱板：(^o^) 正在和你建立信号连接。',
        '想联系站主的话，邮件和 GitHub 信号都保持畅通哦。'
      ]
    },
    {
      id: '11', name: '三船栞子', color: '#37b484',
      lines: [
        '治学与修身皆须笃实，请静心阅览本篇笔记。',
        '文字之学贵在追本溯源，不妨结合左侧目录细读。'
      ]
    },
    {
      id: '12', name: '米娅·泰勒', color: '#a9a898',
      lines: [
        'Hey, this page actually has a pretty good rhythm.',
        'Don’t overthink it—just enjoy the melody of the words.'
      ]
    },
    {
      id: '13', name: '钟岚珠', color: '#f8c8c4',
      lines: [
        '最棒的舞台和最精彩的文章，岚珠全都认可！',
        '自信满满地大步往前走，这就是岚珠的风格！'
      ]
    }
  ];

  var nijiDock = document.getElementById('niji-dock');
  var nijiBubble = document.getElementById('niji-bubble');
  var nijiClose = document.getElementById('niji-close');
  var nijiWake = document.getElementById('niji-wake');
  var nijiSlots = [
    {
      btn: document.getElementById('niji-figure-btn'),
      img: document.getElementById('niji-img'),
      badge: document.getElementById('niji-badge'),
      idx: 3,
      token: 0
    },
    {
      btn: document.getElementById('niji-figure-btn-1'),
      img: document.getElementById('niji-img-1'),
      badge: document.getElementById('niji-badge-1'),
      idx: 7,
      token: 0
    }
  ];
  var nijiTimer = null;

  function useStandeeMode() {
    return window.innerWidth >= 1580;
  }

  function getNijiSrc(member) {
    return useStandeeMode()
      ? '/img/niji/c' + member.id + '.png'
      : '/img/niji/c' + member.id + 's.png';
  }

  function pickRandomLine(member) {
    var arr = member.lines || [];
    return arr.length ? arr[Math.floor(Math.random() * arr.length)] : '';
  }

  function preloadNiji(idx) {
    var m = nijiMembers[idx % nijiMembers.length];
    var img = new Image();
    img.src = getNijiSrc(m);
  }

  function pickMemberPairByPath() {
    var p = decodeURIComponent(window.location.pathname || '/');
    if (p === '/' || p === '/index.html') return [3, 7];     // 樱坂雫 + 优木雪菜（首页双人）
    if (p.indexOf('/about') === 0) return [0, 1];            // 高咲侑 + 上原步梦
    if (p.indexOf('/archives') === 0) return [2, 10];        // 中须霞 + 三船栞子
    if (p.indexOf('/contact') === 0) return [9, 5];          // 天王寺璃奈 + 宫下爱
    if (p.indexOf('2026随笔合集') !== -1) return [7, 0];      // 优木雪菜 + 高咲侑
    if (p.indexOf('汉语与古代文化') !== -1) return [10, 3];    // 三船栞子 + 樱坂雫
    if (p.indexOf('外国诗歌研究') !== -1) return [8, 11];      // 艾玛·维尔德 + 米娅·泰勒
    if (p.indexOf('本科毕业论文') !== -1) return [1, 0];       // 上原步梦 + 高咲侑
    if (p.indexOf('ancient-literature') !== -1) return [1, 10];
    if (p.indexOf('modern-literature') !== -1) return [4, 7];
    if (p.indexOf('world-literature') !== -1) return [11, 8];
    if (p.indexOf('literary-theory') !== -1) return [8, 3];
    if (p.indexOf('linguistics-philology') !== -1) return [6, 10];
    var hash = 0;
    for (var i = 0; i < p.length; i++) {
      hash = ((hash << 5) - hash + p.charCodeAt(i)) | 0;
    }
    var first = Math.abs(hash) % nijiMembers.length;
    var second = (first + 5) % nijiMembers.length;
    return [first, second];
  }

  var initialPair = pickMemberPairByPath();
  nijiSlots[0].idx = initialPair[0];
  nijiSlots[1].idx = initialPair[1];

  function showNijiBubble(text, duration, speaker) {
    if (!nijiBubble || !text || document.body.classList.contains('niji-hidden')) return;
    nijiBubble.textContent = speaker ? (speaker + '：' + text) : text;
    nijiBubble.classList.add('is-visible');
    if (nijiTimer) clearTimeout(nijiTimer);
    nijiTimer = setTimeout(function () {
      nijiBubble.classList.remove('is-visible');
    }, duration || 4500);
  }

  function renderNijiSlot(slotIndex, memberIdx, showLine) {
    var slot = nijiSlots[slotIndex];
    if (!nijiDock || !slot || !slot.img) return;
    slot.idx = memberIdx % nijiMembers.length;
    var token = ++slot.token;
    var m = nijiMembers[slot.idx];
    var targetSrc = getNijiSrc(m);

    // 预加载目标图像，确保图像加载完毕后再同步替换角色、名牌与台词气泡（杜绝词先人后）
    var loader = new Image();
    var applied = false;
    function applyAfterLoad() {
      if (applied || token !== slot.token) return;
      applied = true;
      slot.img.src = targetSrc;
      slot.img.alt = m.name;
      if (slot.badge) {
        slot.badge.textContent = m.name;
        slot.badge.style.setProperty('--niji-color', m.color);
      }
      if (showLine) {
        showNijiBubble(pickRandomLine(m), 4500, m.name);
      }
      preloadNiji((slot.idx + 1) % nijiMembers.length);
    }

    loader.onload = applyAfterLoad;
    loader.onerror = applyAfterLoad;
    loader.src = targetSrc;
    if (loader.complete && loader.naturalWidth > 0) {
      applyAfterLoad();
    }
  }

  function nextDistinctMemberIdx(slotIndex) {
    var otherIdx = nijiSlots[slotIndex === 0 ? 1 : 0].idx;
    var candidate = (nijiSlots[slotIndex].idx + 1) % nijiMembers.length;
    if (candidate === otherIdx) {
      candidate = (candidate + 1) % nijiMembers.length;
    }
    return candidate;
  }

  function summonNijiMember(memberIdx) {
    if (!nijiDock || window.innerWidth <= 1080) return;
    if (document.body.classList.contains('niji-hidden')) {
      document.body.classList.remove('niji-hidden');
      try { localStorage.setItem('kasumiland-niji-hidden', '0'); } catch (err) {}
    }
    if (nijiSlots[0].idx === memberIdx) {
      var m0 = nijiMembers[memberIdx];
      showNijiBubble(pickRandomLine(m0), 4500, m0.name);
    } else if (nijiSlots[1].idx === memberIdx) {
      var m1 = nijiMembers[memberIdx];
      showNijiBubble(pickRandomLine(m1), 4500, m1.name);
    } else {
      renderNijiSlot(1, memberIdx, true);
    }
  }

  try {
    if (localStorage.getItem('kasumiland-niji-hidden') === '1') {
      document.body.classList.add('niji-hidden');
    }
  } catch (e) {}

  if (nijiDock && window.innerWidth > 1080) {
    // 进入页面同步加载左右双人伴读，并由第一位成员送出随机欢迎词
    renderNijiSlot(0, nijiSlots[0].idx, true);
    renderNijiSlot(1, nijiSlots[1].idx, false);

    nijiSlots.forEach(function (slot, slotIndex) {
      if (!slot.btn) return;
      slot.btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var nextIdx = nextDistinctMemberIdx(slotIndex);
        renderNijiSlot(slotIndex, nextIdx, true);
      });
    });

    if (nijiClose) {
      nijiClose.addEventListener('click', function (e) {
        e.stopPropagation();
        if (nijiTimer) clearTimeout(nijiTimer);
        if (nijiBubble) nijiBubble.classList.remove('is-visible');
        document.body.classList.add('niji-hidden');
        try { localStorage.setItem('kasumiland-niji-hidden', '1'); } catch (err) {}
      });
    }
    if (nijiWake) {
      nijiWake.addEventListener('click', function (e) {
        e.stopPropagation();
        document.body.classList.remove('niji-hidden');
        try { localStorage.setItem('kasumiland-niji-hidden', '0'); } catch (err) {}
        renderNijiSlot(0, nijiSlots[0].idx, true);
        renderNijiSlot(1, nijiSlots[1].idx, false);
      });
    }
  }

  /* ==================== 9. 页面空白处随机点缀虹咲 13 成员个人标志（纯矢量内联 SVG） ==================== */
  var nijiEmblemSpecs = [
    {
      idx: 0, label: '高咲侑 · 心形音符', color: '#4c9e78',
      svg: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 30s-9.5-5.8-11.5-12C5 13.4 8 9 12.2 9c2.5 0 4.6 1.4 5.8 3.4C19.2 10.4 21.3 9 23.8 9 28 9 31 13.4 29.5 18 27.5 24.2 18 30 18 30z"/><path d="M19 22v-7.5l5-1.5v5.5"/><circle cx="17.2" cy="22.5" r="2"/></svg>'
    },
    {
      idx: 1, label: '上原步梦 · 蝴蝶结', color: '#ed7d95',
      svg: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15.5 16.5L6.5 10.5c-1.8 3.8-1.8 8.2 0 12l9-6z"/><path d="M20.5 16.5l9-6c1.8 3.8 1.8 8.2 0 12l-9-6z"/><circle cx="18" cy="16.5" r="2.6"/><path d="M16.5 19l-3.5 9M19.5 19l3.5 9"/></svg>'
    },
    {
      idx: 2, label: '中须霞 · 皇冠', color: '#d4b300',
      svg: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 25l3-13 6 5.5L18 9l3 8.5 6-5.5 3 13H6z"/><path d="M7.5 28.5h21"/><circle cx="9" cy="10" r="1.2" fill="currentColor"/><circle cx="18" cy="7" r="1.3" fill="currentColor"/><circle cx="27" cy="10" r="1.2" fill="currentColor"/></svg>'
    },
    {
      idx: 3, label: '樱坂雫 · 水滴', color: '#01b7ed',
      svg: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 5.5C18 5.5 8.5 16.5 8.5 22.5a9.5 9.5 0 0 0 19 0C27.5 16.5 18 5.5 18 5.5z"/><path d="M13.8 23.2a4.6 4.6 0 0 0 4.2 4.2"/></svg>'
    },
    {
      idx: 4, label: '朝香果林 · 高跟鞋', color: '#485ec6',
      svg: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 10c2.5 5 6.5 9.5 12 11.5 3.8 1.4 7.5 1.5 10 3.2.8.6.5 2.3-1.2 2.3H18.5c-2.5 0-4.8-3.8-7.5-7V27H8V10z"/></svg>'
    },
    {
      idx: 5, label: '宫下爱 · 击掌', color: '#ff5800',
      svg: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20v-7.5a1.6 1.6 0 0 1 3.2 0V18M14.2 17v-7a1.6 1.6 0 0 1 3.2 0v7M17.4 17v-6.2a1.6 1.6 0 0 1 3.2 0V18M20.6 18v-4.5a1.6 1.6 0 0 1 3.2 0v7.5c0 4.5-3 7.5-7.2 7.5-3.8 0-6.8-2.4-7.8-6l-1.5-4.8a1.6 1.6 0 0 1 3-1l.7 2.3"/><path d="M7 7l2 2M29 7l-2 2M18 4.5v2.2"/></svg>'
    },
    {
      idx: 6, label: '近江彼方 · 绵羊', color: '#a664a0',
      svg: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 24.5h14.5a4.5 4.5 0 0 0 .8-8.9A5.4 5.4 0 0 0 16 12.2a4.6 4.6 0 0 0-7.2 3.8A4.3 4.3 0 0 0 11 24.5z"/><circle cx="11.5" cy="19.5" r="3.2"/><path d="M14 24.5V29M22 24.5V29M26 9.5h3l-3 3h3"/></svg>'
    },
    {
      idx: 7, label: '优木雪菜 · 话筒', color: '#d81c2f',
      svg: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="22.5" cy="12.5" r="5.5"/><path d="M18.6 8.6l7.8 7.8M18.2 16.2L9.5 26a2 2 0 0 0 2.8 2.8l9.8-8.7"/><path d="M7 29.5c2 1.5 4.5 1.5 6.5 0"/></svg>'
    },
    {
      idx: 8, label: '艾玛·维尔德 · 面包', color: '#78b85e',
      svg: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 16.5C7 16 6 13.8 6.8 11.4 7.8 8.4 12.5 7 18 7s10.2 1.4 11.2 4.4c.8 2.4-.2 4.6-2.7 5.1v11a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-11z"/><path d="M14 14.5v4M18 13.5v5.5M22 14.5v4"/></svg>'
    },
    {
      idx: 9, label: '天王寺璃奈 · 璃奈板', color: '#8a95ad',
      svg: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="8" width="24" height="20" rx="4"/><path d="M11.5 16l2.5 2-2.5 2M24.5 16l-2.5 2 2.5 2M15.5 22.5c1.4 1.3 3.6 1.3 5 0"/></svg>'
    },
    {
      idx: 10, label: '三船栞子 · 书签', color: '#37b484',
      svg: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 7h14a2 2 0 0 1 2 2v21l-9-5.5L9 30V9a2 2 0 0 1 2-2z"/><circle cx="18" cy="13.5" r="1.8"/><path d="M18 15.3v4.2"/></svg>'
    },
    {
      idx: 11, label: '米娅·泰勒 · 汉堡', color: '#9c9684',
      svg: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 16.5C7.5 11.2 12 8.5 18 8.5s10.5 2.7 10.5 8h-21z"/><path d="M6.5 20.5h23M8.5 24.5h19a2 2 0 0 1-2 2.5h-15a2 2 0 0 1-2-2.5z"/><circle cx="14" cy="12.5" r="0.8" fill="currentColor"/><circle cx="18" cy="11.5" r="0.8" fill="currentColor"/><circle cx="22" cy="12.5" r="0.8" fill="currentColor"/></svg>'
    },
    {
      idx: 12, label: '钟岚珠 · 羽翼', color: '#e69893',
      svg: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 16C14 9 7 8 6.5 14c-.4 4.5 4.2 6.5 7.5 6-3 1.5-5 4.5-3.5 7.2 1.8 3 6.5 1 7.5-4.2"/><path d="M18 16c4-7 11-8 11.5-2 .4 4.5-4.2 6.5-7.5 6 3 1.5 5 4.5 3.5 7.2-1.8 3-6.5 1-7.5-4.2"/><path d="M18 11v15"/></svg>'
    }
  ];

  var emblemsLayer = document.getElementById('niji-emblems-layer');

  function renderMarginEmblems() {
    if (!emblemsLayer || window.innerWidth <= 1240) return;
    emblemsLayer.innerHTML = '';

    // Fisher-Yates 洗牌随机抽取 6 位成员标志点缀在左右两侧安全留白区
    var pool = nijiEmblemSpecs.slice();
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    var chosen = pool.slice(0, 6);
    var slots = [
      { side: 'left',  top: 15 + Math.random() * 5, offset: 14 + Math.random() * 14 },
      { side: 'left',  top: 34 + Math.random() * 5, offset: 18 + Math.random() * 16 },
      { side: 'left',  top: 52 + Math.random() * 5, offset: 14 + Math.random() * 14 },
      { side: 'right', top: 15 + Math.random() * 5, offset: 14 + Math.random() * 14 },
      { side: 'right', top: 34 + Math.random() * 5, offset: 18 + Math.random() * 16 },
      { side: 'right', top: 51 + Math.random() * 5, offset: 14 + Math.random() * 14 }
    ];

    chosen.forEach(function (spec, k) {
      var pos = slots[k];
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'niji-emblem side-' + pos.side;
      btn.style.top = pos.top.toFixed(1) + '%';
      btn.style[pos.side] = Math.round(pos.offset) + 'px';
      btn.style.setProperty('--emblem-color', spec.color);
      btn.style.setProperty('--emblem-rot', ((Math.random() - 0.5) * 20).toFixed(1) + 'deg');
      btn.style.setProperty('--emblem-dur', (6.4 + Math.random() * 2.6).toFixed(1) + 's');
      btn.style.setProperty('--emblem-delay', (-Math.random() * 5).toFixed(1) + 's');
      btn.setAttribute('aria-label', spec.label);
      btn.innerHTML = spec.svg + '<span class="niji-emblem-tip">' + spec.label + '</span>';

      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        btn.classList.remove('is-popped');
        void btn.offsetWidth;
        btn.classList.add('is-popped');
        summonNijiMember(spec.idx);
      });
      emblemsLayer.appendChild(btn);
    });
  }

  renderMarginEmblems();

  /* ==================== 10. 前端高级感微交互（微光跟随 / 沉浸阅读 / 进场浮现 / 轻点星芒） ==================== */
  // 10.1 文章卡片极光微光光标跟随（rAF 节流，纯 CSS 变量，零重排）
  var sheenCards = document.querySelectorAll('.post-card');
  if (sheenCards.length && window.matchMedia && window.matchMedia('(hover: hover)').matches) {
    Array.prototype.forEach.call(sheenCards, function (card) {
      var rafId = null;
      var lastEvt = null;
      card.addEventListener('pointermove', function (e) {
        lastEvt = e;
        if (rafId) return;
        rafId = requestAnimationFrame(function () {
          rafId = null;
          if (!lastEvt) return;
          var rect = card.getBoundingClientRect();
          card.style.setProperty('--mx', (lastEvt.clientX - rect.left).toFixed(1) + 'px');
          card.style.setProperty('--my', (lastEvt.clientY - rect.top).toFixed(1) + 'px');
        });
      }, { passive: true });
    });
  }

  // 10.2 首屏外文章卡片温和上浮显现（仅作用于视口下方卡片，零首屏延迟）
  if (sheenCards.length && 'IntersectionObserver' in window && !reduceMotion) {
    var vh = window.innerHeight || 900;
    var pendingCards = [];
    Array.prototype.forEach.call(sheenCards, function (card) {
      if (card.getBoundingClientRect().top > vh * 0.96) {
        card.classList.add('is-reveal-pending');
        pendingCards.push(card);
      }
    });
    if (pendingCards.length) {
      var revealObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.remove('is-reveal-pending');
            entry.target.classList.add('is-revealed');
            revealObs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.06, rootMargin: '0px 0px -24px 0px' });
      pendingCards.forEach(function (c) { revealObs.observe(c); });
    }
  }

  // 10.3 文章页「专注阅读」沉浸模式切换
  var focusModeBtn = document.getElementById('focus-mode-btn');
  function setFocusMode(active) {
    document.body.classList.toggle('reading-focus', active);
    if (focusModeBtn) {
      focusModeBtn.classList.toggle('is-active', active);
      focusModeBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
      focusModeBtn.textContent = active ? '退出专注' : '专注阅读';
    }
  }
  if (focusModeBtn) {
    focusModeBtn.addEventListener('click', function () {
      setFocusMode(!document.body.classList.contains('reading-focus'));
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('reading-focus')) {
        setFocusMode(false);
      }
    });
  }

  // 10.4 轻点星芒微交互（纯 CSS 动画，0.48s 自动清理）
  var sparkleColors = ['#009bbf', '#e7c63a', '#ed7d95', '#f59e0b', '#78b85e'];
  if (!reduceMotion) {
    document.addEventListener('click', function (e) {
      var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (window.getSelection && String(window.getSelection()).length > 0) return;
      var el = document.createElement('span');
      el.className = 'click-sparkle';
      el.style.left = e.clientX + 'px';
      el.style.top = e.clientY + 'px';
      el.style.setProperty('--sparkle-color', sparkleColors[Math.floor(Math.random() * sparkleColors.length)]);
      el.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1.5l2.2 7.3 7.3 2.2-7.3 2.2L12 20.5l-2.2-7.3-7.3-2.2 7.3-2.2z"/></svg>';
      document.body.appendChild(el);
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 480);
    }, { passive: true });
  }
})();
