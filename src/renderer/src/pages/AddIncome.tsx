/**
 * 记收入页面 — 填写一笔收入记录
 *
 * 和记支出页面逻辑完全相同，区别在于：
 * - 分类使用收入分类（工资、投资、副业等 6 大类）
 * - 提交时 type 固定为 'income'
 * - 调用的仍是 window.api.addExpense（API 名保持 addExpense 是历史原因，
 *   主进程通过 record.type 字段区分支出和收入）
 */
import { useState } from 'react'
import { Form, Select, InputNumber, Input, DatePicker, Button, message, Card, Spin } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import dayjs, { Dayjs } from 'dayjs'
import { getSubCategories, getCategoryIcon, getSubCategoryIcon } from '../data/categories'
import { useMergedCategories } from '../hooks/useCategories'

/** 表单字段类型 */
interface IncomeForm {
  amount: number
  category1: string
  category2: string
  note: string
  date: Dayjs
}

function AddIncome(): JSX.Element {
  const [form] = Form.useForm<IncomeForm>()
  const [subCategories, setSubCategories] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  // 注意：这里用 'income' 加载收入分类
  const { categories, loading: catLoading } = useMergedCategories('income')

  /** 一级分类切换 → 加载对应的二级分类 */
  const handleCategory1Change = (value: string): void => {
    form.setFieldValue('category2', undefined)
    setSubCategories(getSubCategories(value, categories))
  }

  /** 提交表单 → type 固定为 'income'，其余和记支出完全一样 */
  const handleSubmit = async (values: IncomeForm): Promise<void> => {
    setLoading(true)
    try {
      await window.api.addExpense({
        amount: values.amount,
        category1: values.category1,
        category2: values.category2,
        note: values.note || '',
        date: values.date.format('YYYY-MM-DD'),
        type: 'income'
      })
      message.success('记账成功！')
      form.resetFields()
      setSubCategories([])
    } catch (err) {
      message.error('记账失败：' + String(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card title="记收入" style={{ maxWidth: 600, margin: '0 auto' }}>
      {catLoading ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <Spin />
        </div>
      ) : (
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{ date: dayjs() }}
      >
        <Form.Item
          name="amount"
          label="金额（元）"
          rules={[
            { required: true, message: '请输入金额' },
            { type: 'number', min: 0.01, message: '金额必须大于0' }
          ]}
        >
          <InputNumber
            prefix="¥"
            placeholder="0.00"
            precision={2}
            style={{ width: '100%' }}
            size="large"
          />
        </Form.Item>

        <Form.Item
          name="category1"
          label="一级分类"
          rules={[{ required: true, message: '请选择一级分类' }]}
        >
          <Select
            placeholder="选择大类"
            onChange={handleCategory1Change}
            options={categories.map(c => ({ value: c.name, label: `${c.icon} ${c.name}` }))}
            size="large"
          />
        </Form.Item>

        <Form.Item
          name="category2"
          label="二级分类"
          rules={[{ required: true, message: '请选择二级分类' }]}
        >
          <Select
            placeholder="选择小类"
            disabled={subCategories.length === 0}
            options={subCategories.map(s => ({ value: s, label: `${getSubCategoryIcon(s)} ${s}` }))}
            size="large"
          />
        </Form.Item>

        <Form.Item
          name="date"
          label="日期"
          rules={[{ required: true, message: '请选择日期' }]}
        >
          <DatePicker style={{ width: '100%' }} size="large" />
        </Form.Item>

        <Form.Item name="note" label="备注（可选）">
          <Input.TextArea
            placeholder="例如：1月工资"
            rows={2}
            maxLength={200}
            showCount
          />
        </Form.Item>

        <Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            icon={<PlusOutlined />}
            loading={loading}
            size="large"
            block
          >
            记收入
          </Button>
        </Form.Item>
      </Form>
      )}
    </Card>
  )
}

export default AddIncome