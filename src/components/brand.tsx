import Link from "next/link";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/** Solid accent square with a geometric "F". Uses currentColor so it follows the theme. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-6 shrink-0 text-primary", className)}>
      <rect width="24" height="24" rx="5" fill="currentColor" />
      <path d="M8 6.5h8.5v2.6h-5.6v2.5h4.9v2.6h-4.9v4.3H8V6.5Z" fill="#fff" />
      <rect x="14.2" y="15.6" width="2.9" height="2.9" rx="0.6" fill="#fff" />
    </svg>
  );
}

/**
 * Plain-text wordmark. (The old version clipped the "M" because it used a
 * gradient with background-clip:text plus negative tracking.)
 */
export function Logo({
  href = "/",
  className,
  hideTextOnMobile,
}: {
  href?: string;
  className?: string;
  hideTextOnMobile?: boolean;
  /** @deprecated kept for older call sites */
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-label={siteConfig.name}
      className={cn("flex items-center gap-2 rounded-md text-foreground", className)}
    >
      <LogoMark />
      <span className={cn("text-[15px] leading-none font-semibold", hideTextOnMobile && "hidden sm:inline")}>
        {siteConfig.shortName}
      </span>
    </Link>
  );
}
