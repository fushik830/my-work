(function (window, document) {
  'use strict';

  var App = window.App;
  var esc = App.esc;
  var money = App.money;

  function findGuide(id) {
    var list = App.db.get('guides', []) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function tierById(id) {
    var list = App.data.budgets;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function defaultForm() {
    return {
      from: '',
      to: '',
      startDate: App.dates.iso(App.dates.addDays(new Date(), 7)),
      days: 4,
      people: 2,
      budget: 8000,
      tier: '',
      prefs: ['自然风光', '美食探店'],
      pace: '适中',
      note: ''
    };
  }

  function readForm(form) {
    var el = form.elements;
    var prefs = App.$$('#prefChips .chip[aria-pressed="true"]').map(function (b) { return b.dataset.pref; });
    var paceBtn = App.$('#paceChips .chip[aria-pressed="true"]');
    var tierBtn = App.$('#tierChips .chip[aria-pressed="true"]');
    return {
      from: (el.from.value || '').trim(),
      to: (el.to.value || '').trim(),
      startDate: el.startDate.value || '',
      days: Math.max(1, Math.min(30, Number(el.days.value) || 1)),
      people: Math.max(1, Math.min(20, Number(el.people.value) || 1)),
      budget: Math.max(0, Number(el.budget.value) || 0),
      tier: tierBtn ? tierBtn.dataset.tier : '',
      prefs: prefs.length ? prefs : ['自然风光'],
      pace: paceBtn ? paceBtn.dataset.pace : '适中',
      note: (el.note.value || '').trim()
    };
  }

  function autosize(el) {
    if (!el || el.tagName !== 'TEXTAREA') return;
    el.style.height = 'auto';
    el.style.height = Math.max(26, el.scrollHeight + 2) + 'px';
  }

  function autosizeAll(root) {
    App.$$('textarea.edit', root).forEach(autosize);
  }

  function mainShell() {
    var baseForm = defaultForm();
    var savedForm = App.db.get('form', null) || {};
    var form = {};
    for (var bk in baseForm) form[bk] = baseForm[bk];
    for (var sk in savedForm) if (savedForm[sk] != null) form[sk] = savedForm[sk];
    var prefs = form.prefs || [];
    var tiers = App.data.budgets.map(function (t) {
      return '<button type="button" class="chip" data-tier="' + t.id + '" aria-pressed="' + (form.tier === t.id) + '">' + esc(t.label) + '</button>';
    }).join('');
    var prefChips = App.data.prefs.map(function (p) {
      return '<button type="button" class="chip" data-pref="' + esc(p) + '" aria-pressed="' + (prefs.indexOf(p) > -1) + '">' + esc(p) + '</button>';
    }).join('');
    var paces = ['慢一点', '适中', '紧凑'].map(function (p) {
      return '<button type="button" class="chip" data-pace="' + p + '" aria-pressed="' + (form.pace === p) + '">' + p + '</button>';
    }).join('');

    var guides = App.db.get('guides', []) || [];

    return '<section class="view-head">' +
        '<div>' +
          '<p class="kicker">STEP 01 · 先说说你想怎么走</p>' +
          '<h1 class="display">把假期，<br>交给一条刚好的航线。</h1>' +
          '<p class="lede">填下出发地、想去的地方和预算，阿岚会替你排好每天的节奏。生成之后，每一行都能自己改，改到满意再确认。</p>' +
        '</div>' +
        '<div class="head-stamp"><div class="stamp"><b>AI</b>TRIP<br>PLANNER</div></div>' +
      '</section>' +

      '<form class="card plan-form" id="planForm" novalidate>' +
        '<div class="form-grid">' +
          '<label class="field"><span class="label">' + App.icon('route') + '出发地</span>' +
            '<input type="text" name="from" value="' + esc(form.from) + '" placeholder="例如：杭州" autocomplete="off"></label>' +
          '<label class="field"><span class="label">' + App.icon('pin') + '目的地</span>' +
            '<input type="text" name="to" value="' + esc(form.to) + '" placeholder="例如：京都" autocomplete="off"></label>' +
          '<label class="field"><span class="label">' + App.icon('calendar') + '出发日期</span>' +
            '<input type="date" name="startDate" value="' + esc(form.startDate) + '"></label>' +
          '<div class="field"><span class="label">' + App.icon('clock') + '旅行天数</span>' +
            '<div class="stepper"><button type="button" data-step="-1" data-target="days" aria-label="减少">−</button>' +
            '<input type="number" name="days" min="1" max="30" value="' + esc(form.days) + '">' +
            '<button type="button" data-step="1" data-target="days" aria-label="增加">+</button></div></div>' +
          '<div class="field"><span class="label">' + App.icon('compass') + '同行人数</span>' +
            '<div class="stepper"><button type="button" data-step="-1" data-target="people" aria-label="减少">−</button>' +
            '<input type="number" name="people" min="1" max="20" value="' + esc(form.people) + '">' +
            '<button type="button" data-step="1" data-target="people" aria-label="增加">+</button></div></div>' +
          '<div class="field"><span class="label">' + App.icon('wallet') + '总预算（元）</span>' +
            '<input type="number" name="budget" min="0" step="100" value="' + esc(form.budget) + '" placeholder="8000">' +
            '<div class="chips" id="tierChips" style="margin-top:2px">' + tiers + '</div></div>' +
          '<div class="field field--full"><span class="label">' + App.icon('spark') + '喜欢什么（可多选）</span>' +
            '<div class="chips" id="prefChips">' + prefChips + '</div></div>' +
          '<div class="field field--full"><span class="label">' + App.icon('plane') + '节奏</span>' +
            '<div class="chips" id="paceChips">' + paces + '</div></div>' +
          '<label class="field field--full"><span class="label">还有什么想说的（可选）</span>' +
            '<textarea name="note" rows="2" placeholder="例如：带爸妈，不想走太多路；想拍日落；不吃辣……">' + esc(form.note) + '</textarea></label>' +
        '</div>' +
        '<div class="form-actions">' +
          '<button class="btn btn--primary btn--lg" type="submit">' + App.icon('spark') + '<span>让阿岚规划</span></button>' +
          '<button class="btn btn--ghost btn--lg" type="button" data-act="blank-guide">' + App.icon('edit') + '自己写一份</button>' +
          '<span class="tiny dim">先核对事实，再给路线 · 不确定的信息会标注「以官方为准」</span>' +
        '</div>' +
      '</form>' +

      '<div id="draftArea">' + (App.db.get('draft', null) ? draftHTML(App.db.get('draft', null)) : '') + '</div>' +

      '<section>' +
        '<div class="section-head">' +
          '<div><h2 class="section-title">' + App.icon('download') + '我的攻略</h2>' +
          '<p class="section-sub">确认过的攻略会存在这台设备里，可随时下载 Word' + (guides.length ? ' · 共 ' + guides.length + ' 份' : '') + '</p></div>' +
        '</div>' +
        (guides.length ? '<div class="fav-list">' + guides.map(guideRow).join('') + '</div>'
          : App.empty('compass', '还没有确认的攻略', '上面填一下，让阿岚先给你一版初稿')) +
      '</section>';
  }

  function guideRow(g) {
    var m = g.meta || {};
    return '<div class="fav-item" data-open-guide="' + esc(g.id) + '">' +
        '<div class="fav-item__ico">' + esc(g.coverEmoji || '🧭') + '</div>' +
        '<div class="fav-item__main">' +
          '<strong>' + esc(g.title || g.destination || '旅行攻略') + '</strong>' +
          '<span>' + esc([m.days ? m.days + ' 天' : '', m.budget ? '预算 ' + money(m.budget) : '', g.confirmedAt ? App.dates.fmt(String(g.confirmedAt).slice(0, 10)) + ' 确认' : ''].filter(Boolean).join(' · ')) + '</span>' +
        '</div>' +
        '<div class="row">' +
          '<button class="btn btn--ghost btn--sm" data-act="word" data-id="' + esc(g.id) + '">' + App.icon('download') + 'Word</button>' +
          '<button class="icon-btn icon-btn--sm icon-btn--danger" data-act="delete" data-id="' + esc(g.id) + '" aria-label="删除攻略">' + App.icon('trash') + '</button>' +
        '</div>' +
      '</div>';
  }

  function draftHTML(g) {
    var m = g.meta || {};
    var dayCount = g.days.length;
    var nights = Math.max(0, dayCount - 1);
    var hero = '<div class="guide__hero">' +
        '<div class="cover cover--' + esc(g.coverTone) + ' guide__cover">' +
          '<div><span class="route">FROM ' + esc(m.from || '哪里') + '</span>' +
          '<div class="place">' + esc(g.destination || m.to || '目的地') + '</div></div>' +
          '<div class="cover__emoji">' + esc(g.coverEmoji || '🧭') + '</div>' +
        '</div>' +
        '<div class="guide__intro">' +
          '<div class="row row--wrap">' +
            '<span class="badge badge--accent">初稿 · 可以直接改</span>' +
            '<span class="badge">' + dayCount + ' 天 ' + nights + ' 晚</span>' +
            '<span class="badge">' + (m.people || 2) + ' 人</span>' +
            (m.budget ? '<span class="badge">预算 ' + money(m.budget) + '</span>' : '') +
          '</div>' +
          '<input class="edit edit--title" style="font-size:19px" data-path="title" value="' + esc(g.title) + '" placeholder="给这趟旅行起个名字">' +
          '<textarea class="edit edit--note" data-path="summary" rows="2" placeholder="一句话说清这趟旅行的气质">' + esc(g.summary) + '</textarea>' +
          '<label class="field"><span class="label">亮点 · 每行一条</span>' +
            '<textarea class="edit edit--note" data-kind="lines" data-path="highlights" rows="2" placeholder="这趟最值得的三件事">' + esc((g.highlights || []).join('\n')) + '</textarea></label>' +
        '</div>' +
      '</div>';

    var days = g.days.map(function (d, di) {
      return dayEditHTML(d, di);
    }).join('');

    var budgetItems = (g.budget.items || []).map(function (b, bi) {
      return '<div class="budget-row">' +
          '<input class="edit" style="flex:1;min-width:0" data-path="budget.items.' + bi + '.label" value="' + esc(b.label) + '" placeholder="项目">' +
          '<input class="edit edit--cost" data-kind="number" data-path="budget.items.' + bi + '.amount" value="' + (b.amount || 0) + '" placeholder="0">' +
          '<button class="icon-btn icon-btn--sm icon-btn--danger" data-act="del-budget" data-index="' + bi + '" aria-label="删除">' + App.icon('close') + '</button>' +
        '</div>';
    }).join('');

    var side = '<div class="stack">' +
        '<div class="card">' +
          '<div class="panel-title">' + App.icon('wallet') + '预算参考</div>' +
          '<div class="budget-list">' + (budgetItems || '<p class="tiny dim">还没有预算明细</p>') + '</div>' +
          '<div class="row row--between" style="margin-top:14px;padding-top:12px;border-top:1px dashed var(--line)">' +
            '<span class="micro">合计</span><strong class="num" id="budgetTotal" style="font-size:18px">' + money(g.budget.total) + '</strong>' +
          '</div>' +
          '<button class="btn btn--quiet btn--sm" data-act="add-budget" style="margin-top:6px">' + App.icon('plus') + '再加一项</button>' +
        '</div>' +
        '<div class="card"><div class="panel-title">' + App.icon('route') + '交通</div>' +
          '<textarea class="edit edit--note" data-path="transport" rows="3" placeholder="往返与市内交通">' + esc(g.transport) + '</textarea></div>' +
        '<div class="card"><div class="panel-title">' + App.icon('pin') + '住宿</div>' +
          '<textarea class="edit edit--note" data-path="stay" rows="3" placeholder="住哪个片区">' + esc(g.stay) + '</textarea></div>' +
        '<div class="card"><div class="panel-title">' + App.icon('spark') + '在地味道</div>' +
          '<textarea class="edit edit--note" data-kind="meals" data-path="foods" rows="3" placeholder="每行一条：店名 — 招牌">' +
            esc((g.foods || []).map(function (f) { return f.name + (f.note ? ' — ' + f.note : ''); }).join('\n')) +
          '</textarea></div>' +
        '<div class="card"><div class="panel-title">' + App.icon('shield') + '行李清单</div>' +
          '<textarea class="edit edit--note" data-kind="lines" data-path="packing" rows="4" placeholder="每行一件">' + esc((g.packing || []).join('\n')) + '</textarea></div>' +
        '<div class="card"><div class="panel-title">' + App.icon('bell') + '出行提醒</div>' +
          '<textarea class="edit edit--note" data-kind="lines" data-path="tips" rows="5" placeholder="每行一条">' + esc((g.tips || []).join('\n')) + '</textarea></div>' +
      '</div>';

    return '<article class="guide" id="draftBox" style="margin-top:34px">' +
        '<div class="section-head" style="margin-top:0">' +
          '<div><p class="kicker" style="margin-bottom:6px">STEP 02 · 这是阿岚的初稿</p>' +
          '<h2 class="section-title">看一看，改一改</h2>' +
          '<p class="section-sub">每一行都可以直接编辑；不想写时点右上角 × 或「放弃初稿」收起。</p></div>' +
          '<div class="row" style="gap:8px;align-items:center;flex:none">' +
            '<span class="badge badge--accent">未确认</span>' +
            '<button class="icon-btn icon-btn--sm icon-btn--danger" data-act="discard-draft" aria-label="放弃初稿" title="放弃初稿">' + App.icon('close') + '</button>' +
          '</div>' +
        '</div>' +
        hero +
        '<div class="split">' +
          '<div class="card">' +
            '<div class="row row--between" style="margin-bottom:14px">' +
              '<div class="panel-title" style="margin:0">' + App.icon('calendar') + '每日行程</div>' +
              '<button class="btn btn--quiet btn--sm" data-act="add-day">' + App.icon('plus') + '加一天</button>' +
            '</div>' +
            '<div class="days">' + days + '</div>' +
          '</div>' +
          side +
        '</div>' +
        '<div class="sticky-actions">' +
          '<button class="btn btn--danger" data-act="discard-draft">' + App.icon('close') + '放弃初稿</button>' +
          '<span class="spacer"></span>' +
          '<button class="btn btn--ghost" data-act="regen">' + App.icon('refresh') + '换一版</button>' +
          '<button class="btn btn--primary" data-act="confirm">' + App.icon('check') + '确认生成攻略</button>' +
        '</div>' +
      '</article>';
  }

  function dayEditHTML(d, di) {
    var slots = (d.items || []).map(function (it, ii) {
      return '<div class="slot">' +
          '<div class="slot__time">' +
            '<input class="edit edit--time" data-path="days.' + di + '.items.' + ii + '.time" value="' + esc(it.time) + '" placeholder="09:00">' +
          '</div>' +
          '<div class="slot__body">' +
            '<input class="edit edit--title" data-path="days.' + di + '.items.' + ii + '.title" value="' + esc(it.title) + '" placeholder="去哪儿、做什么">' +
            '<textarea class="edit edit--note" rows="1" data-path="days.' + di + '.items.' + ii + '.detail" placeholder="怎么玩、为什么值得、停留多久">' + esc(it.detail) + '</textarea>' +
            '<div class="row row--wrap" style="margin-top:2px">' +
              '<span class="micro">交通</span>' +
              '<input class="edit tiny" style="flex:1;min-width:80px" data-path="days.' + di + '.items.' + ii + '.transport" value="' + esc(it.transport) + '" placeholder="地铁 / 步行 15 分钟">' +
              '<span class="micro">花费</span>' +
              '<input class="edit edit--cost" data-kind="number" data-path="days.' + di + '.items.' + ii + '.cost" value="' + (it.cost || 0) + '">' +
            '</div>' +
          '</div>' +
          '<div class="slot__tools"><button class="icon-btn icon-btn--sm icon-btn--danger" data-act="del-slot" data-day="' + di + '" data-index="' + ii + '" aria-label="删除此安排">' + App.icon('close') + '</button></div>' +
        '</div>';
    }).join('');

    return '<section class="day" data-day="' + di + '">' +
        '<div class="day__head">' +
          '<span class="day__no">DAY ' + String(di + 1).padStart(2, '0') + '</span>' +
          '<input class="edit edit--title" style="max-width:280px" data-path="days.' + di + '.title" value="' + esc(d.title) + '" placeholder="这一天的主线">' +
          '<input class="edit tiny" style="max-width:180px" data-path="days.' + di + '.theme" value="' + esc(d.theme) + '" placeholder="片区 / 关键词">' +
        '</div>' +
        '<div class="slots">' + slots + '</div>' +
        '<div class="row row--wrap" style="margin:6px 0 0 70px;gap:14px">' +
          '<div class="row" style="flex:1;min-width:200px"><span class="micro">用餐</span>' +
            '<input class="edit tiny" style="flex:1" data-kind="meals" data-path="days.' + di + '.meals" value="' + esc((d.meals || []).map(function (x) { return x.name + (x.note ? ' — ' + x.note : ''); }).join(' | ')) + '" placeholder="店名 — 招牌，用 | 分隔">' +
          '</div>' +
          '<div class="row" style="flex:1;min-width:180px"><span class="micro">住宿</span>' +
            '<input class="edit tiny" style="flex:1" data-path="days.' + di + '.stay" value="' + esc(d.stay) + '" placeholder="片区 / 酒店">' +
          '</div>' +
        '</div>' +
        '<div class="row row--wrap" style="margin:8px 0 0 70px">' +
          '<button class="btn btn--quiet btn--sm" data-act="add-slot" data-day="' + di + '">' + App.icon('plus') + '加一个安排</button>' +
          '<button class="btn btn--quiet btn--sm" data-act="del-day" data-day="' + di + '">' + App.icon('trash') + '删掉这天</button>' +
        '</div>' +
      '</section>';
  }

  function docHTML(g) {
    var m = g.meta || {};
    var faved = !!(App.favorites && App.favorites.isFav('guide', g.id));
    var dayCount = g.days.length;
    var days = g.days.map(function (d, di) {
      var slots = (d.items || []).map(function (it) {
        return '<div class="slot">' +
            '<div class="slot__time">' + esc(it.time || '—') + '</div>' +
            '<div class="slot__body">' +
              '<strong style="font-size:14.5px;font-weight:600">' + esc(it.title) + '</strong>' +
              (it.detail ? '<p class="tiny muted" style="margin:2px 0 0;line-height:1.7">' + esc(it.detail) + '</p>' : '') +
              '<div class="row row--wrap tiny dim">' +
                (it.transport ? '<span>' + esc(it.transport) + '</span>' : '') +
                (it.cost ? '<span class="num">' + money(it.cost) + '</span>' : '') +
              '</div>' +
            '</div>' +
          '</div>';
      }).join('');
      return '<section class="day">' +
          '<div class="day__head"><span class="day__no">DAY ' + String(di + 1).padStart(2, '0') + '</span>' +
          '<h3 class="day__title">' + esc(d.title) + '</h3>' +
          (d.theme ? '<span class="badge">' + esc(d.theme) + '</span>' : '') + '</div>' +
          slots +
          (d.meals && d.meals.length ? '<p class="tiny muted" style="margin:8px 0 0"><strong>吃：</strong>' + esc(d.meals.map(function (x) { return x.name + (x.note ? '（' + x.note + '）' : ''); }).join('；')) + '</p>' : '') +
          (d.stay ? '<p class="tiny muted" style="margin:4px 0 0"><strong>住：</strong>' + esc(d.stay) + '</p>' : '') +
        '</section>';
    }).join('');

    var budgetRows = (g.budget.items || []).map(function (b) {
      return '<div class="budget-row"><span style="width:90px;flex:none">' + esc(b.label) + '</span>' +
        '<span class="bar"><i style="width:' + Math.min(100, Math.round((b.amount / Math.max(1, g.budget.total)) * 100)) + '%"></i></span>' +
        '<span class="num" style="width:72px;text-align:right;flex:none">' + money(b.amount) + '</span></div>';
    }).join('');

    var side = '<div class="stack">' +
        '<div class="card"><div class="panel-title">' + App.icon('wallet') + '预算</div>' +
          '<div class="budget-list">' + (budgetRows || '<p class="tiny dim">—</p>') + '</div>' +
          '<div class="row row--between" style="margin-top:12px;padding-top:10px;border-top:1px dashed var(--line)">' +
            '<span class="micro">合计</span><strong class="num">' + money(g.budget.total) + '</strong></div></div>' +
        (g.transport ? '<div class="card"><div class="panel-title">' + App.icon('route') + '交通</div><p class="tiny muted" style="margin:0;line-height:1.75">' + esc(g.transport) + '</p></div>' : '') +
        (g.stay ? '<div class="card"><div class="panel-title">' + App.icon('pin') + '住宿</div><p class="tiny muted" style="margin:0;line-height:1.75">' + esc(g.stay) + '</p></div>' : '') +
        ((g.foods || []).length ? '<div class="card"><div class="panel-title">' + App.icon('spark') + '在地味道</div>' +
          '<div class="mini-list">' + g.foods.map(function (f) {
            return '<div class="mini-item"><span class="dot"></span><span><strong style="font-weight:600">' + esc(f.name) + '</strong>' + (f.note ? ' — ' + esc(f.note) : '') + '</span></div>';
          }).join('') + '</div></div>' : '') +
        ((g.packing || []).length ? '<div class="card"><div class="panel-title">' + App.icon('shield') + '行李</div>' +
          '<div class="mini-list">' + g.packing.map(function (x) { return '<div class="mini-item"><span class="dot"></span><span>' + esc(x) + '</span></div>'; }).join('') + '</div></div>' : '') +
        ((g.tips || []).length ? '<div class="card"><div class="panel-title">' + App.icon('bell') + '提醒</div>' +
          '<div class="mini-list">' + g.tips.map(function (x) { return '<div class="mini-item"><span class="dot"></span><span>' + esc(x) + '</span></div>'; }).join('') + '</div></div>' : '') +
      '</div>';

    return '<section class="view-head">' +
        '<div>' +
          '<button class="btn btn--quiet btn--sm" data-act="back" style="margin-bottom:12px">' + App.icon('back') + '返回规划</button>' +
          '<p class="kicker">CONFIRMED · 已确认的攻略</p>' +
          '<h1 class="display">' + esc(g.title || '旅行攻略') + '</h1>' +
          '<p class="lede">' + esc([m.from, m.to].filter(Boolean).join(' → ') || '') +
            (m.startDate ? ' · ' + App.dates.fmtFull(m.startDate) + ' 出发' : '') +
            ' · ' + dayCount + ' 天 ' + Math.max(0, dayCount - 1) + ' 晚' +
            (m.people ? ' · ' + m.people + ' 人' : '') + '</p>' +
        '</div>' +
        '<div class="head-stamp"><div class="stamp"><b>已确认</b>' + (g.confirmedAt ? App.dates.fmt(String(g.confirmedAt).slice(0, 10)) : '') + '</div></div>' +
      '</section>' +

      '<article class="guide">' +
        '<div class="guide__hero">' +
          '<div class="cover cover--' + esc(g.coverTone) + ' guide__cover">' +
            '<div><span class="route">FROM ' + esc(m.from || '哪里') + '</span><div class="place">' + esc(g.destination || m.to || '目的地') + '</div></div>' +
            '<div class="cover__emoji">' + esc(g.coverEmoji || '🧭') + '</div>' +
          '</div>' +
          '<div class="guide__intro">' +
            '<div class="row row--wrap">' +
              '<span class="badge badge--ok">' + App.icon('check') + '已确认</span>' +
              (m.budget ? '<span class="badge">预算 ' + money(m.budget) + '</span>' : '') +
              (g.bestSeason ? '<span class="badge">' + esc(g.bestSeason) + '</span>' : '') +
            '</div>' +
            '<p class="prose" style="margin:0">' + esc(g.summary) + '</p>' +
            ((g.highlights || []).length ? '<div class="chips">' + g.highlights.map(function (h) { return '<span class="badge">' + esc(h) + '</span>'; }).join('') + '</div>' : '') +
          '</div>' +
        '</div>' +
        '<div class="split">' +
          '<div class="card">' +
            '<div class="panel-title">' + App.icon('calendar') + '每日行程</div>' +
            '<div class="days">' + days + '</div>' +
          '</div>' + side +
        '</div>' +
        '<div class="note"><span>' + App.icon('shield') + '</span>' +
          '<span>票价、开放时间、预约规则可能随季节调整，出发前请以官方渠道的最新公告为准。祝旅途顺利呀。</span></div>' +
        '<div class="sticky-actions">' +
          '<button class="btn btn--ghost" data-act="back">' + App.icon('back') + '返回</button>' +
          '<span class="spacer"></span>' +
          '<button class="btn btn--ghost" data-act="fav" id="favGuide">' + App.icon('star') + (faved ? '已收藏' : '收藏') + '</button>' +
          '<button class="btn btn--ghost" data-act="copy">' + App.icon('copy') + '复制文本</button>' +
          '<button class="btn btn--ghost" data-act="ics">' + App.icon('bell') + '加入手机日程</button>' +
          '<button class="btn" data-act="edit">' + App.icon('edit') + '继续修改</button>' +
          '<button class="btn btn--primary" data-act="word">' + App.icon('download') + '下载 Word</button>' +
        '</div>' +
      '</article>';
  }

  function renderDraft(root) {
    var box = root.querySelector('#draftArea');
    if (!box) return;
    var draft = App.db.get('draft', null);
    box.innerHTML = draft ? draftHTML(draft) : '';
    autosizeAll(box);
    if (draft) box.style.display = '';
  }

  function saveForm(form) {
    var data = readForm(form);
    App.db.set('form', data);
    return data;
  }

  function setPath(obj, path, value) {
    var parts = path.split('.');
    var cur = obj;
    for (var i = 0; i < parts.length - 1; i++) {
      if (cur[parts[i]] == null) cur[parts[i]] = {};
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = value;
  }

  function parseMeals(v, singleLine) {
    var chunks = singleLine ? String(v).split(/\s*[|｜]\s*/) : String(v).split(/\n/);
    return chunks.map(function (s) { return s.trim(); }).filter(Boolean).map(function (line) {
      var parts = line.split(/\s*[—–\-]\s*/);
      if (parts.length > 1) return { name: parts[0], note: parts.slice(1).join(' - ') };
      return { name: line, note: '' };
    });
  }

  function saveDraft(draft) {
    App.db.set('draft', draft);
  }

  App.registerView('plan', {
    render: function (params) {
      if (params && params.id) {
        var g = findGuide(params.id);
        if (!g) {
          // 攻略被删除或本地数据被清理后，旧详情地址自动回到规划表单。
          params.id = '';
          try {
            if (typeof history !== 'undefined' && history.replaceState) {
              history.replaceState(null, '', '#/plan');
            }
          } catch (e) { }
          setTimeout(function () {
            if (typeof App.toast === 'function') App.toast('这份攻略不在了，先重新规划一份吧');
          }, 0);
          return mainShell();
        }
        return docHTML(g);
      }
      return mainShell();
    },

    mount: function (root, params) {
      var saveSoon = App.debounce(function () {
        var d = App.db.get('draft', null);
        if (d) App.db.set('draft', d);
      }, 400);

      var detailGuide = params && params.id ? findGuide(params.id) : null;

      if (detailGuide) {
        App.delegate(root, 'click', '[data-act]', function (e, btn) {
          var act = btn.dataset.act;
          if (act === 'back') App.go('plan');
          if (act === 'word') {
            App.exportGuideWord(detailGuide);
            App.toast('Word 文档已开始下载');
          }
          if (act === 'copy') {
            var text = guideToText(detailGuide);
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(text).then(function () { App.toast('攻略文本已复制'); },
                function () { fallbackCopy(text); });
            } else fallbackCopy(text);
          }
          if (act === 'ics') {
            var n = App.exportGuideICS(detailGuide);
            if (n) App.toast('已导出 ' + n + ' 个日程，用手机日历打开就能提醒');
          }
          if (act === 'edit') {
            detailGuide.status = 'draft';
            saveDraft(detailGuide);
            App.go('plan');
            App.toast('文档已放回编辑器，改完再确认一次');
          }
          if (act === 'fav') {
            if (!App.favorites) return;
            var now = App.favorites.toggle({
              type: 'guide',
              refId: detailGuide.id,
              title: detailGuide.title || detailGuide.destination || '旅行攻略',
              subtitle: (detailGuide.meta && detailGuide.meta.to) || '',
              emoji: detailGuide.coverEmoji || '🧭',
              tone: detailGuide.coverTone
            });
            btn.innerHTML = App.icon('star') + (now ? '已收藏' : '收藏');
            btn.classList.toggle('btn--accent', now);
            btn.classList.toggle('btn--ghost', !now);
            App.toast(now ? '攻略已收藏，在收藏夹里能找到' : '已取消收藏');
          }
        });
        return;
      }

      var form = root.querySelector('#planForm');
      if (!form) {
        App.delegate(root, 'click', '[data-act]', function (e, btn) {
          if (btn.dataset.act === 'back') App.go('plan');
        });
        return;
      }

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!App.requireAI()) return;
        var input = saveForm(form);
        if (!input.to) {
          App.toast('先告诉我目的地吧', 'warn');
          form.elements.to.focus();
          return;
        }
        if (!input.from) input.from = '出发地待定';
        generate(input);
      });

      form.addEventListener('input', App.debounce(function () { saveForm(form); }, 300));

      App.delegate(form, 'click', '[data-step]', function (e, btn) {
        e.preventDefault();
        var target = btn.dataset.target;
        var inputEl = form.elements[target];
        var next = (Number(inputEl.value) || 1) + Number(btn.dataset.step);
        var max = target === 'days' ? 30 : 20;
        inputEl.value = Math.max(1, Math.min(max, next));
        saveForm(form);
      });

      App.delegate(form, 'click', '#tierChips .chip', function (e, btn) {
        App.$$('#tierChips .chip', form).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
        btn.setAttribute('aria-pressed', 'true');
        var tier = tierById(btn.dataset.tier);
        if (tier) {
          var days = Number(form.elements.days.value) || 1;
          var people = Number(form.elements.people.value) || 1;
          form.elements.budget.value = Math.round(tier.daily * days * people / 100) * 100;
        }
        saveForm(form);
      });

      App.delegate(form, 'click', '#prefChips .chip', function (e, btn) {
        var on = btn.getAttribute('aria-pressed') === 'true';
        btn.setAttribute('aria-pressed', on ? 'false' : 'true');
        saveForm(form);
      });

      App.delegate(form, 'click', '#paceChips .chip', function (e, btn) {
        App.$$('#paceChips .chip', form).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
        btn.setAttribute('aria-pressed', 'true');
        saveForm(form);
      });

      var draft = App.db.get('draft', null);
      if (draft) renderDraft(root);

      App.delegate(root, 'click', '[data-open-guide]', function (e, el) {
        if (e.target.closest('[data-act]')) return;
        App.go('plan', { id: el.dataset.openGuide });
      });

      App.delegate(root, 'input', '.edit', function (e, el) {
        var cur = App.db.get('draft', null);
        if (!cur) return;
        var path = el.dataset.path;
        if (!path) return;
        var kind = el.dataset.kind;
        var v = el.value;
        if (kind === 'number') v = Math.max(0, Number(String(v).replace(/[^\d.-]/g, '')) || 0);
        else if (kind === 'lines') v = String(v).split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
        else if (kind === 'meals') v = parseMeals(v, path.indexOf('.meals') > -1);
        setPath(cur, path, v);
        if (kind === 'number' && path.indexOf('budget.items') === 0) {
          cur.budget.total = (cur.budget.items || []).reduce(function (s, b) { return s + (Number(b.amount) || 0); }, 0);
          var totalEl = root.querySelector('#budgetTotal');
          if (totalEl) totalEl.textContent = money(cur.budget.total);
        }
        if (el.tagName === 'TEXTAREA') autosize(el);
        saveDraft(cur);
      });

      App.delegate(root, 'click', '[data-act]', function (e, btn) {
        var act = btn.dataset.act;
        var cur = App.db.get('draft', null);

        if (act === 'open-settings') {
          App.go('settings');
          return;
        }
        if (act === 'blank-guide') {
          if (!form) return;
          var createBlank = function () {
            var input = saveForm(form);
            var n = Math.max(1, Math.min(30, input.days || 3));
            var blankDays = [];
            for (var bi = 0; bi < n; bi++) {
              blankDays.push({
                day: bi + 1,
                title: '第 ' + (bi + 1) + ' 天',
                theme: '',
                items: [{ time: '', title: '', detail: '', cost: 0, transport: '' }],
                meals: [],
                stay: ''
              });
            }
            var blank = {
              id: App.uid('guide'),
              createdAt: new Date().toISOString(),
              status: 'draft',
              title: (input.to || '我的旅行') + '手帐',
              destination: input.to || '',
              origin: input.from || '',
              coverEmoji: '🧭',
              coverTone: 'sun',
              summary: '',
              highlights: [],
              bestSeason: '',
              meta: {
                from: input.from, to: input.to, days: n, startDate: input.startDate,
                people: input.people, budget: input.budget, prefs: input.prefs, pace: input.pace
              },
              days: blankDays,
              budget: { total: 0, currency: 'CNY', items: [], note: '' },
              transport: '',
              stay: '',
              foods: [],
              packing: [],
              tips: []
            };
            App.db.set('draft', blank);
            renderDraft(root);
            var box = App.$('#draftBox');
            if (box) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
            App.toast('空白手帐摊开了，想写什么都可以');
          };
          if (cur && cur.id) {
            App.confirm({
              title: '换一份空白手稿？',
              text: '当前未确认的初稿会被替换，已确认的攻略不受影响。',
              okText: '换一份',
              danger: true
            }).then(function (ok) { if (ok) createBlank(); });
          } else {
            createBlank();
          }
          return;
        }
        if (act === 'word' && btn.dataset.id) {
          var g = findGuide(btn.dataset.id);
          if (g) { App.exportGuideWord(g); App.toast('Word 文档已开始下载'); }
          return;
        }
        if (act === 'delete' && btn.dataset.id) {
          App.confirm({ title: '删掉这份攻略？', text: '删除后无法恢复，Word 文件不受影响。', okText: '删除', danger: true })
            .then(function (ok) {
              if (!ok) return;
              var list = (App.db.get('guides', []) || []).filter(function (x) { return x.id !== btn.dataset.id; });
              App.db.set('guides', list);
              App.toast('已删除');
              App.reload();
            });
          return;
        }
        if (act === 'regen') {
          var last = App.db.get('lastInput', null);
          if (!last) { App.toast('先填一下上面的表单', 'warn'); return; }
          generate(last);
          return;
        }
        if (!cur) return;

        if (act === 'discard-draft') {
          App.confirm({
            title: '放弃这份初稿？',
            text: '未确认的内容会被清掉；已经确认生成过的攻略不受影响。',
            okText: '放弃',
            danger: true
          }).then(function (ok) {
            if (!ok) return;
            App.store.remove('draft');
            renderDraft(root);
            App.toast('手稿已收起，需要时可以重新生成');
            var head = root.querySelector('.view-head');
            if (head) head.scrollIntoView({ behavior: 'smooth', block: 'start' });
          });
          return;
        }

        if (act === 'add-day') {
          cur.days.push({ day: cur.days.length + 1, title: '第 ' + (cur.days.length + 1) + ' 天', theme: '', items: [], meals: [], stay: '' });
          cur.meta.days = cur.days.length;
          saveDraft(cur);
          renderDraft(root);
          App.toast('加了一天，空白的地方自己填上');
        }
        if (act === 'del-day') {
          var di = Number(btn.dataset.day);
          if (cur.days.length <= 1) { App.toast('至少留一天呀', 'warn'); return; }
          App.confirm({ title: '删掉这一天？', text: '这一天的安排会一起删除。', okText: '删除', danger: true }).then(function (ok) {
            if (!ok) return;
            cur.days.splice(di, 1);
            cur.days.forEach(function (d, i) { d.day = i + 1; });
            cur.meta.days = cur.days.length;
            saveDraft(cur);
            renderDraft(root);
          });
        }
        if (act === 'add-slot') {
          var d = cur.days[Number(btn.dataset.day)];
          if (!d) return;
          d.items.push({ time: '', title: '', detail: '', cost: 0, transport: '' });
          saveDraft(cur);
          renderDraft(root);
        }
        if (act === 'del-slot') {
          var dd = cur.days[Number(btn.dataset.day)];
          if (!dd) return;
          dd.items.splice(Number(btn.dataset.index), 1);
          saveDraft(cur);
          renderDraft(root);
        }
        if (act === 'add-budget') {
          cur.budget.items.push({ label: '其他', amount: 0, note: '' });
          saveDraft(cur);
          renderDraft(root);
        }
        if (act === 'del-budget') {
          cur.budget.items.splice(Number(btn.dataset.index), 1);
          cur.budget.total = cur.budget.items.reduce(function (s, b) { return s + (Number(b.amount) || 0); }, 0);
          saveDraft(cur);
          renderDraft(root);
        }
        if (act === 'confirm') confirmDraft(root, cur);
      });
    }
  });

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); App.toast('攻略文本已复制'); }
    catch (e) { App.toast('复制失败，可以手动选中复制', 'warn'); }
    ta.remove();
  }

  function guideToText(g) {
    var m = g.meta || {};
    var lines = [g.title || '旅行攻略', ''];
    lines.push([m.from, m.to].filter(Boolean).join(' → '));
    lines.push([m.startDate ? App.dates.fmtFull(m.startDate) : '', m.days + ' 天', m.people + ' 人', m.budget ? '预算 ' + money(m.budget) : ''].filter(Boolean).join(' · '));
    if (g.summary) { lines.push(''); lines.push(g.summary); }
    if (g.highlights && g.highlights.length) { lines.push(''); lines.push('亮点：' + g.highlights.join(' / ')); }
    g.days.forEach(function (d, i) {
      lines.push('');
      lines.push('DAY ' + (i + 1) + ' · ' + d.title);
      d.items.forEach(function (it) {
        lines.push('  ' + (it.time || '--') + '  ' + it.title + (it.detail ? ' — ' + it.detail : ''));
      });
      if (d.meals && d.meals.length) lines.push('  吃：' + d.meals.map(function (x) { return x.name; }).join('、'));
      if (d.stay) lines.push('  住：' + d.stay);
    });
    if (g.tips && g.tips.length) { lines.push(''); lines.push('提醒：'); g.tips.forEach(function (t) { lines.push('  · ' + t); }); }
    lines.push('');
    lines.push('由 漫游 ROAMLY 生成 · 票价与开放时间请以官方公告为准');
    return lines.join('\n');
  }

  async function generate(input) {
    App.db.set('lastInput', input);
    App.busy('阿岚正在排路线…', '先核对景点位置、交通和预算，大概要一会儿');
    var box = App.$('#draftArea');
    if (box) box.innerHTML = '';
    try {
      var guide = await App.ai.plan(input);
      App.db.set('draft', guide);
      var root = App.$('#view');
      renderDraft(root);
      if (box) {
        setTimeout(function () {
          var el = App.$('#draftBox');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      }
      App.toast('初稿好了，每一行都能点开改');
    } catch (err) {
      if (box) {
        box.innerHTML = '<div class="card" style="margin-top:30px">' +
          '<div class="note note--warn"><span>' + App.icon('bell') + '</span><span>' + esc(err.message || '生成失败了') + '</span></div>' +
          '<div class="row" style="margin-top:16px">' +
            '<button class="btn btn--primary" data-act="regen">' + App.icon('refresh') + '再试一次</button>' +
            '<button class="btn btn--ghost" data-act="open-settings">检查接口设置</button>' +
          '</div></div>';
      }
      App.toast('这次没成，看看提示再说', 'err');
    } finally {
      App.busyHide();
    }
  }

  function confirmDraft(root, draft) {
    var hasItem = (draft.days || []).some(function (d) {
      return (d.items || []).some(function (it) { return String(it.title || '').trim(); });
    });
    if (!hasItem) {
      App.toast('至少填一个想去的地方呀', 'warn');
      return;
    }
    draft.status = 'confirmed';
    draft.confirmedAt = new Date().toISOString();
    draft.meta.days = draft.days.length;
    draft.budget.total = (draft.budget.items || []).reduce(function (s, b) { return s + (Number(b.amount) || 0); }, 0) || draft.budget.total;
    draft.title = draft.title || ((draft.meta.to || '') + '旅行攻略');

    var list = App.db.get('guides', []) || [];
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].id === draft.id) { idx = i; break; }
    if (idx > -1) list[idx] = draft; else list.unshift(draft);
    App.db.set('guides', list);
    App.store.remove('draft');

    App.toast('攻略确认好了，可以下载 Word 啦');
    App.go('plan', { id: draft.id });
  }

})(window, document);