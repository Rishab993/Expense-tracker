"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORIES, type Expense, type ExpenseInput } from "@/lib/api";
import {
  expenseSchema,
  type ExpenseFormOutput,
  type ExpenseFormValues,
} from "@/lib/schemas";
import { toDateInputValue } from "@/lib/format";

export function ExpenseFormDialog({
  open,
  onOpenChange,
  expense,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense?: Expense | null;
  onSave: (input: ExpenseInput) => Promise<void>;
}) {
  const [submitError, setSubmitError] = useState("");
  const form = useForm<ExpenseFormValues, unknown, ExpenseFormOutput>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      title: expense?.title ?? "",
      amount: expense ? String(expense.amount) : "",
      category: expense?.category ?? "Food",
      date: expense
        ? toDateInputValue(expense.date)
        : new Date().toISOString().slice(0, 10),
      notes: expense?.notes ?? "",
    },
  });

  const submit = async (values: ExpenseFormOutput) => {
    setSubmitError("");
    try {
      await onSave({
        title: values.title.trim(),
        amount: Number(values.amount),
        category: values.category,
        date: values.date,
        notes: values.notes.trim(),
      });
      onOpenChange(false);
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "The expense could not be saved.",
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] rounded-md border border-border bg-[#fbfaf7] p-0 sm:max-w-lg">
        <form onSubmit={form.handleSubmit(submit)}>
          <DialogHeader className="border-b border-border px-6 py-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Expense record
            </p>
            <DialogTitle className="text-xl tracking-[-0.035em]">
              {expense ? "Edit expense" : "Add an expense"}
            </DialogTitle>
            <DialogDescription>
              Keep the details simple. You can update this record later.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-5 px-6 py-5">
            <div className="space-y-2">
              <Label htmlFor="expense-title">Description</Label>
              <Input
                id="expense-title"
                placeholder="e.g. Lunch with the team"
                aria-invalid={Boolean(form.formState.errors.title)}
                {...form.register("title")}
              />
              <FieldError message={form.formState.errors.title?.message} />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="expense-amount">Amount</Label>
                <Input
                  id="expense-amount"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="0.01"
                  placeholder="0.00"
                  aria-invalid={Boolean(form.formState.errors.amount)}
                  {...form.register("amount")}
                />
                <FieldError message={form.formState.errors.amount?.message} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="expense-date">Date</Label>
                <Input
                  id="expense-date"
                  type="date"
                  aria-invalid={Boolean(form.formState.errors.date)}
                  {...form.register("date")}
                />
                <FieldError message={form.formState.errors.date?.message} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="expense-category">Category</Label>
              <Controller
                control={form.control}
                name="category"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger
                      id="expense-category"
                      className="h-10 w-full rounded-sm"
                      aria-invalid={Boolean(form.formState.errors.category)}
                    >
                      <SelectValue placeholder="Choose a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError message={form.formState.errors.category?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="expense-notes">Notes</Label>
              <Textarea
                id="expense-notes"
                rows={3}
                placeholder="Optional"
                aria-invalid={Boolean(form.formState.errors.notes)}
                {...form.register("notes")}
              />
              <FieldError message={form.formState.errors.notes?.message} />
            </div>

            {submitError && (
              <p role="alert" className="text-sm text-destructive">
                {submitError}
              </p>
            )}
          </div>

          <DialogFooter className="border-t border-border bg-transparent px-6 py-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-sm"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={form.formState.isSubmitting}
              className="rounded-sm bg-primary px-4"
            >
              {form.formState.isSubmitting && (
                <LoaderCircle className="animate-spin" size={15} />
              )}
              {expense ? "Save changes" : "Add expense"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? (
    <p className="text-xs text-destructive">{message}</p>
  ) : null;
}
