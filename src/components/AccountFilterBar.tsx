import { useMemo } from 'react'
import { SmoothSelect } from '@/components/ui/SmoothSelect'
import type { AccountFilter, BudgetAccount } from '@/types'

interface AccountFilterBarProps {
  accounts: BudgetAccount[]
  activeId: AccountFilter
  onChange: (id: AccountFilter) => void
}

export function AccountFilterBar({
  accounts,
  activeId,
  onChange,
}: AccountFilterBarProps) {
  const options = useMemo(
    () => [
      { value: 'all', label: 'All accounts', mark: 'all-accounts' as const },
      ...accounts.map((account) => ({
        value: account.id,
        label: account.name,
        color: account.color,
        imageDataUrl: account.iconDataUrl,
      })),
    ],
    [accounts],
  )

  return (
    <div className="account-filter" aria-label="Filter by account">
      <SmoothSelect
        value={activeId}
        onChange={(id) => onChange(id as AccountFilter)}
        options={options}
        aria-label="Filter by account"
      />
    </div>
  )
}
