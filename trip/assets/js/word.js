(function (window) {
  'use strict';

  var App = window.App = window.App || {};
  var esc = App.esc;
  var money = App.money;

  function safeName(s) {
    return String(s || '旅行攻略').replace(/[\\/:*?"<>|\r\n\t]/g, '').slice(0, 46) || '旅行攻略';
  }

  function metaLine(g) {
    var m = g.meta || {};
    var bits = [];
    if (m.from) bits.push(m.from + ' → ' + (m.to || g.destination || ''));
    else if (g.destination) bits.push(g.destination);
    if (m.startDate) bits.push(App.dates.fmtFull(m.startDate) + ' 出发');
    if (m.days) bits.push(m.days + ' 天');
    if (m.people) bits.push(m.people + ' 人');
    if (m.budget) bits.push('预算 ' + money(m.budget));
    return bits.join(' · ');
  }

  function wordShell(title, body) {
    return '\ufeff<html xmlns:o="urn:schemas-microsoft-com:office:office" ' +
      'xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">' +
      '<head><meta http-equiv="Content-Type" content="text/html; charset=utf-8">' +
      '<title>' + esc(title) + '</title>' +
      '<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom>' +
      '<w:DoNotOptimizeForBrowser/></w:WordDocument></xml><![endif]-->' +
      '<style>' +
      '@page WordSection1 { size: 21cm 29.7cm; margin: 2.2cm 2cm; }' +
      'div.WordSection1 { page: WordSection1; }' +
      'body { font-family: "微软雅黑", "Microsoft YaHei", sans-serif; font-size: 10.5pt; color: #2a2722; line-height: 1.8; }' +
      'h1 { font-family: "宋体", SimSun, serif; font-size: 24pt; letter-spacing: 1px; color: #211d17; margin: 0 0 6pt; }' +
      'h2 { font-size: 14pt; color: #C2542F; margin: 22pt 0 8pt; padding-bottom: 4pt; border-bottom: 1px solid #E1D8C8; }' +
      'h3 { font-size: 12pt; color: #211d17; margin: 14pt 0 6pt; }' +
      '.kicker { font-size: 8pt; letter-spacing: 3px; color: #8E8677; text-transform: uppercase; margin-bottom: 10pt; }' +
      '.meta { font-size: 9.5pt; color: #5D564A; margin-bottom: 16pt; }' +
      '.summary { font-size: 11pt; color: #3d382f; background: #F7F3EA; border-left: 3px solid #C2542F; padding: 10pt 12pt; margin: 12pt 0; }' +
      'table { border-collapse: collapse; width: 100%; margin: 6pt 0 10pt; }' +
      'th, td { border: 1px solid #DED5C6; padding: 6pt 8pt; font-size: 9.5pt; vertical-align: top; text-align: left; }' +
      'th { background: #F1EADD; font-weight: normal; color: #5D564A; }' +
      'ul { margin: 4pt 0 10pt; padding-left: 18pt; }' +
      'li { margin-bottom: 4pt; }' +
      '.note { color: #6b6357; font-size: 9pt; }' +
      '.foot { margin-top: 26pt; padding-top: 8pt; border-top: 1px dashed #DED5C6; font-size: 8.5pt; color: #8E8677; }' +
      '.dayline { background: #C2542F; color: #fff; font-size: 9pt; letter-spacing: 2px; padding: 3pt 8pt; display: inline-block; margin-bottom: 4pt; }' +
      '.coverbar { height: 8pt; background: #C2542F; margin-bottom: 18pt; }' +
      '</style></head><body><div class="WordSection1">' + body + '</div></body></html>';
  }

  function table(rows, heads) {
    var html = '<table><thead><tr>';
    heads.forEach(function (h) { html += '<th>' + esc(h) + '</th>'; });
    html += '</tr></thead><tbody>';
    rows.forEach(function (r) {
      html += '<tr>';
      r.forEach(function (c) { html += '<td>' + (c || '') + '</td>'; });
      html += '</tr>';
    });
    html += '</tbody></table>';
    return html;
  }

  function list(items, numbered) {
    if (!items || !items.length) return '<p class="note">—</p>';
    var tag = numbered ? 'ol' : 'ul';
    return '<' + tag + '>' + items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</' + tag + '>';
  }

  function buildGuideHTML(g) {
    var m = g.meta || {};
    var body = '';
    body += '<div class="coverbar"></div>';
    body += '<div class="kicker">ROAMLY TRAVEL NOTES · 漫游旅行手帐</div>';
    body += '<h1>' + esc(g.title || (g.destination || '') + '旅行攻略') + '</h1>';
    body += '<p class="meta">' + esc(metaLine(g)) + '</p>';
    if (g.summary) body += '<div class="summary">' + esc(g.summary) + '</div>';

    if (g.highlights && g.highlights.length) {
      body += '<h2>这趟旅程的亮点</h2>' + list(g.highlights);
    }
    if (g.bestSeason) {
      body += '<p class="note">最佳季节：' + esc(g.bestSeason) + '</p>';
    }

    body += '<h2>每日行程</h2>';
    (g.days || []).forEach(function (d, idx) {
      body += '<h3><span class="dayline">DAY ' + String(idx + 1).padStart(2, '0') + '</span> ' + esc(d.title) + '</h3>';
      if (d.theme) body += '<p class="note">' + esc(d.theme) + '</p>';
      var rows = (d.items || []).map(function (it) {
        return [
          esc(it.time || '—'),
          '<strong>' + esc(it.title) + '</strong>' + (it.detail ? '<br><span style="color:#5D564A">' + esc(it.detail) + '</span>' : ''),
          esc(it.transport || '—'),
          it.cost ? money(it.cost) : '—'
        ];
      });
      body += table(rows, ['时间', '安排', '交通', '花费']);
      if (d.meals && d.meals.length) {
        body += '<p><strong>用餐：</strong>' + esc(d.meals.map(function (x) { return x.name + (x.note ? '（' + x.note + '）' : ''); }).join('；')) + '</p>';
      }
      if (d.stay) body += '<p><strong>住宿：</strong>' + esc(d.stay) + '</p>';
    });

    body += '<h2>预算参考</h2>';
    var brow = (g.budget && g.budget.items || []).map(function (b) {
      return [esc(b.label), money(b.amount), esc(b.note || '—')];
    });
    brow.push(['<strong>合计</strong>', '<strong>' + money(g.budget && g.budget.total || 0) + '</strong>', '']);
    body += table(brow, ['项目', '金额', '说明']);
    if (g.budget && g.budget.note) body += '<p class="note">' + esc(g.budget.note) + '</p>';

    if (g.transport || g.stay) {
      body += '<h2>交通与住宿</h2>';
      if (g.transport) body += '<p><strong>交通：</strong>' + esc(g.transport) + '</p>';
      if (g.stay) body += '<p><strong>住宿：</strong>' + esc(g.stay) + '</p>';
    }

    if (g.foods && g.foods.length) {
      body += '<h2>在地味道</h2><ul>';
      g.foods.forEach(function (f) {
        body += '<li><strong>' + esc(f.name) + '</strong>' + (f.note ? ' — ' + esc(f.note) : '') + '</li>';
      });
      body += '</ul>';
    }

    if (g.packing && g.packing.length) {
      body += '<h2>行李清单</h2>' + list(g.packing);
    }
    if (g.tips && g.tips.length) {
      body += '<h2>出行提醒</h2>' + list(g.tips, true);
    }

    body += '<p class="foot">由 漫游 ROAMLY · AI 旅行手帐 生成 · 生成时间 ' + App.dates.fmtFull(new Date()) + '<br>' +
      '票价、开放时间、预约规则等信息可能调整，出行前请以官方最新公告为准。</p>';

    return wordShell(g.title || '旅行攻略', body);
  }

  App.exportGuideWord = function (guide) {
    var html = buildGuideHTML(guide);
    var blob = new Blob([html], { type: 'application/msword;charset=utf-8' });
    App.download(safeName(guide.title || guide.destination) + '-旅行攻略.doc', blob);
    return true;
  };

  function icsEscape(s) {
    return String(s == null ? '' : s)
      .replace(/\\/g, '\\\\')
      .replace(/\r?\n/g, '\\n')
      .replace(/,/g, '\\,')
      .replace(/;/g, '\\;');
  }

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function icsLocal(d) {
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00';
  }

  function icsStamp(d) {
    return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + 'T' +
      pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + 'Z';
  }

  App.buildICS = function (events, calName) {
    var now = new Date();
    var lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//ROAMLY//AI Travel Planner//CN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:' + icsEscape(calName || '漫游旅行日程'),
      'X-WR-TIMEZONE:Asia/Shanghai'
    ];
    (events || []).forEach(function (ev, i) {
      lines.push('BEGIN:VEVENT');
      lines.push('UID:' + icsEscape((ev.uid || 'roamly') + '-' + i + '@roamly.local'));
      lines.push('DTSTAMP:' + icsStamp(now));
      lines.push('DTSTART:' + icsLocal(ev.start));
      lines.push('DTEND:' + icsLocal(ev.end || new Date(ev.start.getTime() + 90 * 60000)));
      lines.push('SUMMARY:' + icsEscape(ev.title || '旅行安排'));
      if (ev.description) lines.push('DESCRIPTION:' + icsEscape(ev.description));
      if (ev.location) lines.push('LOCATION:' + icsEscape(ev.location));
      if (ev.alarm !== false) {
        lines.push('BEGIN:VALARM');
        lines.push('TRIGGER:-PT' + (ev.alarm || 30) + 'M');
        lines.push('ACTION:DISPLAY');
        lines.push('DESCRIPTION:' + icsEscape(ev.title || '旅行安排'));
        lines.push('END:VALARM');
      }
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  };

  function parseTime(t) {
    var s = String(t || '');
    var m = s.match(/(\d{1,2})\s*[:：]\s*(\d{2})/);
    if (m) return { h: Math.min(23, +m[1]), m: Math.min(59, +m[2]) };
    if (/上午|早上|清晨|morning/i.test(s)) return { h: 9, m: 0 };
    if (/中午|lunch/i.test(s)) return { h: 12, m: 0 };
    if (/下午|afternoon/i.test(s)) return { h: 14, m: 0 };
    if (/傍晚|日落|evening/i.test(s)) return { h: 17, m: 30 };
    if (/晚上|夜|night/i.test(s)) return { h: 20, m: 0 };
    return { h: 9, m: 0 };
  }

  App.guideEvents = function (guide) {
    var startISO = (guide.meta && guide.meta.startDate) || App.dates.iso(new Date());
    var base = App.dates.parse(startISO) || new Date();
    var events = [];
    (guide.days || []).forEach(function (d, idx) {
      var dayDate = App.dates.addDays(base, idx);
      (d.items || []).forEach(function (it, i) {
        var t = parseTime(it.time);
        var s = new Date(dayDate.getFullYear(), dayDate.getMonth(), dayDate.getDate(), t.h, t.m);
        var dur = 90 * 60000;
        var m = String(it.detail || '').match(/(\d+(?:\.\d+)?)\s*(?:个)?小时/);
        if (m) dur = Math.max(30, parseFloat(m[1]) * 60) * 60000;
        events.push({
          uid: guide.id + '-' + idx + '-' + i,
          start: s,
          end: new Date(s.getTime() + dur),
          title: (d.title ? d.title + ' · ' : '') + (it.title || '行程安排'),
          description: [it.detail, it.transport ? '交通：' + it.transport : '', it.cost ? '花费：' + money(it.cost) : ''].filter(Boolean).join('\n'),
          location: guide.destination || '',
          alarm: 30
        });
      });
      if (d.stay) {
        var bed = new Date(dayDate.getFullYear(), dayDate.getMonth(), dayDate.getDate(), 21, 30);
        events.push({
          uid: guide.id + '-stay-' + idx,
          start: bed,
          end: new Date(bed.getTime() + 45 * 60000),
          title: '回住处 · ' + (d.stay || '').slice(0, 40),
          description: '明天继续玩。记得给手机充电，看一下明天的天气。',
          location: guide.destination || '',
          alarm: 20
        });
      }
    });
    return events;
  };

  App.exportGuideICS = function (guide) {
    var events = App.guideEvents(guide);
    if (!events.length) {
      App.toast('这份攻略还没有可导出的日程', 'warn');
      return false;
    }
    var text = App.buildICS(events, (guide.title || guide.destination) + ' · 漫游');
    App.download(safeName(guide.title || guide.destination) + '-日程.ics', new Blob([text], { type: 'text/calendar;charset=utf-8' }));
    return events.length;
  };

  App.exportRemindersICS = function (list) {
    var events = (list || []).map(function (r) {
      var start = new Date(r.time);
      return {
        uid: r.id,
        start: start,
        end: new Date(start.getTime() + 20 * 60000),
        title: r.title,
        description: r.note || '来自漫游的出行提醒',
        alarm: 0
      };
    });
    if (!events.length) {
      App.toast('还没有提醒可以导出', 'warn');
      return false;
    }
    var text = App.buildICS(events, '漫游 · 出行提醒');
    App.download('漫游-出行提醒.ics', new Blob([text], { type: 'text/calendar;charset=utf-8' }));
    return events.length;
  };

  App.safeName = safeName;

})(window);