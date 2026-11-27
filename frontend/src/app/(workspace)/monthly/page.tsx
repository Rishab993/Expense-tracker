"use client";

import { useEffect, useMemo, useState } from "react";
import { RotateCw } from "lucide-react";
import { CategoryChart } from "@/components/category-chart";
import { PageHeading } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { api, type Expense, type MonthlySummary } from "@/lib/api";
import { formatAmount, monthName, sumByCategory } from "@/lib/format";

export default function MonthlyPage() {
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async (selectedMonth: number) => {
    setLoading(true);
    setError("");
    try {
      const [monthly, list] = await Promise.all([
        api.expenses.monthlySummary(selectedMonth),
        api.expenses.list(),
      ]);
      setSummary(monthly);
      setExpenses(list.data);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The monthly summary could not be loaded.",
      );
      setSummary(null);
      setExpenses([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    Promise.all([api.expenses.monthlySummary(month), api.expenses.list()])
      .then(([monthly, list]) => {
        if (!active) return;
        setSummary(monthly);
        setExpenses(list.data);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "The monthly summary could not be loaded.",
          );
          setSummary(null);
          setExpenses([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [month]);

  const monthExpenses = useMemo(
    () =>
      expenses.filter((expense) => {
        const date = new Date(expense.date);
        return (
          !Number.isNaN(date.getTime()) &&
          date.getFullYear() === (summary?.year ?? new Date().getFullYear()) &&
          date.getMonth() + 1 === month
        );
      }),
    [expenses, month, summary?.year],
  );
  const categories = useMemo(
    () => sumByCategory(monthExpenses),
    [monthExpenses],
  );
  const categoryTotal = categories.reduce((total, item) => total + item.amount, 0);

  return (
    <>
      <PageHeading
        eyebrow="Monthly report"
        title="Spending, by month."
        description="A closer look at your recorded activity for the selected month."
        action={
          <div className="flex items-center gap-3">
            <label htmlFor="summary-month" className="text-xs text-muted-foreground">
              Period
            </label>
            <Select
              value={String(month)}
              onValueChange={(value) => {
                if (value) {
                  setLoading(true);
                  setError("");
                  setMonth(Number(value));
                }
              }}
            >
              <SelectTrigger
                id="summary-month"
                className="h-9 w-36 rounded-sm bg-transparent"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 12 }, (_, index) => index + 1).map(
                  (monthNumber) => (
                    <SelectItem key={monthNumber} value={String(monthNumber)}>
                      {monthName(monthNumber)}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </div>
        }
      />

      {error && (
        <div
          role="alert"
          className="mb-6 flex items-center justify-between gap-3 border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          {error}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void load(month)}
          >
            <RotateCw size={14} /> Retry
          </Button>
        </div>
      )}

      <section className="grid gap-8 border-b border-border pb-8 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <p className="text-[11px] font-medium text-muted-foreground">
            {summary
              ? `${monthName(summary.month)} ${summary.year}`
              : "Selected month"}
          </p>
          {loading ? (
            <Skeleton className="mt-3 h-12 w-56" />
          ) : (
            <p className="mt-2 font-heading text-4xl font-semibold tracking-[-0.055em] tabular-nums sm:text-5xl">
              {formatAmount(summary?.total_expenses ?? 0)}
            </p>
          )}
          <p className="mt-2 text-xs text-muted-foreground">
            Total recorded spending
          </p>
        </div>
        <div className="border-t border-border pt-4 sm:min-w-48 sm:border-l sm:border-t-0 sm:pb-1 sm:pl-7 sm:pt-0">
          <p className="text-[11px] font-medium text-muted-foreground">
            Expense records
          </p>
          {loading ? (
            <Skeleton className="mt-3 h-8 w-20" />
          ) : (
            <p className="mt-2 font-heading text-2xl font-semibold tracking-[-0.04em] tabular-nums">
              {summary?.expense_count.toLocaleString() ?? "0"}
            </p>
          )}
          <p className="mt-1 text-[11px] text-muted-foreground">For this period</p>
        </div>
      </section>

      <section className="mt-9 grid gap-10 xl:grid-cols-[1.1fr_0.9fr] xl:gap-16">
        <div>
          <div className="mb-5 border-b border-border pb-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
              Category breakdown
            </p>
            <h2 className="mt-1 text-lg font-semibold tracking-[-0.03em]">
              Where it went
            </h2>
          </div>
          {loading ? (
            <Skeleton className="h-[260px] w-full" />
          ) : (
            <CategoryChart data={categories} />
          )}
          {!loading && categoryTotal > 0 && (
            <p className="mt-3 text-[11px] text-muted-foreground">
              Category totals are calculated from expense records for this month.
            </p>
          )}
        </div>

        <div>
          <div className="mb-5 flex items-end justify-between border-b border-border pb-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
                Detail
              </p>
              <h2 className="mt-1 text-lg font-semibold tracking-[-0.03em]">
                By category
              </h2>
            </div>
            {!loading && (
              <span className="text-xs text-muted-foreground">
                {categories.length} categories
              </span>
            )}
          </div>

          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : categories.length === 0 ? (
            <p className="border-b border-border py-8 text-sm text-muted-foreground">
              No expenses recorded for {monthName(month)}.
            </p>
          ) : (
            <div>
              {categories.map((item) => {
                const share = categoryTotal
                  ? Math.round((item.amount / categoryTotal) * 100)
                  : 0;
                return (
                  <div
                    key={item.category}
                    className="grid grid-cols-[1fr_auto] gap-x-4 border-b border-border py-4"
                  >
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <span className="size-1.5 rounded-full bg-[#75816b]" />
                      {item.category}
                      <span className="text-xs font-normal text-muted-foreground">
                        {item.count} {item.count === 1 ? "record" : "records"}
                      </span>
                    </div>
                    <span className="row-span-2 text-sm font-medium tabular-nums">
                      {formatAmount(item.amount)}
                    </span>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-1 flex-1 bg-[#e7e6df]">
                        <div
                          className="h-full bg-[#75816b]"
                          style={{ width: `${share}%` }}
                        />
                      </div>
                      <span className="w-8 text-right text-[10px] text-muted-foreground">
                        {share}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
