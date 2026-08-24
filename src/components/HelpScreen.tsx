import type { ReactNode } from 'react'

function HelpArticle({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <article className="help-article">
      <h3 className="help-article-title">{title}</h3>
      <div className="help-article-body">{children}</div>
    </article>
  )
}

function HelpList({ items }: { items: string[] }) {
  return (
    <ul className="help-list">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

export function HelpScreen() {
  return (
    <div className="help-screen">
      <p className="help-lead">
        Daniel is a personal budget tracker. Your data stays on this device by
        default, with optional cloud sync and backup when you want it.
      </p>

      <section className="help-section" aria-labelledby="help-what-is">
        <h2 id="help-what-is" className="help-section-title">
          What is
        </h2>

        <HelpArticle title="Daniel">
          <p>
            A local-first money app for tracking balances, spending by
            category, budgets, goals, bills, and reports — without needing an
            account to start.
          </p>
        </HelpArticle>

        <HelpArticle title="Accounts">
          <p>
            Places your money lives: cash, bank, credit card, loan, or asset.
            Credit and loan balances count as what you owe. Overall balance /
            net worth combines them in your base currency.
          </p>
        </HelpArticle>

        <HelpArticle title="Categories & subcategories">
          <p>
            Labels for income and expenses. Subcategories sit one level under a
            parent (e.g. Food › Coffee). Parent totals and budget limits include
            their subcategories.
          </p>
        </HelpArticle>

        <HelpArticle title="Budgets">
          <p>
            Monthly limits per category. Assigning budgets uses envelope-style
            “Ready to assign” from income. Parent budgets add up subcategory
            limits so the main category shows the full envelope.
          </p>
        </HelpArticle>

        <HelpArticle title="Transfers vs adjustments">
          <p>
            A <strong>transfer</strong> moves money between your accounts (not
            income or expense). An <strong>adjustment</strong> corrects a
            balance when reality doesn’t match the app — without categorizing
            it as spending.
          </p>
        </HelpArticle>

        <HelpArticle title="Recurring, scheduled & goals">
          <p>
            <strong>Recurring</strong> bills/income repeat and can post
            automatically. <strong>Scheduled</strong> items are one-off future
            entries. <strong>Goals</strong> are sinking funds you contribute to
            or withdraw from.
          </p>
        </HelpArticle>

        <HelpArticle title="Activity filters">
          <p>
            Account, time range, type, category, and search on Activity only
            affect that list. They do not change Budget totals or Home’s month
            summary.
          </p>
        </HelpArticle>

        <HelpArticle title="Local data, sync & backup">
          <p>
            Everything saves in this browser first. Cloud sync (if configured)
            mirrors the same data across devices. JSON/CSV backup under More is
            still the safest long-term copy.
          </p>
        </HelpArticle>
      </section>

      <section className="help-section" aria-labelledby="help-how-to">
        <h2 id="help-how-to" className="help-section-title">
          How to use
        </h2>

        <HelpArticle title="Get started">
          <HelpList
            items={[
              'Add at least one account under More → Accounts.',
              'Check categories on Budget (Manage) — rename, add, or nest subcategories.',
              'Set category budgets if you want spending limits.',
              'Tap a category on Budget, enter an amount, and save.',
            ]}
          />
        </HelpArticle>

        <HelpArticle title="Home">
          <HelpList
            items={[
              'See overall balance and this month’s income vs expenses.',
              'Use the account filter and month picker to scope the summary and chart.',
              'Tap Add transaction to jump to Budget and pick a category.',
              'Alerts for over-budget categories or due bills open Plan.',
            ]}
          />
        </HelpArticle>

        <HelpArticle title="Budget">
          <HelpList
            items={[
              'Switch Expenses / Incomes, then tap a tile to add an entry.',
              'Expand a category to pick a subcategory, or use General for the parent.',
              'Manage → Set budget on a category or subcategory; parents show rolled-up limits.',
              'Drag handles in Manage to reorder categories and subcategories.',
            ]}
          />
        </HelpArticle>

        <HelpArticle title="Activity">
          <HelpList
            items={[
              'Filter by account, time interval, type, category, or search.',
              'Tap a row to edit; transfers and adjustments open their own sheets.',
              'Select multiple rows to edit category, account, or tags — or delete in bulk.',
              'These filters stay on Activity — Budget and Home keep their own scope.',
              'Bookmark or share ?tab=activity, ?tab=plan, or ?tab=reports to open that screen.',
            ]}
          />
        </HelpArticle>

        <HelpArticle title="Plan">
          <HelpList
            items={[
              'Goals: set a target, then contribute or withdraw from an account.',
              'Recurring: weekly, monthly, yearly, or every N days — optional end after N posts.',
              'Scheduled: queue one-off future transactions.',
              'Open Reports for trends, rankings, merchants, tax-relevant spend, and net worth.',
            ]}
          />
        </HelpArticle>

        <HelpArticle title="More">
          <HelpList
            items={[
              'Money: accounts, transfer between accounts, and adjust a balance.',
              'Backup: JSON/CSV export; bank CSV skips duplicates and maps columns.',
              'Appearance, Privacy (hide balances / PIN), and Cloud sync live here.',
              'Cloud sync shows last sync time and warns before overwriting when devices conflict.',
            ]}
          />
        </HelpArticle>

        <HelpArticle title="Tips">
          <HelpList
            items={[
              'Use payee, tags, and receipts on transactions for clearer Activity and Reports.',
              'Split a transaction when one purchase spans several categories.',
              'Export a JSON backup from More → Backup before major changes or a new phone.',
              'If cloud sync is on, prefer editing on one device at a time to avoid conflicts.',
            ]}
          />
        </HelpArticle>
      </section>
    </div>
  )
}
