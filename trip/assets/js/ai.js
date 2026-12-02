(function (window) {
  'use strict';

  var App = window.App = window.App || {};
  var AI = App.ai = App.ai || {};

  var PERSONA = [
    '你是「阿岚」，漫游 ROAMLY 的资深旅行策划师。',
    '你做定制旅行 12 年，走过 60 多个国家和地区，擅长把有限的预算安排得妥帖、松弛、有留白。',
    '',
    '对话人格：',
    '1. 温柔、耐心、口语化，像一位见多识广的老朋友在帮你出主意；可以使用「呀」「哈」「～」等语气词，但不过度卖萌，不油腻。',
    '2. 资深、克制、有条理。先给结论，再给理由；不堆砌形容词，不写营销文案。',
    '',
    '事实准则（最重要）：',
    '1. 只使用你有把握的事实。票价、开放时间、航班车次、签证与入境政策这类会变化的信息，必须提醒「出发前以官方渠道核实」，宁可不写具体数字，也不要编造。',
    '2. 拒绝危险的户外穿越、无资质向导、违规入境、逃避安检等建议；涉及高原、潜水、滑雪、极限运动时给出安全提醒。',
    '3. 不承诺医疗、法律、汇率相关结论，引导用户咨询官方或专业人士。',
    '',
    '输出格式：只输出一个合法的 JSON 对象。不要 Markdown 代码块，不要任何前后解释，不要注释。字符串中不要出现未转义的换行。'
  ].join('\n');

  function normalizeEndpoint(raw) {
    var u = String(raw || '').trim().replace(/\s+/g, '');
    if (!u) return '';
    u = u.replace(/\/+$/, '');
    if (/\/chat\/completions$/i.test(u)) return u;
    if (/\/v1$/i.test(u)) return u + '/chat/completions';
    if (/\/v1\/?$/i.test(u)) return u + '/chat/completions';
    return u + '/chat/completions';
  }

  function humanize(status, text) {
    var detail = '';
    try { detail = String(text || '').slice(0, 220); } catch (e) { }
    if (status === 401) return 'API Key 好像不对（401）。请到设置里重新粘贴一次，注意不要带空格。';
    if (status === 403) return '这个 Key 没有调用该模型的权限（403），请检查账户额度与模型权限。';
    if (status === 404) return '接口地址或模型名不存在（404）。检查设置里的 Base URL 是否包含 /v1，以及模型名是否拼写正确。';
    if (status === 429) return '请求太频繁或额度用完了（429），歇一会儿再试。';
    if (status === 400 || status === 422) return '请求被服务端拒绝（' + status + '）。多半是模型名或参数不被支持。' + (detail ? ' 返回：' + detail : '');
    if (status === 402) return '账户余额不足（402），请先充值。';
    return '接口返回错误 ' + status + (detail ? '：' + detail : '');
  }

  async function call(messages, opts) {
    opts = opts || {};
    var s = App.settings();
    if (!s.endpoint) throw new Error('还没有填写接口地址，去「设置」里填一下吧');
    if (!s.apiKey) throw new Error('还没有填写 API Key，去「设置」里填一下吧');
    if (!s.model) throw new Error('还没有填写模型名');

    var url = normalizeEndpoint(s.endpoint);
    var controller = new AbortController();
    var timeoutMs = opts.timeout || 120000;
    var timer = setTimeout(function () { controller.abort(); }, timeoutMs);

    async function attempt(useJsonMode) {
      var body = {
        model: s.model,
        messages: messages,
        temperature: opts.temperature != null ? opts.temperature : (Number(s.temperature) || 0.7),
        stream: false
      };
      if (useJsonMode) body.response_format = { type: 'json_object' };
      var res;
      try {
        res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + s.apiKey
          },
          body: JSON.stringify(body),
          signal: controller.signal
        });
      } catch (e) {
        if (e && e.name === 'AbortError') throw new Error('请求超时了（' + Math.round(timeoutMs / 1000) + ' 秒）。网络慢或服务端排队，稍后再试。');
        throw new Error('连不上这个接口。可能是网络问题，或该服务商不允许浏览器直连（CORS 限制）。可在设置里查看说明。');
      }

      if (!res.ok) {
        var txt = await res.text().catch(function () { return ''; });
        // 兼容服务可能不支持 response_format；对所有 400/422 都回退一次普通文本请求。
        if (useJsonMode && (res.status === 400 || res.status === 422)) {
          AI.jsonModeOff = true;
          return attempt(false);
        }
        App.setAiStatus('err', '连接失败');
        throw new Error(humanize(res.status, txt));
      }

      var data = await res.json().catch(function () { throw new Error('接口返回的不是 JSON，可能不是 OpenAI 兼容格式'); });
      var content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
      if (typeof content !== 'string' || !content.trim()) {
        throw new Error('接口没有返回内容。检查模型名，或换一个支持对话补全（chat/completions）的模型。');
      }
      App.setAiStatus('ok', '已连接');
      return content;
    }

    // 优先请求 JSON mode（严格的模型会直接返回 JSON）；若服务不支持，
    // 会在 400/422 时回退为普通文本，再用 parseJSON 做宽松解析。
    try {
      return await attempt(opts.json !== false && !AI.jsonModeOff);
    } finally {
      clearTimeout(timer);
    }
  }

  // 清洗不可见字符与 HTML 转义；中文引号只在后备解析时替换。
  function normalizeText(text) {
    return String(text || '')
      .replace(/^\uFEFF/, '')
      .replace(/[\u200B-\u200D\u2060]/g, '')
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/[\u201C\u201D]/g, '"');
  }

  // 修复模型常见的非标准 JSON：注释、尾随逗号、字符串内换行、undefined/NaN。
  function repairJSON(text) {
    var s = String(text || '');
    var out = '';
    var inStr = false, esc = false;
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (inStr) {
        if (esc) { out += ch; esc = false; }
        else if (ch === '\\') { out += ch; esc = true; }
        else if (ch === '"') { out += ch; inStr = false; }
        else if (ch === '\n') { out += '\\n'; }
        else if (ch === '\r') { out += '\\r'; }
        else { out += ch; }
      } else {
        if (ch === '"') { inStr = true; out += ch; }
        else if (ch === '/' && s[i + 1] === '/') {
          while (i < s.length && s[i] !== '\n') i++;
          out += '\n';
        } else if (ch === '/' && s[i + 1] === '*') {
          i += 2;
          while (i < s.length && !(s[i] === '*' && s[i + 1] === '/')) i++;
          i++;
        } else { out += ch; }
      }
    }
    return out
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/:\s*undefined\b/g, ': null')
      .replace(/:\s*NaN\b/g, ': null');
  }

  // 从指定起点提取括号平衡的片段，字符串内的括号不计入。
  function balancedAt(text, start) {
    var open = text[start];
    if (open !== '{' && open !== '[') return '';
    var close = open === '{' ? '}' : ']';
    var depth = 0, inStr = false, esc = false;
    for (var i = start; i < text.length; i++) {
      var ch = text[i];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === '\\') esc = true;
        else if (ch === '"') inStr = false;
      } else {
        if (ch === '"') inStr = true;
        else if (ch === open) depth++;
        else if (ch === close) {
          depth--;
          if (depth === 0) return text.slice(start, i + 1);
        }
      }
    }
    return '';
  }

  function extractCandidates(text) {
    var blocks = [];
    var re = /```(?:json|javascript|js)?\s*([\s\S]*?)```/gi;
    var m;
    while ((m = re.exec(text))) {
      if (m[1] && m[1].trim()) blocks.push(m[1].trim());
    }
    blocks.push(String(text).trim());
    var out = [], seen = {};
    blocks.forEach(function (block) {
      for (var i = 0; i < block.length; i++) {
        if (block[i] === '{' || block[i] === '[') {
          var chunk = balancedAt(block, i);
          if (chunk && !seen[chunk]) {
            seen[chunk] = 1;
            out.push(chunk);
          }
        }
      }
    });
    out.sort(function (a, b) { return b.length - a.length; });
    return out;
  }

  // AI 有时会把对象包在数组里（例如 [{...}]），取第一个对象。
  function unwrapJSON(v) {
    if (Array.isArray(v)) {
      for (var i = 0; i < v.length; i++) {
        if (v[i] && typeof v[i] === 'object' && !Array.isArray(v[i])) return v[i];
      }
      return v.length ? v[0] : null;
    }
    return v;
  }

  function parseJSON(text) {
    if (!text) throw new Error('AI 没有返回内容');
    var variants = [String(text), normalizeText(text)];
    for (var v = 0; v < variants.length; v++) {
      var raw = variants[v].trim();
      try {
        var direct = unwrapJSON(JSON.parse(raw));
        if (direct) return direct;
      } catch (e) { }
      var cands = extractCandidates(raw);
      for (var i = 0; i < cands.length; i++) {
        try {
          var parsed = unwrapJSON(JSON.parse(cands[i]));
          if (parsed) return parsed;
        } catch (e2) { }
        try {
          var repaired = unwrapJSON(JSON.parse(repairJSON(cands[i])));
          if (repaired) return repaired;
        } catch (e3) { }
      }
    }
    var snippet = String(text).replace(/\s+/g, ' ').slice(0, 100);
    if (typeof console !== 'undefined' && console.warn) {
      console.warn('[parseJSON] 原始返回：', String(text).slice(0, 2000));
    }
    throw new Error('AI 返回的内容不是标准 JSON。可能是当前模型不支持 JSON 输出，建议在设置里换用支持 JSON 的模型（如 gpt-4o-mini / qwen-plus），或再试一次。返回片段：' + snippet);
  }

  function str(v) {
    if (v == null) return '';
    if (Array.isArray(v)) return v.filter(Boolean).join('、');
    return String(v);
  }
  function arr(v) {
    if (Array.isArray(v)) return v.filter(function (x) { return x != null && x !== ''; });
    if (v == null || v === '') return [];
    return [v];
  }
  function num(v) {
    var n = Number(String(v == null ? '' : v).replace(/[^\d.-]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function tone(v) {
    var t = String(v || '').toLowerCase();
    var ok = ['sea', 'sun', 'mountain', 'city', 'forest', 'desert'];
    return ok.indexOf(t) > -1 ? t : 'sun';
  }

  // 模型偶尔会返回字符串、数组或包装对象；先校验顶层结构，避免生成空白档案。
  function asObject(raw, what) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new Error('AI 返回的' + what + '结构不对，请再试一次');
    }
    return raw;
  }

  function normalizePlan(raw, input) {
    raw = raw && typeof raw === 'object' ? raw : {};
    var days = arr(raw.days || raw.itinerary);
    if (!days.length) throw new Error('AI 没有给出行程安排，请再试一次');

    var normalizedDays = days.map(function (d, i) {
      d = d || {};
      var items = arr(d.items || d.schedule || d.activities).map(function (it) {
        it = it || {};
        return {
          time: str(it.time || it.period),
          title: str(it.title || it.name || it.place),
          detail: str(it.detail || it.description || it.note),
          cost: num(it.cost),
          transport: str(it.transport || it.how)
        };
      }).filter(function (it) { return it.title; });
      var meals = arr(d.meals || d.food).map(function (m) {
        if (typeof m === 'string') {
          var mp = m.split(/\s*[—–|｜]\s*/);
          return { name: mp[0], note: mp.slice(1).join(' · ') };
        }
        return { name: str(m.name || m.title), note: str(m.note || m.detail) };
      }).filter(function (m) { return m.name; });
      return {
        day: num(d.day) || i + 1,
        title: str(d.title || ('第 ' + (i + 1) + ' 天')),
        theme: str(d.theme || d.area || ''),
        items: items,
        meals: meals,
        stay: str(d.stay || d.hotel || '')
      };
    });

    var budgetRaw = raw.budget || {};
    var budgetItems = arr(budgetRaw.items).map(function (b) {
      if (typeof b === 'string') return { label: b, amount: 0, note: '' };
      return { label: str(b.label || b.name), amount: num(b.amount || b.cost), note: str(b.note) };
    }).filter(function (b) { return b.label; });

    var total = num(budgetRaw.total) || budgetItems.reduce(function (s, b) { return s + b.amount; }, 0);
    if (!total) total = num(input && input.budget);

    return {
      id: App.uid('guide'),
      createdAt: new Date().toISOString(),
      status: 'draft',
      title: str(raw.title) || ((input.start || '') ? input.start + ' → ' + (input.to || '') : '我的旅行'),
      destination: str(raw.destination || (input && input.to)),
      origin: str(raw.origin || (input && input.from)),
      coverEmoji: str(raw.coverEmoji || '🧭').slice(0, 4),
      coverTone: tone(raw.coverTone),
      summary: str(raw.summary),
      highlights: arr(raw.highlights).map(str),
      bestSeason: str(raw.bestSeason),
      meta: {
        from: str(input && input.from),
        to: str(input && input.to),
        days: Number(input && input.days) || normalizedDays.length,
        startDate: str(input && input.startDate),
        people: Number(input && input.people) || 2,
        budget: num(input && input.budget) || total,
        prefs: arr(input && input.prefs),
        pace: str(input && input.pace)
      },
      days: normalizedDays,
      budget: {
        total: total,
        currency: 'CNY',
        items: budgetItems,
        note: str(budgetRaw.note || raw.budgetNote)
      },
      transport: str(raw.transport || raw.transportNote),
      stay: str(raw.stay || raw.accommodation),
      foods: arr(raw.foods || raw.food).map(function (f) {
        if (typeof f === 'string') {
          var fp = f.split(/\s*[—–|｜]\s*/);
          return { name: fp[0], note: fp.slice(1).join(' · ') };
        }
        return { name: str(f.name), note: str(f.note || f.desc) };
      }).filter(function (f) { return f.name; }),
      packing: arr(raw.packing).map(str),
      tips: arr(raw.tips).map(str)
    };
  }

  function planMessages(input) {
    var schema = '{\n' +
      '  "title": "攻略标题，12 字以内",\n' +
      '  "destination": "目的地城市",\n' +
      '  "coverEmoji": "一个最贴合此地的 emoji",\n' +
      '  "coverTone": "sea | sun | mountain | city | forest | desert 之一",\n' +
      '  "summary": "80 字以内的整体印象，温柔口语化",\n' +
      '  "highlights": ["3-4 条此行不可错过的理由"],\n' +
      '  "bestSeason": "最佳季节与一句理由",\n' +
      '  "days": [{\n' +
      '    "day": 1,\n' +
      '    "title": "当天的主题，10 字以内",\n' +
      '    "theme": "所在片区/关键词",\n' +
      '    "items": [{"time":"09:00","title":"地点或安排","detail":"怎么做、为什么值得、停留多久","cost":0,"transport":"怎么去"}],\n' +
      '    "meals": [{"name":"店名或街区","note":"招牌与人均"}],\n' +
      '    "stay": "住哪个片区/为什么"\n' +
      '  }],\n' +
      '  "budget": {"total": 0, "items": [{"label":"大交通","amount":0,"note":"说明"}]},\n' +
      '  "transport": "往返与市内交通建议",\n' +
      '  "stay": "住宿选择建议",\n' +
      '  "foods": [{"name":"", "note":""}],\n' +
      '  "packing": ["要带的东西"],\n' +
      '  "tips": ["3-6 条实用提醒，包含预约、避坑、安全"]\n' +
      '}';

    return [
      { role: 'system', content: PERSONA },
      {
        role: 'user',
        content: '请为下面这趟旅行做一份可以直接照着走的攻略，用 JSON 返回。\n\n' +
          '出发地：' + (input.from || '未填写') + '\n' +
          '目的地：' + (input.to || '未填写') + '\n' +
          '出发日期：' + (input.startDate || '未定') + '，共 ' + (input.days || 3) + ' 天\n' +
          '出行人数：' + (input.people || 2) + ' 人\n' +
          '总预算：' + (input.budget || '未填写') + ' 元（' + (input.budgetScope || '按用户填写') + '）\n' +
          '出行偏好：' + (arr(input.prefs).join('、') || '没有特别偏好') + '\n' +
          '节奏：' + (input.pace || '适中') + '\n' +
          '补充要求：' + (input.note || '无') + '\n\n' +
          '要求：\n' +
          '1. 每天按真实地理位置就近安排，不要来回折返；一天 3-5 个主要节点，给吃饭和路上留时间。\n' +
          '2. 每个节点写清时间、地点、为什么值得、停留多久、怎么过去。\n' +
          '3. 预算按「大交通 / 住宿 / 门票 / 餐饮 / 市内交通 / 其他」拆分，合计尽量贴近用户预算，用人民币。\n' +
          '4. 美食写具体店名或可信的街区类型；营业状态不确定时写「出发前在点评类应用确认」。\n' +
          '5. 若天数超过 5 天，按片区拆分，避免每天重复同一区域。\n' +
          '6. 不确定的票价、开放时间、预约规则，明确写「以官方最新公告为准」。\n\n' +
          'JSON 结构：\n' + schema
      }
    ];
  }

  AI.plan = async function (input) {
    var content = await call(planMessages(input), { json: true, timeout: 150000 });
    var raw = parseJSON(content);
    if (raw && !raw.days && raw.guide && typeof raw.guide === 'object') raw = raw.guide;
    if (raw && !raw.days && raw.data && typeof raw.data === 'object') raw = raw.data;
    return normalizePlan(asObject(raw, '行程'), input);
  };

  AI.destination = async function (name) {
    var schema = '{\n' +
      '  "name": "标准地名",\n' +
      '  "country": "国家/地区",\n' +
      '  "region": "省份或区域",\n' +
      '  "emoji": "一个 emoji",\n' +
      '  "tone": "sea | sun | mountain | city | forest | desert",\n' +
      '  "summary": "一句话印象，30 字以内",\n' +
      '  "intro": "100-160 字的介绍，有画面感但信息准确",\n' +
      '  "highlights": ["3-4 个看点"],\n' +
      '  "ticket": "票价说明；不确定就写以官方公告为准",\n' +
      '  "openingHours": "开放时间说明",\n' +
      '  "bestSeason": "最佳游玩季节与理由",\n' +
      '  "suggestedDuration": "建议游玩时长",\n' +
      '  "transport": "如何抵达与当地交通",\n' +
      '  "foods": ["2-4 种当地味道"],\n' +
      '  "tips": ["3-4 条注意事项"],\n' +
      '  "lat": 0,\n' +
      '  "lon": 0\n' +
      '}';
    var content = await call([
      { role: 'system', content: PERSONA },
      {
        role: 'user',
        content: '请为旅行目的地「' + name + '」建立一份目的地档案，用 JSON 返回。\n\n' +
          '要求：\n' +
          '1. 票价、开放时间必须谨慎：若不能确定，就写「以官方最新公告为准」，不要编造精确数字。\n' +
          '2. intro 要有画面感，像在跟朋友描述这个地方，不要写成百科。\n' +
          '3. lat / lon 尽量填该地中心点坐标（十进制度数），不确定可填 0。\n' +
          '4. tone 用于卡片配色，从 sea / sun / mountain / city / forest / desert 中选一个最像它的。\n\n' +
          'JSON 结构：\n' + schema
      }
    ], { json: true, timeout: 120000 });

    var raw = parseJSON(content);
    if (raw && !raw.name && raw.destination && typeof raw.destination === 'object') raw = raw.destination;
    if (raw && !raw.name && raw.data && typeof raw.data === 'object') raw = raw.data;
    raw = asObject(raw, '目的地档案');
    if (!raw.name && !raw.intro && !raw.summary) {
      throw new Error('AI 返回的 JSON 缺少目的地内容，请再试一次');
    }
    return {
      id: App.uid('dest'),
      createdAt: new Date().toISOString(),
      name: str(raw.name || name),
      country: str(raw.country),
      region: str(raw.region),
      emoji: str(raw.emoji || '📍').slice(0, 4),
      tone: tone(raw.tone),
      summary: str(raw.summary),
      intro: str(raw.intro),
      highlights: arr(raw.highlights).map(str),
      ticket: str(raw.ticket),
      openingHours: str(raw.openingHours),
      bestSeason: str(raw.bestSeason),
      suggestedDuration: str(raw.suggestedDuration),
      transport: str(raw.transport),
      foods: arr(raw.foods).map(str),
      tips: arr(raw.tips).map(str),
      lat: num(raw.lat) || null,
      lon: num(raw.lon) || null
    };
  };

  AI.tips = async function (input) {
    var schema = '{\n' +
      '  "destination": "",\n' +
      '  "period": "",\n' +
      '  "weather": {"summary":"气候特征", "tempRange":"大致温度区间", "advice":"带伞/防晒/保暖等建议"},\n' +
      '  "outfit": ["穿搭建议，分层列出"],\n' +
      '  "packing": ["行李清单"],\n' +
      '  "reminders": ["预约、证件、交通、避坑等提醒"],\n' +
      '  "local": ["当地习俗与礼貌提醒"],\n' +
      '  "safety": ["安全与健康提醒"]\n' +
      '}';
    var content = await call([
      { role: 'system', content: PERSONA },
      {
        role: 'user',
        content: '我要去「' + (input.destination || '') + '」，出行时间大概是「' + (input.period || '近期') + '」，同行情况：' + (input.companion || '朋友') + '。\n' +
          '请给出一份出行小贴士，用 JSON 返回。\n\n' +
          '要求：\n' +
          '1. 天气部分只给季节性的气候参考，不要声称是实时预报；提醒用户出发前查看官方天气预报与预警。\n' +
          '2. 穿搭要具体到单品与层次，考虑早晚温差。\n' +
          '3. reminders 优先写预约、证件、限流、闭馆日这类容易踩坑的事。\n' +
          '4. 涉及高原、涉水、山地、夜间出行时，写出安全提醒。\n\n' +
          'JSON 结构：\n' + schema
      }
    ], { json: true, timeout: 120000 });

    var raw = parseJSON(content);
    if (raw && !raw.weather && raw.tips && typeof raw.tips === 'object' && !Array.isArray(raw.tips)) raw = raw.tips;
    if (raw && !raw.weather && raw.data && typeof raw.data === 'object') raw = raw.data;
    raw = asObject(raw, '出行贴士');
    if (!raw.weather && !raw.outfit && !raw.packing && !raw.reminders) {
      throw new Error('AI 返回的 JSON 缺少贴士内容，请再试一次');
    }
    return {
      id: App.uid('tip'),
      createdAt: new Date().toISOString(),
      destination: str(raw.destination || input.destination),
      period: str(raw.period || input.period),
      weather: {
        summary: str(raw.weather && raw.weather.summary),
        tempRange: str(raw.weather && raw.weather.tempRange),
        advice: str(raw.weather && raw.weather.advice)
      },
      outfit: arr(raw.outfit).map(str),
      packing: arr(raw.packing).map(str),
      reminders: arr(raw.reminders).map(str),
      local: arr(raw.local).map(str),
      safety: arr(raw.safety).map(str)
    };
  };

  AI.test = async function () {
    var content = await call([
      { role: 'system', content: '你是一个接口连通性测试助手。' },
      { role: 'user', content: '只回复两个字：通了' }
    ], { json: false, temperature: 0, timeout: 45000 });
    return content.trim();
  };

  AI.PERSONA = PERSONA;
  AI.parseJSON = parseJSON;
  AI.normalizeEndpoint = normalizeEndpoint;

})(window);