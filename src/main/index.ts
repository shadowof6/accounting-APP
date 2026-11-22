import { app, BrowserWindow, ipcMain, shell } from 'electron'
import { join } from 'path'
import { initDatabase, queryAll, runSql } from './database'

const isDev = !app.isPackaged

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 750,
    minWidth: 900,
    minHeight: 600,
    show: false,
    title: '个人记账',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (isDev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// Database IPC handlers
function setupIpcHandlers(): void {
  // Add expense
  ipcMain.handle('expense:add', (_event, record) => {
    const result = runSql(
      'INSERT INTO expenses (amount, category1, category2, note, date, type) VALUES (?, ?, ?, ?, ?, ?)',
      [record.amount, record.category1, record.category2, record.note || '', record.date, record.type || 'expense']
    )
    return { id: result.lastInsertRowid }
  })

  // Update expense
  ipcMain.handle('expense:update', (_event, record) => {
    runSql(
      'UPDATE expenses SET amount = ?, category1 = ?, category2 = ?, note = ?, date = ?, type = ? WHERE id = ?',
      [record.amount, record.category1, record.category2, record.note || '', record.date, record.type || 'expense', record.id]
    )
    return { success: true }
  })

  // Delete expense
  ipcMain.handle('expense:delete', (_event, id: number) => {
    runSql('DELETE FROM expenses WHERE id = ?', [id])
    return { success: true }
  })

  // List expenses (with optional filters)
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

  // Statistics by category for a given month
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

  // Statistics by subcategory for a given month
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

  // Export CSV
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

  // Get available years for filter dropdown
  ipcMain.handle('expense:years', () => {
    const rows = queryAll("SELECT DISTINCT strftime('%Y', date) as year FROM expenses ORDER BY year DESC")
    return rows.map(r => parseInt(r.year as string))
  })

  // ── Category management ──

  // List user-defined categories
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

  // Add user-defined category
  ipcMain.handle('category:add', (_event, record: { type: string; name: string; children: string[]; icon?: string }) => {
    const childrenJson = JSON.stringify(record.children)
    const result = runSql(
      'INSERT INTO user_categories (type, name, children, icon) VALUES (?, ?, ?, ?)',
      [record.type, record.name, childrenJson, record.icon || '']
    )
    return { id: result.lastInsertRowid }
  })

  // Update user-defined category
  ipcMain.handle('category:update', (_event, record: { id: number; name: string; children: string[]; icon?: string }) => {
    const childrenJson = JSON.stringify(record.children)
    runSql(
      'UPDATE user_categories SET name = ?, children = ?, icon = ? WHERE id = ?',
      [record.name, childrenJson, record.icon || '', record.id]
    )
    return { success: true }
  })

  // Delete user-defined category
  ipcMain.handle('category:delete', (_event, id: number) => {
    runSql('DELETE FROM user_categories WHERE id = ?', [id])
    return { success: true }
  })
}

app.whenReady().then(async () => {
  await initDatabase()
  setupIpcHandlers()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})