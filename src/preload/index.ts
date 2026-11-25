/**
 * 个人记账 — 预加载脚本（Preload Script）
 *
 * 预加载脚本是 Electron 的安全机制核心：
 * - 它在渲染进程（网页）加载之前运行
 * - 通过 contextBridge 把主进程的 API 安全地暴露给网页
 * - 网页只能调用这里列出的方法，不能直接访问 Node.js 或文件系统
 *
 * 每个 methodName 对应主进程的一个 IPC handler。
 * 例如：网页调用 window.api.addExpense(data)
 *   → preload 转发 → ipcRenderer.invoke('expense:add', data)
 *   → 主进程 setupIpcHandlers 处理 → 写数据库 → 返回结果
 */

import { contextBridge, ipcRenderer } from 'electron'

/** 一条支出/收入记录 */
export interface ExpenseRecord {
  id?: number
  amount: number
  category1: string
  category2: string
  note: string
  date: string
  type?: string
  created_at?: string
}

/** 一级分类统计项（饼图用） */
export interface StatItem {
  category1: string
  total: number
}

/** 二级分类明细统计项（明细表格用） */
export interface StatDetailItem {
  category1: string
  category2: string
  total: number
}

/** 用户自定义分类（数据库存储格式，children 是 JSON 字符串） */
export interface UserCategory {
  id: number
  type: string         // 'expense' = 支出分类, 'income' = 收入分类
  name: string
  children: string      // JSON 字符串，例如 '["子类1","子类2"]'
  icon: string
  created_at: string
}

/**
 * 暴露给渲染进程的 API 对象
 * 网页中通过 window.api.xxx() 调用这些方法
 */
const api = {
  // ── 收支记录操作 ──

  /** 新增一条支出或收入 */
  addExpense: (expense: ExpenseRecord): Promise<{ id: number }> =>
    ipcRenderer.invoke('expense:add', expense),

  /** 编辑已有记录 */
  updateExpense: (expense: ExpenseRecord): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('expense:update', expense),

  /** 删除一条记录 */
  deleteExpense: (id: number): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('expense:delete', id),

  /** 查询记录列表，支持按年/月/关键词/类型筛选 */
  listExpenses: (filters?: { year?: number; month?: number; keyword?: string; type?: string }): Promise<ExpenseRecord[]> =>
    ipcRenderer.invoke('expense:list', filters),

  /** 按一级分类统计金额（饼图、柱状图数据源） */
  getStats: (year: number, month?: number, type?: string): Promise<StatItem[]> =>
    ipcRenderer.invoke('expense:stats', year, month, type),

  /** 按二级分类统计金额（明细表格数据源） */
  getStatsDetail: (year: number, month?: number, type?: string): Promise<StatDetailItem[]> =>
    ipcRenderer.invoke('expense:statsDetail', year, month, type),

  /** 导出全部/筛选后的记录为 CSV 下载 */
  exportCsv: (year?: number, month?: number): Promise<ExpenseRecord[]> =>
    ipcRenderer.invoke('expense:exportCsv', year, month),

  /** 获取有数据的所有年份（用于年份筛选下拉框） */
  getYears: (): Promise<number[]> =>
    ipcRenderer.invoke('expense:years'),

  // ── 自定义分类管理 ──

  /** 列出用户自定义的分类 */
  listCategories: (type?: string): Promise<UserCategory[]> =>
    ipcRenderer.invoke('category:list', type),

  /** 新建自定义分类 */
  addCategory: (record: { type: string; name: string; children: string[]; icon?: string }): Promise<{ id: number }> =>
    ipcRenderer.invoke('category:add', record),

  /** 修改自定义分类 */
  updateCategory: (record: { id: number; name: string; children: string[]; icon?: string }): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('category:update', record),

  /** 删除自定义分类 */
  deleteCategory: (id: number): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('category:delete', id),
}

// contextBridge 是 Electron 的安全 API，把 api 对象安全暴露到网页的 window.api
contextBridge.exposeInMainWorld('api', api)

/** 给 TypeScript 提供 window.api 的类型提示 */
export type ElectronApi = typeof api