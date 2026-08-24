import { motion, useReducedMotion } from 'framer-motion'
import { Lightbulb } from 'lucide-react'
import type { Insight } from '@/lib/insights'
import { fadeUp, softSpring, stagger } from '@/lib/motion'

interface InsightCardsProps {
  insights: Insight[]
}

export function InsightCards({ insights }: InsightCardsProps) {
  const reduce = useReducedMotion()

  if (insights.length === 0) {
    return (
      <section className="accounts-panel insights-panel">
        <h2 className="section-title-with-icon">
          <Lightbulb size={18} strokeWidth={2} aria-hidden />
          Insights
        </h2>
        <div className="empty-inline">
          <strong>Insights need a little data</strong>
          <span>Add a few transactions to unlock spending patterns.</span>
        </div>
      </section>
    )
  }

  return (
    <motion.section
      className="accounts-panel insights-panel"
      variants={stagger}
      initial={reduce ? false : 'hidden'}
      animate="show"
    >
      <h2 className="section-title-with-icon">
        <Lightbulb size={18} strokeWidth={2} aria-hidden />
        Insights
      </h2>
      <div className="insight-list">
        {insights.map((insight) => (
          <motion.article
            key={insight.id}
            className={`insight-card tone-${insight.tone}`}
            variants={fadeUp}
            transition={softSpring}
          >
            <h3>{insight.title}</h3>
            <p>{insight.detail}</p>
          </motion.article>
        ))}
      </div>
    </motion.section>
  )
}
