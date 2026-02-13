import { useRef } from 'react'
import type { ChangeEvent } from 'react'
import type { CurrencyCode, ExpenseStatus } from '../store/useFinanceStore'

type FiltersBarProps = {
  search: string
  onSearchChange: (value: string) => void
  statusFilter: ExpenseStatus | 'all'
  onStatusChange: (value: ExpenseStatus | 'all') => void
  categoryFilter: string
  onCategoryChange: (value: string) => void
  categories: string[]
  tagFilter: string
  onTagChange: (value: string) => void
  tags: string[]
  baseCurrency: CurrencyCode
  onBaseCurrencyChange: (value: CurrencyCode) => void
  onExport: () => void
  onImport: (file: File) => void
}

export default function FiltersBar({
  search,
  onSearchChange,
  statusFilter,
  onStatusChange,
  categoryFilter,
  onCategoryChange,
  categories,
  tagFilter,
  onTagChange,
  tags,
  baseCurrency,
  onBaseCurrencyChange,
  onExport,
  onImport,
}: FiltersBarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) onImport(file)
    event.target.value = ''
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-3xl border border-white/10 bg-ink-800/60 density-card">
      <label htmlFor="filter-search" className="sr-only">
        Search expenses
      </label>
      <input
        id="filter-search"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Search expenses"
        className="min-w-[180px] flex-1 rounded-2xl border border-white/10 bg-ink-700 px-4 py-2 text-sm text-white placeholder:text-mist-100/40 focus:border-aqua-400 focus:outline-none"
      />

      <label htmlFor="filter-status" className="sr-only">
        Filter by status
      </label>
      <select
        id="filter-status"
        value={statusFilter}
        onChange={(event) =>
          onStatusChange(event.target.value as ExpenseStatus | 'all')
        }
        className="rounded-2xl border border-white/10 bg-ink-700 px-3 py-2 text-sm text-white focus:border-aqua-400 focus:outline-none"
      >
        <option value="all" className="bg-ink-800">
          All status
        </option>
        <option value="planned" className="bg-ink-800">
          Planned
        </option>
        <option value="active" className="bg-ink-800">
          Active
        </option>
        <option value="completed" className="bg-ink-800">
          Completed
        </option>
      </select>

      <label htmlFor="filter-category" className="sr-only">
        Filter by category
      </label>
      <select
        id="filter-category"
        value={categoryFilter}
        onChange={(event) => onCategoryChange(event.target.value)}
        className="rounded-2xl border border-white/10 bg-ink-700 px-3 py-2 text-sm text-white focus:border-aqua-400 focus:outline-none"
      >
        <option value="all" className="bg-ink-800">
          All categories
        </option>
        {categories.map((category) => (
          <option key={category} value={category} className="bg-ink-800">
            {category}
          </option>
        ))}
      </select>

      <label htmlFor="filter-tag" className="sr-only">
        Filter by tag
      </label>
      <select
        id="filter-tag"
        value={tagFilter}
        onChange={(event) => onTagChange(event.target.value)}
        className="rounded-2xl border border-white/10 bg-ink-700 px-3 py-2 text-sm text-white focus:border-aqua-400 focus:outline-none"
      >
        <option value="all" className="bg-ink-800">
          All tags
        </option>
        {tags.map((tag) => (
          <option key={tag} value={tag} className="bg-ink-800">
            {tag}
          </option>
        ))}
      </select>

      <label htmlFor="filter-currency" className="sr-only">
        Base currency
      </label>
      <select
        id="filter-currency"
        value={baseCurrency}
        onChange={(event) => onBaseCurrencyChange(event.target.value as CurrencyCode)}
        className="rounded-2xl border border-white/10 bg-ink-700 px-3 py-2 text-sm text-white focus:border-aqua-400 focus:outline-none"
      >
        <option value="USD" className="bg-ink-800">
          USD
        </option>
        <option value="EUR" className="bg-ink-800">
          EUR
        </option>
        <option value="GBP" className="bg-ink-800">
          GBP
        </option>
        <option value="JPY" className="bg-ink-800">
          JPY
        </option>
      </select>

      <button
        type="button"
        onClick={onExport}
        className="rounded-2xl border border-white/10 px-3 py-2 text-sm text-mist-100/80 transition hover:border-white/30 hover:text-white"
      >
        Export CSV
      </button>

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="rounded-2xl border border-white/10 px-3 py-2 text-sm text-mist-100/80 transition hover:border-white/30 hover:text-white"
      >
        Import CSV
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  )
}
