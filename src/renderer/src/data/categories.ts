export interface Category {
  name: string
  icon: string
  children: string[]
}

// ── Primary category icons ──
export const CATEGORY_ICONS: Record<string, string> = {
  // Expense
  '餐饮饮食': '🍽️',
  '交通出行': '🚗',
  '住房居住': '🏠',
  '购物消费': '🛒',
  '医疗健康': '💊',
  '教育学习': '📚',
  '休闲娱乐': '🎮',
  '人情往来': '🎁',
  '金融保险': '💰',
  '其他支出': '📦',
  // Income
  '工资薪金': '💼',
  '投资理财': '📈',
  '副业兼职': '💻',
  '红包礼金': '🧧',
  '报销退款': '📋',
  '其他收入': '📥',
}

// ── Secondary (subcategory) icons for built-in categories ──
export const SUBCATEGORY_ICONS: Record<string, string> = {
  // 餐饮饮食
  '早餐': '☀️', '午餐': '🌞', '晚餐': '🌙', '零食饮料': '🍿', '外卖外送': '🛵',
  // 交通出行
  '公交地铁': '🚌', '出租车/网约车': '🚕', '加油充电': '⛽', '停车过路费': '🅿️', '火车/飞机/长途': '✈️',
  // 住房居住
  '房租/房贷': '🏘️', '水电气暖': '🔌', '物业费': '🏢', '维修装修': '🔧', '日用品/家居': '🧹',
  // 购物消费
  '服装鞋帽': '👗', '数码电子': '📱', '美妆个护': '💄', '运动户外': '⚽', '其他购物': '🛍️',
  // 医疗健康
  '门诊挂号': '🏥', '药费': '💊', '住院/手术': '🚑', '体检': '🩺', '运动健身': '🏃',
  // 教育学习
  '学费/培训': '🎓', '书籍资料': '📖', '文具用品': '✏️', '考试报名': '📝',
  // 休闲娱乐
  '影视会员': '📺', '游戏充值': '🎮', '旅游出行': '🏖️', '聚会聚餐': '🎉', '宠物花销': '🐾',
  // 人情往来
  '红包礼金': '🧧', '孝敬长辈': '👴', '请客送礼': '🎁', '慈善捐款': '💝',
  // 金融保险
  '保险保费': '🛡️', '银行手续费': '🏦', '利息支出': '📉', '投资亏损': '📊',
  // 其他支出
  '快递邮政': '📦', '证件办理': '📄', '美容美发': '💇', '烟酒消费': '🚬', '其他杂项': '❓',
  // 工资薪金
  '基本工资': '💰', '绩效奖金': '🏆', '年终奖': '🎊', '加班补贴': '⏰',
  // 投资理财
  '股票基金收益': '📈', '银行利息': '🏦', '房租收入': '🏠', '分红': '💎',
  // 副业兼职
  '兼职收入': '💼', '自由职业': '🆓', '自媒体收益': '📹', '稿费': '✍️',
  // 红包礼金(收入)
  '收到红包': '🧧', '节日礼金': '🎉', '压岁钱': '👶',
  // 报销退款
  '报销款': '📋', '商品退款': '🔙', '押金退还': '💵',
  // 其他收入
  '其他收入': '📥',
}

/** Get icon for any primary category name (built-in or user-defined fallback) */
export function getCategoryIcon(name: string, fallback?: string): string {
  return CATEGORY_ICONS[name] || fallback || '📌'
}

/** 根据子分类名称（如"早餐"）找到对应的 emoji 图标，找不到则返回 📎 作为默认图标 */
export function getSubCategoryIcon(name: string): string {
  return SUBCATEGORY_ICONS[name] || '📎'
}

export const expenseCategories: Category[] = [
  {
    name: '餐饮饮食', icon: '🍽️',
    children: ['早餐', '午餐', '晚餐', '零食饮料', '外卖外送']
  },
  {
    name: '交通出行', icon: '🚗',
    children: ['公交地铁', '出租车/网约车', '加油充电', '停车过路费', '火车/飞机/长途']
  },
  {
    name: '住房居住', icon: '🏠',
    children: ['房租/房贷', '水电气暖', '物业费', '维修装修', '日用品/家居']
  },
  {
    name: '购物消费', icon: '🛒',
    children: ['服装鞋帽', '数码电子', '美妆个护', '运动户外', '其他购物']
  },
  {
    name: '医疗健康', icon: '💊',
    children: ['门诊挂号', '药费', '住院/手术', '体检', '运动健身']
  },
  {
    name: '教育学习', icon: '📚',
    children: ['学费/培训', '书籍资料', '文具用品', '考试报名']
  },
  {
    name: '休闲娱乐', icon: '🎮',
    children: ['影视会员', '游戏充值', '旅游出行', '聚会聚餐', '宠物花销']
  },
  {
    name: '人情往来', icon: '🎁',
    children: ['红包礼金', '孝敬长辈', '请客送礼', '慈善捐款']
  },
  {
    name: '金融保险', icon: '💰',
    children: ['保险保费', '银行手续费', '利息支出', '投资亏损']
  },
  {
    name: '其他支出', icon: '📦',
    children: ['快递邮政', '证件办理', '美容美发', '烟酒消费', '其他杂项']
  }
]

export const incomeCategories: Category[] = [
  {
    name: '工资薪金', icon: '💼',
    children: ['基本工资', '绩效奖金', '年终奖', '加班补贴']
  },
  {
    name: '投资理财', icon: '📈',
    children: ['股票基金收益', '银行利息', '房租收入', '分红']
  },
  {
    name: '副业兼职', icon: '💻',
    children: ['兼职收入', '自由职业', '自媒体收益', '稿费']
  },
  {
    name: '红包礼金', icon: '🧧',
    children: ['收到红包', '节日礼金', '压岁钱']
  },
  {
    name: '报销退款', icon: '📋',
    children: ['报销款', '商品退款', '押金退还']
  },
  {
    name: '其他收入', icon: '📥',
    children: ['其他收入']
  }
]

export function getSubCategories(category1: string, allCategories?: Category[]): string[] {
  const cats = allCategories || [...expenseCategories, ...incomeCategories]
  const cat = cats.find(c => c.name === category1)
  return cat ? cat.children : []
}

/**
 * Parse user categories from DB, merging subcategories into built-in categories
 * when the name matches, and adding standalone user categories otherwise.
 *
 * User categories stored as: { id, type, name, children: JSON string, icon }
 */
export function parseUserCategories(
  raw: Array<{ name: string; children: string; icon?: string }>,
  builtIn: Category[]
): Category[] {
  const builtInNames = new Set(builtIn.map(c => c.name))
  const merged = builtIn.map(c => ({ ...c, children: [...c.children] })) // shallow copy
  const standalone: Category[] = []

  for (const uc of raw) {
    let children: string[] = []
    try {
      children = JSON.parse(uc.children) as string[]
    } catch {
      children = []
    }
    const icon = uc.icon || CATEGORY_ICONS[uc.name] || '📌'

    if (builtInNames.has(uc.name)) {
      // Extension: merge children into the matching built-in category
      const target = merged.find(c => c.name === uc.name)
      if (target) {
        target.children.push(...children)
      }
    } else {
      standalone.push({ name: uc.name, icon, children })
    }
  }

  return [...merged, ...standalone]
}

/** 用户创建自定义分类时可选的 emoji 图标列表，按常用类别排序（餐饮→出行→购物→...） */
export const ICON_OPTIONS = [
  '🍽️', '🚗', '🏠', '🛒', '💊', '📚', '🎮', '🎁', '💰', '📦',
  '💼', '📈', '💻', '🧧', '📋', '📥', '🐾', '🏃', '🎓', '✈️',
  '📱', '👗', '🎉', '🏥', '☕', '🌱', '🎵', '🧸', '📷', '🔧',
]