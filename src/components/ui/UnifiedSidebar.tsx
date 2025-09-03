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
  X,
} from "lucide-react";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import { motion, AnimatePresence } from "framer-motion";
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
  const [isMobile, setIsMobile] = useState(false);

  // Persist collapsed state based on role
  const storageKey = `${role}_sidebar_collapsed`;

  // Responsive breakpoint detection
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Persist collapsed state based on role (desktop only)
  useEffect(() => {
    if (!isMobile) {
      const saved = localStorage.getItem(storageKey);
      if (saved !== null) setCollapsed(saved === "1");
    }
  }, [storageKey, isMobile]);

  useEffect(() => {
    if (!isMobile) {
      localStorage.setItem(storageKey, collapsed ? "1" : "0");
    }
  }, [collapsed, storageKey, isMobile]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Cmd/Ctrl + B to toggle sidebar (desktop only)
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b" && !isMobile) {
        e.preventDefault();
        setCollapsed((c) => !c);
      }
      // Escape to close mobile sidebar
      if (e.key === "Escape" && mobileOpen) {
        e.preventDefault();
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isMobile, mobileOpen]);

  // Prevent body scroll when mobile sidebar is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [mobileOpen]);

  // Touch gesture handling for mobile swipe-to-close
  useEffect(() => {
    if (!isMobile || !mobileOpen) return;

    let startX = 0;
    let currentX = 0;
    let isDragging = false;

    const handleTouchStart = (e: TouchEvent) => {
      startX = e.touches[0].clientX;
      isDragging = true;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDragging) return;
      currentX = e.touches[0].clientX;
      const deltaX = currentX - startX;
      
      // Only allow swipe from left edge to close
      if (deltaX < -50 && startX < 100) {
        setMobileOpen(false);
        isDragging = false;
      }
    };

    const handleTouchEnd = () => {
      isDragging = false;
    };

    const sidebar = sidebarRef.current;
    if (sidebar) {
      sidebar.addEventListener('touchstart', handleTouchStart, { passive: true });
      sidebar.addEventListener('touchmove', handleTouchMove, { passive: true });
      sidebar.addEventListener('touchend', handleTouchEnd, { passive: true });
    }

    return () => {
      if (sidebar) {
        sidebar.removeEventListener('touchstart', handleTouchStart);
        sidebar.removeEventListener('touchmove', handleTouchMove);
        sidebar.removeEventListener('touchend', handleTouchEnd);
      }
    };
  }, [isMobile, mobileOpen]);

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

  // Focus management for accessibility
  const focusFirstMenuItem = () => {
    const firstMenuItem = sidebarRef.current?.querySelector('a[href]') as HTMLAnchorElement;
    firstMenuItem?.focus();
  };

  // Handle mobile sidebar open with focus management
  const handleMobileOpen = () => {
    setMobileOpen(true);
    // Focus first menu item after animation completes
    setTimeout(focusFirstMenuItem, 300);
  };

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
      {/* Mobile hamburger button - positioned absolutely for overlay */}
      <motion.button
        onClick={handleMobileOpen}
        className="fixed top-4 left-4 z-50 p-3 rounded-lg bg-background/90 backdrop-blur-sm border shadow-lg md:hidden touch-manipulation"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        aria-label="Open navigation menu"
        aria-expanded={mobileOpen}
      >
        <Menu className="w-5 h-5" />
      </motion.button>

      {/* Mobile backdrop */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside
        ref={sidebarRef}
        initial={false}
        animate={
          isMobile
            ? {
                x: mobileOpen ? 0 : "-100%",
              }
            : {
                width: collapsed ? "76px" : "256px",
              }
        }
        transition={{
          type: "spring",
          damping: 25,
          stiffness: 200,
          duration: 0.3,
        }}
        className={cn(
          "flex flex-col bg-background border-r",
          // Mobile: Fixed overlay sidebar
          isMobile
            ? "fixed top-0 left-0 z-50 h-full w-80 shadow-2xl"
            : // Desktop: Responsive width with smooth transitions
              "relative z-40 h-full shadow-sm"
        )}
        aria-label={`${branding.title} Navigation`}
        role="navigation"
        aria-hidden={isMobile && !mobileOpen}
      >
        <SignedIn>
          {/* Top branding & controls */}
          <motion.div 
            className="sticky top-0 z-30 flex items-center justify-between gap-2 p-3 border-b bg-background/95 backdrop-blur-sm"
            layout
          >
            <div className="flex items-center gap-3 min-w-0">
              {/* Mobile close button */}
              <motion.button
                onClick={() => setMobileOpen(false)}
                className="p-1 rounded-md hover:bg-muted md:hidden"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                aria-label="Close sidebar"
              >
                <X className="w-4 h-4" />
              </motion.button>

              <motion.div 
                className="flex items-center justify-center"
                whileHover={{ scale: 1.05 }}
                transition={{ type: "spring", stiffness: 400, damping: 17 }}
              >
                <UserButton
                  appearance={{
                    elements: {
                      avatarBox: collapsed ? "w-8 h-8" : "w-10 h-10",
                    },
                  }}
                />
              </motion.div>
              
              <AnimatePresence mode="wait">
                {!collapsed && (
                  <motion.div 
                    className="min-w-0"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2 }}
                  >
                    <h3 className="text-sm font-bold text-foreground">
                      {branding.title}
                    </h3>
                    <p className="text-xs text-muted-foreground">{branding.subtitle}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Collapse toggle (desktop only) */}
            <motion.button
              onClick={() => setCollapsed((c) => !c)}
              className="hidden md:flex rounded-md p-2 hover:bg-muted transition-colors"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <motion.div
                animate={{ rotate: collapsed ? 0 : 180 }}
                transition={{ duration: 0.2 }}
              >
                <ChevronRight className="w-4 h-4" />
              </motion.div>
            </motion.button>
          </motion.div>

          {/* Navigation */}
          <TooltipProvider delayDuration={80}>
            {role === "superadmin" ? (
              // SuperAdmin style navigation
              <motion.div 
                className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100"
                layout
              >
                <nav className="p-2">
                  <motion.ul className="space-y-1" layout>
                    {groups.flatMap((group, groupIndex) =>
                      group.items.map((item, itemIndex) => {
                        const Icon = item.icon;
                        const isActiveItem =
                          pathname === item.href ||
                          (item.href !== "/superadmin" &&
                            pathname?.startsWith(item.href));

                        const linkEl = (
                          <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ 
                              delay: (groupIndex * group.items.length + itemIndex) * 0.05,
                              duration: 0.3 
                            }}
                            whileHover={{ x: 4 }}
                            whileTap={{ scale: 0.98 }}
                          >
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={() => setMobileOpen(false)}
                              className={cn(
                                "group relative flex items-center justify-between rounded-lg px-3 text-sm",
                                "transition-all duration-200 outline-none ring-0 focus-visible:ring-2 focus-visible:ring-primary/40",
                                "touch-manipulation", // Improve touch responsiveness
                                isMobile ? "py-3 min-h-[44px]" : "py-2.5", // Better alignment and touch targets
                                isActiveItem
                                  ? "bg-primary/10 text-foreground ring-1 ring-primary/20 shadow-sm"
                                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
                              )}
                              aria-current={isActiveItem ? "page" : undefined}
                            >
                              {/* Active left accent bar */}
                              <motion.span
                                className="absolute left-0 top-1/2 -translate-y-1/2 w-1 rounded-r bg-primary"
                                initial={{ height: 0 }}
                                animate={{ height: isActiveItem ? 20 : 0 }}
                                transition={{ duration: 0.2 }}
                              />
                              
                              {/* Left side: Icon and Text */}
                              <div className="flex items-center">
                                <Icon
                                  className={cn(
                                    "w-5 h-5 transition-colors shrink-0 mr-3",
                                    isActiveItem ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                                  )}
                                />
                                <span className="font-medium text-sm">{item.label}</span>
                              </div>
                              
                              {/* Right side: Badge */}
                              {item.badge && (
                                <Badge
                                  variant="secondary"
                                  className="shrink-0 text-xs ml-auto"
                                >
                                  {item.badge}
                                </Badge>
                              )}
                            </Link>
                          </motion.div>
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
                  </motion.ul>
                </nav>
              </motion.div>
            ) : (
              // Admin/Staff/Member style navigation with groups
              <motion.nav
                className={cn(
                  "flex-1 p-3 space-y-3 overflow-y-auto scrollbar-hide",
                  collapsed && "px-2 space-y-2"
                )}
                layout
              >
                {groups.map((group, groupIndex) => (
                  <motion.div 
                    key={group.label}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: groupIndex * 0.1, duration: 0.3 }}
                  >
                    {/* Group header (hidden in collapsed mode) */}
                    <AnimatePresence>
                      {!collapsed && (
                        <motion.button
                          onClick={() => toggleGroup(group.label)}
                          className="flex items-center w-full px-3 py-2 text-xs font-semibold rounded-lg hover:bg-muted transition-colors mb-1"
                          aria-expanded={!!expanded[group.label]}
                          whileHover={{ x: 2 }}
                          whileTap={{ scale: 0.98 }}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          transition={{ duration: 0.2 }}
                        >
                          <motion.div
                            animate={{ rotate: expanded[group.label] ? 90 : 0 }}
                            transition={{ duration: 0.2 }}
                            className="flex items-center justify-center w-4 h-4 mr-2"
                          >
                            <ChevronRight className="w-3 h-3" />
                          </motion.div>
                          <span className="text-muted-foreground uppercase tracking-wider">{group.label}</span>
                        </motion.button>
                      )}
                    </AnimatePresence>

                    {/* Items */}
                    <AnimatePresence>
                      {(collapsed || expanded[group.label]) && (
                        <motion.div
                          className={cn(
                            !collapsed && "mt-1",
                            !collapsed ? "pl-0 space-y-1" : "space-y-1"
                          )}
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.3 }}
                        >
                          {group.items.map((item, itemIndex) => {
                            const Icon = item.icon;
                            const active = isActive(item.href);

                            const link = (
                              <motion.div
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ 
                                  delay: itemIndex * 0.05,
                                  duration: 0.2 
                                }}
                                whileHover={{ 
                                  x: collapsed ? 0 : 4,
                                  scale: collapsed ? 1.05 : 1
                                }}
                                whileTap={{ scale: 0.98 }}
                              >
                                <Link
                                  key={item.href}
                                  href={item.href}
                                  onClick={() => setMobileOpen(false)}
                                  data-active={active ? "true" : undefined}
                                  className={cn(
                                    "group relative flex items-center justify-between rounded-lg transition-all duration-200",
                                    "focus-visible:ring-2 focus-visible:ring-primary/40 outline-none",
                                    "touch-manipulation", // Improve touch responsiveness
                                    collapsed ? "justify-center p-2" : "px-3 py-2.5", // Better padding for alignment
                                    isMobile && "min-h-[44px]", // Ensure minimum touch target size
                                    active
                                      ? "bg-primary/10 text-primary shadow-sm"
                                      : "text-foreground hover:bg-muted hover:text-foreground"
                                  )}
                                >
                                  {/* Active indicator (left bar) */}
                                  <motion.span
                                    className="absolute left-0 top-1/2 -translate-y-1/2 w-1 rounded-r bg-primary"
                                    initial={{ height: 0 }}
                                    animate={{ height: active && !collapsed ? 20 : 0 }}
                                    transition={{ duration: 0.2 }}
                                    aria-hidden="true"
                                  />
                                  
                                  {/* Left side: Icon and Text */}
                                  <div className={cn(
                                    "flex items-center",
                                    collapsed ? "justify-center w-full" : "flex-1"
                                  )}>
                                    <Icon
                                      className={cn(
                                        "w-5 h-5 transition-colors shrink-0",
                                        !collapsed && "mr-3",
                                        active ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                                      )}
                                    />
                                    <AnimatePresence mode="wait">
                                      {!collapsed && (
                                        <motion.span 
                                          className="font-medium truncate text-sm"
                                          initial={{ opacity: 0, width: 0 }}
                                          animate={{ opacity: 1, width: "auto" }}
                                          exit={{ opacity: 0, width: 0 }}
                                          transition={{ duration: 0.2 }}
                                        >
                                          {item.label}
                                        </motion.span>
                                      )}
                                    </AnimatePresence>
                                  </div>
                                  
                                  {/* Right side: Badge */}
                                  <AnimatePresence>
                                    {!collapsed && item.badge && (
                                      <motion.div
                                        initial={{ opacity: 0, scale: 0.8 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.8 }}
                                        transition={{ duration: 0.2 }}
                                        className="ml-auto"
                                      >
                                        <Badge
                                          variant="secondary"
                                          className="shrink-0 text-xs"
                                        >
                                          {item.badge}
                                        </Badge>
                                      </motion.div>
                                    )}
                                  </AnimatePresence>
                                </Link>
                              </motion.div>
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
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                ))}
              </motion.nav>
            )}
          </TooltipProvider>

          {/* Footer for SuperAdmin */}
          {role === "superadmin" && (
            <>
              <Separator />
              <motion.div 
                className="sticky bottom-0 border-t bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60"
                layout
              >
                <div className="px-3 py-3">
                  <div className="flex items-center gap-2">
                    <motion.span 
                      className="relative inline-flex h-2.5 w-2.5"
                      whileHover={{ scale: 1.2 }}
                    >
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-500/60" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-green-500" />
                    </motion.span>
                    <AnimatePresence mode="wait">
                      {!collapsed ? (
                        <motion.div 
                          className="min-w-0"
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          transition={{ duration: 0.2 }}
                        >
                          <p className="text-xs font-medium leading-none">
                            System Operational
                          </p>
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            All services running smoothly
                          </p>
                        </motion.div>
                      ) : (
                        <span className="sr-only">System Operational</span>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </motion.div>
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
      </motion.aside>
    </>
  );
}
