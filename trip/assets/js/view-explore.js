(function (window, document) {
  'use strict';

  var App = window.App;
  var esc = App.esc;

  var SEEDS = [
    {
      id: 'seed-gugong', name: '北京故宫', emoji: '🏯', tone: 'sun', country: '中国', region: '北京',
      summary: '红墙九重，金瓦连天，六百年紫禁城把王朝的呼吸留在中轴线上。',
      intro: '从午门踏入，丹陛与廊庑一层层铺开，太和殿的脊兽在日光里沉默。这不是一眼看完的景点，而是一部立体的编年史：前三殿的威仪、珍宝馆的精细、角楼外的风。走到神武门回首，护城河收住整座宫城的倒影。建议留出半天到一天，把脚步放慢，让红墙自己讲故事。',
      highlights: ['三大殿与中轴线', '珍宝馆、钟表馆', '角楼与护城河'],
      ticket: '旺季 60 元 / 淡季 40 元；珍宝馆、钟表馆各 10 元',
      openingHours: '08:30–17:00（旺季），周一闭馆（法定节假日除外）',
      bestSeason: '4–5 月、9–10 月，光线和温度都最舒服',
      suggestedDuration: '半天 – 1 天',
      transport: '地铁 1 号线天安门东站；需提前实名预约',
      foods: ['四季民福烤鸭', '宫廷糕点', '胡同里的卤煮'],
      tips: ['提前在「故宫博物院」小程序实名预约', '周一闭馆，法定节假日除外', '午门进、神武门出，别走回头路']
    },
    {
      id: 'seed-xihu', name: '杭州西湖', emoji: '🌊', tone: 'sea', country: '中国', region: '浙江',
      summary: '一半是烟雨，一半是宋词；西湖把江南的留白，铺成了一面水。',
      intro: '苏堤春晓、断桥残雪、南屏晚钟，名字里就带着四时。清晨沿湖走，雾还没散，山影落在水里；午后去茅家埠喝茶，听船桨把水声拨开；傍晚登上宝石山，看城市的灯一盏盏亮起。西湖不必赶，绕湖骑行或随意拐进一条堤岸，都是江南。',
      highlights: ['苏堤春晓与断桥', '茅家埠的茶山', '宝石山看落日'],
      ticket: '景区免费；游船、灵隐飞来峰等单独收费',
      openingHours: '全天开放，部分景点约 08:00–17:00',
      bestSeason: '3–5 月、9–11 月；梅雨季也别有一番烟雨',
      suggestedDuration: '1 – 2 天',
      transport: '地铁 1 号线龙翔桥站，环湖有公交与共享单车',
      foods: ['片儿川', '西湖醋鱼', '龙井虾仁'],
      tips: ['节假日断桥人流很大，清晨或傍晚更舒服', '龙井村喝茶先问价', '环湖骑行注意避让行人']
    },
    {
      id: 'seed-lijiang', name: '丽江古城', emoji: '🏘️', tone: 'forest', country: '中国', region: '云南',
      summary: '玉龙雪山在远处，石板路把纳西人的日子磨得发亮。',
      intro: '清晨的四方街没有喧闹，只有水渠、木门和屋檐下的风铃。这里是茶马古道上的驿站，纳西院落把汉、藏、白族的匠意收在一起。往束河、白沙走，雪山越来越近；夜里回到古城，灯笼一盏盏亮起，水声替你说晚安。',
      highlights: ['四方街与五一街', '木府与万古楼', '束河、白沙古镇'],
      ticket: '古城免费进入；木府 40 元、万古楼 50 元等另计',
      openingHours: '全天开放，店铺约 09:00–23:00',
      bestSeason: '3–5 月、9–11 月；6–8 月是雨季',
      suggestedDuration: '1 – 2 天',
      transport: '丽江三义机场约 40 分钟车程；古城内步行',
      foods: ['腊排骨火锅', '鸡豆凉粉', '纳西烤鱼'],
      tips: ['清晨 8 点前的古城最安静', '玉龙雪山海拔高，注意高原反应', '古城内住宿确认是否需步行搬行李']
    },
    {
      id: 'seed-zhangjiajie', name: '张家界', emoji: '⛰️', tone: 'mountain', country: '中国', region: '湖南',
      summary: '三千奇峰从云海里长出来，湘西的山有自己的脾气。',
      intro: '袁家界的石柱像被刀削过，天子山的云海来得快去得也快，金鞭溪的水在谷底绕。土家人的山歌、腊肉和三下锅，让这片峰林有了烟火气。雨后进山，云雾在峰腰游走，才懂什么叫「放大的盆景」。',
      highlights: ['袁家界峰林', '天子山云海', '金鞭溪徒步'],
      ticket: '国家森林公园约 228 元（4 日有效，含环保车）',
      openingHours: '约 07:00–18:00，随季节调整',
      bestSeason: '4–10 月；雨后云海概率最高',
      suggestedDuration: '2 – 3 天',
      transport: '张家界荷花机场；景区内靠环保车与索道',
      foods: ['三下锅', '土家腊肉', '葛根粉'],
      tips: ['天门山、大峡谷玻璃桥需分开购票', '山路多，穿防滑的鞋', '旺季索道排队久，尽量早进山']
    },
    {
      id: 'seed-mogao', name: '敦煌莫高窟', emoji: '🏜️', tone: 'desert', country: '中国', region: '甘肃',
      summary: '大漠孤烟里，千年壁画在洞窟深处发光。',
      intro: '鸣沙山的风把沙脊吹成金线，莫高窟的洞窟却把时间按住了。十六国到元代，彩塑与壁画一层层叠着丝路的光：飞天的衣带、胡商的驼队、供养人的眼睛。看完窟，去月牙泉等一场落日，沙与佛在同一天里留下回声。',
      highlights: ['不同朝代的代表性洞窟', '九层楼', '鸣沙山月牙泉日落'],
      ticket: 'A 类票约 238 元（含 8 个洞窟讲解），需提前预约',
      openingHours: '约 08:00–18:00，分时段入场',
      bestSeason: '5–10 月；7–8 月人多，注意防晒',
      suggestedDuration: '半天（洞窟）+ 半天（鸣沙山）',
      transport: '敦煌机场 / 火车站；市区到窟区有专线',
      foods: ['驴肉黄面', '杏皮水', '胡羊焖饼'],
      tips: ['洞窟内禁止拍照', '旺季务必提前在官网预约', '沙漠昼夜温差大，带一件外套']
    },
    {
      id: 'seed-sanya', name: '三亚亚龙湾', emoji: '🏝️', tone: 'sea', country: '中国', region: '海南',
      summary: '椰风把海吹成青绿色，天涯海角适合把日子过慢。',
      intro: '亚龙湾的沙细、水清，晴天时海面像一块打磨过的翡翠。这里不必排满行程：上午下水，中午回房躲太阳，傍晚沿海岸走到晚霞起来。想热闹去后海冲浪，想安静就在湾里听浪。热带的风会把时间吹得松一点。',
      highlights: ['亚龙湾沙滩', '后海冲浪', '热带天堂森林公园'],
      ticket: '沙滩免费；部分酒店私属沙滩区域受限',
      openingHours: '全天开放',
      bestSeason: '10 月–次年 3 月，避开台风季',
      suggestedDuration: '2 – 3 天',
      transport: '三亚凤凰机场约 40 分钟车程',
      foods: ['清补凉', '椰子鸡', '海鲜加工广场'],
      tips: ['防晒要补涂，正午紫外线很强', '台风季关注预警与航班动态', '海鲜市场先问价再下单']
    },
    {
      id: 'seed-lijiang-river', name: '桂林漓江', emoji: '🛶', tone: 'forest', country: '中国', region: '广西',
      summary: '一江碧水两岸奇峰，桂林把山水写成了水墨长卷。',
      intro: '从磨盘山到阳朔，竹筏与游船在漓江上慢慢走，九马画山、黄布倒影依次展开。烟雨时，山影淡成一笔；晴天时，水色绿得透亮。到阳朔后，遇龙河的田畴和西街的灯，是另一种人间。',
      highlights: ['漓江游船', '兴坪二十元背景', '遇龙河竹筏'],
      ticket: '三星游船约 215 元（磨盘山–阳朔）',
      openingHours: '游船一般 09:00–10:30 发船',
      bestSeason: '4–10 月；3–4 月烟雨漓江',
      suggestedDuration: '1 天',
      transport: '桂林市区到磨盘山码头有专线车',
      foods: ['桂林米粉', '啤酒鱼', '田螺酿'],
      tips: ['枯水期航班可能调整，提前确认', '竹筏选择正规码头', '阳朔租电动车注意安全']
    },
    {
      id: 'seed-jiuzhaigou', name: '九寨沟', emoji: '🍂', tone: 'sea', country: '中国', region: '四川',
      summary: '雪线之下，钙化池把蓝绿调成了川西最浓的秋色。',
      intro: '三条沟呈 Y 字铺开，观光车把你送到高处，再一路走下来。五花海的蓝、诺日朗的白、长海的静，像三种不同的呼吸。藏寨的经幡和牦牛铃声在林间响起，海拔高，脚步慢一点，才看得清每一层颜色。',
      highlights: ['五花海', '诺日朗瀑布', '长海与五彩池'],
      ticket: '旺季门票约 190 元，观光车另计（以官方为准）',
      openingHours: '约 07:00–18:00，随季节调整',
      bestSeason: '9 月下旬–10 月；冬季人少但部分区域关闭',
      suggestedDuration: '1 – 2 天',
      transport: '成都出发大巴约 8 小时，或飞九黄机场',
      foods: ['牦牛肉', '酥油茶', '洋芋糍粑'],
      tips: ['海拔 2000–3000 米，注意高原反应', '景区内需坐观光车，规划好上下车点', '旺季务必提前实名购票']
    }
  ];

  /* ---------- 推荐配图（公开网络实景图片） ---------- */
  // 图片来自公开网页，与地点对应；保留原始来源与出处链接，版权归原作者/机构。
  function pic(url, source, page, caption) {
    return { url: url, source: source, page: page, caption: caption || '' };
  }
  var SEED_IMAGES = {
    'seed-gugong': {
      cover: pic('assets/images/seed-gugong-cover.jpg', 'Britannica', 'https://www.britannica.com/topic/Forbidden-City', '古都 · 红墙与屋脊'),
      gallery: [
        pic('assets/images/seed-gugong-1.jpg', 'TravelDigg', 'https://traveldigg.com/forbidden-city-tracing-traces-of-the-chinese-empires/', '古都 · 城墙与屋脊'),
        pic('assets/images/seed-gugong-2.jpg', 'TripSavvy', 'https://www.tripsavvy.com/beijing-s-forbidden-city-the-complete-guide-4777909', '宫城 · 中轴与殿宇')
      ]
    },
    'seed-xihu': {
      cover: pic('assets/images/seed-xihu-cover.jpg', '新浪图片', 'https://k.sina.cn/article_7879922979_1d5ae152301901na7m.html', '西湖 · 湖光山色'),
      gallery: [
        pic('assets/images/seed-xihu-1.jpg', '知乎', 'https://zhuanlan.zhihu.com/p/35221589', '苏堤 · 春晓'),
        pic('assets/images/seed-xihu-2.jpg', '园林设计网', 'https://www.hzyly.com/case-show.aspx?id=373', '湖畔 · 远岫')
      ]
    },
    'seed-lijiang': {
      cover: pic('assets/images/seed-lijiang-cover.jpg', '去哪儿攻略', 'https://touch.go.qunar.com/poi/714422', '古城 · 石板路'),
      gallery: [
        pic('assets/images/seed-lijiang-1.jpg', '去哪儿攻略', 'https://touch.go.qunar.com/poi/714422', '古城 · 院落'),
        pic('assets/images/seed-lijiang-2.jpg', '新浪图片', 'https://k.sina.cn/article_2370746434_8d4eb8420400126ap.html?from=travel', '古城 · 夜色')
      ]
    },
    'seed-zhangjiajie': {
      cover: pic('assets/images/seed-zhangjiajie-cover.jpg', '新湖南', 'https://www.hunantoday.cn/article/201706/201706161553004452.html', '峰林 · 云海'),
      gallery: [
        pic('assets/images/seed-zhangjiajie-1.jpg', '知乎', 'https://zhuanlan.zhihu.com/p/22212451', '峰林 · 远山'),
        pic('assets/images/seed-zhangjiajie-2.jpg', '去哪儿攻略', 'http://travel.qunar.com/p-cs300064-zhangjiajie', '溪谷 · 金鞭溪')
      ]
    },
    'seed-mogao': {
      cover: pic('assets/images/seed-mogao-cover.jpg', '新浪图片', 'https://k.sina.cn/', '莫高窟 · 石窟外景'),
      gallery: [
        pic('assets/images/seed-mogao-1.jpg', '中国摄影家协会网', 'https://www.cpanet.org.cn/', '敦煌 · 大漠与石窟'),
        pic('assets/images/seed-mogao-2.jpg', '凤凰图片', 'https://www.ifeng.com/', '大漠 · 丝路')
      ]
    },
    'seed-sanya': {
      cover: pic('assets/images/seed-sanya-cover.jpg', '新浪图片', 'https://k.sina.cn/', '亚龙湾 · 碧海蓝天'),
      gallery: [
        pic('assets/images/seed-sanya-1.jpg', '亚龙湾热带天堂森林公园', 'http://pic.ylwpark.com/', '海湾 · 椰林'),
        pic('assets/images/seed-sanya-2.jpg', '亚龙湾热带天堂森林公园', 'http://pic.ylwpark.com/', '海岸 · 晴空')
      ]
    },
    'seed-lijiang-river': {
      cover: pic('assets/images/seed-lijiang-river-cover.jpg', '新浪图片', 'https://k.sina.com.cn/article_6427087312_17f1591d000100ifv9.html', '漓江 · 山水长卷'),
      gallery: [
        pic('assets/images/seed-lijiang-river-1.jpg', '去哪儿攻略', 'https://touch.go.qunar.com/poi/706160', '江畔 · 轻舟'),
        pic('assets/images/seed-lijiang-river-2.jpg', '酷我游', 'https://www.kuwoyou.cn/MenPiao/Info-1355.html', '阳朔 · 山水')
      ]
    },
    'seed-jiuzhaigou': {
      cover: pic('assets/images/seed-jiuzhaigou-cover.jpg', '新浪图片', 'http://blog.sina.cn/dpool/blog/s/blog_4a8a80490102z0yd.html', '九寨 · 秋色'),
      gallery: [
        pic('assets/images/seed-jiuzhaigou-1.jpg', '新浪图片', 'http://blog.sina.cn/dpool/blog/s/blog_4a8a80490102z0yd.html', '彩池 · 层林'),
        pic('assets/images/seed-jiuzhaigou-2.jpg', '新浪图片', 'https://k.sina.com.cn/article_1180883583_p4662da7f00100aazc.html', '长海 · 秋水')
      ]
    }
  };
  SEEDS.forEach(function (d) {
    var m = SEED_IMAGES[d.id];
    if (!m) return;
    d.coverImage = m.cover.url;
    d.coverSource = m.cover.source;
    d.coverSourceUrl = m.cover.page;
    d.coverCredit = m.cover.source;
    d.gallery = m.gallery.map(function (g) {
      return { src: g.url, caption: g.caption, source: g.source, page: g.page, credit: g.source + ' · 公开网络图片' };
    });
  });

  var Fav = App.favorites = {
    list: function () { return App.db.get('favorites', []) || []; },
    isFav: function (type, refId) {
      return Fav.list().some(function (x) { return x.type === type && x.refId === refId; });
    },
    toggle: function (payload) {
      var list = Fav.list();
      var idx = -1;
      for (var i = 0; i < list.length; i++) {
        if (list[i].type === payload.type && list[i].refId === payload.refId) { idx = i; break; }
      }
      if (idx > -1) {
        list.splice(idx, 1);
        App.db.set('favorites', list);
        return false;
      }
      list.unshift({
        id: App.uid('fav'),
        type: payload.type,
        refId: payload.refId,
        title: payload.title || '',
        subtitle: payload.subtitle || '',
        emoji: payload.emoji || '⭐',
        tone: payload.tone || 'sun',
        createdAt: new Date().toISOString(),
        data: payload.data || null
      });
      App.db.set('favorites', list);
      return true;
    },
    remove: function (id) {
      App.db.set('favorites', Fav.list().filter(function (x) { return x.id !== id; }));
    }
  };

  function myDestinations() {
    return App.db.get('destinations', []) || [];
  }

  // 删除“我的目的地”：同时清理指向该目的地的收藏；内置推荐不受影响。
  function deleteDest(id) {
    var d = findDest(id);
    if (!d) return;
    App.confirm({
      title: '删除「' + d.name + '」？',
      text: '这份目的地档案会从本机删除，收藏里的同名条目也会移除；操作无法撤销。',
      okText: '删除',
      danger: true
    }).then(function (ok) {
      if (!ok) return;
      var list = myDestinations().filter(function (x) { return String(x.id) !== String(id); });
      if (!App.db.set('destinations', list)) {
        App.toast('本地空间异常，没能删除', 'err');
        return;
      }
      var favs = Fav.list();
      var next = favs.filter(function (f) {
        return !(f.type === 'destination' && String(f.refId) === String(id));
      });
      if (next.length !== favs.length) App.db.set('favorites', next);
      var wrap = document.getElementById('myDestsWrap');
      if (wrap) wrap.innerHTML = myDestsHTML();
      App.toast('已删除「' + d.name + '」');
    });
  }

  function destCard(d, isSeed) {
    var fav = Fav.isFav('destination', d.id);
    return '<article class="card dest-card card--lift" data-dest="' + esc(d.id) + '">' +
        '<div class="cover cover--' + esc(d.tone || 'sun') + '">' +
          (d.coverImage ? '<img class="cover__img" src="' + esc(d.coverImage) + '" alt="" referrerpolicy="no-referrer">' : '') +
          '<span class="micro" style="position:absolute;top:14px;left:16px;opacity:.75">' + esc([d.country, d.region].filter(Boolean).join(' · ')) + '</span>' +
          (d.coverImage ? '' : '<span class="cover__emoji">' + esc(d.emoji || '📍') + '</span>') +
          '<button class="star-btn" data-fav="' + esc(d.id) + '" aria-pressed="' + fav + '" aria-label="收藏">' + App.icon('star') + '</button>' +
          (d.coverImage ? '<span class="cover-credit">图 · ' + esc(d.coverSource || '公开网络图片') + '</span>' : '') +
          (isSeed ? '' : '<button class="cam-btn" data-cam="' + esc(d.id) + '" aria-label="上传封面">' + App.icon('camera') + '</button>') +
        '</div>' +
        '<div class="dest-card__body">' +
          '<div class="dest-card__title"><h3>' + esc(d.name) + '</h3></div>' +
          '<p class="tiny muted clamp-2" style="margin:0">' + esc(d.summary || d.intro || '') + '</p>' +
          '<div class="meta-row">' +
            (d.ticket ? '<span class="badge">' + esc(String(d.ticket).slice(0, 22) + (String(d.ticket).length > 22 ? '…' : '')) + '</span>' : '') +
            (isSeed ? '<span class="badge badge--accent">推荐</span>' : '') +
          '</div>' +
          '<div class="dest-card__foot">' +
            '<span class="micro">' + esc(d.bestSeason || '').slice(0, 16) + '</span>' +
            '<div class="row" style="gap:6px;align-items:center">' +
              (isSeed ? '' : '<button class="icon-btn icon-btn--sm icon-btn--danger" data-del-dest="' + esc(d.id) + '" aria-label="删除目的地" title="删除目的地">' + App.icon('trash') + '</button>') +
              '<button class="btn btn--ghost btn--sm" data-detail="' + esc(d.id) + '">看详情' + App.icon('arrow') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  function myDestsHTML() {
    var list = myDestinations();
    return '<div class="section-head">' +
        '<div><h2 class="section-title">' + App.icon('pin') + '我的目的地</h2>' +
        '<p class="section-sub">' + (list.length ? '共 ' + list.length + ' 个，右上角相机可换封面，底部垃圾桶可删除' : '还没有档案，上面输入一个地方试试') + '</p></div>' +
      '</div>' +
      (list.length ? '<div class="dest-grid">' + list.map(function (d) { return destCard(d, false); }).join('') + '</div>'
        : App.empty('globe', '目的地档案是空的', '比如输入「泉州」或「冰岛」，让阿岚整理一份'));
  }

  function findDest(id) {
    var list = myDestinations();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    for (var j = 0; j < SEEDS.length; j++) if (SEEDS[j].id === id) return SEEDS[j];
    var favs = Fav.list();
    for (var k = 0; k < favs.length; k++) if (favs[k].refId === id && favs[k].data) return favs[k].data;
    return null;
  }

  function fact(label, value) {
    return '<div class="fact"><dt>' + esc(label) + '</dt><dd>' + esc(value || '以官方公告为准') + '</dd></div>';
  }

  function openDest(d) {
    if (!d) return;
    var fav = Fav.isFav('destination', d.id);
    var body = '<div class="cover cover--' + esc(d.tone || 'sun') + ' detail-hero">' +
        (d.coverImage ? '<img class="cover__img" src="' + esc(d.coverImage) + '" alt="" referrerpolicy="no-referrer">' : '') +
        '<div><span class="micro" style="opacity:.75">' + esc([d.country, d.region].filter(Boolean).join(' · ')) + '</span>' +
        '<div class="place">' + esc(d.name) + '</div></div>' +
        (d.coverImage ? '' : '<div class="cover__emoji">' + esc(d.emoji || '📍') + '</div>') +
        (d.coverImage ? '<span class="cover-credit">图 · ' + esc(d.coverSource || '公开网络图片') + '</span>' : '') +
      '</div>' +
      '<p class="prose">' + esc(d.intro || d.summary || '') + '</p>' +
      ((d.gallery || []).length ? '<div class="panel-title" style="margin-top:16px">' + App.icon('camera') + '风景参考</div>' +
        '<div class="detail-gallery">' + d.gallery.map(function (g) {
          return '<figure class="detail-gallery__item">' +
              '<img src="' + esc(g.src) + '" alt="' + esc(g.caption || d.name) + '" referrerpolicy="no-referrer">' +
              '<figcaption>' + esc(g.caption || '') + '<span>图 · ' + (g.page ? '<a href="' + esc(g.page) + '" target="_blank" rel="noopener">' + esc(g.source || '公开网络图片') + '</a>' : esc(g.source || '公开网络图片')) + '</span></figcaption>' +
            '</figure>';
        }).join('') + '</div>' : '') +
      '<div class="detail-facts">' +
        fact('票价', d.ticket) +
        fact('开放时间', d.openingHours) +
        fact('最佳季节', d.bestSeason) +
        fact('建议时长', d.suggestedDuration) +
      '</div>' +
      ((d.highlights || []).length ? '<div class="panel-title" style="margin-top:6px">' + App.icon('spark') + '值得看</div>' +
        '<div class="chips">' + d.highlights.map(function (h) { return '<span class="badge">' + esc(h) + '</span>'; }).join('') + '</div>' : '') +
      ((d.foods || []).length ? '<div class="panel-title" style="margin-top:18px">' + App.icon('spark') + '当地味道</div>' +
        '<div class="mini-list">' + d.foods.map(function (f) { return '<div class="mini-item"><span class="dot"></span><span>' + esc(f) + '</span></div>'; }).join('') + '</div>' : '') +
      (d.transport ? '<div class="panel-title" style="margin-top:18px">' + App.icon('route') + '怎么到</div><p class="tiny muted" style="margin:0">' + esc(d.transport) + '</p>' : '') +
      ((d.tips || []).length ? '<div class="panel-title" style="margin-top:18px">' + App.icon('bell') + '小提醒</div>' +
        '<div class="mini-list">' + d.tips.map(function (t) { return '<div class="mini-item"><span class="dot"></span><span>' + esc(t) + '</span></div>'; }).join('') + '</div>' : '') +
      '<p class="tiny dim" style="margin-top:18px">以上信息由 AI 整理，票价、开放时间与预约规则请以官方最新公告为准。' +
        (d.coverImage ? '配图来自公开网络图片，来源见各图注；版权归原作者/机构，仅作旅行灵感展示。' : '') + '</p>';

    App.modal({
      title: d.name + ' · 目的地档案',
      body: body,
      actions: [
        {
          label: fav ? '已收藏' : '收藏', icon: 'star', kind: fav ? 'accent' : 'ghost',
          onClick: function (close, ev) {
            var now = Fav.toggle({
              type: 'destination', refId: d.id, title: d.name,
              subtitle: [d.country, d.region].filter(Boolean).join(' · '),
              emoji: d.emoji, tone: d.tone, data: d
            });
            var b = ev.currentTarget;
            b.innerHTML = App.icon('star') + (now ? '已收藏' : '收藏');
            b.className = 'btn ' + (now ? 'btn--accent' : 'btn--ghost');
            b.setAttribute('aria-pressed', String(now));
            App.toast(now ? '已收藏，去「收藏」页就能找到' : '已取消收藏');
            var host = document.querySelector('[data-dest="' + d.id + '"]');
            if (host) {
              var star = host.querySelector('[data-fav]');
              if (star) { star.setAttribute('aria-pressed', String(now)); star.classList.remove('pop'); void star.offsetWidth; star.classList.add('pop'); }
            }
            return false;
          }
        },
        {
          label: '用它规划行程', icon: 'compass', kind: 'primary',
          onClick: function () {
            var base = {
              from: '', to: '', startDate: App.dates.iso(App.dates.addDays(new Date(), 7)),
              days: 4, people: 2, budget: 8000, tier: '', prefs: ['自然风光'], pace: '适中', note: ''
            };
            var saved = App.db.get('form', {}) || {};
            for (var k in saved) if (saved[k] != null) base[k] = saved[k];
            base.to = d.name;
            App.db.set('form', base);
            App.go('plan');
            App.toast('目的地已填好，补上出发地和日期就行');
          }
        }
      ]
    });
  }

  function pickCover(id) {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.style.display = 'none';
    document.body.appendChild(input);
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) return;
      App.busy('正在处理封面…', '会把图片压小存进这台设备');
      App.compressImage(file, 1200, 0.74).then(function (dataUrl) {
        var list = myDestinations();
        for (var i = 0; i < list.length; i++) {
          if (list[i].id === id) { list[i].coverImage = dataUrl; break; }
        }
        App.db.set('destinations', list);
        var wrap = document.getElementById('myDestsWrap');
        if (wrap) wrap.innerHTML = myDestsHTML();
        var favs = Fav.list();
        favs.forEach(function (f) {
          if (f.refId === id && f.data) f.data.coverImage = dataUrl;
        });
        App.db.set('favorites', favs);
        App.toast('封面换好了');
      }).catch(function (err) {
        App.toast(err.message || '图片处理失败', 'err');
      }).finally(function () {
        App.busyHide();
        input.remove();
      });
    });
    input.click();
  }

  App.registerView('explore', {
    render: function () {
      var quick = ['泉州', '苏州', '冰岛', '清迈', '京都', '青海湖'];
      return '<section class="view-head">' +
          '<div><p class="kicker">EXPLORE · 先看看世界</p>' +
            '<h1 class="display">想去哪？先看看目的地的信息吧</h1>' +
            '<p class="lede">输入一个目的地，我会给你想要的信息，快出发吧！</p></div>' +
          '<div class="head-stamp"><div class="stamp"><b>去</b>SEE<br>THE WORLD</div></div>' +
        '</section>' +

        '<div class="card" style="padding:20px">' +
          '<div class="searchbar">' +
            '<label class="field"><span class="label">' + App.icon('search') + '输入目的地</span>' +
              '<input type="text" id="destInput" placeholder="例如：苏州、京都、冰岛" autocomplete="off"></label>' +
            '<button class="btn btn--primary" id="destGo" style="margin-top:20px">' + App.icon('spark') + '生成档案</button>' +
          '</div>' +
          '<div class="row row--wrap" style="margin-top:12px">' +
            '<span class="micro">试试</span>' +
            quick.map(function (q) { return '<button class="chip" data-quick="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') +
          '</div>' +
        '</div>' +

        '<div id="myDestsWrap">' + myDestsHTML() + '</div>' +

        '<div class="section-head">' +
          '<div><h2 class="section-title">' + App.icon('compass') + '为你推荐</h2>' +
          '<p class="section-sub">走遍大江南北！</p></div>' +
        '</div>' +
        '<div class="dest-grid">' + SEEDS.map(function (d) { return destCard(d, true); }).join('') + '</div>';
    },

    mount: function (root) {
      var input = root.querySelector('#destInput');
      var goBtn = root.querySelector('#destGo');

      function go(name) {
        var n = String(name || '').trim();
        if (!n) { App.toast('先写一个目的地吧', 'warn'); input.focus(); return; }
        if (!App.requireAI()) return;
        build(n);
      }

      goBtn.addEventListener('click', function () { go(input.value); });
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); go(input.value); }
      });

      App.delegate(root, 'click', '[data-quick]', function (e, btn) {
        input.value = btn.dataset.quick;
        go(btn.dataset.quick);
      });

      App.delegate(root, 'click', '[data-fav]', function (e, btn) {
        e.stopPropagation();
        var d = findDest(btn.dataset.fav);
        if (!d) return;
        var now = Fav.toggle({
          type: 'destination', refId: d.id, title: d.name,
          subtitle: [d.country, d.region].filter(Boolean).join(' · '),
          emoji: d.emoji, tone: d.tone, data: d
        });
        btn.setAttribute('aria-pressed', String(now));
        btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop');
        App.toast(now ? '已收藏，去「收藏」页就能找到' : '已取消收藏');
      });

      App.delegate(root, 'click', '[data-cam]', function (e, btn) {
        e.stopPropagation();
        pickCover(btn.dataset.cam);
      });

      App.delegate(root, 'click', '[data-del-dest]', function (e, btn) {
        e.stopPropagation();
        deleteDest(btn.dataset.delDest);
      });

      App.delegate(root, 'click', '[data-detail]', function (e, btn) {
        e.stopPropagation();
        openDest(findDest(btn.dataset.detail));
      });

      App.delegate(root, 'click', '[data-dest]', function (e, el) {
        if (e.target.closest('[data-fav],[data-cam],[data-detail],[data-del-dest]')) return;
        openDest(findDest(el.dataset.dest));
      });

      async function build(name) {
        App.busy('正在整理「' + name + '」…', '看点、票价、开放时间、最佳季节，马上就好');
        try {
          var d = await App.ai.destination(name);
          var list = myDestinations().filter(function (x) { return x.name !== d.name; });
          list.unshift(d);
          if (!App.db.set('destinations', list)) {
            App.toast('目的地已生成，但本地空间不足，没能保存。请先在设置里导出备份，再清理旧照片或数据。', 'err');
            return;
          }
          var wrap = document.getElementById('myDestsWrap');
          if (wrap) wrap.innerHTML = myDestsHTML();
          input.value = '';
          App.toast('「' + d.name + '」的档案做好了');
          setTimeout(function () { openDest(d); }, 320);
        } catch (err) {
          App.toast(err.message || '生成失败，稍后再试', 'err');
        } finally {
          App.busyHide();
        }
      }
    }
  });

  App.registerView('favorites', {
    render: function () {
      var list = Fav.list();
      var types = { destination: '目的地', guide: '攻略', city: '城市' };
      var counts = { all: list.length, destination: 0, guide: 0, city: 0 };
      list.forEach(function (f) { counts[f.type] = (counts[f.type] || 0) + 1; });

      var body = list.length ? list.map(function (f) {
        return '<div class="fav-item" data-fav-type="' + esc(f.type) + '" data-fav-id="' + esc(f.id) + '">' +
            '<div class="fav-item__ico">' + esc(f.emoji || '⭐') + '</div>' +
            '<div class="fav-item__main" data-open="' + esc(f.id) + '">' +
              '<strong>' + esc(f.title) + '</strong>' +
              '<span>' + esc(types[f.type] || f.type) + (f.subtitle ? ' · ' + esc(f.subtitle) : '') + ' · ' + App.dates.fmt(String(f.createdAt).slice(0, 10)) + '</span>' +
            '</div>' +
            '<div class="row">' +
              '<button class="icon-btn icon-btn--sm icon-btn--danger" data-unfav="' + esc(f.id) + '" aria-label="取消收藏">' + App.icon('trash') + '</button>' +
            '</div>' +
          '</div>';
      }).join('') : '';

      return '<section class="view-head">' +
          '<div><p class="kicker">SAVED · 留给下一次出发</p>' +
            '<h1 class="display">收藏夹里，<br>都是想去的理由。</h1>' +
            '<p class="lede">看到心动的目的地就点一颗星。这里会替你留着，等假期来的时候直接出发。</p></div>' +
          '<div class="head-stamp"><div class="stamp"><b>' + counts.all + '</b>STARS<br>KEPT</div></div>' +
        '</section>' +
        (list.length ?
          '<div class="row row--between" style="margin-bottom:16px">' +
            '<div class="seg" id="favSeg">' +
              '<button class="is-active" data-filter="all">全部 ' + counts.all + '</button>' +
              '<button data-filter="destination">目的地 ' + (counts.destination || 0) + '</button>' +
              '<button data-filter="guide">攻略 ' + (counts.guide || 0) + '</button>' +
              '<button data-filter="city">城市 ' + (counts.city || 0) + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="fav-list" id="favList">' + body + '</div>' +
          '<div id="favEmpty" hidden style="margin-top:16px">' + App.empty('star', '这一类还没有收藏', '换个分类看看') + '</div>'
          : App.empty('star', '收藏夹还是空的', '去「目的地」页逛逛，点上那颗星星')) ;
    },

    mount: function (root) {
      var seg = root.querySelector('#favSeg');
      if (seg) {
        App.delegate(seg, 'click', '[data-filter]', function (e, btn) {
          App.$$('button', seg).forEach(function (b) { b.classList.remove('is-active'); });
          btn.classList.add('is-active');
          var filter = btn.dataset.filter;
          var visible = 0;
          App.$$('[data-fav-type]', root).forEach(function (item) {
            var show = filter === 'all' || item.dataset.favType === filter;
            item.hidden = !show;
            if (show) visible++;
          });
          var empty = root.querySelector('#favEmpty');
          if (empty) empty.hidden = visible > 0;
        });
      }

      App.delegate(root, 'click', '[data-unfav]', function (e, btn) {
        e.stopPropagation();
        Fav.remove(btn.dataset.unfav);
        App.toast('已取消收藏');
        App.reload();
      });

      App.delegate(root, 'click', '[data-open]', function (e, el) {
        var id = el.dataset.open;
        var fav = null;
        Fav.list().forEach(function (f) { if (f.id === id) fav = f; });
        if (!fav) return;
        if (fav.type === 'destination') {
          openDest(fav.data || findDest(fav.refId));
        } else if (fav.type === 'guide') {
          App.go('plan', { id: fav.refId });
        } else if (fav.type === 'city') {
          App.go('footprint');
        }
      });
    }
  });

})(window, document);