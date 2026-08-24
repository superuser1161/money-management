import { formatMoney } from '@/lib/format'
import type { Transaction } from '@/types'

interface ReceiptGalleryProps {
  transactions: Transaction[]
  currency?: string
  onOpenTransaction?: (id: string) => void
}

export function ReceiptGallery({
  transactions,
  currency = 'MMK',
  onOpenTransaction,
}: ReceiptGalleryProps) {
  const withReceipt = transactions.filter((tx) => tx.receiptDataUrl)

  if (withReceipt.length === 0) {
    return (
      <div className="empty-inline">
        <strong>No receipts yet</strong>
        <span>Attach a photo when adding a transaction to see it here.</span>
      </div>
    )
  }

  return (
    <div className="receipt-gallery">
      {withReceipt.map((tx) => (
        <button
          key={tx.id}
          type="button"
          className="receipt-tile"
          onClick={() => onOpenTransaction?.(tx.id)}
        >
          <img src={tx.receiptDataUrl} alt="" />
          <span className="receipt-tile-meta">
            <strong>{tx.payee || tx.note || tx.date}</strong>
            <span className="accounts-meta">
              {tx.date} · {formatMoney(tx.amount, currency)}
            </span>
          </span>
        </button>
      ))}
    </div>
  )
}
