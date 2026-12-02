(function (window, document) {
  'use strict';

  var App = window.App = window.App || {};
  var NS = 'roamly.v1.';

  var memory = {};
  var backend = (function () {
    try {
      var k = NS + '__probe';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      return window.localStorage;
    } catch (e) {
      return null;
    }
  })();

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function money(n) {
    var v = Number(n);
    if (!isFinite(v)) return '—';
    return '¥' + v.toLocaleString('zh-CN', { maximumFractionDigits: 0 });
  }

  function debounce(fn, wait) {
    var t = null;
    return function () {
      var args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, wait || 260);
    };
  }

  function icon(name, cls) {
    return '<svg class="ico ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
  }

  App.$ = $;
  App.$$ = $$;
  App.esc = esc;
  App.uid = uid;
  App.money = money;
  App.debounce = debounce;
  App.icon = icon;

  App.dates = {
    iso: function (d) {
      var x = d ? new Date(d) : new Date();
      return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate());
    },
    isoTime: function (d) {
      var x = d ? new Date(d) : new Date();
      return pad(x.getHours()) + ':' + pad(x.getMinutes());
    },
    parse: function (s) {
      if (!s) return null;
      var p = String(s).split('-').map(Number);
      if (p.length < 3 || !p[0]) return null;
      var d = new Date(p[0], p[1] - 1, p[2]);
      return isNaN(d.getTime()) ? null : d;
    },
    fmt: function (s) {
      var d = typeof s === 'string' ? this.parse(s) : s;
      if (!d || isNaN(d.getTime())) return s || '';
      return (d.getMonth() + 1) + '月' + d.getDate() + '日 周' + '日一二三四五六'[d.getDay()];
    },
    fmtFull: function (s) {
      var d = typeof s === 'string' ? this.parse(s) : s;
      if (!d || isNaN(d.getTime())) return s || '';
      return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
    },
    addDays: function (d, n) {
      var x = new Date(d.getTime());
      x.setDate(x.getDate() + n);
      return x;
    },
    diffDays: function (a, b) {
      var d1 = new Date(a.getFullYear(), a.getMonth(), a.getDate());
      var d2 = new Date(b.getFullYear(), b.getMonth(), b.getDate());
      return Math.round((d2 - d1) / 86400000);
    }
  };

  App.store = {
    get: function (key, fallback) {
      try {
        var raw = backend ? backend.getItem(NS + key) : memory[key];
        if (raw == null) return fallback;
        return JSON.parse(raw);
      } catch (e) {
        return fallback;
      }
    },
    set: function (key, val) {
      var raw = JSON.stringify(val);
      try {
        if (backend) backend.setItem(NS + key, raw);
        else memory[key] = raw;
        return true;
      } catch (e) {
        memory[key] = raw;
        App.toast && App.toast('本地空间不足，建议清理「旅行时刻」里的大图片', 'warn');
        return false;
      }
    },
    remove: function (key) {
      try {
        if (backend) backend.removeItem(NS + key);
        delete memory[key];
      } catch (e) { }
    }
  };

  App.db = {
    get: function (key, fallback) { return App.store.get(key, fallback); },
    set: function (key, val) { return App.store.set(key, val); },
    update: function (key, fallback, fn) {
      var cur = App.store.get(key, fallback);
      var next = fn(cur);
      App.store.set(key, next);
      return next;
    }
  };

  App.db.size = function () {
    var total = 0;
    if (!backend) return 0;
    try {
      for (var i = 0; i < backend.length; i++) {
        var k = backend.key(i);
        if (k && k.indexOf(NS) === 0) total += (backend.getItem(k) || '').length;
      }
    } catch (e) { }
    return total;
  };

  var DEFAULT_SETTINGS = {
    endpoint: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    apiKey: '',
    temperature: 0.7,
    theme: 'night',
    logo: 'a',
    notify: true,
    persona: 'warm'
  };

  App.settings = function () {
    var saved = App.store.get('settings', {}) || {};
    var out = {};
    for (var k in DEFAULT_SETTINGS) out[k] = DEFAULT_SETTINGS[k];
    for (var j in saved) if (saved[j] !== undefined && saved[j] !== null) out[j] = saved[j];
    return out;
  };

  App.saveSettings = function (patch) {
    var next = App.settings();
    for (var k in patch) next[k] = patch[k];
    App.store.set('settings', next);
    return next;
  };

  App.requireAI = function () {
    var s = App.settings();
    if (s.apiKey && s.endpoint && s.model) return true;
    App.toast('先填好你的 AI 接口，我才能开始规划', 'warn');
    App.go('settings');
    return false;
  };

  App.ai = { status: 'none', text: '未配置' };

  App.setAiStatus = function (status, text) {
    App.ai.status = status;
    App.ai.text = text || (status === 'ok' ? '已连接' : status === 'err' ? '连接失败' : '未配置');
    App.refreshChrome();
  };

  /* ---------- 品牌 Logo 方案 ---------- */
  // a 纸飞机 / b 行李箱 / c 环球定位 / d 山野日光
  var LOGO_FAVICON_SVG = {
    a: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="11" fill="#0B1626"/><path d="M9 33 41 10 30.5 38.5 23.5 26.5Z" fill="#57E6C4"/><path d="M23.5 26.5 41 10 30.5 38.5 26 30.5Z" fill="#0B1626" opacity=".45"/><path d="M6 37C13 36 18 32 22 24" stroke="#F6C071" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="6" cy="37" r="2.6" fill="#F6C071"/></svg>',
    b: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="11" fill="#0B1626"/><path d="M7 36c6-1 10-4 13-9" stroke="#F6C071" stroke-width="2" fill="none" stroke-linecap="round"/><rect x="15" y="17" width="20" height="18" rx="4" fill="#57E6C4"/><path d="M20 17v-4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v4" fill="none" stroke="#57E6C4" stroke-width="2.2" stroke-linecap="round"/><path d="M15 25h20" stroke="#0B1626" stroke-width="1.5" opacity=".4"/><circle cx="20" cy="37" r="2" fill="#F6C071"/><circle cx="30" cy="37" r="2" fill="#F6C071"/><circle cx="7" cy="36" r="2.4" fill="#F6C071"/></svg>',
    c: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="11" fill="#0B1626"/><circle cx="24" cy="23" r="16" fill="none" stroke="#57E6C4" stroke-width="2"/><ellipse cx="24" cy="23" rx="7.5" ry="16" fill="none" stroke="#57E6C4" stroke-width="1.3" opacity=".65"/><path d="M8 18h32M8 28h32" stroke="#57E6C4" stroke-width="1.2" opacity=".55"/><path d="M24 41c0-5.5 6-10 6-15a6 6 0 1 0-12 0c0 5 6 9.5 6 15Z" fill="#F6C071"/><circle cx="24" cy="25" r="2.3" fill="#0B1626"/></svg>',
    d: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="11" fill="#0B1626"/><circle cx="35" cy="13" r="5" fill="#F6C071"/><path d="M5 37 18 18l8 10.5 5-6 12 14.5H5Z" fill="#57E6C4"/><path d="M5 41h38" stroke="#57E6C4" stroke-width="2" stroke-linecap="round"/></svg>'
  };
  App.LOGO_FAVICONS = {};
  for (var lk in LOGO_FAVICON_SVG) {
    if (Object.prototype.hasOwnProperty.call(LOGO_FAVICON_SVG, lk)) {
      App.LOGO_FAVICONS[lk] = 'data:image/svg+xml,' + encodeURIComponent(LOGO_FAVICON_SVG[lk]);
    }
  }

  App.applyLogo = function (key) {
    var k = String(key || 'a');
    if (!App.LOGO_FAVICONS[k]) k = 'a';
    if (typeof document === 'undefined' || !document) return k;
    var use = document.getElementById('brandLogoUse');
    if (use) {
      var href = k === 'a' ? '#i-logo' : '#i-logo-' + k;
      use.setAttribute('href', href);
      try { use.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', href); } catch (e) { }
    }
    var link = document.querySelector('link[rel="icon"]');
    if (link && App.LOGO_FAVICONS[k]) link.setAttribute('href', App.LOGO_FAVICONS[k]);
    return k;
  };

  App.refreshChrome = function () {
    var active = (App.route && App.route.name) || 'plan';
    $$('[data-nav]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-nav') === active);
    });
    var theme = document.documentElement.getAttribute('data-theme') || 'dawn';
    var label = $('#themeLabel');
    var tIcon = $('#themeIcon');
    if (label) label.textContent = theme === 'night' ? '夜航' : '晨雾';
    if (tIcon) tIcon.innerHTML = '<use href="#i-' + (theme === 'night' ? 'moon' : 'sun') + '"></use>';
    var conn = $('#conn');
    var connText = $('#connText');
    if (conn) conn.setAttribute('data-state', App.ai.status === 'ok' ? 'ok' : App.ai.status === 'err' ? 'err' : 'idle');
    if (connText) connText.textContent = App.ai.text;
  };

  App.applyTheme = function (theme) {
    var t = theme === 'night' ? 'night' : 'dawn';
    document.documentElement.setAttribute('data-theme', t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'night' ? '#0B1626' : '#F6F2EA');
    App.saveSettings({ theme: t });
    App.refreshChrome();
  };

  App.toggleTheme = function () {
    var cur = document.documentElement.getAttribute('data-theme');
    App.applyTheme(cur === 'night' ? 'dawn' : 'night');
    if (App.emit) App.emit('theme', document.documentElement.getAttribute('data-theme'));
  };

  App.toast = function (msg, type) {
    var host = $('#toastHost');
    if (!host) return;
    var node = document.createElement('div');
    node.className = 'toast';
    var ic = type === 'warn' ? 'bell' : type === 'err' ? 'close' : 'check';
    node.innerHTML = icon(ic) + '<span>' + esc(msg) + '</span>';
    host.appendChild(node);
    setTimeout(function () {
      node.classList.add('out');
      setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 300);
    }, 3000);
  };

  App.busy = function (title, hint) {
    var el = $('#busy');
    if (!el) return;
    var t = $('#busyTitle');
    var h = $('#busyHint');
    if (t) t.textContent = title || '正在准备…';
    if (h) h.textContent = hint || '';
    el.hidden = false;
  };

  App.busyHide = function () {
    var el = $('#busy');
    if (el) el.hidden = true;
  };

  App.modal = function (opt) {
    opt = opt || {};
    var host = $('#modalHost');
    if (!host) return { close: function () { } };
    var wrap = document.createElement('div');
    wrap.className = 'modal';
    wrap.innerHTML =
      '<div class="modal__panel" role="dialog" aria-modal="true">' +
        '<div class="modal__head">' +
          '<h2 class="modal__title">' + esc(opt.title || '') + '</h2>' +
          '<button class="icon-btn icon-btn--sm" data-mclose aria-label="关闭">' + icon('close') + '</button>' +
        '</div>' +
        '<div class="modal__body">' + (opt.body || '') + '</div>' +
        '<div class="modal__actions"></div>' +
      '</div>';
    var panel = wrap.querySelector('.modal__panel');
    var actionBox = wrap.querySelector('.modal__actions');
    var closed = false;

    function close() {
      if (closed) return;
      closed = true;
      wrap.remove();
      document.removeEventListener('keydown', onKey);
      if (typeof opt.onClose === 'function') opt.onClose();
    }

    function onKey(e) {
      if (e.key === 'Escape') close();
    }

    (opt.actions || []).forEach(function (a) {
      var b = document.createElement('button');
      b.className = 'btn' + (a.kind === 'primary' ? ' btn--primary' : a.kind === 'accent' ? ' btn--accent' : a.kind === 'danger' ? ' btn--danger' : ' btn--ghost');
      if (a.icon) b.innerHTML = icon(a.icon);
      b.appendChild(document.createTextNode(a.label || '确定'));
      b.addEventListener('click', function (ev) {
        var keep = false;
        if (typeof a.onClick === 'function') keep = a.onClick(close, ev) === false;
        if (!keep) close();
      });
      actionBox.appendChild(b);
    });
    if (!actionBox.children.length) actionBox.remove();

    wrap.addEventListener('click', function (e) {
      if (e.target === wrap) close();
    });
    wrap.querySelector('[data-mclose]').addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    host.appendChild(wrap);

    return { close: close, panel: panel, body: wrap.querySelector('.modal__body') };
  };

  App.confirm = function (opt) {
    opt = typeof opt === 'string' ? { text: opt } : (opt || {});
    return new Promise(function (resolve) {
      var decided = false;
      App.modal({
        title: opt.title || '确认一下',
        body: '<p class="prose">' + esc(opt.text || '') + '</p>',
        actions: [
          {
            label: opt.cancelText || '再想想', kind: 'ghost', onClick: function () {
              decided = true; resolve(false);
            }
          },
          {
            label: opt.okText || '确定', kind: opt.danger ? 'danger' : 'primary', onClick: function () {
              decided = true; resolve(true);
            }
          }
        ],
        onClose: function () { if (!decided) resolve(false); }
      });
    });
  };

  App.download = function (filename, blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2500);
  };

  App.compressImage = function (file, maxDim, quality) {
    maxDim = maxDim || 1000;
    quality = quality || 0.74;
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) {
        reject(new Error('请选择图片文件'));
        return;
      }
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('读取图片失败')); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error('图片格式暂不支持')); };
        img.onload = function () {
          var w = img.naturalWidth, h = img.naturalHeight;
          var scale = Math.min(1, maxDim / Math.max(w, h));
          var cw = Math.max(1, Math.round(w * scale));
          var ch = Math.max(1, Math.round(h * scale));
          var cvs = document.createElement('canvas');
          cvs.width = cw; cvs.height = ch;
          var ctx = cvs.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, cw, ch);
          ctx.drawImage(img, 0, 0, cw, ch);
          try {
            resolve(cvs.toDataURL('image/jpeg', quality));
          } catch (e) {
            reject(new Error('图片压缩失败'));
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  };

  App.delegate = function (root, eventName, selector, handler) {
    if (!root) return;
    root.addEventListener(eventName, function (e) {
      var node = e.target;
      if (!node || !node.closest) return;
      var hit = node.closest(selector);
      if (hit && root.contains(hit)) handler.call(hit, e, hit);
    });
  };

  App.empty = function (iconName, title, desc) {
    return '<div class="empty">' + icon(iconName || 'compass') +
      '<strong>' + esc(title || '这里还很安静') + '</strong>' +
      (desc ? '<span class="tiny">' + esc(desc) + '</span>' : '') + '</div>';
  };

  App.toneOf = function (id) {
    var list = (App.data && App.data.tones) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0] || { id: 'sea', label: '海风', emoji: '🌊' };
  };

  var listeners = {};
  App.on = function (name, fn) {
    (listeners[name] = listeners[name] || []).push(fn);
  };
  App.emit = function (name, payload) {
    (listeners[name] || []).forEach(function (fn) {
      try { fn(payload); } catch (e) { console.warn(e); }
    });
  };

  App.views = {};

  App.registerView = function (name, def) {
    App.views[name] = def;
  };

  function parseHash() {
    var h = String(window.location.hash || '').replace(/^#\/?/, '');
    if (!h) return { name: 'plan', params: {} };
    var parts = h.split('?');
    var seg = parts[0].split('/');
    var query = {};
    if (parts[1]) {
      parts[1].split('&').forEach(function (kv) {
        var p = kv.split('=');
        if (p[0]) query[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
      });
    }
    var name = seg[0] || 'plan';
    // 「出行贴士」已并入日程页，旧链接统一回到日程
    if (name === 'tips') name = 'schedule';
    return { name: name, params: { id: seg[1] || query.id || '', query: query } };
  }

  var suppress = false;

  function render(name, params) {
    // 兼容旧地址：贴士不再有独立页面，直接渲染日程页（内含贴士工具）
    if (name === 'tips') name = 'schedule';
    if (typeof App._cleanup === 'function') {
      try { App._cleanup(); } catch (e) { console.warn(e); }
      App._cleanup = null;
    }
    var current = $('#view');
    if (!current) return;
    var host = current.cloneNode(false);
    if (current.parentNode) current.parentNode.replaceChild(host, current);
    var def = App.views[name] || App.views.plan;
    if (!def) return;
    App.route = { name: App.views[name] ? name : 'plan', params: params || {} };
    var html;
    try {
      html = def.render(App.route.params);
    } catch (err) {
      console.error(err);
      html = App.empty('close', '页面渲染出了点问题', String(err && err.message || err));
    }
    host.innerHTML = html;
    host.classList.remove('enter');
    void host.offsetWidth;
    host.classList.add('enter');
    if (typeof def.mount === 'function') {
      try { def.mount(host, App.route.params); }
      catch (err) { console.error(err); App.toast('页面交互初始化失败', 'err'); }
    }
    App.refreshChrome();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  App.go = function (name, params, opts) {
    if (name === 'tips') name = 'schedule';
    params = params || {};
    opts = opts || {};
    var hash = '#/' + name + (params.id ? '/' + encodeURIComponent(params.id) : '');
    if (window.location.hash === hash) {
      render(name, params);
      return;
    }
    suppress = true;
    if (opts.replace) {
      window.history.replaceState(null, '', hash);
    } else {
      window.location.hash = hash;
    }
    setTimeout(function () { suppress = false; }, 0);
    render(name, params);
  };

  App.reload = function () {
    var r = parseHash();
    render(r.name, r.params);
  };

  window.addEventListener('hashchange', function () {
    if (suppress) return;
    var r = parseHash();
    render(r.name, r.params);
  });

  App.start = function () {
    var s = App.settings();
    // 默认与 DEFAULT_SETTINGS 保持一致（夜航），只有明确保存过晨雾才使用晨雾。
    App.applyTheme(s.theme || 'night');
    App.applyLogo(s.logo || 'a');
    if (s.apiKey && s.endpoint && s.model) App.setAiStatus('idle', '已配置');
    App.refreshChrome();
    var r = parseHash();
    render(r.name, r.params);
  };

  App.parseHash = parseHash;

})(window, document);