(function (window) {
  'use strict';

  var App = window.App = window.App || {};

  var cities = [
    { id: 'beijing', name: '北京', en: 'Beijing', country: '中国', cn: true, lat: 39.9042, lon: 116.4074, hot: true },
    { id: 'shanghai', name: '上海', en: 'Shanghai', country: '中国', cn: true, lat: 31.2304, lon: 121.4737, hot: true },
    { id: 'guangzhou', name: '广州', en: 'Guangzhou', country: '中国', cn: true, lat: 23.1291, lon: 113.2644, hot: true },
    { id: 'shenzhen', name: '深圳', en: 'Shenzhen', country: '中国', cn: true, lat: 22.5431, lon: 114.0579, hot: true },
    { id: 'chengdu', name: '成都', en: 'Chengdu', country: '中国', cn: true, lat: 30.5728, lon: 104.0668, hot: true },
    { id: 'chongqing', name: '重庆', en: 'Chongqing', country: '中国', cn: true, lat: 29.5630, lon: 106.5516, hot: true },
    { id: 'hangzhou', name: '杭州', en: 'Hangzhou', country: '中国', cn: true, lat: 30.2741, lon: 120.1551, hot: true },
    { id: 'suzhou', name: '苏州', en: 'Suzhou', country: '中国', cn: true, lat: 31.2989, lon: 120.5853, hot: true },
    { id: 'nanjing', name: '南京', en: 'Nanjing', country: '中国', cn: true, lat: 32.0603, lon: 118.7969, hot: true },
    { id: 'xian', name: '西安', en: "Xi'an", country: '中国', cn: true, lat: 34.3416, lon: 108.9398, hot: true },
    { id: 'wuhan', name: '武汉', en: 'Wuhan', country: '中国', cn: true, lat: 30.5928, lon: 114.3055, hot: true },
    { id: 'changsha', name: '长沙', en: 'Changsha', country: '中国', cn: true, lat: 28.2282, lon: 112.9388, hot: true },
    { id: 'xiamen', name: '厦门', en: 'Xiamen', country: '中国', cn: true, lat: 24.4798, lon: 118.0894, hot: true },
    { id: 'qingdao', name: '青岛', en: 'Qingdao', country: '中国', cn: true, lat: 36.0671, lon: 120.3826, hot: true },
    { id: 'tianjin', name: '天津', en: 'Tianjin', country: '中国', cn: true, lat: 39.3434, lon: 117.3616, hot: false },
    { id: 'dalian', name: '大连', en: 'Dalian', country: '中国', cn: true, lat: 38.9140, lon: 121.6147, hot: false },
    { id: 'shenyang', name: '沈阳', en: 'Shenyang', country: '中国', cn: true, lat: 41.8057, lon: 123.4315, hot: false },
    { id: 'harbin', name: '哈尔滨', en: 'Harbin', country: '中国', cn: true, lat: 45.8038, lon: 126.5349, hot: true },
    { id: 'hohhot', name: '呼和浩特', en: 'Hohhot', country: '中国', cn: true, lat: 40.8424, lon: 111.7499, hot: false },
    { id: 'urumqi', name: '乌鲁木齐', en: 'Urumqi', country: '中国', cn: true, lat: 43.8256, lon: 87.6168, hot: true },
    { id: 'lhasa', name: '拉萨', en: 'Lhasa', country: '中国', cn: true, lat: 29.6520, lon: 91.1721, hot: true },
    { id: 'xining', name: '西宁', en: 'Xining', country: '中国', cn: true, lat: 36.6171, lon: 101.7782, hot: false },
    { id: 'lanzhou', name: '兰州', en: 'Lanzhou', country: '中国', cn: true, lat: 36.0611, lon: 103.8343, hot: false },
    { id: 'yinchuan', name: '银川', en: 'Yinchuan', country: '中国', cn: true, lat: 38.4872, lon: 106.2309, hot: false },
    { id: 'zhengzhou', name: '郑州', en: 'Zhengzhou', country: '中国', cn: true, lat: 34.7466, lon: 113.6254, hot: false },
    { id: 'jinan', name: '济南', en: 'Jinan', country: '中国', cn: true, lat: 36.6512, lon: 117.1201, hot: false },
    { id: 'hefei', name: '合肥', en: 'Hefei', country: '中国', cn: true, lat: 31.8206, lon: 117.2272, hot: false },
    { id: 'nanchang', name: '南昌', en: 'Nanchang', country: '中国', cn: true, lat: 28.6820, lon: 115.8579, hot: false },
    { id: 'fuzhou', name: '福州', en: 'Fuzhou', country: '中国', cn: true, lat: 26.0745, lon: 119.2965, hot: false },
    { id: 'nanning', name: '南宁', en: 'Nanning', country: '中国', cn: true, lat: 22.8170, lon: 108.3665, hot: false },
    { id: 'haikou', name: '海口', en: 'Haikou', country: '中国', cn: true, lat: 20.0440, lon: 110.1999, hot: false },
    { id: 'sanya', name: '三亚', en: 'Sanya', country: '中国', cn: true, lat: 18.2528, lon: 109.5119, hot: true },
    { id: 'kunming', name: '昆明', en: 'Kunming', country: '中国', cn: true, lat: 24.8801, lon: 102.8329, hot: true },
    { id: 'guiyang', name: '贵阳', en: 'Guiyang', country: '中国', cn: true, lat: 26.6470, lon: 106.6302, hot: false },
    { id: 'taiyuan', name: '太原', en: 'Taiyuan', country: '中国', cn: true, lat: 37.8706, lon: 112.5489, hot: false },
    { id: 'shijiazhuang', name: '石家庄', en: 'Shijiazhuang', country: '中国', cn: true, lat: 38.0428, lon: 114.5149, hot: false },
    { id: 'ningbo', name: '宁波', en: 'Ningbo', country: '中国', cn: true, lat: 29.8683, lon: 121.5440, hot: false },
    { id: 'wuxi', name: '无锡', en: 'Wuxi', country: '中国', cn: true, lat: 31.4912, lon: 120.3119, hot: false },
    { id: 'lijiang', name: '丽江', en: 'Lijiang', country: '中国', cn: true, lat: 26.8721, lon: 100.2299, hot: true },
    { id: 'dali', name: '大理', en: 'Dali', country: '中国', cn: true, lat: 25.6065, lon: 100.2676, hot: true },
    { id: 'zhangjiajie', name: '张家界', en: 'Zhangjiajie', country: '中国', cn: true, lat: 29.1170, lon: 110.4792, hot: true },
    { id: 'guilin', name: '桂林', en: 'Guilin', country: '中国', cn: true, lat: 25.2736, lon: 110.2900, hot: true },
    { id: 'dunhuang', name: '敦煌', en: 'Dunhuang', country: '中国', cn: true, lat: 40.1421, lon: 94.6619, hot: true },
    { id: 'kashgar', name: '喀什', en: 'Kashgar', country: '中国', cn: true, lat: 39.4704, lon: 75.9898, hot: false },
    { id: 'hongkong', name: '香港', en: 'Hong Kong', country: '中国', cn: true, lat: 22.3193, lon: 114.1694, hot: true },
    { id: 'macau', name: '澳门', en: 'Macau', country: '中国', cn: true, lat: 22.1987, lon: 113.5439, hot: false },
    { id: 'taipei', name: '台北', en: 'Taipei', country: '中国', cn: true, lat: 25.0330, lon: 121.5654, hot: true },
    { id: 'kaohsiung', name: '高雄', en: 'Kaohsiung', country: '中国', cn: true, lat: 22.6273, lon: 120.3014, hot: false },
    { id: 'tokyo', name: '东京', en: 'Tokyo', country: '日本', lat: 35.6762, lon: 139.6503, hot: true },
    { id: 'osaka', name: '大阪', en: 'Osaka', country: '日本', lat: 34.6937, lon: 135.5023, hot: true },
    { id: 'kyoto', name: '京都', en: 'Kyoto', country: '日本', lat: 35.0116, lon: 135.7681, hot: false },
    { id: 'sapporo', name: '札幌', en: 'Sapporo', country: '日本', lat: 43.0618, lon: 141.3545, hot: false },
    { id: 'okinawa', name: '冲绳', en: 'Okinawa', country: '日本', lat: 26.2124, lon: 127.6809, hot: false },
    { id: 'seoul', name: '首尔', en: 'Seoul', country: '韩国', lat: 37.5665, lon: 126.9780, hot: true },
    { id: 'busan', name: '釜山', en: 'Busan', country: '韩国', lat: 35.1796, lon: 129.0756, hot: false },
    { id: 'bangkok', name: '曼谷', en: 'Bangkok', country: '泰国', lat: 13.7563, lon: 100.5018, hot: true },
    { id: 'chiangmai', name: '清迈', en: 'Chiang Mai', country: '泰国', lat: 18.7883, lon: 98.9853, hot: false },
    { id: 'singapore', name: '新加坡', en: 'Singapore', country: '新加坡', lat: 1.3521, lon: 103.8198, hot: true },
    { id: 'kualalumpur', name: '吉隆坡', en: 'Kuala Lumpur', country: '马来西亚', lat: 3.1390, lon: 101.6869, hot: true },
    { id: 'bali', name: '巴厘岛', en: 'Bali', country: '印度尼西亚', lat: -8.6478, lon: 115.1385, hot: true },
    { id: 'hanoi', name: '河内', en: 'Hanoi', country: '越南', lat: 21.0278, lon: 105.8342, hot: false },
    { id: 'hochiminh', name: '胡志明市', en: 'Ho Chi Minh', country: '越南', lat: 10.8231, lon: 106.6297, hot: false },
    { id: 'manila', name: '马尼拉', en: 'Manila', country: '菲律宾', lat: 14.5995, lon: 120.9842, hot: false },
    { id: 'siemreap', name: '暹粒', en: 'Siem Reap', country: '柬埔寨', lat: 13.3671, lon: 103.8448, hot: true },
    { id: 'male', name: '马累', en: 'Malé', country: '马尔代夫', lat: 4.1755, lon: 73.5093, hot: true },
    { id: 'newdelhi', name: '新德里', en: 'New Delhi', country: '印度', lat: 28.6139, lon: 77.2090, hot: true },
    { id: 'kathmandu', name: '加德满都', en: 'Kathmandu', country: '尼泊尔', lat: 27.7172, lon: 85.3240, hot: false },
    { id: 'dubai', name: '迪拜', en: 'Dubai', country: '阿联酋', lat: 25.2048, lon: 55.2708, hot: true },
    { id: 'istanbul', name: '伊斯坦布尔', en: 'Istanbul', country: '土耳其', lat: 41.0082, lon: 28.9784, hot: true },
    { id: 'moscow', name: '莫斯科', en: 'Moscow', country: '俄罗斯', lat: 55.7558, lon: 37.6173, hot: true },
    { id: 'london', name: '伦敦', en: 'London', country: '英国', lat: 51.5072, lon: -0.1276, hot: true },
    { id: 'edinburgh', name: '爱丁堡', en: 'Edinburgh', country: '英国', lat: 55.9533, lon: -3.1883, hot: false },
    { id: 'paris', name: '巴黎', en: 'Paris', country: '法国', lat: 48.8566, lon: 2.3522, hot: true },
    { id: 'rome', name: '罗马', en: 'Rome', country: '意大利', lat: 41.9028, lon: 12.4964, hot: true },
    { id: 'barcelona', name: '巴塞罗那', en: 'Barcelona', country: '西班牙', lat: 41.3874, lon: 2.1686, hot: true },
    { id: 'lisbon', name: '里斯本', en: 'Lisbon', country: '葡萄牙', lat: 38.7223, lon: -9.1393, hot: false },
    { id: 'berlin', name: '柏林', en: 'Berlin', country: '德国', lat: 52.5200, lon: 13.4050, hot: true },
    { id: 'munich', name: '慕尼黑', en: 'Munich', country: '德国', lat: 48.1351, lon: 11.5820, hot: false },
    { id: 'amsterdam', name: '阿姆斯特丹', en: 'Amsterdam', country: '荷兰', lat: 52.3676, lon: 4.9041, hot: true },
    { id: 'zurich', name: '苏黎世', en: 'Zurich', country: '瑞士', lat: 47.3769, lon: 8.5417, hot: false },
    { id: 'vienna', name: '维也纳', en: 'Vienna', country: '奥地利', lat: 48.2082, lon: 16.3738, hot: false },
    { id: 'prague', name: '布拉格', en: 'Prague', country: '捷克', lat: 50.0755, lon: 14.4378, hot: true },
    { id: 'athens', name: '雅典', en: 'Athens', country: '希腊', lat: 37.9838, lon: 23.7275, hot: true },
    { id: 'reykjavik', name: '雷克雅未克', en: 'Reykjavik', country: '冰岛', lat: 64.1466, lon: -21.9426, hot: false },
    { id: 'stockholm', name: '斯德哥尔摩', en: 'Stockholm', country: '瑞典', lat: 59.3293, lon: 18.0686, hot: false },
    { id: 'cairo', name: '开罗', en: 'Cairo', country: '埃及', lat: 30.0444, lon: 31.2357, hot: true },
    { id: 'capetown', name: '开普敦', en: 'Cape Town', country: '南非', lat: -33.9249, lon: 18.4241, hot: true },
    { id: 'nairobi', name: '内罗毕', en: 'Nairobi', country: '肯尼亚', lat: -1.2921, lon: 36.8219, hot: false },
    { id: 'newyork', name: '纽约', en: 'New York', country: '美国', lat: 40.7128, lon: -74.0060, hot: true },
    { id: 'losangeles', name: '洛杉矶', en: 'Los Angeles', country: '美国', lat: 34.0522, lon: -118.2437, hot: true },
    { id: 'sanfrancisco', name: '旧金山', en: 'San Francisco', country: '美国', lat: 37.7749, lon: -122.4194, hot: true },
    { id: 'seattle', name: '西雅图', en: 'Seattle', country: '美国', lat: 47.6062, lon: -122.3321, hot: false },
    { id: 'vancouver', name: '温哥华', en: 'Vancouver', country: '加拿大', lat: 49.2827, lon: -123.1207, hot: true },
    { id: 'toronto', name: '多伦多', en: 'Toronto', country: '加拿大', lat: 43.6532, lon: -79.3832, hot: false },
    { id: 'mexicocity', name: '墨西哥城', en: 'Mexico City', country: '墨西哥', lat: 19.4326, lon: -99.1332, hot: true },
    { id: 'rio', name: '里约热内卢', en: 'Rio de Janeiro', country: '巴西', lat: -22.9068, lon: -43.1729, hot: true },
    { id: 'buenosaires', name: '布宜诺斯艾利斯', en: 'Buenos Aires', country: '阿根廷', lat: -34.6037, lon: -58.3816, hot: false },
    { id: 'lima', name: '利马', en: 'Lima', country: '秘鲁', lat: -12.0464, lon: -77.0428, hot: false },
    { id: 'sydney', name: '悉尼', en: 'Sydney', country: '澳大利亚', lat: -33.8688, lon: 151.2093, hot: true },
    { id: 'melbourne', name: '墨尔本', en: 'Melbourne', country: '澳大利亚', lat: -37.8136, lon: 144.9631, hot: true },
    { id: 'auckland', name: '奥克兰', en: 'Auckland', country: '新西兰', lat: -36.8485, lon: 174.7633, hot: true },
    { id: 'suva', name: '苏瓦', en: 'Suva', country: '斐济', lat: -18.1416, lon: 178.4419, hot: false }
  ];

  var land = [
    [[-168, 65], [-160, 70], [-140, 70], [-125, 70], [-100, 73], [-85, 70], [-80, 62], [-65, 60], [-55, 50], [-62, 45], [-70, 42], [-75, 35], [-81, 25], [-85, 30], [-90, 29], [-97, 26], [-105, 20], [-110, 24], [-115, 30], [-124, 40], [-124, 48], [-135, 58], [-150, 60]],
    [[-78, 8], [-72, 11], [-62, 10], [-52, 5], [-45, 0], [-35, -6], [-38, -15], [-48, -25], [-58, -35], [-62, -40], [-65, -45], [-70, -52], [-75, -45], [-73, -35], [-71, -20], [-75, -5], [-78, 2]],
    [[-17, 15], [-10, 5], [0, 5], [8, 4], [10, 0], [12, -5], [13, -15], [15, -25], [20, -34], [25, -34], [30, -30], [33, -25], [35, -20], [40, -15], [40, -10], [39, -5], [42, 0], [45, 5], [50, 10], [43, 12], [38, 15], [35, 22], [33, 30], [25, 32], [15, 35], [10, 37], [0, 35], [-10, 30], [-16, 20]],
    [[-9, 43], [-9, 36], [3, 43], [12, 45], [16, 41], [23, 38], [27, 36], [33, 36], [36, 36], [45, 40], [50, 45], [53, 42], [58, 45], [63, 40], [67, 37], [72, 34], [77, 31], [82, 26], [88, 22], [92, 21], [97, 17], [99, 10], [103, 2], [105, 10], [109, 14], [110, 21], [117, 23], [121, 30], [121, 37], [126, 40], [130, 43], [135, 50], [141, 53], [143, 59], [155, 59], [163, 60], [170, 63], [179, 66], [179, 70], [160, 71], [140, 73], [120, 73], [105, 76], [90, 76], [75, 73], [60, 70], [45, 68], [30, 70], [20, 70], [12, 65], [8, 60], [12, 55], [8, 50], [2, 49], [-2, 44]],
    [[-5, 58], [-2, 57], [0, 53], [-1, 51], [-5, 50], [-4, 54], [-6, 56]],
    [[-24, 66], [-18, 66], [-14, 65], [-18, 63], [-23, 64]],
    [[-45, 60], [-52, 66], [-58, 72], [-55, 78], [-45, 83], [-25, 82], [-20, 77], [-30, 70], [-42, 64]],
    [[129, 32], [132, 33], [136, 35], [139, 35], [142, 40], [145, 44], [141, 45], [140, 41], [137, 37], [133, 34], [130, 35], [128, 33]],
    [[113, -22], [114, -26], [116, -32], [121, -34], [129, -32], [135, -34], [140, -38], [147, -38], [151, -33], [153, -28], [153, -25], [146, -19], [142, -11], [137, -12], [132, -11], [127, -14], [122, -17], [117, -20]],
    [[145, -41], [148, -41], [148, -43.5], [145, -43]],
    [[173, -35], [175, -37], [178, -38], [177, -40], [174, -41], [172, -43], [167, -46], [166, -45], [170, -42], [173, -38]],
    [[43, -12], [49, -15], [50, -19], [48, -25], [45, -25], [43, -20]],
    [[95, 5], [98, 4], [104, -1], [106, -6], [102, -6], [99, -2], [95, 3]],
    [[109, 2], [113, 4], [117, 4], [119, 0], [117, -4], [112, -3], [109, -1]],
    [[105, -6], [114, -8], [114, -9], [105, -7]],
    [[131, -1], [136, -2], [142, -3], [147, -6], [150, -10], [146, -9], [141, -6], [135, -4]],
    [[120, 18], [124, 18], [126, 13], [123, 9], [119, 10], [120, 14]]
  ];

  App.data = {
    cities: cities,
    land: land,
    cityById: function (id) {
      for (var i = 0; i < cities.length; i++) if (cities[i].id === id) return cities[i];
      return null;
    },
    findCity: function (q) {
      if (!q) return null;
      var s = String(q).trim().toLowerCase();
      var hit = null;
      cities.forEach(function (c) {
        if (hit) return;
        if ((c.name + c.en).toLowerCase().indexOf(s) === 0 || c.name === q || c.en.toLowerCase() === s) hit = c;
      });
      if (hit) return hit;
      cities.forEach(function (c) {
        if (!hit && ((c.name + c.en + c.country).toLowerCase().indexOf(s) > -1)) hit = c;
      });
      return hit;
    },
    tones: [
      { id: 'sea', label: '海风', emoji: '🌊' },
      { id: 'sun', label: '落日', emoji: '🌅' },
      { id: 'mountain', label: '山野', emoji: '⛰️' },
      { id: 'city', label: '城市', emoji: '🏙️' },
      { id: 'forest', label: '森野', emoji: '🌿' },
      { id: 'desert', label: '荒漠', emoji: '🏜️' }
    ],
    prefs: ['自然风光', '人文古迹', '美食探店', '城市漫游', '摄影出片', '亲子友好', '小众秘境', '博物馆', '海岛度假', '徒步户外', '温泉', '夜生活'],
    budgets: [
      { id: 'economy', label: '经济', hint: '人均 3000 以内', daily: 400 },
      { id: 'comfort', label: '舒适', hint: '人均 5000 - 1 万', daily: 900 },
      { id: 'premium', label: '品质', hint: '人均 1 万以上', daily: 1800 }
    ],
    reminders: ['出发前 7 天', '出发前一晚', '每日早起', '景点闭馆前']
  };

})(window);