"use client";

import { Pencil, Trash2 } from "lucide-react";
import type { Expense } from "@/lib/api";
import { formatAmount, formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function ExpenseTable({
  expenses,
  onEdit,
  onDelete,
}: {
  expenses: Expense[];
  onEdit?: (expense: Expense) => void;
  onDelete?: (expense: Expense) => void;
}) {
  const hasActions = Boolean(onEdit || onDelete);

  return (
    <Table>
      <TableHeader>
        <TableRow className="border-border hover:bg-transparent">
          <TableHead className="w-[36%] pl-0 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Description
          </TableHead>
          <TableHead className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Category
          </TableHead>
          <TableHead className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Date
          </TableHead>
          <TableHead className="text-right text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Amount
          </TableHead>
          {hasActions && <TableHead className="w-20" />}
        </TableRow>
      </TableHeader>
      <TableBody>
        {expenses.map((expense) => (
          <TableRow key={expense._id} className="border-border/80">
            <TableCell className="max-w-[220px] py-4 pl-0">
              <p className="truncate font-medium text-foreground">
                {expense.title}
              </p>
              {expense.notes && (
                <p className="mt-1 truncate text-xs text-muted-foreground">
                  {expense.notes}
                </p>
              )}
            </TableCell>
            <TableCell className="text-muted-foreground">
              <span className="inline-flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-[#87907d]" />
                {expense.category}
              </span>
            </TableCell>
            <TableCell className="text-muted-foreground">
              {formatDate(expense.date)}
            </TableCell>
            <TableCell className="text-right font-medium tabular-nums">
              {formatAmount(expense.amount)}
            </TableCell>
            {hasActions && (
              <TableCell className="pr-0">
                <div className="flex justify-end gap-1">
                  {onEdit && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Edit ${expense.title}`}
                      onClick={() => onEdit(expense)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <Pencil size={14} />
                    </Button>
                  )}
                  {onDelete && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete ${expense.title}`}
                      onClick={() => onDelete(expense)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 size={14} />
                    </Button>
                  )}
                </div>
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
