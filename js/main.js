(function () {
  'use strict';

  var cfg = window.KASUMILAND_CONFIG || {};

  /* ==================== 1. 昼夜色彩模式切换 ==================== */
  function getTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function setTheme(next) {
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('kasumiland-theme', next);
    } catch (e) {}
    if (next === 'dark') {
      startSnow();
    } else {
      stopSnow();
    }
  }

  function toggleTheme() {
    var next = getTheme() === 'dark' ? 'light' : 'dark';
    setTheme(next);
    showL2dMessage(
      next === 'dark'
        ? '已切换至「冬夜初雪」模式——Snow Halation 暖橙夜色亮起。'
        : '已切换至「台场晴空」模式——Neo Sky, Neo Map！'
    );
  }

  var themeToggleBtn = document.getElementById('theme-toggle');
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', toggleTheme);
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

  /* ==================== 3. 冬夜初雪 Canvas 粒子 ==================== */
  var snowCanvas = document.getElementById('snow-canvas');
  var snowRaf = null;
  var flakes = [];

  function initFlakes(w, h) {
    var count = Math.min(64, Math.max(32, Math.floor(w / 24)));
    flakes = [];
    for (var i = 0; i < count; i++) {
      flakes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 2.4 + 1.2,
        vy: Math.random() * 0.65 + 0.3,
        vx: (Math.random() - 0.5) * 0.4,
        alpha: Math.random() * 0.45 + 0.4
      });
    }
  }

  function startSnow() {
    if (!snowCanvas || snowRaf) return;
    var ctx = snowCanvas.getContext('2d');
    if (!ctx) return;

    function resize() {
      snowCanvas.width = window.innerWidth;
      snowCanvas.height = window.innerHeight;
      if (!flakes.length) initFlakes(snowCanvas.width, snowCanvas.height);
    }
    resize();
    window.addEventListener('resize', resize);

    function draw() {
      if (getTheme() !== 'dark') {
        stopSnow();
        return;
      }
      var w = snowCanvas.width;
      var h = snowCanvas.height;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 245, 228, ' + f.alpha + ')';
        ctx.fill();
        f.y += f.vy;
        f.x += f.vx + Math.sin(f.y * 0.01) * 0.18;
        if (f.y > h + 6) {
          f.y = -6;
          f.x = Math.random() * w;
        }
        if (f.x > w + 6) f.x = -6;
        if (f.x < -6) f.x = w + 6;
      }
      snowRaf = requestAnimationFrame(draw);
    }
    snowRaf = requestAnimationFrame(draw);
  }

  function stopSnow() {
    if (snowRaf) {
      cancelAnimationFrame(snowRaf);
      snowRaf = null;
    }
    if (snowCanvas) {
      var ctx = snowCanvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, snowCanvas.width, snowCanvas.height);
    }
  }

  if (getTheme() === 'dark') {
    startSnow();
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
  var nijiImg = document.getElementById('niji-img');
  var nijiBadge = document.getElementById('niji-badge');
  var nijiBubble = document.getElementById('niji-bubble');
  var nijiBtn = document.getElementById('niji-figure-btn');
  var nijiClose = document.getElementById('niji-close');
  var nijiWake = document.getElementById('niji-wake');
  var nijiTimer = null;
  var nijiRenderToken = 0;

  function useStandeeMode() {
    return window.innerWidth >= 1480;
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

  function pickMemberIndexByPath() {
    var p = decodeURIComponent(window.location.pathname || '/');
    if (p === '/' || p === '/index.html') return 3; // 樱坂雫（首页默认，与右下角中须霞呼应）
    if (p.indexOf('/about') === 0) return 0;         // 高咲侑
    if (p.indexOf('/archives') === 0) return 2;      // 中须霞（归档页）
    if (p.indexOf('/contact') === 0) return 9;       // 天王寺璃奈
    if (p.indexOf('2026随笔合集') !== -1) return 7;  // 优木雪菜
    if (p.indexOf('汉语与古代文化') !== -1) return 10; // 三船栞子
    if (p.indexOf('外国诗歌研究') !== -1) return 8;    // 艾玛·维尔德
    if (p.indexOf('本科毕业论文') !== -1) return 1;    // 上原步梦
    if (p.indexOf('ancient-literature') !== -1) return 1; // 上原步梦
    if (p.indexOf('modern-literature') !== -1) return 4;  // 朝香果林
    if (p.indexOf('world-literature') !== -1) return 11;  // 米娅
    if (p.indexOf('literary-theory') !== -1) return 8;    // 艾玛
    if (p.indexOf('linguistics-philology') !== -1) return 6; // 近江彼方
    var hash = 0;
    for (var i = 0; i < p.length; i++) {
      hash = ((hash << 5) - hash + p.charCodeAt(i)) | 0;
    }
    return Math.abs(hash) % nijiMembers.length;
  }

  var currentNijiIdx = pickMemberIndexByPath();

  function showNijiBubble(text, duration) {
    if (!nijiBubble || !text || document.body.classList.contains('niji-hidden')) return;
    nijiBubble.textContent = text;
    nijiBubble.classList.add('is-visible');
    if (nijiTimer) clearTimeout(nijiTimer);
    nijiTimer = setTimeout(function () {
      nijiBubble.classList.remove('is-visible');
    }, duration || 4500);
  }

  function renderNiji(idx, showLine) {
    if (!nijiDock || !nijiImg) return;
    var token = ++nijiRenderToken;
    var m = nijiMembers[idx % nijiMembers.length];
    var targetSrc = getNijiSrc(m);

    // 预加载目标图像，确保图像加载完毕后再同步替换角色、名牌与台词气泡（杜绝词先人后）
    var loader = new Image();
    function applyAfterLoad() {
      if (token !== nijiRenderToken) return;
      nijiImg.src = targetSrc;
      nijiImg.alt = m.name;
      if (nijiBadge) {
        nijiBadge.textContent = m.name;
        nijiBadge.style.setProperty('--niji-color', m.color);
      }
      if (showLine) {
        showNijiBubble(pickRandomLine(m), 4500);
      }
      // 空闲时提前预加载下一位成员
      preloadNiji((idx + 1) % nijiMembers.length);
    }

    loader.onload = applyAfterLoad;
    loader.onerror = applyAfterLoad;
    loader.src = targetSrc;
    if (loader.complete && loader.naturalWidth > 0) {
      applyAfterLoad();
    }
  }

  try {
    if (localStorage.getItem('kasumiland-niji-hidden') === '1') {
      document.body.classList.add('niji-hidden');
    }
  } catch (e) {}

  if (nijiDock && window.innerWidth > 1080) {
    // 进入页面时自动加载角色并在图像就绪后随机弹出一句台词（含首页中须霞）
    renderNiji(currentNijiIdx, true);

    if (nijiBtn) {
      nijiBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        currentNijiIdx = (currentNijiIdx + 1) % nijiMembers.length;
        renderNiji(currentNijiIdx, true);
      });
    }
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
        renderNiji(currentNijiIdx, true);
      });
    }
  }
})();
