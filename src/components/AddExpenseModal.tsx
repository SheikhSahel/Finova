import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent as ReactKeyboardEvent, MouseEvent } from 'react'
import { useFinanceStore } from '../store/useFinanceStore'
import type {
  CurrencyCode,
  Expense,
  ExpenseStatus,
  LineItem,
} from '../store/useFinanceStore'

type AddExpenseModalProps = {
  isOpen: boolean
  onClose: () => void
  expense?: Expense | null
  initialDraft?: Partial<Omit<Expense, 'id' | 'order'>> | null
}

const categories = [
  'Housing',
  'Food',
  'Wellness',
  'Bills',
  'Travel',
  'Subscriptions',
]

const currencies: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'JPY']
const statuses: ExpenseStatus[] = ['planned', 'active', 'completed']
const intervals = ['weekly', 'monthly', 'yearly'] as const
const previewCount = 3

type LineItemDraft = {
  id: string
  label: string
  amount: string
}

const createLineItem = (): LineItemDraft => ({
  id: crypto.randomUUID(),
  label: '',
  amount: '',
})

const addMonths = (date: Date, months: number) => {
  const next = new Date(date)
  next.setMonth(next.getMonth() + months)
  return next
}

export default function AddExpenseModal({
  isOpen,
  onClose,
  expense,
  initialDraft,
}: AddExpenseModalProps) {
  const addExpense = useFinanceStore((state) => state.addExpense)
  const addSplitExpense = useFinanceStore((state) => state.addSplitExpense)
  const updateExpense = useFinanceStore((state) => state.updateExpense)
  const deleteExpense = useFinanceStore((state) => state.deleteExpense)
  const currentUserId = useFinanceStore((state) => state.currentUserId)
  const currentAccountId = useFinanceStore((state) => state.currentAccountId)
  const baseCurrency = useFinanceStore((state) => state.baseCurrency)
  const exchangeRates = useFinanceStore((state) => state.exchangeRates)
  const today = useMemo(() => new Date().toISOString().slice(0, 10), [])
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const firstInputRef = useRef<HTMLInputElement | null>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState<CurrencyCode>('USD')
  const [category, setCategory] = useState(categories[0])
  const [date, setDate] = useState(today)
  const [status, setStatus] = useState<ExpenseStatus>('planned')
  const [tagsInput, setTagsInput] = useState('')
  const [isRecurring, setIsRecurring] = useState(false)
  const [interval, setInterval] = useState<(typeof intervals)[number]>('monthly')
  const [nextDate, setNextDate] = useState(today)
  const [isSplit, setIsSplit] = useState(false)
  const [lineItems, setLineItems] = useState<LineItemDraft[]>([createLineItem()])
  const [touched, setTouched] = useState({ title: false, amount: false })
  const [touchedRecurring, setTouchedRecurring] = useState(false)
  const [touchedSplit, setTouchedSplit] = useState(false)
  const isEditing = Boolean(expense)

  useEffect(() => {
    if (!isOpen) return

    previousFocusRef.current = document.activeElement as HTMLElement
    document.body.style.overflow = 'hidden'

    const timer = window.setTimeout(() => {
      firstInputRef.current?.focus()
    }, 0)

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
      previousFocusRef.current?.focus()
    }
  }, [isOpen, onClose])

  useEffect(() => {
    if (!isOpen) return
    if (!expense) {
      setTitle(initialDraft?.title ?? '')
      setAmount(initialDraft?.amount ? String(initialDraft.amount) : '')
      setCurrency(initialDraft?.currency ?? 'USD')
      setCategory(initialDraft?.category ?? categories[0])
      setDate(initialDraft?.date ?? today)
      setStatus(initialDraft?.status ?? 'planned')
      setTagsInput(initialDraft?.tags?.join(', ') ?? '')
      setIsRecurring(Boolean(initialDraft?.recurring))
      setInterval(initialDraft?.recurring?.interval ?? 'monthly')
      setNextDate(initialDraft?.recurring?.nextDate ?? today)
      setIsSplit(Boolean(initialDraft?.lineItems?.length))
      setLineItems(
        initialDraft?.lineItems?.length
          ? initialDraft.lineItems.map((item) => ({
              id: item.id,
              label: item.label,
              amount: String(item.amount),
            }))
          : [createLineItem()],
      )
      setTouched({ title: false, amount: false })
      setTouchedRecurring(false)
      setTouchedSplit(false)
      return
    }

    setTitle(expense.title)
    setAmount(String(expense.amount))
    setCurrency(expense.currency)
    setCategory(expense.category)
    setDate(expense.date)
    setStatus(expense.status)
    setTagsInput(expense.tags.join(', '))
    setIsRecurring(Boolean(expense.recurring))
    setInterval(expense.recurring?.interval ?? 'monthly')
    setNextDate(expense.recurring?.nextDate ?? expense.date)
    setIsSplit(Boolean(expense.lineItems?.length))
    setLineItems(
      expense.lineItems?.length
        ? expense.lineItems.map((item) => ({
            id: item.id,
            label: item.label,
            amount: String(item.amount),
          }))
        : [createLineItem()],
    )
    setTouched({ title: false, amount: false })
    setTouchedRecurring(false)
    setTouchedSplit(false)
  }, [expense, initialDraft, isOpen, today])

  if (!isOpen) return null

  const parsedAmount = Number.parseFloat(amount)
  const titleError = !title.trim() ? 'Title is required.' : null
  const amountError =
    Number.isNaN(parsedAmount) || parsedAmount <= 0
      ? 'Enter a valid amount.'
      : null
  const nextDateError =
    isRecurring && !nextDate
      ? 'Next date is required.'
      : isRecurring && nextDate < date
        ? 'Next date must be on or after the start date.'
        : null
  const lineItemTotal = lineItems.reduce(
    (acc, item) => acc + Number.parseFloat(item.amount || '0'),
    0,
  )
  const lineItemCountError =
    isSplit && lineItems.length < 2 ? 'Add at least two line items.' : null
  const lineItemDetailsError = isSplit
    ? lineItems.some((item) => !item.label.trim() || !item.amount.trim())
      ? 'Each line item needs a label and amount.'
      : null
    : null
  const lineItemSumError =
    isSplit && Math.abs(lineItemTotal - parsedAmount) > 0.01
      ? 'Line items must add up to the total.'
      : null
  const isValid =
    !titleError &&
    !amountError &&
    !nextDateError &&
    !lineItemCountError &&
    !lineItemDetailsError &&
    !lineItemSumError

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setTouched({ title: true, amount: true })
    setTouchedRecurring(true)
    setTouchedSplit(true)
    if (!isValid) return

    const tags = tagsInput
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean)

    const resolvedLineItems: LineItem[] | undefined = isSplit
      ? lineItems.map((item) => ({
          id: item.id,
          label: item.label.trim(),
          amount: Number.parseFloat(item.amount),
        }))
      : undefined

    const payload = {
      title: title.trim(),
      amount: parsedAmount,
      currency,
      category,
      date,
      status,
      tags,
      lineItems: resolvedLineItems,
      recurring: isRecurring
        ? {
            interval,
            nextDate,
          }
        : undefined,
    }

    const addPayload = {
      ...payload,
      userId: currentUserId,
      accountId: currentAccountId,
    }

    if (expense) {
      updateExpense(expense.id, payload)
    } else if (isSplit && resolvedLineItems) {
      const { lineItems: _unused, ...parentPayload } = addPayload
      addSplitExpense(parentPayload, resolvedLineItems)
    } else {
      addExpense(addPayload)
    }
    onClose()
  }

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose()
  }

  const handleDialogKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab') return
    if (!dialogRef.current) return

    const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    )
    if (!focusable.length) return

    const first = focusable[0]
    const last = focusable[focusable.length - 1]

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const recurringPreview = useMemo(() => {
    if (!isRecurring || !nextDate) return []
    const baseDate = new Date(nextDate)
    if (Number.isNaN(baseDate.getTime())) return []

    return Array.from({ length: previewCount }, (_, index) => {
      if (index === 0) return nextDate
      const next =
        interval === 'weekly'
          ? new Date(baseDate.getTime() + 7 * 24 * 60 * 60 * 1000 * index)
          : interval === 'monthly'
            ? addMonths(baseDate, index)
            : addMonths(baseDate, index * 12)

      return next.toISOString().slice(0, 10)
    })
  }, [interval, isRecurring, nextDate])

  const previewAmounts = useMemo(() => {
    if (!isRecurring || !recurringPreview.length || Number.isNaN(parsedAmount)) {
      return []
    }
    const fromRate = exchangeRates[currency]
    const toRate = exchangeRates[baseCurrency]
    const convert = (value: number) =>
      fromRate && toRate ? (value / fromRate) * toRate : value

    return recurringPreview.map((dateItem) => ({
      date: dateItem,
      amount: parsedAmount,
      converted: convert(parsedAmount),
    }))
  }, [baseCurrency, currency, exchangeRates, parsedAmount, recurringPreview, isRecurring])

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-ink-900/80 p-6 backdrop-blur"
      onMouseDown={handleBackdropClick}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="expense-modal-title"
        onKeyDown={handleDialogKeyDown}
        className="w-full max-w-2xl rounded-3xl border border-white/10 bg-ink-800 p-6 text-white shadow-glow"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-mist-100/60">
              {isEditing ? 'Edit entry' : 'New entry'}
            </p>
            <h2 id="expense-modal-title" className="mt-2 text-2xl font-semibold">
              {isEditing ? 'Edit expense' : 'Add expense'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/10 px-3 py-1 text-sm text-mist-100/80 transition hover:border-white/30 hover:text-white"
          >
            Close
          </button>
        </div>

        <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
          <label className="grid gap-2 text-sm text-mist-100/70">
            Title
            <input
              ref={firstInputRef}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, title: true }))}
              placeholder="Electric bill"
              aria-invalid={Boolean(touched.title && titleError)}
              className="rounded-2xl border border-white/10 bg-ink-700 px-4 py-3 text-sm text-white placeholder:text-mist-100/40 focus:border-aqua-400 focus:outline-none"
            />
            {touched.title && titleError && (
              <span className="text-xs text-rose-200">{titleError}</span>
            )}
          </label>
          <label className="grid gap-2 text-sm text-mist-100/70">
            Amount
            <input
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, amount: true }))}
              placeholder="120"
              type="number"
              min="0"
              step="0.01"
              aria-invalid={Boolean(touched.amount && amountError)}
              className="rounded-2xl border border-white/10 bg-ink-700 px-4 py-3 text-sm text-white placeholder:text-mist-100/40 focus:border-aqua-400 focus:outline-none"
            />
            {touched.amount && amountError && (
              <span className="text-xs text-rose-200">{amountError}</span>
            )}
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm text-mist-100/70">
              Currency
              <select
                value={currency}
                onChange={(event) =>
                  setCurrency(event.target.value as CurrencyCode)
                }
                className="rounded-2xl border border-white/10 bg-ink-700 px-4 py-3 text-sm text-white focus:border-aqua-400 focus:outline-none"
              >
                {currencies.map((option) => (
                  <option key={option} value={option} className="bg-ink-800">
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-2 text-sm text-mist-100/70">
              Category
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="rounded-2xl border border-white/10 bg-ink-700 px-4 py-3 text-sm text-white focus:border-aqua-400 focus:outline-none"
              >
                {categories.map((option) => (
                  <option key={option} value={option} className="bg-ink-800">
                    {option}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm text-mist-100/70">
              Date
              <input
                value={date}
                onChange={(event) => setDate(event.target.value)}
                type="date"
                className="rounded-2xl border border-white/10 bg-ink-700 px-4 py-3 text-sm text-white focus:border-aqua-400 focus:outline-none"
              />
            </label>
            <label className="grid gap-2 text-sm text-mist-100/70">
              Status
              <select
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as ExpenseStatus)
                }
                className="rounded-2xl border border-white/10 bg-ink-700 px-4 py-3 text-sm text-white focus:border-aqua-400 focus:outline-none"
              >
                {statuses.map((option) => (
                  <option key={option} value={option} className="bg-ink-800">
                    {option}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="grid gap-2 text-sm text-mist-100/70">
            Tags (comma separated)
            <input
              value={tagsInput}
              onChange={(event) => setTagsInput(event.target.value)}
              placeholder="bills, fixed, utilities"
              className="rounded-2xl border border-white/10 bg-ink-700 px-4 py-3 text-sm text-white placeholder:text-mist-100/40 focus:border-aqua-400 focus:outline-none"
            />
          </label>

          <div className="rounded-2xl border border-white/10 bg-ink-700/70 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-white">Recurring</p>
                <p className="text-xs text-mist-100/60">
                  Automatically plan the next occurrence.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRecurring((prev) => !prev)}
                className={`relative h-7 w-12 rounded-full border border-white/20 transition ${
                  isRecurring ? 'bg-aqua-400/60' : 'bg-ink-800'
                }`}
                aria-pressed={isRecurring}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${
                    isRecurring ? 'left-6' : 'left-1'
                  }`}
                />
              </button>
            </div>
            {isRecurring && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="grid gap-2 text-sm text-mist-100/70">
                  Interval
                  <select
                    value={interval}
                    onChange={(event) =>
                      setInterval(event.target.value as (typeof intervals)[number])
                    }
                    className="rounded-2xl border border-white/10 bg-ink-800 px-4 py-3 text-sm text-white focus:border-aqua-400 focus:outline-none"
                  >
                    {intervals.map((option) => (
                      <option key={option} value={option} className="bg-ink-800">
                        {option}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-2 text-sm text-mist-100/70">
                  Next date
                  <input
                    value={nextDate}
                    onChange={(event) => setNextDate(event.target.value)}
                    onBlur={() => setTouchedRecurring(true)}
                    type="date"
                    className="rounded-2xl border border-white/10 bg-ink-800 px-4 py-3 text-sm text-white focus:border-aqua-400 focus:outline-none"
                  />
                  {touchedRecurring && nextDateError && (
                    <span className="text-xs text-rose-200">
                      {nextDateError}
                    </span>
                  )}
                </label>
                <div className="grid gap-2 text-sm text-mist-100/70">
                  Preview
                  <div className="rounded-2xl border border-white/10 bg-ink-800 px-4 py-3 text-xs text-mist-100/70">
                    {previewAmounts.length ? (
                      <div className="grid gap-1">
                        {previewAmounts.map((item) => (
                          <span key={item.date}>
                            {item.date} · {currency} {item.amount.toFixed(2)}
                            {baseCurrency !== currency && (
                              <span className="text-mist-100/50">
                                {' '}(~{baseCurrency} {item.converted.toFixed(2)})
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span>Enter a next date to preview.</span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-ink-700/70 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-white">Split transaction</p>
                <p className="text-xs text-mist-100/60">
                  Create line items that sum to the total.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsSplit((prev) => !prev)
                  setTouchedSplit(true)
                }}
                className={`relative h-7 w-12 rounded-full border border-white/20 transition ${
                  isSplit ? 'bg-lime-400/60' : 'bg-ink-800'
                }`}
                aria-pressed={isSplit}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${
                    isSplit ? 'left-6' : 'left-1'
                  }`}
                />
              </button>
            </div>

            {isSplit && (
              <div className="mt-4 grid gap-3">
                {lineItems.map((item, index) => (
                  <div key={item.id} className="grid gap-3 sm:grid-cols-[2fr_1fr_auto]">
                    <input
                      value={item.label}
                      onChange={(event) => {
                        const next = [...lineItems]
                        next[index] = { ...item, label: event.target.value }
                        setLineItems(next)
                      }}
                      placeholder="Line item"
                      className="rounded-2xl border border-white/10 bg-ink-800 px-3 py-2 text-sm text-white"
                    />
                    <input
                      value={item.amount}
                      onChange={(event) => {
                        const next = [...lineItems]
                        next[index] = { ...item, amount: event.target.value }
                        setLineItems(next)
                      }}
                      placeholder="Amount"
                      type="number"
                      min="0"
                      step="0.01"
                      className="rounded-2xl border border-white/10 bg-ink-800 px-3 py-2 text-sm text-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setLineItems((items) =>
                          items.length > 1
                            ? items.filter((entry) => entry.id !== item.id)
                            : items,
                        )
                      }
                      className="rounded-2xl border border-white/10 px-3 py-2 text-xs text-mist-100/80"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setLineItems((items) => [...items, createLineItem()])}
                  className="rounded-2xl border border-white/10 px-3 py-2 text-sm text-mist-100/80"
                >
                  Add line item
                </button>
                <div className="text-xs text-mist-100/60">
                  Total: {lineItemTotal.toFixed(2)}
                </div>
                {touchedSplit && lineItemCountError && (
                  <span className="text-xs text-rose-200">{lineItemCountError}</span>
                )}
                {touchedSplit && lineItemDetailsError && (
                  <span className="text-xs text-rose-200">{lineItemDetailsError}</span>
                )}
                {touchedSplit && lineItemSumError && (
                  <span className="text-xs text-rose-200">{lineItemSumError}</span>
                )}
              </div>
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            {isEditing ? (
              <button
                type="button"
                onClick={() => {
                  if (expense) deleteExpense(expense.id)
                  onClose()
                }}
                className="rounded-2xl border border-rose-200/30 px-4 py-3 text-sm font-semibold text-rose-200 transition hover:border-rose-200/60"
              >
                Delete
              </button>
            ) : (
              <span className="text-xs text-mist-100/60">
                Tip: use tags to group similar expenses.
              </span>
            )}
            <button
              type="submit"
              disabled={!isValid}
              className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-ink-900 transition hover:bg-mist-100 disabled:cursor-not-allowed disabled:bg-white/60"
            >
              {isEditing ? 'Save changes' : 'Add expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
