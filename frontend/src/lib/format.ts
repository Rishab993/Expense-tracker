import type { Expense, ExpenseCategory } from "@/lib/api";

const amountFormatter = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function formatAmount(amount: number): string {
  return amountFormatter.format(amount);
}

export function formatDate(date: string): string {
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? "—" : dateFormatter.format(parsed);
}

export function monthName(month: number, style: "long" | "short" = "long") {
  return new Intl.DateTimeFormat(undefined, { month: style }).format(
    new Date(2024, month - 1, 1),
  );
}

export interface CategorySpend {
  category: ExpenseCategory;
  amount: number;
  count: number;
}

export function sumByCategory(expenses: Expense[]): CategorySpend[] {
  const totals = new Map<ExpenseCategory, CategorySpend>();

  for (const expense of expenses) {
    const current = totals.get(expense.category) ?? {
      category: expense.category,
      amount: 0,
      count: 0,
    };
    current.amount += expense.amount;
    current.count += 1;
    totals.set(expense.category, current);
  }

  return [...totals.values()].sort((a, b) => b.amount - a.amount);
}

export function toDateInputValue(date: string): string {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";
  const local = new Date(
    parsed.getTime() - parsed.getTimezoneOffset() * 60_000,
  );
  return local.toISOString().slice(0, 10);
}
