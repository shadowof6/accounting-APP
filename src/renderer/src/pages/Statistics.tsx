/**
 * 分类统计页面 — 用饼图和柱状图展示支出/收入分布
 *
 * 页面结构：
 * - 筛选栏：年份、月份、支出/收入切换
 * - 统计卡片：总额、笔数、最大类别、日均
 * - 饼图（左）：各分类金额占比
 * - 柱状图（右）：各分类金额绝对值
 *
 * 图表使用 ECharts，按需加载（只引入饼图、柱状图和必要组件，减小打包体积）
 */
import { useState, useEffect, useCallback } from 'react'
import { Select, Card, Row, Col, Statistic, Spin, Empty } from 'antd'
import { ArrowUpOutlined } from '@ant-design/icons'
import ReactEChartsCore from 'echarts-for-react/lib/core'
import * as echarts from 'echarts/core'
import { PieChart, BarChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent, LegendComponent, GridComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import dayjs from 'dayjs'
import { getCategoryIcon } from '../data/categories'

// 注册 ECharts 组件（按需加载而不是全量引入，减小打包体积）
echarts.use([
  PieChart, BarChart,
  TitleComponent, TooltipComponent, LegendComponent, GridComponent,
  CanvasRenderer
])

/** 一级分类统计数据 */
interface StatItem {
  category1: string
  total: number
}

/** 分类对应的饼图/柱状图颜色，与 categoryColors 保持一致 */
const categoryColors: Record<string, string> = {
  '餐饮饮食': '#fa8c16', '交通出行': '#1677ff', '住房居住': '#ff4d4f',
  '购物消费': '#eb2f96', '医疗健康': '#52c41a', '教育学习': '#13c2c2',
  '休闲娱乐': '#722ed1', '人情往来': '#f5222d', '金融保险': '#faad14',
  '其他支出': '#8c8c8c'
}

function Statistics(): JSX.Element {
  const [stats, setStats] = useState<StatItem[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedYear, setSelectedYear] = useState<number>(dayjs().year())
  const [selectedMonth, setSelectedMonth] = useState<number | undefined>(undefined)
  const [years, setYears] = useState<number[]>([])
  // statType: 'expense' = 看支出统计, 'income' = 看收入统计
  const [statType, setStatType] = useState<string>('expense')

  /** 从主进程拉取统计数据 */
  const fetchStats = useCallback(async () => {
    setLoading(true)
    try {
      const data = await window.api.getStats(selectedYear, selectedMonth, statType)
      setStats(data)
    } catch {
      // 查询失败静默处理
    } finally {
      setLoading(false)
    }
  }, [selectedYear, selectedMonth, statType])

  const fetchYears = useCallback(async () => {
    try {
      const data = await window.api.getYears()
      setYears(data)
    } catch {
      // 获取年份失败不弹错误
    }
  }, [])

  useEffect(() => {
    fetchStats()
    fetchYears()
  }, [fetchStats, fetchYears])

  // 所有分类金额合计
  const totalAll = stats.reduce((sum, s) => sum + s.total, 0)

  // ── 饼图配置 ──
  // 环形图（内外半径 40%-70%），鼠标悬停显示金额和百分比
  const pieOption = {
    title: {
      text: `${statType === 'income' ? '收入' : '支出'}分类占比`,
      left: 'center'
    },
    tooltip: {
      trigger: 'item' as const,
      formatter: (params: { name: string; value: number; percent: number }) =>
        `${params.name}<br/>¥${params.value.toFixed(2)} (${params.percent}%)`
    },
    legend: { orient: 'vertical' as const, left: 'left', top: 40 },
    series: [{
      type: 'pie',
      radius: ['40%', '70%'],
      center: ['55%', '55%'],
      avoidLabelOverlap: false,
      itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
      label: { show: true, formatter: '{b}: {d}%' },
      data: stats.map(s => ({
        name: `${getCategoryIcon(s.category1)} ${s.category1}`,
        value: s.total,
        itemStyle: { color: categoryColors[s.category1] || '#8c8c8c' }
      }))
    }]
  }

  // ── 柱状图配置 ──
  // X 轴是分类名，Y 轴是金额，柱顶圆角
  const barOption = {
    title: { text: '各分类金额', left: 'center' },
    tooltip: {
      trigger: 'axis' as const,
      formatter: (params: Array<{ name: string; value: number }>) => {
        const p = params[0]
        return `${p.name}<br/>¥${p.value.toFixed(2)}`
      }
    },
    grid: { left: 80, right: 40, bottom: 80 },
    xAxis: {
      type: 'category' as const,
      data: stats.map(s => `${getCategoryIcon(s.category1)} ${s.category1}`),
      axisLabel: { rotate: 30, fontSize: 12 }
    },
    yAxis: {
      type: 'value' as const,
      axisLabel: { formatter: (val: number) => `¥${val}` }
    },
    series: [{
      type: 'bar',
      data: stats.map(s => ({
        value: s.total,
        itemStyle: { color: categoryColors[s.category1] || '#8c8c8c' }
      })),
      barMaxWidth: 50,
      itemStyle: { borderRadius: [4, 4, 0, 0] }
    }]
  }

  const monthOptions = Array.from({ length: 12 }, (_, i) => ({
    value: i + 1, label: `${i + 1}月`
  }))

  return (
    <div>
      {/* ── 筛选栏 ── */}
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16} align="middle">
          <Col>
            <Select value={selectedYear} onChange={setSelectedYear} style={{ width: 100 }}
              options={years.map(y => ({ value: y, label: `${y}年` }))} />
          </Col>
          <Col>
            <Select placeholder="全部月份" allowClear style={{ width: 120 }}
              value={selectedMonth} onChange={setSelectedMonth} options={monthOptions} />
          </Col>
          <Col>
            <Select value={statType} onChange={setStatType} style={{ width: 100 }}
              options={[{ value: 'expense', label: '支出' }, { value: 'income', label: '收入' }]} />
          </Col>
        </Row>
      </Card>

      {/* 加载中 / 无数据 / 正常显示 */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 80 }}><Spin size="large" /></div>
      ) : stats.length === 0 ? (
        <Empty description="暂无数据，先去记一笔吧" />
      ) : (
        <>
          {/* ── 统计卡片行 ── */}
          <Row gutter={16} style={{ marginBottom: 16 }}>
            <Col span={6}>
              <Card>
                <Statistic title={statType === 'income' ? '总收入' : '总支出'}
                  value={totalAll} precision={2} prefix="¥"
                  valueStyle={{ color: '#ff4d4f' }} />
              </Card>
            </Col>
            <Col span={6}>
              <Card>
                <Statistic title="支出笔数"
                  // NOTE: getStats 返回的是 SUM 聚合，不包含 count。
                  // 当前值为 0 是已知 bug，应改为从明细数据计算或使用 getStatsDetail
                  value={stats.reduce((sum, s) => sum, 0)}
                  prefix={<ArrowUpOutlined />} />
              </Card>
            </Col>
            <Col span={6}>
              <Card>
                <Statistic title="最大类别"
                  // 数据已按 total DESC 排序，第一条就是最大
                  value={stats.length > 0 ? stats[0].category1 : '-'} />
              </Card>
            </Col>
            <Col span={6}>
              <Card>
                <Statistic title="日均"
                  // 简化计算：有月选 30 天，全年选 365 天
                  value={stats.length > 0 ? (totalAll / (selectedMonth ? 30 : 365)).toFixed(2) : 0}
                  precision={2} prefix="¥" />
              </Card>
            </Col>
          </Row>

          {/* ── 图表行 ── */}
          <Row gutter={16}>
            <Col span={12}>
              <Card>
                <ReactEChartsCore echarts={echarts} option={pieOption}
                  style={{ height: 400 }} notMerge />
              </Card>
            </Col>
            <Col span={12}>
              <Card>
                <ReactEChartsCore echarts={echarts} option={barOption}
                  style={{ height: 400 }} notMerge />
              </Card>
            </Col>
          </Row>
        </>
      )}
    </div>
  )
}

export default Statistics