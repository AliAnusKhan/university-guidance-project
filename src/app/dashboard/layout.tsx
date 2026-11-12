import { Suspense } from "react";
import { Logo } from "@/components/brand";
import { requireProfile } from "@/lib/auth";
import { displayName } from "@/lib/format";
import type { Profile } from "@/lib/types";
import { DashboardNav, DashboardNavSkeleton } from "./_components/dashboard-nav";
import { UserMenu } from "./_components/user-menu";

const ROLE_LABEL: Record<Profile["role"], string> = {
  admin: "Admin",
  expert: "Expert",
  student: "Student",
};

async function Workspace() {
  const profile = await requireProfile();
  return <span className="truncate text-sm font-medium text-foreground">{ROLE_LABEL[profile.role]}</span>;
}

async function Account() {
  const profile = await requireProfile();
  return <UserMenu name={displayName(profile)} email={profile.email} />;
}

async function Nav() {
  const profile = await requireProfile();
  return <DashboardNav role={profile.role} />;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-card px-3 py-2 text-sm focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:border"
      >
        Skip to content
      </a>

      <header className="border-b bg-card">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <Logo href="/dashboard" />
          <span aria-hidden className="text-lg font-light text-border-strong select-none">
            /
          </span>
          <Suspense fallback={<span className="h-4 w-14 animate-pulse rounded-sm bg-muted" />}>
            <Workspace />
          </Suspense>
          <div className="ml-auto">
            <Suspense fallback={<span className="block size-9 animate-pulse rounded-full bg-muted" />}>
              <Account />
            </Suspense>
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-2 sm:px-4">
          <Suspense fallback={<DashboardNavSkeleton />}>
            <Nav />
          </Suspense>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}
