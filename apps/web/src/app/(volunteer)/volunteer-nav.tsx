"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Wordmark } from "@/components/brand/wordmark";
import {
  RiChat3Line,
  RiChat3Fill,
  RiHome5Line,
  RiHome5Fill,
  RiCalendarLine,
  RiCalendarFill,
  RiGraduationCapLine,
  RiGraduationCapFill,
  RiUserLine,
  RiUserFill,
  RiLogoutBoxLine,
} from "@remixicon/react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Home", icon: RiHome5Line, iconActive: RiHome5Fill },
  { href: "/shifts", label: "Shifts", icon: RiCalendarLine, iconActive: RiCalendarFill },
  // Messages took the tab Impact used to hold: reaching a person matters more
  // day to day than a tally, which is still one tap away from Home.
  { href: "/messages", label: "Messages", icon: RiChat3Line, iconActive: RiChat3Fill },
  { href: "/training", label: "Training", icon: RiGraduationCapLine, iconActive: RiGraduationCapFill },
  { href: "/profile", label: "Profile", icon: RiUserLine, iconActive: RiUserFill },
];

export function VolunteerNav({
  user,
  unreadMessages = false,
}: {
  user: { name?: string | null; email?: string | null };
  /** The kitchen team has written something they haven't opened. */
  unreadMessages?: boolean;
}) {
  const pathname = usePathname();
  /** Only the Messages tab carries a dot, and only while a reply is waiting. */
  const hasDot = (href: string) => unreadMessages && href === "/messages";

  return (
    <>
      {/* Top bar — quiet editorial masthead */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5 sm:px-8">
          {/* The lockup is nearly ten times as wide as it is tall. Left to
              shrink it squashes rather than scales, so it holds its shape
              and steps down in height on phones too narrow for the full size. */}
          <Link href="/dashboard" aria-label="Te Pūaroha dashboard" className="shrink-0">
            <Wordmark className="h-4 min-[360px]:h-5 sm:h-6" />
          </Link>

          {/* Desktop nav links — text-only, active carries a red underline */}
          <nav aria-label="Main" className="hidden items-center gap-5 sm:flex">
            {navItems.map((item) => {
              const isActive =
                pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative py-1 text-sm transition-colors after:absolute after:inset-x-0 after:-bottom-[calc(--spacing(1)+1px)] after:h-0.5 after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity",
                    isActive
                      ? "font-semibold text-foreground after:opacity-100"
                      : "font-medium text-muted-foreground hover:text-foreground"
                  )}
                >
                  {item.label}
                  {hasDot(item.href) ? <UnreadDot className="absolute top-0.5 -right-2.5" /> : null}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5">
            <span className="sr-only">{user.name || user.email}</span>
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => signOut({ redirectTo: "/" })}
              aria-label="Sign out"
            >
              <RiLogoutBoxLine className="size-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Bottom tab bar (mobile) — the app's five tabs */}
      <nav
        aria-label="Main"
        className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/95 pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] backdrop-blur-sm sm:hidden"
      >
        <div className="flex items-stretch justify-around">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = isActive ? item.iconActive : item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex min-w-14 flex-col items-center gap-0.5 px-2 pt-2 pb-1.5 text-2xs transition-colors",
                  isActive
                    ? "font-semibold text-primary"
                    : "font-medium text-muted-foreground hover:text-foreground"
                )}
              >
                <span className="relative">
                  <Icon className="size-5" />
                  {hasDot(item.href) ? <UnreadDot className="absolute -top-0.5 -right-1" /> : null}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}

/** The red dot on the Messages tab, with its meaning spelled out for screen readers. */
function UnreadDot({ className }: { className?: string }) {
  return (
    <>
      <span
        aria-hidden
        className={cn("size-2 rounded-full bg-primary ring-2 ring-background", className)}
      />
      <span className="sr-only"> (new message)</span>
    </>
  );
}
