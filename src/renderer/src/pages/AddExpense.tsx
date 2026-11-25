/**
 * 记支出页面 — 填写一笔支出记录
 *
 * 用户操作流程：
 * 1. 输入金额（元，保留两位小数）
 * 2. 选择一级分类（如"餐饮饮食"）→ 自动加载对应的二级分类
 * 3. 选择二级分类（如"午餐"）
 * 4. 选择日期（默认今天）
 * 5. 可选填写备注
 * 6. 点击"记一笔" → 数据通过 IPC 发送到主进程写入 SQLite
 */
import { useState } from 'react'
import { Form, Select, InputNumber, Input, DatePicker, Button, message, Card, Spin } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import dayjs, { Dayjs } from 'dayjs'
import { getSubCategories, getCategoryIcon, getSubCategoryIcon } from '../data/categories'
import { useMergedCategories } from '../hooks/useCategories'

/** 表单字段类型 — 对应 Ant Design Form 管理的字段 */
interface ExpenseForm {
  amount: number
  category1: string
  category2: string
  note: string
  date: Dayjs
}

function AddExpense(): JSX.Element {
  const [form] = Form.useForm<ExpenseForm>()
  // subCategories: 根据选中的一级分类动态变化的二级分类列表
  const [subCategories, setSubCategories] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  // useMergedCategories 从数据库加载用户自定义分类，合并到内置支出分类
  const { categories, loading: catLoading } = useMergedCategories('expense')

  /**
   * 一级分类切换时：
   * 1. 清空已选的二级分类（因为不同一级分类的二级分类不同）
   * 2. 加载新一级分类对应的二级分类列表
   */
  const handleCategory1Change = (value: string): void => {
    form.setFieldValue('category2', undefined)
    setSubCategories(getSubCategories(value, categories))
  }

  /**
   * 提交表单 — 把用户填写的数据发给主进程写入数据库
   * 通过 window.api.addExpense 发送 IPC 消息（type 固定为 'expense'）
   */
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
      // 提交成功后清空表单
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
      {/* 分类数据加载中显示转圈，避免用户操作未准备好的下拉框 */}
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
        {/* 金额 — 必填，最小 0.01 元，保留两位小数 */}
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

        {/* 一级分类 — 从合并后的分类列表中选 */}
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

        {/* 二级分类 — 依赖一级分类，选一级前不可用 */}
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

        {/* 日期 — 默认今天 */}
        <Form.Item
          name="date"
          label="日期"
          rules={[{ required: true, message: '请选择日期' }]}
        >
          <DatePicker style={{ width: '100%' }} size="large" />
        </Form.Item>

        {/* 备注 — 可选，最多 200 字 */}
        <Form.Item name="note" label="备注（可选）">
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