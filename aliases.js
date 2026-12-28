/* 民间俗称 / 官方别称 与目录条目的对应规则
   每条：k = 别名关键词（全部可搜索）; test = 命中该别名的条目判定 */
window.ALIASES = [
  { k: ['袁大头', '大头', '袁像', '袁世凯像', '袁大头壹圆', '袁世凯银元', '袁大头银元'], test: function (c) { return c.tag === 'cn_1900_2000' && /^Y# 32[29]/.test(c.cat) && /DOLLAR/.test(c.denom); } },
  { k: ['孙小头', '小头', '开国纪念币', '孙中山开国纪念币', '孙中山像壹圆'], test: function (c) { return c.tag === 'cn_1900_2000' && /^Y# 318/.test(c.cat); } },
  { k: ['船洋', '帆船洋', '帆船币', '孙像船洋', '三鸟', '三鸟币'], test: function (c) { return c.tag === 'cn_1900_2000' && /^Y# 34[45]/.test(c.cat); } },
  { k: ['龙洋', '银龙', '老银元', '银元', '银币'], test: function (c) { return c.period === '清末民初' && !/CASH|FEN|CENT/i.test(c.denom) && /dragon/i.test(c.desc.slice(0, 140)); } },
  { k: ['大清银币', '大清银元', '大清银币壹圆'], test: function (c) { return /大清银币/.test(c.name) || /TAI[- ]?CH[I’']?ING YIN[- ]?PI|TA[I]?[- ]CHING YIN PI/i.test(c.desc.slice(0, 220)); } },
  { k: ['大清铜币', '大清铜元', '铜元', '铜板'], test: function (c) { return /大清铜币/.test(c.name); } },
  { k: ['五帝钱', '五帝铜钱'], test: function (c) { return /^(顺治|康熙|雍正|乾隆|嘉庆)通宝/.test(c.name); } },
  { k: ['熊猫币', '熊猫', '熊猫金银币', '熊猫金币', '熊猫银币', 'panda'], test: function (c) { return /熊猫/.test(c.name) || /panda/i.test(c.desc.slice(0, 240)); } },
  { k: ['长城币', '长城套币', '长城流通币'], test: function (c) { return c.tag === 'cn_1900_2000' && c.period === '中华人民共和国' && /^KM# (15|16|17|18)$/.test(c.cat); } },
  { k: ['硬分币', '铝分币', '分币', '一分二分五分'], test: function (c) { return c.tag === 'cn_1900_2000' && c.period === '中华人民共和国' && /^KM# [123]$/.test(c.cat) && /FEN/.test(c.denom); } },
  { k: ['梅花五角', '梅花5角', '梅花伍角'], test: function (c) { return /^KM# 336$/.test(c.cat) && /5 JIAO/i.test(c.denom); } },
  { k: ['菊花一角', '菊花1角', '菊花壹角'], test: function (c) { return /^KM# 335$/.test(c.cat) && /JIAO/i.test(c.denom); } },
  { k: ['坐洋', '坐人洋', '坐像洋', '法属印度支那皮阿斯特', '皮阿斯特'], test: function (c) { return c.tag === 'fic' && /PIASTRE/i.test(c.denom); } },
  { k: ['站洋', '站人洋', '站立女神', '英国贸易银元'], test: function (c) { return c.tag === 'gb' && /^KM# T5/.test(c.cat); } },
  { k: ['日本龙洋', '日本银元', '明治银元', '龙洋日本'], test: function (c) { return c.tag === 'jp' && /YEN/.test(c.denom) && /dragon/i.test(c.desc.slice(0, 160)); } },
  { k: ['苏维埃币', '苏区币', '苏维埃', '红军币'], test: function (c) { return c.period === '苏维埃'; } },
  { k: ['伪满洲国', '满洲国', '满洲币', '康德'], test: function (c) { return c.period === '日伪政权'; } },
  { k: ['台湾硬币', '台币', '新台币'], test: function (c) { return c.country === '中国台湾'; } },
  { k: ['香港硬币', '港币', '港英硬币', '紫荆花硬币'], test: function (c) { return c.country === '中国香港'; } }
];
