import { z } from "zod";
import { CATEGORIES } from "@/lib/api";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, "Enter your name.").max(100),
    email: z.string().trim().email("Enter a valid email address."),
    password: z
      .string()
      .min(8, "Use at least 8 characters.")
      .refine((value) => new TextEncoder().encode(value).length <= 72, {
        message: "Password must be no more than 72 bytes.",
      }),
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const expenseSchema = z.object({
  title: z.string().trim().min(1, "Add a description.").max(200),
  amount: z
    .string()
    .trim()
    .min(1, "Enter an amount.")
    .refine((value) => Number.isFinite(Number(value)) && Number(value) > 0, {
      message: "Enter an amount greater than zero.",
    }),
  category: z.enum(CATEGORIES),
  date: z.string().min(1, "Choose a date."),
  notes: z.string().max(5000, "Notes must be 5,000 characters or fewer."),
});

const filterAmountSchema = z
  .string()
  .refine(
    (value) =>
      value === "" ||
      (Number.isFinite(Number(value)) && Number(value) >= 0),
    "Enter a valid non-negative amount.",
  );

export const expenseFiltersSchema = z
  .object({
    category: z.enum(["all", ...CATEGORIES]),
    minAmount: filterAmountSchema,
    maxAmount: filterAmountSchema,
  })
  .refine(
    ({ minAmount, maxAmount }) =>
      !minAmount || !maxAmount || Number(minAmount) <= Number(maxAmount),
    {
      path: ["maxAmount"],
      message: "Maximum must be at least the minimum.",
    },
  );

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type ExpenseFormValues = z.input<typeof expenseSchema>;
export type ExpenseFormOutput = z.output<typeof expenseSchema>;
export type ExpenseFiltersFormValues = z.infer<typeof expenseFiltersSchema>;
