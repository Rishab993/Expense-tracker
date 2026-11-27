"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  LogOut,
  ReceiptText,
  ShieldCheck,
  WalletCards,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/auth-context";
import { cn } from "@/lib/utils";

const navigation = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/expenses", label: "Expenses", icon: ReceiptText },
  { href: "/monthly", label: "Monthly summary", icon: WalletCards },
];

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const { user, loading, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [signOutError, setSignOutError] = useState("");

  const handleSignOut = async () => {
    setSignOutError("");
    try {
      await signOut();
    } catch (error) {
      setSignOutError(
        error instanceof Error ? error.message : "Could not sign out.",
      );
    }
  };

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, router, user]);

  if (loading || !user) {
    return (
      <main className="min-h-screen bg-background px-6 py-10">
        <div className="mx-auto max-w-6xl space-y-6">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-border bg-[#f7f6f2] px-5 py-6 lg:flex">
        <Link href="/dashboard" className="flex items-center gap-3 px-2">
          <span className="flex size-8 items-center justify-center rounded-sm bg-primary text-primary-foreground">
            <span className="size-2 rounded-full bg-[#d2d7c8]" />
          </span>
          <span className="text-[15px] font-semibold tracking-[-0.04em]">
            ledger
          </span>
        </Link>

        <div className="mt-14 px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Workspace
        </div>
        <nav className="mt-3 space-y-1" aria-label="Main navigation">
          {navigation.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center gap-3 rounded-sm px-3 text-[13px] transition-colors",
                  active
                    ? "bg-[#e9e9e2] font-medium text-foreground"
                    : "text-muted-foreground hover:bg-[#efeee9] hover:text-foreground",
                )}
              >
                <Icon size={16} strokeWidth={1.7} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-border pt-5">
          <div className="flex items-center gap-3 px-2">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#e6e8df] text-xs font-semibold text-primary">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium">{user.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">
                {user.email}
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Sign out"
              onClick={() => void handleSignOut()}
              className="text-muted-foreground"
            >
              <LogOut size={15} />
            </Button>
          </div>
          <div className="mt-5 flex items-center gap-2 px-2 text-[11px] text-muted-foreground">
            <ShieldCheck size={14} />
            Private workspace
          </div>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-[248px]">
        <header className="flex h-[60px] items-center justify-between border-b border-border px-5 sm:px-8 lg:hidden">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <span className="flex size-7 items-center justify-center rounded-sm bg-primary text-primary-foreground">
              <span className="size-1.5 rounded-full bg-[#d2d7c8]" />
            </span>
            <span className="text-sm font-semibold tracking-[-0.04em]">
              ledger
            </span>
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void handleSignOut()}
            className="text-muted-foreground"
          >
            <LogOut size={15} />
            Sign out
          </Button>
        </header>

        <main className="mx-auto min-h-screen max-w-[1440px] px-5 pb-24 pt-8 sm:px-8 sm:pt-10 lg:px-12 lg:pb-12 lg:pt-12">
          {signOutError && (
            <p
              role="alert"
              className="mb-6 border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive"
            >
              {signOutError}
            </p>
          )}
          {children}
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-border bg-background/95 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 backdrop-blur-sm lg:hidden"
        aria-label="Mobile navigation"
      >
        {navigation.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-12 flex-col items-center justify-center gap-1 text-[10px]",
                active ? "font-semibold text-primary" : "text-muted-foreground",
              )}
            >
              <Icon size={18} strokeWidth={active ? 2 : 1.6} />
              {item.label === "Monthly summary" ? "Monthly" : item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
