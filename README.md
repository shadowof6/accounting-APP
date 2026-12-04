# 个人记账

本地桌面记账工具——记录每一笔收支，数据完全保存在你自己的电脑上，无需联网。

## 功能

| 功能 | 说明 |
|------|------|
| 📝 **记一笔** | 记录支出/收入：金额、分类（两级联动）、备注、日期 |
| 📋 **收支明细** | 按时间倒序浏览，支持类型/年月筛选、关键词搜索、编辑、删除、CSV 导出 |
| 📊 **分类统计** | 按年/月汇总，支出/收入切换，饼图（占比）+ 柱状图（金额）+ 统计卡片 |
| 🏷️ **自定义分类** | 可新增、修改、删除收支分类，每个分类支持自定义 emoji 图标 |
| 🐍 **贪吃蛇** | 内置小游戏，工作间隙放松一下 |

## 技术栈

| 层级 | 技术 | 用途 |
|------|------|------|
| 桌面框架 | Electron 33 | 把网页打包成 Windows/Mac 桌面应用 |
| 界面 | React 19 + TypeScript | 构建用户界面 |
| 组件库 | Ant Design 6 | 表单、表格、按钮等 UI 组件 |
| 数据库 | sql.js (SQLite) | 本地存储数据，纯 JS 实现，无需安装 |
| 图表 | ECharts 6 | 饼图和柱状图 |
| 状态管理 | Zustand | 轻量级状态管理 |

## 快速开始

### 安装

下载对应平台的安装包，双击安装即可：

- **Windows**: 下载 `.exe` 安装包（约 115MB）
- **macOS**: 下载 `.dmg` 安装包

### 开发者运行

```bash
# 安装依赖
npm install

# 启动开发模式（热更新，修改代码自动刷新界面）
npm run dev

# 运行测试
npm test

# 打包为安装包
npm run package:win   # Windows
npm run package:mac   # macOS
```

## 数据存储

所有记账数据保存在你电脑本地，不会上传到任何地方。

- **Windows**: `%APPDATA%/personal-accounting/expenses.db`
- **macOS**: `~/Library/Application Support/personal-accounting/expenses.db`

## 分类体系

### 支出分类（10 大类 47 小类）

| 大类 | 小类 |
|------|------|
| 🍽️ 餐饮饮食 | 早餐、午餐、晚餐、零食饮料、外卖外送 |
| 🚗 交通出行 | 公交地铁、出租车/网约车、加油充电、停车过路费、火车/飞机/长途 |
| 🏠 住房居住 | 房租/房贷、水电气暖、物业费、维修装修、日用品/家居 |
| 🛒 购物消费 | 服装鞋帽、数码电子、美妆个护、运动户外、其他购物 |
| 💊 医疗健康 | 门诊挂号、药费、住院/手术、体检、运动健身 |
| 📚 教育学习 | 学费/培训、书籍资料、文具用品、考试报名 |
| 🎮 休闲娱乐 | 影视会员、游戏充值、旅游出行、聚会聚餐、宠物花销 |
| 🎁 人情往来 | 红包礼金、孝敬长辈、请客送礼、慈善捐款 |
| 💰 金融保险 | 保险保费、银行手续费、利息支出、投资亏损 |
| 📦 其他支出 | 快递邮政、证件办理、美容美发、烟酒消费、其他杂项 |

### 收入分类（6 大类 19 小类）

| 大类 | 小类 |
|------|------|
| 💼 工资薪金 | 基本工资、绩效奖金、年终奖、加班补贴 |
| 📈 投资理财 | 股票基金收益、银行利息、房租收入、分红 |
| 💻 副业兼职 | 兼职收入、自由职业、自媒体收益、稿费 |
| 🧧 红包礼金 | 收到红包、节日礼金、压岁钱 |
| 📋 报销退款 | 报销款、商品退款、押金退还 |
| 📥 其他收入 | 其他收入 |

## 项目结构

```
个人记账APP/
├── package.json                 # 项目配置与依赖
├── electron.vite.config.ts      # 构建配置
├── electron-builder.yml         # 打包配置
├── vitest.config.ts             # 测试配置
├── resources/                   # 应用图标等静态资源
├── src/
│   ├── main/                    # Electron 主进程
│   │   ├── index.ts             # 主进程入口 + 窗口管理 + IPC 通信
│   │   └── database.ts          # SQLite 数据库初始化与操作
│   ├── preload/
│   │   └── index.ts             # 预加载脚本（桥接主进程与渲染进程）
│   └── renderer/                # React 渲染进程（界面）
│       ├── index.html
│       └── src/
│           ├── main.tsx         # React 入口
│           ├── App.tsx          # 根组件（侧边栏布局 + 页面路由）
│           ├── data/
│           │   └── categories.ts # 分类数据定义
│           ├── hooks/
│           │   └── useCategories.ts # 分类 Hook
│           ├── __tests__/        # 单元测试
│           └── pages/
│               ├── AddExpense.tsx      # 记支出
│               ├── AddIncome.tsx       # 记收入
│               ├── ExpenseList.tsx     # 收支明细
│               ├── Statistics.tsx      # 分类统计
│               ├── CategoryManager.tsx # 分类管理
│               └── SnakeGame.tsx       # 贪吃蛇游戏
└── dist/                        # 打包输出目录
```

## 开发

本项目使用 [Claude Code](https://claude.com/claude-code) 进行 AI 辅助开发。详见 [CLAUDE.md](CLAUDE.md)。

## License

MIT