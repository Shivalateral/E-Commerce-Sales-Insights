import { useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ArrowUpDown, Filter, Search, Sparkles, Volume2 } from 'lucide-react'
import type { TelemetryData } from '../types/telemetry'
import { SpotlightCard } from './SpotlightCard'
import {
  formatMoneyForSpeech,
  generateQuickChipScript,
  type QuickChipKey,
  type VoiceLanguage,
} from '../utils/voiceScripts'

interface AnalyticsDeckProps {
  telemetry: TelemetryData
  language: VoiceLanguage
  isActiveVoiceSection: boolean
  onSpeak: (sentences: string[], title: string, sectionId?: string, slot?: string) => void
}

const QUICK_CHIPS: { key: QuickChipKey; slot: string }[] = [
  { key: 'Revenue Story', slot: 'chip_revenue' },
  { key: 'Top Performers', slot: 'chip_performers' },
  { key: 'Margin Health', slot: 'chip_margin' },
  { key: 'Growth Strategy', slot: 'chip_strategy' },
]

function formatCompactMoney(val: number): string {
  const abs = Math.abs(val)
  const sign = val < 0 ? '-' : ''
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`
  return `${sign}$${abs.toFixed(0)}`
}

export function AnalyticsDeck({
  telemetry,
  language,
  isActiveVoiceSection,
  onSpeak,
}: AnalyticsDeckProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [selectedRegion, setSelectedRegion] = useState<string>('All')
  const [selectedYear, setSelectedYear] = useState<string>('All')
  const [metric, setMetric] = useState<'sales' | 'profit'>('sales')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortField, setSortField] = useState<'sales' | 'profit' | 'orderDate'>('sales')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const chartPalette = [
    'var(--chart-1)',
    'var(--chart-2)',
    'var(--chart-3)',
    'var(--chart-4)',
    'var(--chart-5)',
  ]

  const categories = useMemo(
    () => ['All', ...telemetry.breakdowns.byCategory.map((c) => c.name)],
    [telemetry.breakdowns.byCategory]
  )
  const regions = useMemo(
    () => ['All', ...telemetry.breakdowns.byRegion.map((r) => r.name)],
    [telemetry.breakdowns.byRegion]
  )
  const years = useMemo(() => {
    const yrs = new Set<string>()
    telemetry.timeSeries.forEach((t) => {
      const y = t.period.slice(0, 4)
      if (/^\d{4}$/.test(y)) yrs.add(y)
    })
    return ['All', ...Array.from(yrs).sort()]
  }, [telemetry.timeSeries])

  const filteredData = useMemo(() => {
    const hasFilter =
      selectedCategory !== 'All' || selectedRegion !== 'All' || selectedYear !== 'All'

    if (!hasFilter || !telemetry.cube.length) {
      return {
        kpis: telemetry.kpis,
        timeSeries: telemetry.timeSeries,
        byCategory: telemetry.breakdowns.byCategory,
        byRegion: telemetry.breakdowns.byRegion,
      }
    }

    const rows = telemetry.cube.filter((r) => {
      if (selectedCategory !== 'All' && r.category !== selectedCategory) return false
      if (selectedRegion !== 'All' && r.region !== selectedRegion) return false
      if (selectedYear !== 'All' && !r.period.startsWith(selectedYear)) return false
      return true
    })

    let sales = 0
    let profit = 0
    let tx = 0
    let qty = 0
    let losses = 0

    const pMap = new Map<string, { sales: number; profit: number; tx: number }>()
    const cMap = new Map<string, { sales: number; profit: number; tx: number; qty: number; losses: number }>()
    const rMap = new Map<string, { sales: number; profit: number; tx: number; qty: number; losses: number }>()

    for (const r of rows) {
      sales += r.sales
      profit += r.profit
      tx += r.transactions
      qty += r.quantity
      losses += r.losses

      const p = pMap.get(r.period) ?? { sales: 0, profit: 0, tx: 0 }
      p.sales += r.sales
      p.profit += r.profit
      p.tx += r.transactions
      pMap.set(r.period, p)

      const c = cMap.get(r.category) ?? { sales: 0, profit: 0, tx: 0, qty: 0, losses: 0 }
      c.sales += r.sales
      c.profit += r.profit
      c.tx += r.transactions
      c.qty += r.quantity
      c.losses += r.losses
      cMap.set(r.category, c)

      const reg = rMap.get(r.region) ?? { sales: 0, profit: 0, tx: 0, qty: 0, losses: 0 }
      reg.sales += r.sales
      reg.profit += r.profit
      reg.tx += r.transactions
      reg.qty += r.quantity
      reg.losses += r.losses
      rMap.set(r.region, reg)
    }

    const timeSeries = telemetry.timeSeries
      .filter((t) => pMap.has(t.period))
      .map((t) => {
        const v = pMap.get(t.period)!
        return {
          ...t,
          sales: Math.round(v.sales * 100) / 100,
          profit: Math.round(v.profit * 100) / 100,
          orders: v.tx,
          transactions: v.tx,
          marginPct: v.sales > 0 ? Math.round((v.profit / v.sales) * 10000) / 100 : 0,
        }
      })

    const toBreakdown = (
      m: Map<string, { sales: number; profit: number; tx: number; qty: number; losses: number }>
    ) =>
      Array.from(m.entries())
        .map(([name, v]) => ({
          name,
          sales: Math.round(v.sales * 100) / 100,
          profit: Math.round(v.profit * 100) / 100,
          orders: v.tx,
          transactions: v.tx,
          quantity: v.qty,
          marginPct: v.sales > 0 ? Math.round((v.profit / v.sales) * 10000) / 100 : 0,
          lossRatePct: v.tx > 0 ? Math.round((v.losses / v.tx) * 10000) / 100 : 0,
        }))
        .sort((a, b) => b.sales - a.sales)

    return {
      kpis: {
        totalSales: Math.round(sales * 100) / 100,
        totalOrders: tx,
        totalTransactions: tx,
        totalProfit: Math.round(profit * 100) / 100,
        totalQuantity: qty,
        averageOrderValue: tx > 0 ? Math.round((sales / tx) * 100) / 100 : 0,
        profitMarginPct: sales > 0 ? Math.round((profit / sales) * 10000) / 100 : 0,
        lossRatePct: tx > 0 ? Math.round((losses / tx) * 10000) / 100 : 0,
        lossOrdersCount: losses,
      },
      timeSeries,
      byCategory: toBreakdown(cMap),
      byRegion: toBreakdown(rMap),
    }
  }, [telemetry, selectedCategory, selectedRegion, selectedYear])

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = telemetry.records.filter((r) => {
      if (selectedCategory !== 'All' && r.category !== selectedCategory) return false
      if (selectedRegion !== 'All' && r.region !== selectedRegion) return false
      if (selectedYear !== 'All' && !r.period.startsWith(selectedYear)) return false
      if (!q) return true
      return (
        r.product.toLowerCase().includes(q) ||
        r.customer.toLowerCase().includes(q) ||
        r.orderId.toLowerCase().includes(q) ||
        r.state.toLowerCase().includes(q)
      )
    })

    list.sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1
      if (sortField === 'orderDate') return a.orderDate.localeCompare(b.orderDate) * mul
      return (a[sortField] - b[sortField]) * mul
    })

    return list.slice(0, 40)
  }, [telemetry.records, selectedCategory, selectedRegion, selectedYear, searchQuery, sortField, sortDir])

  const toggleSort = (field: 'sales' | 'profit' | 'orderDate') => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDir('desc')
    }
  }

  return (
    <div className="space-y-3">
      {/* Voice Quick Chips Bar (horizontally scrollable on mobile) */}
      <div className="no-print flex items-center gap-2 overflow-x-auto px-1 pb-1">
        <span
          style={{ color: 'var(--text-secondary)' }}
          className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider"
        >
          <Sparkles style={{ color: 'var(--accent)' }} className="h-3.5 w-3.5" /> Voice Quick
          Briefs:
        </span>
        {QUICK_CHIPS.map(({ key: chip, slot }) => (
          <button
            key={chip}
            onClick={() =>
              onSpeak(generateQuickChipScript(chip, telemetry, language), chip, 'analytics', slot)
            }
            style={{
              borderColor: 'var(--border-subtle)',
              background: 'var(--bg-card)',
              color: 'var(--text-primary)',
            }}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition hover:border-[var(--accent)]"
          >
            <Volume2 style={{ color: 'var(--accent)' }} className="h-3 w-3" />
            {chip}
          </button>
        ))}
      </div>

      <section
        id="analytics"
        className={`glass-card relative z-10 rounded-3xl p-5 md:p-8 ${
          isActiveVoiceSection ? 'voice-section-active' : ''
        }`}
      >
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span
              style={{ color: 'var(--accent)' }}
              className="font-mono text-xs uppercase tracking-[0.2em]"
            >
              02 // LIVE TELEMETRY &amp; CROSS-FILTERING
            </span>
            <h2 className="mt-1 text-2xl font-bold md:text-3xl">Interactive Analytics Deck</h2>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <span
              style={{ color: 'var(--text-secondary)' }}
              className="inline-flex items-center gap-1.5 font-mono text-xs"
            >
              <Filter style={{ color: 'var(--accent)' }} className="h-3.5 w-3.5" /> Metric:
            </span>
            {(['sales', 'profit'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMetric(m)}
                style={
                  metric === m
                    ? { background: 'var(--accent)', color: 'var(--accent-contrast)' }
                    : { borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
                }
                className="rounded-full border border-transparent px-3.5 py-1.5 font-mono text-xs font-semibold uppercase transition"
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Filter Pills */}
        <div
          style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-card-inner)' }}
          className="no-print mb-6 grid grid-cols-1 gap-3 rounded-2xl border p-4 md:grid-cols-3"
        >
          <div>
            <div
              style={{ color: 'var(--text-secondary)' }}
              className="mb-2 font-mono text-[11px] uppercase tracking-wider"
            >
              Category
            </div>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  style={
                    selectedCategory === cat
                      ? { background: 'var(--accent)', color: 'var(--accent-contrast)' }
                      : { color: 'var(--text-secondary)' }
                  }
                  className="rounded-lg bg-black/10 px-2.5 py-1 text-xs font-medium transition hover:opacity-90"
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div
              style={{ color: 'var(--text-secondary)' }}
              className="mb-2 font-mono text-[11px] uppercase tracking-wider"
            >
              Region
            </div>
            <div className="flex flex-wrap gap-1.5">
              {regions.map((reg) => (
                <button
                  key={reg}
                  onClick={() => setSelectedRegion(reg)}
                  style={
                    selectedRegion === reg
                      ? { background: 'var(--profit)', color: '#05060B' }
                      : { color: 'var(--text-secondary)' }
                  }
                  className="rounded-lg bg-black/10 px-2.5 py-1 text-xs font-medium transition hover:opacity-90"
                >
                  {reg}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div
              style={{ color: 'var(--text-secondary)' }}
              className="mb-2 font-mono text-[11px] uppercase tracking-wider"
            >
              Timeframe
            </div>
            <div className="flex flex-wrap gap-1.5">
              {years.map((yr) => (
                <button
                  key={yr}
                  onClick={() => setSelectedYear(yr)}
                  style={
                    selectedYear === yr
                      ? { background: 'var(--secondary)', color: '#05060B' }
                      : { color: 'var(--text-secondary)' }
                  }
                  className="rounded-lg bg-black/10 px-2.5 py-1 text-xs font-medium transition hover:opacity-90"
                >
                  {yr}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Filtered KPI Strip */}
        <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: 'Filtered Revenue',
              value: formatCompactMoney(filteredData.kpis.totalSales),
              color: 'var(--accent)',
              speech: [
                `Filtered revenue is ${formatMoneyForSpeech(filteredData.kpis.totalSales, language)}.`,
              ],
            },
            {
              label: 'Filtered Profit',
              value: formatCompactMoney(filteredData.kpis.totalProfit),
              color: 'var(--profit)',
              speech: [
                `Filtered net profit is ${formatMoneyForSpeech(filteredData.kpis.totalProfit, language)}, at a ${filteredData.kpis.profitMarginPct} percent margin.`,
              ],
            },
            {
              label: 'Orders / Tx',
              value: filteredData.kpis.totalTransactions.toLocaleString(),
              color: 'var(--text-primary)',
              speech: [
                `The active slice contains ${filteredData.kpis.totalTransactions.toLocaleString()} transactions.`,
              ],
            },
            {
              label: 'Profit Margin',
              value: `${filteredData.kpis.profitMarginPct}%`,
              color: 'var(--secondary)',
              speech: [
                `Profit margin is ${filteredData.kpis.profitMarginPct} percent, with ${filteredData.kpis.lossRatePct} percent loss-making orders.`,
              ],
            },
          ].map((item) => (
            <SpotlightCard key={item.label} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div
                    style={{ color: 'var(--text-secondary)' }}
                    className="font-mono text-[11px] uppercase"
                  >
                    {item.label}
                  </div>
                  <div
                    style={{ color: item.color }}
                    className="mt-1 font-mono text-xl font-bold tabular-nums md:text-2xl"
                  >
                    {item.value}
                  </div>
                </div>
                <button
                  onClick={() => onSpeak(item.speech, item.label)}
                  style={{ color: 'var(--accent)', borderColor: 'var(--border-subtle)' }}
                  className="no-print rounded-lg border p-1 transition hover:opacity-80"
                  title={`Explain ${item.label}`}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </SpotlightCard>
          ))}
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <SpotlightCard className="p-4 lg:col-span-7">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">
                Monthly {metric === 'sales' ? 'Revenue' : 'Profit'} Trajectory
              </h3>
              <button
                onClick={() =>
                  onSpeak(
                    [
                      `The monthly ${metric} trajectory tracks ${filteredData.timeSeries.length} periods, totaling ${formatMoneyForSpeech(
                        metric === 'sales'
                          ? filteredData.kpis.totalSales
                          : filteredData.kpis.totalProfit,
                        language
                      )}.`,
                    ],
                    'Monthly Trajectory'
                  )
                }
                style={{ color: 'var(--accent)', borderColor: 'var(--border-subtle)' }}
                className="no-print inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-mono text-[10px]"
              >
                <Volume2 className="h-3 w-3" /> Explain
              </button>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={filteredData.timeSeries}>
                  <defs>
                    <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor={metric === 'sales' ? 'var(--chart-1)' : 'var(--chart-2)'}
                        stopOpacity={0.45}
                      />
                      <stop
                        offset="95%"
                        stopColor={metric === 'sales' ? 'var(--chart-1)' : 'var(--chart-2)'}
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                  <YAxis
                    tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                    tickFormatter={(v) => formatCompactMoney(Number(v))}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-base)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: '12px',
                      color: 'var(--text-primary)',
                    }}
                    formatter={(v) => [`$${Number(v).toLocaleString()}`, metric.toUpperCase()]}
                  />
                  <Area
                    type="monotone"
                    dataKey={metric}
                    stroke={metric === 'sales' ? 'var(--chart-1)' : 'var(--chart-2)'}
                    strokeWidth={2.5}
                    fill="url(#areaGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-4 lg:col-span-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Category Share</h3>
              <button
                onClick={() => {
                  const top = filteredData.byCategory[0]
                  onSpeak(
                    [
                      top
                        ? `${top.name} leads category ${metric} at ${formatMoneyForSpeech(top[metric], language)}.`
                        : 'Category share compares product lines.',
                    ],
                    'Category Share'
                  )
                }}
                style={{ color: 'var(--accent)', borderColor: 'var(--border-subtle)' }}
                className="no-print inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-mono text-[10px]"
              >
                <Volume2 className="h-3 w-3" /> Explain
              </button>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={filteredData.byCategory}
                    dataKey={metric}
                    nameKey="name"
                    innerRadius={56}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {filteredData.byCategory.map((_, i) => (
                      <Cell key={i} fill={chartPalette[i % chartPalette.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-base)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: '12px',
                      color: 'var(--text-primary)',
                    }}
                    formatter={(v) => `$${Number(v).toLocaleString()}`}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-4 lg:col-span-12">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">
                Regional Performance ({metric === 'sales' ? 'Revenue' : 'Profit'})
              </h3>
              <button
                onClick={() => {
                  const topR = [...filteredData.byRegion].sort((a, b) => b[metric] - a[metric])[0]
                  onSpeak(
                    [
                      topR
                        ? `${topR.name} leads regional ${metric} at ${formatMoneyForSpeech(topR[metric], language)}.`
                        : 'Regional performance compares territories.',
                    ],
                    'Regional Performance'
                  )
                }}
                style={{ color: 'var(--accent)', borderColor: 'var(--border-subtle)' }}
                className="no-print inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-mono text-[10px]"
              >
                <Volume2 className="h-3 w-3" /> Explain
              </button>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={filteredData.byRegion} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                    tickFormatter={(v) => formatCompactMoney(Number(v))}
                  />
                  <YAxis
                    dataKey="name"
                    type="category"
                    tick={{ fill: 'var(--text-primary)', fontSize: 12 }}
                    width={80}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-base)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: '12px',
                      color: 'var(--text-primary)',
                    }}
                    formatter={(v) => `$${Number(v).toLocaleString()}`}
                  />
                  <Bar dataKey={metric} radius={[0, 8, 8, 0]}>
                    {filteredData.byRegion.map((_, idx) => (
                      <Cell key={idx} fill={chartPalette[idx % chartPalette.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SpotlightCard>
        </div>

        {/* Data Explorer Table */}
        <SpotlightCard className="mt-6 p-4">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-semibold">Live Data Explorer</h3>
              <p style={{ color: 'var(--text-secondary)' }} className="text-xs">
                Showing top {filteredRecords.length} matching records (from {telemetry.records.length}{' '}
                indexed sample rows)
              </p>
            </div>
            <div className="no-print relative w-full sm:w-72">
              <Search
                style={{ color: 'var(--text-secondary)' }}
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search product, customer, state..."
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                className="w-full rounded-xl border bg-transparent py-2 pl-9 pr-3 text-xs focus:outline-none"
              />
            </div>
          </div>

          <div className="max-h-72 overflow-x-auto overflow-y-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead
                style={{ background: 'var(--bg-base)', color: 'var(--text-secondary)' }}
                className="sticky top-0 font-mono text-[11px] uppercase"
              >
                <tr>
                  <th className="px-3 py-2.5">Order ID</th>
                  <th className="cursor-pointer px-3 py-2.5" onClick={() => toggleSort('orderDate')}>
                    <span className="inline-flex items-center gap-1">
                      Date <ArrowUpDown className="h-3 w-3" />
                    </span>
                  </th>
                  <th className="px-3 py-2.5">Region</th>
                  <th className="px-3 py-2.5">Category</th>
                  <th className="px-3 py-2.5">Product</th>
                  <th
                    className="cursor-pointer px-3 py-2.5 text-right"
                    onClick={() => toggleSort('sales')}
                  >
                    <span className="inline-flex items-center gap-1">
                      Sales <ArrowUpDown className="h-3 w-3" />
                    </span>
                  </th>
                  <th
                    className="cursor-pointer px-3 py-2.5 text-right"
                    onClick={() => toggleSort('profit')}
                  >
                    <span className="inline-flex items-center gap-1">
                      Profit <ArrowUpDown className="h-3 w-3" />
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredRecords.map((rec, idx) => (
                  <tr key={`${rec.orderId}-${idx}`} className="hover:bg-white/[0.03]">
                    <td className="px-3 py-2 font-mono">{rec.orderId}</td>
                    <td style={{ color: 'var(--text-secondary)' }} className="px-3 py-2 font-mono">
                      {rec.orderDate}
                    </td>
                    <td className="px-3 py-2">{rec.region}</td>
                    <td className="px-3 py-2">{rec.category}</td>
                    <td className="max-w-[220px] truncate px-3 py-2 font-medium">{rec.product}</td>
                    <td
                      style={{ color: 'var(--accent)' }}
                      className="px-3 py-2 text-right font-mono tabular-nums"
                    >
                      ${rec.sales.toLocaleString()}
                    </td>
                    <td
                      style={{ color: rec.profit < 0 ? 'var(--loss)' : 'var(--profit)' }}
                      className="px-3 py-2 text-right font-mono tabular-nums"
                    >
                      ${rec.profit.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SpotlightCard>
      </section>
    </div>
  )
}
