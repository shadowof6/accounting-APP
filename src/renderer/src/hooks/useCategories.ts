import { useState, useEffect, useCallback } from 'react'
import { expenseCategories, incomeCategories, parseUserCategories, Category } from '../data/categories'

/**
 * Loads and merges built-in categories with user-defined categories from the database.
 * User categories whose name matches a built-in category have their children merged in.
 */
export function useMergedCategories(type: 'expense' | 'income'): {
  categories: Category[]
  loading: boolean
  refresh: () => void
} {
  const builtIn = type === 'expense' ? expenseCategories : incomeCategories
  const [merged, setMerged] = useState<Category[]>(builtIn)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const userCats = await window.api.listCategories(type)
      const parsed = parseUserCategories(userCats, builtIn)
      setMerged(parsed)
    } catch {
      setMerged(builtIn)
    } finally {
      setLoading(false)
    }
  }, [type])

  useEffect(() => {
    load()
  }, [load])

  return { categories: merged, loading, refresh: load }
}