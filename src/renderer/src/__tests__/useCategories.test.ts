import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useMergedCategories } from '../hooks/useCategories'
import type { UserCategory } from '../../../../preload/index'

// ── Mock window.api ──
function mockApi(listCategories: (type?: string) => Promise<UserCategory[]>) {
  vi.stubGlobal('window', {
    api: { listCategories }
  })
}

beforeEach(() => {
  vi.unstubAllGlobals()
})

/** Wait for a condition by polling. Avoids @testing-library waitFor container issue. */
async function wait(ms: number = 100): Promise<void> {
  return new Promise(r => setTimeout(r, ms))
}

/** Poll until condition is true or timeout (3s) */
async function waitForCondition(fn: () => boolean, timeout = 3000): Promise<void> {
  const start = Date.now()
  while (!fn()) {
    if (Date.now() - start > timeout) throw new Error('waitForCondition timed out')
    await wait(10)
  }
}

// ══════════════════════════════════════════════════
// useMergedCategories
// ══════════════════════════════════════════════════
describe('useMergedCategories', () => {
  it('starts with built-in expense categories while loading', () => {
    mockApi(() => new Promise(() => {})) // never resolves

    const { result } = renderHook(() => useMergedCategories('expense'))

    expect(result.current.loading).toBe(true)
    expect(result.current.categories.length).toBeGreaterThan(0)
    expect(result.current.categories[0].name).toBe('餐饮饮食')
  })

  it('merges user categories (extension) into built-in after load', async () => {
    mockApi(() => Promise.resolve([
      { id: 1, type: 'expense', name: '餐饮饮食', children: '["夜宵","下午茶"]', icon: '', created_at: '' }
    ]))

    const { result } = renderHook(() => useMergedCategories('expense'))

    await waitForCondition(() => result.current.loading === false)

    const food = result.current.categories.find(c => c.name === '餐饮饮食')
    expect(food).toBeDefined()
    expect(food!.children).toContain('夜宵')
    expect(food!.children).toContain('下午茶')
  })

  it('adds standalone user category not in built-in list', async () => {
    mockApi(() => Promise.resolve([
      { id: 1, type: 'expense', name: '咖啡奶茶', children: '["拿铁","美式"]', icon: '☕', created_at: '' }
    ]))

    const { result } = renderHook(() => useMergedCategories('expense'))

    await waitForCondition(() => result.current.loading === false)

    const coffee = result.current.categories.find(c => c.name === '咖啡奶茶')
    expect(coffee).toBeDefined()
    expect(coffee!.children).toEqual(['拿铁', '美式'])
    expect(coffee!.icon).toBe('☕')
  })

  it('falls back to built-in categories when API fails', async () => {
    mockApi(() => Promise.reject(new Error('DB error')))

    const { result } = renderHook(() => useMergedCategories('expense'))

    await waitForCondition(() => result.current.loading === false)

    expect(result.current.categories).toHaveLength(10)
    expect(result.current.categories[0].name).toBe('餐饮饮食')
  })

  it('loads income categories with income built-in list', async () => {
    mockApi(() => Promise.resolve([
      { id: 1, type: 'income', name: '理财收益', children: '["基金分红"]', icon: '📊', created_at: '' }
    ]))

    const { result } = renderHook(() => useMergedCategories('income'))

    await waitForCondition(() => result.current.loading === false)

    expect(result.current.categories.length).toBeGreaterThanOrEqual(6)
    const salary = result.current.categories.find(c => c.name === '工资薪金')
    expect(salary).toBeDefined()
  })

  it('refresh reloads categories from API', async () => {
    let callCount = 0
    mockApi(() => {
      callCount++
      const name = callCount === 1 ? '咖啡' : '奶茶'
      return Promise.resolve([
        { id: 1, type: 'expense', name, children: '["热饮"]', icon: '☕', created_at: '' }
      ])
    })

    const { result } = renderHook(() => useMergedCategories('expense'))

    await waitForCondition(() => result.current.loading === false)
    expect(result.current.categories.find(c => c.name === '咖啡')).toBeDefined()

    // Trigger refresh
    act(() => { result.current.refresh() })

    await waitForCondition(() => {
      return result.current.categories.some(c => c.name === '奶茶')
    })
  })
})