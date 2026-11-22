import { useState } from 'react'
import { Form, Select, InputNumber, Input, DatePicker, Button, message, Card, Spin } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import dayjs, { Dayjs } from 'dayjs'
import { getSubCategories, getCategoryIcon, getSubCategoryIcon } from '../data/categories'
import { useMergedCategories } from '../hooks/useCategories'

interface ExpenseForm {
  amount: number
  category1: string
  category2: string
  note: string
  date: Dayjs
}

function AddExpense(): JSX.Element {
  const [form] = Form.useForm<ExpenseForm>()
  const [subCategories, setSubCategories] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const { categories, loading: catLoading } = useMergedCategories('expense')

  const handleCategory1Change = (value: string): void => {
    form.setFieldValue('category2', undefined)
    setSubCategories(getSubCategories(value, categories))
  }

  const handleSubmit = async (values: ExpenseForm): Promise<void> => {
    setLoading(true)
    try {
      await window.api.addExpense({
        amount: values.amount,
        category1: values.category1,
        category2: values.category2,
        note: values.note || '',
        date: values.date.format('YYYY-MM-DD'),
        type: 'expense'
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
    <Card title="记一笔" style={{ maxWidth: 600, margin: '0 auto' }}>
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

        <Form.Item
          name="note"
          label="备注（可选）"
        >
          <Input.TextArea
            placeholder="例如：和同事吃午饭"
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
            记一笔
          </Button>
        </Form.Item>
      </Form>
      )}
    </Card>
  )
}

export default AddExpense