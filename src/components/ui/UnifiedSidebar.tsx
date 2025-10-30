"use client";

import ClientOnlySignInButton from "@/components/ui/ClientOnlySignInButton";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useSubscriptionStatus } from "@/hooks/useSubscriptionStatus";
import { cn } from "@/lib/utils";
import { SignedIn, SignedOut } from "@clerk/nextjs";
import { AnimatePresence, motion } from "framer-motion";
import {
  Briefcase,
  Building,
  Building2,
  Calendar,
  CheckSquare,
  ChevronRight,
  CreditCard,
  Database,
  DollarSign,
  FileText,
  Flag,
  Headphones,
  HeartPulse,
  Layers,
  LayoutDashboard,
  LineChart,
  Scale,
  Settings,
  Shield,
  UserCog,
  User as UserIcon,
  Users,
  Zap
} from "lucide-react";

import { Trophy } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { FEATURE_FLAGS } from "../../lib/constants";
import GymSwitcherWrapper from "../gym/GymSwitcherWrapper";
import { SidebarSubscriptionAlert } from "../subscription/SidebarSubscriptionAlert";

const logo = "/Logo_No_Bg.png";

type IconComponent = React.ComponentType<{ className?: string }>;

interface NavItem {
  href: string;
  label: string;
  icon: IconComponent;
  badge?: string;
  /** Set to true to show "Coming Soon" badge and disable the link */
  isComing?: boolean;
}

interface Group {
  label: string;
  items: NavItem[];
}

interface UnifiedSidebarProps {
  role: "superadmin" | "admin" | "staff" | "member";
  gymId?: string;
  userId?: string;
  mobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
}

export default function UnifiedSidebar({
  role,
  gymId,
  userId,
  mobileOpen: externalMobileOpen,
  onMobileOpenChange,
}: UnifiedSidebarProps) {
  const pathname = usePathname();
  const sidebarRef = useRef<HTMLElement>(null);
  // Only fetch subscription status for admin and superadmin roles
  const subscriptionStatus = useSubscriptionStatus({
    enabled: role === 'admin'
  });

  const [internalMobileOpen, setInternalMobileOpen] = useState(false);
  const mobileOpen = externalMobileOpen ?? internalMobileOpen;
  const setMobileOpen = onMobileOpenChange ?? setInternalMobileOpen;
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
      startX = e.touches[0]?.clientX || 0;
      isDragging = true;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDragging) return;
      currentX = e.touches[0]?.clientX || 0;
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
                isComing: false,
              },
              {
                href: "/superadmin/analytics",
                label: "Platform Analytics",
                icon: LineChart,
                isComing: false,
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
                isComing: false,
              },
              {
                href: "/superadmin/plans",
                label: "Plan Management",
                icon: Briefcase,
                isComing: false,
              },
              {
                href: "/superadmin/subscriptions",
                label: "Subscription Management",
                icon: CreditCard,
                isComing: false,
              },
              {
                href: "/superadmin/gyms",
                label: "Gym Management",
                icon: Building2,
                isComing: false,
              },
              {
                href: "/superadmin/admins",
                label: "Admin Management",
                icon: UserCog,
                isComing: false,
              },
              {
                href: "/superadmin/migrations",
                label: "Data Migrations",
                icon: Database,
                isComing: false,
              },
            ],
          },
          {
            label: "Support",
            items: [
              {
                href: "/superadmin/support",
                label: "Support",
                icon: Headphones,
                isComing: false,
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
                isComing: false,
              },
              {
                href: "/superadmin/logs",
                label: "Platform Logs",
                icon: FileText,
                isComing: false,
              },
              {
                href: "/superadmin/security",
                label: "Security Center",
                icon: Shield,
                isComing: false,
              },
              {
                href: "/superadmin/features",
                label: "Feature Flags",
                icon: Flag,
                badge: "Beta",
                isComing: false,
              },
              ...(FEATURE_FLAGS.enableDragDropFeatureManagement ? [{
                href: "/superadmin/feature-management",
                label: "Feature Management",
                icon: Layers,
                badge: "New",
              }] : []),
              {
                href: "/superadmin/health",
                label: "System Health",
                icon: HeartPulse,
                isComing: false,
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
                isComing: false,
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
                isComing: false,
              },
              {
                href: `/${gymId}/admin/management/members`,
                label: "Members",
                icon: UserIcon,
                isComing: false,
              },
              {
                href: `/${gymId}/admin/management/staff`,
                label: "Staff",
                icon: Users,
                isComing: false,
              },
              {
                href: `/${gymId}/admin/management/plans`,
                label: "Plans",
                icon: Briefcase,
                isComing: false,
              },
            ],
          },

          {
            label: "Class & Sessions",
            items: [
              {
                href: `/${gymId}/admin/classes/management`,
                label: "Class Management",
                icon: Layers,
                isComing: true,
              },
              {
                href: `/${gymId}/admin/classes/schedule`,
                label: "Class Schedule",
                icon: Calendar,
                isComing: true,
              },
              {
                href: `/${gymId}/admin/classes/instructors`,
                label: "Instructors",
                icon: UserIcon,
                isComing: true,
              },
              {
                href: `/${gymId}/admin/classes/attendance`,
                label: "Class Attendance",
                icon: Users,
                isComing: true,
              },
            ],
          },
          {
            label: "Insights & Reporting",
            items: [
              {
                href: `/${gymId}/admin/reports/engagement`,
                label: "Engagement Reports",
                icon: LineChart,
                isComing: true,
              },
              {
                href: `/${gymId}/admin/reports/financial`,
                label: "Financial Reports",
                icon: DollarSign,
                isComing: true,
              },
              {
                href: `/${gymId}/admin/reports/retention`,
                label: "Member Retention",
                icon: UserCog,
                isComing: true,
              },
              {
                href: `/${gymId}/admin/reports/multi-gym`,
                label: "Multi-Gym Insights",
                icon: Building2,
                isComing: true,
              },
              {
                href: `/${gymId}/admin/reports/custom-dashboards`,
                label: "Custom Dashboards",
                icon: Layers,
                isComing: true,
              },
            ],
          },
          {
            label: "Health & Fitness",
            items: [
              {
                label: "Instructors",
                icon: UserIcon,
                isComing: true,
                href: `/${gymId}/admin/fitness/instructors`,
              },
              {
                href: `/${gymId}/admin/fitness/routines&exercises`,
                label: "Routines & Exercises",
                icon: HeartPulse,
                isComing: true,
              },
              {
                href: `/${gymId}/admin/fitness/diet&nutrition`,
                label: "Diet & Nutrition",
                icon: Scale,
                isComing: true,
              },
            ],
          },
          {
            label: "Subscription",
            items: [
              {
                href: `/${gymId}/admin/subscription/dashboard`,
                label: "Subscription",
                icon: Zap,
                badge: subscriptionStatus.badgeText ?? undefined,
                isComing: false,
              },
            ],
          },
          {
            label: "Migration",
            items: [
              {
                href: `/${gymId}/admin/migration`,
                label: "Migrate Data",
                icon: Database,
                isComing: false,
              },
              {
                href: `/${gymId}/admin/migration/requests`,
                label: "Migration Requests",
                icon: FileText,
                isComing: false,
              },
            ],
          },
          {
            label: "Support",
            items: [
              {
                href: `/${gymId}/admin/support`,
                label: "Support",
                icon: Headphones,
                isComing: false,
              },
              {
                href: `/${gymId}/admin/support/ai-assistant`,
                label: "AI  Assistant",
                icon: Shield,
                isComing: true,
              },
            ],
          },
        ];

      case "staff":
        return [
          {
            label: "Daily Operations",
            items: [
              {
                href: `/${gymId}/staff/attendance`,
                label: "Attendance",
                icon: CheckSquare,
                isComing: false,
              },
            ],
          },
          {
            label: "Salary",
            items: [
              {
                href: `/${gymId}/staff/salary`,
                label: "Salary",
                icon: DollarSign,
                isComing: false,
              },
            ],
          },
          {
            label: "Profile",
            items: [
              {
                href: `/${gymId}/staff/profile`,
                label: "Profile",
                icon: Users,
                isComing: false,
              },
              {
                href: `/${gymId}/staff/profile/training-plan`,
                label: "Personal Training Plans",
                icon: Layers,
                isComing: true,
              },
            ],
          },
          {
            label: "Tools & Scheduling",
            items: [
              {
                href: `/${gymId}/staff/tools/scheduler`,
                label: "Shift Scheduler",
                icon: Calendar,
                isComing: true,
              },
              {
                href: `/${gymId}/staff/tools/checklists`,
                label: "Operational Checklists",
                icon: FileText,
                isComing: true,
              },
            ],
          },
          {
            label: "Support",
            items: [
              {
                href: `/${gymId}/staff/support`,
                label: "Support",
                icon: Headphones,
                isComing: false,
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
                label: "My Dashboard",
                icon: LayoutDashboard,
                isComing: false,
              },
              {
                href: `/${gymId}/member/me/goals`,
                label: "Goals & Progress",
                icon: LineChart,
                isComing: true,
              },
              {
                href: `/${gymId}/member/me/social`,
                label: "Social Feed",
                icon: Users,
                isComing: true,
              },
              {
                href: `/${gymId}/member/me/ai-coach`,
                label: "AI Coach",
                icon: UserCog,
                isComing: true,
              },
            ],
          },
          {
            label: "Gym Activities",
            items: [
              {
                href: `/${gymId}/member/me/measurements`,
                label: "My Measurements",
                icon: Scale,
                isComing: false,
              },
              {
                href: `/${gymId}/member/me/classes`,
                label: "Class Booking",
                icon: Calendar,
                isComing: true,
              },
              {
                href: `/${gymId}/member/me/leaderboards`,
                label: "Leaderboards",
                icon: Trophy,
                isComing: true,
              },
            ],
          },
          {
            label: "Account",
            items: [
              {
                href: `/${gymId}/member/me/membership`,
                label: "My Membership",
                icon: CreditCard,
                isComing: false,
              },
              {
                href: `/${gymId}/member/me/profile`,
                label: "My Profile",
                icon: Users,
                isComing: false,
              },
              {
                href: `/${gymId}/member/me/rewards`,
                label: "Rewards & Challenges",
                icon: Zap,
                isComing: true,
              },
              {
                href: `/${gymId}/member/me/mobile-links`,
                label: "Mobile App Links",
                icon: CreditCard,
                isComing: true,
              },
            ],
          },
        ];

      default:
        return [];
    }
  }, [role, gymId]);


  // Initialize all groups expanded on mount
  useEffect(() => {
    const initial: Record<string, boolean> = {};
    groups.forEach((g) => (initial[g.label] = true));
    setExpanded(initial);
  }, [groups]);

  const toggleGroup = (label: string) =>
    setExpanded((prev) => ({ ...prev, [label]: !prev[label] }));

  const isActive = (href: string) => pathname?.startsWith(href) || false;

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
      case 'superadmin':
        return {
          title: "Super Admin",
          context: "Platform Control Center",
          logoHref: "/superadmin",
        };
      case 'admin':
        return {
          title: "Admin Dashboard",
          context: "Gym Management",
          logoHref: `/${gymId}/admin/dashboard`,
        };
      case 'staff':
        return {
          title: "Staff Panel",
          context: "Daily Operations",
          logoHref: `/${gymId}/staff/dashboard`,
        };
      case 'member':
        return {
          title: "Member Portal",
          context: "Your Fitness Journey",
          logoHref: `/${gymId}/member/me/dashboard`,
        };
      default:
        return {
          title: "Dashboard",
          context: "Welcome",
          logoHref: "/",
        };
    }
  };

  const branding = getRoleBranding();

  return (
    <>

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
              width: collapsed ? "86px" : "300px",
            }
        }
        transition={{
          type: "spring",
          damping: 25,
          stiffness: 200,
          duration: 0.3,
        }}
        className={cn(
          "flex flex-col bg-gray-900/95 backdrop-blur-xl border-r border-gray-800 transition-all duration-300",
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
            className={cn(
              "sticky top-0 z-30 border-b border-gray-800 bg-gray-900/95 backdrop-blur-sm px-3 sm:px-4",
              gymId && (isMobile || !collapsed) ? "py-3" : "py-4"
            )}
            layout
          >
            {/* Brand Section */}
            <div className="flex items-center justify-between mb-3">
              <Link href={branding.logoHref} className="group flex items-center gap-2 sm:gap-3 flex-shrink-0">
                <div
                  className={cn(
                    "relative overflow-hidden rounded-lg transition-transform duration-200 group-hover:scale-105",
                    "p-1.5 sm:p-2 h-8 w-8 sm:h-10 sm:w-10 bg-white border border-gray-700"
                  )}
                >
                  <Image
                    src={logo}
                    alt="Repset Logo"
                    className="absolute inset-0 object-contain"
                    width={40}
                    height={40}
                    priority
                  />
                </div>
                {!collapsed && (
                  <div className="flex-shrink-0">
                    <div className="text-white font-bold text-base sm:text-lg font-['Pacifico']">Repset</div>
                    <div className="text-xs text-gray-400 font-medium uppercase tracking-wide">
                      {role === 'superadmin' ? 'Super Admin' :
                        role === 'admin' ? 'Admin' :
                          role === 'staff' ? 'Staff' : 'Member'}
                    </div>
                  </div>
                )}
              </Link>

              {/* Collapse toggle (desktop only) */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <motion.button
                    onClick={() => setCollapsed((c) => !c)}
                    className={cn(
                      "hidden md:flex rounded-md p-2 hover:bg-gray-800 transition-colors",
                      collapsed && "mx-auto"
                    )}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                  >
                    <motion.div
                      animate={{ rotate: collapsed ? 0 : 180 }}
                      transition={{ duration: 0.2 }}
                    >
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                    </motion.div>
                  </motion.button>
                </TooltipTrigger>
                <TooltipContent side="right">
                  {collapsed ? "Expand sidebar" : "Collapse sidebar"}
                </TooltipContent>
              </Tooltip>
            </div>

            {/* Gym Switcher Section - Stacked below brand */}
            {gymId && (isMobile || !collapsed) && (
              <div className="w-full">
                <GymSwitcherWrapper currentGymId={gymId} />
              </div>
            )}
          </motion.div>



          {/* Navigation */}
          <TooltipProvider delayDuration={80}>
            {role === "superadmin" ? (
              // SuperAdmin style navigation
              <motion.div
                className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-800"
                layout
              >
                <nav className="p-1">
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
                            whileHover={!item.isComing ? { x: 4 } : {}}
                            whileTap={!item.isComing ? { scale: 0.98 } : {}}
                          >
                            {item.isComing ? (
                              <div
                                className={cn(
                                  "group relative flex-col-reverse items-center justify-between rounded-lg px-3 text-sm cursor-not-allowed",
                                  "transition-all duration-200 outline-none",
                                  "touch-manipulation", // Improve touch responsiveness
                                  isMobile ? "py-3 min-h-[44px]" : "py-2.5", // Better alignment and touch targets
                                  isMobile ? "opacity-70 text-gray-400" : "opacity-50 text-gray-500"
                                )}
                              >
                                {/* Left side: Icon and Text */}
                                <div className="flex items-center">
                                  <Icon
                                    className="w-5 h-5 transition-colors shrink-0 mr-3"
                                  />
                                  <span className="font-medium text-sm">{item.label}</span>
                                </div>

                                {/* Coming Soon Badge */}
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    "shrink-0 border-amber-500/50 text-amber-400 bg-amber-500/10",
                                    isMobile ? "text-xs px-2 py-1" : "text-xs"
                                  )}
                                >
                                  Coming Soon
                                </Badge>
                              </div>
                            ) : (
                              <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setMobileOpen(false)}
                                className={cn(
                                  "group relative flex items-center justify-between rounded-lg px-3 text-sm",
                                  "transition-all duration-200 outline-none ring-0 focus-visible:ring-2 focus-visible:ring-red-400/40",
                                  "touch-manipulation", // Improve touch responsiveness
                                  isMobile ? "py-3 min-h-[44px]" : "py-2.5", // Better alignment and touch targets
                                  isActiveItem
                                    ? "bg-red-600/20 text-red-400 ring-1 ring-red-600/20 shadow-sm"
                                    : "text-gray-300 hover:bg-gray-800 hover:text-white"
                                )}
                                aria-current={isActiveItem ? "page" : undefined}
                              >
                                {/* Active left accent bar */}
                                <motion.span
                                  className="absolute left-0 top-1/2 -translate-y-1/2 w-1 rounded-r bg-red-600"
                                  initial={{ height: 0 }}
                                  animate={{ height: isActiveItem ? 20 : 0 }}
                                  transition={{ duration: 0.2 }}
                                />

                                {/* Left side: Icon and Text */}
                                <div className="flex items-center">
                                  <Icon
                                    className="w-5 h-5 transition-colors shrink-0 mr-3"
                                  />
                                  <span className="font-medium text-sm">{item.label}</span>
                                </div>

                                {/* Right side: Badge */}
                                {item.badge && (
                                  <Badge
                                    variant={item.label === "Subscription" && subscriptionStatus.badgeVariant ? subscriptionStatus.badgeVariant : "secondary"}
                                    className={cn(
                                      "shrink-0 text-xs ml-auto",
                                      item.label === "Subscription" && subscriptionStatus.urgencyLevel === "high" && "animate-pulse"
                                    )}
                                  >
                                    {item.badge}
                                  </Badge>
                                )}
                              </Link>
                            )}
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
                  "flex-1 space-y-6 overflow-y-auto scrollbar-hide",
                  collapsed ? "px-2 py-3 space-y-2" : "p-1 space-y-6"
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
                        <h3 className="text-gray-400 text-xs font-semibold uppercase tracking-wide mb-3">
                          {group.label}
                        </h3>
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
                                whileHover={!item.isComing ? {
                                  x: collapsed ? 0 : 4,
                                  scale: collapsed ? 1.05 : 1
                                } : {}}
                                whileTap={!item.isComing ? { scale: 0.98 } : {}}
                              >
                                {item.isComing ? (
                                  <div
                                    className={cn(
                                      "group relative flex items-center justify-between rounded-lg transition-colors cursor-not-allowed",
                                      "focus-visible:ring-2 focus-visible:ring-primary/40 outline-none",
                                      "touch-manipulation", // Improve touch responsiveness
                                      collapsed ? "justify-center p-3 mx-auto w-12 h-12" : "px-3 py-2", // Better padding for alignment
                                      isMobile && "min-h-[44px]", // Ensure minimum touch target size
                                      isMobile ? "opacity-70 text-gray-400" : "opacity-50 text-gray-500"
                                    )}
                                  >
                                    {/* Active indicator (left bar or dot for collapsed) - disabled for coming soon */}

                                    {/* Left side: Icon and Text */}
                                    <div className={cn(
                                      "flex items-center",
                                      collapsed ? "justify-center w-full" : "flex-1"
                                    )}>
                                      <Icon
                                        className={cn(
                                          "transition-colors shrink-0",
                                          collapsed ? "w-6 h-6" : "w-5 h-5",
                                          !collapsed && "mr-3"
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

                                    {/* Coming Soon Badge */}
                                    <AnimatePresence>
                                      {(!collapsed || isMobile) && (
                                        <motion.div
                                          initial={{ opacity: 0, scale: 0.8 }}
                                          animate={{ opacity: 1, scale: 1 }}
                                          exit={{ opacity: 0, scale: 0.8 }}
                                          transition={{ duration: 0.2 }}
                                          className="ml-auto"
                                        >
                                          <Badge
                                            variant="outline"
                                            className={cn(
                                              "shrink-0 border-amber-500/50 text-amber-400 bg-amber-500/10",
                                              isMobile ? "text-xs px-2 py-1" : "text-xs"
                                            )}
                                          >
                                            Coming Soon
                                          </Badge>
                                        </motion.div>
                                      )}
                                    </AnimatePresence>
                                  </div>
                                ) : (
                                  <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setMobileOpen(false)}
                                    data-active={active ? "true" : undefined}
                                    className={cn(
                                      "group relative flex items-center justify-between rounded-lg transition-colors",
                                      "focus-visible:ring-2 focus-visible:ring-primary/40 outline-none",
                                      "touch-manipulation", // Improve touch responsiveness
                                      collapsed ? "justify-center p-3 mx-auto w-12 h-12" : "px-3 py-2", // Better padding for alignment
                                      isMobile && "min-h-[44px]", // Ensure minimum touch target size
                                      active
                                        ? "bg-red-600/20 text-red-400 border border-red-600/30"
                                        : "text-gray-300 hover:bg-gray-800 hover:text-white"
                                    )}
                                  >
                                    {/* Active indicator (left bar or dot for collapsed) */}
                                    {!collapsed ? (
                                      <motion.span
                                        className="absolute left-0 top-1/2 -translate-y-1/2 w-1 rounded-r bg-red-600"
                                        initial={{ height: 0 }}
                                        animate={{ height: active ? 20 : 0 }}
                                        transition={{ duration: 0.2 }}
                                        aria-hidden="true"
                                      />
                                    ) : active ? (
                                      <motion.span
                                        className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-600"
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        transition={{ duration: 0.2 }}
                                        aria-hidden="true"
                                      />
                                    ) : null}

                                    {/* Left side: Icon and Text */}
                                    <div className={cn(
                                      "flex items-center",
                                      collapsed ? "justify-center w-full" : "flex-1"
                                    )}>
                                      <Icon
                                        className={cn(
                                          "transition-colors shrink-0",
                                          collapsed ? "w-6 h-6" : "w-5 h-5",
                                          !collapsed && "mr-3"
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
                                            variant={item.label === "Subscription" && subscriptionStatus.badgeVariant ? subscriptionStatus.badgeVariant : "secondary"}
                                            className={cn(
                                              "shrink-0 text-xs",
                                              item.label === "Subscription" && subscriptionStatus.urgencyLevel === "high" && "animate-pulse"
                                            )}
                                          >
                                            {item.badge}
                                          </Badge>
                                        </motion.div>
                                      )}
                                    </AnimatePresence>
                                  </Link>
                                )}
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

          {/* Subscription Alert for Admin only */}
          {role === "admin" && (
            <SidebarSubscriptionAlert gymId={gymId} collapsed={collapsed} />
          )}

          {/* Motivational Quote for Member */}
          {role === "member" && !collapsed && (
            <motion.div
              className="p-6 border-t border-gray-800"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.2 }}
            >
              <div className="bg-gradient-to-r from-red-600/10 to-red-800/10 border border-red-600/20 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <span className="text-red-400 text-lg">"</span>
                  <div className="flex-1">
                    <p className="text-gray-300 text-xs leading-relaxed italic">
                      Your only competition is who you were yesterday.
                    </p>
                    <div className="text-red-400 text-xs font-medium mt-2">Daily Motivation</div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Footer for SuperAdmin */}
          {role === "superadmin" && (
            <>
              <Separator className="border-gray-800" />
              <motion.div
                className="sticky bottom-0 border-t border-gray-800 bg-gray-900/80 backdrop-blur supports-[backdrop-filter]:bg-gray-900/60"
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
                          <p className="text-xs font-medium leading-none text-white">
                            System Operational
                          </p>
                          <p className="mt-1 text-[11px] text-gray-400">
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
            <ClientOnlySignInButton>
              <button
                className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors"
              >
                Sign in to access
              </button>
            </ClientOnlySignInButton>
          </div>
        </SignedOut>
      </motion.aside>
    </>
  );
}
