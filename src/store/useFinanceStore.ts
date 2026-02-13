import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { applyRules } from '../utils/rules'

export type ExpenseStatus = 'planned' | 'active' | 'completed'
export type ReconcileStatus = 'pending' | 'matched' | 'reviewed'
export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'JPY'
export type RecurringRule = {
  interval: 'weekly' | 'monthly' | 'yearly'
  nextDate: string
}

export type ExpenseProvenance = {
  source: 'manual' | 'csv'
  importedAt?: string
  fileName?: string
  createdAt?: string
}

export type LineItem = {
  id: string
  label: string
  amount: number
}

export type Expense = {
  id: string
  title: string
  amount: number
  currency: CurrencyCode
  category: string
  date: string
  status: ExpenseStatus
  reconcileStatus: ReconcileStatus
  tags: string[]
  order: number
  userId: string
  accountId: string
  parentId?: string
  provenance?: ExpenseProvenance
  lineItems?: LineItem[]
  recurring?: RecurringRule
}

export type Account = {
  id: string
  name: string
  institution: string
  currency: CurrencyCode
  balance: number
}

export type Rule = {
  id: string
  name: string
  keywords: string[]
  category?: string
  tags?: string[]
  accountId?: string
}

export type Budget = {
  id: string
  category: string
  limit: number
  period: 'weekly' | 'monthly'
  currency: CurrencyCode
}

export type Goal = {
  id: string
  title: string
  target: number
  saved: number
  deadline?: string
  currency: CurrencyCode
}

export type ExportLog = {
  id: string
  createdAt: string
  count: number
  hash: string
  previousHash?: string
}

type LastMove = {
  id: string
  from: ExpenseStatus
  to: ExpenseStatus
} | null

type FinanceState = {
  expenses: Expense[]
  accounts: Account[]
  rules: Rule[]
  budgets: Budget[]
  goals: Goal[]
  exportLogs: ExportLog[]
  currentUserId: string
  currentAccountId: string
  baseCurrency: CurrencyCode
  exchangeRates: Record<CurrencyCode, number>
  exchangeRateHistory: Record<string, Record<CurrencyCode, number>>
  lastMove: LastMove
  isHydrated: boolean
  hydrationError: string | null
  addExpense: (expense: Omit<Expense, 'id' | 'order' | 'reconcileStatus'>) => void
  addSplitExpense: (
    parent: Omit<Expense, 'id' | 'order' | 'lineItems' | 'parentId' | 'reconcileStatus'>,
    lineItems: LineItem[],
  ) => void
  updateExpense: (id: string, updates: Partial<Omit<Expense, 'id'>>) => void
  deleteExpense: (id: string) => void
  importExpenses: (
    expenses: Omit<Expense, 'id' | 'order'>[],
    meta?: { fileName?: string; userId?: string; accountId?: string },
  ) => void
  moveExpense: (id: string, status: ExpenseStatus) => void
  reorderExpenses: (status: ExpenseStatus, orderedIds: string[]) => void
  undoLastMove: () => void
  clearLastMove: () => void
  addBudget: (budget: Omit<Budget, 'id'>) => void
  updateBudget: (id: string, updates: Partial<Omit<Budget, 'id'>>) => void
  deleteBudget: (id: string) => void
  addGoal: (goal: Omit<Goal, 'id'>) => void
  updateGoal: (id: string, updates: Partial<Omit<Goal, 'id'>>) => void
  deleteGoal: (id: string) => void
  addExportLog: (log: ExportLog) => void
  setCurrentUserId: (userId: string) => void
  setCurrentAccountId: (accountId: string) => void
  setBaseCurrency: (currency: CurrencyCode) => void
  addRule: (rule: Rule) => void
  deleteRule: (ruleId: string) => void
  recordExchangeRates: (
    date: string,
    rates: Record<CurrencyCode, number>,
  ) => void
  setHydrated: (value: boolean) => void
  setHydrationError: (message: string | null) => void
}

const createId = (prefix: string) => `${prefix}-${crypto.randomUUID()}`

const seedExpenses: Expense[] = [
  {
    id: 'exp-1',
    title: 'Rent - Downtown Loft',
    amount: 1280,
    currency: 'USD',
    category: 'Housing',
    date: '2026-02-01',
    status: 'planned',
    reconcileStatus: 'pending',
    tags: ['housing', 'fixed'],
    order: 4,
    userId: 'user-1',
    accountId: 'acct-1',
  },
  {
    id: 'exp-2',
    title: 'Groceries - Market Run',
    amount: 142.5,
    currency: 'USD',
    category: 'Food',
    date: '2026-02-06',
    status: 'active',
    reconcileStatus: 'matched',
    tags: ['weekly'],
    order: 3,
    userId: 'user-1',
    accountId: 'acct-1',
  },
  {
    id: 'exp-3',
    title: 'Gym Membership',
    amount: 59,
    currency: 'USD',
    category: 'Wellness',
    date: '2026-02-04',
    status: 'active',
    reconcileStatus: 'reviewed',
    tags: ['subscription'],
    order: 2,
    userId: 'user-1',
    accountId: 'acct-2',
    recurring: {
      interval: 'monthly',
      nextDate: '2026-03-04',
    },
  },
  {
    id: 'exp-4',
    title: 'Utilities',
    amount: 210,
    currency: 'USD',
    category: 'Bills',
    date: '2026-02-03',
    status: 'completed',
    reconcileStatus: 'reviewed',
    tags: ['fixed'],
    order: 1,
    userId: 'user-1',
    accountId: 'acct-1',
  },
]

const seedAccounts: Account[] = [
  {
    id: 'acct-1',
    name: 'Everyday Checking',
    institution: 'Nova Bank',
    currency: 'USD',
    balance: 5820.45,
  },
  {
    id: 'acct-2',
    name: 'Rewards Credit',
    institution: 'Orbit Card',
    currency: 'USD',
    balance: -1260.2,
  },
]

const seedRules: Rule[] = [
  {
    id: 'rule-1',
    name: 'Grocery keywords',
    keywords: ['grocery', 'market', 'supermart'],
    category: 'Food',
    tags: ['essentials'],
  },
  {
    id: 'rule-2',
    name: 'Ride share',
    keywords: ['uber', 'lyft', 'cab'],
    category: 'Travel',
    tags: ['commute'],
  },
  {
    id: 'rule-3',
    name: 'Gym + fitness',
    keywords: ['gym', 'fitness', 'studio'],
    category: 'Wellness',
    tags: ['subscription'],
  },
]

const seedBudgets: Budget[] = [
  {
    id: 'budget-1',
    category: 'Food',
    limit: 480,
    period: 'monthly',
    currency: 'USD',
  },
  {
    id: 'budget-2',
    category: 'Wellness',
    limit: 180,
    period: 'monthly',
    currency: 'USD',
  },
]

const seedGoals: Goal[] = [
  {
    id: 'goal-1',
    title: 'Emergency fund',
    target: 5000,
    saved: 2150,
    deadline: '2026-09-01',
    currency: 'USD',
  },
]

export const useFinanceStore = create<FinanceState>()(
  persist(
    (set) => ({
      expenses: seedExpenses,
      accounts: seedAccounts,
      rules: seedRules,
      budgets: seedBudgets,
      goals: seedGoals,
      exportLogs: [],
      currentUserId: 'user-1',
      currentAccountId: 'acct-1',
      baseCurrency: 'USD',
      exchangeRates: {
        USD: 1,
        EUR: 1.08,
        GBP: 1.27,
        JPY: 0.007,
      },
      exchangeRateHistory: {},
      lastMove: null,
      isHydrated: false,
      hydrationError: null,
      setHydrated: (value) => set({ isHydrated: value }),
      setHydrationError: (message) => set({ hydrationError: message }),
      addExpense: (expense) =>
        set((state) => {
          const withRules = applyRules(expense, state.rules)
          const nextExpense: Expense = {
            ...withRules,
            id: createId('exp'),
            order: Date.now(),
            userId: withRules.userId ?? state.currentUserId,
            accountId: withRules.accountId || state.currentAccountId,
            reconcileStatus: 'pending',
            provenance:
              withRules.provenance ??
              ({
                source: 'manual',
                createdAt: new Date().toISOString(),
              } satisfies ExpenseProvenance),
          }
          return {
            expenses: [nextExpense, ...state.expenses],
          }
        }),
      addSplitExpense: (parent, lineItems) =>
        set((state) => {
          const parentWithRules = applyRules(parent, state.rules)
          const parentId = createId('exp')
          const childExpenses: Expense[] = lineItems.map((item) => ({
            id: createId('exp'),
            title: `${parentWithRules.title}: ${item.label}`,
            amount: item.amount,
            currency: parentWithRules.currency,
            category: parentWithRules.category,
            date: parentWithRules.date,
            status: parentWithRules.status,
            reconcileStatus: 'pending',
            tags: [...parentWithRules.tags, 'split-child'],
            order: Date.now(),
            userId: parentWithRules.userId ?? state.currentUserId,
            accountId:
              parentWithRules.accountId || state.currentAccountId,
            parentId,
            provenance: parentWithRules.provenance,
          }))

          const parentExpense: Expense = {
            ...parentWithRules,
            id: parentId,
            order: Date.now(),
            userId: parentWithRules.userId ?? state.currentUserId,
            accountId:
              parentWithRules.accountId || state.currentAccountId,
            reconcileStatus: 'pending',
            lineItems,
            provenance:
              parentWithRules.provenance ??
              ({
                source: 'manual',
                createdAt: new Date().toISOString(),
              } satisfies ExpenseProvenance),
          }

          return {
            expenses: [parentExpense, ...childExpenses, ...state.expenses],
          }
        }),
      updateExpense: (id, updates) =>
        set((state) => {
          const target = state.expenses.find((expense) => expense.id === id)
          const shouldUpdateChildren = Boolean(target?.lineItems?.length)
          const childFields: Partial<Expense> = {
            status: updates.status,
            date: updates.date,
            category: updates.category,
            currency: updates.currency,
          }

          return {
            expenses: state.expenses.map((expense) => {
              if (expense.id === id) {
                return { ...expense, ...updates }
              }
              if (shouldUpdateChildren && expense.parentId === id) {
                return { ...expense, ...childFields }
              }
              return expense
            }),
          }
        }),
      deleteExpense: (id) =>
        set((state) => ({
          expenses: state.expenses.filter(
            (expense) => expense.id !== id && expense.parentId !== id,
          ),
        })),
      importExpenses: (expenses, meta) =>
        set((state) => {
          const importedExpenses: Expense[] = expenses.map((expense) => {
            const withRules = applyRules(expense, state.rules)
            return {
              ...withRules,
              id: createId('exp'),
              order: Date.now(),
              userId: withRules.userId ?? meta?.userId ?? state.currentUserId,
              accountId:
                withRules.accountId || meta?.accountId || state.currentAccountId,
              reconcileStatus: withRules.reconcileStatus ?? 'pending',
              provenance:
                withRules.provenance ??
                ({
                  source: 'csv',
                  importedAt: new Date().toISOString(),
                  fileName: meta?.fileName,
                } satisfies ExpenseProvenance),
            }
          })

          return {
            expenses: [...importedExpenses, ...state.expenses],
          }
        }),
      moveExpense: (id, status) =>
        set((state) => {
          const current = state.expenses.find((expense) => expense.id === id)
          if (!current || current.status === status) return state
          const updateChildren = Boolean(current.lineItems?.length)

          const nextOrder =
            Math.max(
              0,
              ...state.expenses
                .filter((expense) => expense.status === status)
                .map((expense) => expense.order),
            ) + 1

          return {
            expenses: state.expenses.map((expense) =>
              expense.id === id
                ? { ...expense, status, order: nextOrder }
                : updateChildren && expense.parentId === id
                  ? { ...expense, status }
                  : expense,
            ),
            lastMove: { id, from: current.status, to: status },
          }
        }),
      reorderExpenses: (status, orderedIds) =>
        set((state) => {
          const orderMap = new Map(
            orderedIds.map((id, index) => [id, orderedIds.length - index]),
          )

          return {
            expenses: state.expenses.map((expense) =>
              expense.status === status && orderMap.has(expense.id)
                ? { ...expense, order: orderMap.get(expense.id) ?? expense.order }
                : expense,
            ),
          }
        }),
      undoLastMove: () =>
        set((state) => {
          if (!state.lastMove) return state
          return {
            expenses: state.expenses.map((expense) =>
              expense.id === state.lastMove?.id
                ? { ...expense, status: state.lastMove.from }
                : expense,
            ),
            lastMove: null,
          }
        }),
      clearLastMove: () => set({ lastMove: null }),
      addBudget: (budget) =>
        set((state) => ({
          budgets: [{ ...budget, id: createId('budget') }, ...state.budgets],
        })),
      updateBudget: (id, updates) =>
        set((state) => ({
          budgets: state.budgets.map((budget) =>
            budget.id === id ? { ...budget, ...updates } : budget,
          ),
        })),
      deleteBudget: (id) =>
        set((state) => ({
          budgets: state.budgets.filter((budget) => budget.id !== id),
        })),
      addGoal: (goal) =>
        set((state) => ({
          goals: [{ ...goal, id: createId('goal') }, ...state.goals],
        })),
      updateGoal: (id, updates) =>
        set((state) => ({
          goals: state.goals.map((goal) =>
            goal.id === id ? { ...goal, ...updates } : goal,
          ),
        })),
      deleteGoal: (id) =>
        set((state) => ({
          goals: state.goals.filter((goal) => goal.id !== id),
        })),
      addExportLog: (log) =>
        set((state) => ({
          exportLogs: [log, ...state.exportLogs].slice(0, 20),
        })),
      setCurrentUserId: (userId) => set({ currentUserId: userId }),
      setCurrentAccountId: (accountId) => set({ currentAccountId: accountId }),
      setBaseCurrency: (currency) => set({ baseCurrency: currency }),
      addRule: (rule) =>
        set((state) => ({
          rules: [rule, ...state.rules],
        })),
      deleteRule: (ruleId) =>
        set((state) => ({
          rules: state.rules.filter((rule) => rule.id !== ruleId),
        })),
      recordExchangeRates: (date, rates) =>
        set((state) => ({
          exchangeRates: rates,
          exchangeRateHistory: {
            ...state.exchangeRateHistory,
            [date]: rates,
          },
        })),
    }),
    {
      name: 'finance-tracker-v1',
      partialize: (state) => ({
        expenses: state.expenses,
        budgets: state.budgets,
        goals: state.goals,
        exportLogs: state.exportLogs,
        baseCurrency: state.baseCurrency,
        exchangeRates: state.exchangeRates,
        exchangeRateHistory: state.exchangeRateHistory,
      }),
      onRehydrateStorage: () => (state, error) => {
        if (error) {
          state?.setHydrationError('Unable to load saved data.')
        }
        state?.setHydrated(true)
      },
    },
  ),
)
