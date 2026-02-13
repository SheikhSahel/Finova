import Papa from 'papaparse'
import type {
  CurrencyCode,
  Expense,
  ExpenseStatus,
  ReconcileStatus,
} from '../store/useFinanceStore'

type CsvRow = {
  title?: string
  amount?: string
  currency?: string
  category?: string
  date?: string
  status?: string
  reconcileStatus?: string
  tags?: string
  accountId?: string
  recurringInterval?: string
  recurringNextDate?: string
}

const intervals = ['weekly', 'monthly', 'yearly'] as const

export const exportExpensesToCsv = (expenses: Expense[]) => {
  const rows = expenses.map((expense) => ({
    title: expense.title,
    amount: expense.amount,
    currency: expense.currency,
    category: expense.category,
    date: expense.date,
    status: expense.status,
    reconcileStatus: expense.reconcileStatus,
    tags: expense.tags.join(', '),
    accountId: expense.accountId,
    recurringInterval: expense.recurring?.interval ?? '',
    recurringNextDate: expense.recurring?.nextDate ?? '',
  }))

  return Papa.unparse(rows)
}

type CsvSummary = {
  fileName: string
  totalRows: number
  imported: number
  skipped: number
  errors: string[]
}

export const parseExpensesCsv = (file: File) => {
  return new Promise<{
    expenses: Omit<Expense, 'id' | 'order'>[]
    summary: CsvSummary
  }>((resolve, reject) => {
    Papa.parse<CsvRow>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results: Papa.ParseResult<CsvRow>) => {
        if (results.errors.length) {
          reject(new Error('Invalid CSV format.'))
          return
        }

        const errors: string[] = []
        let imported = 0

        const parsed = results.data
          .map((row: CsvRow, index: number) => {
            if (!row.title || !row.amount) {
              errors.push(`Row ${index + 2}: missing title or amount.`)
              return null
            }

            const amount = Number.parseFloat(row.amount)
            if (Number.isNaN(amount)) {
              errors.push(`Row ${index + 2}: invalid amount.`)
              return null
            }

            const currency =
              (row.currency?.toUpperCase() as CurrencyCode) || 'USD'
            const status =
              (row.status?.toLowerCase() as ExpenseStatus) || 'planned'
            const reconcileStatus =
              (row.reconcileStatus?.toLowerCase() as ReconcileStatus) ||
              'pending'
            const tags = row.tags
              ? row.tags
                  .split(',')
                  .map((tag: string) => tag.trim())
                  .filter(Boolean)
              : []

            const interval = row.recurringInterval?.toLowerCase()
            const recurring = intervals.includes(interval as typeof intervals[number])
              ? {
                  interval: interval as typeof intervals[number],
                  nextDate: row.recurringNextDate || row.date || '',
                }
              : undefined

            return {
              title: row.title,
              amount,
              currency,
              category: row.category || 'General',
              date: row.date || new Date().toISOString().slice(0, 10),
              status,
              reconcileStatus,
              tags,
              accountId: row.accountId?.trim() || '',
              recurring,
            }
          })
          .filter(Boolean) as Omit<Expense, 'id'>[]

        imported = parsed.length

        resolve({
          expenses: parsed,
          summary: {
            fileName: file.name,
            totalRows: results.data.length,
            imported,
            skipped: results.data.length - imported,
            errors: errors.slice(0, 5),
          },
        })
      },
      error: () => reject(new Error('Unable to parse CSV file.')),
    })
  })
}
