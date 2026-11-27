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
import { registerSchema, type RegisterFormValues } from "@/lib/schemas";

export default function RegisterPage() {
  const router = useRouter();
  const {
    user,
    loading: sessionLoading,
    sessionError,
    refreshSession,
  } = useAuth();
  const [serverError, setServerError] = useState("");
  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
  });

  useEffect(() => {
    if (!sessionLoading && user) router.replace("/dashboard");
  }, [router, sessionLoading, user]);

  const submit = async (values: RegisterFormValues) => {
    setServerError("");
    try {
      await api.auth.register({
        name: values.name,
        email: values.email,
        password: values.password,
      });
      const session = await refreshSession();
      if (!session) throw new Error("Your session could not be started.");
      router.replace("/dashboard");
    } catch (error) {
      setServerError(
        error instanceof Error
          ? error.message
          : "Unable to create your account right now.",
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

        <div className="mt-12 border-b border-border pb-7">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            A clearer view of your spending
          </p>
          <h1 className="font-heading text-3xl font-semibold tracking-[-0.045em]">
            Start with the essentials.
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Create your private account in a moment.
          </p>
        </div>

        <form
          className="mt-6 space-y-4"
          onSubmit={form.handleSubmit(submit)}
          noValidate
        >
          <div className="space-y-2">
            <Label htmlFor="register-name">Name</Label>
            <Input
              id="register-name"
              autoComplete="name"
              placeholder="Your name"
              aria-invalid={Boolean(form.formState.errors.name)}
              {...form.register("name")}
            />
            <FieldError message={form.formState.errors.name?.message} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="register-email">Email address</Label>
            <Input
              id="register-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={Boolean(form.formState.errors.email)}
              {...form.register("email")}
            />
            <FieldError message={form.formState.errors.email?.message} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="register-password">Password</Label>
            <Input
              id="register-password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              aria-invalid={Boolean(form.formState.errors.password)}
              {...form.register("password")}
            />
            <FieldError message={form.formState.errors.password?.message} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="register-confirm-password">Confirm password</Label>
            <Input
              id="register-confirm-password"
              type="password"
              autoComplete="new-password"
              placeholder="Enter your password again"
              aria-invalid={Boolean(form.formState.errors.confirmPassword)}
              {...form.register("confirmPassword")}
            />
            <FieldError
              message={form.formState.errors.confirmPassword?.message}
            />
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
                Create account <ArrowRight size={15} />
              </>
            )}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
          >
            Sign in
          </Link>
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
