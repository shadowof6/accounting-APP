/**
 * 个人记账 — SQLite 数据库管理
 *
 * 使用 sql.js（纯 JavaScript 版 SQLite，编译成 WebAssembly），
 * 不需要安装任何数据库软件，数据全部存在本地文件。
 *
 * 数据文件位置：
 *   Windows: %APPDATA%/personal-accounting/expenses.db
 *   macOS:   ~/Library/Application Support/personal-accounting/expenses.db
 *
 * 核心职责：
 * 1. 初始化数据库文件，创建表结构
 * 2. 提供查询（queryAll）和写入（runSql）两个工具函数
 * 3. 每次写入后自动把内存中的数据持久化到文件
 */
import initSqlJs, { Database as SqlJsDatabase, SqlJsStatic } from 'sql.js'
import { app } from 'electron'
import { join } from 'path'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'

let db: SqlJsDatabase
let dbPath: string

/**
 * 初始化 SQLite 数据库
 *
 * 流程：
 * 1. 加载 sql.js 的 WebAssembly 文件（WASM 是浏览器里跑原生代码的技术）
 * 2. 如果数据库文件已存在 → 读取它
 * 3. 如果不存在 → 创建一个空的数据库
 * 4. 创建表结构（不存在时才建）
 * 5. 执行结构迁移（旧版本升级到新版本时自动加列）
 * 6. 建立索引加速查询
 */
export async function initDatabase(): Promise<void> {
  // 数据库文件保存在系统用户数据目录下，不同用户互不影响
  dbPath = join(app.getPath('userData'), 'expenses.db')

  // sql.js 需要一个 .wasm 文件来运行。开发时从 node_modules 加载，
  // 打包后从 asar 解压目录加载（asar 是 Electron 的打包格式）
  const SQL: SqlJsStatic = await initSqlJs({
    locateFile: (file: string) => {
      if (app.isPackaged) {
        return join(process.resourcesPath, 'app.asar.unpacked', 'node_modules', 'sql.js', 'dist', file)
      }
      return join(__dirname, '..', '..', 'node_modules', 'sql.js', 'dist', file)
    }
  })

  // 确保数据库文件所在目录存在
  const dir = join(app.getPath('userData'))
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
  }

  // 加载已有数据库 或 创建新数据库
  if (existsSync(dbPath)) {
    const fileBuffer = readFileSync(dbPath)
    db = new SQL.Database(fileBuffer)
  } else {
    db = new SQL.Database()
  }

  // DELETE 模式确保每次写入后立即同步到磁盘，不会因崩溃丢失数据
  db.run('PRAGMA journal_mode=DELETE')

  // ── 表结构 ──
  // expenses 表：存储所有支出和收入记录
  // type 字段区分 'expense'（支出）和 'income'（收入）
  db.run(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount REAL NOT NULL,
      category1 TEXT NOT NULL,
      category2 TEXT NOT NULL,
      note TEXT DEFAULT '',
      date TEXT NOT NULL,
      type TEXT DEFAULT 'expense',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    )
  `)

  // ── 数据库迁移：给旧版本数据库添加新字段 ──
  // ALTER TABLE ADD COLUMN 在列已存在时会报错，用 try-catch 捕获并忽略

  // 旧版本没有 type 字段，新版本加入以支持收入和支出分开记录
  try {
    db.run("ALTER TABLE expenses ADD COLUMN type TEXT DEFAULT 'expense'")
  } catch {
    // 列已存在，无需重复添加
  }

  // 旧版本 user_categories 没有 icon 字段，新版本加入以支持自定义图标
  try {
    db.run("ALTER TABLE user_categories ADD COLUMN icon TEXT DEFAULT ''")
  } catch {
    // 列已存在，无需重复添加
  }

  // user_categories 表：存储用户自定义的分类
  // children 字段是 JSON 字符串（例如 '["夜宵","下午茶"]'），因为 SQLite 不支持数组
  db.run(`
    CREATE TABLE IF NOT EXISTS user_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      name TEXT NOT NULL,
      children TEXT NOT NULL,
      icon TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    )
  `)

  // ── 索引：加速按日期和分类的查询 ──
  db.run('CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date)')
  db.run('CREATE INDEX IF NOT EXISTS idx_expenses_category1 ON expenses(category1)')
  db.run('CREATE INDEX IF NOT EXISTS idx_user_categories_type ON user_categories(type)')

  // 立即将初始状态写入磁盘
  persistDb()
}

/**
 * 获取数据库实例
 * 调用前必须确保 initDatabase 已执行完成，否则抛出错误
 */
export function getDb(): SqlJsDatabase {
  if (!db) {
    throw new Error('数据库还没初始化，请先调用 initDatabase()')
  }
  return db
}

/**
 * 将内存中的数据库变更写入磁盘文件
 * sql.js 的操作都在内存中，只有调用 export() 才会生成文件
 */
export function persistDb(): void {
  const data = db.export()
  writeFileSync(dbPath, Buffer.from(data))
}

/**
 * 执行查询并返回结果
 *
 * @param sql   — SQL 查询语句
 * @param params — 查询参数（用于 ? 占位符，防止 SQL 注入）
 * @returns      所有匹配的行，每行是一个对象（列名 → 值）
 *
 * 所有查询都通过这个函数，使用参数化查询（？占位符），
 * 而不是拼接字符串。这是防止 SQL 注入的标准做法。
 */
export function queryAll(sql: string, params: (string | number)[] = []): Record<string, unknown>[] {
  const stmt = db.prepare(sql)
  if (params.length > 0) stmt.bind(params)
  const results: Record<string, unknown>[] = []
  while (stmt.step()) {
    results.push(stmt.getAsObject())
  }
  stmt.free()
  return results
}

/**
 * 执行写入操作（INSERT / UPDATE / DELETE）
 *
 * @returns changes — 影响了多少行
 * @returns lastInsertRowid — 新插入行的 ID（用于 INSERT）
 *
 * 写入后自动调用 persistDb() 把数据持久化到文件
 */
export function runSql(sql: string, params: (string | number)[] = []): { changes: number; lastInsertRowid: number } {
  db.run(sql, params)
  // 查询最后插入行的 ID
  const result = queryAll('SELECT last_insert_rowid() as id', [])
  const lastInsertRowid = result.length > 0 ? (result[0].id as number) : 0

  // 查询影响的行数
  const changesResult = queryAll('SELECT changes() as count', [])
  const changes = changesResult.length > 0 ? (changesResult[0].count as number) : 0

  persistDb()
  return { changes, lastInsertRowid }
}