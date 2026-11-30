export type NotificationCategory =
  | "LEAVE"
  | "ATTENDANCE"
  | "TASK"
  | "ONBOARDING"
  | "SYSTEM";

export interface NotificationItem {
  id: string;
  recipientId: string; // employee uuid, empCode, or "ALL"
  title: string;
  message: string;
  category: NotificationCategory;
  link?: string;
  isRead: boolean;
  createdAt: string;
  timeAgo?: string;
}
