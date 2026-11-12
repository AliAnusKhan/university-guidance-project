"use client";

import Link from "next/link";
import { useTransition } from "react";
import { ExternalLink, LogOut } from "lucide-react";
import { logout } from "@/app/(auth)/actions";
import { UserAvatar } from "@/components/user-avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function UserMenu({ name, email }: { name: string; email: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex items-center gap-2 rounded-md p-1 text-sm text-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring data-popup-open:bg-accent"
        aria-label="Account menu"
      >
        <UserAvatar name={name} size="sm" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={6} className="w-60 rounded-lg p-1 shadow-elevated ring-0 border">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2 py-1.5">
            <p className="truncate text-sm font-medium text-foreground">{name}</p>
            <p className="truncate text-xs font-normal text-muted-foreground">{email}</p>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/" />} className="gap-2 text-sm">
          <ExternalLink className="size-4 text-muted-foreground" />
          Website
        </DropdownMenuItem>
        <DropdownMenuItem
          className="gap-2 text-sm"
          disabled={pending}
          onClick={() => startTransition(() => logout())}
        >
          <LogOut className="size-4 text-muted-foreground" />
          {pending ? "Logging out…" : "Log out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
