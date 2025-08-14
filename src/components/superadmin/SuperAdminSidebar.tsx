"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  LineChart,
  Users,
  Building2,
  Shield,
  Settings,
  FileText,
  Flag,
  HeartPulse,
  UserCog,
  Menu,
  ChevronLeft,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

type NavItem = {
  name: string;
  href: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  badge?: string;
};

const navigation: NavItem[] = [
  { name: "Dashboard", href: "/superadmin", icon: LayoutDashboard },
  {
    name: "Platform Analytics",
    href: "/superadmin/analytics",
    icon: LineChart,
  },
  { name: "User Management", href: "/superadmin/users", icon: Users },
  { name: "Gym Management", href: "/superadmin/gyms", icon: Building2 },
  { name: "Admin Management", href: "/superadmin/admins", icon: UserCog },
  { name: "System Settings", href: "/superadmin/settings", icon: Settings },
  { name: "Platform Logs", href: "/superadmin/logs", icon: FileText },
  { name: "Security Center", href: "/superadmin/security", icon: Shield },
  {
    name: "Feature Flags",
    href: "/superadmin/features",
    icon: Flag,
    badge: "Beta",
  },
  { name: "System Health", href: "/superadmin/health", icon: HeartPulse },
];

export default function SuperAdminSidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  // Persist collapsed state
  useEffect(() => {
    const saved = localStorage.getItem("sa_sidebar_collapsed");
    if (saved !== null) setCollapsed(saved === "1");
  }, []);
  useEffect(() => {
    localStorage.setItem("sa_sidebar_collapsed", collapsed ? "1" : "0");
  }, [collapsed]);

  // Keyboard shortcut: Cmd/Ctrl + B to toggle
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setCollapsed((c) => !c);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const width = collapsed ? "w-[76px]" : "w-64";

  return (
    <aside
      className={cn(
        "relative z-40 h-full border-r bg-background text-foreground",
        "flex flex-col shadow-sm",
        width
      )}
      aria-label="Super Admin Sidebar"
    >
      {/* Header */}
      <div className="sticky top-0 z-10 flex items-center justify-between gap-2 px-3 py-3 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <button
          onClick={() => setCollapsed((c) => !c)}
          className={cn(
            "inline-flex items-center justify-center rounded-md border px-2 py-2 text-sm",
            "hover:bg-muted transition-colors"
          )}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <Menu className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>

        {!collapsed && (
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold tracking-wide">
              Super Admin Panel
            </span>
            <span className="truncate text-xs text-muted-foreground">
              Platform Control Center
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <TooltipProvider delayDuration={80}>
        <ScrollArea className="flex-1">
          <nav className="p-2">
            <ul className="space-y-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                const isActive =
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
                      isActive
                        ? "bg-primary/10 text-foreground ring-1 ring-primary/20"
                        : "text-muted-foreground hover:bg-muted"
                    )}
                    aria-current={isActive ? "page" : undefined}
                  >
                    {/* Active left accent bar */}
                    <span
                      className={cn(
                        "absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r",
                        isActive ? "bg-primary" : "bg-transparent"
                      )}
                    />
                    <Icon
                      className={cn(
                        "h-5 w-5 shrink-0",
                        isActive
                          ? "text-primary"
                          : "text-muted-foreground group-hover:text-foreground"
                      )}
                      aria-hidden="true"
                    />
                    {!collapsed && (
                      <span className="flex min-w-0 flex-1 items-center justify-between">
                        <span className="truncate">{item.name}</span>
                        {item.badge && (
                          <Badge variant="secondary" className="ml-2 shrink-0">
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
                        <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                        <TooltipContent side="right">
                          {item.name}
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      linkEl
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
        </ScrollArea>
      </TooltipProvider>

      <Separator />

      {/* Footer */}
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
    </aside>
  );
}
