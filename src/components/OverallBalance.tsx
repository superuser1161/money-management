import { motion, useReducedMotion } from "framer-motion";
import { Eye, EyeOff } from "lucide-react";
import { fadeUp, softSpring, stagger } from "@/lib/motion";
import { formatMoney } from "@/lib/format";
import type { BudgetAccount } from "@/types";

interface OverallBalanceProps {
  total: number;
  accounts: BudgetAccount[];
  balances: Record<string, number>;
  hidden?: boolean;
  currency?: string;
  missingFx?: string[];
  onToggleHidden?: () => void;
}

export function OverallBalance({
  total,
  accounts,
  balances,
  hidden = false,
  currency = "MMK",
  missingFx = [],
  onToggleHidden,
}: OverallBalanceProps) {
  const reduce = useReducedMotion();
  const display = (n: number, cur = currency) =>
    hidden ? "••••••" : formatMoney(n, cur);

  return (
    <motion.section
      className="overall"
      aria-label="Overall balance"
      variants={stagger}
      initial={reduce ? false : "hidden"}
      animate="show"
    >
      <motion.div className="overall-hero" variants={fadeUp}>
        <div className="overall-kicker-row">
          <p className="summary-kicker">Overall balance</p>
          {onToggleHidden && (
            <button
              type="button"
              className="icon-btn"
              onClick={onToggleHidden}
              aria-label={hidden ? "Show balances" : "Hide balances"}
            >
              {hidden ? (
                <EyeOff size={16} strokeWidth={2} />
              ) : (
                <Eye size={16} strokeWidth={2} />
              )}
            </button>
          )}
        </div>
        <motion.p
          key={`${total}-${hidden}`}
          className={`summary-total ${total >= 0 ? "is-positive" : "is-negative"}`}
          initial={reduce ? false : { opacity: 0.45, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={softSpring}
        >
          {display(total)}
        </motion.p>
        <p className="overall-sub">
          Net worth · {accounts.length} account
          {accounts.length === 1 ? "" : "s"} · {currency}
          {missingFx.length > 0
            ? ` · missing FX: ${missingFx.join(", ")}`
            : ""}
        </p>
      </motion.div>

      {accounts.length > 0 && (
        <motion.ul className="overall-accounts" variants={stagger}>
          {accounts.map((account) => {
            const balance = balances[account.id] ?? 0;
            return (
              <motion.li
                key={account.id}
                className="overall-account"
                variants={fadeUp}
                layout
              >
                {account.iconDataUrl ? (
                  <img
                    className="account-swatch account-swatch-image"
                    src={account.iconDataUrl}
                    alt=""
                    aria-hidden
                  />
                ) : (
                  <span
                    className="account-swatch"
                    style={{ background: account.color }}
                    aria-hidden
                  />
                )}
                <span className="account-name">
                  {account.name}
                  <span className="muted"> · {account.currency || "MMK"}</span>
                </span>
                <span
                  className={`account-balance ${balance >= 0 ? "is-positive" : "is-negative"}`}
                >
                  {display(balance, account.currency)}
                </span>
              </motion.li>
            );
          })}
        </motion.ul>
      )}
    </motion.section>
  );
}
