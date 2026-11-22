# 个人记账APP (Personal Accounting)

## 产品概述

- **应用名称**: 个人记账
- **定位**: 个人日常支出记账工具，本地运行，无需联网
- **目标平台**: Windows 10+ / macOS 11+
- **货币**: 人民币 (CNY/元)
- **技术栈**: Electron + React 18 + TypeScript + Ant Design 5 + SQLite + ECharts

## 技术栈详情

| 层级 | 技术 | 说明 |
|------|------|------|
| 桌面壳 | Electron 33 | 把网页打包成 Windows/Mac 桌面应用 |
| UI 框架 | React 19 + TypeScript 7 | 构建界面 |
| UI 组件库 | Ant Design 6 | 阿里出品，中文友好，表单/表格组件齐全 |
| 本地数据库 | sql.js (SQLite WASM) | 纯 JS 版 SQLite，无需原生编译，数据存本地 |
| 图表 | ECharts 6 (echarts-for-react) | 饼图/柱状图 |
| 构建工具 | electron-vite 6 | 专为 Electron 优化的构建工具 |
| 日期处理 | dayjs | 轻量日期库 |

## 关键开发规则

### ⚠️ 用户参与规则（必须遵守）

用户**完全不懂编程**。所有技术决策不能由 AI 自行决定，必须遵循以下流程：

1. 遇到需要选择技术方案时，列出 **≥2 个**可行选项
2. 每个选项用**大白话**解释：它是什么、有什么优缺点
3. 给出**明确推荐**（选哪个、为什么），但不替用户做决定
4. **等待用户拍板**后再执行，绝不自行选择
5. 涉及以下类型的选择时必须询问用户：
   - 选用哪个第三方库/包
   - 架构设计或代码组织方式有多个方案
   - UI/交互设计有多种实现思路
   - 数据存储格式或结构有多种选择
   - 打包/发布配置有不同策略

### 沟通规则

- 与用户对话使用**中文**
- 代码中的变量名、函数名、类型名、注释使用**英文**
- 结论先行，简洁直接
- 不谄媚，不夸"这是个很好的问题"，不以"当然可以"开头

### Git 规则

- **不自动** `git commit` 或 `git push`，除非用户明确要求
- 提交前先展示将要提交的变更摘要
- commit message 使用简洁英文
- 以下操作必须先获得用户同意再执行：
  - `git push`、`git rebase`、`git reset --hard`、强制推送
  - 删除文件、目录或 git 历史
  - 修改 `.env`、密钥、token、证书、CI/CD 配置
  - 公开发布

### 红线操作（即使在 auto-accept 模式下也需先问）

- 删除文件、目录或 git 历史
- 修改 `.env`、密钥、token、证书、CI/CD 配置
- `git push`、`git rebase`、`git reset --hard`、强制推送
- 公开发布（npm publish、生产部署等）

## 项目结构

```
个人记账APP/
├── CLAUDE.md                  # 本文件
├── package.json
├── electron.vite.config.ts    # electron-vite 构建配置
├── electron-builder.yml       # 打包配置
├── tsconfig.json              # TypeScript 配置(渲染进程)
├── tsconfig.node.json         # TypeScript 配置(主进程)
├── .gitignore
├── resources/                 # 应用图标等静态资源
├── src/
│   ├── main/                  # Electron 主进程
│   │   ├── index.ts           # 主进程入口 + IPC handlers
│   │   └── database.ts        # SQLite 数据库初始化
│   ├── preload/               # 预加载脚本
│   │   └── index.ts           # 暴露给渲染进程的 API
│   └── renderer/              # React 渲染进程
│       ├── index.html         # HTML 入口
│       └── src/
│           ├── main.tsx       # React 入口
│           ├── App.tsx        # 根组件(侧边栏布局+页面路由)
│           ├── env.d.ts       # Window.api 类型声明
│           ├── data/
│           │   └── categories.ts  # 10大类47小类分类数据
│           └── pages/
│               ├── AddExpense.tsx   # "记一笔"页面
│               ├── ExpenseList.tsx  # "支出明细"页面
│               └── Statistics.tsx   # "分类统计"页面
└── out/                       # 构建输出(勿手动修改)
```

## 核心功能

1. **记支出**: 输入金额(元)、选择支出分类(2级联动)、备注、日期
2. **记收入**: 输入金额(元)、选择收入分类(2级联动)、备注、日期 (6大类19小类)
3. **收支明细**: 按时间倒序展示，类型/年月筛选、关键词搜索、编辑/删除、CSV导出
4. **分类统计**: 按年/月汇总，支出/收入切换，饼图(占比)+柱状图(金额)+统计卡片

## 开发路线图

### Phase 1: 项目初始化 ✅
- [x] 产品需求文档设计
- [x] 技术方案选型（Electron + React + TypeScript）
- [x] 分类体系设计（10大类47小类）
- [x] CLAUDE.md 项目文档
- [x] 项目脚手架搭建（electron-vite）
- [x] 基础代码编写（主进程、预加载、渲染进程骨架）
- [x] 编译验证

### Phase 2: 核心功能开发 ✅
- [x] Electron 启动验证与修复（ELECTRON_RUN_AS_NODE + sql.js 迁移）
- [x] 记支出页面联调
- [x] 记收入页面联调
- [x] 收支明细页面联调（类型筛选、搜索、编辑、删除）
- [x] 分类统计页面联调（收入/支出切换）
- [x] CSV 导出功能

### Phase 3: 打包发布
- [x] Windows 安装包（NSIS, 115MB）
- [ ] macOS 安装包（DMG, 需在 Mac 上运行）
- [ ] 应用图标

## 数据模型

```sql
CREATE TABLE expenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  amount REAL NOT NULL,        -- 金额(元)
  category1 TEXT NOT NULL,     -- 一级分类
  category2 TEXT NOT NULL,     -- 二级分类
  note TEXT DEFAULT '',        -- 备注
  date TEXT NOT NULL,          -- 日期(YYYY-MM-DD)
  created_at TEXT DEFAULT (datetime('now', 'localtime'))
)
```

数据文件存储在 `app.getPath('userData')/expenses.db`：
- Windows: `%APPDATA%/personal-accounting/expenses.db`
- macOS: `~/Library/Application Support/personal-accounting/expenses.db`

## 收入分类数据

6 大类 19 小类，定义在 `src/renderer/src/data/categories.ts`。

| 一级大类 | 二级小类 |
|---------|---------|
| 工资薪金 | 基本工资、绩效奖金、年终奖、加班补贴 |
| 投资理财 | 股票基金收益、银行利息、房租收入、分红 |
| 副业兼职 | 兼职收入、自由职业、自媒体收益、稿费 |
| 红包礼金 | 收到红包、节日礼金、压岁钱 |
| 报销退款 | 报销款、商品退款、押金退还 |
| 其他收入 | 其他收入 |

## 运行命令

```bash
npm run dev          # 启动开发模式(热更新)
npm run build        # 构建生产版本
npm run package:win  # 打包 Windows 安装包
npm run package:mac  # 打包 Mac 安装包
```

## 已知问题

### ELECTRON_RUN_AS_NODE 环境变量
Claude Code 运行环境默认设置 `ELECTRON_RUN_AS_NODE=1`，导致 Electron 以纯 Node.js 模式运行（无法加载 electron 模块，无 GUI）。解决方法：
- 启动命令前 `unset ELECTRON_RUN_AS_NODE`
- 或使用 `npm run` 脚本（已配置 `cross-env` 自动处理）

| 一级大类 | 二级小类 |
|---------|---------|
| 餐饮饮食 | 早餐、午餐、晚餐、零食饮料、外卖外送 |
| 交通出行 | 公交地铁、出租车/网约车、加油充电、停车过路费、火车/飞机/长途 |
| 住房居住 | 房租/房贷、水电气暖、物业费、维修装修、日用品/家居 |
| 购物消费 | 服装鞋帽、数码电子、美妆个护、运动户外、其他购物 |
| 医疗健康 | 门诊挂号、药费、住院/手术、体检、运动健身 |
| 教育学习 | 学费/培训、书籍资料、文具用品、考试报名 |
| 休闲娱乐 | 影视会员、游戏充值、旅游出行、聚会聚餐、宠物花销 |
| 人情往来 | 红包礼金、孝敬长辈、请客送礼、慈善捐款 |
| 金融保险 | 保险保费、银行手续费、利息支出、投资亏损 |
| 其他支出 | 快递邮政、证件办理、美容美发、烟酒消费、其他杂项 |

## 运行命令

```bash
npm run dev          # 启动开发模式(热更新)
npm run build        # 构建生产版本
npm run package:win  # 打包 Windows 安装包
npm run package:mac  # 打包 Mac 安装包
```