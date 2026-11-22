export {}

declare global {
  interface Window {
    api: {
      addExpense: (record: {
        amount: number
        category1: string
        category2: string
        note: string
        date: string
        type?: string
      }) => Promise<{ id: number }>

      updateExpense: (record: {
        id: number
        amount: number
        category1: string
        category2: string
        note: string
        date: string
        type?: string
      }) => Promise<{ success: boolean }>

      deleteExpense: (id: number) => Promise<{ success: boolean }>

      listExpenses: (filters?: {
        year?: number
        month?: number
        keyword?: string
        type?: string
      }) => Promise<Array<{
        id: number
        amount: number
        category1: string
        category2: string
        note: string
        date: string
        type: string
        created_at: string
      }>>

      getStats: (year: number, month?: number, type?: string) => Promise<Array<{
        category1: string
        total: number
      }>>

      getStatsDetail: (year: number, month?: number, type?: string) => Promise<Array<{
        category1: string
        category2: string
        total: number
      }>>

      exportCsv: (year?: number, month?: number) => Promise<Array<{
        id: number
        amount: number
        category1: string
        category2: string
        note: string
        date: string
        type: string
        created_at: string
      }>>

      getYears: () => Promise<number[]>

      listCategories: (type?: string) => Promise<Array<{
        id: number
        type: string
        name: string
        children: string
        icon: string
        created_at: string
      }>>

      addCategory: (record: { type: string; name: string; children: string[]; icon?: string }) => Promise<{ id: number }>

      updateCategory: (record: { id: number; name: string; children: string[]; icon?: string }) => Promise<{ success: boolean }>

      deleteCategory: (id: number) => Promise<{ success: boolean }>
    }
  }
}