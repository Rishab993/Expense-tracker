"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, RotateCw } from "lucide-react";
import { CategoryChart } from "@/components/category-chart";
import { ExpenseTable } from "@/components/expense-table";
import { PageHeading } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  api,
  type Expense,
  type ExpenseSummary,
  type MonthlySummary,
} from "@/lib/api";
import { formatAmount, monthName, sumByCategory } from "@/lib/format";

export default function DashboardPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [summary, setSummary] = useState<ExpenseSummary | null>(null);
  const [monthly, setMonthly] = useState<MonthlySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const categories = useMemo(() => sumByCategory(expenses), [expenses]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const currentMonth = new Date().getMonth() + 1;
      const [overall, current, list] = await Promise.all([
        api.expenses.summary(),
        api.expenses.monthlySummary(currentMonth),
        api.expenses.list(),
      ]);
      setSummary(overall);
      setMonthly(current);
      setExpenses(list.data);
      setError("");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Your overview could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const currentMonth = new Date().getMonth() + 1;
    Promise.all([
      api.expenses.summary(),
      api.expenses.monthlySummary(currentMonth),
      api.expenses.list(),
    ])
      .then(([overall, current, list]) => {
        if (!active) return;
        setSummary(overall);
        setMonthly(current);
        setExpenses(list.data);
        setError("");
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Your overview could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <PageHeading
        eyebrow="Your finances"
        title="Overview"
        description="A clear picture of where your money is going."
        action={
          <Button
            render={<Link href="/expenses" />}
            nativeButton={false}
            variant="outline"
            className="h-9 rounded-sm border-border bg-transparent px-3 text-xs"
          >
            All expenses <ArrowRight size={14} />
          </Button>
        }
      />

      {error && (
        <div
          role="alert"
          className="mb-7 flex flex-wrap items-center justify-between gap-3 border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          <span>{error}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setLoading(true);
              void load();
            }}
          >
            <RotateCw size={14} /> Try again
          </Button>
        </div>
      )}

      <section
        aria-label="Spending totals"
        className="grid border-y border-border sm:grid-cols-3"
      >
        <Metric
          label="Spent this month"
          value={monthly ? formatAmount(monthly.total_expenses) : "—"}
          detail={
            monthly
              ? `${monthName(monthly.month)} ${monthly.year}`
              : "Current month"
          }
          loading={loading}
        />
        <Metric
          label="All-time spending"
          value={summary ? formatAmount(summary.total_expenses) : "—"}
          detail="Across your recorded expenses"
          loading={loading}
          className="border-t border-border sm:border-t-0 sm:border-l"
        />
        <Metric
          label="Expense records"
          value={summary ? summary.expense_count.toLocaleString() : "—"}
          detail={
            monthly
              ? `${monthly.expense_count} this month`
              : "Your full history"
          }
          loading={loading}
          className="border-t border-border sm:border-l"
        />
      </section>

      <div className="mt-10 grid gap-10 xl:grid-cols-[1.05fr_0.95fr] xl:gap-14">
        <section>
          <div className="mb-5 flex items-end justify-between border-b border-border pb-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
                Spending mix
              </p>
              <h2 className="mt-1 text-lg font-semibold tracking-[-0.03em]">
                By category
              </h2>
            </div>
            <span className="text-xs text-muted-foreground">All time</span>
          </div>
          {loading ? (
            <Skeleton className="h-[260px] w-full" />
          ) : (
            <CategoryChart data={categories} />
          )}
        </section>

        <section>
          <div className="mb-1 flex items-end justify-between border-b border-border pb-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
                Latest activity
              </p>
              <h2 className="mt-1 text-lg font-semibold tracking-[-0.03em]">
                Recent expenses
              </h2>
            </div>
            <Link
              href="/expenses"
              className="text-xs font-medium text-primary hover:underline"
            >
              View all
            </Link>
          </div>
          {loading ? (
            <div className="space-y-4 pt-5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : expenses.length === 0 ? (
            <div className="border-b border-border py-12 text-center">
              <p className="text-sm font-medium">Nothing recorded yet.</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Add your first expense to see your spending here.
              </p>
              <Button
                render={<Link href="/expenses" />}
                nativeButton={false}
                variant="link"
                size="sm"
                className="mt-3 text-primary"
              >
                Add an expense <ArrowRight size={14} />
              </Button>
            </div>
          ) : (
            <div className="mt-1">
              <ExpenseTable expenses={expenses.slice(0, 5)} />
            </div>
          )}
        </section>
      </div>
    </>
  );
}

function Metric({
  label,
  value,
  detail,
  loading,
  className = "",
}: {
  label: string;
  value: string;
  detail: string;
  loading: boolean;
  className?: string;
}) {
  return (
    <div className={`px-0 py-5 sm:px-5 sm:first:pl-0 ${className}`}>
      <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
      {loading ? (
        <Skeleton className="mt-3 h-8 w-36" />
      ) : (
        <p className="mt-2 font-heading text-[1.65rem] font-semibold tracking-[-0.05em] tabular-nums">
          {value}
        </p>
      )}
      <p className="mt-1 text-[11px] text-muted-foreground">{detail}</p>
    </div>
  );
}
