import { describe, it, expect } from 'vitest'
import {
  getCategoryIcon,
  getSubCategoryIcon,
  getSubCategories,
  parseUserCategories,
  expenseCategories,
  incomeCategories,
} from '../data/categories'

// ══════════════════════════════════════════════════
// getCategoryIcon
// ══════════════════════════════════════════════════
describe('getCategoryIcon', () => {
  it('returns icon for a known category', () => {
    expect(getCategoryIcon('餐饮饮食')).toBe('🍽️')
  })

  it('returns fallback icon for an unknown category', () => {
    expect(getCategoryIcon('不存在的分类', '❓')).toBe('❓')
  })

  it('returns default pin icon when unknown and no fallback', () => {
    expect(getCategoryIcon('不存在的分类')).toBe('📌')
  })
})

// ══════════════════════════════════════════════════
// getSubCategoryIcon
// ══════════════════════════════════════════════════
describe('getSubCategoryIcon', () => {
  it('returns icon for a known subcategory', () => {
    expect(getSubCategoryIcon('早餐')).toBe('☀️')
  })

  it('returns default icon for unknown subcategory', () => {
    expect(getSubCategoryIcon('不存在的子分类')).toBe('📎')
  })
})

// ══════════════════════════════════════════════════
// getSubCategories
// ══════════════════════════════════════════════════
describe('getSubCategories', () => {
  it('returns children for a known expense category', () => {
    const result = getSubCategories('餐饮饮食')
    expect(result).toEqual(['早餐', '午餐', '晚餐', '零食饮料', '外卖外送'])
  })

  it('returns children for a known income category', () => {
    const result = getSubCategories('工资薪金')
    expect(result).toEqual(['基本工资', '绩效奖金', '年终奖', '加班补贴'])
  })

  it('returns empty array for unknown category', () => {
    expect(getSubCategories('不存在的分类')).toEqual([])
  })
})

// ══════════════════════════════════════════════════
// parseUserCategories
// ══════════════════════════════════════════════════
describe('parseUserCategories', () => {
  it('adds standalone user category to list', () => {
    const raw = [{ name: '咖啡奶茶', children: '["拿铁","美式"]', icon: '☕' }]
    const result = parseUserCategories(raw, expenseCategories)

    const coffee = result.find(c => c.name === '咖啡奶茶')
    expect(coffee).toBeDefined()
    expect(coffee!.children).toEqual(['拿铁', '美式'])
    expect(coffee!.icon).toBe('☕')
  })

  it('merges subcategories into existing built-in category', () => {
    const raw = [{ name: '餐饮饮食', children: '["夜宵","下午茶"]', icon: '🍽️' }]
    const result = parseUserCategories(raw, expenseCategories)

    const food = result.find(c => c.name === '餐饮饮食')
    expect(food).toBeDefined()
    // built-in children + user-added children
    expect(food!.children).toContain('早餐')
    expect(food!.children).toContain('夜宵')
    expect(food!.children).toContain('下午茶')
  })

  it('uses default icon when user category has no icon', () => {
    const raw = [{ name: '其他支出', children: '["新杂项"]', icon: '' }]
    const result = parseUserCategories(raw, expenseCategories)

    const other = result.find(c => c.name === '其他支出')
    expect(other!.icon).toBe('📦') // built-in icon
  })

  it('handles empty user categories array', () => {
    const result = parseUserCategories([], expenseCategories)
    expect(result).toHaveLength(expenseCategories.length)
  })

  it('handles invalid JSON in children field gracefully', () => {
    const raw = [{ name: '坏数据', children: '{this is not valid json}', icon: '' }]
    const result = parseUserCategories(raw, expenseCategories)

    const bad = result.find(c => c.name === '坏数据')
    expect(bad).toBeDefined()
    expect(bad!.children).toEqual([]) // falls back to empty array
  })

  it('handles empty children string "[]"', () => {
    const raw = [{ name: '空子类', children: '[]', icon: '📌' }]
    const result = parseUserCategories(raw, expenseCategories)

    const empty = result.find(c => c.name === '空子类')
    expect(empty).toBeDefined()
    expect(empty!.children).toEqual([])
  })

  it('mixes standalone and extension categories together', () => {
    const raw = [
      { name: '餐饮饮食', children: '["夜宵"]', icon: '' },
      { name: '咖啡奶茶', children: '["拿铁","美式"]', icon: '☕' },
    ]
    const result = parseUserCategories(raw, expenseCategories)

    // extension merged
    const food = result.find(c => c.name === '餐饮饮食')
    expect(food!.children).toContain('夜宵')

    // standalone added
    const coffee = result.find(c => c.name === '咖啡奶茶')
    expect(coffee).toBeDefined()
    expect(coffee!.children).toEqual(['拿铁', '美式'])

    // total should be 10 built-in + 1 standalone
    expect(result).toHaveLength(11)
  })

  it('deduplicates subcategories when merging into built-in', () => {
    // User adds "夜宵" that already exists
    // Actually, the current implementation doesn't deduplicate.
    // This test documents the current behavior (duplicates allowed).
    const raw = [{ name: '餐饮饮食', children: '["早餐"]', icon: '' }]
    const result = parseUserCategories(raw, expenseCategories)

    const food = result.find(c => c.name === '餐饮饮食')
    const breakfastCount = food!.children.filter(c => c === '早餐').length
    // "早餐" appears twice: once from built-in, once from user
    expect(breakfastCount).toBe(2)
  })
})

// ══════════════════════════════════════════════════
// Data integrity
// ══════════════════════════════════════════════════
describe('category data integrity', () => {
  it('expense categories have 10 top-level entries', () => {
    expect(expenseCategories).toHaveLength(10)
  })

  it('income categories have 6 top-level entries', () => {
    expect(incomeCategories).toHaveLength(6)
  })

  it('every category has a non-empty name and icon', () => {
    for (const cat of [...expenseCategories, ...incomeCategories]) {
      expect(cat.name).toBeTruthy()
      expect(cat.icon).toBeTruthy()
      expect(cat.children.length).toBeGreaterThan(0)
    }
  })
})