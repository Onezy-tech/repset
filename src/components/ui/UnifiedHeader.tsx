"use client";

import { cn } from "@/lib/utils";
import {
    SignInButton,
    SignedIn,
    SignedOut,
    UserButton,
    useUser,
} from "@clerk/nextjs";
import {
    BarChart2,
    Bell,
    Briefcase,
    Building2,
    Calendar,
    Calendar as CalendarIcon,
    CheckSquare,
    Clock,
    Coffee,
    Command as CommandIcon,
    CreditCard,
    Dumbbell,
    FileText,
    Flag,
    Headphones,
    Heart,
    HeartPulse,
    LayoutDashboard,
    LineChart,
    MessageSquareText,
    Search,
    Settings,
    Settings2,
    Shield,
    TrendingUp,
    UserCog,
    Users
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import GymSwitcherWrapper from "@/components/gym/GymSwitcherWrapper";
import { Button } from "@/components/ui/button";
import {
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    Command as CommandRoot,
    CommandSeparator,
} from "@/components/ui/command";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";

const logo = "/Logo_No_Bg.png";

type UserRole = 'superadmin' | 'admin' | 'staff' | 'member';

interface UnifiedHeaderProps {
  role: UserRole;
  gymId?: string;
  userId?: string;
}

interface QuickAction {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  badge?: number;
  mobile?: boolean;
  action?: () => void;
  asLink?: boolean;
  href?: string;
  render?: React.ReactNode;
}

type Route = { 
  label: string; 
  href: string; 
  icon?: React.ComponentType<{ className?: string }>;
};

export default function UnifiedHeader({ role, gymId, userId }: UnifiedHeaderProps) {
  const { user } = useUser();
  const router = useRouter();
  const pathname = usePathname();

  // Command palette state
  const [openCmd, setOpenCmd] = useState(false);

  // Keyboard shortcut for command palette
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

  // Get role-specific routes for command palette
  const getRoutes = (): Route[] => {
    switch (role) {
      case 'superadmin':
        return [
          { label: "Dashboard", href: "/superadmin", icon: LayoutDashboard },
          { label: "Platform Analytics", href: "/superadmin/analytics", icon: LineChart },
          { label: "User Management", href: "/superadmin/users", icon: Users },
          { label: "Gym Management", href: "/superadmin/gyms", icon: Building2 },
          { label: "Admin Management", href: "/superadmin/admins", icon: UserCog },
          { label: "System Settings", href: "/superadmin/settings", icon: Settings },
          { label: "Platform Logs", href: "/superadmin/logs", icon: FileText },
          { label: "Security Center", href: "/superadmin/security", icon: Shield },
          { label: "Feature Flags", href: "/superadmin/features", icon: Flag },
          { label: "System Health", href: "/superadmin/health", icon: HeartPulse },
        ];

      case 'admin':
        return [
          { label: "Dashboard", href: `/${gymId}/admin/dashboard`, icon: LayoutDashboard },
          { label: "Members", href: `/${gymId}/admin/management/members`, icon: Users },
          { label: "Staff", href: `/${gymId}/admin/management/staff`, icon: Users },
          { label: "Classes", href: `/${gymId}/admin/management/classes`, icon: Calendar },
          { label: "Equipment", href: `/${gymId}/admin/management/equipment`, icon: Coffee },
          { label: "Plans", href: `/${gymId}/admin/management/plans`, icon: Briefcase },
          { label: "Payments", href: `/${gymId}/admin/transactions/payments`, icon: CreditCard },
          { label: "Analytics", href: `/${gymId}/admin/reports/analytics`, icon: BarChart2 },
          { label: "Support", href: `/${gymId}/admin/support`, icon: Headphones },
        ];

      case 'staff':
        return [
          { label: "Dashboard", href: `/${gymId}/staff/dashboard`, icon: LayoutDashboard },
          { label: "Members", href: `/${gymId}/staff/members`, icon: Users },
          { label: "Classes", href: `/${gymId}/staff/classes`, icon: CalendarIcon },
          { label: "Attendance", href: `/${gymId}/staff/attendance`, icon: CheckSquare },
          { label: "Equipment", href: `/${gymId}/staff/equipment`, icon: Coffee },
          { label: "Workouts", href: `/${gymId}/staff/workouts`, icon: Dumbbell },
          { label: "Support", href: `/${gymId}/staff/support`, icon: Headphones },
          { label: "My Schedule", href: `/${gymId}/staff/schedule`, icon: Clock },
        ];

      case 'member':
        return [
          { label: "Dashboard", href: `/${gymId}/member/me/dashboard`, icon: LayoutDashboard },
          { label: "My Workouts", href: `/${gymId}/member/me/workouts`, icon: Dumbbell },
          { label: "Nutrition", href: `/${gymId}/member/me/nutrition`, icon: Heart },
          { label: "Progress", href: `/${gymId}/member/me/progress`, icon: TrendingUp },
          { label: "Classes", href: `/${gymId}/member/me/classes`, icon: CalendarIcon },
          { label: "Attendance", href: `/${gymId}/member/me/attendance`, icon: CheckSquare },
          { label: "Subscription", href: `/${gymId}/member/me/subscription`, icon: CreditCard },
          { label: "Support", href: `/${gymId}/member/support`, icon: Headphones },
          { label: "Settings", href: `/${gymId}/member/me/settings`, icon: Settings2 },
        ];

      default:
        return [];
    }
  };

  const routes = getRoutes();

  // Get role-specific notifications (demo data)
  const getNotifications = () => {
    switch (role) {
      case 'superadmin':
        return [
          { id: "n1", title: "New gym submitted", desc: "FitHaven requested approval." },
          { id: "n2", title: "Payment captured", desc: "₹4,999 for Gold Plan." },
        ];

      case 'admin':
        return [
          { id: "n1", title: "3 new signups", desc: "Since this morning" },
          { id: "n2", title: "Payment received", desc: "₹1,499 from Arjun" },
        ];

      case 'staff':
        return [
          { id: "n1", title: "New class scheduled", desc: "Yoga at 6 PM today" },
          { id: "n2", title: "Equipment maintenance", desc: "Treadmill #3 needs service" },
        ];

      case 'member':
        return [
          { id: "n1", title: "Class reminder", desc: "Your yoga class starts in 30 mins" },
          { id: "n2", title: "Progress update", desc: "You've completed 5 workouts this week!" },
        ];

      default:
        return [];
    }
  };

  const notifications = getNotifications();

  // Get role-specific branding and context
  const getBranding = () => {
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

  const branding = getBranding();

  // Get role-specific quick actions
  const getQuickActions = (): QuickAction[] => {
    const baseActions: QuickAction[] = [
      {
        icon: Search,
        label: "Search",
        action: () => setOpenCmd(true),
        mobile: true,
      },
      {
        icon: Bell,
        label: "Notifications",
        badge: notifications.length > 0 ? notifications.length : undefined,
        mobile: false,
        render: (
          <Popover>
            <Tooltip>
              <TooltipTrigger asChild>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="relative hover:bg-gray-800"
                    aria-label="Notifications"
                  >
                    <Bell className="h-5 w-5 text-gray-300 hover:text-white" />
                    {notifications.length > 0 && (
                      <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] leading-none text-white">
                        {notifications.length}
                      </span>
                    )}
                  </Button>
                </PopoverTrigger>
              </TooltipTrigger>
              <TooltipContent>Notifications</TooltipContent>
            </Tooltip>

            <PopoverContent className="w-80 p-0 bg-gray-800 border-gray-700" align="end">
              <div className="px-3 py-2 border-b border-gray-700">
                <p className="text-sm font-medium text-white">Notifications</p>
                <p className="text-xs text-gray-400">
                  {role === 'superadmin' ? 'Latest platform activity' : 'Latest activity'}
                </p>
              </div>
              <ul className="max-h-64 space-y-1 overflow-auto p-2">
                {notifications.map((n) => (
                  <li
                    key={n.id}
                    className="rounded-md p-2 hover:bg-gray-700"
                  >
                    <p className="text-sm font-medium text-white">{n.title}</p>
                    <p className="text-xs text-gray-400">{n.desc}</p>
                  </li>
                ))}
                {notifications.length === 0 && (
                  <li className="p-3 text-center text-xs text-gray-400">
                    You're all caught up.
                  </li>
                )}
              </ul>
            </PopoverContent>
          </Popover>
        ),
      },
    ];

    // Add role-specific actions
    switch (role) {
      case 'superadmin':
        return [
          ...baseActions,
          {
            icon: MessageSquareText,
            label: "Tickets",
            action: () => router.push("/superadmin/support"),
            mobile: false,
          },
          {
            icon: Settings,
            label: "Settings",
            action: () => router.push("/superadmin/settings"),
            mobile: false,
            asLink: true,
            href: "/superadmin/settings",
          },
        ];

      case 'admin':
        return [
          ...baseActions,
          {
            icon: MessageSquareText,
            label: "Tickets",
            action: () => router.push(`/${gymId}/admin/support`),
            mobile: false,
          },
        ];

      case 'staff':
        return [
          ...baseActions,
          {
            icon: MessageSquareText,
            label: "Support",
            action: () => router.push(`/${gymId}/staff/support`),
            mobile: false,
          },
        ];

      case 'member':
        return [
          ...baseActions,
          {
            icon: MessageSquareText,
            label: "Support",
            action: () => router.push(`/${gymId}/member/support`),
            mobile: false,
          },
        ];

      default:
        return baseActions;
    }
  };

  const quickActions = getQuickActions();

  return (
    <>
      <header
        className={cn(
          "sticky top-0 w-full border-b z-10",
          "bg-gray-900/95 backdrop-blur-xl border-gray-800 text-white"
        )}
      >
        <div className="mx-auto px-3 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-3">
            {/* Left: Brand & Context */}
            <div className="flex min-w-0 items-center gap-3">
              <Link href={branding.logoHref} className="group flex items-center gap-3">
                <div
                  className={cn(
                    "relative overflow-hidden rounded-lg transition-transform duration-200 group-hover:scale-105",
                    "h-10 w-10 bg-white border border-gray-700"
                  )}
                >
                  <Image 
                    src={logo} 
                    alt="Repset Logo" 
                    className="absolute inset-0 object-contain p-1" 
                    width={40}
                    height={40}
                    priority
                  />
                </div>
                <div className="hidden sm:block">
                  <div className="text-white font-bold text-lg font-['Pacifico']">Repset</div>
                  <div className="text-xs text-gray-400 font-medium uppercase tracking-wide">
                    {role === 'superadmin' ? 'Super Admin' : 
                     role === 'admin' ? 'Admin' :
                     role === 'staff' ? 'Staff' : 'Member'}
                  </div>
                </div>
              </Link>

              {/* Separator */}
              <Separator
                orientation="vertical"
                className="hidden h-6 md:inline-flex border-gray-700"
              />

              {/* Gym Switcher */}
              {gymId && (
                <GymSwitcherWrapper currentGymId={gymId} />
              )}
            </div>

            {/* Center: Command trigger (desktop) */}
            <div className="hidden w-full max-w-lg flex-1 items-center md:flex">
              <Button
                variant="outline"
                onClick={() => setOpenCmd(true)}
                aria-label="Open command palette"
                className={cn(
                  "group w-full justify-start gap-2",
                  "bg-gray-800/60 text-gray-300 border-gray-700 hover:bg-gray-800 hover:text-white hover:border-gray-600"
                )}
              >
                <Search className="h-4 w-4 text-gray-400 group-hover:text-white" />
                <span className="text-sm">Search or jump to…</span>
                <span className="ml-auto inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] border-gray-600 text-gray-400">
                  <CommandIcon className="h-3.5 w-3.5" /> K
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
                      variant="ghost"
                      size="icon"
                      className="md:hidden hover:bg-gray-800"
                      onClick={() => setOpenCmd(true)}
                      aria-label="Search"
                    >
                      <Search className="h-5 w-5 text-gray-300 hover:text-white" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Search</TooltipContent>
                </Tooltip>

                {/* Render all actions */}
                {quickActions.map((action, index) => {
                  // Special handling for actions with custom render
                  if (action.render) {
                    return <div key={index}>{action.render}</div>;
                  }

                  // Skip mobile search on desktop (already rendered above)
                  if (action.icon === Search) {
                    return null;
                  }

                  return (
                    <Tooltip key={index}>
                      <TooltipTrigger asChild>
                        {action.asLink && action.href ? (
                          <Link href={action.href} aria-label={action.label}>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="relative hover:bg-gray-800"
                            >
                              <action.icon className="h-5 w-5 text-gray-300 hover:text-white" />
                              {action.badge && (
                                <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] leading-none text-white">
                                  {action.badge}
                                </span>
                              )}
                            </Button>
                          </Link>
                        ) : (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={action.action}
                            aria-label={action.label}
                            className="relative hover:bg-gray-800"
                          >
                            <action.icon className="h-5 w-5 text-gray-300 hover:text-white" />
                            {action.badge && (
                              <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] leading-none text-white">
                                {action.badge}
                              </span>
                            )}
                          </Button>
                        )}
                      </TooltipTrigger>
                      <TooltipContent>{action.label}</TooltipContent>
                    </Tooltip>
                  );
                })}
              </TooltipProvider>

              <Separator
                orientation="vertical"
                className="mx-1 hidden h-6 sm:inline-flex border-gray-700"
              />

              {/* Auth */}
              <SignedIn>
                {role === 'superadmin' && (
                  <div className="hidden items-center gap-3 sm:flex">
                    <div className="min-w-0 text-right">
                      <p className="truncate text-sm font-medium text-white">
                        {user?.fullName || "—"}
                      </p>
                      <p className="truncate text-[11px] text-gray-400">
                        {user?.primaryEmailAddress?.emailAddress}
                      </p>
                    </div>
                    <UserButton
                      appearance={{ 
                        elements: { 
                          avatarBox: "w-8 h-8",
                          userButtonPopoverCard: "bg-gray-900 border border-gray-700 shadow-xl",
                          userButtonPopoverActionButton: "text-gray-300 hover:text-white hover:bg-gray-800",
                        } 
                      }}
                    />
                  </div>
                )}
                
                {role !== 'superadmin' && (
                  <UserButton
                    appearance={{
                      elements: {
                        avatarBox: "w-10 h-10",
                        userButtonPopoverCard: "bg-gray-900 border border-gray-700 shadow-xl",
                        userButtonPopoverActionButton: "text-gray-300 hover:text-white hover:bg-gray-800",
                      },
                    }}
                  />
                )}

                {role === 'superadmin' && (
                  <div className="sm:hidden">
                    <UserButton
                      appearance={{ 
                        elements: { 
                          avatarBox: "w-8 h-8",
                          userButtonPopoverCard: "bg-gray-900 border border-gray-700 shadow-xl",
                          userButtonPopoverActionButton: "text-gray-300 hover:text-white hover:bg-gray-800",
                        } 
                      }}
                    />
                  </div>
                )}
              </SignedIn>

              <SignedOut>
                <SignInButton mode="modal">
                  <Button className="px-3 bg-red-600 text-white hover:bg-red-700" aria-label="Sign in">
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
        <CommandRoot className={role === 'superadmin' ? "p-5" : ""}>
          <CommandInput 
            placeholder={
              role === 'superadmin' 
                ? "Search routes, settings, users…"
                : role === 'admin'
                ? "Search routes, members, payments…"
                : role === 'staff'
                ? "Search members, classes, equipment…"
                : "Search workouts, classes, progress…"
            } 
          />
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
                  {r.icon && <r.icon className="mr-2 h-4 w-4" />}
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
