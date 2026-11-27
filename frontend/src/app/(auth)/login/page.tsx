"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/auth-context";
import { api } from "@/lib/api";
import { loginSchema, type LoginFormValues } from "@/lib/schemas";

export default function LoginPage() {
  const router = useRouter();
  const {
    user,
    loading: sessionLoading,
    sessionError,
    refreshSession,
  } = useAuth();
  const [serverError, setServerError] = useState("");
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (!sessionLoading && user) router.replace("/dashboard");
  }, [router, sessionLoading, user]);

  const submit = async (values: LoginFormValues) => {
    setServerError("");
    try {
      await api.auth.login(values);
      const session = await refreshSession();
      if (!session) throw new Error("Your session could not be started.");
      router.replace("/dashboard");
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : "Unable to sign in right now.",
      );
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
      <div className="w-full max-w-[410px]">
        <Link href="/" className="inline-flex items-center gap-3">
          <span className="flex size-8 items-center justify-center rounded-sm bg-primary">
            <span className="size-2 rounded-full bg-[#d2d7c8]" />
          </span>
          <span className="text-[15px] font-semibold tracking-[-0.04em]">
            ledger
          </span>
        </Link>

        <div className="mt-16 border-b border-border pb-7">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Your finances, in focus
          </p>
          <h1 className="font-heading text-3xl font-semibold tracking-[-0.045em]">
            Welcome back.
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Sign in to pick up where you left off.
          </p>
        </div>

        <form
          className="mt-7 space-y-5"
          onSubmit={form.handleSubmit(submit)}
          noValidate
        >
          <div className="space-y-2">
            <Label htmlFor="login-email">Email address</Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={Boolean(form.formState.errors.email)}
              {...form.register("email")}
            />
            <FieldError message={form.formState.errors.email?.message} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="login-password">Password</Label>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Your password"
              aria-invalid={Boolean(form.formState.errors.password)}
              {...form.register("password")}
            />
            <FieldError message={form.formState.errors.password?.message} />
          </div>

          {sessionError && (
            <p role="alert" className="text-sm text-destructive">
              {sessionError}
            </p>
          )}
          {serverError && (
            <p role="alert" className="text-sm text-destructive">
              {serverError}
            </p>
          )}

          <Button
            type="submit"
            disabled={form.formState.isSubmitting}
            className="h-10 w-full rounded-sm bg-primary text-sm"
          >
            {form.formState.isSubmitting ? (
              <LoaderCircle className="animate-spin" size={16} />
            ) : (
              <>
                Sign in <ArrowRight size={15} />
              </>
            )}
          </Button>
        </form>

        <p className="mt-7 text-center text-sm text-muted-foreground">
          New to Ledger?{" "}
          <Link
            href="/register"
            className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
          >
            Create an account
          </Link>
        </p>
        <p className="mt-12 text-center text-[11px] leading-5 text-muted-foreground">
          Your session is protected with a secure, HttpOnly cookie.
        </p>
      </div>
    </main>
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? (
    <p className="text-xs text-destructive">{message}</p>
  ) : null;
}
