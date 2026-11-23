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

type PageKey = 'add-expense' | 'add-income' | 'list' | 'stats' | 'categories' | 'snake'

const pageTitles: Record<PageKey, string> = {
  'add-expense': '记支出 - 记录每一笔花销',
  'add-income': '记收入 - 记录每一笔进账',
  'list': '收支明细',
  'stats': '分类统计',
  'categories': '分类管理',
  'snake': '🐍 贪吃蛇 - 休息一下'
}

function App(): JSX.Element {
  const [currentPage, setCurrentPage] = useState<PageKey>('add-expense')
  const {
    token: { colorBgContainer, borderRadiusLG }
  } = theme.useToken()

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
      <Sider
        breakpoint="lg"
        collapsedWidth="0"
        style={{ background: colorBgContainer }}
      >
        <div
          style={{
            height: 48,
            margin: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontSize: 18,
            color: '#1677ff'
          }}
        >
          💰 个人记账
        </div>
        <Menu
          mode="inline"
          selectedKeys={[currentPage]}
          onClick={({ key }) => setCurrentPage(key as PageKey)}
          items={[
            {
              key: 'add-expense',
              icon: <PlusCircleOutlined />,
              label: '记支出'
            },
            {
              key: 'add-income',
              icon: <DollarCircleOutlined />,
              label: '记收入'
            },
            {
              type: 'divider'
            },
            {
              key: 'categories',
              icon: <SettingOutlined />,
              label: '分类管理'
            },
            {
              key: 'list',
              icon: <UnorderedListOutlined />,
              label: '收支明细'
            },
            {
              key: 'stats',
              icon: <PieChartOutlined />,
              label: '分类统计'
            },
            {
              type: 'divider'
            },
            {
              key: 'snake',
              icon: <span>🐍</span>,
              label: '贪吃蛇'
            }
          ]}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            padding: '0 24px',
            background: colorBgContainer,
            fontSize: 16,
            fontWeight: 600
          }}
        >
          {pageTitles[currentPage]}
        </Header>
        <Content style={{ margin: 24 }}>
          <div
            style={{
              padding: 24,
              minHeight: 360,
              background: colorBgContainer,
              borderRadius: borderRadiusLG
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