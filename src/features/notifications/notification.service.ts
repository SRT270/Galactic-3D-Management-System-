import { NotificationItem, NotificationCategory } from "./notification.types";
import { createClient } from "@/lib/supabase/client";

const INITIAL_NOTIFICATIONS: NotificationItem[] = [];

export class NotificationService {
  private static STORAGE_KEY = "g3d_notifications_prod";

  private static isSupabaseConfigured(): boolean {
    return Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
  }

  private static getSupabaseClient() {
    const supabase = createClient();
    if (!supabase) {
      throw new Error("Unable to initialize Supabase notifications.");
    }
    return supabase;
  }

  private static getStored(): NotificationItem[] {
    if (typeof window === "undefined") return INITIAL_NOTIFICATIONS;
    try {
      const data = localStorage.getItem(this.STORAGE_KEY);
      if (data) return JSON.parse(data);
    } catch (error) {
      console.error("Failed to load local notifications:", error);
    }
    return INITIAL_NOTIFICATIONS;
  }

  private static saveStored(items: NotificationItem[]): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(items));
    } catch (error) {
      console.error("Failed to save local notifications:", error);
    }
  }

  private static mapSupabaseNotification(row: any): NotificationItem {
    return {
      id: row.id,
      recipientId: row.recipient_id,
      title: row.title,
      message: row.message,
      category: row.category,
      link: row.link || undefined,
      isRead: row.is_read,
      createdAt: row.created_at,
      timeAgo: "Just now",
    };
  }

  private static async getSignedInUser() {
    const {
      data: { user },
      error,
    } = await this.getSupabaseClient().auth.getUser();
    if (error) {
      throw new Error(`Failed to identify notification recipient: ${error.message}`);
    }
    if (!user) {
      throw new Error("You must be signed in to access notifications.");
    }
    return user;
  }

  private static async migrateLegacyNotifications(
    userId: string,
    isHr: boolean
  ): Promise<void> {
    if (typeof window === "undefined") return;
    const legacy = this.getStored().filter(
      (item) =>
        item.recipientId === userId ||
        (isHr && item.recipientId === "HR_ADMIN")
    );
    if (legacy.length === 0) return;

    const { error } = await this.getSupabaseClient()
      .from("notifications")
      .upsert(
        legacy.map((item) => ({
          recipient_id: userId,
          title: item.title,
          message: item.message,
          category: item.category,
          link: item.link || null,
          is_read: item.isRead,
          created_at: item.createdAt,
          legacy_id: `${userId}:${item.id}`,
        })),
        { onConflict: "legacy_id", ignoreDuplicates: true }
      );
    if (error) {
      throw new Error(`Failed to sync saved notifications: ${error.message}`);
    }

    const migratedIds = new Set(legacy.map((item) => item.id));
    this.saveStored(this.getStored().filter((item) => !migratedIds.has(item.id)));
  }

  public static async getNotifications(
    recipientId?: string,
    role?: string
  ): Promise<NotificationItem[]> {
    if (!this.isSupabaseConfigured()) {
      const all = this.getStored();
      const isHr =
        role === "ADMIN / HR" ||
        role === "ADMIN" ||
        role === "HR" ||
        recipientId === "10000000-0000-0000-0000-000000000001" ||
        recipientId === "G3D-EMP-001";
      return all.filter((item) => {
        if (item.recipientId === "HR_ADMIN") return isHr;
        if (!recipientId) return true;
        return (
          item.recipientId === "ALL" ||
          item.recipientId === recipientId ||
          !item.recipientId
        );
      });
    }

    const supabase = this.getSupabaseClient();
    const user = await this.getSignedInUser();
    const isHr =
      role === "ADMIN / HR" || role === "ADMIN" || role === "HR";
    await this.migrateLegacyNotifications(user.id, isHr);

    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("recipient_id", user.id)
      .order("created_at", { ascending: false });
    if (error) {
      throw new Error(`Failed to load notifications: ${error.message}`);
    }
    return (data || []).map((row: any) => this.mapSupabaseNotification(row));
  }

  public static async addNotification(input: {
    recipientId: string;
    title: string;
    message: string;
    category: NotificationCategory;
    link?: string;
  }): Promise<void> {
    if (!this.isSupabaseConfigured()) {
      const items = this.getStored();
      const recipients =
        input.recipientId === "ALL"
          ? ["ALL"]
          : input.recipientId === "HR_ADMIN"
          ? ["HR_ADMIN"]
          : input.category === "SYSTEM"
          ? [input.recipientId, "HR_ADMIN"]
          : [input.recipientId];
      items.unshift(
        ...recipients.map((recipientId) => ({
          id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          recipientId,
          title: input.title,
          message: input.message,
          category: input.category,
          link: input.link,
          isRead: false,
          createdAt: new Date().toISOString(),
          timeAgo: "Just now",
        }))
      );
      this.saveStored(items);
      return;
    }

    const supabase = this.getSupabaseClient();
    await this.getSignedInUser();
    let recipientIds: string[];
    if (input.recipientId === "ALL") {
      const { data, error } = await supabase.from("profiles").select("id");
      if (error) {
        throw new Error(`Failed to find notification recipients: ${error.message}`);
      }
      recipientIds = (data || []).map((profile: { id: string }) => profile.id);
      if (recipientIds.length === 0) {
        throw new Error("No profiles are configured to receive this system-wide alert.");
      }
    } else if (input.recipientId === "HR_ADMIN" || input.category === "SYSTEM") {
      const { data, error } = await supabase
        .from("profiles")
        .select("id")
        .eq("role", "ADMIN");
      if (error) {
        throw new Error(`Failed to find HR notification recipients: ${error.message}`);
      }
      recipientIds = (data || []).map((profile: { id: string }) => profile.id);
      if (recipientIds.length === 0) {
        throw new Error("No HR/Admin profiles are configured to receive this alert.");
      }
      if (input.recipientId !== "HR_ADMIN") {
        recipientIds.push(input.recipientId);
      }
    } else {
      recipientIds = [input.recipientId];
    }

    const { error } = await supabase.from("notifications").insert(
      [...new Set(recipientIds)].map((recipientId) => ({
        recipient_id: recipientId,
        title: input.title,
        message: input.message,
        category: input.category,
        link: input.link || null,
      }))
    );
    if (error) {
      throw new Error(`Failed to send notification: ${error.message}`);
    }
  }

  public static async markAsRead(id: string): Promise<void> {
    if (!this.isSupabaseConfigured()) {
      const items = this.getStored();
      const index = items.findIndex((item) => item.id === id);
      if (index !== -1) {
        items[index].isRead = true;
        this.saveStored(items);
      }
      return;
    }

    const user = await this.getSignedInUser();
    const { error } = await this.getSupabaseClient()
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id)
      .eq("recipient_id", user.id);
    if (error) {
      throw new Error(`Failed to mark notification as read: ${error.message}`);
    }
  }

  public static async markAllAsRead(recipientId?: string, role?: string): Promise<void> {
    if (!this.isSupabaseConfigured()) {
      const isHr =
        role === "ADMIN / HR" ||
        role === "ADMIN" ||
        role === "HR" ||
        recipientId === "10000000-0000-0000-0000-000000000001" ||
        recipientId === "G3D-EMP-001";
      this.saveStored(
        this.getStored().map((item) =>
          !recipientId ||
          item.recipientId === "ALL" ||
          item.recipientId === recipientId ||
          (isHr && item.recipientId === "HR_ADMIN")
            ? { ...item, isRead: true }
            : item
        )
      );
      return;
    }

    const user = await this.getSignedInUser();
    const { error } = await this.getSupabaseClient()
      .from("notifications")
      .update({ is_read: true })
      .eq("recipient_id", user.id)
      .eq("is_read", false);
    if (error) {
      throw new Error(`Failed to mark notifications as read: ${error.message}`);
    }
  }

  public static async deleteNotification(id: string): Promise<void> {
    if (!this.isSupabaseConfigured()) {
      this.saveStored(this.getStored().filter((item) => item.id !== id));
      return;
    }

    const user = await this.getSignedInUser();
    const { error } = await this.getSupabaseClient()
      .from("notifications")
      .delete()
      .eq("id", id)
      .eq("recipient_id", user.id);
    if (error) {
      throw new Error(`Failed to delete notification: ${error.message}`);
    }
  }
}
