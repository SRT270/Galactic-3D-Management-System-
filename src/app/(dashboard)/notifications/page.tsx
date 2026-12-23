"use client";

import * as React from "react";
import {
  Bell,
  CheckCheck,
  Clock,
  CalendarOff,
  CheckSquare,
  UserPlus,
  Info,
  Trash2,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/features/auth/auth-context";
import { NotificationItem, NotificationCategory } from "@/features/notifications/notification.types";
import { NotificationService } from "@/features/notifications/notification.service";
import { formatNotificationTime } from "@/features/notifications/notification-time";

export default function NotificationsPage() {
  const { user } = useAuth();
  const [notifications, setNotifications] = React.useState<NotificationItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("All");

  const loadNotifications = React.useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setLoadError("");
    try {
      const data = await NotificationService.getNotifications(user?.id || user?.employeeId, user?.role);
      setNotifications(data);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Failed to load notifications."
      );
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [user]);

  React.useEffect(() => {
    void loadNotifications();
    const intervalId = window.setInterval(() => {
      void loadNotifications(false);
    }, 30_000);
    return () => window.clearInterval(intervalId);
  }, [loadNotifications]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkAllRead = async () => {
    try {
      await NotificationService.markAllAsRead(user?.id || user?.employeeId, user?.role);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Failed to update notifications.");
    }
  };

  const toggleRead = async (id: string, current: boolean) => {
    if (!current) {
      try {
        await NotificationService.markAsRead(id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
        );
      } catch (error) {
        setLoadError(error instanceof Error ? error.message : "Failed to update notification.");
      }
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await NotificationService.deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Failed to delete notification.");
    }
  };

  const filtered = React.useMemo(() => {
    if (categoryFilter === "All") return notifications;
    if (categoryFilter === "UNREAD") return notifications.filter((n) => !n.isRead);
    return notifications.filter((n) => n.category === categoryFilter);
  }, [notifications, categoryFilter]);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "LEAVE":
        return <CalendarOff className="h-4 w-4 text-amber-500" />;
      case "TASK":
        return <CheckSquare className="h-4 w-4 text-blue-500" />;
      case "ATTENDANCE":
        return <Clock className="h-4 w-4 text-emerald-500" />;
      case "ONBOARDING":
        return <UserPlus className="h-4 w-4 text-primary" />;
      default:
        return <Info className="h-4 w-4 text-muted-foreground" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center relative">
            <Bell className="h-6 w-6" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center shadow">
                {unreadCount}
              </span>
            )}
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">Notifications &amp; Activity</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Live updates on HR attendance judgments, leave approvals, task assignments, and notices.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadNotifications()}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground shadow-sm transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4${loading ? " animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground shadow-sm transition-colors"
            >
              <CheckCheck className="h-4 w-4 text-primary" />
              <span>Mark All as Read</span>
            </button>
          )}
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          {loadError}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-2 text-xs">
        {["All", "UNREAD", "ATTENDANCE", "LEAVE", "TASK", "ONBOARDING", "SYSTEM"].map((tab) => (
          <button
            key={tab}
            onClick={() => setCategoryFilter(tab)}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              categoryFilter === tab
                ? "bg-primary text-white font-semibold"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            {tab === "All" ? "All Activity" : tab === "UNREAD" ? `Unread (${unreadCount})` : tab}
          </button>
        ))}
      </div>

      {/* Notification List */}
      <div className="space-y-3">
        {loading ? (
          <div className="p-12 text-center text-xs text-muted-foreground">
            Loading notifications...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-12 text-center text-xs text-muted-foreground">
            No notifications found in this view.
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className={`p-4 rounded-2xl border transition-all flex items-start justify-between gap-4 ${
                !item.isRead
                  ? "border-primary/30 bg-primary/[0.03] shadow-sm"
                  : "border-border bg-card"
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className="mt-0.5 p-2 rounded-xl bg-muted/60 border border-border shrink-0">
                  {getCategoryIcon(item.category)}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border/60">
                      {item.category}
                    </span>
                    {!item.isRead && (
                      <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                    )}
                    <h4 className="text-xs font-bold text-foreground">{item.title}</h4>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed">{item.message}</p>

                  <div className="flex items-center gap-3 pt-1">
                    <span className="text-[10px] text-muted-foreground font-mono">
                      {formatNotificationTime(item.createdAt)}
                    </span>
                    {item.link && (
                      <Link
                        href={item.link}
                        className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1"
                      >
                        <span>View details</span>
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {!item.isRead && (
                  <button
                    onClick={() => toggleRead(item.id, item.isRead)}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                    title="Mark as read"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  onClick={() => handleDelete(item.id)}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  title="Delete notification"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
