const path = require('path');

const mem = {};
function makeEl(id) {
  return {
    id: id || '',
    innerHTML: '',
    textContent: '',
    hidden: false,
    style: {},
    dataset: {},
    classList: { add() {}, remove() {}, toggle() {} },
    addEventListener() {},
    removeEventListener() {},
    appendChild() {},
    remove() {},
    click() {},
    setAttribute() {},
    getAttribute() { return null; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    closest() { return null; },
    focus() {}
  };
}

const elements = {};
function getEl(id) {
  if (!elements[id]) elements[id] = makeEl(id);
  return elements[id];
}

global.window = {
  localStorage: {
    getItem(k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
    setItem(k, v) { mem[k] = String(v); },
    removeItem(k) { delete mem[k]; },
    key(i) { return Object.keys(mem)[i]; },
    get length() { return Object.keys(mem).length; }
  },
  location: { hash: '#/footprint' },
  history: { replaceState() {} },
  addEventListener() {},
  setTimeout, clearTimeout, setInterval, clearInterval,
  requestAnimationFrame(cb) { return setTimeout(cb, 0); }
};

global.document = {
  documentElement: { getAttribute() { return 'dawn'; }, setAttribute() {} },
  body: makeEl(),
  head: makeEl(),
  readyState: 'complete',
  querySelector() { return null; },
  querySelectorAll() { return []; },
  getElementById: getEl,
  createElement: makeEl,
  createElementNS: makeEl,
  addEventListener() {},
  removeEventListener() {}
};
global.navigator = {};
global.URL = { createObjectURL() { return 'blob:mock'; }, revokeObjectURL() {} };
global.Blob = class { constructor(parts) { this.parts = parts; } };

const base = path.join(__dirname, '..', 'assets', 'js');
['data', 'core', 'ai', 'word', 'view-planner', 'view-explore', 'view-footprint', 'view-misc'].forEach((f) => {
  require(path.join(base, f + '.js'));
});

const App = global.window.App;

const features = {
  world: {
    type: 'FeatureCollection',
    features: [
      { type: 'Feature', properties: { id: '392', name: '日本' }, geometry: { type: 'Polygon', coordinates: [] } },
      { type: 'Feature', properties: { id: '156', name: '中国' }, geometry: { type: 'Polygon', coordinates: [] } },
      { type: 'Feature', properties: { id: '410', name: '韩国' }, geometry: { type: 'Polygon', coordinates: [] } }
    ]
  },
  china: {
    type: 'FeatureCollection',
    features: [
      { type: 'Feature', properties: { id: '330100', name: '杭州市', province: '浙江' }, geometry: { type: 'Polygon', coordinates: [] } },
      { type: 'Feature', properties: { id: '510100', name: '成都市', province: '四川' }, geometry: { type: 'Polygon', coordinates: [] } }
    ]
  }
};
global.window.ROAMLY_GEO = features;

const created = [];
function makeLayer(feature) {
  const handlers = {};
  const layer = {
    feature,
    _handlers: handlers,
    on(ev, fn) { (handlers[ev] = handlers[ev] || []).push(fn); return this; },
    bindTooltip() { return this; },
    openTooltip() { return this; },
    getElement() { return { classList: { add() {}, remove() {}, toggle() {} } }; },
    getBounds() { return { isValid() { return true; } }; }
  };
  created.push(layer);
  return layer;
}

let mapCalls = 0;
global.window.L = {
  map(el, opts) {
    mapCalls++;
    return {
      setView() { return this; },
      on() {},
      remove() {},
      invalidateSize() {},
      zoomIn() {},
      zoomOut() {},
      flyTo() {},
      fitBounds() {},
      getZoom() { return 4; }
    };
  },
  tileLayer() { return { addTo() { return this; } }; },
  geoJSON(data, opts) {
    const group = {
      _layers: [],
      addTo() {
        const list = opts && opts.filter ? data.features.filter(opts.filter) : data.features;
        list.forEach((f) => {
          const l = makeLayer(f);
          group._layers.push(l);
          if (opts && opts.onEachFeature) opts.onEachFeature(f, l);
        });
        return group;
      },
      eachLayer(cb) { group._layers.forEach(cb); }
    };
    return group;
  },
  DomEvent: { stopPropagation() {} }
};

const root = makeEl('view');
root.querySelector = function (sel) {
  const m = String(sel).match(/^#([\w-]+)$/);
  return m ? getEl(m[1]) : null;
};

const results = [];
function check(name, fn) {
  try {
    const r = fn();
    results.push([true, name, r]);
    console.log('  PASS ' + name + (r === undefined ? '' : ' -> ' + r));
  } catch (e) {
    results.push([false, name, e.message]);
    console.log('  FAIL ' + name + ' -> ' + e.message);
  }
}

(async function () {
  console.log('[地图 logic]');
  const html = App.views.footprint.render({});
  check('足迹页渲染', () => (html.indexOf('mapCanvas') > -1 && html.indexOf('mapShell') > -1 ? html.length + ' chars' : (() => { throw new Error('缺少地图容器'); })()));

  App.views.footprint.mount(root, {});
  await new Promise((r) => setTimeout(r, 60));

  check('Leaflet 地图实例已创建', () => {
    if (mapCalls !== 1) throw new Error('map 创建次数 ' + mapCalls);
    return 'ok';
  });
  check('国家层排除了中国', () => {
    const china = created.filter((l) => l.feature && l.feature.properties.name === '中国');
    if (china.length) throw new Error('中国国家层未被排除');
    if (!created.some((l) => l.feature && l.feature.properties.name === '日本')) throw new Error('缺少日本层');
    return 'ok';
  });
  check('城市层已渲染', () => {
    const n = created.filter((l) => l.feature && /市$/.test(l.feature.properties.name)).length;
    if (n !== 2) throw new Error('城市层数量 ' + n);
    return n + ' 个城市';
  });
  check('点击城市可点亮', () => {
    const layer = created.filter((l) => l.feature && l.feature.properties.name === '杭州市')[0];
    if (!layer) throw new Error('找不到杭州层');
    if (!layer._handlers.click) throw new Error('没有绑定 click');
    layer._handlers.click[0]({});
    const list = App.db.get('trips', []);
    if (!list.some((t) => t.id === '330100' && t.type === 'city')) throw new Error('未写入点亮数据');
    return '点亮 ' + list.length + ' 个';
  });
  check('统计与清单已更新', () => {
    const stats = getEl('litBoardWrap').innerHTML;
    const cloud = getEl('cityCloudWrap').innerHTML;
    if (stats.indexOf('点亮的城市') === -1) throw new Error('统计未刷新');
    if (cloud.indexOf('杭州市') === -1) throw new Error('清单未刷新');
    if (getEl('congratsBox').innerHTML.indexOf('杭州市，点亮了') === -1) throw new Error('没有祝贺语');
    return 'ok';
  });
  check('再次点击可熄灭', () => {
    const layer = created.filter((l) => l.feature && l.feature.properties.name === '杭州市')[0];
    layer._handlers.click[0]({});
    const list = App.db.get('trips', []);
    if (list.length !== 0) throw new Error('未移除');
    return 'ok';
  });
  check('点击国家可点亮国家范围', () => {
    const layer = created.filter((l) => l.feature && l.feature.properties.name === '日本')[0];
    if (!layer) throw new Error('找不到日本层');
    layer._handlers.click[0]({});
    const list = App.db.get('trips', []);
    if (!list.some((t) => t.type === 'country' && t.name === '日本')) throw new Error('国家未点亮');
    if (getEl('litBoardWrap').innerHTML.indexOf('覆盖省份 / 国家') === -1) throw new Error('统计未刷新');
    return 'ok';
  });
  check('地图清理回调已注册', () => {
    if (typeof App._cleanup !== 'function') throw new Error('未注册 _cleanup');
    App._cleanup();
    return 'ok';
  });

  const failed = results.filter((r) => !r[0]);
  console.log('\n结果: ' + (failed.length ? failed.length + ' 项失败' : '全部通过'));
  process.exit(failed.length ? 1 : 0);
})();