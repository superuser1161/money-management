import { useEffect, useState } from 'react'
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import { getChartColors } from '@/lib/chartColors'
import { formatMoney } from '@/lib/format'
import { formatCategoryLabel } from '@/lib/categories'
import { transactionCategoryAmounts, type Category, type Transaction } from '@/types'

interface CategoryChartProps {
  expenses: Transaction[]
  categories: Category[]
}

export function CategoryChart({ expenses, categories }: CategoryChartProps) {
  const [colors, setColors] = useState(() => getChartColors())

  useEffect(() => {
    setColors(getChartColors())
  }, [expenses.length])

  const categoryMap = Object.fromEntries(categories.map((c) => [c.id, c]))

  const byCategory = expenses.reduce<Record<string, number>>((acc, tx) => {
    for (const part of transactionCategoryAmounts(tx)) {
      const name = formatCategoryLabel(categoryMap, part.categoryId)
      acc[name] = (acc[name] ?? 0) + part.amount
    }
    return acc
  }, {})

  const data = Object.entries(byCategory)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)

  if (data.length === 0) {
    return (
      <div className="chart-panel">
        <div className="chart-empty">
          <p>Spending by category</p>
          <span>Expense categories will appear here.</span>
        </div>
      </div>
    )
  }

  const tooltipBg =
    getComputedStyle(document.documentElement).getPropertyValue('--surface').trim() ||
    '#1a1214'
  const tooltipBorder =
    getComputedStyle(document.documentElement).getPropertyValue('--line').trim() ||
    '#3f2a2e'
  const tooltipColor =
    getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() ||
    '#f2e8e9'

  return (
    <div className="chart-panel">
      <h2>Spending by category</h2>
      <div className="chart-body">
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={52}
              outerRadius={78}
              paddingAngle={2}
              stroke="none"
            >
              {data.map((_, i) => (
                <Cell key={data[i].name} fill={colors[i % colors.length]} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value) => formatMoney(Number(value ?? 0))}
              contentStyle={{
                background: tooltipBg,
                border: `1px solid ${tooltipBorder}`,
                borderRadius: 8,
                color: tooltipColor,
                fontFamily: 'IBM Plex Sans, sans-serif',
                fontSize: 13,
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <ul className="chart-legend">
          {data.map((item, i) => (
            <li key={item.name}>
              <span
                className="legend-swatch"
                style={{ background: colors[i % colors.length] }}
              />
              <span className="legend-name">{item.name}</span>
              <span className="legend-value">
                {formatMoney(item.value)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
