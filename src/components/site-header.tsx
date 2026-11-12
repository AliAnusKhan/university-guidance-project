import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/brand";
import { createClient } from "@/lib/supabase/server";

const btnGhost =
  "inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground";
const btnPrimary =
  "inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-semibold text-primary-foreground shadow-glow transition-all hover:brightness-110";

function GuestButtons() {
  return (
    <>
      <Link href="/login" className={btnGhost}>
        Log in
      </Link>
      <Link href="/signup" className={btnPrimary}>
        Get Started <ArrowRight className="size-4" />
      </Link>
    </>
  );
}

async function AuthButtons() {
  // Opt out of prerendering: auth state is per-request.
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  if (!data?.claims) return <GuestButtons />;

  return (
    <Link href="/dashboard" className={btnPrimary}>
      Dashboard <ArrowRight className="size-4" />
    </Link>
  );
}

const NAV = [
  { href: "/#courses", label: "Courses" },
  { href: "/#services", label: "Services" },
  { href: "/#why-us", label: "Why Us" },
  { href: "/#faq", label: "FAQ" },
];

export function SiteHeader() {
  return (
    <header className="glass sticky top-0 z-40 border-b border-white/5">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo hideTextOnMobile />
        <nav className="hidden items-center gap-1 text-sm lg:flex">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-md px-3 py-1.5 text-muted-foreground transition-colors hover:text-cyber"
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-1.5">
          <Suspense fallback={<GuestButtons />}>
            <AuthButtons />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
