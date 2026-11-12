"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/lib/types";

const NAV: Record<UserRole, { href: string; label: string }[]> = {
  admin: [{ href: "/dashboard", label: "Overview" }],
  expert: [{ href: "/dashboard", label: "Overview" }],
  student: [
    { href: "/dashboard", label: "Overview" },
    { href: "/dashboard/requests/new", label: "New request" },
  ],
};

export function DashboardNav({ role }: { role: UserRole }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="-mb-px flex gap-1 overflow-x-auto">
      {NAV[role].map((item) => {
        const active =
          item.href === "/dashboard"
            ? pathname === "/dashboard" || (pathname.startsWith("/dashboard/requests/") && !pathname.endsWith("/new"))
            : pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative border-b-2 px-2 pt-2 pb-2.5 text-sm whitespace-nowrap transition-colors",
              active
                ? "border-foreground font-medium text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <span className="rounded-md px-1 py-1">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function DashboardNavSkeleton() {
  return (
    <div className="flex gap-4 pt-2 pb-3">
      <span className="h-4 w-16 animate-pulse rounded-sm bg-muted" />
      <span className="h-4 w-20 animate-pulse rounded-sm bg-muted" />
    </div>
  );
}
