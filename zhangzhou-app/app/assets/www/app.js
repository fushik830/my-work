/* ==========================================================
   漫步漳州 · 应用逻辑
   离线资料库 + OpenAI 兼容接口（经 Android JS Bridge）
   ========================================================== */

(function () {
  'use strict';

  var ZZ = window.ZZ;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------------- 图标 ---------------- */
  var ICONS = {
    home: '<path d="M3 10.7 12 3.4l9 7.3V21a1 1 0 0 1-1 1h-5.2v-6.6H9.2V22H4a1 1 0 0 1-1-1z"/>',
    chat: '<path d="M21 11.6a8 8 0 0 1-8 8H8l-4 2.8v-4.9a8 8 0 1 1 17-5.9z"/><path d="M8.4 10.8h7.2M8.4 14.2h4.2"/>',
    book: '<path d="M5 4.6h10.5a2 2 0 0 1 2 2V21H7a2 2 0 0 1-2-2z"/><path d="M5 17.2h12.5M8.5 8h6"/>',
    user: '<circle cx="12" cy="8.4" r="3.6"/><path d="M4.6 21c.6-4 3.4-6.1 7.4-6.1s6.8 2.1 7.4 6.1"/>',
    search: '<circle cx="10.6" cy="10.6" r="6.4"/><path d="M15.3 15.3 20.6 20.6"/>',
    gear: '<path d="M4 7h8M16 7h4M4 17h3M11 17h9"/><circle cx="14" cy="7" r="2.1"/><circle cx="9" cy="17" r="2.1"/>',
    city: '<path d="M3 21V9.4l5.2-2.8V21M8.2 21V12h5.2v9M13.4 21V6.2L21 3v18M2.4 21h19.2"/>',
    temple: '<path d="M3 9.4 12 3.6l9 5.8M5 9.6V21M19 9.6V21M2.4 21h19.2M9.2 14.2h5.6v6.8H9.2z"/>',
    arch: '<path d="M4 21V8.4h16V21M4 8.4 12 3l8 5.4M9 21v-7.2h6V21"/>',
    wave: '<path d="M2 8c2.4-1.8 4.8-1.8 7.2 0s4.8 1.8 7.2 0 4-1.6 5.6-.4"/><path d="M2 13c2.4-1.8 4.8-1.8 7.2 0s4.8 1.8 7.2 0 4-1.6 5.6-.4"/><path d="M2 18c2.4-1.8 4.8-1.8 7.2 0s4.8 1.8 7.2 0 4-1.6 5.6-.4"/>',
    bowl: '<path d="M3.4 11.2h17.2a8.6 8.6 0 0 1-17.2 0z"/><path d="M8.8 7.4c0-1.9 1.6-2.4 1.6-4.2M13.6 7.4c0-1.9 1.6-2.4 1.6-4.2"/>',
    talk: '<path d="M20.6 11.4a7.8 7.8 0 0 1-7.8 7.8H8.4L4.6 21v-4.2a7.8 7.8 0 1 1 16-5.4z"/><path d="M8.6 10.6h6.8M8.6 13.8h4"/>',
    route: '<circle cx="6" cy="6" r="2.4"/><circle cx="18" cy="18" r="2.4"/><path d="M8.4 6h4.8a4 4 0 0 1 0 8h-3a3.4 3.4 0 0 0 0 6.8h2.4"/>',
    spark: '<path d="m12 3 1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z"/><path d="M19 17.4 19.7 19l1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z"/>',
    send: '<path d="M21.4 2.6 10.8 13.2M21.4 2.6 14.6 21.6l-3.8-8.4-8.4-3.8z"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v4.4h-4.4"/>'
  };

  function svgIcon(name) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  /* ---------------- 存储 ---------------- */
  var LS_SET = 'zz_settings_v1';
  var LS_CHAT = 'zz_chat_v1';

  function loadJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function saveJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  var settings = { baseUrl: '', model: '', apiKey: '', length: 'normal' };
  var savedSettings = loadJSON(LS_SET, {});
  for (var sk in savedSettings) {
    if (Object.prototype.hasOwnProperty.call(savedSettings, sk)) settings[sk] = savedSettings[sk];
  }

  var LENGTH = {
    short: { label: '简短', words: 260, sections: 2, tokens: 620 },
    normal: { label: '适中', words: 420, sections: 3, tokens: 1000 },
    long: { label: '详细', words: 680, sections: 4, tokens: 1600 }
  };

  var history = loadJSON(LS_CHAT, []);
  if (!Array.isArray(history)) history = [];
  history = history.slice(-40);

  var currentView = 'home';
  var currentCat = 'all';
  var searchTerm = '';
  var busy = false;
  var dialectIndex = Math.floor(Math.random() * ZZ.dialect.length);

  /* ---------------- 工具 ---------------- */
  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function escapeReg(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function thumbOf(src) {
    return String(src || '').replace(/^img\//, 'img/thumb/');
  }

  function entryById(id) {
    for (var i = 0; i < ZZ.entries.length; i++) if (ZZ.entries[i].id === id) return ZZ.entries[i];
    return null;
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 2200);
  }

  function fmtTime(ts) {
    var d = new Date(ts || Date.now());
    var h = d.getHours() < 10 ? '0' + d.getHours() : String(d.getHours());
    var m = d.getMinutes() < 10 ? '0' + d.getMinutes() : String(d.getMinutes());
    return h + ':' + m;
  }

  /* ---------------- 视图切换 ---------------- */
  function showView(name) {
    if (name === currentView) {
      window.scrollTo(0, 0);
      return;
    }
    currentView = name;
    $$('.view').forEach(function (v) {
      v.classList.toggle('is-active', v.id === 'view-' + name);
    });
    $$('.tab').forEach(function (t) {
      t.classList.toggle('is-on', t.dataset.view === name);
    });
    window.scrollTo(0, 0);
    if (name === 'explore') renderExplore();
    if (name === 'chat') {
      renderChat();
      setTimeout(scrollChatBottom, 30);
    }
    if (name === 'me') fillSettings();
  }

  /* ---------------- 首页 ---------------- */
  function renderHome() {
    var grid = $('#topicGrid');
    grid.innerHTML = ZZ.topics.map(function (t) {
      return '<button class="topic" data-cat="' + t.id + '" data-mark="' + t.mark + '" type="button">' +
        svgIcon(t.icon) +
        '<h3>' + escapeHtml(t.title) + '</h3>' +
        '<p>' + escapeHtml(t.desc) + '</p>' +
        '</button>';
    }).join('');

    var scroll = $('#mythScroll');
    scroll.innerHTML = ZZ.myths.map(function (m) {
      return '<button class="myth" data-id="' + m.id + '" type="button">' +
        '<img src="' + thumbOf(m.img) + '" alt="">' +
        '<div class="myth-body">' +
        '<span class="myth-label">' + escapeHtml(m.label) + '</span>' +
        '<b>' + escapeHtml(m.title) + '</b>' +
        '<p>' + escapeHtml(m.desc) + '</p>' +
        '</div></button>';
    }).join('');

    renderDialect();
  }

  function renderDialect() {
    var d = ZZ.dialect[dialectIndex];
    $('#dialectCard').innerHTML =
      '<div class="dialect-word">' + escapeHtml(d.w) + '</div>' +
      '<div class="dialect-pinyin">' + escapeHtml(d.p) + '</div>' +
      '<p class="dialect-mean">' + escapeHtml(d.m) + '</p>' +
      '<p class="dialect-use">' + escapeHtml(d.u) + '</p>';
  }

  function nextDialect() {
    dialectIndex = (dialectIndex + 1) % ZZ.dialect.length;
    var card = $('#dialectCard');
    card.style.opacity = '0';
    card.style.transform = 'translateY(6px)';
    setTimeout(function () {
      renderDialect();
      card.style.transition = 'opacity .3s, transform .3s';
      card.style.opacity = '1';
      card.style.transform = 'none';
    }, 130);
  }

  /* ---------------- 知识库 ---------------- */
  function renderExplore() {
    $('#kbCount').textContent = ZZ.entries.length + ' 篇';
    var cats = $('#catScroll');
    if (!cats.dataset.done) {
      cats.innerHTML = ZZ.categories.map(function (c) {
        return '<button class="cat' + (c.id === currentCat ? ' is-on' : '') + '" data-cat="' + c.id + '" type="button">' + c.name + '</button>';
      }).join('');
      cats.dataset.done = '1';
    }
    $$('.cat', cats).forEach(function (b) {
      b.classList.toggle('is-on', b.dataset.cat === currentCat);
    });

    var q = searchTerm.trim().toLowerCase();
    var list = ZZ.entries.filter(function (e) {
      if (currentCat !== 'all' && e.cat !== currentCat) return false;
      if (!q) return true;
      return searchText(e).indexOf(q) >= 0;
    });

    var box = $('#exploreList');
    if (!list.length) {
      box.innerHTML = '<div class="empty-tip">没有找到相关条目。<br>换个词试试，或直接问 AI。</div>';
      return;
    }
    box.innerHTML = list.map(function (e) {
      var catName = catNameOf(e.cat);
      return '<button class="item" data-id="' + e.id + '" type="button">' +
        '<img src="' + thumbOf(e.img) + '" alt="" loading="lazy">' +
        '<div class="item-body">' +
        '<span class="item-tag">' + catName + '</span>' +
        '<h4>' + escapeHtml(e.title) + '</h4>' +
        '<p>' + escapeHtml(e.summary) + '</p>' +
        '</div></button>';
    }).join('');
  }

  function searchText(e) {
    return [e.title, e.sub, e.summary, e.tips.join(' '),
      e.sections.map(function (s) { return s.h + ' ' + s.p.join(' '); }).join(' ')
    ].join(' ').toLowerCase();
  }

  function catNameOf(id) {
    for (var i = 0; i < ZZ.categories.length; i++) if (ZZ.categories[i].id === id) return ZZ.categories[i].name;
    return '漳州';
  }

  /* ---------------- 详情 ---------------- */
  var detailEntry = null;

  function openDetail(id) {
    var e = entryById(id);
    if (!e) return;
    detailEntry = e;
    $('#detailHero').innerHTML = '<img src="' + e.img + '" alt="">' +
      '<div class="detail-hero-grad"></div>' +
      '<button class="detail-back" id="detailBack" aria-label="返回"></button>' +
      '<div class="detail-hero-copy">' +
      '<p class="kicker">' + catNameOf(e.cat) + ' · ZHANGZHOU</p>' +
      '<h2>' + escapeHtml(e.title) + '</h2>' +
      '<p>' + escapeHtml(e.sub) + '</p>' +
      '</div>';

    var facts = $('#detailFacts');
    facts.innerHTML = (e.facts || []).map(function (f) {
      return '<div class="fact"><b>' + escapeHtml(f.v) + '</b><span>' + escapeHtml(f.k) + '</span></div>';
    }).join('');
    facts.style.display = (e.facts && e.facts.length) ? 'grid' : 'none';

    var content = '<p class="detail-summary">' + escapeHtml(e.summary) + '</p>';
    if (e.gallery && e.gallery.length) {
      content += '<div class="gallery">' + e.gallery.map(function (g) {
        return '<figure><img src="' + thumbOf(g.img) + '" alt="" loading="lazy"><figcaption>' +
          escapeHtml(g.cap) + '</figcaption></figure>';
      }).join('') + '</div>';
    }
    e.sections.forEach(function (s) {
      content += '<div class="doc-sec"><h3>' + escapeHtml(s.h) + '</h3>' +
        s.p.map(function (p) { return '<p>' + escapeHtml(p) + '</p>'; }).join('') + '</div>';
    });
    if (e.quote) {
      content += '<div class="doc-sec"><div class="quote">「' + escapeHtml(e.quote) + '」</div></div>';
    }
    if (e.tips && e.tips.length) {
      content += '<div class="doc-sec"><h3>给第一次来的人</h3><ul class="tips">' +
        e.tips.map(function (t) { return '<li>' + escapeHtml(t) + '</li>'; }).join('') + '</ul></div>';
    }
    $('#detailContent').innerHTML = content;

    $('#detailSources').innerHTML = (e.sources || []).map(function (s) {
      return '<li>' + escapeHtml(s) + '</li>';
    }).join('');

    var rel = (e.related || []).map(entryById).filter(Boolean);
    $('#detailRelated').innerHTML = rel.length
      ? '<p class="kicker" style="margin-bottom:2px">继续看看</p>' + rel.map(function (r) {
          return '<button class="related" data-id="' + r.id + '" type="button">' +
            '<b style="font-weight:600">' + escapeHtml(r.title) + '</b><span>' + catNameOf(r.cat) + ' ›</span></button>';
        }).join('')
      : '';

    $('#detailAsk').textContent = '问 AI：' + (e.ask || e.title);
    $('#detailAsk').dataset.q = e.ask || ('介绍一下' + e.title);

    var d = $('#detail');
    d.classList.add('is-open');
    d.setAttribute('aria-hidden', 'false');
    $('#detailScroll').scrollTop = 0;
  }

  function closeDetail() {
    var d = $('#detail');
    d.classList.remove('is-open');
    d.setAttribute('aria-hidden', 'true');
    detailEntry = null;
  }

  /* ---------------- 聊天渲染 ---------------- */
  function renderEmpty() {
    $('#chatEmpty').style.display = history.length ? 'none' : 'block';
    $('#msgs').innerHTML = '';
    history.forEach(function (m) { appendMessage(m, false); });
    if (history.length) scrollChatBottom(false);
  }

  function renderChat() {
    renderEmpty();
    if (history.length === 0) {
      var sug = $('#sugList');
      if (!sug.dataset.done) {
        sug.innerHTML = ZZ.suggestions.map(function (s) {
          return '<button class="sug" type="button" data-q="' + escapeHtml(s) + '"><span>＋</span>' + escapeHtml(s) + '</button>';
        }).join('');
        sug.dataset.done = '1';
      }
    }
  }

  function appendMessage(m, animate) {
    var empty = $('#chatEmpty');
    empty.style.display = 'none';
    var wrap = document.createElement('div');
    wrap.className = 'msg ' + (m.role === 'user' ? 'user' : 'ai');
    if (animate === false) wrap.style.animation = 'none';

    if (m.role === 'user') {
      wrap.innerHTML = '<div class="msg-main"><div class="bubble">' + escapeHtml(m.text) + '</div></div>';
    } else {
      var srcHtml = '';
      if (m.sources && m.sources.length) {
        srcHtml = '<div class="src-row">' + m.sources.map(function (id) {
          var e = entryById(id);
          return e ? '<button class="src-chip" type="button" data-id="' + id + '">' + escapeHtml(e.title) + '</button>' : '';
        }).join('') + '</div>';
      }
      var acts = m.error ? '' :
        '<div class="msg-actions">' +
        '<button class="mini-btn" type="button" data-act="regen">换个说法</button>' +
        '</div>';
      wrap.innerHTML = '<div class="msg-avatar">漳</div>' +
        '<div class="msg-main"><div class="bubble">' + mdToHtml(m.text) + '</div>' +
        srcHtml + acts + '</div>';
    }
    $('#msgs').appendChild(wrap);
    if (animate !== false) scrollChatBottom();
  }

  function mdToHtml(text) {
    var src = escapeHtml(text).replace(/\r/g, '');
    var blocks = src.split(/\n{2,}/);
    var out = '';
    blocks.forEach(function (block) {
      var lines = block.split('\n').filter(function (l) { return l.trim() !== ''; });
      if (!lines.length) return;
      var buf = [];
      var list = [];
      function flushList() {
        if (list.length) { out += '<ul>' + list.map(function (li) { return '<li>' + li + '</li>'; }).join('') + '</ul>'; list = []; }
      }
      function flushPara() {
        if (buf.length) { out += '<p>' + buf.join('<br>') + '</p>'; buf = []; }
      }
      lines.forEach(function (line) {
        var t = line.trim();
        var h = t.match(/^#{1,4}\s+(.*)$/);
        var b = t.match(/^\*\*([^*]+)\*\*$/);
        var q = t.match(/^&gt;\s?(.*)$/);
        var li = t.match(/^[-•·]\s+(.*)$/);
        if (h) { flushPara(); flushList(); out += '<h4>' + inline(h[1]) + '</h4>'; }
        else if (b) { flushPara(); flushList(); out += '<h4>' + inline(b[1]) + '</h4>'; }
        else if (q) { flushPara(); flushList(); out += '<div class="quote">' + inline(q[1]) + '</div>'; }
        else if (li) { flushPara(); list.push(inline(li[1])); }
        else { flushList(); buf.push(inline(t)); }
      });
      flushList();
      flushPara();
    });
    return out;
  }

  function inline(s) {
    return s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  function scrollChatBottom(smooth) {
    var el = $('#chatScroll');
    if (!el) return;
    if (smooth === false || !('scrollBehavior' in document.documentElement.style)) {
      el.scrollTop = el.scrollHeight;
    } else {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }

  function showTyping() {
    var wrap = document.createElement('div');
    wrap.className = 'msg ai';
    wrap.id = 'typingMsg';
    wrap.innerHTML = '<div class="msg-avatar">漳</div>' +
      '<div class="msg-main"><div class="bubble"><div class="typing"><i></i><i></i><i></i></div></div></div>';
    $('#chatEmpty').style.display = 'none';
    $('#msgs').appendChild(wrap);
    scrollChatBottom();
  }
  function hideTyping() {
    var t = $('#typingMsg');
    if (t) t.parentNode.removeChild(t);
  }

  /* ---------------- 检索 ---------------- */
  var STOP = ['什么', '怎么', '哪些', '可以', '如何', '为什', '么样', '介绍', '一下', '关于', '漳州', '我们', '你们', '这个', '那个', '哪里', '多少', '是不', '不是', '有没', '有什'];

  function bigrams(q) {
    var clean = q.replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, '');
    var out = [];
    for (var i = 0; i < clean.length - 1; i++) {
      var g = clean.substr(i, 2);
      if (STOP.indexOf(g) < 0) out.push(g);
    }
    return out;
  }

  var CAT_HINTS = [
    { re: /(好玩|景点|旅游|攻略|行程|路线|几天|玩什么|怎么玩)/, cat: 'travel' },
    { re: /(非遗|文化|传统|民俗|戏曲|手艺|工艺)/, cat: 'heritage' },
    { re: /(建筑|古厝|骑楼|燕尾脊|红砖|土楼|庙)/, cat: 'arch' },
    { re: /(历史|由来|古代|开海|月港|朝代)/, cat: 'history' },
    { re: /(美食|小吃|好吃|早餐|吃的|面|水果)/, cat: 'food' },
    { re: /(生活|习惯|日常|过日子|居住|拜拜|吃茶|喝茶)/, cat: 'life' },
    { re: /(城市|概况|地理|人口|经济|在哪里|介绍)/, cat: 'city' }
  ];

  function hintCat(q) {
    for (var i = 0; i < CAT_HINTS.length; i++) {
      if (CAT_HINTS[i].re.test(q)) return CAT_HINTS[i].cat;
    }
    return '';
  }

  function scoreEntry(e, q) {
    var title = e.title;
    var body = searchText(e);
    var grams = bigrams(q);
    var score = 0;
    grams.forEach(function (g) {
      if (title.indexOf(g) >= 0) score += 6;
      if (e.sub.indexOf(g) >= 0) score += 2;
      if (body.indexOf(g) >= 0) score += 1;
    });
    // 完整词命中额外加权
    if (q.indexOf('土楼') >= 0 && e.id.indexOf('tulou') === 0) score += 8;
    if (q.indexOf('卤面') >= 0 && e.id === 'lumen') score += 8;
    if (q.indexOf('沙茶') >= 0 && e.id === 'shacha') score += 8;
    if (q.indexOf('水仙') >= 0 && e.id === 'narcissus') score += 8;
    if (q.indexOf('女排') >= 0 && e.id === 'nvpa') score += 8;
    if (q.indexOf('木偶') >= 0 && e.id === 'puppet') score += 8;
    if (q.indexOf('歌仔') >= 0 && e.id === 'gezaixi') score += 8;
    if ((q.indexOf('古城') >= 0 || q.indexOf('骑楼') >= 0) && e.id === 'oldtown') score += 6;
    return score;
  }

  function retrieve(q, n) {
    var hits = ZZ.entries.map(function (e) {
      return { e: e, score: scoreEntry(e, q) };
    });
    var cat = hintCat(q);
    if (cat) {
      var same;
      if (cat === 'travel') {
        same = ['route', 'oldtown', 'tulou', 'lumen'].map(entryById).filter(Boolean);
      } else {
        same = ZZ.entries.filter(function (e) { return e.cat === cat; });
      }
      same.forEach(function (e, idx) {
        var found = null;
        for (var i = 0; i < hits.length; i++) {
          if (hits[i].e.id === e.id) { found = hits[i]; break; }
        }
        if (found) found.score += 4;
        else hits.push({ e: e, score: 4 + (same.length - idx) / 100 });
      });
    }
    return hits.sort(function (a, b) { return b.score - a.score; })
      .filter(function (x) { return x.score > 2; })
      .slice(0, n || 3);
  }

  var THEMES = {
    travel: {
      lead: '第一次来漳州，建议把两天留给“古城 + 土楼”：第一天在 0.86 平方公里的古城里走，第二天进南靖看田螺坑、和贵楼、云水谣。只有一天，就守住古城，不要贪多。',
      quote: '两天，山与海都看一遍。',
      ids: ['route', 'oldtown', 'tulou', 'lumen']
    },
    city: {
      lead: '漳州在福建最南端，1986 年入选第二批国家历史文化名城。它一边是九龙江和古城，一边是山海与土楼，2021 年龙海、长泰设区后，市辖区 2417 平方公里。',
      quote: '山海之间，一座慢城。',
      ids: ['city', 'county', 'name']
    },
    history: {
      lead: '漳州的故事从 686 年开始：陈元光请建漳州，被后世尊为“开漳圣王”。此后月港开海、古城成形、土楼在山里长起来，一层一层叠到今天。',
      quote: '一个“漳”字，写着一千三百多年。',
      ids: ['name', 'oldtown', 'moonport', 'tulou']
    },
    arch: {
      lead: '漳州的建筑有三张脸：红砖燕尾脊的闽南古厝、1919 年拆城墙后形成的骑楼街、山里防御与宗族合一的土楼。看建筑，其实是在看漳州人怎么住、怎么聚、怎么防。',
      quote: '红砖白石双坡曲，出砖入石燕尾脊。',
      ids: ['temple', 'arcade', 'tulou-life', 'tulou']
    },
    food: {
      lead: '漳州人一天从一碗卤面开始。这里的小吃偏鲜、偏甜、偏浓稠：卤面、沙茶面、四果汤、手抓面、猫仔粥，各有各的吃法，和厦门口味也不完全一样。',
      quote: '在漳州，早餐是要认真吃的。',
      ids: ['lumen', 'shacha', 'snacks', 'fruits']
    },
    heritage: {
      lead: '漳州有 244 项非遗，其中国家级 16 项、联合国教科文组织名录 2 项。歌仔戏、木偶头、锦歌、八宝印泥，不是博物馆里的标本，还活在庙口和街巷里。',
      quote: '戏台搭在庙口，乡音跟着人走。',
      ids: ['gezaixi', 'puppet', 'craft', 'dialect']
    },
    life: {
      lead: '漳州人的日子绕不开三件事：食茶、拜拜、吃桌。节奏不快，古城里还住着原住民，菜市场、理发店、香烛铺都开着，不像一个被围起来的景区。',
      quote: '把日子过成一碗茶。',
      ids: ['life', 'narcissus', 'route']
    }
  };

  var SPECIFIC = ['土楼', '卤面', '沙茶', '水仙', '女排', '木偶', '歌仔', '古城', '月港', '骑楼', '四果汤', '手抓面', '猫仔粥', '香蕉', '蜜柚', '青梅', '枇杷', '方言', '闽南话', '陈元光', '文庙', '伽蓝庙', '八宝印泥', '锦歌', '和贵楼', '怀远楼', '田螺坑', '云水谣'];

  function hasSpecific(q) {
    for (var i = 0; i < SPECIFIC.length; i++) {
      if (q.indexOf(SPECIFIC[i]) >= 0) return true;
    }
    return false;
  }

  function themeAnswer(key) {
    var t = THEMES[key];
    if (!t) return null;
    var L = LENGTH[settings.length] || LENGTH.normal;
    var max = L.sections >= 3 ? 4 : 3;
    var picks = t.ids.map(entryById).filter(Boolean).slice(0, max);
    var parts = [t.lead, '**可以顺着这几条看**'];
    picks.forEach(function (e) {
      parts.push('- **' + e.title + '**：' + e.summary);
    });
    parts.push('> ' + t.quote);
    parts.push('想细看，点下面的标签；也可以直接问我某一条。');
    return { text: parts.join('\n\n'), sources: picks.map(function (e) { return e.id; }) };
  }

  /* ---------------- 离线回答 ---------------- */
  function offlineAnswer(q) {
    var plain = q.replace(/\s/g, '');
    if (/^(你好|您好|hi|hello|嗨|在吗|哈喽)/i.test(plain)) {
      return {
        text: '汝好！我是「漫步漳州」的本地向导。\n\n你可以问我漳州的**城、食、人、话**：古城怎么逛、卤面和沙茶面有什么不同、土楼怎么住人、闽南话怎么讲。\n\n想省事的话，直接点下面的问题，或者告诉我你打算待几天、和谁一起来。',
        sources: []
      };
    }
    if (plain.indexOf('你是谁') >= 0 || plain.indexOf('能做什么') >= 0 || plain.indexOf('会什么') >= 0) {
      return {
        text: '我是「漫步漳州」里的 AI 向导，专门讲漳州。\n\n- **城市与历史**：从陈元光建州、月港开海，到今天的四区七县\n- **建筑**：红砖燕尾脊、骑楼、土楼\n- **饮食**：卤面、沙茶面、四果汤、手抓面、猫仔粥\n- **非遗与方言**：歌仔戏、木偶头、八宝印泥、闽南话漳州腔\n- **行程**：古城半日、土楼一日、山海两日\n\n配置 AI 接口后，我可以结合这些资料自由回答；没配置时，我会用本地资料库作答。',
        sources: []
      };
    }
    var cat = hintCat(plain);
    if (cat && THEMES[cat] && !hasSpecific(plain)) {
      return themeAnswer(cat);
    }
    var hits = retrieve(q, 3);
    if (!hits.length) {
      return {
        text: '这个问题在本地资料里没有直接对应的条目。\n\n' +
          '你可以试试这样问：\n- 漳州古城有什么值得看的？\n- 卤面和沙茶面有什么不一样？\n- 两天时间怎么安排土楼和古城？\n- 漳州话里“汝食饱未”是什么意思？\n\n' +
          '接入 AI 接口后，我还能结合资料做更自由的回答。',
        sources: []
      };
    }
    var main = hits[0].e;
    var L = LENGTH[settings.length] || LENGTH.normal;
    var parts = [];
    parts.push(main.summary);
    main.sections.slice(0, L.sections).forEach(function (s, idx) {
      var body = idx === 0 ? s.p.slice(0, 2).join('') : s.p[0];
      parts.push('**' + s.h + '**\n' + body);
    });
    if (main.quote) parts.push('> ' + main.quote);
    if (main.tips && main.tips.length) parts.push('**小建议**\n- ' + main.tips.slice(0, 2).join('\n- '));
    return {
      text: parts.join('\n\n'),
      sources: hits.map(function (h) { return h.e.id; })
    };
  }

  /* ---------------- AI 调用 ---------------- */
  function hasApi() {
    return !!(settings.baseUrl && settings.model && settings.apiKey);
  }

  function buildSystemPrompt() {
    var L = LENGTH[settings.length] || LENGTH.normal;
    return '你是「漫步漳州」的本地向导，服务对象是第一次来漳州的外地游客。\n' +
      '回答要求：\n' +
      '1. 全程用中文，语气像一位在漳州生活多年的朋友：具体、克制、不绕弯子，不说空话。\n' +
      '2. 优先使用【本地资料】中的事实和数字；资料没有的，可以补充常识，但不要编造具体店名、价格、开放时间和数据。\n' +
      '3. 结构：先用一两句话给结论，再用 2—4 个小段展开，每段用一个 **加粗小标题**；最后给 1—3 条可执行建议。总字数 ' + L.words + ' 字左右。\n' +
      '4. 涉及争议或不确定的信息，直接说“资料里没有明确说法”，不要猜。\n' +
      '5. 不要出现“根据资料”“根据上下文”“作为一个AI”这类话，直接讲内容。\n' +
      '6. 如果用户问的与漳州无关，先用一句话回应，再把话题轻轻带回漳州。';
  }

  function buildContext(hits) {
    if (!hits.length) return '【本地资料】暂无直接匹配的条目。';
    var out = '【本地资料】\n';
    hits.forEach(function (h) {
      var e = h.e;
      out += '\n■ ' + e.title + '（' + catNameOf(e.cat) + '）\n' + e.summary + '\n';
      e.sections.forEach(function (s) {
        out += '· ' + s.h + '：' + s.p.join('') + '\n';
      });
      if (e.tips && e.tips.length) out += '· 建议：' + e.tips.join(' ') + '\n';
    });
    return out.slice(0, 4200);
  }

  var sparkSeq = 0;
  var sparkPending = {};

  window.SparkCallback = function (id, raw) {
    var p = sparkPending[id];
    if (!p) return;
    delete sparkPending[id];
    clearTimeout(p.timer);
    var obj;
    try { obj = (typeof raw === 'string') ? JSON.parse(raw) : raw; }
    catch (e) { p.resolve({ ok: false, status: 0, error: '接口返回格式异常' }); return; }
    p.resolve(obj || { ok: false, status: 0, error: '空响应' });
  };

  function bridgeChat(payload) {
    if (window.Spark && typeof window.Spark.chatAsync === 'function') {
      return new Promise(function (resolve) {
        var id = 'c' + (++sparkSeq);
        var timer = setTimeout(function () {
          if (sparkPending[id]) {
            delete sparkPending[id];
            resolve({ ok: false, status: 0, error: '请求超时，请检查网络或接口地址' });
          }
        }, 100000);
        sparkPending[id] = { resolve: resolve, timer: timer };
        try {
          window.Spark.chatAsync(JSON.stringify(payload), id);
        } catch (e) {
          delete sparkPending[id];
          clearTimeout(timer);
          resolve({ ok: false, status: 0, error: '调用失败：' + e.message });
        }
      });
    }
    if (window.Spark && typeof window.Spark.chat === 'function') {
      return new Promise(function (resolve) {
        var raw;
        try { raw = window.Spark.chat(JSON.stringify(payload)); }
        catch (e) { resolve({ ok: false, status: 0, error: '调用失败：' + e.message }); return; }
        var obj;
        try { obj = JSON.parse(raw); }
        catch (e) { resolve({ ok: false, status: 0, error: '接口返回格式异常' }); return; }
        resolve(obj);
      });
    }
    return Promise.resolve({ ok: false, status: 0, error: '当前是网页预览模式，未接入 Android 网络桥接' });
  }

  function callAI(messages, maxTokens) {
    var payload = {
      baseUrl: settings.baseUrl,
      apiKey: settings.apiKey,
      model: settings.model,
      messages: messages,
      temperature: 0.6,
      maxTokens: maxTokens || 1000
    };
    return bridgeChat(payload);
  }

  function apiErrorText(res) {
    var s = res.status;
    if (s === 401) return '密钥无效或已过期（401）';
    if (s === 403) return '没有访问权限，或账户余额不足（403）';
    if (s === 404) return '接口地址或模型名不对（404）';
    if (s === 429) return '请求太频繁或额度用完了（429）';
    if (s >= 500) return '模型服务暂时不可用（' + s + '）';
    if (s === 0) return res.error || '网络不可达';
    return (res.error || '请求失败') + '（' + s + '）';
  }

  /* ---------------- 发送消息 ---------------- */
  function send(text) {
    text = (text || '').trim();
    if (!text || busy) return;
    busy = true;
    $('#sendBtn').disabled = true;

    var um = { role: 'user', text: text, ts: Date.now() };
    history.push(um);
    appendMessage(um);
    saveJSON(LS_CHAT, history);

    var input = $('#chatInput');
    input.value = '';
    input.style.height = '40px';

    showTyping();

    var hits = retrieve(text, 3);
    var context = buildContext(hits);
    var msgs = [{ role: 'system', content: buildSystemPrompt() + '\n\n' + context }];
    var recent = history.filter(function (m) { return m.text; }).slice(-9);
    recent.forEach(function (m) {
      msgs.push({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text });
    });

    var L = LENGTH[settings.length] || LENGTH.normal;

    if (!hasApi()) {
      setTimeout(function () {
        hideTyping();
        var ans = offlineAnswer(text);
        finishAnswer(um, ans.text, ans.sources, false);
      }, 420 + Math.random() * 260);
      return;
    }

    callAI(msgs, L.tokens).then(function (res) {
      hideTyping();
      if (res && res.ok && res.content) {
        finishAnswer(um, res.content.trim(), hits.map(function (h) { return h.e.id; }), false);
      } else {
        var note = '**接口没接通**\n' + apiErrorText(res || {}) + '。先用本地资料回答：\n\n';
        var ans = offlineAnswer(um.text);
        finishAnswer(um, note + ans.text, ans.sources, true);
      }
    }).catch(function (err) {
      hideTyping();
      var ans = offlineAnswer(um.text);
      finishAnswer(um, '**接口没接通**\n' + (err.message || '未知错误') + '。先用本地资料回答：\n\n' + ans.text, ans.sources, true);
    });
  }

  function finishAnswer(userMsg, text, sources, isError) {
    var am = {
      role: 'assistant', text: text, sources: sources || [],
      ts: Date.now(), q: userMsg.text, error: !!isError
    };
    history.push(am);
    saveJSON(LS_CHAT, history);
    appendMessage(am);
    busy = false;
    $('#sendBtn').disabled = false;
  }

  /* ---------------- 设置 ---------------- */
  function fillSettings() {
    $('#baseUrl').value = settings.baseUrl || '';
    $('#model').value = settings.model || '';
    $('#apiKey').value = settings.apiKey || '';
    $$('#lenSeg button').forEach(function (b) {
      b.classList.toggle('is-on', b.dataset.len === settings.length);
    });
    renderProviders();
    updateApiState();
    $('#apiTestMsg').className = 'test-msg';
    $('#apiTestMsg').textContent = '';
  }

  function renderProviders() {
    var row = $('#providers');
    row.innerHTML = ZZ.providers.map(function (p) {
      var on = (settings.baseUrl || '').indexOf(p.url.replace(/\/v1$/, '')) === 0;
      return '<button class="provider' + (on ? ' is-on' : '') + '" type="button" data-url="' + p.url + '" data-model="' + p.model + '">' + p.name + '</button>';
    }).join('');
  }

  function updateApiState() {
    var pill = $('#apiState');
    var state = $('#aiState');
    if (hasApi()) {
      pill.textContent = '已配置';
      pill.className = 'pill is-on';
      state.textContent = 'AI 已接入 · ' + settings.model;
      state.className = 'is-live';
    } else {
      pill.textContent = '未配置';
      pill.className = 'pill';
      state.textContent = '资料库增强 · 未配置接口';
      state.className = '';
    }
    var nudge = $('#apiNudge');
    if (nudge) nudge.style.display = hasApi() ? 'none' : '';
  }

  function saveSettings() {
    settings.baseUrl = $('#baseUrl').value.trim().replace(/\/+$/, '');
    settings.model = $('#model').value.trim();
    settings.apiKey = $('#apiKey').value.trim();
    saveJSON(LS_SET, settings);
    updateApiState();
    renderProviders();
  }

  function testApi() {
    saveSettings();
    var msg = $('#apiTestMsg');
    if (!hasApi()) {
      msg.className = 'test-msg is-on err';
      msg.textContent = '请先填写接口地址、模型和 API Key。';
      return;
    }
    msg.className = 'test-msg is-on';
    msg.textContent = '正在测试连接……';
    $('#saveApi').disabled = true;
    callAI([
      { role: 'user', content: '请只回复四个字：连接成功' }
    ], 32).then(function (res) {
      $('#saveApi').disabled = false;
      if (res && res.ok && res.content) {
        msg.className = 'test-msg is-on ok';
        msg.textContent = '连接成功，模型回复：' + res.content.trim().slice(0, 40);
        toast('接口已接通');
        updateApiState();
      } else {
        msg.className = 'test-msg is-on err';
        msg.textContent = '连接失败：' + apiErrorText(res || {});
      }
    });
  }

  /* ---------------- 事件绑定 ---------------- */
  function bind() {
    $$('.tab').forEach(function (t) {
      t.addEventListener('click', function () { showView(t.dataset.view); });
    });

    $('#homeAsk').addEventListener('click', function () { showView('chat'); });
    $('#apiNudge').addEventListener('click', function () {
      showView('me');
      setTimeout(function () {
        var el = $('#baseUrl');
        if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); }
      }, 260);
    });
    $('#chatSettings').addEventListener('click', function () { showView('me'); });
    $('#askArrow').innerHTML = '';
    $('#chatSettings').innerHTML = svgIcon('gear');
    $('#searchIco').innerHTML = svgIcon('search');
    $('#sendBtn').innerHTML = svgIcon('send');

    $('#topicGrid').addEventListener('click', function (ev) {
      var b = ev.target.closest('.topic');
      if (!b) return;
      currentCat = b.dataset.cat;
      searchTerm = '';
      $('#searchInput').value = '';
      $('#searchClear').classList.remove('is-on');
      showView('explore');
    });

    $('#mythScroll').addEventListener('click', function (ev) {
      var b = ev.target.closest('.myth');
      if (b) openDetail(b.dataset.id);
    });

    $('#nextDialect').addEventListener('click', nextDialect);
    $('#routeCard').addEventListener('click', function () { openDetail('route'); });
    $('#routeMore').addEventListener('click', function () { openDetail('route'); });

    $$('.sec-more[data-go]').forEach(function (b) {
      b.addEventListener('click', function () { showView(b.dataset.go); });
    });

    $('#chatEmpty').addEventListener('click', function (ev) {
      var b = ev.target.closest('.sug');
      if (b) send(b.dataset.q);
    });

    $('#msgs').addEventListener('click', function (ev) {
      var chip = ev.target.closest('.src-chip');
      if (chip) { openDetail(chip.dataset.id); return; }
      var act = ev.target.closest('[data-act]');
      if (act && act.dataset.act === 'regen') {
        var wrap = act.closest('.msg');
        var idx = $$('#msgs .msg').indexOf(wrap);
        var target = history[idx];
        if (target && target.q) {
          history.splice(idx, 1);
          saveJSON(LS_CHAT, history);
          renderChat();
          send(target.q);
        }
      }
    });

    var input = $('#chatInput');
    input.addEventListener('input', function () {
      input.style.height = 'auto';
      input.style.height = Math.min(104, Math.max(40, input.scrollHeight)) + 'px';
    });
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' && !ev.shiftKey) {
        ev.preventDefault();
        send(input.value);
      }
    });
    $('#sendBtn').addEventListener('click', function () { send(input.value); });

    $('#searchInput').addEventListener('input', function (ev) {
      searchTerm = ev.target.value;
      $('#searchClear').classList.toggle('is-on', !!searchTerm);
      clearTimeout(window.__st);
      window.__st = setTimeout(renderExplore, 120);
    });
    $('#searchClear').addEventListener('click', function () {
      searchTerm = '';
      $('#searchInput').value = '';
      $('#searchClear').classList.remove('is-on');
      renderExplore();
    });

    $('#catScroll').addEventListener('click', function (ev) {
      var b = ev.target.closest('.cat');
      if (!b) return;
      currentCat = b.dataset.cat;
      renderExplore();
    });

    $('#exploreList').addEventListener('click', function (ev) {
      var b = ev.target.closest('.item');
      if (b) openDetail(b.dataset.id);
    });

    $('#detail').addEventListener('click', function (ev) {
      if (ev.target.closest('#detailBack')) { closeDetail(); return; }
      var rel = ev.target.closest('.related');
      if (rel) { openDetail(rel.dataset.id); return; }
      if (ev.target.closest('#detailAsk')) {
        var q = $('#detailAsk').dataset.q || '介绍一下漳州';
        closeDetail();
        showView('chat');
        setTimeout(function () { send(q); }, 220);
      }
    });

    $('#providers').addEventListener('click', function (ev) {
      var b = ev.target.closest('.provider');
      if (!b) return;
      $('#baseUrl').value = b.dataset.url;
      $('#model').value = b.dataset.model;
      saveSettings();
      toast('已填入 ' + b.textContent + ' 的地址，请补上 Key');
    });

    $('#saveApi').addEventListener('click', testApi);
    $('#clearApi').addEventListener('click', function () {
      settings.baseUrl = '';
      settings.model = '';
      settings.apiKey = '';
      saveJSON(LS_SET, settings);
      fillSettings();
      toast('已清除接口配置');
    });
    $('#eyeBtn').addEventListener('click', function () {
      var k = $('#apiKey');
      var show = k.type === 'password';
      k.type = show ? 'text' : 'password';
      this.textContent = show ? '隐藏' : '显示';
    });

    $('#lenSeg').addEventListener('click', function (ev) {
      var b = ev.target.closest('button');
      if (!b) return;
      settings.length = b.dataset.len;
      saveJSON(LS_SET, settings);
      $$('#lenSeg button').forEach(function (x) { x.classList.toggle('is-on', x === b); });
      toast('回答长度：' + (LENGTH[settings.length] || LENGTH.normal).label);
    });

    $('#clearChat').addEventListener('click', function () {
      if (!history.length) { toast('还没有对话记录'); return; }
      if (confirm('清空全部对话记录？')) {
        history = [];
        saveJSON(LS_CHAT, history);
        renderChat();
        toast('对话已清空');
      }
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && $('#detail').classList.contains('is-open')) closeDetail();
    });
  }

  /* ---------------- Android 返回键 ---------------- */
  window.ZZHandleBack = function () {
    if ($('#detail').classList.contains('is-open')) { closeDetail(); return true; }
    if (currentView !== 'home') { showView('home'); return true; }
    return false;
  };

  /* ---------------- 启动 ---------------- */
  function getParam(name) {
    var m = location.search.match(new RegExp('[?&]' + name + '=([^&]*)'));
    return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '';
  }

  function previewRoute() {
    var v = getParam('view');
    var d = getParam('detail');
    var q = getParam('ask');
    if (d && entryById(d)) { openDetail(d); return; }
    if (v && document.getElementById('view-' + v)) {
      showView(v);
      if (q) setTimeout(function () { send(q); }, 420);
    }
  }

  function setAppHeight() {
    var h = window.innerHeight || document.documentElement.clientHeight || 0;
    if (h > 0 && window.Spark) {
      document.documentElement.style.setProperty('--app-h', h + 'px');
    }
  }

  function init() {
    setAppHeight();
    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(setAppHeight, 80);
    });
    renderHome();
    fillSettings();
    bind();
    updateApiState();
    if (history.length) renderChat();
    previewRoute();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
