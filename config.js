// 价格和文案都在这里改。下单页 (index.html) 和工作台 (admin.html) 共用这一份。
// 所有价格都是美元，只有最后的合计按 fx 折算成人民币。
window.SHOP = {
  brand: "Mac mini 远程 AI 工作站",
  wechatId: "Boweninla",
  douyin: "博文不懂码",

  // 美元兑人民币汇率。页面打开时会从 fxApi 取当天的实时中间价；取不到就用 fx.json，
  // 再取不到才用下面这个备用数
  fx: 6.71,
  fxDate: "",
  fxApi: "https://open.er-api.com/v6/latest/USD",

  // 机器成本（会展示给客人）
  machine: {
    source: "Costco", price: 779.99, taxRate: 0.092,
    url: "https://www.costco.com/p/-/mac-mini-desktop-computer---apple-m6-chip-built-for-apple-intelligence/4000444297"
  },

  // Mac mini 租赁：schedule 是前几个月各自的租金，之后每月收 regular
  rental: {
    name: "Mac mini 租赁",
    spec: "Apple M6 芯片 · 16GB 内存 · 256GB 固态硬盘",
    schedule: [0, 25],     // 第 1 个月免费，第 2 个月体验价
    regular: 50
  },

  deployFee: 15,           // 安装部署费，一次性
  misc: 3.15,              // 每月电费和网络分摊
  parts: 2.2,              // 每月配件分摊（HDMI 假负载、网线等）
  serviceFee: 22.5,        // 每人每月服务费（你的利润）

  // AI 订阅：list 是官方月费，税按 subTaxRate 自动算。第一项是默认选中的。
  subTaxRate: 0.092,       // 订阅的销售税率，按你实际账单改
  plans: [
    { id: "plus", name: "任意 AI $20 月租方案",  list: 20,  desc: "任选一个 AI 的 $20 档订阅，适合日常使用" },
    { id: "pro",  name: "任意 AI $100 月租方案", list: 100, desc: "任选一个 AI 的 $100 档订阅，适合重度使用" },
    { id: "max",  name: "任意 AI $200 月租方案", list: 200, desc: "任选一个 AI 的 $200 档订阅，适合高强度使用" },
    { id: "none", name: "不需要提供 AI 账号",   list: 0,   desc: "用你自己已有的 AI 账号，不收订阅费和账号使用费" }
  ],
  accountFee: 10,          // 需要代开 AI 账号时每月另收的账号使用费，付给负责开通和维护账号的人（选“不需要”时不收）

  // 远程桌面软件由客人自己向软件方购买，这里只用来在页面上提醒
  remote: { name: "ToDesk", rmb: 33 },

  // 和同类服务的对比。对方的信息都抄自对方官网的公开页面，过一段时间要去核对并更新 date。
  // “我们”一栏里以 @ 开头的格子由页面按当前价格和汇率自动算，按“只租机器、不含 AI 订阅”来比
  compare: {
    name: "Claude Desk",
    url: "https://claudedesk.net/rental",
    date: "2026-12-20",
    monthly: 799,            // 对方 Mac mini 月付价（人民币）
    yearlyMonthly: 679.15,   // 对方年付折合每月（人民币）
    rows: [
      ["机器", "@spec", "Mac mini M4 · 16GB · 256GB"],
      ["机器位置", "美国", "日本东京"],
      ["网络", "公寓住宅网络", "私宅 IP，故障时切换备用线路"],
      ["第 1 个月", "@first", "@theirMonthly"],
      ["之后每月", "@later", "@theirLater"],
      ["远程连接", "@remote", "含远程桌面和 SSH"],
      ["一年合计", "@year", "@theirYear"],
      ["付款方式", "按月付", "月付，或年付 85 折"],
      ["AI 账号", "@account", "订阅费另付；可另外下单代注册"],
      ["账号封停", "由客户承担", "由客户承担"],
      ["维护", "机器在我的公寓里，我本人维护", "日本现场人员和中文客服"]
    ]
  },

  terms: [1, 3, 6, 12],    // 可选的预付月数
  defaultTerm: 1,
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

  // 第 m 个月（从 1 开始）要付的美元金额；部署费只在第 1 个月收
  monthTotal: function (planId, m) {
    var p = this.plan(planId), has = p && p.list;
    var fixed = (has ? p.list + p.tax + this.accountFee : 0) + this.misc + this.parts + this.serviceFee;
    return this.round2(this.rentOf(m) + fixed + (m === 1 ? this.deployFee : 0));
  },

  // 按选择算出各项金额（美元），以及折算后的人民币合计。fx 不传就用当前汇率
  calc: function (planId, months, fx) {
    fx = fx || this.fx;
    var p = this.plan(planId), subMonthly = p ? p.list + p.tax : 0;
    var c = {
      rent: this.rentPaid(months),
      sub: subMonthly * months,
      subMonthly: subMonthly,
      acct: p && p.list ? this.accountFee * months : 0,
      misc: this.misc * months,
      parts: this.parts * months,
      fee: this.serviceFee * months,
      deploy: this.deployFee
    };
    c.sub = this.round2(c.sub);
    c.usd = this.round2(c.rent + c.sub + c.acct + c.misc + c.parts + c.fee + c.deploy);
    // 费用按月付：first 是首月应付（含一次性部署费），usd 是用满 months 个月的估算合计
    c.first = this.monthTotal(planId, 1);
    c.firstRmb = Math.round(c.first * fx);
    c.fx = fx;
    c.rmb = Math.round(c.usd * fx);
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

// 每档订阅的税 = 官方月费 × 税率
window.SHOP.plans.forEach(function (p) { p.tax = window.SHOP.round2(p.list * window.SHOP.subTaxRate); });
