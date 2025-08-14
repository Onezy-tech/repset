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
  Settings,
  MessageSquareText,
  Search,
  Command as CommandIcon,
  ShieldCheck,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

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

/** Keep this aligned with your sidebar */
const routes = [
  { label: "Dashboard", href: "/superadmin", icon: ShieldCheck },
  { label: "Platform Analytics", href: "/superadmin/analytics", icon: Search },
  { label: "User Management", href: "/superadmin/users", icon: Search },
  { label: "Gym Management", href: "/superadmin/gyms", icon: Search },
  { label: "Admin Management", href: "/superadmin/admins", icon: Search },
  { label: "System Settings", href: "/superadmin/settings", icon: Settings },
  { label: "Platform Logs", href: "/superadmin/logs", icon: Search },
  { label: "Security Center", href: "/superadmin/security", icon: ShieldCheck },
  { label: "Feature Flags", href: "/superadmin/features", icon: Search },
  { label: "System Health", href: "/superadmin/health", icon: Search },
];

export default function SuperAdminHeader() {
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

  // Demo notifications
  const notifications = [
    {
      id: "n1",
      title: "New gym submitted",
      desc: "FitHaven requested approval.",
    },
    { id: "n2", title: "Payment captured", desc: "₹4,999 for Gold Plan." },
  ];

  return (
    <>
      <header
        className={cn(
          "sticky top-0 w-full border-b",
          "bg-background text-foreground"
        )}
      >
        <div className="mx-auto px-3 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-3">
            {/* Left: logo + context */}
            <div className="flex min-w-0 items-center gap-3">
              <Link
                href="/superadmin"
                className="group flex items-center gap-3"
              >
                <div className="relative h-12 w-12 overflow-hidden rounded-md ring-1 ring-border transition-transform duration-200 group-hover:scale-105 bg-foreground ">
                  <Image src={logo} alt="Repset Logo" fill sizes="36px" />
                </div>
              </Link>
            </div>

            {/* Center: desktop command trigger */}
            <div className="hidden w-full max-w-lg flex-1 items-center md:flex">
              <Button
                variant="outline"
                onClick={() => setOpenCmd(true)}
                aria-label="Open command palette"
                className={cn(
                  "group w-full justify-start gap-2",
                  "bg-card/60 text-foreground/85 ring-1 ring-inset ring-border",
                  "hover:bg-card hover:text-foreground"
                )}
              >
                <Search className="h-4 w-4 text-foreground/90 group-hover:text-foreground" />
                <span className="text-sm">Search or jump to…</span>
                <span className="ml-auto inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] border-border/70">
                  <CommandIcon className="h-3.5 w-3.5" /> K
                </span>
              </Button>
            </div>

            {/* Right: actions & auth */}
            <div className="flex items-center gap-1 sm:gap-2">
              <TooltipProvider delayDuration={80}>
                {/* Mobile search */}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="md:hidden"
                      onClick={() => setOpenCmd(true)}
                      aria-label="Search"
                    >
                      <Search className="h-5 w-5 text-foreground/85 hover:text-foreground" />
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
                          variant="ghost"
                          size="icon"
                          className="relative"
                          aria-label="Notifications"
                        >
                          <Bell className="h-5 w-5 text-foreground/85 hover:text-foreground" />
                          {notifications.length > 0 && (
                            <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-none text-primary-foreground">
                              {notifications.length}
                            </span>
                          )}
                        </Button>
                      </PopoverTrigger>
                    </TooltipTrigger>
                    <TooltipContent>Notifications</TooltipContent>
                  </Tooltip>

                  <PopoverContent className="w-80 p-0" align="end">
                    <div className="px-3 py-2">
                      <p className="text-sm font-medium">Notifications</p>
                      <p className="text-xs text-foreground/70">
                        Latest platform activity
                      </p>
                    </div>
                    <Separator />
                    <ul className="max-h-64 space-y-1 overflow-auto p-2">
                      {notifications.map((n) => (
                        <li
                          key={n.id}
                          className="rounded-md p-2 hover:bg-muted/80"
                        >
                          <p className="text-sm font-medium">{n.title}</p>
                          <p className="text-xs text-foreground/70">{n.desc}</p>
                        </li>
                      ))}
                      {notifications.length === 0 && (
                        <li className="p-3 text-center text-xs text-foreground/70">
                          You’re all caught up.
                        </li>
                      )}
                    </ul>
                  </PopoverContent>
                </Popover>

                {/* Tickets */}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => router.push("/superadmin/tickets")}
                      aria-label="Tickets"
                    >
                      <MessageSquareText className="h-5 w-5 text-foreground/85 hover:text-foreground" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Tickets</TooltipContent>
                </Tooltip>

                {/* Settings */}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link href="/superadmin/settings" aria-label="Settings">
                      <Button variant="ghost" size="icon">
                        <Settings className="h-5 w-5 text-foreground/85 hover:text-foreground" />
                      </Button>
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent>Settings</TooltipContent>
                </Tooltip>
              </TooltipProvider>

              <Separator
                orientation="vertical"
                className="mx-1 hidden h-6 sm:inline-flex"
              />

              {/* Auth */}
              <SignedIn>
                <div className="hidden items-center gap-3 sm:flex">
                  <div className="min-w-0 text-right">
                    <p className="truncate text-sm font-medium">
                      {user?.fullName || "—"}
                    </p>
                    <p className="truncate text-[11px] text-foreground/70">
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
                  <Button className="px-3" aria-label="Sign in">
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
        <CommandRoot className="p-5">
          <CommandInput placeholder="Search routes, settings, users…" />
          <CommandList className="scrollbar-hide">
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
                  <r.icon className="mr-2 h-4 w-4" />
                  <span>{r.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup heading="Current">
              <CommandItem disabled>
                <span className="text-foreground/70">{pathname || "/"}</span>
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </CommandRoot>
      </CommandDialog>
    </>
  );
}
