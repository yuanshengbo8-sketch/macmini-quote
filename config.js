// 价格和文案都在这里改。下单页 (index.html) 和工作台 (admin.html) 共用这一份。
window.SHOP = {
  brand: "Mac mini 远程 AI 工作站",
  wechatId: "Boweninla",

  // Mac mini 租赁：前 introMonths 个月收 intro，之后收 regular（人民币/月）
  // 算法：机器含税 $851.75 ÷ 12 个月 ≈ ¥504/月（前 3 个月半价 ¥252）+ 杂费 ¥36 + 利润 ¥100
  rental: {
    name: "Mac mini 专属租赁",
    spec: "Apple M6 芯片 · 16GB 内存 · 256GB 固态硬盘",
    intro: 390, regular: 640, introMonths: 3
  },

  // AI 订阅：price 是向客户收的人民币月费。要加新的订阅就在这里加一行。
  plans: [
    { id: "plus", name: "ChatGPT Plus（$20 档）", price: 160, desc: "适合日常使用" },
    { id: "pro",  name: "ChatGPT Pro（$100 档）", price: 770, desc: "用量更高，适合重度使用" },
    { id: "none", name: "暂不需要", price: 0, desc: "只租机器，登录自己已有的账号" }
  ],

  terms: [1, 3, 6, 12],   // 可选的预付月数
  defaultTerm: 3,
  validDays: 7,           // 报价单有效天数

  plan: function (id) {
    return this.plans.find(function (p) { return p.id === id; });
  },

  // 按选择算出各项金额
  calc: function (planId, months) {
    var r = this.rental, p = this.plan(planId);
    var introM = Math.min(months, r.introMonths), regM = months - introM;
    var rentalTotal = introM * r.intro + regM * r.regular;
    var planTotal = (p ? p.price : 0) * months;
    return { introM: introM, regM: regM, rentalTotal: rentalTotal, planTotal: planTotal, total: rentalTotal + planTotal };
  },

  yuan: function (n) { return "¥" + Number(n).toLocaleString("en-US"); },

  // 订单码：把客户的选择编码进报价单，工作台据此重新计算价格
  encode: function (o) {
    var bytes = new TextEncoder().encode(JSON.stringify(o)), s = "";
    bytes.forEach(function (c) { s += String.fromCharCode(c); });
    return "MM1." + btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  },
  decode: function (code) {
    var s = code.slice(4).replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    var bin = atob(s);
    var bytes = Uint8Array.from(bin, function (c) { return c.charCodeAt(0); });
    return JSON.parse(new TextDecoder().decode(bytes));
  }
};
