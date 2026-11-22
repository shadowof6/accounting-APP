import { contextBridge, ipcRenderer } from 'electron'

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

export interface StatItem {
  category1: string
  total: number
}

export interface StatDetailItem {
  category1: string
  category2: string
  total: number
}

export interface UserCategory {
  id: number
  type: string
  name: string
  children: string  // JSON string
  icon: string
  created_at: string
}

const api = {
  addExpense: (expense: ExpenseRecord): Promise<{ id: number }> =>
    ipcRenderer.invoke('expense:add', expense),

  updateExpense: (expense: ExpenseRecord): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('expense:update', expense),

  deleteExpense: (id: number): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('expense:delete', id),

  listExpenses: (filters?: { year?: number; month?: number; keyword?: string; type?: string }): Promise<ExpenseRecord[]> =>
    ipcRenderer.invoke('expense:list', filters),

  getStats: (year: number, month?: number, type?: string): Promise<StatItem[]> =>
    ipcRenderer.invoke('expense:stats', year, month, type),

  getStatsDetail: (year: number, month?: number, type?: string): Promise<StatDetailItem[]> =>
    ipcRenderer.invoke('expense:statsDetail', year, month, type),

  exportCsv: (year?: number, month?: number): Promise<ExpenseRecord[]> =>
    ipcRenderer.invoke('expense:exportCsv', year, month),

  getYears: (): Promise<number[]> =>
    ipcRenderer.invoke('expense:years'),

  listCategories: (type?: string): Promise<UserCategory[]> =>
    ipcRenderer.invoke('category:list', type),

  addCategory: (record: { type: string; name: string; children: string[]; icon?: string }): Promise<{ id: number }> =>
    ipcRenderer.invoke('category:add', record),

  updateCategory: (record: { id: number; name: string; children: string[]; icon?: string }): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('category:update', record),

  deleteCategory: (id: number): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('category:delete', id),
}

contextBridge.exposeInMainWorld('api', api)

export type ElectronApi = typeof api