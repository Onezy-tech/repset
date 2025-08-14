"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import {
  SignedIn,
  SignedOut,
  SignInButton,
  UserButton,
  useUser,
} from "@clerk/nextjs";
import {
  Bell,
  MessageSquareText,
  Search,
  Command as CommandIcon,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

// shadcn/ui
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command as CommandRoot,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";

import logo from "@/assets/Logo_No_Bg.png";
import { cn } from "@/lib/utils";

type Route = { label: string; href: string };
const routes: Route[] = [
  { label: "Dashboard", href: "/admin" },
  { label: "Members", href: "/admin/members" },
  { label: "Staff", href: "/admin/staff" },
  { label: "Classes", href: "/admin/classes" },
  { label: "Payments", href: "/admin/transactions/payments" },
  { label: "Analytics", href: "/admin/reports/analytics" },
  { label: "Tickets", href: "/admin/support/tickets" },
];

export default function AdminHeader() {
  const { user } = useUser();
  const router = useRouter();
  const pathname = usePathname();

  // Command palette
  const [openCmd, setOpenCmd] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpenCmd((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Demo notifications (wire to API later)
  const notifications = [
    { id: "n1", title: "3 new signups", desc: "Since this morning" },
    { id: "n2", title: "Payment received", desc: "₹1,499 from Arjun" },
  ];

  return (
    <>
      <header
        className={cn(
          "sticky top-0 border-b",
          "bg-background text-foreground"
        )}
      >
        <div className="mx-auto px-3 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-3">
            {/* Left: Brand & Context */}
            <div className="flex min-w-0 items-center gap-3">
              <Link href="/" className="group flex items-center gap-3">
                <div
                  className="relative h-9 w-9 overflow-hidden bg-white rounded-md transition-transform duration-200 group-hover:scale-105"
                  style={{ border: "1px solid var(--border)" }}
                >
                  <Image src={logo} alt="Repset Logo" fill sizes="36px" />
                </div>
              </Link>

              <Separator
                orientation="vertical"
                className="hidden h-6 sm:inline-flex"
              />

              <div className="hidden min-w-0 items-center gap-2 sm:flex">
                <span className="truncate text-sm" style={{ opacity: 0.9 }}>
                  Admin Dashboard
                </span>
                <Badge
                  variant="outline"
                  className="border px-2 py-0.5 text-[11px]"
                  style={{
                    borderColor: "var(--primary)",
                    color: "var(--primary)",
                  }}
                >
                  ADMIN
                </Badge>
              </div>
            </div>

            {/* Center: Command trigger (desktop) */}
            <div className="hidden w-full max-w-lg flex-1 items-center md:flex">
              <Button
                onClick={() => setOpenCmd(true)}
                aria-label="Open command palette"
                className="group w-full justify-start gap-2"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--card) 60%, transparent)",
                  color: "var(--foreground)",
                  border: "1px solid var(--border)",
                }}
              >
                <Search
                  className="h-4 w-4"
                  style={{ color: "var(--foreground)", opacity: 0.9 }}
                />
                <span className="text-sm">Search or jump to…</span>
                <span
                  className="ml-auto inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px]"
                  style={{
                    border: "1px solid var(--border)",
                    color: "var(--foreground)",
                  }}
                >
                  <CommandIcon className="h-3.5 w-3.5" />K
                </span>
              </Button>
            </div>

            {/* Right: Actions + Auth */}
            <div className="flex items-center gap-1 sm:gap-2">
              <TooltipProvider delayDuration={80}>
                {/* Mobile Search */}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      className="md:hidden"
                      size="icon"
                      onClick={() => setOpenCmd(true)}
                      aria-label="Search"
                      style={{
                        backgroundColor: "transparent",
                        color: "var(--foreground)",
                      }}
                    >
                      <Search className="h-5 w-5" style={{ opacity: 0.9 }} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Search</TooltipContent>
                </Tooltip>

                {/* Notifications */}
                <Popover>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <PopoverTrigger asChild>
                        <Button
                          size="icon"
                          className="relative"
                          aria-label="Notifications"
                          style={{
                            backgroundColor: "transparent",
                            color: "var(--foreground)",
                          }}
                        >
                          <Bell className="h-5 w-5" style={{ opacity: 0.9 }} />
                          {notifications.length > 0 && (
                            <span
                              className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] leading-none"
                              style={{
                                backgroundColor: "var(--primary)",
                                color: "var(--primary-foreground)",
                              }}
                            >
                              {notifications.length}
                            </span>
                          )}
                        </Button>
                      </PopoverTrigger>
                    </TooltipTrigger>
                    <TooltipContent>Notifications</TooltipContent>
                  </Tooltip>

                  <PopoverContent
                    className="w-80 p-0"
                    align="end"
                    style={{
                      backgroundColor: "var(--popover)",
                      color: "var(--popover-foreground)",
                      borderColor: "var(--border)",
                    }}
                  >
                    <div className="px-3 py-2">
                      <p className="text-sm font-medium">Notifications</p>
                      <p className="text-xs" style={{ opacity: 0.8 }}>
                        Latest activity
                      </p>
                    </div>
                    <Separator />
                    <ul className="max-h-64 space-y-1 overflow-auto p-2">
                      {notifications.map((n) => (
                        <li key={n.id} className="rounded-md p-2">
                          <p className="text-sm font-medium">{n.title}</p>
                          <p className="text-xs" style={{ opacity: 0.8 }}>
                            {n.desc}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </PopoverContent>
                </Popover>

                {/* Tickets (example action) */}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      size="icon"
                      onClick={() => router.push("/admin/support/tickets")}
                      aria-label="Tickets"
                      style={{
                        backgroundColor: "transparent",
                        color: "var(--foreground)",
                      }}
                    >
                      <MessageSquareText
                        className="h-5 w-5"
                        style={{ opacity: 0.9 }}
                      />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Tickets</TooltipContent>
                </Tooltip>
              </TooltipProvider>

              <Separator
                orientation="vertical"
                className="mx-1 hidden h-6 sm:inline-flex"
                style={{ backgroundColor: "var(--border)" }}
              />

              {/* Auth */}
              <SignedIn>
                <div className="hidden items-center gap-3 sm:flex">
                  <div className="min-w-0 text-right">
                    <p className="truncate text-sm font-medium">
                      {user?.fullName || "—"}
                    </p>
                    <p
                      className="truncate text-[11px]"
                      style={{ opacity: 0.8 }}
                    >
                      {user?.primaryEmailAddress?.emailAddress}
                    </p>
                  </div>
                  <UserButton
                    appearance={{ elements: { avatarBox: "w-8 h-8" } }}
                  />
                </div>
                <div className="sm:hidden">
                  <UserButton
                    appearance={{ elements: { avatarBox: "w-8 h-8" } }}
                  />
                </div>
              </SignedIn>

              <SignedOut>
                <SignInButton mode="modal">
                  <Button
                    className="px-3"
                    aria-label="Sign in"
                    style={{
                      backgroundColor: "var(--primary)",
                      color: "var(--primary-foreground)",
                    }}
                  >
                    Sign In
                  </Button>
                </SignInButton>
              </SignedOut>
            </div>
          </div>
        </div>
      </header>

      {/* Command Palette */}
      <CommandDialog open={openCmd} onOpenChange={setOpenCmd}>
        <CommandRoot>
          <div
            style={{
              backgroundColor: "var(--popover)",
              color: "var(--popover-foreground)",
            }}
          >
            <CommandInput placeholder="Search routes, members, payments…" />
            <CommandList>
              <CommandEmpty>No results found.</CommandEmpty>

              <CommandGroup heading="Navigation">
                {routes.map((r) => (
                  <CommandItem
                    key={r.href}
                    value={`${r.label} ${r.href}`}
                    onSelect={() => {
                      setOpenCmd(false);
                      router.push(r.href);
                    }}
                  >
                    <span>{r.label}</span>
                  </CommandItem>
                ))}
              </CommandGroup>

              <CommandSeparator />

              <CommandGroup heading="Current">
                <CommandItem disabled>
                  <span style={{ opacity: 0.8 }}>{pathname || "/"}</span>
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </div>
        </CommandRoot>
      </CommandDialog>
    </>
  );
}
