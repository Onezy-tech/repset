"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useState } from "react";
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

const groups: Group[] = [
  {
    label: "General",
    items: [
      { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    ],
  },
  {
    label: "Management",
    items: [
      { href: "/admin/management/gyms", label: "Gyms", icon: Building },
      { href: "/admin/management/members", label: "Members", icon: UserIcon },
      { href: "/admin/management/trainers", label: "Trainers", icon: Users },
      { href: "/admin/management/classes", label: "Classes", icon: Calendar },
      { href: "/admin/management/equipment", label: "Equipment", icon: Coffee },
    ],
  },
  {
    label: "Plans & Tracking",
    items: [
      { href: "/admin/tracking/workouts", label: "Workout Plans", icon: Dumbbell },
      { href: "/admin/tracking/diets", label: "Diet Plans", icon: Coffee },
      { href: "/admin/tracking/attendance", label: "Attendance", icon: CheckSquare },
    ],
  },
  {
    label: "Transactions",
    items: [{ href: "/admin/transactions/payments", label: "Payments", icon: CreditCard }],
  },
  {
    label: "Analytics",
    items: [{ href: "/admin/reports/reports", label: "Reports", icon: BarChart2 }],
  },
  {
    label: "Support",
    items: [
      { href: "/admin/support/tickets", label: "Tickets", icon: Headphones },
      { href: "/admin/support/staff-roles", label: "Staff Roles", icon: Briefcase },
      { href: "/admin/support/settings", label: "Settings", icon: Settings2 },
    ],
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(
    Object.fromEntries(groups.map((g) => [g.label, true]))
  );

  const toggleGroup = (label: string) =>
    setExpanded((prev) => ({ ...prev, [label]: !prev[label] }));
  const isActive = (href: string) => pathname === href;

  return (
    <>
      {/* Mobile toggle */}
      <div className="md:hidden flex items-center justify-between p-4 bg-white border-b">
        <h2 className="text-lg font-bold">Admin Panel</h2>
        <button
          onClick={() => setOpen(true)}
          className="p-2 rounded-md hover:bg-gray-100 focus:outline-none"
          aria-label="Open sidebar"
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {/* Backdrop */}
      <div
        className={cn(
          "fixed inset-0 bg-black bg-opacity-30 z-40 transition-opacity md:hidden",
          open
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        )}
        onClick={() => setOpen(false)}
      />

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform transition-transform",
          "overflow-y-auto h-screen scrollbar-hide",
          open ? "translate-x-0" : "-translate-x-full",
          "md:translate-x-0 md:static md:shadow-none"
        )}
        aria-label="Admin sidebar"
      >
        <SignedIn>
          {/* Branding + UserButton */}
          <div className="p-4 border-b border-gray-200 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                <UserButton />
              </div>
              <div>
                <h3 className="text-gray-900 text-sm font-bold">Admin Panel</h3>
                <p className="text-sm text-gray-500">Gym Management</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="p-4 space-y-4">
            {groups.map((group) => (
              <div key={group.label}>
                <button
                  onClick={() => toggleGroup(group.label)}
                  className="flex w-full items-center px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg cursor-pointer focus:outline-none"
                  aria-expanded={expanded[group.label]}
                >
                  {expanded[group.label] ? (
                    <ChevronDown className="w-4 h-4 mr-2 transition-transform" />
                  ) : (
                    <ChevronRight className="w-4 h-4 mr-2 transition-transform" />
                  )}
                  {group.label}
                </button>

                {expanded[group.label] && (
                  <div className="mt-2 space-y-1 pl-6">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setOpen(false)}
                          className={cn(
                            "flex items-center space-x-3 px-4 py-2 rounded-lg transition-colors duration-200",
                            isActive(item.href)
                              ? "bg-red-50 text-red-600 border-r-4 border-red-600"
                              : "text-gray-700 hover:bg-gray-50 hover:text-red-600"
                          )}
                        >
                          <Icon className="w-5 h-5" />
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
          {/* Prompt to sign in */}
          <div className="flex items-center justify-center h-full">
            <SignInButton>
              <button className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition">
                Sign in to manage
              </button>
            </SignInButton>
          </div>
        </SignedOut>
      </aside>
    </>
  );
}
