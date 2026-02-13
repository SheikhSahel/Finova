import { useState } from 'react'
import type { Budget, CurrencyCode, Goal } from '../store/useFinanceStore'

type BudgetGoalsPanelProps = {
  budgets: Budget[]
  goals: Goal[]
  categories: string[]
  baseCurrency: CurrencyCode
  spendByCategory: Record<string, number>
  onAddBudget: (budget: Omit<Budget, 'id'>) => void
  onDeleteBudget: (id: string) => void
  onAddGoal: (goal: Omit<Goal, 'id'>) => void
  onUpdateGoal: (id: string, updates: Partial<Omit<Goal, 'id'>>) => void
  onDeleteGoal: (id: string) => void
}

export default function BudgetGoalsPanel({
  budgets,
  goals,
  categories,
  baseCurrency,
  spendByCategory,
  onAddBudget,
  onDeleteBudget,
  onAddGoal,
  onUpdateGoal,
  onDeleteGoal,
}: BudgetGoalsPanelProps) {
  const [budgetCategory, setBudgetCategory] = useState(categories[0] || 'General')
  const [budgetLimit, setBudgetLimit] = useState('')
  const [budgetPeriod, setBudgetPeriod] = useState<'weekly' | 'monthly'>('monthly')

  const [goalTitle, setGoalTitle] = useState('')
  const [goalTarget, setGoalTarget] = useState('')
  const [goalDeadline, setGoalDeadline] = useState('')

  const handleAddBudget = () => {
    const limit = Number.parseFloat(budgetLimit)
    if (!budgetCategory || Number.isNaN(limit) || limit <= 0) return

    onAddBudget({
      category: budgetCategory,
      limit,
      period: budgetPeriod,
      currency: baseCurrency,
    })

    setBudgetLimit('')
  }

  const handleAddGoal = () => {
    const target = Number.parseFloat(goalTarget)
    if (!goalTitle.trim() || Number.isNaN(target) || target <= 0) return

    onAddGoal({
      title: goalTitle.trim(),
      target,
      saved: 0,
      deadline: goalDeadline || undefined,
      currency: baseCurrency,
    })

    setGoalTitle('')
    setGoalTarget('')
    setGoalDeadline('')
  }

  return (
    <section className="grid gap-6 rounded-3xl border border-white/10 bg-ink-800/60 density-panel">
      <div>
        <h3 className="text-xl font-semibold text-white">Budgets & goals</h3>
        <p className="text-sm text-mist-100/60">
          Track category limits and longer-term savings targets.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-ink-800/80 density-card">
          <p className="text-sm font-medium text-white">Budgets</p>
          <div className="mt-4 grid gap-3">
            {budgets.length === 0 && (
              <p className="text-xs text-mist-100/60">No budgets yet.</p>
            )}
            {budgets.map((budget) => {
              const spent = spendByCategory[budget.category] || 0
              const percent = Math.min((spent / budget.limit) * 100, 100)
              const overBudget = spent > budget.limit
              const overBy = spent - budget.limit

              return (
                <div
                  key={budget.id}
                  className="rounded-2xl border border-white/10 bg-ink-700/50 p-3"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-white">{budget.category}</p>
                    <button
                      type="button"
                      onClick={() => onDeleteBudget(budget.id)}
                      className="text-xs text-mist-100/60 hover:text-white"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-mist-100/70">
                    <span>
                      {spent.toFixed(0)} / {budget.limit.toFixed(0)} {budget.currency}
                    </span>
                    <span>{budget.period}</span>
                  </div>
                  {overBudget && (
                    <p className="mt-2 text-xs text-rose-200">
                      Over by {overBy.toFixed(0)} {budget.currency}.
                    </p>
                  )}
                  <div className="mt-2 h-2 w-full rounded-full bg-white/10">
                    <div
                      className={`h-2 rounded-full ${
                        overBudget ? 'bg-rose-200' : 'bg-lime-400'
                      }`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-4 grid gap-3">
            <select
              value={budgetCategory}
              onChange={(event) => setBudgetCategory(event.target.value)}
              className="rounded-2xl border border-white/10 bg-ink-700 px-3 py-2 text-sm text-white"
            >
              {categories.map((category) => (
                <option key={category} value={category} className="bg-ink-800">
                  {category}
                </option>
              ))}
            </select>
            <input
              value={budgetLimit}
              onChange={(event) => setBudgetLimit(event.target.value)}
              placeholder="Budget limit"
              type="number"
              className="rounded-2xl border border-white/10 bg-ink-700 px-3 py-2 text-sm text-white"
            />
            <select
              value={budgetPeriod}
              onChange={(event) =>
                setBudgetPeriod(event.target.value as 'weekly' | 'monthly')
              }
              className="rounded-2xl border border-white/10 bg-ink-700 px-3 py-2 text-sm text-white"
            >
              <option value="weekly" className="bg-ink-800">
                Weekly
              </option>
              <option value="monthly" className="bg-ink-800">
                Monthly
              </option>
            </select>
            <button
              type="button"
              onClick={handleAddBudget}
              className="rounded-2xl bg-white px-3 py-2 text-sm font-semibold text-ink-900"
            >
              Add budget
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-ink-800/80 density-card">
          <p className="text-sm font-medium text-white">Goals</p>
          <div className="mt-4 grid gap-3">
            {goals.length === 0 && (
              <p className="text-xs text-mist-100/60">No goals yet.</p>
            )}
            {goals.map((goal) => {
              const percent = Math.min((goal.saved / goal.target) * 100, 100)
              const remaining = Math.max(goal.target - goal.saved, 0)
              return (
                <div
                  key={goal.id}
                  className="rounded-2xl border border-white/10 bg-ink-700/50 p-3"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-white">{goal.title}</p>
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(goal.id)}
                      className="text-xs text-mist-100/60 hover:text-white"
                    >
                      Remove
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-mist-100/70">
                    {goal.saved.toFixed(0)} / {goal.target.toFixed(0)} {goal.currency}
                  </p>
                  <div className="mt-2 h-2 w-full rounded-full bg-white/10">
                    <div
                      className="h-2 rounded-full bg-aqua-400"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-mist-100/60">
                    <span>{remaining.toFixed(0)} remaining</span>
                    {goal.deadline && <span>by {goal.deadline}</span>}
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      placeholder="Add amount"
                      className="flex-1 rounded-2xl border border-white/10 bg-ink-800 px-3 py-2 text-xs text-white"
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          const value = Number.parseFloat(
                            (event.target as HTMLInputElement).value,
                          )
                          if (!Number.isNaN(value) && value > 0) {
                            onUpdateGoal(goal.id, { saved: goal.saved + value })
                            ;(event.target as HTMLInputElement).value = ''
                          }
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={(event) => {
                        const input =
                          event.currentTarget.previousElementSibling as HTMLInputElement
                        const value = Number.parseFloat(input.value)
                        if (!Number.isNaN(value) && value > 0) {
                          onUpdateGoal(goal.id, { saved: goal.saved + value })
                          input.value = ''
                        }
                      }}
                      className="rounded-2xl border border-white/10 px-3 py-2 text-xs text-mist-100/80"
                    >
                      Add
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-4 grid gap-3">
            <input
              value={goalTitle}
              onChange={(event) => setGoalTitle(event.target.value)}
              placeholder="Goal title"
              className="rounded-2xl border border-white/10 bg-ink-700 px-3 py-2 text-sm text-white"
            />
            <input
              value={goalTarget}
              onChange={(event) => setGoalTarget(event.target.value)}
              placeholder="Target amount"
              type="number"
              className="rounded-2xl border border-white/10 bg-ink-700 px-3 py-2 text-sm text-white"
            />
            <input
              value={goalDeadline}
              onChange={(event) => setGoalDeadline(event.target.value)}
              type="date"
              className="rounded-2xl border border-white/10 bg-ink-700 px-3 py-2 text-sm text-white"
            />
            <button
              type="button"
              onClick={handleAddGoal}
              className="rounded-2xl bg-white px-3 py-2 text-sm font-semibold text-ink-900"
            >
              Add goal
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
