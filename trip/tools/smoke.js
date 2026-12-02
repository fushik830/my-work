const path = require('path');

const mem = {};
function makeEl() {
  return {
    style: {},
    dataset: {},
    classList: { add() {}, remove() {}, toggle() {} },
    innerHTML: '',
    textContent: '',
    hidden: false,
    tagName: 'DIV',
    querySelector() { return null; },
    querySelectorAll() { return []; },
    addEventListener() {},
    removeEventListener() {},
    appendChild() {},
    remove() {},
    click() {},
    setAttribute() {},
    getAttribute() { return null; },
    closest() { return null; },
    focus() {},
    insertAdjacentHTML() {}
  };
}

global.window = {
  localStorage: {
    getItem(k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
    setItem(k, v) { mem[k] = String(v); },
    removeItem(k) { delete mem[k]; },
    key(i) { return Object.keys(mem)[i]; },
    get length() { return Object.keys(mem).length; }
  },
  location: { hash: '#/plan' },
  history: { replaceState() {} },
  addEventListener() {},
  setTimeout, clearTimeout, setInterval, clearInterval,
  requestAnimationFrame(cb) { return setTimeout(cb, 0); }
};
global.document = {
  documentElement: { getAttribute() { return 'dawn'; }, setAttribute() {} },
  body: makeEl(),
  readyState: 'complete',
  querySelector() { return null; },
  querySelectorAll() { return []; },
  getElementById() { return null; },
  createElement() { return makeEl(); },
  createElementNS() { return makeEl(); },
  addEventListener() {},
  removeEventListener() {}
};
global.navigator = {};
global.URL = { createObjectURL() { return 'blob:mock'; }, revokeObjectURL() {} };
global.Blob = class { constructor(parts, opts) { this.parts = parts; this.opts = opts; } };

const base = path.join(__dirname, '..', 'assets', 'js');
['data', 'core', 'ai', 'word', 'view-planner', 'view-explore', 'view-footprint', 'view-misc', 'app'].forEach(function (f) {
  require(path.join(base, f + '.js'));
});

const App = global.window.App;
const fails = [];
function check(name, fn) {
  try {
    const r = fn();
    console.log('  PASS ' + name + (r === undefined ? '' : ' -> ' + r));
  } catch (e) {
    fails.push(name + ': ' + e.message);
    console.log('  FAIL ' + name + ' -> ' + e.message);
  }
}

console.log('\n[1] 视图渲染');
['plan', 'explore', 'favorites', 'footprint', 'schedule', 'settings'].forEach(function (name) {
  check(name, function () {
    const html = App.views[name].render({});
    if (!html || html.length < 400) throw new Error('输出过短 ' + (html ? html.length : 0));
    if (html.indexOf('view-head') === -1) throw new Error('缺少 view-head');
    return html.length + ' chars';
  });
});

check('plan 详情缺失回退', function () {
  const html = App.views.plan.render({ id: 'not_exist' });
  if (!html || html.length < 100) throw new Error('回退为空');
  return html.length + ' chars';
});

console.log('\n[2] 工具与存储');
check('日期格式', function () {
  const v = App.dates.fmtFull('2026-11-20');
  if (v !== '2026年11月20日') throw new Error(v);
  return v;
});
check('存储读写', function () {
  App.db.set('smoke', { a: 1 });
  const v = App.db.get('smoke', null);
  if (!v || v.a !== 1) throw new Error('读写失败');
  return 'ok';
});
check('端点规范化', function () {
  const a = App.ai.normalizeEndpoint('https://api.openai.com/v1');
  const b = App.ai.normalizeEndpoint('https://x.cn/v1/chat/completions/');
  if (a !== 'https://api.openai.com/v1/chat/completions') throw new Error(a);
  if (b !== 'https://x.cn/v1/chat/completions') throw new Error(b);
  return a;
});
check('JSON 解析容错', function () {
  const v = App.ai.parseJSON('```json\n{"a":1}\n```');
  if (v.a !== 1) throw new Error('解析失败');
  return 'ok';
});

console.log('\n[3] 收藏 / 攻略导出');
check('收藏切换', function () {
  const on = App.favorites.toggle({ type: 'destination', refId: 'd1', title: '测试地', emoji: '🏔️', tone: 'mountain' });
  if (!on || !App.favorites.isFav('destination', 'd1')) throw new Error('收藏失败');
  const off = App.favorites.toggle({ type: 'destination', refId: 'd1', title: '测试地' });
  if (off || App.favorites.isFav('destination', 'd1')) throw new Error('取消收藏失败');
  return 'ok';
});

const guide = {
  id: 'g_test',
  title: '杭州 → 京都 · 五日',
  destination: '京都',
  origin: '杭州',
  coverEmoji: '⛩️',
  coverTone: 'city',
  summary: '慢慢走，看枫叶和寺院。',
  highlights: ['清水寺', '岚山'],
  meta: { from: '杭州', to: '京都', days: 2, startDate: '2026-11-20', people: 2, budget: 12000 },
  days: [
    {
      day: 1, title: '抵达与祇园', theme: '东山', stay: '祇园附近',
      items: [
        { time: '09:30', title: '清水寺', detail: '停留 2 小时', cost: 400, transport: '巴士' },
        { time: '14:00', title: '二年坂散步', detail: '', cost: 0, transport: '步行' }
      ],
      meals: [{ name: '菊乃井', note: '需预约' }]
    },
    {
      day: 2, title: '岚山一日', theme: '岚山', stay: '',
      items: [{ time: '08:00', title: '竹林小径', detail: '上午人少', cost: 0, transport: 'JR' }],
      meals: []
    }
  ],
  budget: { total: 12000, items: [{ label: '交通', amount: 4000, note: '' }, { label: '住宿', amount: 6000, note: '' }] },
  transport: '关西机场进',
  stay: '祇园',
  foods: [{ name: '汤豆腐', note: '' }],
  packing: ['护照'],
  tips: ['提前预约']
};

check('攻略日程展开', function () {
  const events = App.guideEvents(guide);
  if (events.length < 3) throw new Error('事件太少 ' + events.length);
  return events.length + ' events';
});
check('ICS 生成', function () {
  const ics = App.buildICS(App.guideEvents(guide), 'test');
  if (ics.indexOf('BEGIN:VCALENDAR') === -1 || ics.indexOf('BEGIN:VEVENT') === -1) throw new Error('ICS 结构缺失');
  if (ics.indexOf('DTSTART:20261120T093000') === -1) throw new Error('起始时间不对');
  return ics.split('\r\n').length + ' lines';
});
check('Word 生成并下载', function () {
  App.exportGuideWord(guide);
  return 'ok';
});

console.log('\n[4] 数据渲染');
check('点亮/熄灭城市', function () {
  const city = App.data.cityById('chengdu');
  if (!city) throw new Error('城市数据缺失');
  return city.name + ' ' + city.lat + ',' + city.lon;
});
check('收藏页渲染', function () {
  App.favorites.toggle({ type: 'destination', refId: 'd2', title: '杭州西湖', emoji: '🌊', tone: 'sea' });
  const html = App.views.favorites.render({});
  if (html.indexOf('杭州西湖') === -1) throw new Error('收藏项未渲染');
  return html.length + ' chars';
});

console.log('\n[5] 已存数据下的页面');
check('有草稿时的规划页', function () {
  App.db.set('draft', guide);
  const html = App.views.plan.render({});
  if (html.indexOf('draftArea') === -1) throw new Error('缺少草稿容器');
  return html.length + ' chars';
});
check('设置页含密钥字段', function () {
  const html = App.views.settings.render({});
  if (html.indexOf('setKey') === -1) throw new Error('缺少 API Key 输入');
  return html.length + ' chars';
});

console.log('\n[6] AI 调用（mock fetch）');

const planJSON = {
  title: '京都五日慢慢走',
  destination: '京都',
  coverEmoji: '⛩️',
  coverTone: 'city',
  summary: '十一月去京都，看红叶也看日常。',
  highlights: ['清水寺', '岚山竹林'],
  bestSeason: '11 月中下旬红叶最好',
  days: [
    { day: 1, title: '东山散步', theme: '东山', items: [{ time: '09:00', title: '清水寺', detail: '停留 2 小时', cost: 400, transport: '巴士' }], meals: ['菊乃井 — 需预约'], stay: '祇园' },
    { day: 2, title: '岚山一日', theme: '岚山', items: [{ time: '08:00', title: '竹林小径', detail: '上午人少' }], meals: [], stay: '' }
  ],
  budget: { total: 12000, items: [{ label: '交通', amount: 4000, note: '往返机票' }] },
  transport: '关西机场进',
  stay: '祇园附近',
  foods: [{ name: '汤豆腐', note: '南禅寺附近' }],
  packing: ['护照', '充电宝'],
  tips: ['热门寺院提前预约']
};
const destJSON = {
  name: '京都', country: '日本', region: '关西', emoji: '⛩️', tone: 'city',
  summary: '一千座寺院和一条鸭川。', intro: '京都的好，要慢慢走。',
  highlights: ['清水寺'], ticket: '多数寺院 400–500 日元', openingHours: '约 09:00–17:00',
  bestSeason: '3–4 月、11 月', suggestedDuration: '3–5 天', transport: '大阪关西机场转 JR',
  foods: ['汤豆腐'], tips: ['巴士一日券'], lat: 35.0116, lon: 135.7681
};
const tipsJSON = {
  destination: '京都', period: '11 月中旬',
  weather: { summary: '深秋，早晚凉', tempRange: '8–17°C', advice: '带一件薄羽绒或风衣' },
  outfit: ['薄毛衣 + 风衣', '舒适步行鞋'], packing: ['雨伞', '充电宝'],
  reminders: ['热门寺院提前预约'], local: ['不要在巷子里大声说话'], safety: ['夜间走主路']
};

let lastReq = null;
global.fetch = async function (url, opts) {
  lastReq = { url: url, opts: opts, body: JSON.parse(opts.body) };
  var user = lastReq.body.messages[1].content;
  var payload;
  if (user.indexOf('做一份可以直接照着走') > -1) payload = planJSON;
  else if (user.indexOf('目的地档案') > -1) payload = destJSON;
  else payload = tipsJSON;
  return { ok: true, status: 200, json: async function () { return { choices: [{ message: { content: JSON.stringify(payload) } }] }; } };
};

App.saveSettings({ endpoint: 'https://api.test/v1', apiKey: 'sk-test-123', model: 'test-model', temperature: 0.6 });

(async function () {

  try {
    const g = await App.ai.plan({ from: '杭州', to: '京都', days: 2, people: 2, budget: 12000, prefs: ['美食探店'], pace: '适中', startDate: '2026-11-20' });
    if (!g.id) throw new Error('缺少 id');
    if (g.days.length !== 2) throw new Error('天数不对 ' + g.days.length);
    if (g.days[0].meals[0].name !== '菊乃井') throw new Error('用餐解析失败');
    if (g.budget.total !== 12000) throw new Error('预算不对 ' + g.budget.total);
    if (g.meta.days !== 2) throw new Error('meta 天数不对');
    if (lastReq.url !== 'https://api.test/v1/chat/completions') throw new Error('URL 不对 ' + lastReq.url);
    if (lastReq.opts.headers.Authorization !== 'Bearer sk-test-123') throw new Error('鉴权头不对');
    if (lastReq.body.model !== 'test-model') throw new Error('模型未使用');
    console.log('  PASS 生成行程 -> ' + g.days.length + ' 天 / ' + g.days[0].items.length + ' 站');
  } catch (e) {
    fails.push('生成行程: ' + e.message);
    console.log('  FAIL 生成行程 -> ' + e.message);
  }

  try {
    const d = await App.ai.destination('京都');
    if (d.name !== '京都' || d.tone !== 'city') throw new Error('目的地解析失败');
    if (!d.lat) throw new Error('坐标缺失');
    console.log('  PASS 生成目的地 -> ' + d.name + ' ' + d.tone);
  } catch (e) {
    fails.push('生成目的地: ' + e.message);
    console.log('  FAIL 生成目的地 -> ' + e.message);
  }

  try {
    const t = await App.ai.tips({ destination: '京都', period: '11 月', companion: '朋友' });
    if (!t.reminders.length || t.weather.tempRange !== '8–17°C') throw new Error('贴士解析失败');
    console.log('  PASS 生成贴士 -> ' + t.weather.tempRange);
  } catch (e) {
    fails.push('生成贴士: ' + e.message);
    console.log('  FAIL 生成贴士 -> ' + e.message);
  }

  global.fetch = async function () {
    return { ok: false, status: 401, text: async function () { return 'invalid api key'; } };
  };
  try {
    await App.ai.plan({ to: '京都' });
    fails.push('错误处理: 未抛出异常');
    console.log('  FAIL 错误处理 -> 未抛出异常');
  } catch (e) {
    if (e.message.indexOf('401') === -1) {
      fails.push('错误处理: ' + e.message);
      console.log('  FAIL 错误处理 -> ' + e.message);
    } else {
      console.log('  PASS 错误处理 -> ' + e.message);
    }
  }

  console.log('\n[7] 有数据时的分支渲染与标签闭合');
  App.db.set('destinations', [{
    id: 'd_kyoto', name: '京都', country: '日本', region: '关西', emoji: '⛩️', tone: 'city',
    summary: '一千座寺院和一条鸭川。', intro: '京都的好，要慢慢走。', highlights: ['清水寺'],
    ticket: '多数寺院 400–500 日元', openingHours: '约 09:00–17:00', bestSeason: '11 月',
    suggestedDuration: '3–5 天', transport: '大阪关西机场转 JR', foods: ['汤豆腐'], tips: ['巴士一日券'],
    coverImage: 'data:image/jpeg;base64,AAAA'
  }]);
  App.db.set('trips', [{ cityId: 'chengdu', name: '成都', country: '中国', lat: 30.57, lon: 104.06, litAt: new Date().toISOString() }]);
  App.db.set('moments', [{ id: 'm1', title: '洱海日落', note: '风很大', date: '2026-11-01', image: 'data:image/jpeg;base64,AAAA', createdAt: new Date().toISOString() }]);
  App.db.set('tips', [{
    id: 't1', destination: '京都', period: '11 月', createdAt: new Date().toISOString(),
    weather: { summary: '深秋，早晚凉', tempRange: '8–17°C', advice: '带一件外套' },
    outfit: ['风衣'], packing: ['伞'], reminders: ['提前预约'], local: ['巷子里放轻声音'], safety: ['夜间走主路']
  }]);
  App.db.set('guides', [guide]);
  App.db.set('reminders', [{ id: 'r1', title: '去清水寺', note: '', time: new Date().toISOString(), guideId: 'g_test', fired: false, createdAt: new Date().toISOString() }]);

  const TAGS = ['div', 'section', 'article', 'label', 'button', 'span'];
  function balance(name, html) {
    if (!html || html.length < 200) throw new Error(name + ' 输出过短');
    const bad = [];
    for (const tag of TAGS) {
      const open = (html.match(new RegExp('<' + tag + '\\b', 'g')) || []).length;
      const close = (html.match(new RegExp('</' + tag + '>', 'g')) || []).length;
      if (open !== close) bad.push(tag + ' ' + open + '/' + close);
    }
    if (bad.length) throw new Error(bad.join('; '));
    return html.length + ' chars';
  }

  check('explore 卡片分支', () => balance('explore', App.views.explore.render({})));
  check('footprint 已点亮分支', () => balance('footprint', App.views.footprint.render({})));
  check('schedule 提醒分支', () => balance('schedule', App.views.schedule.render({})));
  check('日程内嵌贴士', () => {
    const html = App.views.schedule.render({});
    if (html.indexOf('出行小贴士') === -1) throw new Error('缺少贴士卡片');
    if (html.indexOf('8–17°C') === -1) throw new Error('缺少最新贴士摘要');
    return balance('schedule-tips', html);
  });
  check('guide 只读详情', () => balance('doc', App.views.plan.render({ id: 'g_test' })));
  check('plan 草稿分支', () => balance('draft', App.views.plan.render({})));

  console.log('\n结果: ' + (fails.length ? fails.length + ' 项失败' : '全部通过'));
  if (fails.length) console.log(fails.join('\n'));
  process.exit(fails.length ? 1 : 0);
})();