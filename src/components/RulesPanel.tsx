import { useMemo, useState } from 'react'
import { useFinanceStore } from '../store/useFinanceStore'
import type { Rule } from '../store/useFinanceStore'

type RuleDraft = {
  name: string
  keywords: string
  category: string
  tags: string
  accountId: string
}

const emptyDraft: RuleDraft = {
  name: '',
  keywords: '',
  category: 'General',
  tags: '',
  accountId: '',
}

export default function RulesPanel() {
  const rules = useFinanceStore((state) => state.rules)
  const expenses = useFinanceStore((state) => state.expenses)
  const accounts = useFinanceStore((state) => state.accounts)
  const addRule = useFinanceStore((state) => state.addRule)
  const deleteRule = useFinanceStore((state) => state.deleteRule)
  const [draft, setDraft] = useState<RuleDraft>(emptyDraft)

  const categories = useMemo(() => {
    const list = Array.from(new Set(expenses.map((expense) => expense.category)))
    return list.length ? list : ['General']
  }, [expenses])

  const handleSubmit = () => {
    const keywords = draft.keywords
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean)

    if (!draft.name.trim() || keywords.length === 0) return

    const tags = draft.tags
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean)

    const rule: Rule = {
      id: `rule-${crypto.randomUUID()}`,
      name: draft.name.trim(),
      keywords,
      category: draft.category || 'General',
      tags: tags.length ? tags : undefined,
      accountId: draft.accountId || undefined,
    }

    addRule(rule)
    setDraft({ ...emptyDraft, category: draft.category })
  }

  return (
    <section className="grid gap-4 rounded-3xl border border-white/10 bg-ink-800/60 density-panel">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-white">Automation rules</h3>
          <p className="text-sm text-mist-100/60">
            Auto-categorize imports and new expenses by keyword.
          </p>
        </div>
        <span className="text-xs text-mist-100/60">{rules.length} rules</span>
      </div>

      <div className="grid gap-3 rounded-2xl border border-white/10 bg-ink-800/80 density-card">
        <div className="grid gap-3 lg:grid-cols-2">
          <input
            value={draft.name}
            onChange={(event) =>
              setDraft((prev) => ({ ...prev, name: event.target.value }))
            }
            placeholder="Rule name"
            className="rounded-2xl border border-white/10 bg-ink-700 px-3 py-2 text-sm text-white"
          />
          <input
            value={draft.keywords}
            onChange={(event) =>
              setDraft((prev) => ({ ...prev, keywords: event.target.value }))
            }
            placeholder="Keywords (comma separated)"
            className="rounded-2xl border border-white/10 bg-ink-700 px-3 py-2 text-sm text-white"
          />
        </div>
        <div className="grid gap-3 lg:grid-cols-3">
          <select
            value={draft.category}
            onChange={(event) =>
              setDraft((prev) => ({ ...prev, category: event.target.value }))
            }
            className="rounded-2xl border border-white/10 bg-ink-700 px-3 py-2 text-sm text-white"
          >
            {categories.map((category) => (
              <option key={category} value={category} className="bg-ink-800">
                {category}
              </option>
            ))}
          </select>
          <input
            value={draft.tags}
            onChange={(event) =>
              setDraft((prev) => ({ ...prev, tags: event.target.value }))
            }
            placeholder="Tags (comma separated)"
            className="rounded-2xl border border-white/10 bg-ink-700 px-3 py-2 text-sm text-white"
          />
          <select
            value={draft.accountId}
            onChange={(event) =>
              setDraft((prev) => ({ ...prev, accountId: event.target.value }))
            }
            className="rounded-2xl border border-white/10 bg-ink-700 px-3 py-2 text-sm text-white"
          >
            <option value="" className="bg-ink-800">
              Any account
            </option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id} className="bg-ink-800">
                {account.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSubmit}
            className="rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-ink-900"
          >
            Add rule
          </button>
        </div>
      </div>

      <div className="grid gap-2">
        {rules.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 px-4 py-6 text-sm text-mist-100/70">
            No rules yet. Add a keyword rule to auto-categorize imports.
          </div>
        ) : (
          rules.map((rule) => (
            <div
              key={rule.id}
              className="rounded-2xl border border-white/10 bg-ink-700/50 px-4 py-3 text-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-white">{rule.name}</p>
                  <p className="text-xs text-mist-100/70">
                    {rule.keywords.join(', ')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteRule(rule.id)}
                  className="text-xs text-mist-100/60 hover:text-white"
                >
                  Remove
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-2 text-xs text-mist-100/70">
                {rule.category && (
                  <span className="rounded-full border border-white/10 px-2 py-1">
                    {rule.category}
                  </span>
                )}
                {rule.tags?.length
                  ? rule.tags.map((tag) => (
                      <span
                        key={`${rule.id}-${tag}`}
                        className="rounded-full border border-white/10 px-2 py-1"
                      >
                        #{tag}
                      </span>
                    ))
                  : null}
                {rule.accountId ? (
                  <span className="rounded-full border border-white/10 px-2 py-1">
                    Account rule
                  </span>
                ) : null}
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  )
}
