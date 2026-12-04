/**
 * 个人记账 — Electron 主进程入口
 *
 * 主进程是桌面应用的"管家"，负责：
 * 1. 创建和控制应用窗口（BrowserWindow）
 * 2. 管理 SQLite 数据库（通过 ./database.ts）
 * 3. 接收渲染进程发来的操作请求（IPC），读/写数据库后返回结果
 *
 * 渲染进程（网页界面）不能直接操作数据库和文件系统，
 * 必须通过 preload 暴露的 API 向主进程发消息，主进程代为执行。
 * 这样设计是为了安全——即使网页被恶意代码注入，也无法直接读取用户数据。
 */
import { app, BrowserWindow, ipcMain, shell } from 'electron'
import { join } from 'path'
import { initDatabase, queryAll, runSql } from './database'

// When ELECTRON_RUN_AS_NODE is set, electron.app will be undefined at import time.
// Guard with optional chaining so the module still loads (it just won't set up GUI).
const isDev = app && !app.isPackaged

let mainWindow: BrowserWindow | null = null

/**
 * 创建应用主窗口
 * - 设置 1100×750 最小 900×600 的窗口尺寸
 * - 加载 preload 脚本（渲染进程和主进程之间的安全桥梁）
 * - 开发模式连本地 Vite 开发服务器（代码改动即时刷新），生产模式加载打包后的 HTML
 */
function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 750,
    minWidth: 900,
    minHeight: 600,
    // show: false — 窗口先隐藏，等页面内容加载完毕再显示，避免用户看到白屏闪烁
    show: false,
    title: '个人记账',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  // 页面渲染完成后才显示窗口，用户体验更流畅
  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  // 外部链接（如帮助文档）用系统默认浏览器打开，不在 Electron 窗口内跳转
  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // 开发模式连 Vite 开发服务器（支持热更新），生产模式加载打包后的 HTML 文件
  if (isDev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// ═══════════════════════════════════════════════
// IPC 通信处理器
// 渲染进程通过 window.api.xxx() 发请求，主进程在此处理并操作数据库
// 所有 SQL 均使用参数化查询（? 占位符 + 参数数组），防止 SQL 注入
// ═══════════════════════════════════════════════
function setupIpcHandlers(): void {

  // ── 添加一条支出/收入记录 ──
  // 接收金额、分类、备注、日期和类型，写入数据库
  ipcMain.handle('expense:add', (_event, record) => {
    const result = runSql(
      'INSERT INTO expenses (amount, category1, category2, note, date, type) VALUES (?, ?, ?, ?, ?, ?)',
      [record.amount, record.category1, record.category2, record.note || '', record.date, record.type || 'expense']
    )
    return { id: result.lastInsertRowid }
  })

  // ── 编辑已有记录 ──
  // 根据 id 找到记录，更新全部字段
  ipcMain.handle('expense:update', (_event, record) => {
    runSql(
      'UPDATE expenses SET amount = ?, category1 = ?, category2 = ?, note = ?, date = ?, type = ? WHERE id = ?',
      [record.amount, record.category1, record.category2, record.note || '', record.date, record.type || 'expense', record.id]
    )
    return { success: true }
  })

  // ── 删除一条记录 ──
  ipcMain.handle('expense:delete', (_event, id: number) => {
    runSql('DELETE FROM expenses WHERE id = ?', [id])
    return { success: true }
  })

  // ── 查询记录列表（支持筛选）──
  // 可按年/月/关键词/类型筛选，按日期倒序返回（最新的在前面）
  ipcMain.handle('expense:list', (_event, filters?: { year?: number; month?: number; keyword?: string; type?: string }) => {
    let sql = 'SELECT * FROM expenses WHERE 1=1'
    const params: (string | number)[] = []

    if (filters?.year !== undefined) {
      sql += " AND strftime('%Y', date) = ?"
      params.push(String(filters.year))
    }
    if (filters?.month !== undefined) {
      sql += " AND strftime('%m', date) = ?"
      params.push(String(filters.month).padStart(2, '0'))
    }
    if (filters?.keyword) {
      sql += ' AND note LIKE ?'
      params.push(`%${filters.keyword}%`)
    }
    if (filters?.type) {
      sql += ' AND type = ?'
      params.push(filters.type)
    }

    sql += ' ORDER BY date DESC, id DESC'

    return queryAll(sql, params)
  })

  // ── 分类统计（按一级分类汇总金额）──
  // 用于饼图和柱状图：把同一年/月的记录按 category1 分组求和
  ipcMain.handle('expense:stats', (_event, year: number, month?: number, type?: string) => {
    let sql = "SELECT category1, SUM(amount) as total FROM expenses WHERE strftime('%Y', date) = ?"
    const params: (string | number)[] = [String(year)]

    if (month !== undefined) {
      sql += " AND strftime('%m', date) = ?"
      params.push(String(month).padStart(2, '0'))
    }
    if (type) {
      sql += ' AND type = ?'
      params.push(type)
    }

    sql += ' GROUP BY category1 ORDER BY total DESC'

    return queryAll(sql, params)
  })

  // ── 分类明细统计（按二级分类汇总金额）──
  // 比 stats 更细粒度，按"一级分类 + 二级分类"分组，用于明细表格
  ipcMain.handle('expense:statsDetail', (_event, year: number, month?: number, type?: string) => {
    let sql = "SELECT category1, category2, SUM(amount) as total FROM expenses WHERE strftime('%Y', date) = ?"
    const params: (string | number)[] = [String(year)]

    if (month !== undefined) {
      sql += " AND strftime('%m', date) = ?"
      params.push(String(month).padStart(2, '0'))
    }
    if (type) {
      sql += ' AND type = ?'
      params.push(type)
    }

    sql += ' GROUP BY category1, category2 ORDER BY category1, total DESC'

    return queryAll(sql, params)
  })

  // ── 导出 CSV 数据 ──
  // 按年/月筛选全部记录，返回给渲染进程拼成 CSV 文件下载
  ipcMain.handle('expense:exportCsv', (_event, year?: number, month?: number) => {
    let sql = 'SELECT * FROM expenses WHERE 1=1'
    const params: (string | number)[] = []

    if (year !== undefined) {
      sql += " AND strftime('%Y', date) = ?"
      params.push(String(year))
    }
    if (month !== undefined) {
      sql += " AND strftime('%m', date) = ?"
      params.push(String(month).padStart(2, '0'))
    }

    sql += ' ORDER BY date DESC, id DESC'

    return queryAll(sql, params)
  })

  // ── 获取所有有记录的年份 ──
  // 用于筛选下拉框：列出哪些年份有数据，按年份倒序
  ipcMain.handle('expense:years', () => {
    const rows = queryAll("SELECT DISTINCT strftime('%Y', date) as year FROM expenses ORDER BY year DESC")
    return rows.map(r => parseInt(r.year as string))
  })

  // ── 自定义分类管理 ──

  // 列出用户自定义的分类（按类型筛选：支出/收入）
  ipcMain.handle('category:list', (_event, type?: string) => {
    let sql = 'SELECT * FROM user_categories'
    const params: string[] = []
    if (type) {
      sql += ' WHERE type = ?'
      params.push(type)
    }
    sql += ' ORDER BY id ASC'
    return queryAll(sql, params)
  })

  // 新增用户自定义分类
  ipcMain.handle('category:add', (_event, record: { type: string; name: string; children: string[]; icon?: string }) => {
    // 子分类是数组，转成 JSON 字符串存入数据库
    const childrenJson = JSON.stringify(record.children)
    const result = runSql(
      'INSERT INTO user_categories (type, name, children, icon) VALUES (?, ?, ?, ?)',
      [record.type, record.name, childrenJson, record.icon || '']
    )
    return { id: result.lastInsertRowid }
  })

  // 修改已有自定义分类的名称、子分类或图标
  ipcMain.handle('category:update', (_event, record: { id: number; name: string; children: string[]; icon?: string }) => {
    const childrenJson = JSON.stringify(record.children)
    runSql(
      'UPDATE user_categories SET name = ?, children = ?, icon = ? WHERE id = ?',
      [record.name, childrenJson, record.icon || '', record.id]
    )
    return { success: true }
  })

  // 删除用户自定义分类
  ipcMain.handle('category:delete', (_event, id: number) => {
    runSql('DELETE FROM user_categories WHERE id = ?', [id])
    return { success: true }
  })
}

// ═══════════════════════════════════════════════
// Electron 应用生命周期
// ═══════════════════════════════════════════════

// Only set up Electron lifecycle when running in real Electron (not Node.js mode)
if (app) {
  // 应用初始化完成后：打开数据库 → 注册 IPC → 创建窗口
  app.whenReady().then(async () => {
    await initDatabase()
    setupIpcHandlers()
    createWindow()

    // Mac 特有：点 Dock 图标时如果没窗口就新建一个
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow()
      }
    })
  })

  // 所有窗口关闭时退出应用
  // Mac 除外——Mac 上关闭窗口不退出应用，是操作系统惯例
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit()
    }
  })
}