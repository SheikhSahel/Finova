import { NavLink } from 'react-router-dom'

type SidebarProps = {
  onAddExpense: () => void
  onOpenBankSync: () => void
}

const navItems = [
  { label: 'Dashboard', path: '/' },
  { label: 'Transactions', path: '/transactions' },
  { label: 'Budgets', path: '/budgets' },
  { label: 'Insights', path: '/insights' },
  { label: 'Settings', path: '/settings' },
]

export default function Sidebar({
  onAddExpense,
  onOpenBankSync,
}: SidebarProps) {
  return (
    <aside className="flex h-full flex-col gap-8 rounded-3xl border border-white/10 bg-ink-800/70 text-mist-100 shadow-soft backdrop-blur density-panel">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-mist-200/70">
            Finance Tracker
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-white">
            Nova Ledger
          </h1>
        </div>
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-sm">
          NL
        </span>
      </div>

      <nav className="flex flex-col gap-2">
        {navItems.map((item) => (
          <NavLink
            key={item.label}
            to={item.path}
            className={({ isActive }: { isActive: boolean }) =>
              `flex items-center justify-between rounded-2xl px-4 py-3 text-left text-sm transition ${
                isActive
                  ? 'bg-white text-ink-900'
                  : 'text-mist-100/70 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            {({ isActive }: { isActive: boolean }) => (
              <>
                <span>{item.label}</span>
                {isActive ? (
                  <span className="h-2 w-2 rounded-full bg-ink-900" />
                ) : null}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="rounded-3xl border border-lime-400/30 bg-gradient-to-br from-ink-700 via-ink-800 to-ink-900 p-5 text-sm">
        <p className="text-mist-100/80">Monthly target</p>
        <p className="mt-3 text-3xl font-semibold text-white">$3,400</p>
        <p className="mt-1 text-xs text-mist-100/70">
          68% allocated this month
        </p>
        <div className="mt-4 h-2 w-full rounded-full bg-white/10">
          <div className="h-2 w-2/3 rounded-full bg-lime-400" />
        </div>
      </div>

      <button
        type="button"
        onClick={onAddExpense}
        className="mt-auto flex items-center justify-between rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm font-medium text-white transition hover:border-white/30 hover:bg-white/20"
      >
        <span>Add expense</span>
        <span className="text-lg">+</span>
      </button>

      <button
        type="button"
        onClick={onOpenBankSync}
        className="flex items-center justify-between rounded-2xl border border-white/10 bg-ink-700/60 px-4 py-3 text-sm font-medium text-mist-100/80 transition hover:border-white/30 hover:text-white"
      >
        <span>Connect bank</span>
        <span className="text-xs">Plaid</span>
      </button>
    </aside>
  )
}
