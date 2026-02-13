import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { useDroppable } from '@dnd-kit/core'
import { useMemo, useState } from 'react'
import ExpenseCard, { ExpenseCardView } from './ExpenseCard'
import { useFinanceStore } from '../store/useFinanceStore'
import type { Expense, ExpenseStatus } from '../store/useFinanceStore'

type ColumnConfig = {
  key: ExpenseStatus
  title: string
  helper: string
}

const columns: ColumnConfig[] = [
  { key: 'planned', title: 'Planned', helper: 'Queue for upcoming' },
  { key: 'active', title: 'In Flow', helper: 'Spending this week' },
  { key: 'completed', title: 'Completed', helper: 'Already settled' },
]

type ColumnProps = {
  column: ColumnConfig
  expenseIds: string[]
  expenses: Expense[]
  onEditExpense: (expense: Expense) => void
  onDuplicateExpense: (expense: Expense) => void
  onSplitExpense: (expense: Expense) => void
}

function Column({
  column,
  expenseIds,
  expenses,
  onEditExpense,
  onDuplicateExpense,
  onSplitExpense,
}: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: column.key })
  const columnExpenses = expenses.filter(
    (expense) => expense.status === column.key,
  )

  return (
    <div
      ref={setNodeRef}
      className={`flex min-h-[320px] flex-col gap-4 rounded-3xl border border-white/10 bg-ink-800/60 transition density-card ${
        isOver ? 'ring-2 ring-aqua-400/40 bg-ink-700/70' : ''
      }`}
    >
      <div>
        <h3 className="text-lg font-semibold text-white">{column.title}</h3>
        <p className="text-xs text-mist-100/60">{column.helper}</p>
      </div>

      <SortableContext
        items={expenseIds}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex flex-1 flex-col gap-3">
          {columnExpenses.map((expense) => (
            <ExpenseCard
              key={expense.id}
              expense={expense}
              onEdit={onEditExpense}
              onDuplicate={onDuplicateExpense}
              onSplit={onSplitExpense}
            />
          ))}
          {columnExpenses.length === 0 && (
            <div className="flex flex-1 items-center justify-center rounded-2xl border border-dashed border-white/10 px-4 py-6 text-xs text-mist-100/60">
              Drop expenses here
            </div>
          )}
        </div>
      </SortableContext>
    </div>
  )
}

type DragDropBoardProps = {
  expenses: Expense[]
  onEditExpense: (expense: Expense) => void
  onDuplicateExpense: (expense: Expense) => void
  onSplitExpense: (expense: Expense) => void
}

export default function DragDropBoard({
  expenses,
  onEditExpense,
  onDuplicateExpense,
  onSplitExpense,
}: DragDropBoardProps) {
  const moveExpense = useFinanceStore((state) => state.moveExpense)
  const reorderExpenses = useFinanceStore((state) => state.reorderExpenses)
  const [activeId, setActiveId] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { delay: 120, tolerance: 8, distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const orderedByColumn = useMemo(() => {
    return columns.reduce<Record<ExpenseStatus, Expense[]>>(
      (acc, column) => {
        acc[column.key] = expenses
          .filter((expense) => expense.status === column.key)
          .sort((a, b) => b.order - a.order)
        return acc
      },
      {
        planned: [],
        active: [],
        completed: [],
      },
    )
  }, [expenses])

  const itemsByColumn = useMemo(() => {
    return {
      planned: orderedByColumn.planned.map((expense) => expense.id),
      active: orderedByColumn.active.map((expense) => expense.id),
      completed: orderedByColumn.completed.map((expense) => expense.id),
    }
  }, [orderedByColumn])

  const activeExpense = useMemo(() => {
    if (!activeId) return null
    return expenses.find((expense) => expense.id === activeId) || null
  }, [activeId, expenses])

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={({ active }) => setActiveId(String(active.id))}
      onDragCancel={() => setActiveId(null)}
      onDragEnd={({ active, over }) => {
        if (!over || active.id === over.id) {
          setActiveId(null)
          return
        }

        const fromColumn = columns.find((column) =>
          itemsByColumn[column.key].includes(String(active.id)),
        )
        const toColumn = columns.find(
          (column) =>
            itemsByColumn[column.key].includes(String(over.id)) ||
            column.key === over.id,
        )

        if (!fromColumn || !toColumn) return

        if (fromColumn.key !== toColumn.key) {
          moveExpense(String(active.id), toColumn.key)
        } else {
          const ordered = itemsByColumn[fromColumn.key]
          const oldIndex = ordered.indexOf(String(active.id))
          const newIndex = ordered.indexOf(String(over.id))
          if (oldIndex !== -1 && newIndex !== -1) {
            const reordered = arrayMove(ordered, oldIndex, newIndex)
            reorderExpenses(fromColumn.key, reordered)
          }
        }
        setActiveId(null)
      }}
    >
      <section className="grid gap-4 lg:grid-cols-3">
        {columns.map((column) => (
          <Column
            key={column.key}
            column={column}
            expenseIds={itemsByColumn[column.key]}
            expenses={orderedByColumn[column.key]}
            onEditExpense={onEditExpense}
            onDuplicateExpense={onDuplicateExpense}
            onSplitExpense={onSplitExpense}
          />
        ))}
      </section>
      <DragOverlay>
        {activeExpense ? (
          <ExpenseCardView
            expense={activeExpense}
            showHint={false}
            showActions={false}
            className="rounded-2xl border border-white/10 bg-ink-800/90 p-4 shadow-glow"
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}
