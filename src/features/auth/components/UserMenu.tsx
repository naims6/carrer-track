"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { LogOut, ShieldCheck, User } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { Button } from "@/components/ui/button";
import type { PublicUser } from "@/features/auth/data/demo-users";

interface UserMenuProps {
  user: PublicUser;
  onLogout: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function UserMenu({ user, onLogout }: UserMenuProps) {
  const [imageError, setImageError] = useState(false);
  const showImage = Boolean(user.avatarUrl) && !imageError;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label={`Account menu for ${user.name}`}
          title={user.name}
          className="h-8 w-8 shrink-0 cursor-pointer overflow-hidden rounded-full border-border bg-muted p-0 text-xs font-semibold text-foreground hover:border-foreground/30"
        >
          {showImage && user.avatarUrl ? (
            <Image
              src={user.avatarUrl}
              alt={user.name}
              width={32}
              height={32}
              unoptimized
              onError={() => setImageError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <span aria-hidden="true" className="select-none tracking-wide">
              {getInitials(user.name)}
            </span>
          )}
        </Button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 w-56 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
        >
          <div className="px-2.5 py-2">
            <p className="truncate text-sm font-medium text-foreground">
              {user.name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {user.email}
            </p>
          </div>

          <DropdownMenu.Separator className="my-1 h-px bg-border" />

          {user.accountRole === "admin" && (
            <DropdownMenu.Item asChild>
              <Link
                href="/admin"
                className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm font-medium text-primary outline-none transition-colors data-[highlighted]:bg-muted"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Admin Dashboard</span>
              </Link>
            </DropdownMenu.Item>
          )}

          <DropdownMenu.Item asChild>
            <Link
              href="/profile"
              className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm font-medium text-foreground outline-none transition-colors data-[highlighted]:bg-muted"
            >
              <User className="h-4 w-4 text-muted-foreground" />
              <span>Profile &amp; Progress</span>
            </Link>
          </DropdownMenu.Item>

          <DropdownMenu.Item
            onSelect={onLogout}
            className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm font-medium text-destructive outline-none transition-colors data-[highlighted]:bg-destructive/10 data-[highlighted]:text-destructive"
          >
            <LogOut className="h-4 w-4" />
            <span>Log out</span>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
