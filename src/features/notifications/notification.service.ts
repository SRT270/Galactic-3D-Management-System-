import { NotificationItem, NotificationCategory } from "./notification.types";

const INITIAL_NOTIFICATIONS: NotificationItem[] = [];

export class NotificationService {
  private static STORAGE_KEY = "g3d_notifications_prod";

  private static getStored(): NotificationItem[] {
    if (typeof window === "undefined") return INITIAL_NOTIFICATIONS;
    try {
      const data = localStorage.getItem(this.STORAGE_KEY);
      if (data) return JSON.parse(data);
    } catch {}
    this.saveStored(INITIAL_NOTIFICATIONS);
    return INITIAL_NOTIFICATIONS;
  }

  private static saveStored(items: NotificationItem[]): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(items));
    } catch {}
  }

  public static async getNotifications(
    recipientId?: string,
    role?: string
  ): Promise<NotificationItem[]> {
    const all = this.getStored();
    const isHr =
      role === "ADMIN / HR" ||
      role === "ADMIN" ||
      role === "HR" ||
      recipientId === "10000000-0000-0000-0000-000000000001" ||
      recipientId === "G3D-EMP-001";

    return all.filter((n) => {
      // HR/Admin exclusive alerts (e.g. new leave requests, document submissions)
      if (n.recipientId === "HR_ADMIN") {
        return isHr;
      }
      if (!recipientId) return true;
      return n.recipientId === "ALL" || n.recipientId === recipientId || !n.recipientId;
    });
  }

  public static async addNotification(input: {
    recipientId: string;
    title: string;
    message: string;
    category: NotificationCategory;
    link?: string;
  }): Promise<NotificationItem> {
    const items = this.getStored();
    const newItem: NotificationItem = {
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      recipientId: input.recipientId,
      title: input.title,
      message: input.message,
      category: input.category,
      link: input.link,
      isRead: false,
      createdAt: new Date().toISOString(),
      timeAgo: "Just now",
    };

    items.unshift(newItem);
    this.saveStored(items);
    return newItem;
  }

  public static async markAsRead(id: string): Promise<void> {
    const items = this.getStored();
    const index = items.findIndex((n) => n.id === id);
    if (index !== -1) {
      items[index].isRead = true;
      this.saveStored(items);
    }
  }

  public static async markAllAsRead(recipientId?: string, role?: string): Promise<void> {
    const items = this.getStored();
    const isHr =
      role === "ADMIN / HR" ||
      role === "ADMIN" ||
      role === "HR" ||
      recipientId === "10000000-0000-0000-0000-000000000001" ||
      recipientId === "G3D-EMP-001";

    const updated = items.map((n) => {
      const isTarget =
        !recipientId ||
        n.recipientId === "ALL" ||
        n.recipientId === recipientId ||
        (isHr && n.recipientId === "HR_ADMIN");
      if (isTarget) {
        return { ...n, isRead: true };
      }
      return n;
    });
    this.saveStored(updated);
  }

  public static async deleteNotification(id: string): Promise<void> {
    let items = this.getStored();
    items = items.filter((n) => n.id !== id);
    this.saveStored(items);
  }
}
