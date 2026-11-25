import { useState, useEffect, useCallback } from 'react'
import { expenseCategories, incomeCategories, parseUserCategories, Category } from '../data/categories'

/**
 * 加载并合并分类数据的 React Hook
 *
 * 把内置分类（写死在代码里的 10 大类支出 / 6 大类收入）
 * 和用户自定义的分类（存在数据库 user_categories 表中的）合并到一起。
 *
 * 合并规则：
 * - 用户分类的名字如果和内置分类相同 → 把子分类追加到内置分类下（扩展）
 * - 用户分类的名字如果是全新的 → 作为一个独立的新分类加入列表末尾
 *
 * @param type — 'expense' 查支出分类，'income' 查收入分类
 * @returns categories — 合并后的分类列表
 * @returns loading    — 是否正在从数据库加载
 * @returns refresh    — 手动重新加载的函数
 */
export function useMergedCategories(type: 'expense' | 'income'): {
  categories: Category[]
  loading: boolean
  refresh: () => void
} {
  const builtIn = type === 'expense' ? expenseCategories : incomeCategories
  // 初始值用内置分类，保证页面不会白屏等待
  const [merged, setMerged] = useState<Category[]>(builtIn)
  const [loading, setLoading] = useState(true)

  // 从数据库拉取用户自定义分类，合并到内置分类中
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const userCats = await window.api.listCategories(type)
      const parsed = parseUserCategories(userCats, builtIn)
      setMerged(parsed)
    } catch {
      // 数据库加载失败时保留内置分类，不中断用户操作
      setMerged(builtIn)
    } finally {
      setLoading(false)
    }
  }, [type])

  // 组件挂载或 type 变化时自动加载一次
  useEffect(() => {
    load()
  }, [load])

  return { categories: merged, loading, refresh: load }
}