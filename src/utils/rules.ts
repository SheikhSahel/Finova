type RuleLike = {
  name?: string
  keywords: string[]
  category?: string
  tags?: string[]
  accountId?: string
}

type ExpenseLike = {
  title: string
  category: string
  tags: string[]
  accountId?: string
}

const normalize = (value: string) => value.toLowerCase().trim()

export const matchRule = <T extends ExpenseLike>(expense: T, rules: RuleLike[]) => {
  const haystack = normalize(
    `${expense.title} ${expense.category} ${expense.tags.join(' ')}`,
  )

  return (
    rules.find((rule) =>
    rule.keywords.some((keyword) => haystack.includes(normalize(keyword))),
    ) ?? null
  )
}

export const applyRules = <T extends ExpenseLike>(expense: T, rules: RuleLike[]) => {
  const matched = matchRule(expense, rules)

  if (!matched) return expense

  const nextTags = Array.from(
    new Set([...(expense.tags || []), ...(matched.tags || [])]),
  )

  return {
    ...expense,
    category: matched.category ?? expense.category,
    tags: nextTags,
    accountId: matched.accountId ?? expense.accountId,
  } as T
}
