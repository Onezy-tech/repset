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
} from "lucide-react";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import { cn } from "@/lib/utils";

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

export default function UserSidebar() {
  const pathname = usePathname();
  const gymId = useMemo(() => pathname.split("/")[2], [pathname]);
  const userId = useMemo(() => pathname.split("/")[4], [pathname]);
  const sidebarRef = useRef<HTMLElement>(null);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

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
    groups.forEach((g) => {
      initial[g.label] = true;
    });
    setExpanded(initial);
  }, [groups]);

  const toggleGroup = (label: string) =>
    setExpanded((prev) => ({ ...prev, [label]: !prev[label] }));

  const isActive = (href: string) => pathname.startsWith(href);

  // scroll the active link into view
  useEffect(() => {
    const container = sidebarRef.current;
    if (!container) return;
    // find the anchor with data-active="true"
    const active = container.querySelector<HTMLAnchorElement>(
      'a[data-active="true"]'
    );
    if (active) {
      active.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [pathname]);

  return (
    <>
      {/* Mobile top bar */}
      <div className="md:hidden flex items-center justify-between p-4 bg-white border-b">
        <h2 className="text-lg font-bold">Admin Panel</h2>
        <button
          onClick={() => setMobileOpen(true)}
          className="p-2 rounded-md hover:bg-gray-100"
          aria-label="Open sidebar"
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {/* Backdrop on mobile */}
      <div
        className={cn(
          "fixed inset-0 bg-black bg-opacity-30 z-40 transition-opacity md:hidden",
          mobileOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        )}
        onClick={() => setMobileOpen(false)}
      />

      {/* Sidebar */}
      <aside
        ref={sidebarRef}
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform transition-transform overflow-y-auto h-full scrollbar-hide",
          "md:static md:translate-x-0 md:shadow-none"
        )}
        aria-label="Admin sidebar"
      >
        <SignedIn>
          {/* Top branding & user */}
          <div className="p-4 border-b border-gray-200 flex items-center space-x-3 sticky top-0 bg-white z-30">
            <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
              <UserButton />
            </div>
            <div>
              <h3 className="text-gray-900 text-sm font-bold">Admin Panel</h3>
              <p className="text-sm text-gray-500">Gym Management</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="p-4 space-y-6">
            {groups.map((group) => (
              <div key={group.label}>
                <button
                  onClick={() => toggleGroup(group.label)}
                  className="flex items-center w-full px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                  aria-expanded={!!expanded[group.label]}
                >
                  {expanded[group.label] ? (
                    <ChevronDown className="w-4 h-4 mr-2" />
                  ) : (
                    <ChevronRight className="w-4 h-4 mr-2" />
                  )}
                  {group.label}
                </button>

                {expanded[group.label] && (
                  <div className="mt-2 pl-6 space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = isActive(item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileOpen(false)}
                          data-active={active ? "true" : undefined}
                          className={cn(
                            "flex items-center px-4 py-2 rounded-lg transition-colors",
                            active
                              ? "bg-red-50 text-red-600 border-r-4 border-red-600"
                              : "text-gray-700 hover:bg-gray-50 hover:text-red-600"
                          )}
                        >
                          <Icon className="w-5 h-5 mr-3" />
                          <span className="font-medium">{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </nav>
        </SignedIn>

        <SignedOut>
          <div className="flex items-center justify-center h-full p-4">
            <SignInButton>
              <button className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">
                Sign in to manage
              </button>
            </SignInButton>
          </div>
        </SignedOut>
      </aside>
    </>
  );
}
