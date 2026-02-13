import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

type CashflowPoint = {
  date: string
  total: number
}

type CategoryPoint = {
  name: string
  value: number
}

type TrendPoint = {
  month: string
  total: number
}

type Alert = {
  id: string
  message: string
  tone: 'warning' | 'info'
}

type VariancePoint = {
  category: string
  variance: number
}

type PeriodComparison = {
  isReliable: boolean
  sampleSize: number
  lastMean: number
  prevMean: number
  diff: number
  confidenceLower: number
  confidenceUpper: number
}

type InsightsPanelProps = {
  cashflowData: CashflowPoint[]
  categoryData: CategoryPoint[]
  trendData: TrendPoint[]
  alerts: Alert[]
  varianceData: VariancePoint[]
  cohortData: Array<Record<string, number | string>>
  anomalyThreshold: number
  onAnomalyThresholdChange: (value: number) => void
  periodComparison: PeriodComparison
  cohortType: 'user' | 'category'
  onCohortTypeChange: (value: 'user' | 'category') => void
  cohortUsers: string[]
  selectedUserId: string
  onUserChange: (value: string) => void
}

const chartPalette = ['#7EE8FA', '#A3F46A', '#F6C177', '#9B8CFF', '#FF7A90', '#6BE7B2']

export default function InsightsPanel({
  cashflowData,
  categoryData,
  trendData,
  alerts,
  varianceData,
  cohortData,
  anomalyThreshold,
  onAnomalyThresholdChange,
  periodComparison,
  cohortType,
  onCohortTypeChange,
  cohortUsers,
  selectedUserId,
  onUserChange,
}: InsightsPanelProps) {
  return (
    <section className="grid gap-4 rounded-3xl border border-white/10 bg-ink-800/60 density-panel">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-semibold text-white">Insights</h3>
          <p className="text-sm text-mist-100/60">
            Trends, cashflow, and alerts for variance spikes.
          </p>
        </div>
        <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-mist-100/70">
          Updated now
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-ink-800/80 density-card">
          <p className="text-sm font-medium text-white">Cashflow</p>
          <div className="mt-4 h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={cashflowData}>
                <defs>
                  <linearGradient id="cashflow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={chartPalette[0]} stopOpacity={0.7} />
                    <stop offset="95%" stopColor={chartPalette[0]} stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#1f2630" strokeDasharray="3 3" />
                <XAxis dataKey="date" stroke="#8fa2b6" fontSize={10} />
                <YAxis stroke="#8fa2b6" fontSize={10} />
                <Tooltip contentStyle={{ background: '#12161d', border: '1px solid #1f2630' }} />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke={chartPalette[0]}
                  fill="url(#cashflow)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-ink-800/80 density-card">
          <p className="text-sm font-medium text-white">Category spend</p>
          <div className="mt-4 h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip contentStyle={{ background: '#12161d', border: '1px solid #1f2630' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Pie data={categoryData} dataKey="value" nameKey="name" outerRadius={70}>
                  {categoryData.map((entry, index) => (
                    <Cell key={`${entry.name}-${index}`} fill={chartPalette[index % chartPalette.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-ink-800/80 density-card">
          <p className="text-sm font-medium text-white">Spend trend</p>
          <div className="mt-4 h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid stroke="#1f2630" strokeDasharray="3 3" />
                <XAxis dataKey="month" stroke="#8fa2b6" fontSize={10} />
                <YAxis stroke="#8fa2b6" fontSize={10} />
                <Tooltip contentStyle={{ background: '#12161d', border: '1px solid #1f2630' }} />
                <Line
                  type="monotone"
                  dataKey="total"
                  stroke={chartPalette[1]}
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-ink-800/80 density-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-white">Cohort spend</p>
            <p className="text-xs text-mist-100/60">
              Monthly cohorts by first expense month.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-mist-100/60">
            <select
              value={cohortType}
              onChange={(event) =>
                onCohortTypeChange(event.target.value as 'user' | 'category')
              }
              className="rounded-full border border-white/10 bg-ink-800 px-2 py-1"
            >
              <option value="user" className="bg-ink-800">
                User cohorts
              </option>
              <option value="category" className="bg-ink-800">
                Category cohorts
              </option>
            </select>
            {cohortType === 'user' && (
              <select
                value={selectedUserId}
                onChange={(event) => onUserChange(event.target.value)}
                className="rounded-full border border-white/10 bg-ink-800 px-2 py-1"
              >
                {cohortUsers.map((user) => (
                  <option key={user} value={user} className="bg-ink-800">
                    {user}
                  </option>
                ))}
              </select>
            )}
            <span>Showing last 4 cohorts</span>
          </div>
        </div>
        <div className="mt-4 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={cohortData}>
              <CartesianGrid stroke="#1f2630" strokeDasharray="3 3" />
              <XAxis dataKey="monthIndex" stroke="#8fa2b6" fontSize={10} />
              <YAxis stroke="#8fa2b6" fontSize={10} />
              <Tooltip contentStyle={{ background: '#12161d', border: '1px solid #1f2630' }} />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              {Object.keys(cohortData[0] || {})
                .filter((key) => key !== 'monthIndex')
                .map((key, index) => (
                  <Line
                    key={key}
                    type="monotone"
                    dataKey={key}
                    stroke={chartPalette[index % chartPalette.length]}
                    strokeWidth={2}
                  />
                ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="rounded-2xl border border-white/10 bg-ink-800/80 density-card">
          <p className="text-sm font-medium text-white">Budget variance</p>
          <p className="text-xs text-mist-100/60">
            Positive values are over budget.
          </p>
          <div className="mt-4 h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={varianceData}>
                <CartesianGrid stroke="#1f2630" strokeDasharray="3 3" />
                <XAxis dataKey="category" stroke="#8fa2b6" fontSize={10} />
                <YAxis stroke="#8fa2b6" fontSize={10} />
                <Tooltip contentStyle={{ background: '#12161d', border: '1px solid #1f2630' }} />
                <Bar dataKey="variance" fill={chartPalette[2]} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid gap-2">
        <p className="text-sm font-medium text-white">Alerts</p>
          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-ink-700/40 px-3 py-2 text-xs text-mist-100/70">
            <span>Spike threshold</span>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={1.2}
                max={3}
                step={0.1}
                value={anomalyThreshold}
                onChange={(event) =>
                  onAnomalyThresholdChange(Number(event.target.value))
                }
              />
              <span>{anomalyThreshold.toFixed(1)}x</span>
            </div>
          </div>
        {alerts.length === 0 ? (
          <p className="text-xs text-mist-100/60">
            No spikes detected. Keep tracking your spend.
          </p>
        ) : (
          alerts.map((alert) => (
            <div
              key={alert.id}
              className={`rounded-2xl border px-4 py-3 text-xs ${
                alert.tone === 'warning'
                  ? 'border-rose-200/40 bg-rose-200/10 text-rose-100'
                  : 'border-white/10 bg-white/5 text-mist-100/70'
              }`}
            >
              {alert.message}
            </div>
          ))
        )}
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-ink-800/80 density-card">
        <p className="text-sm font-medium text-white">
          Period-over-period summary
        </p>
        <p className="text-xs text-mist-100/60">
          Last 7 days vs previous 7 days (95% CI).
        </p>
        {!periodComparison.isReliable && (
          <p className="mt-2 text-xs text-amber-100">
            Not enough data for reliable comparison yet.
          </p>
        )}
        <div className="mt-3 grid gap-2 text-sm text-mist-100/80 sm:grid-cols-3">
          <div>
            <p className="text-xs text-mist-100/60">Current</p>
            <p className="text-base text-white">
              {periodComparison.lastMean.toFixed(1)}
            </p>
          </div>
          <div>
            <p className="text-xs text-mist-100/60">Previous</p>
            <p className="text-base text-white">
              {periodComparison.prevMean.toFixed(1)}
            </p>
          </div>
          <div>
            <p className="text-xs text-mist-100/60">Delta</p>
            <p className="text-base text-white">
              {periodComparison.diff.toFixed(1)}
            </p>
            <p className="text-xs text-mist-100/60">
              CI {periodComparison.confidenceLower.toFixed(1)} to{' '}
              {periodComparison.confidenceUpper.toFixed(1)}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
