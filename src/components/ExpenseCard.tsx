import { forwardRef, useMemo } from 'react'
import type { ComponentPropsWithoutRef } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { CurrencyCode, Expense } from '../store/useFinanceStore'

type ExpenseCardProps = {
  expense: Expense
  onEdit?: (expense: Expense) => void
  onDuplicate?: (expense: Expense) => void
  onSplit?: (expense: Expense) => void
}

type ExpenseCardViewProps = {
  expense: Expense
  showHint?: boolean
  showActions?: boolean
  onEdit?: (expense: Expense) => void
  onDuplicate?: (expense: Expense) => void
  onSplit?: (expense: Expense) => void
} & ComponentPropsWithoutRef<'article'>

const categoryColors: Record<string, string> = {
  Housing: 'bg-aqua-400/15 text-aqua-400',
  Food: 'bg-lime-400/15 text-lime-400',
  Wellness: 'bg-white/10 text-mist-100',
  Bills: 'bg-white/10 text-mist-100',
  Travel: 'bg-aqua-400/15 text-aqua-400',
  Subscriptions: 'bg-lime-400/15 text-lime-400',
}

const currencySymbols: Record<CurrencyCode, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
}

export const ExpenseCardView = forwardRef<HTMLElement, ExpenseCardViewProps>(
  function ExpenseCardView(
    {
      expense,
      className,
      showHint = true,
      showActions = true,
      onEdit,
      onDuplicate,
      onSplit,
      ...rest
    },
    ref,
  ) {
    const badgeClass = useMemo(() => {
      return (
        categoryColors[expense.category] || 'bg-white/10 text-mist-100/80'
      )
    }, [expense.category])

    return (
      <article ref={ref} className={className} {...rest}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-white">{expense.title}</p>
          <p className="mt-1 text-xs text-mist-100/60">{expense.date}</p>
        </div>
        <div className="flex items-center gap-2">
          {showActions && (
            <div className="flex items-center gap-1">
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(expense)}
                  onPointerDown={(event) => event.stopPropagation()}
                  className="rounded-full border border-white/10 px-2 py-1 text-xs text-mist-100/70 transition hover:border-white/30 hover:text-white"
                >
                  Edit
                </button>
              )}
              {onDuplicate && (
                <button
                  type="button"
                  onClick={() => onDuplicate(expense)}
                  onPointerDown={(event) => event.stopPropagation()}
                  className="rounded-full border border-white/10 px-2 py-1 text-xs text-mist-100/70 transition hover:border-white/30 hover:text-white"
                >
                  Duplicate
                </button>
              )}
              {onSplit && (
                <button
                  type="button"
                  onClick={() => onSplit(expense)}
                  onPointerDown={(event) => event.stopPropagation()}
                  className="rounded-full border border-white/10 px-2 py-1 text-xs text-mist-100/70 transition hover:border-white/30 hover:text-white"
                >
                  Split
                </button>
              )}
            </div>
          )}
          <span className="text-base font-semibold text-white">
            {currencySymbols[expense.currency]}
            {expense.amount.toFixed(2)}
          </span>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-3 py-1 text-xs ${badgeClass}`}>
          {expense.category}
        </span>
        {expense.tags.map((tag, index) => (
          <span
            key={`${tag}-${index}`}
            className="rounded-full border border-white/10 px-3 py-1 text-xs text-mist-100/70"
          >
            #{tag}
          </span>
        ))}
        {expense.recurring && (
          <span className="rounded-full border border-aqua-400/40 px-3 py-1 text-xs text-aqua-400">
            {expense.recurring.interval}
          </span>
        )}
        {expense.lineItems?.length ? (
          <span className="rounded-full border border-lime-400/30 px-3 py-1 text-xs text-lime-400">
            Split ({expense.lineItems.length})
          </span>
        ) : null}
        {expense.provenance?.source === 'csv' && (
          <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-mist-100/70">
            CSV import
          </span>
        )}
        {showHint && (
          <span className="ml-auto text-xs text-mist-100/60">Drag to move</span>
        )}
      </div>
      </article>
    )
  },
)

ExpenseCardView.displayName = 'ExpenseCardView'

export default function ExpenseCard({
  expense,
  onEdit,
  onDuplicate,
  onSplit,
}: ExpenseCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
    isOver,
  } = useSortable({ id: expense.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <ExpenseCardView
      expense={expense}
      onEdit={onEdit}
      onDuplicate={onDuplicate}
      onSplit={onSplit}
      showHint
      showActions
      {...attributes}
      {...listeners}
      style={style}
      className={`cursor-grab rounded-2xl border border-white/10 bg-ink-800/70 shadow-soft backdrop-blur transition-transform duration-200 active:cursor-grabbing density-card ${
        isDragging ? 'opacity-70' : 'opacity-100'
      } ${isOver ? 'ring-2 ring-lime-400/40' : ''}`}
      ref={setNodeRef}
    />
  )
}
