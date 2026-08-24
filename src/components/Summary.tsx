import { motion, useReducedMotion } from 'framer-motion'
import { fadeUp, softSpring, stagger } from '@/lib/motion'
import { formatMoney } from '@/lib/format'

interface SummaryProps {
  income: number
  expense: number
  scopeLabel: string
  hidden?: boolean
}

export function Summary({
  income,
  expense,
  scopeLabel,
  hidden = false,
}: SummaryProps) {
  const balance = income - expense
  const reduce = useReducedMotion()
  const show = (n: number) => (hidden ? '••••' : formatMoney(n))

  return (
    <motion.section
      className="summary"
      aria-label="Monthly summary"
      variants={stagger}
      initial={reduce ? false : 'hidden'}
      animate="show"
    >
      <motion.div className="summary-balance" variants={fadeUp}>
        <p className="summary-kicker">This month · {scopeLabel}</p>
        <motion.p
          key={`${scopeLabel}-${balance}-${hidden}`}
          className={`summary-total ${balance >= 0 ? 'is-positive' : 'is-negative'}`}
          initial={reduce ? false : { opacity: 0.4, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={softSpring}
        >
          {show(balance)}
        </motion.p>
      </motion.div>
      <div className="summary-split">
        <motion.div className="summary-stat is-income" variants={fadeUp}>
          <span className="stat-label">Income</span>
          <span className="stat-value income">{show(income)}</span>
        </motion.div>
        <motion.div className="summary-stat is-expense" variants={fadeUp}>
          <span className="stat-label">Expenses</span>
          <span className="stat-value expense">{show(expense)}</span>
        </motion.div>
      </div>
    </motion.section>
  )
}
