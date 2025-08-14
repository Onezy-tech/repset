"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useState, useMemo, useEffect, useRef } from "react";
import {
  Menu,
  LayoutDashboard,
  Building,
  User as UserIcon,
  Users,
  Calendar,
  Dumbbell,
  Coffee,
  CheckSquare,
  CreditCard,
  BarChart2,
  Headphones,
  Briefcase,
  Settings2,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
} from "lucide-react";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type IconComponent = React.ComponentType<{ className?: string }>;

interface NavItem {
  href: string;
  label: string;
  icon: IconComponent;
}

interface Group {
  label: string;
  items: NavItem[];
}

export default function AdminSidebar() {
  const pathname = usePathname();
  const gymId = useMemo(() => pathname.split("/")[2], [pathname]);
  const sidebarRef = useRef<HTMLElement>(null);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [collapsed, setCollapsed] = useState(false);

  // persist collapsed state on desktop
  useEffect(() => {
    const saved = localStorage.getItem("admin_sidebar_collapsed");
    if (saved !== null) setCollapsed(saved === "1");
  }, []);
  useEffect(() => {
    localStorage.setItem("admin_sidebar_collapsed", collapsed ? "1" : "0");
  }, [collapsed]);

  // keyboard shortcut: Cmd/Ctrl + B
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setCollapsed((c) => !c);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // build nav AFTER we know gymId
  const groups: Group[] = useMemo(
    () => [
      {
        label: "General",
        items: [
          {
            href: `/admin/${gymId}/dashboard`,
            label: "Dashboard",
            icon: LayoutDashboard,
          },
        ],
      },
      {
        label: "Management",
        items: [
          {
            href: `/admin/${gymId}/management/gyms`,
            label: "Gyms",
            icon: Building,
          },
          {
            href: `/admin/${gymId}/management/members`,
            label: "Members",
            icon: UserIcon,
          },
          {
            href: `/admin/${gymId}/management/staff`,
            label: "Staff",
            icon: Users,
          },
          {
            href: `/admin/${gymId}/management/classes`,
            label: "Classes",
            icon: Calendar,
          },
          {
            href: `/admin/${gymId}/management/equipment`,
            label: "Equipment",
            icon: Coffee,
          },
          {
            href: `/admin/${gymId}/management/plans`,
            label: "Plans",
            icon: Briefcase,
          },
        ],
      },
      {
        label: "Invites",
        items: [
          {
            href: `/admin/${gymId}/invites/members`,
            label: "Member Invites",
            icon: Users,
          },
          {
            href: `/admin/${gymId}/invites/staff`,
            label: "Staff Invites",
            icon: UserIcon,
          },
        ],
      },
      {
        label: "Plans & Tracking",
        items: [
          {
            href: `/admin/${gymId}/tracking/workouts`,
            label: "Workout Plans",
            icon: Dumbbell,
          },
          {
            href: `/admin/${gymId}/tracking/diets`,
            label: "Diet Plans",
            icon: Coffee,
          },
          {
            href: `/admin/${gymId}/tracking/attendance`,
            label: "Attendance",
            icon: CheckSquare,
          },
        ],
      },
      {
        label: "Transactions",
        items: [
          {
            href: `/admin/${gymId}/transactions/payments`,
            label: "Payments",
            icon: CreditCard,
          },
        ],
      },
      {
        label: "Analytics",
        items: [
          {
            href: `/admin/${gymId}/reports/analytics`,
            label: "Analytics",
            icon: BarChart2,
          },
        ],
      },
      {
        label: "Support",
        items: [
          {
            href: `/admin/${gymId}/support/tickets`,
            label: "Tickets",
            icon: Headphones,
          },
          {
            href: `/admin/${gymId}/support/staff-roles`,
            label: "Staff Roles",
            icon: Briefcase,
          },
          {
            href: `/admin/${gymId}/support/settings`,
            label: "Settings",
            icon: Settings2,
          },
        ],
      },
    ],
    [gymId]
  );

  // initialize all groups expanded on mount
  useEffect(() => {
    const initial: Record<string, boolean> = {};
    groups.forEach((g) => (initial[g.label] = true));
    setExpanded(initial);
  }, [groups]);

  const toggleGroup = (label: string) =>
    setExpanded((prev) => ({ ...prev, [label]: !prev[label] }));
  const isActive = (href: string) => pathname.startsWith(href);

  // scroll the active link into view
  useEffect(() => {
    const container = sidebarRef.current;
    if (!container) return;
    const active = container.querySelector<HTMLAnchorElement>(
      'a[data-active="true"]'
    );
    if (active) active.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [pathname]);

  const width = collapsed ? "w-[76px]" : "w-64";

  return (
    <>
      {/* Mobile top bar */}
      <div
        className="md:hidden flex items-center justify-between p-4 border-b"
        style={{
          backgroundColor: "var(--card)",
          color: "var(--card-foreground)",
          borderColor: "var(--border)",
        }}
      >
        <h2 className="text-lg font-bold text-muted-foreground">Admin Panel</h2>
        <button
          onClick={() => setMobileOpen(true)}
          className="p-2 rounded-md"
          style={{ backgroundColor: "transparent", color: "var(--foreground)" }}
          aria-label="Open sidebar"
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {/* Backdrop on mobile */}
      <div
        className={cn(
          "fixed inset-0 z-40 transition-opacity md:hidden",
          mobileOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        )}
        style={{ backgroundColor: "rgba(0,0,0,0.35)" }}
        onClick={() => setMobileOpen(false)}
      />

      {/* Sidebar */}
      <aside
        className={cn(
          "relative z-40 h-screen border-r bg-background text-foreground",
          "flex flex-col shadow-sm",
          width
        )}
        aria-label="Super Admin Sidebar"
      >
        <SignedIn>
          {/* Top branding & controls */}
          <div
            className="sticky top-0 z-30 flex items-center justify-between gap-2 p-3 border-b"
            style={{
              backgroundColor: "var(--card)",
              borderColor: "var(--border)",
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex items-center justify-center">
                <UserButton
                  appearance={{
                    elements: {
                      avatarBox: collapsed ? "w-8 h-8" : "w-10 h-10",
                    },
                  }}
                />
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-muted-foreground">
                    Admin Panel
                  </h3>
                  <p className="text-xs opacity-70">Gym Management</p>
                </div>
              )}
            </div>

            {/* Collapse toggle (desktop) */}
            <button
              onClick={() => setCollapsed((c) => !c)}
              className="rounded-md p-2 mx-2"
              style={{
                border: "1px solid var(--border)",
                backgroundColor: "transparent",
                color: "var(--foreground)",
              }}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Navigation */}
          <TooltipProvider delayDuration={80}>
            <nav className={cn("p-3 space-y-4 max-h-screen overflow-y-auto scrollbar-hide", collapsed && "px-2")}>
              {groups.map((group) => (
                <div key={group.label}>
                  {/* Group header (hidden in collapsed mode) */}
                  {!collapsed && (
                    <button
                      onClick={() => toggleGroup(group.label)}
                      className="flex items-center w-full px-3 py-2 text-xs font-semibold rounded-lg"
                      style={{ color: "var(--foreground)" }}
                      aria-expanded={!!expanded[group.label]}
                    >
                      {expanded[group.label] ? (
                        <ChevronDown className="w-4 h-4 mr-2" />
                      ) : (
                        <ChevronRight className="w-4 h-4 mr-2" />
                      )}
                      {group.label}
                    </button>
                  )}

                  {/* Items */}
                  <div
                    className={cn(
                      !collapsed && "mt-2",
                      !collapsed ? "pl-6 space-y-1" : "space-y-2"
                    )}
                  >
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = isActive(item.href);

                      const link = (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileOpen(false)}
                          data-active={active ? "true" : undefined}
                          className={cn(
                            "group relative flex items-center rounded-lg transition-colors",
                            collapsed ? "justify-center p-2" : "px-3 py-2"
                          )}
                          style={{
                            color: active
                              ? "var(--primary)"
                              : "var(--foreground)",
                            backgroundColor: active
                              ? "color-mix(in srgb, var(--primary) 12%, transparent)"
                              : "transparent",
                            borderRight: active
                              ? "3px solid var(--primary)"
                              : undefined,
                          }}
                        >
                          {/* active indicator (left bar) */}
                          {active && !collapsed && (
                            <span
                              className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r"
                              style={{ backgroundColor: "var(--primary)" }}
                              aria-hidden="true"
                            />
                          )}
                          <Icon
                            className={cn("w-5 h-5", !collapsed && "mr-3")}
                          />
                          {!collapsed && (
                            <span className="font-medium truncate">
                              {item.label}
                            </span>
                          )}
                        </Link>
                      );

                      return collapsed ? (
                        <Tooltip key={item.href}>
                          <TooltipTrigger asChild>{link}</TooltipTrigger>
                          <TooltipContent side="right">
                            {item.label}
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <div key={item.href}>{link}</div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </TooltipProvider>
        </SignedIn>

        <SignedOut>
          <div className="flex items-center justify-center h-full p-4">
            <SignInButton>
              <button
                className="px-4 py-2 rounded-lg"
                style={{
                  backgroundColor: "var(--primary)",
                  color: "var(--primary-foreground)",
                }}
              >
                Sign in to manage
              </button>
            </SignInButton>
          </div>
        </SignedOut>
      </aside>
    </>
  );
}
