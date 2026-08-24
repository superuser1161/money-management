import { useMemo, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ImagePlus,
  MessageSquareText,
  Wallet,
  X,
} from "lucide-react";
import { CategoryIconView } from "@/lib/categoryIcons";
import {
  categorySelectOptions,
  childCategories,
  formatCategoryLabel,
} from "@/lib/categories";
import { compressImageFile } from "@/lib/image";
import { todayISO } from "@/lib/format";
import { notifyError } from "@/lib/notify";
import { createId } from "@/lib/id";
import { applyRuleToDraft } from "@/lib/rules";
import type {
  BudgetAccount,
  CategorizationRule,
  Category,
  EntryType,
  Transaction,
  TransactionDraft,
  TransactionSplit,
} from "@/types";
import { NoteCommentDialog } from "./NoteCommentDialog";
import { SheetKeypad } from "./SheetKeypad";
import { SmoothDatePicker } from "./ui/SmoothDatePicker";
import { SmoothSelect } from "./ui/SmoothSelect";

interface TransactionFormProps {
  accounts: BudgetAccount[];
  categories: Category[];
  defaultAccountId: string;
  preferredExpenseCategoryId?: string | null;
  preferredIncomeCategoryId?: string | null;
  rules?: CategorizationRule[];
  onSubmit: (tx: Omit<Transaction, "id">) => void;
  editing?: Transaction | null;
  draft?: TransactionDraft | null;
  onCancelEdit?: () => void;
  onCancelDraft?: () => void;
  onDelete?: () => void;
  /** Compact bottom-sheet layout for mobile quick-add */
  variant?: "default" | "sheet";
}

export function TransactionForm({
  accounts,
  categories,
  defaultAccountId,
  preferredExpenseCategoryId,
  preferredIncomeCategoryId,
  rules = [],
  onSubmit,
  editing,
  draft,
  onCancelEdit,
  onCancelDraft,
  onDelete,
  variant = "default",
}: TransactionFormProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const isSheet = variant === "sheet";
  const draftCategory = draft
    ? categories.find((c) => c.id === draft.categoryId)
    : null;

  const initialType: EntryType =
    editing && editing.type !== "transfer" && editing.type !== "adjustment"
      ? editing.type
      : (draft?.type ?? "expense");

  const smartCategory =
    initialType === "expense"
      ? preferredExpenseCategoryId
      : preferredIncomeCategoryId;

  const [type, setType] = useState<EntryType>(initialType);
  const [amount, setAmount] = useState(
    editing && editing.type !== "transfer" && editing.type !== "adjustment"
      ? String(editing.amount)
      : "",
  );
  const [categoryId, setCategoryId] = useState(
    editing?.categoryId || draft?.categoryId || smartCategory || "",
  );
  const [note, setNote] = useState(editing?.note ?? "");
  const [payee, setPayee] = useState(editing?.payee ?? "");
  const [date, setDate] = useState(editing?.date ?? todayISO());
  const [accountId, setAccountId] = useState(
    editing?.accountId ?? defaultAccountId,
  );
  const [receiptDataUrl, setReceiptDataUrl] = useState(
    editing?.receiptDataUrl ?? "",
  );
  const [tags, setTags] = useState<string[]>(editing?.tags ?? []);
  const [tagDraft, setTagDraft] = useState("");
  const [noteOpen, setNoteOpen] = useState(false);
  const [splitMode, setSplitMode] = useState(
    Boolean(editing?.splits && editing.splits.length > 0),
  );
  const [splits, setSplits] = useState<TransactionSplit[]>(
    editing?.splits?.length
      ? editing.splits
      : [{ id: createId(), categoryId: "", amount: 0 }],
  );

  const lockedFromCategory = Boolean(draft && !editing);

  const typeCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type],
  );

  const categoryOptions = useMemo(
    () => categorySelectOptions(categories, type),
    [categories, type],
  );

  const resolvedCategoryId =
    categoryId && typeCategories.some((c) => c.id === categoryId)
      ? categoryId
      : (typeCategories[0]?.id ?? "");

  const selectedCategory =
    typeCategories.find((c) => c.id === resolvedCategoryId) ?? draftCategory;

  const parentCategory = useMemo(() => {
    if (!selectedCategory) return null;
    if (selectedCategory.parentId) {
      return (
        categories.find((c) => c.id === selectedCategory.parentId) ??
        selectedCategory
      );
    }
    return selectedCategory;
  }, [categories, selectedCategory]);

  const siblings = useMemo(() => {
    if (!parentCategory) return [];
    return childCategories(categories, parentCategory.id);
  }, [categories, parentCategory]);

  const selectedAccount = accounts.find((a) => a.id === accountId);

  const selectedLabel = selectedCategory
    ? formatCategoryLabel(categories, selectedCategory.id)
    : "";

  function handleTypeChange(next: EntryType) {
    if (lockedFromCategory) return;
    setType(next);
    const preferred =
      next === "expense"
        ? preferredExpenseCategoryId
        : preferredIncomeCategoryId;
    const first =
      (preferred &&
        categories.find((c) => c.id === preferred && c.type === next)?.id) ||
      categories.find((c) => c.type === next)?.id ||
      "";
    setCategoryId(first);
  }

  async function handleReceipt(file: File | undefined) {
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setReceiptDataUrl(dataUrl);
    } catch {
      notifyError("Could not attach receipt", "Try a smaller image.");
    }
  }

  function addTag(raw: string) {
    const next = raw.trim().replace(/^#/, "");
    if (!next) return;
    const key = next.toLowerCase();
    if (tags.some((t) => t.toLowerCase() === key)) {
      setTagDraft("");
      return;
    }
    setTags((prev) => [...prev, next].slice(0, 8));
    setTagDraft("");
  }

  function applyRulesToPayee(nextPayee: string) {
    setPayee(nextPayee);
    if (editing || lockedFromCategory) return;
    const matched = applyRuleToDraft(rules, {
      payee: nextPayee,
      note,
      tags,
      categoryId: resolvedCategoryId,
    });
    if (matched.categoryId) setCategoryId(matched.categoryId);
    if (matched.payee && matched.payee !== nextPayee) setPayee(matched.payee);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const value = Number(amount);
    let finalCategoryId = resolvedCategoryId;
    let finalSplits: TransactionSplit[] | undefined;

    if (splitMode && (type === "expense" || type === "income")) {
      const cleaned = splits
        .map((s) => ({
          ...s,
          categoryId: s.categoryId || resolvedCategoryId,
          amount: Number(s.amount) || 0,
        }))
        .filter((s) => s.amount > 0 && s.categoryId);
      const splitSum = cleaned.reduce((sum, s) => sum + s.amount, 0);
      if (cleaned.length < 2 || Math.abs(splitSum - value) > 0.0001) {
        notifyError(
          "Split amounts must add up to the total",
          `Total ${value}, splits ${splitSum}`,
        );
        return;
      }
      finalSplits = cleaned;
      finalCategoryId = cleaned[0].categoryId;
    }

    if (!value || value <= 0 || !finalCategoryId || !date || !accountId) return;

    onSubmit({
      accountId,
      categoryId: finalCategoryId,
      type,
      amount: value,
      note: note.trim(),
      payee: payee.trim() || undefined,
      date,
      receiptDataUrl: receiptDataUrl || undefined,
      tags,
      splits: finalSplits,
    });

    if (!editing) {
      setAmount("");
      setNote("");
      setPayee("");
      setDate(todayISO());
      setAccountId(defaultAccountId);
      setReceiptDataUrl("");
      setTags([]);
      setTagDraft("");
      setSplitMode(false);
      setSplits([{ id: createId(), categoryId: "", amount: 0 }]);
      if (!lockedFromCategory) {
        const preferred =
          type === "expense"
            ? preferredExpenseCategoryId
            : preferredIncomeCategoryId;
        const first =
          (preferred &&
            categories.find((c) => c.id === preferred && c.type === type)
              ?.id) ||
          categories.find((c) => c.type === type)?.id ||
          "";
        setCategoryId(first);
      }
    }
  }

  const receiptBlock = (
    <div className={`receipt-field ${isSheet ? "" : "full"}`}>
      <span>Receipt</span>
      {receiptDataUrl ? (
        <div className="receipt-preview">
          <img src={receiptDataUrl} alt="Receipt" />
          <button
            type="button"
            className="icon-btn danger"
            aria-label="Remove receipt"
            onClick={() => setReceiptDataUrl("")}
          >
            <X size={15} strokeWidth={2} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="secondary-btn"
          onClick={() => fileRef.current?.click()}
        >
          <ImagePlus size={16} strokeWidth={2} aria-hidden />
          Attach photo
        </button>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => {
          void handleReceipt(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );

  if (isSheet) {
    return (
      <>
        <form className="tx-form tx-form-sheet" onSubmit={handleSubmit}>
          <label className="sheet-date-field">
            <span className="sr-only">Date</span>
            <SmoothDatePicker
              value={date}
              onChange={setDate}
              required
              aria-label="Transaction date"
            />
          </label>

          <div className="sheet-pickers">
            <label className="sheet-picker-card">
              <span className="sheet-picker-label">Account</span>
              <span className="sheet-picker-value">
                <Wallet size={16} strokeWidth={2} aria-hidden />
                <span>{selectedAccount?.name ?? "Account"}</span>
              </span>
              <select
                className="sheet-picker-native"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                required
                aria-label="Budget account"
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>

            <div className={`sheet-picker-card is-category ${type}`}>
              <span className="sheet-picker-label">Category</span>
              <span className="sheet-picker-value">
                {parentCategory ? (
                  <CategoryIconView name={parentCategory.icon} size={16} />
                ) : null}
                <span>
                  {editing
                    ? selectedLabel || "Category"
                    : (parentCategory?.name ?? "Category")}
                </span>
              </span>
              {editing && (
                <select
                  className="sheet-picker-native"
                  value={resolvedCategoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  required
                  aria-label="Category"
                >
                  {categoryOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {editing && (
            <div
              className="type-toggle sheet-type-toggle"
              role="group"
              aria-label="Entry type"
            >
              <button
                type="button"
                className={type === "expense" ? "active expense" : ""}
                onClick={() => handleTypeChange("expense")}
              >
                Expense
              </button>
              <button
                type="button"
                className={type === "income" ? "active income" : ""}
                onClick={() => handleTypeChange("income")}
              >
                Income
              </button>
            </div>
          )}

          {siblings.length > 0 && parentCategory && !editing && (
            <div
              className="sheet-sub-chips"
              role="group"
              aria-label="Subcategory"
            >
              <button
                type="button"
                className={`sheet-sub-chip ${resolvedCategoryId === parentCategory.id ? "is-active" : ""}`}
                onClick={() => setCategoryId(parentCategory.id)}
              >
                General
              </button>
              {siblings.map((child) => (
                <button
                  key={child.id}
                  type="button"
                  className={`sheet-sub-chip ${resolvedCategoryId === child.id ? "is-active" : ""}`}
                  onClick={() => setCategoryId(child.id)}
                >
                  {child.name}
                </button>
              ))}
            </div>
          )}

          <div className="sheet-amount-display" aria-live="polite">
            <span className="sheet-amount-value">{amount || "0"}</span>
            <span className="sheet-amount-suffix">
              {selectedAccount?.currency || "MMK"}
            </span>
          </div>

          <label className="sheet-payee-field">
            <span className="sr-only">Payee</span>
            <input
              type="text"
              value={payee}
              onChange={(e) => applyRulesToPayee(e.target.value)}
              placeholder="Payee / merchant"
            />
          </label>

          <div className="sheet-tools">
            <button
              type="button"
              className={`sheet-tool-btn ${note ? "has-value" : ""}`}
              onClick={() => setNoteOpen(true)}
            >
              <MessageSquareText size={16} strokeWidth={2} aria-hidden />
              <span>{note || "Add note"}</span>
            </button>
            <button
              type="button"
              className="sheet-tool-btn"
              onClick={() => fileRef.current?.click()}
            >
              <ImagePlus size={16} strokeWidth={2} aria-hidden />
              <span>{receiptDataUrl ? "Receipt added" : "Receipt"}</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={(e) => {
                void handleReceipt(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>

          <div className="tag-field sheet-tag-field">
            <div className="tag-chips">
              {tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className="tag-chip"
                  onClick={() =>
                    setTags((prev) => prev.filter((t) => t !== tag))
                  }
                >
                  #{tag}
                  <X size={12} strokeWidth={2} aria-hidden />
                </button>
              ))}
            </div>
            <input
              type="text"
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addTag(tagDraft);
                }
              }}
              onBlur={() => addTag(tagDraft)}
              placeholder="Add tag"
              maxLength={24}
              aria-label="Add tag"
            />
          </div>

          {receiptDataUrl && (
            <div className="receipt-preview sheet-receipt-preview">
              <img src={receiptDataUrl} alt="Receipt" />
              <button
                type="button"
                className="icon-btn danger"
                aria-label="Remove receipt"
                onClick={() => setReceiptDataUrl("")}
              >
                <X size={15} strokeWidth={2} />
              </button>
            </div>
          )}

          <SheetKeypad value={amount} onChange={setAmount} />

          <button
            type="submit"
            className="primary-btn sheet-submit"
            disabled={!resolvedCategoryId || !Number(amount)}
          >
            {editing ? "Save changes" : "Add transaction"}
          </button>

          {editing && onDelete && (
            <button
              type="button"
              className="secondary-btn sheet-delete-btn"
              onClick={onDelete}
            >
              Delete transaction
            </button>
          )}
        </form>

        <NoteCommentDialog
          open={noteOpen}
          value={note}
          onCancel={() => setNoteOpen(false)}
          onConfirm={(next) => {
            setNote(next);
            setNoteOpen(false);
          }}
        />
      </>
    );
  }

  return (
    <form className="tx-form" onSubmit={handleSubmit}>
      <div className="form-head">
        <h2 className="section-title-with-icon">
          <Wallet size={18} strokeWidth={2} aria-hidden />
          {editing
            ? "Edit entry"
            : selectedCategory
              ? `Add · ${selectedLabel}`
              : "Add entry"}
        </h2>
        {editing && onCancelEdit ? (
          <button
            type="button"
            className="manage-btn is-open"
            onClick={onCancelEdit}
          >
            <X size={14} strokeWidth={2.25} aria-hidden />
            Cancel
          </button>
        ) : lockedFromCategory && onCancelDraft ? (
          <button type="button" className="manage-btn" onClick={onCancelDraft}>
            <ArrowLeft size={14} strokeWidth={2.25} aria-hidden />
            Back
          </button>
        ) : null}
      </div>

      {lockedFromCategory && selectedCategory ? (
        <div className={`category-lock-banner ${type}`}>
          <span className={`category-icon-badge ${type}`}>
            <CategoryIconView name={selectedCategory.icon} size={15} />
          </span>
          <div>
            <p className="category-lock-name">{selectedLabel}</p>
            <p className="category-lock-meta">
              {type === "expense" ? "Expense" : "Income"} · category selected
            </p>
          </div>
        </div>
      ) : (
        <div className="type-toggle" role="group" aria-label="Entry type">
          <button
            type="button"
            className={type === "expense" ? "active expense" : ""}
            onClick={() => handleTypeChange("expense")}
          >
            Expense
          </button>
          <button
            type="button"
            className={type === "income" ? "active income" : ""}
            onClick={() => handleTypeChange("income")}
          >
            Income
          </button>
        </div>
      )}

      {lockedFromCategory && siblings.length > 0 && parentCategory && (
        <div
          className="sheet-sub-chips in-form"
          role="group"
          aria-label="Subcategory"
        >
          <button
            type="button"
            className={`sheet-sub-chip ${resolvedCategoryId === parentCategory.id ? "is-active" : ""}`}
            onClick={() => setCategoryId(parentCategory.id)}
          >
            General
          </button>
          {siblings.map((child) => (
            <button
              key={child.id}
              type="button"
              className={`sheet-sub-chip ${resolvedCategoryId === child.id ? "is-active" : ""}`}
              onClick={() => setCategoryId(child.id)}
            >
              {child.name}
            </button>
          ))}
        </div>
      )}

      <div className="form-grid">
        <label className="full">
          <span>Budget account</span>
          <SmoothSelect
            value={accountId}
            onChange={setAccountId}
            required
            aria-label="Budget account"
            options={accounts.map((a) => ({
              value: a.id,
              label: a.name,
              color: a.color,
              imageDataUrl: a.iconDataUrl,
            }))}
          />
        </label>

        <label>
          <span>Amount</span>
          <input
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            autoFocus={lockedFromCategory}
          />
        </label>

        <label>
          <span>Date</span>
          <SmoothDatePicker
            value={date}
            onChange={setDate}
            required
            aria-label="Transaction date"
          />
        </label>

        {!lockedFromCategory && (
          <label className="full">
            <span>Category</span>
            <SmoothSelect
              key={type}
              value={resolvedCategoryId}
              onChange={setCategoryId}
              required
              placeholder="Select category"
              aria-label="Category"
              options={categoryOptions}
            />
          </label>
        )}

        <label className="full">
          <span>Payee</span>
          <input
            type="text"
            value={payee}
            onChange={(e) => applyRulesToPayee(e.target.value)}
            placeholder="Merchant or person"
          />
        </label>

        <label className="full feature-check">
          <input
            type="checkbox"
            checked={splitMode}
            onChange={(e) => {
              setSplitMode(e.target.checked)
              if (e.target.checked && splits.length < 2) {
                setSplits([
                  {
                    id: createId(),
                    categoryId: resolvedCategoryId,
                    amount: Number(amount) / 2 || 0,
                  },
                  {
                    id: createId(),
                    categoryId: resolvedCategoryId,
                    amount: Number(amount) / 2 || 0,
                  },
                ])
              }
            }}
          />
          <span>Split across categories</span>
        </label>

        {splitMode ? (
          <div className="full split-editor">
            {splits.map((split, index) => (
              <div key={split.id} className="split-row">
                <SmoothSelect
                  value={split.categoryId || resolvedCategoryId}
                  onChange={(v) =>
                    setSplits((prev) =>
                      prev.map((s, i) =>
                        i === index ? { ...s, categoryId: v } : s,
                      ),
                    )
                  }
                  options={categoryOptions}
                  aria-label={`Split ${index + 1} category`}
                />
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  placeholder="0"
                  value={split.amount || ""}
                  onChange={(e) =>
                    setSplits((prev) =>
                      prev.map((s, i) =>
                        i === index
                          ? { ...s, amount: Number(e.target.value) || 0 }
                          : s,
                      ),
                    )
                  }
                  aria-label={`Split ${index + 1} amount`}
                />
                <button
                  type="button"
                  className="tile-action tile-action--delete"
                  aria-label="Remove split"
                  onClick={() =>
                    setSplits((prev) => prev.filter((_, i) => i !== index))
                  }
                >
                  <X size={15} strokeWidth={2.25} />
                </button>
              </div>
            ))}
            <button
              type="button"
              className="manage-btn"
              onClick={() =>
                setSplits((prev) => [
                  ...prev,
                  {
                    id: createId(),
                    categoryId: resolvedCategoryId,
                    amount: 0,
                  },
                ])
              }
            >
              Add split line
            </button>
          </div>
        ) : null}

        <label className="full">
          <span>Note</span>
          <input
            type="text"
            placeholder="Optional note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={80}
          />
        </label>

        <div className="full tag-field">
          <span>Tags</span>
          <div className="tag-chips">
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                className="tag-chip"
                onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
              >
                #{tag}
                <X size={12} strokeWidth={2} aria-hidden />
              </button>
            ))}
          </div>
          <input
            type="text"
            value={tagDraft}
            onChange={(e) => setTagDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                addTag(tagDraft);
              }
            }}
            onBlur={() => addTag(tagDraft)}
            placeholder="Type a tag and press Enter"
            maxLength={24}
          />
        </div>

        <div className="full">{receiptBlock}</div>
      </div>

      <button
        type="submit"
        className="primary-btn"
        disabled={!resolvedCategoryId}
      >
        {editing ? "Save changes" : "Add transaction"}
      </button>

      {editing && onDelete && (
        <button
          type="button"
          className="secondary-btn full-btn danger-btn"
          onClick={onDelete}
        >
          Delete transaction
        </button>
      )}
    </form>
  );
}
