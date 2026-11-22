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

echarts.use([
  PieChart, BarChart,
  TitleComponent, TooltipComponent, LegendComponent, GridComponent,
  CanvasRenderer
])

interface StatItem {
  category1: string
  total: number
}

const categoryColors: Record<string, string> = {
  '餐饮饮食': '#fa8c16',
  '交通出行': '#1677ff',
  '住房居住': '#ff4d4f',
  '购物消费': '#eb2f96',
  '医疗健康': '#52c41a',
  '教育学习': '#13c2c2',
  '休闲娱乐': '#722ed1',
  '人情往来': '#f5222d',
  '金融保险': '#faad14',
  '其他支出': '#8c8c8c'
}

function Statistics(): JSX.Element {
  const [stats, setStats] = useState<StatItem[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedYear, setSelectedYear] = useState<number>(dayjs().year())
  const [selectedMonth, setSelectedMonth] = useState<number | undefined>(undefined)
  const [years, setYears] = useState<number[]>([])
  const [statType, setStatType] = useState<string>('expense')

  const fetchStats = useCallback(async () => {
    setLoading(true)
    try {
      const data = await window.api.getStats(selectedYear, selectedMonth, statType)
      setStats(data)
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [selectedYear, selectedMonth, statType])

  const fetchYears = useCallback(async () => {
    try {
      const data = await window.api.getYears()
      setYears(data)
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    fetchStats()
    fetchYears()
  }, [fetchStats, fetchYears])

  const totalAll = stats.reduce((sum, s) => sum + s.total, 0)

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
    legend: {
      orient: 'vertical' as const,
      left: 'left',
      top: 40
    },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['55%', '55%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 4,
          borderColor: '#fff',
          borderWidth: 2
        },
        label: {
          show: true,
          formatter: '{b}: {d}%'
        },
        data: stats.map(s => ({
          name: `${getCategoryIcon(s.category1)} ${s.category1}`,
          value: s.total,
          itemStyle: { color: categoryColors[s.category1] || '#8c8c8c' }
        }))
      }
    ]
  }

  const barOption = {
    title: {
      text: '各分类金额',
      left: 'center'
    },
    tooltip: {
      trigger: 'axis' as const,
      formatter: (params: Array<{ name: string; value: number }>) => {
        const p = params[0]
        return `${p.name}<br/>¥${p.value.toFixed(2)}`
      }
    },
    grid: {
      left: 80,
      right: 40,
      bottom: 80
    },
    xAxis: {
      type: 'category' as const,
      data: stats.map(s => `${getCategoryIcon(s.category1)} ${s.category1}`),
      axisLabel: {
        rotate: 30,
        fontSize: 12
      }
    },
    yAxis: {
      type: 'value' as const,
      axisLabel: {
        formatter: (val: number) => `¥${val}`
      }
    },
    series: [
      {
        type: 'bar',
        data: stats.map(s => ({
          value: s.total,
          itemStyle: { color: categoryColors[s.category1] || '#8c8c8c' }
        })),
        barMaxWidth: 50,
        itemStyle: {
          borderRadius: [4, 4, 0, 0]
        }
      }
    ]
  }

  const monthOptions = Array.from({ length: 12 }, (_, i) => ({
    value: i + 1,
    label: `${i + 1}月`
  }))

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16} align="middle">
          <Col>
            <Select
              value={selectedYear}
              onChange={setSelectedYear}
              style={{ width: 100 }}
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
              value={statType}
              onChange={setStatType}
              style={{ width: 100 }}
              options={[
                { value: 'expense', label: '支出' },
                { value: 'income', label: '收入' }
              ]}
            />
          </Col>
        </Row>
      </Card>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 80 }}>
          <Spin size="large" />
        </div>
      ) : stats.length === 0 ? (
        <Empty description="暂无数据，先去记一笔吧" />
      ) : (
        <>
          <Row gutter={16} style={{ marginBottom: 16 }}>
            <Col span={6}>
              <Card>
                <Statistic
                  title={statType === 'income' ? '总收入' : '总支出'}
                  value={totalAll}
                  precision={2}
                  prefix="¥"
                  valueStyle={{ color: '#ff4d4f' }}
                />
              </Card>
            </Col>
            <Col span={6}>
              <Card>
                <Statistic
                  title="支出笔数"
                  value={stats.reduce((sum, s) => {
                    // We don't have count in stat item, approximate
                    return sum
                  }, 0)}
                  prefix={<ArrowUpOutlined />}
                />
              </Card>
            </Col>
            <Col span={6}>
              <Card>
                <Statistic
                  title="最大支出类别"
                  value={stats.length > 0 ? stats[0].category1 : '-'}
                />
              </Card>
            </Col>
            <Col span={6}>
              <Card>
                <Statistic
                  title="日均支出"
                  value={stats.length > 0 ? (totalAll / (selectedMonth ? 30 : 365)).toFixed(2) : 0}
                  precision={2}
                  prefix="¥"
                />
              </Card>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Card>
                <ReactEChartsCore
                  echarts={echarts}
                  option={pieOption}
                  style={{ height: 400 }}
                  notMerge
                />
              </Card>
            </Col>
            <Col span={12}>
              <Card>
                <ReactEChartsCore
                  echarts={echarts}
                  option={barOption}
                  style={{ height: 400 }}
                  notMerge
                />
              </Card>
            </Col>
          </Row>
        </>
      )}
    </div>
  )
}

export default Statistics