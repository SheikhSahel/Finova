import { beforeEach, describe, expect, it } from 'vitest'
import { useFinanceStore } from './useFinanceStore'

const baseExpense = {
  title: 'Test expense',
  amount: 42,
  currency: 'USD' as const,
  category: 'Food',
  date: '2026-02-10',
  status: 'planned' as const,
  reconcileStatus: 'pending' as const,
  tags: ['test'],
  userId: 'user-1',
  accountId: 'acct-1',
}

beforeEach(() => {
  useFinanceStore.setState({
    expenses: [],
    accounts: [],
    rules: [],
    budgets: [],
    goals: [],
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
    isHydrated: true,
    hydrationError: null,
  })
})

describe('useFinanceStore', () => {
  it('adds an expense', () => {
    useFinanceStore.getState().addExpense(baseExpense)
    const state = useFinanceStore.getState()
    expect(state.expenses).toHaveLength(1)
    expect(state.expenses[0].title).toBe('Test expense')
  })

  it('moves and undoes an expense', () => {
    useFinanceStore.getState().addExpense(baseExpense)
    const expenseId = useFinanceStore.getState().expenses[0].id

    useFinanceStore.getState().moveExpense(expenseId, 'active')
    expect(useFinanceStore.getState().expenses[0].status).toBe('active')
    expect(useFinanceStore.getState().lastMove).not.toBeNull()

    useFinanceStore.getState().undoLastMove()
    expect(useFinanceStore.getState().expenses[0].status).toBe('planned')
    expect(useFinanceStore.getState().lastMove).toBeNull()
  })

  it('imports expenses', () => {
    useFinanceStore.getState().importExpenses([
      { ...baseExpense, title: 'CSV 1' },
      { ...baseExpense, title: 'CSV 2' },
    ])

    const state = useFinanceStore.getState()
    expect(state.expenses).toHaveLength(2)
    expect(state.expenses[0].title).toBe('CSV 1')
  })
})
