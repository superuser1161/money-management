import type { CategorizationRule } from '@/types'

export function matchCategorizationRule(
  rules: CategorizationRule[],
  input: { payee?: string; note?: string; tags?: string[] },
): CategorizationRule | null {
  const payee = (input.payee ?? '').toLowerCase()
  const note = (input.note ?? '').toLowerCase()
  /** Combined text so payee rules also match bank CSV descriptions. */
  const haystack = `${payee} ${note}`.trim()
  const tags = (input.tags ?? []).map((t) => t.toLowerCase())

  const active = [...rules]
    .filter((r) => r.active)
    .sort((a, b) => a.priority - b.priority)

  for (const rule of active) {
    if (rule.payeeContains) {
      const needle = rule.payeeContains.toLowerCase()
      if (!haystack.includes(needle)) continue
    }
    if (rule.noteContains) {
      if (!note.includes(rule.noteContains.toLowerCase())) continue
    }
    if (rule.tag) {
      if (!tags.includes(rule.tag.toLowerCase())) continue
    }
    if (!rule.payeeContains && !rule.noteContains && !rule.tag) continue
    return rule
  }
  return null
}

export function applyRuleToDraft(
  rules: CategorizationRule[],
  draft: {
    payee?: string
    note?: string
    tags?: string[]
    categoryId?: string
  },
): { categoryId?: string; payee?: string } {
  const match = matchCategorizationRule(rules, draft)
  if (!match) return {}
  return {
    categoryId: match.categoryId,
    payee: match.payeeNormalize || draft.payee,
  }
}
