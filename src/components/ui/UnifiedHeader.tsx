"use client";

import ClientOnlySignInButton from "@/components/ui/ClientOnlySignInButton";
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
import { cn } from "@/lib/utils";
import {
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
  Layers,
  LayoutDashboard,
  LineChart,
  Menu,
  MessageSquareText,
  Search,
  Settings,
  Settings2,
  Shield,
  TrendingUp,
  UserCog,
  Users
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FEATURE_FLAGS } from "../../lib/constants";
import WhatsAppHeaderButton from "../admin/whatsapp/WhatsAppHeaderButton";
import WhatsAppSetupModal from "../admin/whatsapp/WhatsAppSetupModal";



type UserRole = 'superadmin' | 'admin' | 'staff' | 'member';

interface UnifiedHeaderProps {
  role: UserRole;
  gymId?: string;
  userId?: string;
  onMobileMenuToggle?: () => void;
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

export default function UnifiedHeader({ role, gymId, userId, onMobileMenuToggle }: UnifiedHeaderProps) {
  const { user } = useUser();
  const router = useRouter();
  const pathname = usePathname();

  // Command palette state
  const [openCmd, setOpenCmd] = useState(false);

  // WhatsApp modal state
  const [whatsappModalOpen, setWhatsappModalOpen] = useState(false);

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
          ...(FEATURE_FLAGS.enableDragDropFeatureManagement ? [
            { label: "Feature Management", href: "/superadmin/feature-management", icon: Layers }
          ] : []),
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
          { id: "n2", title: "Payment captured", desc: "₹1,699 for Scale Plan." },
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
                    className="relative hover:bg-gray-800 w-9 h-9"
                    aria-label="Notifications"
                  >
                    <Bell className="h-4 w-4 text-gray-300 hover:text-white" />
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
          // WhatsApp button will be rendered separately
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
          "sticky top-0 h-16 w-full border-b z-50",
          "bg-gray-900/95 backdrop-blur-xl border-gray-800 text-white"
        )}
      >
        <div className="mx-auto px-3 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-2 sm:gap-3">

            {/* Left: Mobile Menu Button */}
            <div className="flex items-center md:hidden z-50">
              <Button
                variant="ghost"
                size="icon"
                onClick={onMobileMenuToggle}
                className="w-10 h-10 hover:bg-gray-800 flex items-center justify-center"
                aria-label="Open navigation menu"
              >
                <Menu className="w-6 h-6 text-gray-300 hover:text-white" />
              </Button>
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
            <div className="flex items-center gap-1 sm:gap-2" suppressHydrationWarning>
              <TooltipProvider delayDuration={80}>
                {/* Mobile Search */}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="md:hidden hover:bg-gray-800 w-9 h-9"
                      onClick={() => setOpenCmd(true)}
                      aria-label="Search"
                    >
                      <Search className="h-4 w-4 text-gray-300 hover:text-white" />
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
                              className="relative hover:bg-gray-800 w-9 h-9 hidden sm:flex"
                            >
                              <action.icon className="h-4 w-4 text-gray-300 hover:text-white" />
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
                            className="relative hover:bg-gray-800 w-9 h-9 hidden sm:flex"
                          >
                            <action.icon className="h-4 w-4 text-gray-300 hover:text-white" />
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

                {/* WhatsApp button for admin users */}
                {role === 'admin' && gymId && (
                  <WhatsAppHeaderButton
                    gymId={gymId}
                    onSetupClick={() => setWhatsappModalOpen(true)}
                  />
                )}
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
                          avatarBox: "w-9 h-9",
                          userButtonPopoverCard: "bg-gray-900 border border-gray-800 rounded-xl shadow-xl",
                          userButtonPopoverActionButton: "hover:bg-gray-800 !min-h-[44px]",
                          userButtonPopoverActionButtonText: "text-gray-300",
                          userButtonPopoverActionButtonIcon: "!w-5 !h-5",
                          userButtonPopoverFooter: "hidden"
                        }
                      }}
                    />
                  </div>
                )}

                {role !== 'superadmin' && (
                  <UserButton
                    appearance={{
                      elements: {
                        avatarBox: "w-9 h-9",
                        userButtonPopoverCard: "!fixed !inset-x-4 !bottom-4 !top-auto !left-auto !right-auto !transform-none sm:!fixed sm:!inset-auto sm:!transform-none bg-gray-900 border border-gray-800 !max-w-none !w-auto sm:!w-auto rounded-xl shadow-2xl !z-[60]",
                        userButtonPopoverActionButton: "hover:bg-gray-800 !min-h-[48px]",
                        userButtonPopoverActionButtonText: "text-gray-300 !text-base",
                        userButtonPopoverActionButtonIcon: "!w-5 !h-5",
                        userButtonPopoverFooter: "hidden",
                        userPreviewMainIdentifier: "!text-base",
                        userPreviewSecondaryIdentifier: "!text-sm"
                      }
                    }}
                  />
                )}

                {role === 'superadmin' && (
                  <div className="sm:hidden">
                    <UserButton
                      appearance={{
                        elements: {
                          avatarBox: "w-9 h-9",
                          userButtonPopoverCard: "!fixed !inset-x-4 !bottom-4 !top-auto !left-auto !right-auto !transform-none bg-gray-900 border border-gray-800 !max-w-none !w-auto rounded-xl shadow-2xl !z-[60]",
                          userButtonPopoverActionButton: "hover:bg-gray-800 !min-h-[48px]",
                          userButtonPopoverActionButtonText: "text-gray-300 !text-base",
                          userButtonPopoverActionButtonIcon: "!w-5 !h-5",
                          userButtonPopoverFooter: "hidden",
                          userPreviewMainIdentifier: "!text-base",
                          userPreviewSecondaryIdentifier: "!text-sm"
                        }
                      }}
                    />
                  </div>
                )}
              </SignedIn>

              <SignedOut>
                <ClientOnlySignInButton>
                  <Button className="px-3 bg-red-600 text-white hover:bg-red-700" aria-label="Sign in">
                    Sign In
                  </Button>
                </ClientOnlySignInButton>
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

      {/* WhatsApp Setup Modal */}
      {role === 'admin' && gymId && (
        <WhatsAppSetupModal
          isOpen={whatsappModalOpen}
          onClose={() => setWhatsappModalOpen(false)}
          gymId={gymId}
        />
      )}
    </>
  );
}
