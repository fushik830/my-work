(function (window, document) {
  'use strict';

  /**
   * 足迹地图视图
   * 设计要点：
   * 1. 地图始终使用深色底图：城市点亮用「夜光青」，国家范围用青蓝，保持同一色系；
   * 2. 地图、底部操作坞、统计面板与点亮清单使用同一组颜色，避免区块之间割裂；
   * 3. 所有点亮状态以 App.db 中的 trips 为准，地图图层只负责把状态映射成颜色。
   */

  var App = window.App;
  var esc = App.esc;
  // 桌面默认看全中国；窄屏会在 initMap 中换成更远的视野。
  var CHINA_VIEW = { center: [35.2, 104.0], zoom: 4 };

  function trips() { return App.db.get('trips', []) || []; }
  function moments() { return App.db.get('moments', []) || []; }
  function saveTrips(list) { return App.db.set('trips', list); }
  function cityTrips() {
    return trips().filter(function (t) { return (t.type || 'city') !== 'country'; });
  }

  // 点亮进度只在一处计算，保证地图 HUD 与统计面板始终一致。
  function progressInfo() {
    var cities = cityTrips().length;
    var total = 0;
    try {
      total = window.ROAMLY_GEO && window.ROAMLY_GEO.china && window.ROAMLY_GEO.china.features
        ? window.ROAMLY_GEO.china.features.length : 0;
    } catch (err) { }
    var pct = total ? Math.min(100, Math.round(cities / total * 1000) / 10) : 0;
    return { cities: cities, total: total, pct: pct };
  }

  function isLit(type, id) {
    var list = trips();
    for (var i = 0; i < list.length; i++) {
      if ((list[i].type || 'city') === type && String(list[i].id) === String(id)) return true;
    }
    return false;
  }

  function removeTrip(type, id) {
    var list = trips().filter(function (t) {
      return !((t.type || 'city') === type && String(t.id) === String(id));
    });
    return saveTrips(list);
  }

  function litCount() { return trips().length; }

  function hudHTML() {
    var list = trips();
    var cityCount = list.filter(function (t) { return (t.type || 'city') !== 'country'; }).length;
    var countryCount = list.filter(function (t) { return t.type === 'country'; }).length;
    var last = list.length ? list[0] : null;
    var prog = progressInfo();
    return '<div class="map-hud__top">' +
        '<span class="map-hud__label">LIT</span>' +
        '<b>' + list.length + '</b>' +
      '</div>' +
      '<div class="map-hud__sub">' + cityCount + ' 座城市 · ' + countryCount + ' 个国家</div>' +
      '<div class="map-hud__last">' + (last ? '最近点亮 · ' + esc(last.name) : '点击地图上任意城市') + '</div>' +
      '<div class="map-hud__bar"><i style="width:' + prog.pct + '%"></i></div>';
  }

  // 地图下方常驻的操作坞：未选中城市时展示三步引导与随机点亮入口。
  function dockIdleHTML() {
    return '<div class="dock">' +
        '<div class="dock__steps">' +
          '<span class="dock__step"><i>1</i>找到城市</span>' +
          '<span class="dock__step"><i>2</i>点击点亮</span>' +
          '<span class="dock__step"><i>3</i>在下方管理</span>' +
        '</div>' +
        '<button class="btn btn--ghost btn--sm" data-random-lit>' + App.icon('spark') + '随机点亮一座</button>' +
      '</div>';
  }

  function shortDate(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return (d.getMonth() + 1) + '/' + d.getDate();
  }

  // 统计面板：把四项数据收进同一张卡，内部用细分隔线，避免四张卡各说各话。
  function statsHTML() {
    var list = trips();
    var cities = cityTrips();
    var countries = list.filter(function (t) { return t.type === 'country'; });
    var regions = {};
    cities.forEach(function (t) { if (t.province) regions[t.province] = true; });
    countries.forEach(function (t) { regions[t.name] = true; });
    var last = list.length ? list[0].litAt : null;
    var prog = progressInfo();

    return '<div class="card foot-summary">' +
        '<div class="foot-summary__head">' +
          '<div>' +
            '<p class="kicker" style="margin-bottom:5px">YOUR ATLAS</p>' +
            '<h2 class="display-sm">' + (cities.length ? '已经点亮 ' + cities.length + ' 座城市' : '地图还等着第一笔颜色') + '</h2>' +
          '</div>' +
          '<span class="badge badge--accent">' + (prog.total ? '中国 ' + prog.pct + '%' : '实时统计') + '</span>' +
        '</div>' +
        '<div class="lit-board" id="litBoard">' +
          '<div class="lit-stat"><b>' + cities.length + '</b><span>点亮的城市</span></div>' +
          '<div class="lit-stat"><b>' + Object.keys(regions).length + '</b><span>覆盖省份 / 国家</span></div>' +
          '<div class="lit-stat"><b>' + shortDate(last) + '</b><span>最近一次点亮</span></div>' +
          '<div class="lit-stat"><b>' + moments().length + '</b><span>旅行时刻</span></div>' +
        '</div>' +
        '<div class="foot-progress">' +
          '<div class="foot-progress__bar"><i style="width:' + prog.pct + '%"></i></div>' +
          '<span class="foot-progress__hint">' + (prog.total ? prog.cities + ' / ' + prog.total + ' 个地级市已点亮' : '点亮第一座城市，进度就会开始') + '</span>' +
        '</div>' +
      '</div>';
  }

  function cloudHTML() {
    var list = trips();
    if (!list.length) {
      return '<div class="foot-empty" id="cityCloud">' +
          App.icon('pin') +
          '<div><strong>还没有点亮任何地方</strong>' +
          '<p>点击地图上的城市区块，或用搜索框输入「杭州」「京都」快速定位。</p></div>' +
        '</div>';
    }
    return '<div class="city-cloud" id="cityCloud">' + list.map(function (t) {
      var icon = t.type === 'country' ? '🌍' : '📍';
      return '<span class="city-pill">' + icon + ' ' + esc(t.name) +
        (t.province && t.province !== t.name ? '<span class="tiny dim">' + esc(t.province) + '</span>' : '') +
        '<button data-unlit="' + esc(t.type || 'city') + ':' + esc(t.id) + '" aria-label="熄灭' + esc(t.name) + '">' + App.icon('close') + '</button></span>';
    }).join('') + '</div>';
  }

  var CONGRATS_CITY = [
    '第 {n} 次把「想去」变成「去过」。{place} 的风，现在也算吹过你了。',
    '{place} 在地图上亮了。愿你记得那天的光、走累的脚，和突然想吃的那一口。',
    '又点亮一座城。旅行不会解决所有问题，但它会让你换个角度看它们。',
    '{place}，第 {n} 个足迹。地图不会说话，但它记得你走过。'
  ];
  var CONGRATS_COUNTRY = [
    '{place} 的范围亮起来了。第 {n} 个足迹，世界又大了一点。',
    '你到过 {place}。地图记得，你也记得。',
    '{place}，在地图上留了一块颜色。下一次，再去更远一点。'
  ];

  function showCongrats(name, type) {
    var box = document.getElementById('congratsBox');
    if (!box) return;
    var count = type === 'country' ? trips().length : cityTrips().length;
    var pool = type === 'country' ? CONGRATS_COUNTRY : CONGRATS_CITY;
    var line = pool[Math.floor(Math.random() * pool.length)]
      .replace(/\{place\}/g, name)
      .replace(/\{n\}/g, String(count));
    box.innerHTML = '<div class="card congrats" style="margin-top:16px">' +
        '<span class="seal">🎊</span>' +
        '<p class="kicker" style="margin-bottom:8px">NEW PIN · 第 ' + count + (type === 'country' ? ' 个足迹' : ' 座城市') + '</p>' +
        '<h3>' + esc(name) + '，点亮了。</h3>' +
        '<p>' + esc(line) + '</p>' +
        '<div class="row" style="margin-top:14px">' +
          '<button class="btn btn--ghost btn--sm" data-congrats-close>收下这句话</button>' +
          '<button class="btn btn--quiet btn--sm" data-moment-open>顺手记一张旅行时刻</button>' +
        '</div>' +
      '</div>';
  }

  function refreshStats() {
    var board = document.getElementById('litBoardWrap');
    if (board) board.innerHTML = statsHTML();
    var cloud = document.getElementById('cityCloudWrap');
    if (cloud) cloud.innerHTML = cloudHTML();
    var stamp = document.getElementById('footStamp');
    if (stamp) stamp.innerHTML = '<b>' + litCount() + '</b>PINS<br>LIT';
    var hud = document.getElementById('mapHud');
    if (hud) hud.innerHTML = hudHTML();
  }

  function momentGridHTML() {
    var list = moments();
    return '<button class="upload-card" id="momentUpload" type="button">' +
        App.icon('camera') +
        '<span>加一张旅行时刻</span>' +
        '<span class="micro" style="letter-spacing:.04em">照片只存在这台设备</span>' +
      '</button>' +
      list.map(function (m) {
        return '<div class="moment" data-moment="' + esc(m.id) + '">' +
            '<img src="' + esc(m.image) + '" alt="' + esc(m.title) + '" loading="lazy">' +
            '<button class="icon-btn icon-btn--sm moment__del" data-moment-del="' + esc(m.id) + '" aria-label="删除">' + App.icon('trash') + '</button>' +
            '<div class="moment__cap"><strong>' + esc(m.title) + '</strong><span>' + esc(m.date || '') + (m.note ? ' · ' + esc(m.note) : '') + '</span></div>' +
          '</div>';
      }).join('');
  }

  var Geo = App.geo = App.geo || {};
  Geo.loading = null;

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('地理数据加载失败：' + src)); };
      document.head.appendChild(s);
    });
  }

  Geo.ensure = function () {
    var g = window.ROAMLY_GEO || {};
    if (g.china && g.world) return Promise.resolve();
    if (Geo.loading) return Geo.loading;
    Geo.loading = loadScript('assets/geo/world.js')
      .then(function () { return loadScript('assets/geo/china.js'); })
      .catch(function (err) {
        Geo.loading = null;
        throw err;
      });
    return Geo.loading;
  };

  function migrateTrips() {
    var geo = window.ROAMLY_GEO;
    if (!geo || !geo.china || !geo.china.features) return;
    var feats = geo.china.features;
    var list = trips();
    var changed = false;
    list.forEach(function (t) {
      if (!t.type) { t.type = 'city'; changed = true; }
      if (!t.id) {
        var found = null;
        for (var i = 0; i < feats.length; i++) {
          var n = feats[i].properties.name || '';
          if (n === t.name || n.indexOf(t.name) === 0) { found = feats[i]; break; }
        }
        if (!found && window.App.data) {
          var c = App.data.cityById(t.cityId);
          if (c) {
            for (var j = 0; j < feats.length; j++) {
              if ((feats[j].properties.name || '').indexOf(c.name) === 0) { found = feats[j]; break; }
            }
          }
        }
        if (found) {
          t.id = String(found.properties.id);
          t.name = found.properties.name;
          t.province = found.properties.province;
          changed = true;
        }
      }
      if (t.type === 'city' && !t.province) {
        for (var k = 0; k < feats.length; k++) {
          if (String(feats[k].properties.id) === String(t.id)) {
            t.province = feats[k].properties.province;
            changed = true;
            break;
          }
        }
      }
    });
    if (changed) saveTrips(list);
  }

  function mapFail(root, message) {
    var shell = root.querySelector('#mapShell');
    if (!shell) return;
    shell.classList.add('map-shell--error');
    var canvas = shell.querySelector('#mapCanvas');
    if (canvas) canvas.innerHTML = '';
    var loading = shell.querySelector('#mapLoading');
    if (loading) loading.remove();
    var box = document.createElement('div');
    box.className = 'map-error';
    box.innerHTML = App.icon('globe') +
      '<strong>地图没加载出来</strong>' +
      '<span>' + esc(message || '检查一下网络，或刷新页面再试') + '</span>' +
      '<button class="btn btn--sm" data-map-retry>再试一次</button>';
    shell.appendChild(box);
  }

  App.registerView('footprint', {
    render: function () {
      var count = litCount();
      return '<section class="view-head">' +
          '<div><p class="kicker">FOOTPRINT · 夜色里的世界地图</p>' +
            '<h1 class="display">点一下城市，<br>让它在夜色里亮起来。</h1>' +
            '<p class="lede">深色底图上的每一次点击都是一次抵达。中国境内按地级市划分，境外按国家范围点亮；点亮的城市会换成明亮的颜色并留下名字，再点一次即可熄灭。</p></div>' +
          '<div class="head-stamp"><div class="stamp" id="footStamp"><b>' + count + '</b>PINS<br>LIT</div></div>' +
        '</section>' +

        // 地图与操作坞作为一个整体，避免地图、提示、统计三块彼此割裂。
        '<div class="map-stage">' +
          '<div class="map-shell" id="mapShell">' +
            '<div id="mapCanvas" aria-label="世界足迹地图"></div>' +
            '<div class="map-toolbar">' +
              '<div class="map-search">' +
                '<input type="search" id="citySearch" placeholder="搜城市：杭州 / 成都 / 日本" autocomplete="off">' +
                '<button class="map-search__btn" id="citySearchBtn" aria-label="搜索">' + App.icon('search') + '</button>' +
              '</div>' +
              '<div class="map-tools">' +
                '<button class="map-btn" data-map="out" aria-label="缩小">−</button>' +
                '<button class="map-btn" data-map="in" aria-label="放大">+</button>' +
                '<button class="map-btn map-btn--text" data-map="reset">回到中国</button>' +
              '</div>' +
            '</div>' +
            '<div class="map-hud" id="mapHud">' + hudHTML() + '</div>' +
            '<div class="map-legend">' +
              '<span><i class="map-dot map-dot--lit"></i>城市</span>' +
              '<span><i class="map-dot map-dot--country"></i>国家范围</span>' +
              '<span><i class="map-dot"></i>点击点亮</span>' +
              '<span class="map-legend__hint">滚轮缩放已关闭，用 + / −</span>' +
            '</div>' +
            '<div class="map-loading" id="mapLoading"><i class="map-loading__spin"></i><span>正在铺开夜色地图…</span></div>' +
          '</div>' +
          '<div class="map-dock" id="mapHint">' + dockIdleHTML() + '</div>' +
        '</div>' +

        '<div id="litBoardWrap">' + statsHTML() + '</div>' +
        '<div id="congratsBox"></div>' +

        '<section class="foot-section">' +
          '<div class="section-head">' +
            '<div><h2 class="section-title">' + App.icon('pin') + '点亮清单</h2>' +
            '<p class="section-sub">点标签上的 × 可以熄灭，统计会同步更新</p></div>' +
            '<span class="badge">共 ' + count + ' 个足迹</span>' +
          '</div>' +
          '<div class="card foot-panel" id="cityCloudWrap">' + cloudHTML() + '</div>' +
        '</section>' +

        '<section class="foot-section">' +
          '<div class="section-head">' +
            '<div><h2 class="section-title">' + App.icon('camera') + '旅行时刻</h2>' +
            '<p class="section-sub">存几张当时的照片，配一句话</p></div>' +
            '<span class="badge">只存本机</span>' +
          '</div>' +
          '<div class="moment-grid" id="momentGrid">' + momentGridHTML() + '</div>' +
        '</section>' +

        '<div class="note foot-note"><span>' + App.icon('shield') + '</span>' +
          '<span>照片会压缩后保存在浏览器本地，不会上传。地图底图来自高德，边界数据来自 DataV.GeoAtlas，仅供旅行记录参考，不作为行政边界依据。</span></div>';
    },

    mount: function (root) {
      var state = {
        map: null,
        homeView: null,
        cityLayers: {},
        countryLayers: {},
        cityIndex: [],
        countryIndex: []
      };
      var searchInput = root.querySelector('#citySearch');

      function setClass(layer, cls, on) {
        var el = layer.getElement && layer.getElement();
        if (el && el.classList) el.classList[on ? 'add' : 'remove'](cls);
      }

      function flashLayer(layer, cls) {
        var el = layer.getElement && layer.getElement();
        if (!el || !el.classList) return;
        el.classList.remove(cls);
        void el.offsetWidth;
        el.classList.add(cls);
        setTimeout(function () { el.classList.remove(cls); }, 900);
      }

      function bindTip(layer, name, lit) {
        if (typeof layer.unbindTooltip === 'function') {
          try { layer.unbindTooltip(); } catch (err) { }
        }
        if (lit) {
          layer.bindTooltip(name, { permanent: true, direction: 'center', className: 'map-label', opacity: 1 });
        } else {
          layer.bindTooltip(name, { sticky: true, className: 'map-tip' });
        }
      }

      function rippleAt(e) {
        if (!state.map || !e || !e.latlng || typeof state.map.latLngToContainerPoint !== 'function') return;
        var shell = root.querySelector('#mapShell');
        if (!shell) return;
        var p = state.map.latLngToContainerPoint(e.latlng);
        if (!p) return;
        var dot = document.createElement('span');
        dot.className = 'map-ripple';
        dot.style.left = p.x + 'px';
        dot.style.top = p.y + 'px';
        if (shell.appendChild) shell.appendChild(dot);
        setTimeout(function () { if (dot.remove) dot.remove(); }, 950);
      }

      function applyCityState(layer) {
        var f = layer.feature;
        if (!f) return;
        var el = layer.getElement && layer.getElement();
        if (!el) return;
        el.classList.add('map-city');
        var lit = isLit('city', f.properties.id);
        el.classList.toggle('lit', lit);
        bindTip(layer, f.properties.name, lit);
      }

      function applyCountryState(layer) {
        var f = layer.feature;
        if (!f) return;
        var el = layer.getElement && layer.getElement();
        if (!el) return;
        el.classList.add('map-country');
        var lit = isLit('country', f.properties.id);
        el.classList.toggle('lit', lit);
        bindTip(layer, f.properties.name, lit);
      }

      function toggle(type, feature, layer, e) {
        var p = feature.properties;
        var id = String(p.id);
        var name = p.name || '';
        var list = trips();
        var idx = -1;
        for (var i = 0; i < list.length; i++) {
          if ((list[i].type || 'city') === type && String(list[i].id) === id) { idx = i; break; }
        }
        if (idx > -1) {
          list.splice(idx, 1);
          if (!saveTrips(list)) {
            App.toast('本地空间异常，这次熄灭没有保存', 'err');
            return;
          }
          setClass(layer, 'lit', false);
          flashLayer(layer, 'lit-out');
          bindTip(layer, name, false);
          refreshStats();
          App.toast('已熄灭 ' + name);
          return;
        }
        list.unshift({
          type: type,
          id: id,
          name: name,
          province: type === 'city' ? (p.province || '') : '',
          litAt: new Date().toISOString()
        });
        if (!saveTrips(list)) {
          App.toast('本地空间不足，这次点亮没有保存', 'err');
          return;
        }
        setClass(layer, 'lit', true);
        flashLayer(layer, 'lit-pop');
        bindTip(layer, name, true);
        refreshStats();
        showCongrats(name, type);
        rippleAt(e);
        App.toast('点亮了 ' + name + ' ✨');
      }

      function findLayer(type, id) {
        var pool = type === 'country' ? state.countryLayers : state.cityLayers;
        return pool[String(id)] || null;
      }

      // 选中城市/国家后，把地图操作坞切换成"目标 + 操作"模式。
      function showHint(name, type, id, note) {
        var box = document.getElementById('mapHint');
        if (!box) return;
        var lit = type && id ? isLit(type, id) : false;
        var label = type === 'country' ? 'COUNTRY' : 'CITY';
        box.innerHTML = '<div class="dock dock--active">' +
            '<div class="dock__place">' +
              (type ? '<span class="dock__badge">' + label + '</span>' : '') +
              '<strong>' + esc(name) + '</strong>' +
              '<span class="dock__note">' + esc(note || (type === 'country' ? '国家范围' : '城市范围')) + '</span>' +
            '</div>' +
            '<div class="dock__actions">' +
              (type && id ? '<button class="btn ' + (lit ? 'btn--accent' : 'btn--primary') + ' btn--sm" data-hint-toggle="' +
                esc(type) + ':' + esc(id) + '">' + App.icon('star') + (lit ? '已点亮' : '点亮它') + '</button>' : '') +
              '<button class="btn btn--quiet btn--sm" data-dock-idle>收起</button>' +
            '</div>' +
          '</div>';
      }

      // 随机点亮：从尚未点亮的地级市中抽一座，给"不知道去哪"时一点惊喜。
      function randomSpot() {
        if (!state.cityIndex.length) { App.toast('地图还在加载，稍等一下', 'warn'); return; }
        var pool = [];
        for (var i = 0; i < state.cityIndex.length; i++) {
          var c = state.cityIndex[i];
          if (!isLit('city', c.id) && c.layer && c.layer.feature) pool.push(c);
        }
        if (!pool.length) { App.toast('中国的地级市都被你点亮了，厉害', 'warn'); return; }
        var pick = pool[Math.floor(Math.random() * pool.length)];
        toggle('city', pick.layer.feature, pick.layer, null);
        if (state.map && pick.layer.getBounds) {
          var b = pick.layer.getBounds();
          if (b && b.isValid && b.isValid()) state.map.fitBounds(b, { padding: [60, 60], maxZoom: 7 });
        }
        showHint(pick.name, 'city', pick.id, '城市范围 · ' + (pick.province || ''));
      }

      function search() {
        if (!state.map) return;
        var q = (searchInput.value || '').trim();
        if (!q) return;
        var hit = null;
        var i;
        for (i = 0; i < state.cityIndex.length && !hit; i++) {
          var c = state.cityIndex[i];
          if (c.name === q || c.name.replace(/市$/, '') === q || c.name.indexOf(q) === 0) hit = { type: 'city', item: c };
        }
        if (!hit) {
          for (i = 0; i < state.cityIndex.length && !hit; i++) {
            var c2 = state.cityIndex[i];
            if (c2.name.indexOf(q) > -1 || (c2.province && c2.province.indexOf(q) > -1)) hit = { type: 'city', item: c2 };
          }
        }
        if (!hit) {
          for (i = 0; i < state.countryIndex.length && !hit; i++) {
            var k = state.countryIndex[i];
            if (k.name.indexOf(q) > -1 || k.name.toLowerCase().indexOf(q.toLowerCase()) > -1) hit = { type: 'country', item: k };
          }
        }
        if (!hit && window.App.data) {
          var intl = App.data.findCity(q);
          if (intl && !intl.cn) {
            state.map.flyTo([intl.lat, intl.lon], 6, { duration: 0.9 });
            var cl = null;
            for (i = 0; i < state.countryIndex.length; i++) {
              if (state.countryIndex[i].name === intl.country) { cl = state.countryIndex[i]; break; }
            }
            if (cl) {
              showHint(intl.name + ' · ' + intl.country, 'country', cl.id, '境外城市没有市级边界，可点亮所在国家范围');
            } else {
              showHint(intl.name + ' · ' + intl.country, null, null, '已定位到这座城市');
            }
            return;
          }
        }
        if (!hit) {
          App.toast('没找到「' + q + '」，换个写法试试', 'warn');
          return;
        }
        var item = hit.item;
        var layer = item.layer;
        if (layer.getBounds) {
          var b = layer.getBounds();
          if (b.isValid && b.isValid()) state.map.fitBounds(b, { padding: [40, 40], maxZoom: 9 });
        }
        layer.openTooltip();
        showHint(item.name, hit.type, item.id, hit.type === 'country' ? '国家范围' : '城市范围 · ' + (item.province || ''));
      }

      function initMap() {
        if (!window.L) { mapFail(root, 'Leaflet 地图组件没有加载'); return; }
        var el = root.querySelector('#mapCanvas');
        var shell = root.querySelector('#mapShell');
        if (!el || !shell) return;

        var narrow = !!(el.clientWidth && el.clientWidth < 560);
        state.homeView = narrow ? { center: [33.4, 103.4], zoom: 3.5 } : { center: CHINA_VIEW.center, zoom: CHINA_VIEW.zoom };

        var map = window.L.map(el, {
          zoomControl: false,
          attributionControl: true,
          minZoom: 2,
          maxZoom: 12,
          scrollWheelZoom: false,
          doubleClickZoom: true,
          worldCopyJump: true,
          zoomSnap: 0.5,
          preferCanvas: false
        }).setView(state.homeView.center, state.homeView.zoom);
        state.map = map;

        window.L.tileLayer('https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}', {
          subdomains: ['1', '2', '3', '4'],
          minZoom: 2,
          maxZoom: 18,
          attribution: '&copy; 高德地图 · 边界 DataV.GeoAtlas'
        }).addTo(map);

        var geo = window.ROAMLY_GEO || {};

        var worldLayer = window.L.geoJSON(geo.world, {
          filter: function (f) { return f.properties.name !== '中国' && f.properties.name !== '中国台湾'; },
          style: function () {
            return { color: '#3D5A76', weight: 0.5, opacity: 0.55, fillColor: '#4FE3C2', fillOpacity: 0.03 };
          },
          onEachFeature: function (f, layer) {
            var id = String(f.properties.id);
            state.countryLayers[id] = layer;
            state.countryIndex.push({ id: id, name: f.properties.name, layer: layer });
            layer.on('click', function (e) { window.L.DomEvent.stopPropagation(e); toggle('country', f, layer, e); });
            layer.on('mouseover', function () { setClass(layer, 'hover', true); });
            layer.on('mouseout', function () { setClass(layer, 'hover', false); });
          }
        }).addTo(map);

        var chinaLayer = window.L.geoJSON(geo.china, {
          style: function () {
            return { color: '#3D5A76', weight: 0.6, opacity: 0.7, fillColor: '#4FE3C2', fillOpacity: 0.04 };
          },
          onEachFeature: function (f, layer) {
            var id = String(f.properties.id);
            state.cityLayers[id] = layer;
            state.cityIndex.push({
              id: id, name: f.properties.name || '',
              province: f.properties.province || '',
              layer: layer
            });
            layer.on('click', function (e) { window.L.DomEvent.stopPropagation(e); toggle('city', f, layer, e); });
            layer.on('mouseover', function () { setClass(layer, 'hover', true); });
            layer.on('mouseout', function () { setClass(layer, 'hover', false); });
          }
        }).addTo(map);

        worldLayer.eachLayer(function (layer) { if (layer.feature) applyCountryState(layer); });
        chinaLayer.eachLayer(function (layer) { if (layer.feature) applyCityState(layer); });

        map.on('zoomend', function () {
          shell.classList.toggle('zoom-far', map.getZoom() < 4);
        });
        shell.classList.toggle('zoom-far', map.getZoom() < 4);

        var loading = root.querySelector('#mapLoading');
        if (loading) loading.remove();
        setTimeout(function () { map.invalidateSize(); }, 100);

        App._cleanup = function () {
          try { map.remove(); } catch (e) { }
          state.map = null;
        };
      }

      Geo.ensure().then(function () {
        migrateTrips();
        refreshStats();
        initMap();
      }).catch(function (err) {
        mapFail(root, err.message || '地理数据加载失败');
      });

      App.delegate(root, 'click', '[data-map-retry]', function () { App.reload(); });

      App.delegate(root, 'click', '[data-map]', function (e, btn) {
        if (!state.map) return;
        var a = btn.dataset.map;
        var home = state.homeView || CHINA_VIEW;
        if (a === 'in') state.map.zoomIn(1);
        if (a === 'out') state.map.zoomOut(1);
        if (a === 'reset') state.map.flyTo(home.center, home.zoom, { duration: 0.8 });
      });

      App.delegate(root, 'click', '[data-hint-toggle]', function (e, btn) {
        var p = String(btn.dataset.hintToggle).split(':');
        var layer = findLayer(p[0], p[1]);
        if (!layer || !layer.feature) return;
        toggle(p[0], layer.feature, layer);
        var nowLit = isLit(p[0], p[1]);
        btn.className = 'btn ' + (nowLit ? 'btn--accent' : 'btn--primary') + ' btn--sm';
        btn.innerHTML = App.icon('star') + (nowLit ? '已点亮' : '点亮它');
      });

      // 随机点亮 / 收起操作坞
      App.delegate(root, 'click', '[data-random-lit]', function () { randomSpot(); });
      App.delegate(root, 'click', '[data-dock-idle]', function () {
        var box = document.getElementById('mapHint');
        if (box) box.innerHTML = dockIdleHTML();
      });

      root.querySelector('#citySearchBtn').addEventListener('click', search);
      searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); search(); }
      });

      App.delegate(root, 'click', '[data-unlit]', function (e, btn) {
        var p = String(btn.dataset.unlit).split(':');
        var type = p[0];
        var id = p[1];
        var layer = findLayer(type, id);
        if (layer && layer.feature) {
          toggle(type, layer.feature, layer);
          return;
        }
        if (!removeTrip(type, id)) {
          App.toast('本地空间异常，这次熄灭没有保存', 'err');
          return;
        }
        refreshStats();
        App.toast('已熄灭');
      });

      App.delegate(root, 'click', '[data-congrats-close]', function () {
        var box = document.getElementById('congratsBox');
        if (box) box.innerHTML = '';
      });

      App.delegate(root, 'click', '[data-moment-open]', function () { pickMoment(); });

      function refreshMoments() {
        var grid = document.getElementById('momentGrid');
        if (grid) grid.innerHTML = momentGridHTML();
        refreshStats();
      }

      function pickMoment() {
        var input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.style.display = 'none';
        document.body.appendChild(input);
        input.addEventListener('change', function () {
          var file = input.files && input.files[0];
          if (!file) { input.remove(); return; }
          App.busy('正在收好这张照片…', '压小一点，存在你的设备里');
          App.compressImage(file, 1000, 0.72).then(function (dataUrl) {
            App.busyHide();
            openMomentForm(dataUrl);
          }).catch(function (err) {
            App.busyHide();
            App.toast(err.message || '图片读取失败', 'err');
          }).finally(function () {
            input.remove();
          });
        });
        input.click();
      }

      function openMomentForm(dataUrl) {
        App.modal({
          title: '记下这个时刻',
          body: '<div style="border-radius:12px;overflow:hidden;margin-bottom:16px;background:var(--surface-2)">' +
              '<img src="' + dataUrl + '" alt="" style="width:100%;display:block;max-height:250px;object-fit:cover">' +
            '</div>' +
            '<label class="field"><span class="label">标题</span>' +
              '<input type="text" id="momTitle" placeholder="例如：洱海边的日落" autocomplete="off"></label>' +
            '<label class="field" style="margin-top:12px"><span class="label">一句话（可选）</span>' +
              '<textarea id="momNote" rows="2" placeholder="当时在想什么"></textarea></label>' +
            '<label class="field" style="margin-top:12px"><span class="label">日期</span>' +
              '<input type="date" id="momDate" value="' + App.dates.iso(new Date()) + '"></label>',
          actions: [
            { label: '算了', kind: 'ghost' },
            {
              label: '存进手帐', kind: 'primary',
              onClick: function (close) {
                var title = (document.getElementById('momTitle').value || '').trim();
                if (!title) { App.toast('给这张照片起个名字吧', 'warn'); return false; }
                var list = moments();
                list.unshift({
                  id: App.uid('mom'),
                  title: title,
                  note: (document.getElementById('momNote').value || '').trim(),
                  date: document.getElementById('momDate').value || App.dates.iso(new Date()),
                  image: dataUrl,
                  createdAt: new Date().toISOString()
                });
                var ok = App.db.set('moments', list);
                if (!ok) { App.toast('本地空间不足，换一张小一点的图试试', 'err'); return false; }
                refreshMoments();
                App.toast('旅行时刻已收进手帐');
                close();
              }
            }
          ]
        });
      }

      App.delegate(root, 'click', '#momentUpload', function (e) {
        e.preventDefault();
        pickMoment();
      });

      App.delegate(root, 'click', '[data-moment-del]', function (e, btn) {
        e.stopPropagation();
        App.confirm({ title: '删掉这张旅行时刻？', text: '照片会从本地删除，无法恢复。', okText: '删除', danger: true })
          .then(function (ok) {
            if (!ok) return;
            App.db.set('moments', moments().filter(function (m) { return m.id !== btn.dataset.momentDel; }));
            refreshMoments();
            App.toast('已删除');
          });
      });

      App.delegate(root, 'click', '[data-moment]', function (e, el) {
        if (e.target.closest('[data-moment-del]')) return;
        var m = null;
        moments().forEach(function (x) { if (x.id === el.dataset.moment) m = x; });
        if (!m) return;
        App.modal({
          title: m.title,
          body: '<div style="border-radius:12px;overflow:hidden;background:var(--surface-2)">' +
              '<img src="' + esc(m.image) + '" alt="" style="width:100%;display:block">' +
            '</div>' +
            '<p class="tiny muted" style="margin-top:12px">' + esc(m.date || '') + (m.note ? ' · ' + esc(m.note) : '') + '</p>'
        });
      });
    }
  });

})(window, document);