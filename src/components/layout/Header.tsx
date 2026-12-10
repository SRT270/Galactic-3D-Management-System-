"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Calendar, Sparkles } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu } from "./UserMenu";
import { NotificationService } from "@/features/notifications/notification.service";

const routeTitles: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": { title: "Executive Dashboard", subtitle: "Industrial Operations & Workforce Overview" },
  "/my-day": { title: "My Day", subtitle: "Personal Workspace & Daily Task Log" },
  "/profile": { title: "Personal Profile", subtitle: "Employee Dossier & Statutory Documentation" },
  "/employees": { title: "Employee Directory", subtitle: "Workforce Roster & Profile Management" },
  "/attendance": { title: "Attendance Register", subtitle: "Daily & Monthly Attendance Logs" },
  "/leave": { title: "Leave Management", subtitle: "Requests, Approvals & Balance Tracking" },
  "/tasks": { title: "Task Management", subtitle: "Departmental Deliverables & Team Kanban" },
  "/reports": { title: "HR Analytics & Reports", subtitle: "Workforce Metrics & CSV Data Exports" },
  "/holidays": { title: "Holiday Calendar", subtitle: "Company Calendar & National Holidays" },
  "/notifications": { title: "Notification Center", subtitle: "System Updates, Approvals & Activity" },
  "/settings": { title: "System Settings", subtitle: "User Profile & Enterprise Configuration" },
};

export function Header({
  user,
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
  const currentRoute = routeTitles[pathname] || {
    title: "Galactic 3D HRMS",
    subtitle: "Enterprise Workforce Platform",
  };

  const [currentDate, setCurrentDate] = React.useState<string>("");
  const [unreadNotifications, setUnreadNotifications] = React.useState(0);
  const userId = user?.id;
  const userRole = user?.role;

  React.useEffect(() => {
    const now = new Date();
    setCurrentDate(
      now.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    );
  }, []);

  React.useEffect(() => {
    let isCurrent = true;
    const loadUnreadCount = async () => {
      if (!userId) {
        setUnreadNotifications(0);
        return;
      }

      try {
        const notifications = await NotificationService.getNotifications(userId, userRole);
        if (isCurrent) {
          setUnreadNotifications(notifications.filter((item) => !item.isRead).length);
        }
      } catch (error) {
        console.error("Failed to load unread notification count:", error);
      }
    };

    void loadUnreadCount();
    const intervalId = window.setInterval(() => void loadUnreadCount(), 30_000);
    return () => {
      isCurrent = false;
      window.clearInterval(intervalId);
    };
  }, [userId, userRole]);

  return (
    <header className="h-16 px-4 lg:px-8 border-b border-border/60 bg-card/75 backdrop-blur-xl sticky top-0 z-20 flex items-center justify-between transition-colors">
      {/* Route Title & Subtitle */}
      <div>
        <h1 className="text-base sm:text-lg font-bold text-foreground tracking-tight flex items-center gap-2">
          {currentRoute.title}
        </h1>
        <p className="hidden sm:block text-[11px] text-muted-foreground font-medium">
          {currentRoute.subtitle}
        </p>
      </div>

      {/* Right Controls: Date, Notifications, Theme, UserMenu */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Date Display */}
        <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card/50 text-[11px] font-mono text-muted-foreground">
          <Calendar className="h-3.5 w-3.5 text-primary" />
          <span>{currentDate || "Loading date..."}</span>
        </div>

        {/* Notifications Shortcut */}
        <Link
          href="/notifications"
          className="relative w-9 h-9 rounded-lg border border-border bg-card hover:bg-muted/60 text-foreground flex items-center justify-center transition-colors focus:outline-none"
          title={
            unreadNotifications > 0
              ? `${unreadNotifications} unread notifications`
              : "Notifications"
          }
          aria-label={
            unreadNotifications > 0
              ? `${unreadNotifications} unread notifications`
              : "Notifications"
          }
        >
          <Bell className="h-4 w-4 text-muted-foreground hover:text-foreground" />
          {unreadNotifications > 0 && (
            <span className="absolute -top-1 -right-1 min-w-4 h-4 rounded-full bg-primary px-1 text-[9px] font-bold text-white ring-2 ring-card flex items-center justify-center">
              {unreadNotifications > 99 ? "99+" : unreadNotifications}
            </span>
          )}
        </Link>

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* User Profile Dropdown */}
        <UserMenu user={user} onLogoutClick={onLogoutClick} />
      </div>
    </header>
  );
}
