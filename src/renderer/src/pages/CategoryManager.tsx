/**
 * 分类管理页面 — 查看和管理支出/收入的分类体系
 *
 * 两种分类类型：
 * 1. 内置分类 — 系统预设的 10 大类支出 / 6 大类收入，不可删除但可追加子分类
 * 2. 自定义分类 — 用户自己创建的独立分类，可编辑、可删除
 *
 * 数据结构：
 * - 内置分类定义在 categories.ts 中（expenseCategories / incomeCategories）
 * - 用户自定义分类存在数据库 user_categories 表中
 * - parseUserCategories() 把两者合并：同名 → 追加子分类，不同名 → 独立新分类
 */
import { useState, useEffect, useCallback } from 'react'
import { Tabs, Card, Tag, Button, Space, Modal, Form, Input, Select, message, Popconfirm, Tooltip } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, LockOutlined, CloseOutlined } from '@ant-design/icons'
import {
  expenseCategories, incomeCategories,
  getCategoryIcon, getSubCategoryIcon,
  parseUserCategories, ICON_OPTIONS, Category
} from '../data/categories'

/** 数据库中存储的用户自定义分类 */
interface UserCategory {
  id: number
  type: string           // 'expense' | 'income'
  name: string
  children: string        // JSON 字符串，如 '["子类1","子类2"]'
  icon: string
  created_at: string
}

/** 解析 children 字段：JSON 字符串 → 字符串数组 */
function parseChildren(raw: string): string[] {
  try { return JSON.parse(raw) as string[] } catch { return [] }
}

function CategoryManager(): JSX.Element {
  const [activeTab, setActiveTab] = useState<string>('expense')
  const [userCategories, setUserCategories] = useState<UserCategory[]>([])
  const [loading, setLoading] = useState(false)

  // ── 弹窗：添加/编辑自定义分类 ──
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form] = Form.useForm()

  // ── 弹窗：向内置分类添加子分类 ──
  const [subModalOpen, setSubModalOpen] = useState(false)
  const [subTarget, setSubTarget] = useState<string>('')  // 目标是哪个内置分类
  const [subForm] = Form.useForm()

  const builtIn = activeTab === 'expense' ? expenseCategories : incomeCategories
  const merged = parseUserCategories(userCategories, builtIn)

  /** 从数据库加载用户自定义分类 */
  const fetchCategories = useCallback(async () => {
    setLoading(true)
    try {
      const data = await window.api.listCategories(activeTab)
      setUserCategories(data)
    } catch { /* ignore */ }
    finally { setLoading(false) }
  }, [activeTab])

  useEffect(() => { fetchCategories() }, [fetchCategories])

  // ══════════════════════════════════
  // 自定义分类 CRUD（增删改）
  // ══════════════════════════════════

  /** 打开"添加"弹窗 */
  const handleAdd = (): void => {
    setEditingId(null)
    form.resetFields()
    form.setFieldsValue({ children: [], icon: '📌' })
    setModalOpen(true)
  }

  /** 打开"编辑"弹窗，填充已有数据 */
  const handleEdit = (cat: UserCategory): void => {
    setEditingId(cat.id)
    form.setFieldsValue({
      name: cat.name,
      children: parseChildren(cat.children),
      icon: cat.icon || '📌'
    })
    setModalOpen(true)
  }

  /** 删除自定义分类 */
  const handleDelete = async (id: number): Promise<void> => {
    try {
      await window.api.deleteCategory(id)
      message.success('已删除')
      fetchCategories()
    } catch (err) { message.error('删除失败：' + String(err)) }
  }

  /** 提交添加/编辑表单 */
  const handleSubmit = async (): Promise<void> => {
    try {
      const values = await form.validateFields()
      if (editingId !== null) {
        await window.api.updateCategory({
          id: editingId, name: values.name,
          children: values.children || [], icon: values.icon
        })
        message.success('修改成功')
      } else {
        await window.api.addCategory({
          type: activeTab, name: values.name,
          children: values.children || [], icon: values.icon
        })
        message.success('添加成功')
      }
      setModalOpen(false)
      fetchCategories()
    } catch (err) {
      if (err && typeof err === 'object' && 'errorFields' in err) return
      message.error('操作失败：' + String(err))
    }
  }

  // ══════════════════════════════════
  // 子分类管理（给内置分类追加子类）
  // ══════════════════════════════════

  /** 打开"添加子分类"弹窗 */
  const handleAddSub = (catName: string): void => {
    setSubTarget(catName)
    subForm.resetFields()
    setSubModalOpen(true)
  }

  /** 删除内置分类下的用户添加子分类 */
  const handleDeleteSub = async (parentName: string, subName: string): Promise<void> => {
    const match = userCategories.find(c => c.name === parentName)
    if (!match) return
    // 从 children 数组中移除目标子分类，保留其他
    const children = parseChildren(match.children).filter(s => s !== subName)
    try {
      await window.api.updateCategory({
        id: match.id, name: parentName, children, icon: match.icon
      })
      message.success('已删除')
      fetchCategories()
    } catch (err) { message.error('删除失败：' + String(err)) }
  }

  /** 提交添加子分类表单 */
  const handleSubSubmit = async (): Promise<void> => {
    try {
      const values = await subForm.validateFields()
      const newSub = (values.name as string).trim()
      // 检查是否和已有子分类重名
      const cat = merged.find(c => c.name === subTarget)
      if (cat && cat.children.includes(newSub)) {
        message.warning('该子分类已存在')
        return
      }
      // 如果该内置分类已有用户扩展记录 → 追加子分类
      // 如果是首次扩展 → 新建一条用户分类记录
      const match = userCategories.find(c => c.name === subTarget)
      if (match) {
        const children = [...parseChildren(match.children), newSub]
        await window.api.updateCategory({
          id: match.id, name: subTarget, children, icon: match.icon
        })
      } else {
        await window.api.addCategory({
          type: activeTab, name: subTarget, children: [newSub], icon: ''
        })
      }
      message.success('子分类已添加')
      setSubModalOpen(false)
      fetchCategories()
    } catch (err) {
      if (err && typeof err === 'object' && 'errorFields' in err) return
      message.error('操作失败：' + String(err))
    }
  }

  // ══════════════════════════════════
  // 辅助函数
  // ══════════════════════════════════

  /** 某个内置分类下有哪些是用户添加的子分类 */
  const getUserAddedSubs = (parentName: string): string[] => {
    const match = userCategories.find(c => c.name === parentName)
    return match ? parseChildren(match.children) : []
  }

  /** 内置分类名字集合 — 用来区分"内置分类"和"纯自定义分类" */
  const builtInNames = new Set(builtIn.map(c => c.name))
  const standaloneUserCats = userCategories.filter(c => !builtInNames.has(c.name))

  return (
    <Card title="分类管理" style={{ maxWidth: 750, margin: '0 auto' }}>
      <Tabs
        activeKey={activeTab} onChange={setActiveTab}
        items={[
          { key: 'expense', label: '💸 支出分类' },
          { key: 'income', label: '💰 收入分类' }
        ]}
      />

      {/* ── 内置分类区域 ── */}
      <div style={{ marginBottom: 24 }}>
        <h4 style={{ color: '#999', marginBottom: 12 }}>
          <LockOutlined style={{ marginRight: 4 }} />
          内置分类（不可修改，可添加子分类）
        </h4>
        {merged.filter(c => builtInNames.has(c.name)).map(cat => {
          const userAdded = getUserAddedSubs(cat.name)
          return (
            <div
              key={cat.name}
              style={{ padding: '10px 14px', marginBottom: 8,
                background: '#fafafa', borderRadius: 8, border: '1px solid #f0f0f0' }}
            >
              {/* 分类头部：图标 + 名称 + 添加子类按钮 */}
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ fontSize: 18, marginRight: 6 }}>{cat.icon}</span>
                <Tag color="blue" style={{ fontSize: 13 }}>{cat.name}</Tag>
                <Tooltip title="添加子分类">
                  <Button type="dashed" size="small" icon={<PlusOutlined />}
                    onClick={() => handleAddSub(cat.name)}
                    style={{ marginLeft: 'auto' }} />
                </Tooltip>
              </div>

              {/* 子分类标签行 — 内置的子分类不可关闭，用户添加的可以关闭删除 */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, paddingLeft: 28 }}>
                {cat.children.map(child => {
                  const isUserAdded = userAdded.includes(child)
                  return (
                    <Tag
                      key={child}
                      style={{ margin: 0, cursor: 'default' }}
                      closable={isUserAdded}
                      closeIcon={
                        <Popconfirm
                          title={`删除子分类"${child}"？`}
                          onConfirm={() => handleDeleteSub(cat.name, child)}
                          okText="删除" cancelText="取消"
                        >
                          <CloseOutlined style={{ fontSize: 10 }} />
                        </Popconfirm>
                      }
                      onClose={isUserAdded ? (e) => e.preventDefault() : undefined}
                    >
                      {getSubCategoryIcon(child)} {child}
                    </Tag>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {/* ── 自定义分类区域 ── */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between',
          alignItems: 'center', marginBottom: 12 }}>
          <h4 style={{ color: '#666', margin: 0 }}>✏️ 自定义分类</h4>
          <Button type="dashed" icon={<PlusOutlined />} onClick={handleAdd}>
            添加自定义分类
          </Button>
        </div>

        {standaloneUserCats.length === 0 ? (
          <div style={{ color: '#ccc', textAlign: 'center', padding: 24 }}>
            暂无自定义分类，点击"添加自定义分类"创建
          </div>
        ) : (
          standaloneUserCats.map(cat => (
            <div key={cat.id}
              style={{ display: 'flex', alignItems: 'center', padding: '8px 14px',
                marginBottom: 6, borderRadius: 8, border: '1px solid #e8e8e8' }}>
              <span style={{ fontSize: 18, marginRight: 6 }}>{cat.icon || '📌'}</span>
              <Tag color="green" style={{ fontSize: 13 }}>{cat.name}</Tag>
              <span style={{ flex: 1, color: '#999', fontSize: 13, marginLeft: 8 }}>
                {parseChildren(cat.children).map(s => (
                  <Tag key={s} style={{ marginRight: 4 }}>{getSubCategoryIcon(s)} {s}</Tag>
                ))}
                {parseChildren(cat.children).length === 0 && '暂无子分类'}
              </span>
              <Space size={4}>
                <Button type="link" size="small" icon={<EditOutlined />}
                  onClick={() => handleEdit(cat)} />
                <Popconfirm title="确定删除这个分类吗？"
                  onConfirm={() => handleDelete(cat.id)}
                  okText="删除" cancelText="取消">
                  <Button type="link" size="small" danger icon={<DeleteOutlined />} />
                </Popconfirm>
              </Space>
            </div>
          ))
        )}
      </div>

      {/* ── 弹窗：添加/编辑自定义分类 ── */}
      <Modal
        title={editingId !== null ? '编辑自定义分类' : '添加自定义分类'}
        open={modalOpen} onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        okText="保存" cancelText="取消" destroyOnClose
      >
        <Form form={form} layout="vertical">
          {/* 分类名 — 必填，最多 20 字 */}
          <Form.Item name="name" label="分类名称"
            rules={[{ required: true, message: '请输入分类名称' },
              { max: 20, message: '最多20个字' }]}>
            <Input placeholder="例如：兴趣爱好" />
          </Form.Item>
          {/* 图标 — 从预设 emoji 列表中选 */}
          <Form.Item name="icon" label="图标">
            <Select
              options={ICON_OPTIONS.map(icon => ({
                value: icon,
                // label 用于搜索匹配，optionRender 只显示图标本身
                label: `${icon}`
              }))}
              optionRender={({ value }) => (
                <span style={{ fontSize: 20 }}>{value}</span>
              )}
            />
          </Form.Item>
          {/* 子分类 — 可输入多个，逗号分隔或回车确认，最多 20 个 */}
          <Form.Item name="children" label="子分类"
            rules={[{ type: 'array', max: 20, message: '最多20个子分类' }]}>
            <Select
              mode="tags" placeholder="输入子分类后按回车添加"
              style={{ width: '100%' }}
              tokenSeparators={[',', '，']}
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* ── 弹窗：添加子分类到内置分类 ── */}
      <Modal
        title={`向"${subTarget}"添加子分类`}
        open={subModalOpen} onOk={handleSubSubmit}
        onCancel={() => setSubModalOpen(false)}
        okText="添加" cancelText="取消" destroyOnClose
      >
        <Form form={subForm} layout="vertical">
          <Form.Item name="name" label="子分类名称"
            rules={[{ required: true, message: '请输入子分类名称' },
              { max: 20, message: '最多20个字' }]}>
            <Input placeholder="例如：夜宵" />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  )
}

export default CategoryManager