import type { CategoryIcon } from '@/lib/categoryIcons'
import type { Category, EntryType } from '@/types'

export function isTopLevel(category: Category) {
  return !category.parentId
}

export function topLevelCategories(
  categories: Category[],
  type?: EntryType,
): Category[] {
  return categories.filter(
    (c) => isTopLevel(c) && (type === undefined || c.type === type),
  )
}

export function childCategories(
  categories: Category[],
  parentId: string,
): Category[] {
  return categories.filter((c) => c.parentId === parentId)
}

export function getCategoryMap(categories: Category[]) {
  return new Map(categories.map((c) => [c.id, c]))
}

/** "Food › Coffee" for subcategories; plain name for top-level. */
export function formatCategoryLabel(
  categories: Category[] | Map<string, Category> | Record<string, Category>,
  categoryId: string,
): string {
  const map =
    categories instanceof Map
      ? categories
      : Array.isArray(categories)
        ? getCategoryMap(categories)
        : new Map(Object.entries(categories))
  const category = map.get(categoryId)
  if (!category) return 'Unknown'
  if (!category.parentId) return category.name
  const parent = map.get(category.parentId)
  return parent ? `${parent.name} › ${category.name}` : category.name
}

/** Category + its direct children (one nesting level). */
export function categoryGroupIds(
  categories: Category[],
  categoryId: string,
): string[] {
  return [
    categoryId,
    ...categories.filter((c) => c.parentId === categoryId).map((c) => c.id),
  ]
}

export function rollupCategoryAmount(
  amounts: Map<string, number>,
  categories: Category[],
  categoryId: string,
): number {
  return categoryGroupIds(categories, categoryId).reduce(
    (sum, id) => sum + (amounts.get(id) ?? 0),
    0,
  )
}

export function categorySelectOptions(
  categories: Category[],
  type: EntryType,
): { value: string; label: string; icon: CategoryIcon }[] {
  const ofType = categories.filter((c) => c.type === type)
  const parents = topLevelCategories(ofType)
  const options: { value: string; label: string; icon: CategoryIcon }[] = []

  for (const parent of parents) {
    const children = childCategories(ofType, parent.id)
    if (children.length === 0) {
      options.push({
        value: parent.id,
        label: parent.name,
        icon: parent.icon,
      })
      continue
    }
    options.push({
      value: parent.id,
      label: parent.name,
      icon: parent.icon,
    })
    for (const child of children) {
      options.push({
        value: child.id,
        label: `${parent.name} › ${child.name}`,
        icon: child.icon,
      })
    }
  }

  return options
}

/** Drop invalid / nested-beyond-one-level parent links. */
export function normalizeCategoryParents(categories: Category[]): Category[] {
  const byId = getCategoryMap(categories)
  return categories.map((c) => {
    if (!c.parentId) {
      const { parentId: _drop, ...rest } = c
      return rest
    }
    const parent = byId.get(c.parentId)
    if (
      !parent ||
      parent.id === c.id ||
      parent.type !== c.type ||
      parent.parentId
    ) {
      const { parentId: _drop, ...rest } = c
      return rest
    }
    return c
  })
}

/** Reorder top-level categories of a type; children stay under their parent. */
export function reorderTopLevelCategories(
  categories: Category[],
  type: EntryType,
  orderedParentIds: string[],
): Category[] {
  const currentIds = topLevelCategories(categories, type).map((p) => p.id)
  if (
    orderedParentIds.length !== currentIds.length ||
    orderedParentIds.some((id) => !currentIds.includes(id))
  ) {
    return categories
  }

  const byId = getCategoryMap(categories)
  const groups = orderedParentIds.flatMap((id) => {
    const parent = byId.get(id)
    if (!parent) return []
    return [parent, ...childCategories(categories, id)]
  })
  const groupIds = new Set(groups.map((c) => c.id))

  const result: Category[] = []
  let inserted = false
  for (const c of categories) {
    if (groupIds.has(c.id)) {
      if (!inserted) {
        result.push(...groups)
        inserted = true
      }
      continue
    }
    result.push(c)
  }
  if (!inserted) result.push(...groups)
  return result
}

/** Reorder direct children under a parent. */
export function reorderChildCategories(
  categories: Category[],
  parentId: string,
  orderedChildIds: string[],
): Category[] {
  const currentIds = childCategories(categories, parentId).map((c) => c.id)
  if (
    orderedChildIds.length !== currentIds.length ||
    orderedChildIds.some((id) => !currentIds.includes(id))
  ) {
    return categories
  }

  const byId = getCategoryMap(categories)
  const reorderedChildren = orderedChildIds
    .map((id) => byId.get(id))
    .filter((c): c is Category => Boolean(c))
  const childIdSet = new Set(orderedChildIds)

  const result: Category[] = []
  let inserted = false
  for (const c of categories) {
    if (childIdSet.has(c.id)) continue
    result.push(c)
    if (c.id === parentId) {
      result.push(...reorderedChildren)
      inserted = true
    }
  }
  if (!inserted) result.push(...reorderedChildren)
  return result
}
