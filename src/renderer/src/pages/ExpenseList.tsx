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

interface ExpenseRecord {
  id: number
  amount: number
  category1: string
  category2: string
  note: string
  date: string
  type: string
  created_at: string
}

const categoryColors: Record<string, string> = {
  '餐饮饮食': 'orange',
  '交通出行': 'blue',
  '住房居住': 'volcano',
  '购物消费': 'magenta',
  '医疗健康': 'green',
  '教育学习': 'cyan',
  '休闲娱乐': 'purple',
  '人情往来': 'red',
  '金融保险': 'gold',
  '其他支出': 'default',
  '工资薪金': 'green',
  '投资理财': 'gold',
  '副业兼职': 'cyan',
  '红包礼金': 'red',
  '报销退款': 'blue',
  '其他收入': 'default'
}

function ExpenseList(): JSX.Element {
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([])
  const [years, setYears] = useState<number[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedYear, setSelectedYear] = useState<number | undefined>(dayjs().year())
  const [selectedMonth, setSelectedMonth] = useState<number | undefined>(undefined)
  const [keyword, setKeyword] = useState('')
  const [typeFilter, setTypeFilter] = useState<string | undefined>(undefined)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState<ExpenseRecord | null>(null)
  const [editForm] = Form.useForm()
  const [editSubCategories, setEditSubCategories] = useState<string[]>([])
  const [mergedExpenseCats, setMergedExpenseCats] = useState<Category[]>(expenseCategories)
  const [mergedIncomeCats, setMergedIncomeCats] = useState<Category[]>(incomeCategories)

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

  const fetchYears = useCallback(async () => {
    try {
      const data = await window.api.getYears()
      setYears(data)
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    fetchExpenses()
    fetchYears()
  }, [fetchExpenses, fetchYears])

  // Load merged categories for the edit modal
  useEffect(() => {
    (async () => {
      try {
        const expenseUser = await window.api.listCategories('expense')
        const incomeUser = await window.api.listCategories('income')
        setMergedExpenseCats(parseUserCategories(expenseUser, expenseCategories))
        setMergedIncomeCats(parseUserCategories(incomeUser, incomeCategories))
      } catch {
        // Keep built-in only
      }
    })()
  }, [])

  const handleDelete = async (id: number): Promise<void> => {
    try {
      await window.api.deleteExpense(id)
      message.success('已删除')
      fetchExpenses()
    } catch (err) {
      message.error('删除失败：' + String(err))
    }
  }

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

  const getEditCategories = (): Category[] => {
    if (!editingRecord) return expenseCategories
    return editingRecord.type === 'income' ? mergedIncomeCats : mergedExpenseCats
  }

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
      if (err && typeof err === 'object' && 'errorFields' in err) return // form validation
      message.error('修改失败：' + String(err))
    }
  }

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
      const csvContent = [headers, ...rows]
        .map(row => row.map(cell => `"${cell}"`).join(','))
        .join('\n')

      // Use Blob and download
      const bom = '﻿'
      const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const filename = selectedMonth
        ? `支出记录_${selectedYear}年${selectedMonth}月.csv`
        : `支出记录_${selectedYear}年.csv`
      a.download = filename
      a.click()
      URL.revokeObjectURL(url)
      message.success('导出成功')
    } catch (err) {
      message.error('导出失败：' + String(err))
    }
  }

  const monthOptions = Array.from({ length: 12 }, (_, i) => ({
    value: i + 1,
    label: `${i + 1}月`
  }))

  const columns: ColumnsType<ExpenseRecord> = [
    {
      title: '日期',
      dataIndex: 'date',
      key: 'date',
      width: 110,
      sorter: (a, b) => a.date.localeCompare(b.date),
      defaultSortOrder: 'descend'
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 70,
      render: (type: string) => (
        <Tag color={type === 'income' ? 'green' : 'red'}>
          {type === 'income' ? '收入' : '支出'}
        </Tag>
      )
    },
    {
      title: '金额',
      dataIndex: 'amount',
      key: 'amount',
      width: 110,
      render: (amount: number, record: ExpenseRecord) => (
        <span style={{ fontWeight: 600, color: record.type === 'income' ? '#52c41a' : '#ff4d4f' }}>
          {record.type === 'income' ? '+' : '-'}¥{amount.toFixed(2)}
        </span>
      ),
      sorter: (a, b) => a.amount - b.amount
    },
    {
      title: '分类',
      key: 'category',
      width: 200,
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
      title: '备注',
      dataIndex: 'note',
      key: 'note',
      ellipsis: true,
      render: (note: string) => note || '-'
    },
    {
      title: '操作',
      key: 'action',
      width: 140,
      render: (_: unknown, record: ExpenseRecord) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除这条记录吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="删除"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  const totalAmount = expenses.reduce((sum, e) => sum + e.amount, 0)

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col>
            <Select
              placeholder="年份"
              allowClear
              style={{ width: 100 }}
              value={selectedYear}
              onChange={setSelectedYear}
              options={years.map(y => ({ value: y, label: `${y}年` }))}
            />
          </Col>
          <Col>
            <Select
              placeholder="全部月份"
              allowClear
              style={{ width: 120 }}
              value={selectedMonth}
              onChange={setSelectedMonth}
              options={monthOptions}
            />
          </Col>
          <Col>
            <Select
              placeholder="类型"
              allowClear
              style={{ width: 100 }}
              value={typeFilter}
              onChange={setTypeFilter}
              options={[
                { value: 'expense', label: '支出' },
                { value: 'income', label: '收入' }
              ]}
            />
          </Col>
          <Col flex="auto">
            <Input
              placeholder="搜索备注..."
              prefix={<SearchOutlined />}
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              allowClear
            />
          </Col>
          <Col>
            <Space>
              <Button icon={<ReloadOutlined />} onClick={fetchExpenses}>
                刷新
              </Button>
              <Button
                type="primary"
                icon={<ExportOutlined />}
                onClick={handleExport}
                disabled={expenses.length === 0}
              >
                导出CSV
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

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

      {/* Edit Modal */}
      <Modal
        title="编辑记录"
        open={editModalOpen}
        onOk={handleEditSubmit}
        onCancel={() => { setEditModalOpen(false); setEditingRecord(null) }}
        okText="保存"
        cancelText="取消"
        destroyOnClose
      >
        <Form form={editForm} layout="vertical">
          <Form.Item
            name="amount"
            label="金额（元）"
            rules={[{ required: true, message: '请输入金额' }]}
          >
            <InputNumber prefix="¥" precision={2} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="category1"
            label="一级分类"
            rules={[{ required: true }]}
          >
            <Select
              options={getEditCategories().map(c => ({ value: c.name, label: `${c.icon} ${c.name}` }))}
              onChange={(val) => {
                editForm.setFieldValue('category2', undefined)
                const allCats = editingRecord?.type === 'income' ? mergedIncomeCats : mergedExpenseCats
                setEditSubCategories(getSubCategories(val, allCats))
              }}
            />
          </Form.Item>
          <Form.Item
            name="category2"
            label="二级分类"
            rules={[{ required: true }]}
          >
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