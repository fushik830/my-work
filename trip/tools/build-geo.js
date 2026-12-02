const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const tmp = path.join(root, '.geo-tmp');
const outDir = path.join(root, 'assets', 'geo');

const PROVINCE = {
  '110000': '北京', '120000': '天津', '130000': '河北', '140000': '山西', '150000': '内蒙古',
  '210000': '辽宁', '220000': '吉林', '230000': '黑龙江', '310000': '上海', '320000': '江苏',
  '330000': '浙江', '340000': '安徽', '350000': '福建', '360000': '江西', '370000': '山东',
  '410000': '河南', '420000': '湖北', '430000': '湖南', '440000': '广东', '450000': '广西',
  '460000': '海南', '500000': '重庆', '510000': '四川', '520000': '贵州', '530000': '云南',
  '540000': '西藏', '610000': '陕西', '620000': '甘肃', '630000': '青海', '640000': '宁夏',
  '650000': '新疆', '710000': '台湾', '810000': '香港', '820000': '澳门'
};

const WHOLE = ['110000', '120000', '310000', '500000', '810000', '820000', '710000'];

const COUNTRY_ZH = {
  'China': '中国', 'Japan': '日本', 'South Korea': '韩国', 'North Korea': '朝鲜', 'Mongolia': '蒙古',
  'Russia': '俄罗斯', 'India': '印度', 'Nepal': '尼泊尔', 'Bhutan': '不丹', 'Bangladesh': '孟加拉国',
  'Myanmar': '缅甸', 'Thailand': '泰国', 'Laos': '老挝', 'Cambodia': '柬埔寨', 'Vietnam': '越南',
  'Malaysia': '马来西亚', 'Singapore': '新加坡', 'Indonesia': '印度尼西亚', 'Philippines': '菲律宾',
  'Brunei': '文莱', 'Sri Lanka': '斯里兰卡', 'Pakistan': '巴基斯坦', 'Afghanistan': '阿富汗',
  'Iran': '伊朗', 'Iraq': '伊拉克', 'Turkey': '土耳其', 'Syria': '叙利亚', 'Israel': '以色列',
  'Jordan': '约旦', 'Saudi Arabia': '沙特阿拉伯', 'United Arab Emirates': '阿联酋', 'Qatar': '卡塔尔',
  'Kuwait': '科威特', 'Oman': '阿曼', 'Yemen': '也门', 'Kazakhstan': '哈萨克斯坦',
  'Uzbekistan': '乌兹别克斯坦', 'Kyrgyzstan': '吉尔吉斯斯坦', 'Tajikistan': '塔吉克斯坦',
  'Turkmenistan': '土库曼斯坦', 'Azerbaijan': '阿塞拜疆', 'Georgia': '格鲁吉亚', 'Armenia': '亚美尼亚',
  'Egypt': '埃及', 'Libya': '利比亚', 'Tunisia': '突尼斯', 'Algeria': '阿尔及利亚', 'Morocco': '摩洛哥',
  'Sudan': '苏丹', 'Ethiopia': '埃塞俄比亚', 'Kenya': '肯尼亚', 'Tanzania': '坦桑尼亚',
  'South Africa': '南非', 'Namibia': '纳米比亚', 'Botswana': '博茨瓦纳', 'Zimbabwe': '津巴布韦',
  'Zambia': '赞比亚', 'Mozambique': '莫桑比克', 'Madagascar': '马达加斯加', 'Nigeria': '尼日利亚',
  'Ghana': '加纳', 'Senegal': '塞内加尔', 'Mali': '马里', 'Niger': '尼日尔', 'Chad': '乍得',
  'Cameroon': '喀麦隆', 'Dem. Rep. Congo': '刚果（金）', 'Congo': '刚果（布）', 'Angola': '安哥拉',
  'Somalia': '索马里', 'Uganda': '乌干达', 'Rwanda': '卢旺达', 'Mauritius': '毛里求斯',
  'United Kingdom': '英国', 'Ireland': '爱尔兰', 'France': '法国', 'Germany': '德国',
  'Netherlands': '荷兰', 'Belgium': '比利时', 'Luxembourg': '卢森堡', 'Switzerland': '瑞士',
  'Austria': '奥地利', 'Italy': '意大利', 'Spain': '西班牙', 'Portugal': '葡萄牙', 'Greece': '希腊',
  'Croatia': '克罗地亚', 'Slovenia': '斯洛文尼亚', 'Czechia': '捷克', 'Slovakia': '斯洛伐克',
  'Poland': '波兰', 'Hungary': '匈牙利', 'Romania': '罗马尼亚', 'Bulgaria': '保加利亚',
  'Serbia': '塞尔维亚', 'Ukraine': '乌克兰', 'Belarus': '白俄罗斯', 'Lithuania': '立陶宛',
  'Latvia': '拉脱维亚', 'Estonia': '爱沙尼亚', 'Finland': '芬兰', 'Sweden': '瑞典',
  'Norway': '挪威', 'Denmark': '丹麦', 'Iceland': '冰岛', 'United States of America': '美国',
  'Canada': '加拿大', 'Mexico': '墨西哥', 'Guatemala': '危地马拉', 'Cuba': '古巴',
  'Jamaica': '牙买加', 'Haiti': '海地', 'Dominican Rep.': '多米尼加', 'Panama': '巴拿马',
  'Costa Rica': '哥斯达黎加', 'Colombia': '哥伦比亚', 'Venezuela': '委内瑞拉', 'Ecuador': '厄瓜多尔',
  'Peru': '秘鲁', 'Bolivia': '玻利维亚', 'Brazil': '巴西', 'Chile': '智利', 'Argentina': '阿根廷',
  'Uruguay': '乌拉圭', 'Paraguay': '巴拉圭', 'Australia': '澳大利亚', 'New Zealand': '新西兰',
  'Papua New Guinea': '巴布亚新几内亚', 'Fiji': '斐济', 'Taiwan': '中国台湾', 'Antarctica': '南极洲'
};

function readJSON(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function sqSegDist(p, a, b) {
  let x = a[0], y = a[1];
  let dx = b[0] - x, dy = b[1] - y;
  if (dx !== 0 || dy !== 0) {
    const t = ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy);
    if (t > 1) { x = b[0]; y = b[1]; }
    else if (t > 0) { x += dx * t; y += dy * t; }
  }
  dx = p[0] - x; dy = p[1] - y;
  return dx * dx + dy * dy;
}

function simplifyLine(points, tol) {
  if (points.length <= 2) return points;
  const sqTol = tol * tol;
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const pair = stack.pop();
    const first = pair[0], last = pair[1];
    let maxD = 0, idx = -1;
    const a = points[first], b = points[last];
    for (let i = first + 1; i < last; i++) {
      const d = sqSegDist(points[i], a, b);
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > sqTol && idx > -1) {
      keep[idx] = 1;
      stack.push([first, idx], [idx, last]);
    }
  }
  const out = [];
  for (let i = 0; i < points.length; i++) if (keep[i]) out.push(points[i]);
  return out;
}

function simplifyRing(ring, tol) {
  if (!ring || ring.length < 4) return ring;
  const closed = ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1];
  const core = closed ? ring.slice(0, -1) : ring.slice();
  if (core.length < 4) return ring;
  let simp = simplifyLine(core, tol);
  if (simp.length < 3) {
    simp = [core[0], core[Math.floor(core.length / 3)], core[Math.floor(core.length * 2 / 3)]];
  }
  simp.push(simp[0]);
  const out = [];
  for (let i = 0; i < simp.length; i++) {
    const p = simp[i];
    const prev = out[out.length - 1];
    if (!prev || prev[0] !== p[0] || prev[1] !== p[1]) out.push(p);
  }
  if (out.length < 4) out.push(out[0]);
  return out;
}

function roundRing(ring) {
  return ring.map((p) => [Math.round(p[0] * 1e4) / 1e4, Math.round(p[1] * 1e4) / 1e4]);
}

function simplifyGeometry(geom, tol) {
  if (!geom) return null;
  if (geom.type === 'Polygon') {
    return { type: 'Polygon', coordinates: geom.coordinates.map((r) => roundRing(simplifyRing(r, tol))) };
  }
  if (geom.type === 'MultiPolygon') {
    return {
      type: 'MultiPolygon',
      coordinates: geom.coordinates.map((poly) => poly.map((r) => roundRing(simplifyRing(r, tol))))
    };
  }
  return geom;
}

function countPoints(geom) {
  if (!geom) return 0;
  let n = 0;
  const walk = (arr, depth) => {
    if (depth === 0) { n += 1; return; }
    for (const item of arr) walk(item, depth - 1);
  };
  if (geom.type === 'Polygon') walk(geom.coordinates, 2);
  if (geom.type === 'MultiPolygon') walk(geom.coordinates, 3);
  return n;
}

function buildChina() {
  const features = [];
  const skipped = [];

  WHOLE.forEach((code) => {
    const p = path.join(tmp, 'prov-' + code + '.json');
    if (!fs.existsSync(p)) { skipped.push(code + ' missing'); return; }
    const d = readJSON(p);
    const list = (d.features || []).slice(0, 1);
    list.forEach((ft) => {
      features.push({
        type: 'Feature',
        properties: {
          id: code,
          name: (ft.properties && ft.properties.name) || (PROVINCE[code] + '市'),
          province: PROVINCE[code],
          kind: 'whole'
        },
        geometry: simplifyGeometry(ft.geometry, 0.004)
      });
    });
  });

  const files = fs.readdirSync(tmp).filter((f) => /^\d{6}\.json$/.test(f));
  files.forEach((file) => {
    const code = file.slice(0, 6);
    if (WHOLE.indexOf(code) > -1) return;
    const d = readJSON(path.join(tmp, file));
    if (!d.features) { skipped.push(file + ' no features'); return; }
    d.features.forEach((ft) => {
      const p = ft.properties || {};
      const id = String(p.adcode || p.id || '');
      if (!id) return;
      features.push({
        type: 'Feature',
        properties: {
          id: id,
          name: p.name || '',
          province: PROVINCE[code] || '',
          kind: p.level === 'district' ? 'district' : 'city'
        },
        geometry: simplifyGeometry(ft.geometry, 0.004)
      });
    });
  });

  const names = {};
  features.forEach((f) => {
    f.properties.name = f.properties.name || f.properties.province;
    if (names[f.properties.name]) {
      names[f.properties.name] += 1;
      f.properties.name = f.properties.name + ' ' + names[f.properties.name];
    } else {
      names[f.properties.name] = 1;
    }
  });

  return { type: 'FeatureCollection', features: features };
}

function buildWorld() {
  const topojson = require(path.join(tmp, 'topojson-client.js'));
  const topo = readJSON(path.join(tmp, 'world.json'));
  const geo = topojson.feature(topo, topo.objects.countries);
  const features = geo.features.map((ft) => {
    const name = (ft.properties && ft.properties.name) || '';
    return {
      type: 'Feature',
      properties: {
        id: String(ft.id || name),
        name: COUNTRY_ZH[name] || name,
        en: name,
        kind: 'country'
      },
      geometry: simplifyGeometry(ft.geometry, 0.03)
    };
  }).filter((f) => f.properties.name !== '南极洲' || true);
  return { type: 'FeatureCollection', features: features };
}

const china = buildChina();
const world = buildWorld();

function writeGeo(name, data) {
  const json = JSON.stringify(data);
  const js = 'window.ROAMLY_GEO = window.ROAMLY_GEO || {};\nwindow.ROAMLY_GEO.' + name + ' = ' + json + ';\n';
  fs.writeFileSync(path.join(outDir, name + '.js'), js, 'utf8');
  console.log(name + ': features=' + data.features.length +
    ' points=' + data.features.reduce((s, f) => s + countPoints(f.geometry), 0) +
    ' json=' + (Buffer.byteLength(json) / 1024).toFixed(0) + 'KB' +
    ' file=' + (Buffer.byteLength(js) / 1024).toFixed(0) + 'KB');
}

writeGeo('china', china);
writeGeo('world', world);

console.log('\n中国示例:', china.features.slice(0, 8).map((f) => f.properties.name + '(' + f.properties.id + ')').join(', '));
console.log('世界示例:', world.features.slice(0, 6).map((f) => f.properties.name).join(', '));
console.log('世界美国:', world.features.filter((f) => /United States|美国/.test(f.properties.en + f.properties.name)).map((f) => f.properties.name));