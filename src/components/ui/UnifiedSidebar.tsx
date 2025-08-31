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
  Plus,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  LineChart,
  Building2,
  Shield,
  Settings,
  FileText,
  Flag,
  HeartPulse,
  UserCog,
  TrendingUp,
  Clock,
  Calendar as CalendarIcon,
  Heart,
  MapPin,
} from "lucide-react";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";

type IconComponent = React.ComponentType<{ className?: string }>;

interface NavItem {
  href: string;
  label: string;
  icon: IconComponent;
  badge?: string;
}

interface Group {
  label: string;
  items: NavItem[];
}

interface UnifiedSidebarProps {
  role: "superadmin" | "admin" | "staff" | "member";
  gymId?: string;
  userId?: string;
}

export default function UnifiedSidebar({
  role,
  gymId,
  userId,
}: UnifiedSidebarProps) {
  const pathname = usePathname();
  const sidebarRef = useRef<HTMLElement>(null);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [collapsed, setCollapsed] = useState(false);

  // Persist collapsed state based on role
  const storageKey = `${role}_sidebar_collapsed`;

  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved !== null) setCollapsed(saved === "1");
  }, [storageKey]);

  useEffect(() => {
    localStorage.setItem(storageKey, collapsed ? "1" : "0");
  }, [collapsed, storageKey]);

  // Keyboard shortcut: Cmd/Ctrl + B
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

  // Build navigation based on role
  const groups: Group[] = useMemo(() => {
    switch (role) {
      case "superadmin":
        return [
          {
            label: "Core",
            items: [
              {
                href: "/superadmin",
                label: "Dashboard",
                icon: LayoutDashboard,
              },
              {
                href: "/superadmin/analytics",
                label: "Platform Analytics",
                icon: LineChart,
              },
            ],
          },
          {
            label: "Management",
            items: [
              {
                href: "/superadmin/users",
                label: "User Management",
                icon: Users,
              },
              {
                href: "/superadmin/gyms",
                label: "Gym Management",
                icon: Building2,
              },
              {
                href: "/superadmin/admins",
                label: "Admin Management",
                icon: UserCog,
              },
            ],
          },
          {
            label: "Support",
            items: [
              {
                href: "/superadmin/support",
                label: "Support Dashboard",
                icon: Headphones,
              },
            ],
          },
          {
            label: "System",
            items: [
              {
                href: "/superadmin/settings",
                label: "System Settings",
                icon: Settings,
              },
              {
                href: "/superadmin/logs",
                label: "Platform Logs",
                icon: FileText,
              },
              {
                href: "/superadmin/security",
                label: "Security Center",
                icon: Shield,
              },
              {
                href: "/superadmin/features",
                label: "Feature Flags",
                icon: Flag,
                badge: "Beta",
              },
              {
                href: "/superadmin/health",
                label: "System Health",
                icon: HeartPulse,
              },
            ],
          },
        ];

      case "admin":
        return [
          {
            label: "General",
            items: [
              {
                href: `/${gymId}/admin/dashboard`,
                label: "Dashboard",
                icon: LayoutDashboard,
              },
            ],
          },
          {
            label: "Management",
            items: [
              {
                href: `/${gymId}/admin/management/gyms`,
                label: "Gyms",
                icon: Building,
              },
              {
                href: `/${gymId}/admin/management/members`,
                label: "Members",
                icon: UserIcon,
              },
              {
                href: `/${gymId}/admin/management/staff`,
                label: "Staff",
                icon: Users,
              },
              {
                href: `/${gymId}/admin/management/classes`,
                label: "Classes",
                icon: Calendar,
              },
              {
                href: `/${gymId}/admin/management/equipment`,
                label: "Equipment",
                icon: Coffee,
              },
              {
                href: `/${gymId}/admin/management/plans`,
                label: "Plans",
                icon: Briefcase,
              },
            ],
          },
          {
            label: "Invites",
            items: [
              {
                href: `/${gymId}/admin/invites/members`,
                label: "Member Invites",
                icon: Users,
              },
              {
                href: `/${gymId}/admin/invites/staff`,
                label: "Staff Invites",
                icon: UserIcon,
              },
            ],
          },
          {
            label: "Plans & Tracking",
            items: [
              {
                href: `/${gymId}/admin/tracking/workouts`,
                label: "Workout Plans",
                icon: Dumbbell,
              },
              {
                href: `/${gymId}/admin/tracking/diets`,
                label: "Diet Plans",
                icon: Coffee,
              },
              {
                href: `/${gymId}/admin/tracking/attendance`,
                label: "Attendance",
                icon: CheckSquare,
              },
            ],
          },
          {
            label: "Transactions",
            items: [
              {
                href: `/${gymId}/admin/transactions/payments`,
                label: "Payments",
                icon: CreditCard,
              },
            ],
          },
          {
            label: "Analytics",
            items: [
              {
                href: `/${gymId}/admin/reports/analytics`,
                label: "Analytics",
                icon: BarChart2,
              },
            ],
          },
          {
            label: "Support",
            items: [
              {
                href: `/${gymId}/admin/support`,
                label: "Support Dashboard",
                icon: Headphones,
              },
              {
                href: `/${gymId}/admin/support/new`,
                label: "Create Ticket",
                icon: Plus,
              },
            ],
          },
        ];

      case "staff":
        return [
          {
            label: "General",
            items: [
              {
                href: `/${gymId}/staff/dashboard`,
                label: "Dashboard",
                icon: LayoutDashboard,
              },
            ],
          },
          {
            label: "Daily Operations",
            items: [
              {
                href: `/${gymId}/staff/members`,
                label: "Members",
                icon: Users,
              },
              {
                href: `/${gymId}/staff/classes`,
                label: "Classes",
                icon: CalendarIcon,
              },
              {
                href: `/${gymId}/staff/attendance`,
                label: "Attendance",
                icon: CheckSquare,
              },
              {
                href: `/${gymId}/staff/equipment`,
                label: "Equipment",
                icon: Coffee,
              },
            ],
          },
          {
            label: "Training",
            items: [
              {
                href: `/${gymId}/staff/workouts`,
                label: "Workout Plans",
                icon: Dumbbell,
              },
              {
                href: `/${gymId}/staff/diets`,
                label: "Diet Plans",
                icon: Heart,
              },
            ],
          },
          {
            label: "Support",
            items: [
              {
                href: `/${gymId}/staff/support`,
                label: "Support Dashboard",
                icon: Headphones,
              },
              {
                href: `/${gymId}/staff/support/new`,
                label: "Create Ticket",
                icon: Plus,
              },
              {
                href: `/${gymId}/staff/schedule`,
                label: "My Schedule",
                icon: Clock,
              },
            ],
          },
        ];

      case "member":
        return [
          {
            label: "My Fitness",
            items: [
              {
                href: `/${gymId}/member/me/dashboard`,
                label: "Dashboard",
                icon: LayoutDashboard,
              },
              {
                href: `/${gymId}/member/me/workouts`,
                label: "My Workouts",
                icon: Dumbbell,
              },
              {
                href: `/${gymId}/member/me/nutrition`,
                label: "Nutrition",
                icon: Heart,
              },
              {
                href: `/${gymId}/member/me/progress`,
                label: "Progress",
                icon: TrendingUp,
              },
            ],
          },
          {
            label: "Gym Activities",
            items: [
              {
                href: `/${gymId}/member/me/classes`,
                label: "Classes",
                icon: CalendarIcon,
              },
              {
                href: `/${gymId}/member/me/attendance`,
                label: "My Attendance",
                icon: CheckSquare,
              },
              {
                href: `/${gymId}/member/me/trainers`,
                label: "Trainers",
                icon: Users,
              },
            ],
          },
          {
            label: "Account",
            items: [
              {
                href: `/${gymId}/member/me/membership`,
                label: "Membership",
                icon: CreditCard,
              },
              {
                href: `/${gymId}/member/me/profile`,
                label: "Profile",
                icon: Users,
              },
            ],
          },
          {
            label: "Support",
            items: [
              {
                href: `/${gymId}/member/support`,
                label: "Support Dashboard",
                icon: Headphones,
              },
              {
                href: `/${gymId}/member/support/new`,
                label: "Create Ticket",
                icon: Plus,
              },
            ],
          },
        ];

      default:
        return [];
    }
  }, [role, gymId, userId]);

  // Initialize all groups expanded on mount
  useEffect(() => {
    const initial: Record<string, boolean> = {};
    groups.forEach((g) => (initial[g.label] = true));
    setExpanded(initial);
  }, [groups]);

  const toggleGroup = (label: string) =>
    setExpanded((prev) => ({ ...prev, [label]: !prev[label] }));

  const isActive = (href: string) => pathname.startsWith(href);

  // Scroll the active link into view
  useEffect(() => {
    const container = sidebarRef.current;
    if (!container) return;
    const active = container.querySelector<HTMLAnchorElement>(
      'a[data-active="true"]'
    );
    if (active) active.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [pathname]);

  const width = collapsed ? "w-[76px]" : "w-64";

  // Get role-specific branding
  const getRoleBranding = () => {
    switch (role) {
      case "superadmin":
        return {
          title: "Super Admin Panel",
          subtitle: "Platform Control Center",
        };
      case "admin":
        return {
          title: "Admin Panel",
          subtitle: "Gym Management",
        };
      case "staff":
        return {
          title: "Staff Panel",
          subtitle: "Daily Operations",
        };
      case "member":
        return {
          title: "Member Portal",
          subtitle: "Your Fitness Journey",
        };
      default:
        return {
          title: "Dashboard",
          subtitle: "Welcome",
        };
    }
  };

  const branding = getRoleBranding();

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
        <h2 className="text-lg font-bold text-muted-foreground">
          {branding.title}
        </h2>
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
        ref={sidebarRef}
        className={cn(
          "relative z-40 h-screen border-r bg-gray-900 text-foreground",
          "flex flex-col shadow-sm",
          width
        )}
        aria-label={`${branding.title} Sidebar`}
      >
        <SignedIn>
          {/* Top branding & controls */}
          <div className="sticky top-0 z-30 flex items-center justify-between gap-2 p-3 border-b">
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
                    {branding.title}
                  </h3>
                  <p className="text-xs opacity-70">{branding.subtitle}</p>
                </div>
              )}
            </div>

            {/* Collapse toggle (desktop) */}
            <button
              onClick={() => setCollapsed((c) => !c)}
              className="rounded-md p-2 ml-7"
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
            {role === "superadmin" ? (
              // SuperAdmin style navigation
              <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                <nav className="p-2">
                  <ul className="space-y-1">
                    {groups.flatMap((group) =>
                      group.items.map((item) => {
                        const Icon = item.icon;
                        const isActiveItem =
                          pathname === item.href ||
                          (item.href !== "/superadmin" &&
                            pathname?.startsWith(item.href));

                        const linkEl = (
                          <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                              "group relative flex items-center gap-3 rounded-lg px-2 py-2 text-sm",
                              "transition-colors outline-none ring-0 focus-visible:ring-2 focus-visible:ring-primary/40",
                              isActiveItem
                                ? "bg-primary/10 text-foreground ring-1 ring-primary/20"
                                : "text-muted-foreground hover:bg-muted"
                            )}
                            aria-current={isActiveItem ? "page" : undefined}
                          >
                            {/* Active left accent bar */}
                            <span
                              className={cn(
                                "absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r",
                                isActiveItem ? "bg-primary" : "bg-transparent"
                              )}
                            />
                            <Icon
                              className={cn(
                                "h-5 w-5 shrink-0",
                                isActiveItem
                                  ? "text-primary"
                                  : "text-muted-foreground group-hover:text-foreground"
                              )}
                              aria-hidden="true"
                            />
                            {!collapsed && (
                              <span className="flex min-w-0 flex-1 items-center justify-between">
                                <span className="truncate">{item.label}</span>
                                {item.badge && (
                                  <Badge
                                    variant="secondary"
                                    className="ml-2 shrink-0"
                                  >
                                    {item.badge}
                                  </Badge>
                                )}
                              </span>
                            )}
                          </Link>
                        );

                        return (
                          <li key={item.href}>
                            {collapsed ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  {linkEl}
                                </TooltipTrigger>
                                <TooltipContent side="right">
                                  {item.label}
                                </TooltipContent>
                              </Tooltip>
                            ) : (
                              linkEl
                            )}
                          </li>
                        );
                      })
                    )}
                  </ul>
                </nav>
              </div>
            ) : (
              // Admin/Staff/Member style navigation with groups
              <nav
                className={cn(
                  "p-3 space-y-4 max-h-screen overflow-y-auto scrollbar-hide",
                  collapsed && "px-2"
                )}
              >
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
                    {(collapsed || expanded[group.label]) && (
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
                              {!collapsed && item.badge && (
                                <Badge
                                  variant="secondary"
                                  className="ml-2 shrink-0"
                                >
                                  {item.badge}
                                </Badge>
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
                    )}
                  </div>
                ))}
              </nav>
            )}
          </TooltipProvider>

          {/* Footer for SuperAdmin */}
          {role === "superadmin" && (
            <>
              <Separator />
              <div className="sticky bottom-0 border-t bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                <div className="px-3 py-3">
                  <div className="flex items-center gap-2">
                    <span className="relative inline-flex h-2.5 w-2.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-500/60" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-green-500" />
                    </span>
                    {!collapsed ? (
                      <div className="min-w-0">
                        <p className="text-xs font-medium leading-none">
                          System Operational
                        </p>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          All services running smoothly
                        </p>
                      </div>
                    ) : (
                      <span className="sr-only">System Operational</span>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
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
                Sign in to access
              </button>
            </SignInButton>
          </div>
        </SignedOut>
      </aside>
    </>
  );
}
