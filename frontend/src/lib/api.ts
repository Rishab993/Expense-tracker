export const CATEGORIES = [
  "Food",
  "Travel",
  "Shopping",
  "Bills",
  "Entertainment",
  "Others",
] as const;

export type ExpenseCategory = (typeof CATEGORIES)[number];

export interface User {
  _id: string;
  name: string;
  email: string;
}

export interface Expense {
  _id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  date: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface ExpenseListResponse {
  success: boolean;
  count: number;
  data: Expense[];
}

export interface ExpenseSummary {
  success: boolean;
  total_expenses: number;
  expense_count: number;
}

export interface MonthlySummary extends ExpenseSummary {
  month: number;
  year: number;
}

export interface ExpenseFilters {
  category?: ExpenseCategory;
  minAmount?: string;
  maxAmount?: string;
}

export interface ExpenseInput {
  title: string;
  amount: number;
  category: ExpenseCategory;
  notes?: string;
  date?: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const configuredApiBaseUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
const isProduction = process.env.NODE_ENV === "production";

if (isProduction && !configuredApiBaseUrl) {
  throw new Error("NEXT_PUBLIC_API_URL must be configured for production.");
}

const apiBaseUrl = (configuredApiBaseUrl || "http://localhost:4000/api").replace(
  /\/+$/,
  "",
);

if (isProduction) {
  let parsedApiBaseUrl: URL;
  try {
    parsedApiBaseUrl = new URL(apiBaseUrl);
  } catch {
    throw new Error("NEXT_PUBLIC_API_URL must be an absolute HTTPS URL.");
  }

  if (
    parsedApiBaseUrl.protocol !== "https:" ||
    ["localhost", "127.0.0.1", "::1"].includes(parsedApiBaseUrl.hostname)
  ) {
    throw new Error(
      "NEXT_PUBLIC_API_URL must use HTTPS and cannot point to localhost.",
    );
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "message" in payload &&
      typeof payload.message === "string"
        ? payload.message
        : "The request could not be completed.";

    if (
      response.status === 401 &&
      !["/auth/login", "/auth/register", "/auth/me"].includes(path)
    ) {
      window.dispatchEvent(new Event("expense-session-expired"));
    }

    throw new ApiError(message, response.status);
  }

  return payload as T;
}

const jsonBody = (body: unknown) => JSON.stringify(body);

export const api = {
  auth: {
    register: (input: { name: string; email: string; password: string }) =>
      request<ApiResponse<User>>("/auth/register", {
        method: "POST",
        body: jsonBody(input),
      }),
    login: (input: { email: string; password: string }) =>
      request<ApiResponse<User>>("/auth/login", {
        method: "POST",
        body: jsonBody(input),
      }),
    logout: () =>
      request<{ success: boolean; message: string }>("/auth/logout", {
        method: "POST",
        body: jsonBody({}),
      }),
    me: () => request<ApiResponse<User>>("/auth/me"),
  },
  expenses: {
    list: (filters: ExpenseFilters = {}) => {
      const query = new URLSearchParams();
      if (filters.category) query.set("category", filters.category);
      if (filters.minAmount) query.set("minAmount", filters.minAmount);
      if (filters.maxAmount) query.set("maxAmount", filters.maxAmount);
      const suffix = query.size > 0 ? `?${query.toString()}` : "";
      return request<ExpenseListResponse>(`/expenses${suffix}`);
    },
    summary: () => request<ExpenseSummary>("/expenses/summary"),
    monthlySummary: (month: number) =>
      request<MonthlySummary>(`/expenses/monthly-summary?month=${month}`),
    create: (input: ExpenseInput) =>
      request<ApiResponse<Expense>>("/expenses", {
        method: "POST",
        body: jsonBody(input),
      }),
    update: (id: string, input: Partial<ExpenseInput>) =>
      request<ApiResponse<Expense>>(`/expenses/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: jsonBody(input),
      }),
    remove: (id: string) =>
      request<{ success: boolean; message: string }>(
        `/expenses/${encodeURIComponent(id)}`,
        { method: "DELETE" },
      ),
  },
};
