(function (window, document) {
  'use strict';

  var App = window.App;
  var esc = App.esc;

  // Logo 方案与 index.html 中的 SVG symbol 对应
  var LOGO_OPTIONS = [
    { id: 'a', name: '纸飞机', icon: 'i-logo' },
    { id: 'b', name: '行李箱', icon: 'i-logo-b' },
    { id: 'c', name: '环球定位', icon: 'i-logo-c' },
    { id: 'd', name: '山野日光', icon: 'i-logo-d' }
  ];

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function localInputValue(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  var Rem = App.reminders = {
    list: function () {
      var list = App.db.get('reminders', []) || [];
      // 无效时间统一排到末尾，避免 NaN 影响排序；旧版本或损坏数据也不会让页面崩。
      function ts(v) {
        var n = new Date(v).getTime();
        return isNaN(n) ? Infinity : n;
      }
      return list.slice().sort(function (a, b) {
        var ta = ts(a.time), tb = ts(b.time);
        if (ta === tb) return 0;
        return ta < tb ? -1 : 1;
      });
    },
    add: function (item) {
      var list = App.db.get('reminders', []) || [];
      list.push({
        id: App.uid('rem'),
        title: item.title || '出行提醒',
        note: item.note || '',
        time: item.time,
        guideId: item.guideId || '',
        fired: false,
        createdAt: new Date().toISOString()
      });
      App.db.set('reminders', list);
    },
    remove: function (id) {
      App.db.set('reminders', (App.db.get('reminders', []) || []).filter(function (r) { return r.id !== id; }));
    },
    permission: function () {
      if (!('Notification' in window)) return 'unsupported';
      return window.Notification.permission;
    },
    request: function () {
      if (!('Notification' in window)) {
        App.toast('这个浏览器不支持网页通知，建议导出 .ics 到系统日历', 'warn');
        return Promise.resolve('unsupported');
      }
      return window.Notification.requestPermission().then(function (p) {
        App.toast(p === 'granted' ? '通知已开启，到点会提醒你' : '没有授权，仍会在应用内提示', p === 'granted' ? 'ok' : 'warn');
        App.reload();
        return p;
      });
    },
    notify: function (r) {
      var title = '漫游 · ' + r.title;
      if ('Notification' in window && window.Notification.permission === 'granted') {
        try {
          var n = new window.Notification(title, {
            body: r.note || '时间到啦，准备出发吧。',
            tag: r.id,
            requireInteraction: false
          });
          setTimeout(function () { try { n.close(); } catch (e) { } }, 12000);
        } catch (e) { }
      }
      App.toast('⏰ ' + r.title);
      try {
        var ctx = window.AudioContext || window.webkitAudioContext;
        if (ctx) {
          var ac = new ctx();
          var osc = ac.createOscillator();
          var gain = ac.createGain();
          osc.type = 'sine';
          osc.frequency.value = 880;
          gain.gain.value = 0.0001;
          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start();
          gain.gain.exponentialRampToValueAtTime(0.08, ac.currentTime + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.5);
          osc.stop(ac.currentTime + 0.55);
          setTimeout(function () { try { ac.close(); } catch (err) { } }, 1200);
        }
      } catch (e) { }
    },
    checkDue: function () {
      var list = App.db.get('reminders', []) || [];
      var now = Date.now();
      var changed = false;
      list.forEach(function (r) {
        if (!r.fired && new Date(r.time).getTime() <= now) {
          r.fired = true;
          changed = true;
          Rem.notify(r);
        }
      });
      if (changed) App.db.set('reminders', list);
      return changed;
    },
    startWatcher: function () {
      if (Rem._timer) return;
      Rem._timer = setInterval(function () {
        try { Rem.checkDue(); } catch (e) { }
      }, 30000);
    }
  };

  function remTimeParts(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return { day: '—', time: '--:--', valid: false };
    return {
      day: (d.getMonth() + 1) + '/' + d.getDate(),
      time: pad(d.getHours()) + ':' + pad(d.getMinutes()),
      valid: true
    };
  }

  function untilText(iso) {
    var diff = new Date(iso).getTime() - Date.now();
    if (!isFinite(diff)) return '时间待定';
    if (diff <= 0) return '已到时间';
    var min = Math.round(diff / 60000);
    if (min < 1) return '马上就到';
    if (min < 60) return '还有 ' + min + ' 分钟';
    var h = Math.round(min / 60);
    if (h < 24) return '还有 ' + h + ' 小时';
    return '还有 ' + Math.round(h / 24) + ' 天';
  }

  function reminderListHTML() {
    var list = Rem.list();
    if (!list.length) {
      return App.empty('bell', '还没有提醒', '加一条，或者从已确认的攻略里批量导入');
    }
    return '<div class="rem-list" id="remList">' + list.map(function (r) {
      var t = remTimeParts(r.time);
      return '<div class="rem-item' + (r.fired ? ' done' : '') + '">' +
          '<div class="rem-item__time"><b>' + t.time + '</b>' + t.day + '</div>' +
          '<div class="rem-item__main">' +
            '<strong>' + esc(r.title || '出行提醒') + '</strong>' +
            '<span class="tiny dim">' + esc(untilText(r.time)) + (r.fired ? ' · 已提醒' : '') + '</span>' +
          '</div>' +
          '<button class="icon-btn icon-btn--sm icon-btn--danger" data-rem-del="' + esc(r.id) + '" aria-label="删除提醒">' + App.icon('trash') + '</button>' +
        '</div>';
    }).join('') + '</div>';
  }

  /* ---------- 日程内的「出行贴士」小工具 ---------- */
  // 贴士原先是一个独立页面，现在收进日程页，仍复用 tips 数据与 AI 接口。
  function tipListHTML(items) {
    if (!items || !items.length) return '<p class="tiny dim" style="margin:0">—</p>';
    return '<div class="mini-list">' + items.map(function (x) {
      return '<div class="mini-item"><span class="dot"></span><span>' + esc(x) + '</span></div>';
    }).join('') + '</div>';
  }

  function tipMiniHTML(tip, history) {
    if (!tip) return '';
    var w = tip.weather || {};
    var outfit = (tip.outfit || []).slice(0, 4);
    var reminders = (tip.reminders || []).slice(0, 3);
    return '<div class="tip-mini">' +
        '<div class="tip-mini__head">' +
          '<span class="micro">最新贴士</span>' +
          '<strong>' + esc(tip.destination || '—') + '</strong>' +
          '<span class="tiny dim">' + esc(tip.period || '') + '</span>' +
        '</div>' +
        '<div class="weather-line"><b>' + esc(w.tempRange || '—') + '</b></div>' +
        '<p class="tiny muted" style="margin:0 0 8px">' + esc(w.summary || '出发前再看一眼官方天气。') + '</p>' +
        (outfit.length ? '<div class="tip-mini__chips">' + outfit.map(function (x) {
          return '<span class="tip-mini__chip">' + esc(x) + '</span>';
        }).join('') + '</div>' : '') +
        (reminders.length ? '<div class="tip-mini__list">' + reminders.map(function (x) {
          return '<span>' + App.icon('check') + esc(x) + '</span>';
        }).join('') + '</div>' : '') +
        '<div class="tip-mini__actions">' +
          '<button class="btn btn--quiet btn--sm" data-tip-id="' + esc(tip.id) + '">' + App.icon('arrow') + '完整贴士</button>' +
          '<button class="btn btn--quiet btn--sm" data-copy-tip="' + esc(tip.id) + '">' + App.icon('copy') + '复制</button>' +
          (history && history.length > 1 ? '<button class="btn btn--quiet btn--sm" data-tip-history>' + App.icon('clock') + '往期 ' + (history.length - 1) + '</button>' : '') +
        '</div>' +
      '</div>';
  }

  function tipPanelHTML() {
    var history = App.db.get('tips', []) || [];
    var form = App.db.get('tipForm', { destination: '', period: '', companion: '朋友' });
    var latest = history[0] || null;
    var companions = ['独自', '朋友', '情侣', '带娃', '带父母'].map(function (c) {
      return '<option value="' + c + '"' + (form.companion === c ? ' selected' : '') + '>' + c + '</option>';
    }).join('');

    return '<div class="row row--between" style="margin-bottom:10px">' +
        '<div class="panel-title" style="margin:0">' + App.icon('cloud') + '出行小贴士</div>' +
        '<span class="badge' + (history.length ? ' badge--accent' : '') + '" id="tipCount">' +
          (history.length ? history.length + ' 份' : '随日程') + '</span>' +
      '</div>' +
      '<p class="tiny muted tip-panel__lead">天气、穿搭、行李和容易忘的事，交给阿岚整理。</p>' +
      '<div class="tip-form">' +
        '<label class="field tip-form__full"><span class="label">目的地</span>' +
          '<input type="text" id="tipDest" value="' + esc(form.destination) + '" placeholder="例如：大理" autocomplete="off"></label>' +
        '<label class="field"><span class="label">出行时间</span>' +
          '<input type="text" id="tipPeriod" value="' + esc(form.period) + '" placeholder="11 月中旬"></label>' +
        '<label class="field"><span class="label">同行</span>' +
          '<select id="tipWho">' + companions + '</select></label>' +
        '<button class="btn btn--primary btn--sm tip-form__full" id="tipGo">' + App.icon('spark') + '生成小贴士</button>' +
      '</div>' +
      '<div id="tipResult">' + (latest ? tipMiniHTML(latest, history) : '<div class="tip-panel__empty">' + App.icon('cloud') + '<span>还没有贴士。填一个目的地，先备一份。</span></div>') + '</div>';
  }

  function tipDetailHTML(tip) {
    var w = tip.weather || {};
    return '<div class="tip-grid" style="grid-template-columns:1fr;margin-top:0">' +
        '<div class="tip-col"><h4>' + App.icon('cloud') + '天气与气候</h4>' +
          '<div class="weather-line"><b>' + esc(w.tempRange || '—') + '</b></div>' +
          '<p class="tiny muted">' + esc(w.summary || '') + '</p>' +
          '<p class="tiny">' + esc(w.advice || '') + '</p></div>' +
        '<div class="tip-col"><h4>' + App.icon('sun') + '穿什么</h4>' + tipListHTML(tip.outfit) + '</div>' +
        '<div class="tip-col"><h4>' + App.icon('shield') + '行李清单</h4>' + tipListHTML(tip.packing) + '</div>' +
        '<div class="tip-col"><h4>' + App.icon('bell') + '容易忘的事</h4>' + tipListHTML(tip.reminders) + '</div>' +
        '<div class="tip-col"><h4>' + App.icon('shield') + '安全与当地礼貌</h4>' + tipListHTML((tip.safety || []).concat(tip.local || [])) + '</div>' +
      '</div>';
  }

  function tipHistoryHTML(history) {
    return '<div class="fav-list">' + history.map(function (t) {
      return '<div class="fav-item" data-tip-id="' + esc(t.id) + '" style="cursor:pointer">' +
          '<div class="fav-item__ico">' + App.icon('cloud') + '</div>' +
          '<div class="fav-item__main"><strong>' + esc(t.destination) + '</strong>' +
            '<span>' + esc(t.period || '—') + ' · ' + App.dates.fmt(String(t.createdAt).slice(0, 10)) + '</span></div>' +
          '<div class="row">' + App.icon('arrow') + '</div>' +
        '</div>';
    }).join('') + '</div>';
  }

  function findTip(id) {
    var list = App.db.get('tips', []) || [];
    for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(id)) return list[i];
    return null;
  }

  function mountTips(root) {
    var destEl = root.querySelector('#tipDest');
    if (!destEl) return;
    var periodEl = root.querySelector('#tipPeriod');
    var whoEl = root.querySelector('#tipWho');
    var goBtn = root.querySelector('#tipGo');

    function saveForm() {
      App.db.set('tipForm', {
        destination: destEl.value.trim(),
        period: periodEl.value.trim(),
        companion: whoEl.value
      });
    }

    async function generate() {
      var dest = destEl.value.trim();
      if (!dest) { App.toast('先写下目的地吧', 'warn'); destEl.focus(); return; }
      if (!App.requireAI()) return;
      saveForm();
      App.busy('正在问当地最近的情况…', '整理天气、穿搭、行李和容易踩的坑');
      try {
        var tip = await App.ai.tips({ destination: dest, period: periodEl.value.trim(), companion: whoEl.value });
        var list = App.db.get('tips', []) || [];
        list.unshift(tip);
        App.db.set('tips', list.slice(0, 20));
        var box = root.querySelector('#tipResult');
        if (box) box.innerHTML = tipMiniHTML(tip, list.slice(0, 20));
        var countEl = root.querySelector('#tipCount');
        if (countEl) {
          countEl.textContent = list.length + ' 份';
          countEl.classList.add('badge--accent');
        }
        App.toast('贴士准备好了，出门前再看一遍');
      } catch (err) {
        App.toast(err.message || '生成失败，稍后再试', 'err');
      } finally {
        App.busyHide();
      }
    }

    goBtn.addEventListener('click', generate);
    [destEl, periodEl, whoEl].forEach(function (el) {
      el.addEventListener('change', saveForm);
      el.addEventListener('blur', saveForm);
    });
    destEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); generate(); } });
  }

  // 详情、往期与复制都放在 document 上，这样弹窗里的按钮也能响应。
  App.delegate(document, 'click', '[data-tip-id]', function (e, btn) {
    var tip = findTip(btn.dataset.tipId);
    if (!tip) return;
    App.modal({ title: tip.destination + ' · 出行贴士', body: tipDetailHTML(tip) });
  });

  App.delegate(document, 'click', '[data-tip-history]', function (e, btn) {
    e.stopPropagation();
    var list = App.db.get('tips', []) || [];
    if (!list.length) return;
    App.modal({ title: '往期出行贴士', body: tipHistoryHTML(list) });
  });

  App.delegate(document, 'click', '[data-copy-tip]', function (e, btn) {
    e.stopPropagation();
    var tip = findTip(btn.dataset.copyTip);
    if (!tip) return;
    var w = tip.weather || {};
    var lines = [tip.destination + ' 出行小贴士', '天气：' + (w.tempRange || '') + ' ' + (w.summary || '')];
    lines.push('穿搭：' + (tip.outfit || []).join('；'));
    lines.push('行李：' + (tip.packing || []).join('、'));
    lines.push('提醒：' + (tip.reminders || []).join('；'));
    var text = lines.join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { App.toast('清单已复制'); }, function () { App.toast('复制失败，可手动选中', 'warn'); });
    } else {
      App.toast('当前环境不支持自动复制', 'warn');
    }
  });

  App.registerView('schedule', {
    render: function () {
      var list = Rem.list();
      var perm = Rem.permission();
      var permText = perm === 'granted' ? '已开启' : perm === 'denied' ? '被浏览器拒绝' : perm === 'unsupported' ? '不支持' : '未开启';
      var permClass = perm === 'granted' ? 'badge--ok' : perm === 'denied' ? 'badge' : 'badge--accent';
      var next = new Date();
      next.setMinutes(0, 0, 0);
      next.setHours(next.getHours() + 1);

      return '<section class="view-head">' +
          '<div><p class="kicker">SCHEDULE · 到点叫你</p>' +
            '<h1 class="display">别错过，<br>你替自己安排的好时光。</h1>' +
            '<p class="lede">页面开着时，到点会弹一条系统通知；想要更稳的提醒，把日程导出成 .ics 导入手机日历。</p></div>' +
          '<div class="head-stamp"><div class="stamp"><b>' + list.length + '</b>ALERTS<br>SET</div></div>' +
        '</section>' +

        '<div class="split">' +
          '<div class="stack">' +
            '<div class="card">' +
              '<div class="panel-title">' + App.icon('bell') + '加一条提醒</div>' +
              '<div class="form-grid">' +
                '<label class="field field--full"><span class="label">提醒内容</span>' +
                  '<input type="text" id="remTitle" placeholder="例如：去故宫，记得带身份证" autocomplete="off"></label>' +
                '<label class="field"><span class="label">提醒时间</span>' +
                  '<input type="datetime-local" id="remTime" value="' + localInputValue(next) + '"></label>' +
                '<div class="field" style="justify-content:flex-end">' +
                  '<button class="btn btn--primary btn--block" id="remAdd" style="height:42px">' + App.icon('plus') + '加入提醒</button></div>' +
              '</div>' +
            '</div>' +
            '<div class="card">' +
              '<div class="row row--between" style="margin-bottom:12px">' +
                '<div class="panel-title" style="margin:0">' + App.icon('clock') + '提醒列表</div>' +
                '<div class="row"><button class="btn btn--ghost btn--sm" id="remImport">' + App.icon('calendar') + '从攻略导入</button></div>' +
              '</div>' +
              '<div id="remListWrap">' + reminderListHTML() + '</div>' +
            '</div>' +
          '</div>' +

          '<div class="stack">' +
            '<div class="card tip-panel">' + tipPanelHTML() + '</div>' +
            '<div class="card">' +
              '<div class="panel-title">' + App.icon('shield') + '通知状态</div>' +
              '<div class="row row--between"><span class="tiny muted">浏览器通知权限</span><span class="badge ' + permClass + '">' + permText + '</span></div>' +
              '<p class="hint" style="margin-top:10px">网页通知需要 HTTPS 或 localhost，并且要保持页面在后台运行。手机切到别的应用后，浏览器可能会暂停计时。</p>' +
              '<button class="btn btn--ghost btn--sm" id="permBtn" style="margin-top:12px">' + App.icon('bell') + (perm === 'granted' ? '重新授权' : '开启通知') + '</button>' +
              '<div class="row" style="margin-top:8px"><button class="btn btn--quiet btn--sm" id="testNotify">发一条测试通知</button></div>' +
            '</div>' +
            '<div class="card">' +
              '<div class="panel-title">' + App.icon('download') + '导出到系统日历</div>' +
              '<p class="tiny muted" style="margin:0 0 12px">把提醒导出为 .ics，用手机日历打开导入，就能像闹钟一样提醒，关掉浏览器也不影响。</p>' +
              '<button class="btn btn--primary btn--block" id="icsRem">' + App.icon('download') + '导出提醒（.ics）</button>' +
              '<div class="hr"></div>' +
              '<p class="tiny dim" style="margin:0">已确认的攻略也可以在详情页一次性导出全部行程。</p>' +
            '</div>' +
          '</div>' +
        '</div>';
    },

    mount: function (root) {
      mountTips(root);

      function refresh() {
        var wrap = document.getElementById('remListWrap');
        if (wrap) wrap.innerHTML = reminderListHTML();
      }

      root.querySelector('#remAdd').addEventListener('click', function () {
        var title = (root.querySelector('#remTitle').value || '').trim();
        var time = root.querySelector('#remTime').value;
        if (!title) { App.toast('写一下要提醒什么', 'warn'); return; }
        if (!time) { App.toast('选一个时间', 'warn'); return; }
        Rem.add({ title: title, time: new Date(time).toISOString() });
        root.querySelector('#remTitle').value = '';
        refresh();
        App.toast('提醒加好了，到点会叫你');
        if (Rem.permission() === 'default') App.toast('记得开启浏览器通知，才能收到弹窗', 'warn');
      });

      root.querySelector('#permBtn').addEventListener('click', function () {
        Rem.request();
      });

      root.querySelector('#testNotify').addEventListener('click', function () {
        if (Rem.permission() !== 'granted') {
          App.toast('先开启通知权限，才能测试', 'warn');
          return;
        }
        try {
          new window.Notification('漫游 · 测试通知', { body: '如果你看到这条，说明通知是通的。祝旅途顺利呀。' });
        } catch (e) { App.toast('这条浏览器不让弹通知', 'warn'); }
      });

      root.querySelector('#icsRem').addEventListener('click', function () {
        var list = App.db.get('reminders', []) || [];
        if (!list.length) { App.toast('还没有提醒可以导出', 'warn'); return; }
        var n = App.exportRemindersICS(list);
        if (n) App.toast('已导出 ' + n + ' 条提醒，用日历打开导入');
      });

      App.delegate(root, 'click', '[data-rem-del]', function (e, btn) {
        Rem.remove(btn.dataset.remDel);
        refresh();
        App.toast('提醒已删除');
      });

      root.querySelector('#remImport').addEventListener('click', openImport);

      function openImport() {
        var guides = App.db.get('guides', []) || [];
        if (!guides.length) {
          App.toast('还没有确认的攻略，先去规划一份吧', 'warn');
          return;
        }
        var body = '<p class="tiny muted" style="margin:0 0 12px">会根据攻略里的每个安排，建立「提前 30 分钟」的提醒。</p>' +
          '<div class="fav-list">' + guides.map(function (g) {
            var evCount = App.guideEvents(g).length;
            return '<div class="fav-item">' +
                '<div class="fav-item__ico">' + esc(g.coverEmoji || '🧭') + '</div>' +
                '<div class="fav-item__main"><strong>' + esc(g.title || g.destination) + '</strong>' +
                  '<span>' + evCount + ' 个安排' + (g.meta && g.meta.startDate ? ' · ' + App.dates.fmtFull(g.meta.startDate) + ' 出发' : '') + '</span></div>' +
                '<button class="btn btn--ghost btn--sm" data-import="' + esc(g.id) + '">导入</button>' +
              '</div>';
          }).join('') + '</div>';
        var m = App.modal({ title: '从攻略导入日程', body: body });
        App.delegate(m.body, 'click', '[data-import]', function (e, btn) {
          var g = null;
          guides.forEach(function (x) { if (x.id === btn.dataset.import) g = x; });
          if (!g) return;
          var events = App.guideEvents(g);
          events.forEach(function (ev) {
            Rem.add({
              title: ev.title,
              note: ev.description,
              time: new Date(ev.start.getTime() - 30 * 60000).toISOString(),
              guideId: g.id
            });
          });
          m.close();
          refresh();
          App.toast('从攻略导入了 ' + events.length + ' 条提醒');
        });
      }
    }
  });

  var PRESETS = [
    { id: 'openai', name: 'OpenAI', endpoint: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
    { id: 'deepseek', name: 'DeepSeek', endpoint: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
    { id: 'kimi', name: 'Kimi', endpoint: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k' },
    { id: 'qwen', name: '通义千问', endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus' },
    { id: 'zhipu', name: '智谱', endpoint: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash' },
    { id: 'ollama', name: '本地 Ollama', endpoint: 'http://localhost:11434/v1', model: 'qwen2.5:7b' }
  ];

  var DATA_KEYS = ['settings', 'form', 'draft', 'guides', 'favorites', 'destinations', 'tips', 'tipForm', 'trips', 'moments', 'reminders', 'lastInput'];

  App.registerView('settings', {
    render: function () {
      var s = App.settings();
      var size = (App.db.size() / 1024).toFixed(1);
      var theme = document.documentElement.getAttribute('data-theme') || 'dawn';
      var presetHtml = PRESETS.map(function (p) {
        return '<button class="chip" data-preset="' + p.id + '">' + esc(p.name) + '</button>';
      }).join('');

      return '<section class="view-head">' +
          '<div><p class="kicker">SETTINGS · 只属于你</p>' +
            '<h1 class="display">把你的接口，<br>只留在这台设备。</h1>' +
            '<p class="lede">漫游没有服务器、没有账号。API Key 只写进浏览器的本地存储，除了你填的接口地址，不会发往任何地方。</p></div>' +
          '<div class="head-stamp"><div class="stamp"><b>私有</b>LOCAL<br>ONLY</div></div>' +
        '</section>' +

        '<div class="settings-grid">' +
          '<div class="stack">' +
            '<section class="card">' +
              '<div class="panel-title">' + App.icon('key') + 'AI 接口（OpenAI 兼容）</div>' +
              '<div class="stack" style="gap:14px">' +
                '<label class="field"><span class="label">Base URL</span>' +
                  '<input type="url" id="setEndpoint" value="' + esc(s.endpoint) + '" placeholder="https://api.openai.com/v1" autocomplete="off" spellcheck="false">' +
                  '<span class="hint">填到 /v1 即可，会自动补上 /chat/completions。</span></label>' +
                '<label class="field"><span class="label">API Key</span>' +
                  '<div class="pw-wrap"><input type="password" id="setKey" value="' + esc(s.apiKey) + '" placeholder="sk-..." autocomplete="off" spellcheck="false">' +
                  '<button type="button" class="pw-toggle" id="pwToggle">显示</button></div>' +
                  '<span class="hint">只保存在本机 localStorage，不会上传。公用电脑用完请清空。</span></label>' +
                '<div class="form-grid">' +
                  '<label class="field"><span class="label">模型名</span>' +
                    '<input type="text" id="setModel" value="' + esc(s.model) + '" placeholder="gpt-4o-mini" autocomplete="off" spellcheck="false"></label>' +
                  '<label class="field"><span class="label">温度（0–2）</span>' +
                    '<input type="number" id="setTemp" min="0" max="2" step="0.1" value="' + esc(s.temperature) + '"></label>' +
                '</div>' +
              '</div>' +
              '<div class="chips" style="margin-top:14px">' + presetHtml + '</div>' +
              '<div class="row row--wrap" style="margin-top:16px">' +
                '<button class="btn btn--primary" id="testBtn">' + App.icon('spark') + '测试连接</button>' +
                '<span class="tiny dim">会发一条很短的消息</span>' +
              '</div>' +
              '<div class="note" style="margin-top:16px"><span>' + App.icon('shield') + '</span>' +
                '<span>注意：部分服务商禁止浏览器直连（CORS 限制），会提示「连不上」。这不是你的 Key 的问题，可以换一个允许跨域的服务，或自建一个代理接口。</span></div>' +
            '</section>' +

            '<section class="card">' +
              '<div class="panel-title">' + App.icon('sun') + '界面风格</div>' +
              '<div class="theme-pick">' +
                '<button type="button" class="theme-card' + (theme === 'dawn' ? ' is-active' : '') + '" data-theme-card="dawn">' +
                  '<div class="theme-card__preview dawn"></div>' +
                  '<div class="theme-card__label"><span>晨雾 · 纸质手帐</span>' + App.icon('check') + '</div></button>' +
                '<button type="button" class="theme-card' + (theme === 'night' ? ' is-active' : '') + '" data-theme-card="night">' +
                  '<div class="theme-card__preview night"></div>' +
                  '<div class="theme-card__label"><span>夜航 · 登机牌</span>' + App.icon('check') + '</div></button>' +
              '</div>' +
              '<p class="hint" style="margin-top:12px">两套风格共用同一套内容，随时切换。左侧栏底部也能一键换。</p>' +
            '</section>' +

            '<section class="card">' +
              '<div class="panel-title">' + App.icon('spark') + '品牌 Logo</div>' +
              '<p class="tiny muted" style="margin:0 0 12px">挑一个更像你的旅行标记，立即应用到左侧品牌区和浏览器图标。</p>' +
              '<div class="logo-pick">' + LOGO_OPTIONS.map(function (o) {
                var active = (s.logo || 'a') === o.id;
                return '<button type="button" class="logo-card' + (active ? ' is-active' : '') + '" data-logo="' + o.id + '">' +
                  '<svg class="logo-card__ico"><use href="#' + o.icon + '"></use></svg>' +
                  '<span>' + o.name + '</span></button>';
              }).join('') + '</div>' +
            '</section>' +

            '<section class="card">' +
              '<div class="panel-title">' + App.icon('bell') + '通知</div>' +
              '<div class="switch-row">' +
                '<div><strong style="font-size:13.5px">允许应用内提醒</strong><p class="hint" style="margin:2px 0 0">页面开着时，到点弹出系统通知</p></div>' +
                '<label class="switch"><input type="checkbox" id="setNotify"' + (s.notify ? ' checked' : '') + '><span></span></label>' +
              '</div>' +
              '<button class="btn btn--ghost btn--sm" id="permBtn2">' + App.icon('bell') + '请求浏览器通知权限</button>' +
              '<p class="hint" style="margin-top:10px">更可靠的闹钟，请到「日程」页导出 .ics 导入系统日历。</p>' +
            '</section>' +
          '</div>' +

          '<div class="stack">' +
            '<section class="card">' +
              '<div class="panel-title">' + App.icon('shield') + '数据</div>' +
              '<div class="row row--between" style="margin-bottom:10px"><span class="tiny muted">本地占用</span><span class="num tiny">' + size + ' KB</span></div>' +
              '<p class="tiny muted" style="margin:0 0 14px">攻略、收藏、足迹和照片都保存在这台设备的浏览器里，换设备不会同步。</p>' +
              '<div class="stack" style="gap:8px">' +
                '<button class="btn btn--ghost btn--block" id="backupBtn">' + App.icon('download') + '导出备份（JSON）</button>' +
                '<button class="btn btn--ghost btn--block" id="restoreBtn">' + App.icon('upload') + '导入备份</button>' +
                '<button class="btn btn--danger btn--block" id="clearBtn">' + App.icon('trash') + '清空所有数据</button>' +
              '</div>' +
            '</section>' +

            '<section class="card">' +
              '<div class="panel-title">' + App.icon('compass') + '关于漫游</div>' +
              '<p class="tiny muted" style="margin:0 0 12px">一个纯前端的小应用：没有服务器、没有账号、没有埋点。AI 接口由你提供，内容由你保管。</p>' +
              '<div class="mini-list">' +
                '<div class="mini-item"><span class="dot"></span><span>AI 人格「阿岚」· 资深旅行策划</span></div>' +
                '<div class="mini-item"><span class="dot"></span><span>两套界面 · 晨雾 / 夜航</span></div>' +
                '<div class="mini-item"><span class="dot"></span><span>Word 导出 · .ics 日程 · 足迹地图</span></div>' +
              '</div>' +
              '<p class="tiny dim" style="margin:16px 0 0">所有票价、开放时间与政策信息仅供参考，请以官方最新公告为准。</p>' +
            '</section>' +
          '</div>' +
        '</div>';
    },

    mount: function (root) {
      var endpoint = root.querySelector('#setEndpoint');
      var key = root.querySelector('#setKey');
      var model = root.querySelector('#setModel');
      var temp = root.querySelector('#setTemp');

      function saveAll() {
        App.saveSettings({
          endpoint: (endpoint.value || '').trim(),
          apiKey: (key.value || '').trim(),
          model: (model.value || '').trim(),
          temperature: Math.max(0, Math.min(2, Number(temp.value) || 0.7))
        });
        if (endpoint.value.trim() && key.value.trim()) App.setAiStatus('idle', '已配置');
      }

      [endpoint, key, model, temp].forEach(function (el) {
        el.addEventListener('change', saveAll);
        el.addEventListener('blur', saveAll);
      });

      root.querySelector('#pwToggle').addEventListener('click', function () {
        var show = key.type === 'password';
        key.type = show ? 'text' : 'password';
        this.textContent = show ? '隐藏' : '显示';
      });

      App.delegate(root, 'click', '[data-preset]', function (e, btn) {
        var p = null;
        PRESETS.forEach(function (x) { if (x.id === btn.dataset.preset) p = x; });
        if (!p) return;
        endpoint.value = p.endpoint;
        model.value = p.model;
        saveAll();
        App.toast('已填入 ' + p.name + ' 的默认地址与模型，再补上 Key 就好');
        if (p.id === 'ollama') App.toast('本地 Ollama 的 Key 随便填一个字母即可', 'warn');
      });

      var testBtn = root.querySelector('#testBtn');
      testBtn.addEventListener('click', async function () {
        saveAll();
        if (!endpoint.value.trim() || !key.value.trim() || !model.value.trim()) {
          App.toast('先把地址、Key、模型都填上', 'warn');
          return;
        }
        testBtn.disabled = true;
        App.setAiStatus('idle', '测试中');
        try {
          var reply = await App.ai.test();
          App.toast('连接正常：' + (reply || '通了'));
          App.setAiStatus('ok', '已连接');
        } catch (err) {
          App.setAiStatus('err', '连接失败');
          App.toast(err.message || '连接失败', 'err');
        } finally {
          testBtn.disabled = false;
        }
      });

      App.delegate(root, 'click', '[data-theme-card]', function (e, btn) {
        var t = btn.dataset.themeCard;
        App.applyTheme(t);
        App.$$('[data-theme-card]', root).forEach(function (b) {
          b.classList.toggle('is-active', b.dataset.themeCard === t);
        });
        App.toast(t === 'night' ? '换成夜航了' : '换成晨雾了');
      });

      App.delegate(root, 'click', '[data-logo]', function (e, btn) {
        var key = btn.dataset.logo;
        App.saveSettings({ logo: key });
        App.applyLogo(key);
        App.$$('[data-logo]', root).forEach(function (b) {
          b.classList.toggle('is-active', b.dataset.logo === key);
        });
        App.toast('已应用新的品牌标记');
      });

      root.querySelector('#setNotify').addEventListener('change', function () {
        App.saveSettings({ notify: this.checked });
      });

      root.querySelector('#permBtn2').addEventListener('click', function () { Rem.request(); });

      root.querySelector('#backupBtn').addEventListener('click', function () {
        var data = {};
        DATA_KEYS.forEach(function (k) {
          var v = App.db.get(k, undefined);
          if (v !== undefined) data[k] = v;
        });
        if (data.settings) {
          data.settings = JSON.parse(JSON.stringify(data.settings));
          delete data.settings.apiKey;
        }
        var payload = { app: 'roamly', version: 1, exportedAt: new Date().toISOString(), data: data, note: '备份不含 API Key，导入后请重新填写' };
        var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        App.download('漫游备份-' + App.dates.iso(new Date()) + '.json', blob);
        App.toast('备份已导出（不含 API Key）');
      });

      root.querySelector('#restoreBtn').addEventListener('click', function () {
        var input = document.createElement('input');
        input.type = 'file';
        input.accept = 'application/json,.json';
        input.style.display = 'none';
        document.body.appendChild(input);
        input.addEventListener('change', function () {
          var file = input.files && input.files[0];
          if (!file) { input.remove(); return; }
          var reader = new FileReader();
          reader.onload = function () {
            try {
              var payload = JSON.parse(reader.result);
              if (!payload || payload.app !== 'roamly' || !payload.data) throw new Error('不是漫游的备份文件');
              var currentKey = App.settings().apiKey;
              DATA_KEYS.forEach(function (k) {
                if (payload.data[k] !== undefined) App.store.set(k, payload.data[k]);
              });
              if (payload.data.settings) {
                var merged = App.settings();
                merged.apiKey = currentKey;
                App.store.set('settings', merged);
              }
              App.toast('备份已恢复，API Key 需要重新确认一下');
              setTimeout(function () { window.location.reload(); }, 600);
            } catch (err) {
              App.toast('导入失败：' + (err.message || '文件格式不对'), 'err');
            }
            input.remove();
          };
          reader.onerror = function () { App.toast('读取文件失败', 'err'); input.remove(); };
          reader.readAsText(file, 'utf-8');
        });
        input.click();
      });

      root.querySelector('#clearBtn').addEventListener('click', function () {
        App.confirm({
          title: '清空所有本地数据？',
          text: '攻略、收藏、足迹、照片和接口设置都会被删除，而且无法恢复。建议先导出备份。',
          okText: '确认清空',
          danger: true
        }).then(function (ok) {
          if (!ok) return;
          DATA_KEYS.forEach(function (k) { App.store.remove(k); });
          App.toast('已清空，正在重新开始');
          setTimeout(function () { window.location.reload(); }, 600);
        });
      });
    }
  });

})(window, document);