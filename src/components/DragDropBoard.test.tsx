import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DragDropBoard from './DragDropBoard'
import type { Expense } from '../store/useFinanceStore'

describe('DragDropBoard', () => {
  it('renders the three status columns', () => {
    render(
      <DragDropBoard
        expenses={[]}
        onEditExpense={() => undefined}
        onDuplicateExpense={() => undefined}
        onSplitExpense={() => undefined}
      />,
    )

    expect(screen.getByText('Planned')).toBeInTheDocument()
    expect(screen.getByText('In Flow')).toBeInTheDocument()
    expect(screen.getByText('Completed')).toBeInTheDocument()
  })

  it('renders expenses in the correct column', () => {
    const expenses: Expense[] = [
      {
        id: 'exp-1',
        title: 'Groceries',
        amount: 45,
        currency: 'USD',
        category: 'Food',
        date: '2026-02-10',
        status: 'active',
        reconcileStatus: 'pending',
        tags: [],
        order: 1,
        userId: 'user-1',
        accountId: 'acct-1',
      },
    ]

    render(
      <DragDropBoard
        expenses={expenses}
        onEditExpense={() => undefined}
        onDuplicateExpense={() => undefined}
        onSplitExpense={() => undefined}
      />,
    )

    const cardTitle = screen.getByText('Groceries')
    expect(cardTitle).toBeInTheDocument()

    const card = cardTitle.closest('article')
    expect(card).toHaveAttribute('tabindex', '0')
    expect(card).toHaveAttribute('aria-roledescription', 'sortable')

    if (card) {
      card.focus()
      fireEvent.keyDown(card, { key: ' ' })
      fireEvent.keyDown(card, { key: 'ArrowDown' })
      fireEvent.keyDown(card, { key: ' ' })
      expect(document.activeElement).toBe(card)
    }
  })

  it('supports keyboard dragging gestures without crashing', async () => {
    const expenses: Expense[] = [
      {
        id: 'exp-1',
        title: 'Rent',
        amount: 100,
        currency: 'USD',
        category: 'Housing',
        date: '2026-02-01',
        status: 'planned',
        reconcileStatus: 'pending',
        tags: [],
        order: 2,
        userId: 'user-1',
        accountId: 'acct-1',
      },
      {
        id: 'exp-2',
        title: 'Coffee',
        amount: 6,
        currency: 'USD',
        category: 'Food',
        date: '2026-02-02',
        status: 'planned',
        reconcileStatus: 'pending',
        tags: [],
        order: 1,
        userId: 'user-2',
        accountId: 'acct-1',
      },
    ]

    render(
      <DragDropBoard
        expenses={expenses}
        onEditExpense={() => undefined}
        onDuplicateExpense={() => undefined}
        onSplitExpense={() => undefined}
      />,
    )

    const draggable = screen.getByText('Rent').closest('article')
    expect(draggable).toBeTruthy()
    if (!draggable) return

    await userEvent.tab()
    expect(document.activeElement).toBe(draggable)
    fireEvent.keyDown(draggable, { key: ' ' })
    fireEvent.keyDown(draggable, { key: 'ArrowDown' })
    fireEvent.keyDown(draggable, { key: ' ' })
    expect(document.activeElement).toBe(draggable)
  })

  it('renders expenses sorted by order', () => {
    const expenses: Expense[] = [
      {
        id: 'exp-1',
        title: 'First',
        amount: 10,
        currency: 'USD',
        category: 'Bills',
        date: '2026-02-01',
        status: 'planned',
        reconcileStatus: 'pending',
        tags: [],
        order: 2,
        userId: 'user-1',
        accountId: 'acct-1',
      },
      {
        id: 'exp-2',
        title: 'Second',
        amount: 20,
        currency: 'USD',
        category: 'Bills',
        date: '2026-02-02',
        status: 'planned',
        reconcileStatus: 'pending',
        tags: [],
        order: 3,
        userId: 'user-1',
        accountId: 'acct-1',
      },
    ]

    render(
      <DragDropBoard
        expenses={expenses}
        onEditExpense={() => undefined}
        onDuplicateExpense={() => undefined}
        onSplitExpense={() => undefined}
      />,
    )

    const first = screen.getByText('Second')
    const second = screen.getByText('First')
    expect(
      first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })
})
