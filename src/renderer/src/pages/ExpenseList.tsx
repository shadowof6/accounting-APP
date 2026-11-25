/**
 * 收支明细页面 — 查看、筛选、编辑、删除、导出所有收支记录
 *
 * 核心功能：
 * - 列表展示：按日期倒序显示所有记录，分页 20 条/页
 * - 筛选：年份、月份、类型（支出/收入）、关键词搜索备注
 * - 编辑：弹窗修改金额、分类、日期、备注
 * - 删除：确认后删除记录
 * - 导出：将当前筛选结果导出为 CSV 文件下载
 *
 * 数据流：页面挂载 → fetchExpenses() → IPC 请求主进程 → 数据库查询 → 返回列表
 */
import { useState, useEffect, useCallback } from 'react'
import {
  Table, Select, Input, Button, Space, Popconfirm,
  Modal, Form, InputNumber, DatePicker, message, Card, Row, Col, Tag
} from 'antd'
import {
  SearchOutlined, EditOutlined, DeleteOutlined,
  ExportOutlined, ReloadOutlined
} from '@ant-design/icons'
import dayjs, { Dayjs } from 'dayjs'
import type { ColumnsType } from 'antd/es/table'
import { expenseCategories, incomeCategories, getSubCategories, parseUserCategories, Category, getCategoryIcon, getSubCategoryIcon } from '../data/categories'

/** 数据库中一条收支记录 */
interface ExpenseRecord {
  id: number
  amount: number
  category1: string
  category2: string
  note: string
  date: string
  type: string        // 'expense' | 'income'
  created_at: string
}

/** 一级分类对应的标签颜色 — 用来给每条记录的可视化分类标签着色 */
const categoryColors: Record<string, string> = {
  '餐饮饮食': 'orange', '交通出行': 'blue', '住房居住': 'volcano',
  '购物消费': 'magenta', '医疗健康': 'green', '教育学习': 'cyan',
  '休闲娱乐': 'purple', '人情往来': 'red', '金融保险': 'gold',
  '其他支出': 'default',
  '工资薪金': 'green', '投资理财': 'gold', '副业兼职': 'cyan',
  '红包礼金': 'red', '报销退款': 'blue', '其他收入': 'default'
}

function ExpenseList(): JSX.Element {
  // ── 列表数据状态 ──
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([])
  const [years, setYears] = useState<number[]>([])
  const [loading, setLoading] = useState(false)

  // ── 筛选条件 ──
  const [selectedYear, setSelectedYear] = useState<number | undefined>(dayjs().year())
  const [selectedMonth, setSelectedMonth] = useState<number | undefined>(undefined)
  const [keyword, setKeyword] = useState('')
  const [typeFilter, setTypeFilter] = useState<string | undefined>(undefined)

  // ── 编辑弹窗状态 ──
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState<ExpenseRecord | null>(null)
  const [editForm] = Form.useForm()
  const [editSubCategories, setEditSubCategories] = useState<string[]>([])

  // ── 合并后的分类（内置 + 用户自定义），编辑弹窗中下拉选择时用 ──
  const [mergedExpenseCats, setMergedExpenseCats] = useState<Category[]>(expenseCategories)
  const [mergedIncomeCats, setMergedIncomeCats] = useState<Category[]>(incomeCategories)

  /**
   * 从主进程拉取记录列表
   * 筛选条件变化时自动重新请求（通过 useCallback 的依赖数组）
   */
  const fetchExpenses = useCallback(async () => {
    setLoading(true)
    try {
      const filters: { year?: number; month?: number; keyword?: string; type?: string } = {}
      if (selectedYear) filters.year = selectedYear
      if (selectedMonth) filters.month = selectedMonth
      if (keyword) filters.keyword = keyword
      if (typeFilter) filters.type = typeFilter
      const data = await window.api.listExpenses(filters)
      setExpenses(data)
    } catch (err) {
      message.error('加载失败：' + String(err))
    } finally {
      setLoading(false)
    }
  }, [selectedYear, selectedMonth, keyword, typeFilter])

  /** 拉取有数据的所有年份（用于年份下拉框） */
  const fetchYears = useCallback(async () => {
    try {
      const data = await window.api.getYears()
      setYears(data)
    } catch {
      // 获取年份失败不弹错误，用空列表即可
    }
  }, [])

  // 页面加载 + 筛选条件变化时触发数据拉取
  useEffect(() => {
    fetchExpenses()
    fetchYears()
  }, [fetchExpenses, fetchYears])

  // 加载用户自定义分类（编辑弹窗中需要用合并后的分类列表）
  useEffect(() => {
    (async () => {
      try {
        const expenseUser = await window.api.listCategories('expense')
        const incomeUser = await window.api.listCategories('income')
        setMergedExpenseCats(parseUserCategories(expenseUser, expenseCategories))
        setMergedIncomeCats(parseUserCategories(incomeUser, incomeCategories))
      } catch {
        // 加载失败用内置分类即可
      }
    })()
  }, [])

  // ── 操作函数 ──

  /** 删除一条记录 */
  const handleDelete = async (id: number): Promise<void> => {
    try {
      await window.api.deleteExpense(id)
      message.success('已删除')
      fetchExpenses()
    } catch (err) {
      message.error('删除失败：' + String(err))
    }
  }

  /** 打开编辑弹窗，填充当前记录的值 */
  const handleEdit = (record: ExpenseRecord): void => {
    setEditingRecord(record)
    const allCats = record.type === 'income' ? mergedIncomeCats : mergedExpenseCats
    setEditSubCategories(getSubCategories(record.category1, allCats))
    editForm.setFieldsValue({
      amount: record.amount,
      category1: record.category1,
      category2: record.category2,
      note: record.note,
      date: dayjs(record.date)
    })
    setEditModalOpen(true)
  }

  /** 根据当前编辑记录的类型返回对应的分类列表 */
  const getEditCategories = (): Category[] => {
    if (!editingRecord) return expenseCategories
    return editingRecord.type === 'income' ? mergedIncomeCats : mergedExpenseCats
  }

  /** 提交编辑弹窗 — 更新数据库中的记录 */
  const handleEditSubmit = async (): Promise<void> => {
    try {
      const values = await editForm.validateFields()
      if (!editingRecord) return
      await window.api.updateExpense({
        id: editingRecord.id,
        amount: values.amount,
        category1: values.category1,
        category2: values.category2,
        note: values.note || '',
        date: (values.date as Dayjs).format('YYYY-MM-DD'),
        type: editingRecord.type
      })
      message.success('修改成功')
      setEditModalOpen(false)
      setEditingRecord(null)
      fetchExpenses()
    } catch (err) {
      // 表单校验失败时 err.errorFields 存在，不是真正错误，不用弹提示
      if (err && typeof err === 'object' && 'errorFields' in err) return
      message.error('修改失败：' + String(err))
    }
  }

  /**
   * 导出当前筛选结果为 CSV 文件
   *
   * CSV 是纯文本表格格式，可以用 Excel / WPS 打开。
   * 流程：请求数据 → 拼成 CSV 文本 → 用 Blob 创建文件 → 触发浏览器下载
   * BOM (﻿) 是 UTF-8 编码标记，确保 Excel 不乱码
   */
  const handleExport = async (): Promise<void> => {
    try {
      const data = await window.api.exportCsv(selectedYear, selectedMonth)
      const headers = ['日期', '类型', '金额', '一级分类', '二级分类', '备注']
      const rows = data.map(r => [
        r.date,
        r.type === 'income' ? '收入' : '支出',
        r.amount.toFixed(2),
        r.category1,
        r.category2,
        r.note
      ])
      // 拼成 CSV 文本：每行用逗号分隔，每个单元格用双引号包裹（防止内容中有逗号）
      const csvContent = [headers, ...rows]
        .map(row => row.map(cell => `"${cell}"`).join(','))
        .join('\n')

      const bom = '﻿'
      const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      // 文件名含筛选条件
      const filename = selectedMonth
        ? `收支记录_${selectedYear}年${selectedMonth}月.csv`
        : `收支记录_${selectedYear}年.csv`
      a.download = filename
      a.click()
      URL.revokeObjectURL(url)
      message.success('导出成功')
    } catch (err) {
      message.error('导出失败：' + String(err))
    }
  }

  /** 生成 1-12 月的选项列表 */
  const monthOptions = Array.from({ length: 12 }, (_, i) => ({
    value: i + 1,
    label: `${i + 1}月`
  }))

  // ── 表格列定义 ──
  const columns: ColumnsType<ExpenseRecord> = [
    {
      title: '日期', dataIndex: 'date', key: 'date', width: 110,
      sorter: (a, b) => a.date.localeCompare(b.date),
      defaultSortOrder: 'descend'
    },
    {
      title: '类型', dataIndex: 'type', key: 'type', width: 70,
      render: (type: string) => (
        <Tag color={type === 'income' ? 'green' : 'red'}>
          {type === 'income' ? '收入' : '支出'}
        </Tag>
      )
    },
    {
      title: '金额', dataIndex: 'amount', key: 'amount', width: 110,
      // 收入绿色 + 号，支出红色 - 号
      render: (amount: number, record: ExpenseRecord) => (
        <span style={{ fontWeight: 600, color: record.type === 'income' ? '#52c41a' : '#ff4d4f' }}>
          {record.type === 'income' ? '+' : '-'}¥{amount.toFixed(2)}
        </span>
      ),
      sorter: (a, b) => a.amount - b.amount
    },
    {
      title: '分类', key: 'category', width: 200,
      render: (_: unknown, record: ExpenseRecord) => (
        <Space size={4}>
          <Tag color={categoryColors[record.category1] || 'default'}>
            {record.category1}
          </Tag>
          <span>{getSubCategoryIcon(record.category2)} {record.category2}</span>
        </Space>
      )
    },
    {
      title: '备注', dataIndex: 'note', key: 'note',
      ellipsis: true,
      render: (note: string) => note || '-'
    },
    {
      title: '操作', key: 'action', width: 140,
      render: (_: unknown, record: ExpenseRecord) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />}
            onClick={() => handleEdit(record)}>编辑</Button>
          <Popconfirm
            title="确定删除这条记录吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="删除" cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  // 当前列表所有记录的金额合计（只累加当前页显示的数据）
  const totalAmount = expenses.reduce((sum, e) => sum + e.amount, 0)

  return (
    <div>
      {/* ── 筛选栏 ── */}
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col>
            <Select placeholder="年份" allowClear style={{ width: 100 }}
              value={selectedYear} onChange={setSelectedYear}
              options={years.map(y => ({ value: y, label: `${y}年` }))} />
          </Col>
          <Col>
            <Select placeholder="全部月份" allowClear style={{ width: 120 }}
              value={selectedMonth} onChange={setSelectedMonth}
              options={monthOptions} />
          </Col>
          <Col>
            <Select placeholder="类型" allowClear style={{ width: 100 }}
              value={typeFilter} onChange={setTypeFilter}
              options={[{ value: 'expense', label: '支出' }, { value: 'income', label: '收入' }]} />
          </Col>
          <Col flex="auto">
            <Input placeholder="搜索备注..." prefix={<SearchOutlined />}
              value={keyword} onChange={e => setKeyword(e.target.value)} allowClear />
          </Col>
          <Col>
            <Space>
              <Button icon={<ReloadOutlined />} onClick={fetchExpenses}>刷新</Button>
              <Button type="primary" icon={<ExportOutlined />}
                onClick={handleExport} disabled={expenses.length === 0}>导出CSV</Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* ── 记录表格 ── */}
      <Card
        title={
          <span>
            收支明细
            {expenses.length > 0 && (
              <span style={{ marginLeft: 12, fontSize: 14, fontWeight: 400, color: '#999' }}>
                共 {expenses.length} 条，合计{' '}
                <span style={{ color: '#ff4d4f', fontWeight: 600 }}>
                  ¥{totalAmount.toFixed(2)}
                </span>
              </span>
            )}
          </span>
        }
      >
        <Table
          columns={columns}
          dataSource={expenses}
          rowKey="id"
          loading={loading}
          pagination={{
            pageSize: 20,
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 条`
          }}
          locale={{ emptyText: '暂无记录，去记一笔吧！' }}
        />
      </Card>

      {/* ── 编辑弹窗 ── */}
      <Modal
        title="编辑记录"
        open={editModalOpen}
        onOk={handleEditSubmit}
        onCancel={() => { setEditModalOpen(false); setEditingRecord(null) }}
        okText="保存" cancelText="取消"
        destroyOnClose
      >
        <Form form={editForm} layout="vertical">
          <Form.Item name="amount" label="金额（元）"
            rules={[{ required: true, message: '请输入金额' }]}>
            <InputNumber prefix="¥" precision={2} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="category1" label="一级分类"
            rules={[{ required: true }]}>
            <Select
              options={getEditCategories().map(c => ({ value: c.name, label: `${c.icon} ${c.name}` }))}
              onChange={(val) => {
                // 切换一级分类时重置二级分类
                editForm.setFieldValue('category2', undefined)
                const allCats = editingRecord?.type === 'income' ? mergedIncomeCats : mergedExpenseCats
                setEditSubCategories(getSubCategories(val, allCats))
              }}
            />
          </Form.Item>
          <Form.Item name="category2" label="二级分类"
            rules={[{ required: true }]}>
            <Select options={editSubCategories.map(s => ({ value: s, label: `${getSubCategoryIcon(s)} ${s}` }))} />
          </Form.Item>
          <Form.Item name="date" label="日期" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="note" label="备注">
            <Input.TextArea rows={2} maxLength={200} showCount />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default ExpenseList