"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, RotateCw, SlidersHorizontal } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { ExpenseFormDialog } from "@/components/expense-form-dialog";
import { ExpenseTable } from "@/components/expense-table";
import { PageHeading } from "@/components/page-heading";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  api,
  CATEGORIES,
  type Expense,
  type ExpenseCategory,
  type ExpenseFilters,
  type ExpenseInput,
} from "@/lib/api";
import {
  expenseFiltersSchema,
  type ExpenseFiltersFormValues,
} from "@/lib/schemas";

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState<ExpenseFilters>({});
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);
  const [deleting, setDeleting] = useState(false);
  const filterForm = useForm<ExpenseFiltersFormValues>({
    resolver: zodResolver(expenseFiltersSchema),
    defaultValues: { category: "all", minAmount: "", maxAmount: "" },
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.expenses.list(filters);
      setExpenses(response.data);
      setError("");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Expenses could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    let active = true;
    api.expenses
      .list(filters)
      .then((response) => {
        if (active) {
          setExpenses(response.data);
          setError("");
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Expenses could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filters]);

  const applyFilters = (values: ExpenseFiltersFormValues) => {
    setLoading(true);
    setError("");
    setFilters({
      ...(values.category !== "all"
        ? { category: values.category as ExpenseCategory }
        : {}),
      ...(values.minAmount ? { minAmount: values.minAmount } : {}),
      ...(values.maxAmount ? { maxAmount: values.maxAmount } : {}),
    });
  };

  const saveExpense = async (input: ExpenseInput) => {
    if (editing) {
      await api.expenses.update(editing._id, input);
    } else {
      await api.expenses.create(input);
    }
    setLoading(true);
    await load();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    try {
      await api.expenses.remove(deleteTarget._id);
      setDeleteTarget(null);
      setLoading(true);
      await load();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The expense could not be deleted.",
      );
    } finally {
      setDeleting(false);
    }
  };

  const clearFilters = () => {
    if (Object.keys(filters).length > 0) setLoading(true);
    setError("");
    filterForm.reset({ category: "all", minAmount: "", maxAmount: "" });
    setFilters({});
  };

  return (
    <>
      <PageHeading
        eyebrow="Your records"
        title="Expenses"
        description="Review, filter and keep your expense history up to date."
        action={
          <Button
            type="button"
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
            className="h-9 rounded-sm bg-primary px-3 text-xs"
          >
            <Plus size={15} /> Add expense
          </Button>
        }
      />

      <form
        onSubmit={filterForm.handleSubmit(applyFilters)}
        className="mb-6 flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end"
      >
        <div className="flex items-center gap-2 pb-1 text-muted-foreground">
          <SlidersHorizontal size={15} />
          <span className="text-xs font-medium">Filter</span>
        </div>
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-[1.2fr_1fr_1fr]">
          <div className="space-y-1.5">
            <label
              htmlFor="filter-category"
              className="text-[10px] font-medium text-muted-foreground"
            >
              Category
            </label>
            <Controller
              control={filterForm.control}
              name="category"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={(value) => value && field.onChange(value)}
                >
                  <SelectTrigger
                    id="filter-category"
                    className="h-9 w-full rounded-sm bg-transparent"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All categories</SelectItem>
                    {CATEGORIES.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="filter-min"
              className="text-[10px] font-medium text-muted-foreground"
            >
              Minimum amount
            </label>
            <Input
              id="filter-min"
              type="number"
              min="0"
              step="0.01"
              placeholder="No minimum"
              aria-invalid={Boolean(filterForm.formState.errors.minAmount)}
              {...filterForm.register("minAmount")}
              className="h-9 rounded-sm"
            />
            {filterForm.formState.errors.minAmount?.message && (
              <p className="text-[11px] text-destructive">
                {filterForm.formState.errors.minAmount.message}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="filter-max"
              className="text-[10px] font-medium text-muted-foreground"
            >
              Maximum amount
            </label>
            <Input
              id="filter-max"
              type="number"
              min="0"
              step="0.01"
              placeholder="No maximum"
              aria-invalid={Boolean(filterForm.formState.errors.maxAmount)}
              {...filterForm.register("maxAmount")}
              className="h-9 rounded-sm"
            />
            {filterForm.formState.errors.maxAmount?.message && (
              <p className="text-[11px] text-destructive">
                {filterForm.formState.errors.maxAmount.message}
              </p>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            type="submit"
            variant="outline"
            className="h-9 rounded-sm px-4 text-xs"
          >
            Apply
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={clearFilters}
            className="h-9 rounded-sm px-3 text-xs text-muted-foreground"
          >
            Clear
          </Button>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="mb-5 flex items-center justify-between gap-3 border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          {error}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void load()}
          >
            <RotateCw size={14} /> Retry
          </Button>
        </div>
      )}

      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          {loading ? "Loading records…" : `${expenses.length} records`}
        </p>
        {Object.keys(filters).length > 0 && (
          <p className="text-[11px] text-muted-foreground">Filtered results</p>
        )}
      </div>

      {loading ? (
        <div className="space-y-4 border-t border-border pt-5">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : expenses.length === 0 ? (
        <div className="border-y border-border py-16 text-center">
          <p className="text-sm font-medium">
            {Object.keys(filters).length
              ? "No expenses match these filters."
              : "No expenses yet."}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {Object.keys(filters).length
              ? "Try another category or amount range."
              : "Add a record to start building your spending history."}
          </p>
          {Object.keys(filters).length > 0 ? (
            <Button
              type="button"
              variant="link"
              onClick={clearFilters}
              className="mt-2 text-primary"
            >
              Clear filters
            </Button>
          ) : (
            <Button
              type="button"
              variant="link"
              onClick={() => setDialogOpen(true)}
              className="mt-2 text-primary"
            >
              Add your first expense
            </Button>
          )}
        </div>
      ) : (
        <div className="border-t border-border">
          <ExpenseTable
            expenses={expenses}
            onEdit={(expense) => {
              setEditing(expense);
              setDialogOpen(true);
            }}
            onDelete={setDeleteTarget}
          />
        </div>
      )}

      {dialogOpen && (
        <ExpenseFormDialog
          key={editing?._id ?? "new-expense"}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          expense={editing}
          onSave={saveExpense}
        />
      )}

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent className="rounded-md border border-border bg-[#fbfaf7]">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this expense?</AlertDialogTitle>
            <AlertDialogDescription>
              “{deleteTarget?.title}” will be removed from your expense history.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="bg-transparent">
            <AlertDialogCancel disabled={deleting} className="rounded-sm">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={() => void confirmDelete()}
              className="rounded-sm bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? "Deleting…" : "Delete expense"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
