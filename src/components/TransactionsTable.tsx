import { useMemo } from 'react'
import { useFinanceStore } from '../store/useFinanceStore'
import type {
  CurrencyCode,
  Expense,
  ExpenseStatus,
  ReconcileStatus,
} from '../store/useFinanceStore'

type TransactionsTableProps = {
  expenses: Expense[]
}

const currencySymbols: Record<CurrencyCode, string> = {
  USD: '$',
  EUR: 'EUR ',
  GBP: 'GBP ',
  JPY: 'JPY ',
}

const statusStyles: Record<ExpenseStatus, string> = {
  planned: 'border-white/10 text-mist-100/70',
  active: 'border-aqua-400/40 text-aqua-300',
  completed: 'border-lime-400/40 text-lime-300',
}

const reconcileStyles: Record<ReconcileStatus, string> = {
  pending: 'border-white/10 text-mist-100/70',
  matched: 'border-aqua-400/40 text-aqua-300',
  reviewed: 'border-lime-400/40 text-lime-300',
}

export default function TransactionsTable({ expenses }: TransactionsTableProps) {
  const updateExpense = useFinanceStore((state) => state.updateExpense)
  const rows = useMemo(() => {
    return [...expenses].sort((a, b) => b.date.localeCompare(a.date))
  }, [expenses])

  return (
    <section className="rounded-3xl border border-white/10 bg-ink-800/60 density-panel">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-white">Transactions</h3>
          <p className="text-sm text-mist-100/60">
            All activity for the selected account.
          </p>
        </div>
        <span className="text-xs text-mist-100/60">{rows.length} items</span>
      </div>

      {rows.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-white/10 px-4 py-6 text-sm text-mist-100/70">
          No transactions yet. Add a new expense to get started.
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-[0.2em] text-mist-100/50">
              <tr>
                <th scope="col" className="px-3 py-2">
                  Date
                </th>
                <th scope="col" className="px-3 py-2">
                  Title
                </th>
                <th scope="col" className="px-3 py-2">
                  Category
                </th>
                <th scope="col" className="px-3 py-2">
                  Status
                </th>
                <th scope="col" className="px-3 py-2">
                  Reconcile
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {rows.map((expense) => (
                <tr key={expense.id} className="text-mist-100/80">
                  <td className="px-3 py-3 text-xs text-mist-100/60">
                    {expense.date}
                  </td>
                  <td className="px-3 py-3 font-medium text-white">
                    {expense.title}
                  </td>
                  <td className="px-3 py-3">
                    <span className="rounded-full border border-white/10 px-2 py-1 text-xs">
                      {expense.category}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`rounded-full border px-2 py-1 text-xs ${
                        statusStyles[expense.status]
                      }`}
                    >
                      {expense.status}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2 py-1 text-xs ${
                          reconcileStyles[expense.reconcileStatus]
                        }`}
                      >
                        {expense.reconcileStatus}
                      </span>
                      <div className="flex items-center gap-1">
                        {(['pending', 'matched', 'reviewed'] as ReconcileStatus[]).map(
                          (status) => (
                            <button
                              key={`${expense.id}-${status}`}
                              type="button"
                              onClick={() =>
                                updateExpense(expense.id, {
                                  reconcileStatus: status,
                                })
                              }
                              className={`rounded-full border px-2 py-1 text-[10px] uppercase tracking-[0.2em] transition ${
                                expense.reconcileStatus === status
                                  ? 'border-white/40 text-white'
                                  : 'border-white/10 text-mist-100/60 hover:border-white/30 hover:text-white'
                              }`}
                            >
                              {status.slice(0, 1)}
                            </button>
                          ),
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-right font-semibold text-white">
                    {currencySymbols[expense.currency]}
                    {expense.amount.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
