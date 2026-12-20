// 价格和文案都在这里改。下单页 (index.html) 和工作台 (admin.html) 共用这一份。
// 所有价格都是美元，只有最后的合计按 fx 折算成人民币。
window.SHOP = {
  brand: "Mac mini 远程 AI 工作站",
  wechatId: "Boweninla",

  fx: 7.1,                 // 美元兑人民币汇率

  // 机器成本（会展示给客人）
  machine: { source: "Costco", price: 779.99, taxRate: 0.092 },

  // Mac mini 租赁：schedule 是前几个月各自的租金，之后每月收 regular
  rental: {
    name: "Mac mini 租赁",
    spec: "Apple M6 芯片 · 16GB 内存 · 256GB 固态硬盘",
    schedule: [0, 25],     // 第 1 个月免费，第 2 个月体验价
    regular: 50,
    buyoutMonths: 12       // 租满这么多个月后可补残值买走
  },

  deployFee: 15,           // 安装部署费，一次性
  misc: 5,                 // 每月电费和网络分摊
  serviceFee: 14,          // 每月服务费（你的收入，约 ¥100）

  // AI 订阅：list 是官方月费，tax 是每月税费估算。要加新的订阅就在这里加一行。
  plans: [
    { id: "plus", name: "ChatGPT Plus", list: 20,  tax: 2, desc: "适合日常使用" },
    { id: "pro",  name: "ChatGPT Pro",  list: 100, tax: 8, desc: "用量更高，适合重度使用" },
    { id: "none", name: "暂不需要",      list: 0,   tax: 0, desc: "只租机器，登录自己已有的账号" }
  ],

  terms: [1, 3, 6, 12],    // 可选的预付月数
  defaultTerm: 3,
  validDays: 7,            // 报价单有效天数

  plan: function (id) {
    return this.plans.find(function (p) { return p.id === id; });
  },
  round2: function (n) { return Math.round(n * 100) / 100; },

  machineTax: function () { return this.round2(this.machine.price * this.machine.taxRate); },
  machineCost: function () { return this.round2(this.machine.price + this.machineTax()); },

  // 第 m 个月（从 1 开始）的租金
  rentOf: function (m) {
    var s = this.rental.schedule;
    return m <= s.length ? s[m - 1] : this.rental.regular;
  },
  // 租满 months 个月累计付的租金
  rentPaid: function (months) {
    var sum = 0;
    for (var m = 1; m <= months; m++) sum += this.rentOf(m);
    return sum;
  },
  // 租满 months 个月时的买断价 = 机器含税价 − 已付租金
  buyout: function (months) {
    return Math.max(0, this.round2(this.machineCost() - this.rentPaid(months)));
  },

  // 按选择算出各项金额（美元），以及折算后的人民币合计
  calc: function (planId, months) {
    var p = this.plan(planId), subMonthly = p ? p.list + p.tax : 0;
    var c = {
      rent: this.rentPaid(months),
      sub: subMonthly * months,
      subMonthly: subMonthly,
      misc: this.misc * months,
      fee: this.serviceFee * months,
      deploy: this.deployFee
    };
    c.usd = this.round2(c.rent + c.sub + c.misc + c.fee + c.deploy);
    c.rmb = Math.round(c.usd * this.fx);
    c.buyout = this.buyout(months);
    return c;
  },

  usd: function (n) {
    return "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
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
