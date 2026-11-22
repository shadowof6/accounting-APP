export interface Category {
  name: string
  children: string[]
}

export const expenseCategories: Category[] = [
  {
    name: '餐饮饮食',
    children: ['早餐', '午餐', '晚餐', '零食饮料', '外卖外送']
  },
  {
    name: '交通出行',
    children: ['公交地铁', '出租车/网约车', '加油充电', '停车过路费', '火车/飞机/长途']
  },
  {
    name: '住房居住',
    children: ['房租/房贷', '水电气暖', '物业费', '维修装修', '日用品/家居']
  },
  {
    name: '购物消费',
    children: ['服装鞋帽', '数码电子', '美妆个护', '运动户外', '其他购物']
  },
  {
    name: '医疗健康',
    children: ['门诊挂号', '药费', '住院/手术', '体检', '运动健身']
  },
  {
    name: '教育学习',
    children: ['学费/培训', '书籍资料', '文具用品', '考试报名']
  },
  {
    name: '休闲娱乐',
    children: ['影视会员', '游戏充值', '旅游出行', '聚会聚餐', '宠物花销']
  },
  {
    name: '人情往来',
    children: ['红包礼金', '孝敬长辈', '请客送礼', '慈善捐款']
  },
  {
    name: '金融保险',
    children: ['保险保费', '银行手续费', '利息支出', '投资亏损']
  },
  {
    name: '其他支出',
    children: ['快递邮政', '证件办理', '美容美发', '烟酒消费', '其他杂项']
  }
]

export const incomeCategories: Category[] = [
  {
    name: '工资薪金',
    children: ['基本工资', '绩效奖金', '年终奖', '加班补贴']
  },
  {
    name: '投资理财',
    children: ['股票基金收益', '银行利息', '房租收入', '分红']
  },
  {
    name: '副业兼职',
    children: ['兼职收入', '自由职业', '自媒体收益', '稿费']
  },
  {
    name: '红包礼金',
    children: ['收到红包', '节日礼金', '压岁钱']
  },
  {
    name: '报销退款',
    children: ['报销款', '商品退款', '押金退还']
  },
  {
    name: '其他收入',
    children: ['其他收入']
  }
]

export function getSubCategories(category1: string): string[] {
  const cat = [...expenseCategories, ...incomeCategories].find(c => c.name === category1)
  return cat ? cat.children : []
}