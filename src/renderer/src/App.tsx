/**
 * 个人记账 — 应用根组件
 *
 * 用 Ant Design 的 Layout 组件搭建整体框架：
 * - 左侧边栏（Sider）：导航菜单，切换不同页面
 * - 顶部（Header）：显示当前页面的标题
 * - 中间（Content）：渲染当前选中的页面内容
 *
 * 页面切换通过 useState 记住 currentPage 实现，
 * 不涉及路由库——点击菜单项 → 更新 currentPage → renderPage() 渲染对应组件。
 */
import { useState } from 'react'
import { Layout, Menu, theme } from 'antd'
import {
  PlusCircleOutlined,
  DollarCircleOutlined,
  UnorderedListOutlined,
  PieChartOutlined,
  SettingOutlined
} from '@ant-design/icons'
import AddExpense from './pages/AddExpense'
import AddIncome from './pages/AddIncome'
import ExpenseList from './pages/ExpenseList'
import Statistics from './pages/Statistics'
import CategoryManager from './pages/CategoryManager'
import SnakeGame from './pages/SnakeGame'

const { Header, Sider, Content } = Layout

/** 页面标识符 — 每个值对应一个侧边栏菜单项 */
type PageKey = 'add-expense' | 'add-income' | 'list' | 'stats' | 'categories' | 'snake'

/** 页面标题 — 显示在顶部 Header 中 */
const pageTitles: Record<PageKey, string> = {
  'add-expense': '记支出 - 记录每一笔花销',
  'add-income': '记收入 - 记录每一笔进账',
  'list': '收支明细',
  'stats': '分类统计',
  'categories': '分类管理',
  'snake': '🐍 贪吃蛇 - 休息一下'
}

function App(): JSX.Element {
  // currentPage 记录用户当前选中的页面，初始值 = 记支出
  const [currentPage, setCurrentPage] = useState<PageKey>('add-expense')
  // 从 Ant Design 主题中取颜色和圆角值，保持界面风格统一
  const {
    token: { colorBgContainer, borderRadiusLG }
  } = theme.useToken()

  /** 根据 currentPage 渲染对应的页面组件 */
  const renderPage = (): JSX.Element => {
    switch (currentPage) {
      case 'add-expense':
        return <AddExpense />
      case 'add-income':
        return <AddIncome />
      case 'list':
        return <ExpenseList />
      case 'stats':
        return <Statistics />
      case 'categories':
        return <CategoryManager />
      case 'snake':
        return <SnakeGame />
      default:
        return <AddExpense />
    }
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {/* ── 左侧导航栏 ── */}
      <Sider
        breakpoint="lg"
        collapsedWidth="0"
        style={{ background: colorBgContainer }}
      >
        {/* Logo / 应用名 */}
        <div
          style={{
            height: 48, margin: 16,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 700, fontSize: 18, color: '#1677ff'
          }}
        >
          💰 个人记账
        </div>

        {/* 导航菜单 — 点击切换页面 */}
        <Menu
          mode="inline"
          selectedKeys={[currentPage]}
          onClick={({ key }) => setCurrentPage(key as PageKey)}
          items={[
            { key: 'add-expense', icon: <PlusCircleOutlined />, label: '记支出' },
            { key: 'add-income', icon: <DollarCircleOutlined />, label: '记收入' },
            { type: 'divider' },
            { key: 'categories', icon: <SettingOutlined />, label: '分类管理' },
            { key: 'list', icon: <UnorderedListOutlined />, label: '收支明细' },
            { key: 'stats', icon: <PieChartOutlined />, label: '分类统计' },
            { type: 'divider' },
            { key: 'snake', icon: <span>🐍</span>, label: '贪吃蛇' }
          ]}
        />
      </Sider>

      <Layout>
        {/* ── 顶部标题栏 ── */}
        <Header
          style={{
            padding: '0 24px', background: colorBgContainer,
            fontSize: 16, fontWeight: 600
          }}
        >
          {pageTitles[currentPage]}
        </Header>

        {/* ── 主要内容区域 ── */}
        <Content style={{ margin: 24 }}>
          <div
            style={{
              padding: 24, minHeight: 360,
              background: colorBgContainer, borderRadius: borderRadiusLG
            }}
          >
            {renderPage()}
          </div>
        </Content>
      </Layout>
    </Layout>
  )
}

export default App