"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import {
  LayoutDashboard,
  CalendarCheck,
  Users,
  Clock,
  CalendarOff,
  CheckSquare,
  BarChart3,
  CalendarDays,
  Bell,
  Settings,
  LogOut,
  ShieldCheck,
  ClipboardCheck,
  ChevronRight,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  badgeColor?: string;
}

const navItems: NavItem[] = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "My Day", href: "/my-day", icon: CalendarCheck },
  { name: "Employees", href: "/employees", icon: Users },
  { name: "Attendance", href: "/attendance", icon: Clock, badge: "Live", badgeColor: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20" },
  { name: "Leave", href: "/leave", icon: CalendarOff },
  { name: "Tasks", href: "/tasks", icon: CheckSquare },
  { name: "Intern Weekly Review", href: "/intern-weekly-review", icon: ClipboardCheck },
  { name: "Reports", href: "/reports", icon: BarChart3 },
  { name: "Holidays", href: "/holidays", icon: CalendarDays },
  { name: "Notifications", href: "/notifications", icon: Bell },
  { name: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar({
  user = {
    name: "Meghana Kumari",
    id: "G3D-EMP-001",
    role: "ADMIN / HR",
    email: "admin@galactic-3d.com",
  },
  onLogoutClick,
}: {
  user?: {
    name: string;
    id: string;
    role: string;
    email: string;
  };
  onLogoutClick?: () => void;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  // Close mobile nav on route change
  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const SidebarContent = (
    <div className="flex flex-col h-full bg-card border-r border-border text-foreground transition-colors duration-200">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-border bg-card/60 backdrop-blur-sm">
        <Link href="/dashboard" className="flex items-center gap-3 group">
          <div className="relative w-36 h-9 flex items-center">
            {/* Dark mode logo */}
            <Image
              src="/images/galactic-logo-white.svg"
              alt="Galactic 3D Logo"
              width={160}
              height={45}
              className="hidden dark:block object-contain"
              priority
            />
            {/* Light mode logo */}
            <Image
              src="/images/galactic-logo.svg"
              alt="Galactic 3D Logo"
              width={160}
              height={45}
              className="block dark:hidden object-contain"
              priority
            />
          </div>
        </Link>
        <span className="hidden lg:inline-flex text-[10px] font-mono tracking-wider px-2 py-0.5 rounded bg-primary/10 text-primary font-semibold border border-primary/20">
          HRMS
        </span>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <div className="px-3 pb-2 text-[10px] font-bold tracking-widest text-muted-foreground uppercase">
          Core Platform
        </div>
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group relative flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-all duration-150",
                isActive
                  ? "bg-primary text-white font-semibold shadow-sm shadow-primary/25"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
              )}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={cn(
                    "h-4 w-4 transition-transform group-hover:scale-105",
                    isActive ? "text-white" : "text-muted-foreground group-hover:text-primary"
                  )}
                />
                <span>{item.name}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {item.badge && (
                  <span
                    className={cn(
                      "text-[9px] font-mono font-medium px-1.5 py-0.5 rounded",
                      isActive ? "bg-white/20 text-white" : item.badgeColor
                    )}
                  >
                    {item.badge}
                  </span>
                )}
                {isActive && <ChevronRight className="h-3.5 w-3.5 text-white/80" />}
              </div>
            </Link>
          );
        })}
      </div>

      {/* User Profile Card & Sign Out */}
      <div className="p-3 border-t border-border bg-muted/20">
        <div className="p-3 rounded-xl border border-border bg-card/80 shadow-sm space-y-2.5">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary border border-primary/30 flex items-center justify-center font-bold text-xs">
                {user.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)}
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-semibold text-foreground truncate">{user.name}</p>
                <p className="text-[10px] font-mono text-muted-foreground">{user.id}</p>
              </div>
            </div>
            <span
              className={cn(
                "text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border",
                user.role.includes("ADMIN")
                  ? "bg-primary/10 text-primary border-primary/30"
                  : "bg-blue-500/10 text-blue-500 border-blue-500/20"
              )}
            >
              {user.role}
            </span>
          </div>

          <button
            onClick={onLogoutClick}
            className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors border border-destructive/20 focus:outline-none"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Menu Trigger Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-14 bg-card border-b border-border z-40 px-4 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2">
          <Image
            src="/images/galactic-logo-white.svg"
            alt="Galactic 3D Logo"
            width={130}
            height={32}
            className="hidden dark:block object-contain"
          />
          <Image
            src="/images/galactic-logo.svg"
            alt="Galactic 3D Logo"
            width={130}
            height={32}
            className="block dark:hidden object-contain"
          />
        </Link>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg border border-border text-foreground hover:bg-muted"
          aria-label="Toggle Navigation"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile Drawer */}
      <div
        className={cn(
          "lg:hidden fixed top-0 bottom-0 left-0 w-72 z-50 transform transition-transform duration-200 ease-in-out",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {SidebarContent}
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 h-screen sticky top-0 shrink-0 z-30">
        {SidebarContent}
      </aside>
    </>
  );
}
