import initSqlJs, { Database as SqlJsDatabase, SqlJsStatic } from 'sql.js'
import { app } from 'electron'
import { join } from 'path'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'

let db: SqlJsDatabase
let dbPath: string

export async function initDatabase(): Promise<void> {
  dbPath = join(app.getPath('userData'), 'expenses.db')

  const SQL: SqlJsStatic = await initSqlJs({
    locateFile: (file: string) => {
      // In production (packaged app), WASM is unpacked from asar
      if (app.isPackaged) {
        return join(process.resourcesPath, 'app.asar.unpacked', 'node_modules', 'sql.js', 'dist', file)
      }
      // In development, locate via node_modules
      return join(__dirname, '..', '..', 'node_modules', 'sql.js', 'dist', file)
    }
  })

  // Ensure directory exists
  const dir = join(app.getPath('userData'))
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
  }

  if (existsSync(dbPath)) {
    const fileBuffer = readFileSync(dbPath)
    db = new SQL.Database(fileBuffer)
  } else {
    db = new SQL.Database()
  }

  // Enable WAL-like safety — persist after every write
  db.run('PRAGMA journal_mode=DELETE')

  // Create tables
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

  // Migrate: add type column if upgrading from older schema
  try {
    db.run("ALTER TABLE expenses ADD COLUMN type TEXT DEFAULT 'expense'")
  } catch {
    // Column already exists
  }

  // Migrate: add icon column to user_categories
  try {
    db.run("ALTER TABLE user_categories ADD COLUMN icon TEXT DEFAULT ''")
  } catch {
    // Column already exists
  }

  // User-defined categories table
  db.run(`
    CREATE TABLE IF NOT EXISTS user_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      name TEXT NOT NULL,
      children TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    )
  `)

  // Create indexes
  db.run('CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date)')
  db.run('CREATE INDEX IF NOT EXISTS idx_expenses_category1 ON expenses(category1)')
  db.run('CREATE INDEX IF NOT EXISTS idx_user_categories_type ON user_categories(type)')

  // Persist initial state
  persistDb()
}

export function getDb(): SqlJsDatabase {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.')
  }
  return db
}

export function persistDb(): void {
  const data = db.export()
  writeFileSync(dbPath, Buffer.from(data))
}

// Helper: run a query and return all rows as objects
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

// Helper: run a mutation and return { changes, lastInsertRowid }
export function runSql(sql: string, params: (string | number)[] = []): { changes: number; lastInsertRowid: number } {
  db.run(sql, params)
  // Get lastInsertRowid
  const result = queryAll('SELECT last_insert_rowid() as id', [])
  const lastInsertRowid = result.length > 0 ? (result[0].id as number) : 0

  // Get changes
  const changesResult = queryAll('SELECT changes() as count', [])
  const changes = changesResult.length > 0 ? (changesResult[0].count as number) : 0

  persistDb()
  return { changes, lastInsertRowid }
}