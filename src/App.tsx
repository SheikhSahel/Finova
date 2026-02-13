import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import AddExpenseModal from './components/AddExpenseModal'
import BankSyncModal from './components/BankSyncModal'
import BudgetGoalsPanel from './components/BudgetGoalsPanel'
import DragDropBoard from './components/DragDropBoard'
import FiltersBar from './components/FiltersBar'
import ImportPreviewModal from './components/ImportPreviewModal'
import InsightsPanel from './components/InsightsPanel'
import Sidebar from './components/Sidebar'
import TransactionsTable from './components/TransactionsTable'
import RulesPanel from './components/RulesPanel'
import { exportExpensesToCsv, parseExpensesCsv } from './utils/csv'
import { sha256 } from './utils/hash'
import { applyRules, matchRule } from './utils/rules'
import { useFinanceStore } from './store/useFinanceStore'
import type { Expense, ExpenseStatus } from './store/useFinanceStore'

type ImportPreviewState = {
  expenses: Omit<Expense, 'id' | 'order'>[]
  summary: {
    fileName: string
    totalRows: number
    imported: number
    skipped: number
    errors: string[]
  }
  preview: {
    matched: number
    categoryChanged: number
    tagsAdded: number
    accountAssigned: number
    topRules: Array<{ name: string; count: number }>
  }
}

export default function App() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [draftExpense, setDraftExpense] = useState<
    Partial<Omit<Expense, 'id' | 'order'>> | null
  >(null)
  const [isBankModalOpen, setIsBankModalOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<ExpenseStatus | 'all'>(
    'all',
  )
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [tagFilter, setTagFilter] = useState('all')
  const [density, setDensity] = useState<'comfortable' | 'compact'>(
    'comfortable',
  )
  const [csvError, setCsvError] = useState<string | null>(null)
  const [csvSummary, setCsvSummary] = useState<
    { message: string; details?: string } | null
  >(null)
  const [pendingImport, setPendingImport] = useState<ImportPreviewState | null>(
    null,
  )
  const [ratesError, setRatesError] = useState<string | null>(null)
  const [ratesUpdatedAt, setRatesUpdatedAt] = useState<string | null>(null)
  const [ratesStale, setRatesStale] = useState(false)
  const [anomalyThreshold, setAnomalyThreshold] = useState(2)
  const [cohortType, setCohortType] = useState<'user' | 'category'>('user')
  const [selectedUserId, setSelectedUserId] = useState('user-1')

  const currencySymbols: Record<string, string> = {
    USD: '$',
    EUR: '€',
    GBP: '£',
    JPY: '¥',
  }

  const todayLabel = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    [],
  )

  const fxProvider = 'exchangerate.host'

  const expenses = useFinanceStore((state) => state.expenses)
  const accounts = useFinanceStore((state) => state.accounts)
  const rules = useFinanceStore((state) => state.rules)
  const budgets = useFinanceStore((state) => state.budgets)
  const goals = useFinanceStore((state) => state.goals)
  const exportLogs = useFinanceStore((state) => state.exportLogs)
  const currentUserId = useFinanceStore((state) => state.currentUserId)
  const currentAccountId = useFinanceStore((state) => state.currentAccountId)
  const setCurrentUserId = useFinanceStore((state) => state.setCurrentUserId)
  const setCurrentAccountId = useFinanceStore(
    (state) => state.setCurrentAccountId,
  )
  const baseCurrency = useFinanceStore((state) => state.baseCurrency)
  const exchangeRates = useFinanceStore((state) => state.exchangeRates)
  const exchangeRateHistory = useFinanceStore(
    (state) => state.exchangeRateHistory,
  )
  const setBaseCurrency = useFinanceStore((state) => state.setBaseCurrency)
  const recordExchangeRates = useFinanceStore(
    (state) => state.recordExchangeRates,
  )
  const addExportLog = useFinanceStore((state) => state.addExportLog)
  const importExpenses = useFinanceStore((state) => state.importExpenses)
  const addBudget = useFinanceStore((state) => state.addBudget)
  const deleteBudget = useFinanceStore((state) => state.deleteBudget)
  const addGoal = useFinanceStore((state) => state.addGoal)
  const updateGoal = useFinanceStore((state) => state.updateGoal)
  const deleteGoal = useFinanceStore((state) => state.deleteGoal)
  const lastMove = useFinanceStore((state) => state.lastMove)
  const undoLastMove = useFinanceStore((state) => state.undoLastMove)
  const clearLastMove = useFinanceStore((state) => state.clearLastMove)
  const isHydrated = useFinanceStore((state) => state.isHydrated)
  const hydrationError = useFinanceStore((state) => state.hydrationError)

  const latestRateSnapshot = useMemo(() => {
    const dates = Object.keys(exchangeRateHistory).sort()
    if (!dates.length) return null
    const date = dates[dates.length - 1]
    return { date, rates: exchangeRateHistory[date] }
  }, [exchangeRateHistory])

  const location = useLocation()
  const route = location.pathname
  const showTransactions = route === '/transactions'
  const showBudgets = route === '/budgets'
  const showInsights = route === '/insights'
  const showSettings = route === '/settings'
  const showDashboard =
    route === '/' ||
    (!showTransactions && !showBudgets && !showInsights && !showSettings)

  const headerTitle = showTransactions
    ? 'Transactions'
    : showBudgets
      ? 'Budgets & goals'
      : showInsights
        ? 'Insights'
        : showSettings
          ? 'Settings'
          : 'Finance Tracker Dashboard'
  const headerSubtitle = showTransactions
    ? 'Review and search account activity.'
    : showBudgets
      ? 'Plan category limits and savings targets.'
      : showInsights
        ? 'Trends, cohorts, and variance signals.'
        : showSettings
          ? 'Rules, density, and export integrity.'
          : 'Track flow, rearrange priorities, and keep your spending calm.'

  const currentAccount = useMemo(() => {
    return accounts.find((account) => account.id === currentAccountId) ?? null
  }, [accounts, currentAccountId])

  useEffect(() => {
    if (!lastMove) return
    const timer = window.setTimeout(() => clearLastMove(), 6000)
    return () => window.clearTimeout(timer)
  }, [lastMove, clearLastMove])

  useEffect(() => {
    if (import.meta.env.MODE === 'test') {
      if (latestRateSnapshot) {
        recordExchangeRates(
          latestRateSnapshot.date,
          latestRateSnapshot.rates as Record<
            keyof typeof exchangeRates,
            number
          >,
        )
        setRatesUpdatedAt(latestRateSnapshot.date)
      }
      return
    }

    const cacheKey = 'finance-tracker-fx-cache'
    const cacheSnapshotKey = 'finance-tracker-fx-snapshot'
    const cacheHours = 12
    const staleHours = 36

    const fetchRates = async () => {
      try {
        const cachedAt = Number(localStorage.getItem(cacheKey))
        const cachedSnapshot = localStorage.getItem(cacheSnapshotKey)
        const cacheFresh =
          cachedAt && Date.now() - cachedAt < cacheHours * 60 * 60 * 1000

        const snapshotDate = latestRateSnapshot?.date
        const snapshotAge = snapshotDate
          ? Date.now() - new Date(snapshotDate).getTime()
          : null
        const snapshotStale =
          snapshotAge !== null && snapshotAge > staleHours * 60 * 60 * 1000

        if (cacheFresh && latestRateSnapshot) {
          recordExchangeRates(
            latestRateSnapshot.date,
            latestRateSnapshot.rates as Record<
              keyof typeof exchangeRates,
              number
            >,
          )
          setRatesUpdatedAt(latestRateSnapshot.date)
          setRatesStale(Boolean(snapshotStale))
          setRatesError(null)
          return
        }

        if (!cacheFresh && cachedSnapshot) {
          setRatesStale(true)
        }

        const fetchWithRetry = async (attempt = 0): Promise<Response> => {
          const response = await fetch(
            'https://api.exchangerate.host/latest?base=USD&symbols=USD,EUR,GBP,JPY',
          )
          if (response.ok) return response
          if (attempt >= 2) return response
          const delay = 300 * 2 ** attempt
          await new Promise((resolve) => setTimeout(resolve, delay))
          return fetchWithRetry(attempt + 1)
        }

        const response = await fetchWithRetry()
        if (!response.ok) {
          throw new Error('Unable to fetch live exchange rates.')
        }
        const data = (await response.json()) as {
          date: string
          rates: Record<string, number>
        }

        const rates = {
          USD: data.rates.USD ?? 1,
          EUR: data.rates.EUR ?? 1.08,
          GBP: data.rates.GBP ?? 1.27,
          JPY: data.rates.JPY ?? 0.007,
        }

        recordExchangeRates(data.date, rates)
        setRatesUpdatedAt(data.date)
        localStorage.setItem(cacheKey, String(Date.now()))
        localStorage.setItem(cacheSnapshotKey, data.date)
        setRatesStale(false)
        setRatesError(null)
      } catch (error) {
        if (latestRateSnapshot) {
          recordExchangeRates(
            latestRateSnapshot.date,
            latestRateSnapshot.rates as Record<
              keyof typeof exchangeRates,
              number
            >,
          )
          setRatesUpdatedAt(latestRateSnapshot.date)
          setRatesStale(true)
        }
        setRatesError((error as Error).message)
      }
    }

    fetchRates()
  }, [exchangeRates, latestRateSnapshot, recordExchangeRates])

  const accountExpenses = useMemo(() => {
    return expenses.filter((expense) => expense.accountId === currentAccountId)
  }, [currentAccountId, expenses])

  const categories = useMemo(() => {
    return Array.from(new Set(accountExpenses.map((expense) => expense.category)))
  }, [accountExpenses])

  const tags = useMemo(() => {
    return Array.from(
      new Set(accountExpenses.flatMap((expense) => expense.tags)),
    )
  }, [accountExpenses])

  const userIds = useMemo(() => {
    return Array.from(
      new Set([currentUserId, ...accountExpenses.map((expense) => expense.userId)]),
    )
  }, [accountExpenses, currentUserId])

  useEffect(() => {
    if (!userIds.includes(selectedUserId)) {
      setSelectedUserId(currentUserId)
    }
  }, [currentUserId, selectedUserId, userIds])

  const filteredExpenses = useMemo(() => {
    return accountExpenses.filter((expense) => {
      const matchesSearch =
        !search.trim() ||
        `${expense.title} ${expense.category} ${expense.tags.join(' ')}`
          .toLowerCase()
          .includes(search.toLowerCase())
      const matchesStatus =
        statusFilter === 'all' || expense.status === statusFilter
      const matchesCategory =
        categoryFilter === 'all' || expense.category === categoryFilter
      const matchesTag = tagFilter === 'all' || expense.tags.includes(tagFilter)

      return matchesSearch && matchesStatus && matchesCategory && matchesTag
    })
  }, [accountExpenses, categoryFilter, search, statusFilter, tagFilter])

  const visibleExpenses = useMemo(() => {
    return filteredExpenses.filter((expense) => !expense.parentId)
  }, [filteredExpenses])

  const convertAmount = (
    amount: number,
    from: string,
    to: string,
    date: string,
  ) => {
    const rates = exchangeRateHistory[date] ?? exchangeRates
    const fromRate = rates[from as keyof typeof rates]
    const toRate = rates[to as keyof typeof rates]
    if (!fromRate || !toRate) return amount
    const usdValue = amount / fromRate
    return usdValue * toRate
  }

  const normalizedExpenses = useMemo(() => {
    return accountExpenses.map((expense) => ({
      ...expense,
      convertedAmount: convertAmount(
        expense.amount,
        expense.currency,
        baseCurrency,
        expense.date,
      ),
    }))
  }, [accountExpenses, baseCurrency, exchangeRateHistory, exchangeRates])

  const visibleNormalized = useMemo(() => {
    return normalizedExpenses.filter((expense) => !expense.parentId)
  }, [normalizedExpenses])

  const totalSpend = useMemo(
    () =>
      visibleNormalized.reduce(
        (acc, expense) => acc + expense.convertedAmount,
        0,
      ),
    [visibleNormalized],
  )

  const activeCount = visibleNormalized.filter(
    (expense) => expense.status === 'active',
  ).length

  const hasMixedCurrency = accountExpenses.some(
    (expense) => expense.currency !== baseCurrency,
  )

  const spendByCategory = useMemo(() => {
    return visibleNormalized.reduce<Record<string, number>>((acc, expense) => {
      acc[expense.category] =
        (acc[expense.category] || 0) + expense.convertedAmount
      return acc
    }, {})
  }, [visibleNormalized])

  const cashflowData = useMemo(() => {
    const grouped = visibleNormalized.reduce<Record<string, number>>(
      (acc, expense) => {
        acc[expense.date] =
          (acc[expense.date] || 0) + expense.convertedAmount
        return acc
      },
      {},
    )

    return Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, total]) => ({ date, total }))
      .slice(-7)
  }, [visibleNormalized])

  const trendData = useMemo(() => {
    const grouped = visibleNormalized.reduce<Record<string, number>>(
      (acc, expense) => {
        const month = expense.date.slice(0, 7)
        acc[month] = (acc[month] || 0) + expense.convertedAmount
        return acc
      },
      {},
    )

    return Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, total]) => ({ month, total }))
      .slice(-6)
  }, [visibleNormalized])

  const categoryData = useMemo(() => {
    return Object.entries(spendByCategory).map(([name, value]) => ({
      name,
      value,
    }))
  }, [spendByCategory])

  const alerts = useMemo(() => {
    const budgetAlerts = budgets
      .map((budget) => {
        const spent = spendByCategory[budget.category] || 0
        const ratio = spent / budget.limit
        if (ratio < 1.1) return null
        return {
          id: budget.id,
          tone: 'warning' as const,
          message: `${budget.category} is ${Math.round(
            ratio * 100,
          )}% of budget.`,
        }
      })
      .filter(Boolean) as { id: string; tone: 'warning' | 'info'; message: string }[]

    const dailyTotals = visibleNormalized.reduce<Record<string, number>>(
      (acc, expense) => {
        acc[expense.date] = (acc[expense.date] || 0) + expense.convertedAmount
        return acc
      },
      {},
    )

    const sortedDates = Object.keys(dailyTotals).sort()
    const recentDates = sortedDates.slice(-30)
    const recentTotals = recentDates.map((date) => dailyTotals[date] || 0)
    if (recentTotals.length < 7) {
      return [
        ...budgetAlerts,
        {
          id: 'insufficient-data',
          tone: 'info' as const,
          message: 'Not enough data for anomaly detection yet.',
        },
      ]
    }
    const average =
      recentTotals.reduce((acc, value) => acc + value, 0) /
      Math.max(recentTotals.length, 1)
    const variance =
      recentTotals.reduce((acc, value) => acc + (value - average) ** 2, 0) /
      Math.max(recentTotals.length, 1)
    const stdDev = Math.sqrt(variance)
    const latestTotal = recentTotals[recentTotals.length - 1] || 0

    const weeklyTotals = recentTotals.slice(-7)
    const weeklyAverage =
      weeklyTotals.reduce((acc, value) => acc + value, 0) /
      Math.max(weeklyTotals.length, 1)

    const weekdayBuckets: Record<number, number[]> = {}
    recentDates.forEach((date) => {
      const weekday = new Date(date).getDay()
      weekdayBuckets[weekday] ??= []
      weekdayBuckets[weekday].push(dailyTotals[date] || 0)
    })
    const latestDate = recentDates[recentDates.length - 1]
    const latestWeekday = latestDate ? new Date(latestDate).getDay() : null
    const weekdayAverage =
      latestWeekday !== null && weekdayBuckets[latestWeekday]
        ? weekdayBuckets[latestWeekday].reduce((acc, value) => acc + value, 0) /
          Math.max(weekdayBuckets[latestWeekday].length, 1)
        : 0

    const spikeAlerts =
      average > 0 && latestTotal > average * anomalyThreshold
        ? [
            {
              id: 'spike-alert',
              tone: 'warning' as const,
              message: `Spend spiked to ${latestTotal.toFixed(
                0,
              )} (${anomalyThreshold.toFixed(1)}x avg).`,
            },
          ]
        : []

    const deviationAlerts =
      stdDev > 0 && latestTotal > average + stdDev * anomalyThreshold
        ? [
            {
              id: 'deviation-alert',
              tone: 'warning' as const,
              message: `Spend is ${Math.round(
                ((latestTotal - average) / stdDev) * 10,
              ) / 10}σ above the 30-day mean.`,
            },
          ]
        : []

    const weeklyAlerts =
      weeklyAverage > 0 && weeklyAverage > average * anomalyThreshold
        ? [
            {
              id: 'weekly-alert',
              tone: 'info' as const,
              message: `7-day spend is ${anomalyThreshold.toFixed(
                1,
              )}x higher than the 30-day average.`,
            },
          ]
        : []

    const seasonalityAlerts =
      weekdayAverage > 0 && latestTotal > weekdayAverage * anomalyThreshold
        ? [
            {
              id: 'seasonality-alert',
              tone: 'info' as const,
              message: `Today is ${anomalyThreshold.toFixed(
                1,
              )}x above its weekday average.`,
            },
          ]
        : []

    return [
      ...budgetAlerts,
      ...spikeAlerts,
      ...deviationAlerts,
      ...weeklyAlerts,
      ...seasonalityAlerts,
    ]
  }, [
    budgets,
    spendByCategory,
    visibleNormalized,
    anomalyThreshold,
  ])
  const cohortData = useMemo(() => {
    const byCohort: Record<string, Record<number, number>> = {}

    if (cohortType === 'user') {
      const cohortExpenses = visibleNormalized.filter(
        (expense) => expense.userId === selectedUserId,
      )
      const firstMonth = cohortExpenses
        .map((expense) => expense.date.slice(0, 7))
        .sort()[0]
      if (!firstMonth) return []

      cohortExpenses.forEach((expense) => {
        const cohortMonth = firstMonth
        const expenseMonth = expense.date.slice(0, 7)
        const [cYear, cMonth] = cohortMonth.split('-').map(Number)
        const [eYear, eMonth] = expenseMonth.split('-').map(Number)
        const monthIndex = (eYear - cYear) * 12 + (eMonth - cMonth)
        if (monthIndex < 0) return

        byCohort[cohortMonth] ??= {}
        byCohort[cohortMonth][monthIndex] =
          (byCohort[cohortMonth][monthIndex] || 0) + expense.convertedAmount
      })
    } else {
      const firstMonthByCategory = visibleNormalized.reduce<Record<string, string>>(
        (acc, expense) => {
          const month = expense.date.slice(0, 7)
          const existing = acc[expense.category]
          if (!existing || month < existing) {
            acc[expense.category] = month
          }
          return acc
        },
        {},
      )

      visibleNormalized.forEach((expense) => {
        const cohortMonth = firstMonthByCategory[expense.category]
        if (!cohortMonth) return
        const expenseMonth = expense.date.slice(0, 7)
        const [cYear, cMonth] = cohortMonth.split('-').map(Number)
        const [eYear, eMonth] = expenseMonth.split('-').map(Number)
        const monthIndex = (eYear - cYear) * 12 + (eMonth - cMonth)
        if (monthIndex < 0) return

        byCohort[cohortMonth] ??= {}
        byCohort[cohortMonth][monthIndex] =
          (byCohort[cohortMonth][monthIndex] || 0) + expense.convertedAmount
      })
    }

    const cohortMonths = Object.keys(byCohort).sort().slice(-4)
    const maxIndex = Math.max(
      0,
      ...cohortMonths.flatMap((cohort) =>
        Object.keys(byCohort[cohort]).map((value) => Number(value)),
      ),
    )

    const rows = Array.from({ length: maxIndex + 1 }, (_, index) => {
      const row: Record<string, number | string> = { monthIndex: index }
      cohortMonths.forEach((cohort) => {
        row[cohort] = byCohort[cohort][index] || 0
      })
      return row
    })

    return rows
  }, [cohortType, selectedUserId, visibleNormalized])

  const varianceData = useMemo(() => {
    return budgets.map((budget) => {
      const spent = spendByCategory[budget.category] || 0
      const variance = spent - budget.limit
      return {
        category: budget.category,
        variance,
      }
    })
  }, [budgets, spendByCategory])

  const periodComparison = useMemo(() => {
    const dailyTotals = visibleNormalized.reduce<Record<string, number>>(
      (acc, expense) => {
        acc[expense.date] = (acc[expense.date] || 0) + expense.convertedAmount
        return acc
      },
      {},
    )
    const sortedDates = Object.keys(dailyTotals).sort()
    const lastPeriodDates = sortedDates.slice(-7)
    const prevPeriodDates = sortedDates.slice(-14, -7)
    const lastValues = lastPeriodDates.map((date) => dailyTotals[date] || 0)
    const prevValues = prevPeriodDates.map((date) => dailyTotals[date] || 0)

    const isReliable = lastValues.length >= 4 && prevValues.length >= 4

    const mean = (values: number[]) =>
      values.reduce((acc, value) => acc + value, 0) /
      Math.max(values.length, 1)
    const variance = (values: number[], avg: number) =>
      values.reduce((acc, value) => acc + (value - avg) ** 2, 0) /
      Math.max(values.length, 1)

    const lastMean = mean(lastValues)
    const prevMean = mean(prevValues)
    const lastVar = variance(lastValues, lastMean)
    const prevVar = variance(prevValues, prevMean)
    const lastStd = Math.sqrt(lastVar)
    const prevStd = Math.sqrt(prevVar)
    const diff = lastMean - prevMean
    const standardError = Math.sqrt(
      (lastStd ** 2) / Math.max(lastValues.length, 1) +
        (prevStd ** 2) / Math.max(prevValues.length, 1),
    )
    const margin = 1.96 * standardError

    return {
      isReliable,
      sampleSize: lastValues.length + prevValues.length,
      lastMean,
      prevMean,
      diff,
      confidenceLower: diff - margin,
      confidenceUpper: diff + margin,
    }
  }, [visibleNormalized])

  const handleExport = async () => {
    const csv = exportExpensesToCsv(expenses)
    const timestamp = new Date().toISOString()
    const previousHash = exportLogs[0]?.hash
    const hash = await sha256(`${timestamp}|${previousHash ?? ''}|${csv}`)
    addExportLog({
      id: `log-${timestamp}`,
      createdAt: timestamp,
      count: expenses.length,
      hash,
      previousHash,
    })
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'expenses.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleImport = async (file: File) => {
    try {
      const parsed = await parseExpensesCsv(file)
      let matched = 0
      let categoryChanged = 0
      let tagsAdded = 0
      let accountAssigned = 0
      const ruleCounts = new Map<string, number>()

      parsed.expenses.forEach((expense) => {
        const matchedRule = matchRule(expense, rules)
        if (matchedRule) {
          matched += 1
          ruleCounts.set(
            matchedRule.name ?? 'Rule',
            (ruleCounts.get(matchedRule.name ?? 'Rule') || 0) + 1,
          )
        }

        const applied = applyRules(expense, rules)
        if (applied.category !== expense.category) {
          categoryChanged += 1
        }
        if (applied.tags.length > expense.tags.length) {
          tagsAdded += 1
        }
        if (applied.accountId && applied.accountId !== expense.accountId) {
          accountAssigned += 1
        }
      })

      const topRules = Array.from(ruleCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name, count]) => ({ name, count }))

      setPendingImport({
        expenses: parsed.expenses,
        summary: parsed.summary,
        preview: {
          matched,
          categoryChanged,
          tagsAdded,
          accountAssigned,
          topRules,
        },
      })
      setCsvError(null)
    } catch (error) {
      setCsvSummary(null)
      setCsvError((error as Error).message)
    }
  }

  const confirmImport = () => {
    if (!pendingImport) return

    importExpenses(pendingImport.expenses, {
      fileName: pendingImport.summary.fileName,
      userId: currentUserId,
      accountId: currentAccountId,
    })
    setCsvSummary({
      message: `Imported ${pendingImport.summary.imported} of ${
        pendingImport.summary.totalRows
      } rows.`,
      details: pendingImport.summary.errors.length
        ? pendingImport.summary.errors.join(' ')
        : undefined,
    })
    setCsvError(null)
    setPendingImport(null)
  }

  if (!isHydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-mist-100/70">
        Loading your finance dashboard...
      </div>
    )
  }

  return (
    <div
      className="min-h-screen bg-transparent px-6 py-8 text-white md:px-10"
      data-density={density}
    >
      <div className="sr-only" aria-live="polite">
        {lastMove ? `Moved expense to ${lastMove.to}.` : ''}
        {csvError ? `Import error: ${csvError}` : ''}
        {csvSummary ? csvSummary.message : ''}
        {ratesError ? `Rates error: ${ratesError}` : ''}
      </div>
      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[280px_1fr]">
        <Sidebar
          onAddExpense={() => {
            setEditingExpense(null)
            setIsModalOpen(true)
          }}
          onOpenBankSync={() => setIsBankModalOpen(true)}
        />

        <main className="flex flex-col density-gap">
          <header className="rounded-3xl border border-white/10 bg-ink-800/70 shadow-soft density-panel">
            <div className="flex flex-wrap items-center justify-between gap-6">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-mist-100/60">
                  {todayLabel}
                </p>
                <h2 className="mt-2 text-3xl font-semibold">
                  {headerTitle}
                </h2>
                <p className="mt-2 text-sm text-mist-100/70">
                  {headerSubtitle}
                </p>
              </div>
              <div className="grid gap-2 text-right">
                <div className="flex flex-wrap items-center justify-end gap-2 text-xs text-mist-100/60">
                  <label htmlFor="account-select" className="sr-only">
                    Account
                  </label>
                  <select
                    id="account-select"
                    value={currentAccountId}
                    onChange={(event) => setCurrentAccountId(event.target.value)}
                    className="rounded-full border border-white/10 bg-ink-800 px-2 py-1"
                  >
                    {accounts.map((account) => (
                      <option
                        key={account.id}
                        value={account.id}
                        className="bg-ink-800"
                      >
                        {account.name}
                      </option>
                    ))}
                  </select>
                  {currentAccount && (
                    <span className="rounded-full border border-white/10 px-2 py-1">
                      {currentAccount.institution}
                    </span>
                  )}
                </div>
                <p className="text-xs uppercase tracking-[0.3em] text-mist-100/60">
                  Total spend
                </p>
                <p className="text-3xl font-semibold">
                  {currencySymbols[baseCurrency]}
                  {totalSpend.toFixed(2)}
                </p>
                {currentAccount && (
                  <p className="text-xs text-mist-100/70">
                    Balance {currencySymbols[currentAccount.currency]}
                    {currentAccount.balance.toFixed(2)}
                  </p>
                )}
                <p className="text-xs text-mist-100/70">
                  {activeCount} expense(s) in progress
                </p>
                {hasMixedCurrency && (
                  <p className="text-xs text-mist-100/60">
                    Converted to {baseCurrency} using live rates.
                  </p>
                )}
                {ratesUpdatedAt && (
                  <p className="text-xs text-mist-100/60">
                    Rates updated {ratesUpdatedAt}.
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-end gap-2 text-xs text-mist-100/60">
                  <span className="rounded-full border border-white/10 px-2 py-1">
                    FX: {fxProvider}
                  </span>
                  {ratesStale && (
                    <span className="rounded-full border border-amber-200/40 px-2 py-1 text-amber-100">
                      Stale rates
                    </span>
                  )}
                </div>
              </div>
            </div>
          </header>

          {(hydrationError || csvError) && (
            <div className="rounded-2xl border border-rose-200/40 bg-rose-200/10 px-4 py-3 text-sm text-rose-100">
              {hydrationError || csvError}
            </div>
          )}

          {csvSummary && (
            <div className="rounded-2xl border border-emerald-200/30 bg-emerald-200/10 px-4 py-3 text-sm text-emerald-100">
              <p>{csvSummary.message}</p>
              {csvSummary.details && (
                <p className="mt-1 text-xs text-emerald-100/70">
                  {csvSummary.details}
                </p>
              )}
            </div>
          )}

          {ratesError && (
            <div className="rounded-2xl border border-amber-200/40 bg-amber-200/10 px-4 py-3 text-sm text-amber-100">
              {ratesError}
            </div>
          )}

          {ratesStale && !ratesError && (
            <div className="rounded-2xl border border-amber-200/40 bg-amber-200/10 px-4 py-3 text-sm text-amber-100">
              Using cached FX rates. Data may be out of date.
            </div>
          )}

          {lastMove && (
            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-ink-800/70 px-4 py-3 text-sm">
              <span className="text-mist-100/80">
                Moved expense to {lastMove.to}.
              </span>
              <button
                type="button"
                onClick={undoLastMove}
                className="rounded-full border border-white/10 px-3 py-1 text-xs text-white transition hover:border-white/30"
              >
                Undo
              </button>
            </div>
          )}

          {(showDashboard || showTransactions) && (
            <FiltersBar
              search={search}
              onSearchChange={setSearch}
              statusFilter={statusFilter}
              onStatusChange={setStatusFilter}
              categoryFilter={categoryFilter}
              onCategoryChange={setCategoryFilter}
              categories={categories}
              tagFilter={tagFilter}
              onTagChange={setTagFilter}
              tags={tags}
              baseCurrency={baseCurrency}
              onBaseCurrencyChange={setBaseCurrency}
              onExport={handleExport}
              onImport={handleImport}
            />
          )}

          {showDashboard && (
            <section className="grid gap-4 rounded-3xl border border-white/10 bg-ink-800/50 density-panel">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-xl font-semibold">Drag & drop board</h3>
                  <p className="text-sm text-mist-100/60">
                    Move expenses between stages with dnd-kit.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingExpense(null)
                    setDraftExpense(null)
                    setIsModalOpen(true)
                  }}
                  className="rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-ink-900 transition hover:bg-mist-100"
                >
                  Add expense
                </button>
              </div>

              <DragDropBoard
                expenses={visibleExpenses}
                onEditExpense={(expense) => {
                  setEditingExpense(expense)
                  setDraftExpense(null)
                  setIsModalOpen(true)
                }}
                onDuplicateExpense={(expense) => {
                  setEditingExpense(null)
                  setDraftExpense({
                    ...expense,
                    date: new Date().toISOString().slice(0, 10),
                  })
                  setIsModalOpen(true)
                }}
                onSplitExpense={(expense) => {
                  setEditingExpense(null)
                  setDraftExpense({
                    ...expense,
                    title: `Split: ${expense.title}`,
                    amount: Number((expense.amount / 2).toFixed(2)),
                    tags: Array.from(new Set([...expense.tags, 'split'])),
                    lineItems: [
                      {
                        id: crypto.randomUUID(),
                        label: 'Part A',
                        amount: Number((expense.amount / 2).toFixed(2)),
                      },
                      {
                        id: crypto.randomUUID(),
                        label: 'Part B',
                        amount: Number((expense.amount / 2).toFixed(2)),
                      },
                    ],
                    date: new Date().toISOString().slice(0, 10),
                  })
                  setIsModalOpen(true)
                }}
              />
            </section>
          )}

          {showTransactions && <TransactionsTable expenses={visibleExpenses} />}

          {(showDashboard || showInsights) && (
            <InsightsPanel
              cashflowData={cashflowData}
              categoryData={categoryData}
              trendData={trendData}
              alerts={alerts}
              varianceData={varianceData}
              cohortData={cohortData}
              anomalyThreshold={anomalyThreshold}
              onAnomalyThresholdChange={setAnomalyThreshold}
              periodComparison={periodComparison}
              cohortType={cohortType}
              onCohortTypeChange={setCohortType}
              cohortUsers={userIds}
              selectedUserId={selectedUserId}
              onUserChange={(userId) => {
                setSelectedUserId(userId)
                setCurrentUserId(userId)
              }}
            />
          )}

          {(showDashboard || showBudgets) && (
            <BudgetGoalsPanel
              budgets={budgets}
              goals={goals}
              categories={categories.length ? categories : ['General']}
              baseCurrency={baseCurrency}
              spendByCategory={spendByCategory}
              onAddBudget={addBudget}
              onDeleteBudget={deleteBudget}
              onAddGoal={addGoal}
              onUpdateGoal={updateGoal}
              onDeleteGoal={deleteGoal}
            />
          )}

          {showSettings && (
            <>
              <RulesPanel />
              <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/10 bg-ink-800/60 density-panel">
                <div>
                  <h3 className="text-lg font-semibold text-white">
                    Density mode
                  </h3>
                  <p className="text-sm text-mist-100/60">
                    Tune spacing for focus or overview.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDensity('comfortable')}
                    className={`rounded-2xl px-4 py-2 text-sm transition ${
                      density === 'comfortable'
                        ? 'bg-white text-ink-900'
                        : 'border border-white/10 text-mist-100/70'
                    }`}
                  >
                    Comfortable
                  </button>
                  <button
                    type="button"
                    onClick={() => setDensity('compact')}
                    className={`rounded-2xl px-4 py-2 text-sm transition ${
                      density === 'compact'
                        ? 'bg-white text-ink-900'
                        : 'border border-white/10 text-mist-100/70'
                    }`}
                  >
                    Compact
                  </button>
                </div>
              </section>

              <section className="rounded-3xl border border-white/10 bg-ink-800/60 density-panel">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-white">
                      Export integrity log
                    </h3>
                    <p className="text-sm text-mist-100/60">
                      Hash-chained exports for tamper evidence.
                    </p>
                  </div>
                  <span className="text-xs text-mist-100/60">
                    {exportLogs.length} entries
                  </span>
                </div>
                <div className="mt-4 grid gap-2 text-xs text-mist-100/70">
                  {exportLogs.length === 0 ? (
                    <p>No exports yet.</p>
                  ) : (
                    exportLogs.slice(0, 3).map((log) => (
                      <div
                        key={log.id}
                        className="rounded-2xl border border-white/10 bg-ink-700/40 px-3 py-2"
                      >
                        <p>{log.createdAt}</p>
                        <p>
                          {log.count} rows · hash {log.hash.slice(0, 12)}…
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </>
          )}
        </main>
      </div>

      <AddExpenseModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingExpense(null)
          setDraftExpense(null)
        }}
        expense={editingExpense}
        initialDraft={draftExpense}
      />
      <BankSyncModal
        isOpen={isBankModalOpen}
        onClose={() => setIsBankModalOpen(false)}
      />
      <ImportPreviewModal
        isOpen={Boolean(pendingImport)}
        onClose={() => setPendingImport(null)}
        onConfirm={confirmImport}
        summary={pendingImport?.summary ?? {
          fileName: '',
          totalRows: 0,
          imported: 0,
          skipped: 0,
          errors: [],
        }}
        preview={pendingImport?.preview ?? {
          matched: 0,
          categoryChanged: 0,
          tagsAdded: 0,
          accountAssigned: 0,
          topRules: [],
        }}
      />
    </div>
  )
}
