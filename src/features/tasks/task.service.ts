import { TaskItem, TaskStatus, TaskPriority, CreateTaskInput } from "./task.types";
import { NotificationService } from "@/features/notifications/notification.service";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/database.types";

const INITIAL_TASKS: TaskItem[] = [];
type SupabaseClient = NonNullable<ReturnType<typeof createClient>>;
type TaskRow = Database["public"]["Tables"]["tasks"]["Row"];

export class TaskService {
  private static STORAGE_KEY = "g3d_tasks_prod";

  private static isSupabaseConfigured(): boolean {
    return Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
  }

  private static getSupabaseClient(): SupabaseClient {
    const supabase = createClient();
    if (!supabase) {
      throw new Error("Unable to initialize Supabase task storage.");
    }
    return supabase;
  }

  private static async getSignedInUser(supabase: SupabaseClient) {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error) {
      throw new Error(`Failed to identify signed-in user for tasks: ${error.message}`);
    }
    if (!user) {
      throw new Error("You must be signed in to access shared tasks.");
    }
    return user;
  }

  private static mapSupabaseTask(row: TaskRow): TaskItem {
    return {
      id: row.id,
      title: row.title,
      description: row.description || "",
      status: row.status,
      priority: row.priority,
      department: row.department || "",
      assigneeName: row.assignee_name || "",
      assigneeId: row.assignee_id || "",
      members: row.members || "",
      dueDate: row.due_date || "",
      progress: row.progress_percentage,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      createdBy: row.created_by || undefined,
    };
  }

  private static async migrateLegacyTasks(
    supabase: SupabaseClient,
    userId: string
  ): Promise<void> {
    if (typeof window === "undefined") return;
    const legacyTasks = this.getStored().filter((task) => !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(task.id));
    if (legacyTasks.length === 0) return;

    const { error } = await supabase.from("tasks").upsert(
      legacyTasks.map((task) => ({
        title: task.title,
        description: task.description,
        status: task.status,
        priority: task.priority,
        department: task.department,
        due_date: task.dueDate || null,
        progress_percentage: task.progress,
        created_by: userId,
        assignee_id: null,
        assignee_name: task.assigneeName,
        members: task.members || null,
        created_at: task.createdAt || new Date().toISOString(),
        updated_at: task.updatedAt || new Date().toISOString(),
        legacy_id: task.id,
      })),
      { onConflict: "legacy_id", ignoreDuplicates: true }
    );
    if (error) {
      throw new Error(`Failed to sync saved tasks to the shared task board: ${error.message}`);
    }

    const migratedIds = new Set(legacyTasks.map((task) => task.id));
    this.saveStored(this.getStored().filter((task) => !migratedIds.has(task.id)));
  }

  private static notify(
    input: Parameters<typeof NotificationService.addNotification>[0]
  ): void {
    void NotificationService.addNotification(input).catch((error) => {
      console.error("Failed to send task notification:", error);
    });
  }

  private static getStored(): TaskItem[] {
    if (typeof window === "undefined") return INITIAL_TASKS;
    try {
      const data = localStorage.getItem(this.STORAGE_KEY);
      if (data) return JSON.parse(data);
    } catch {}
    this.saveStored(INITIAL_TASKS);
    return INITIAL_TASKS;
  }

  private static saveStored(data: TaskItem[]): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch {}
  }

  public static async getTasks(department?: string): Promise<TaskItem[]> {
    if (this.isSupabaseConfigured()) {
      const supabase = this.getSupabaseClient();
      const user = await this.getSignedInUser(supabase);
      await this.migrateLegacyTasks(supabase, user.id);

      let query = supabase
        .from("tasks")
        .select("*")
        .order("created_at", { ascending: false });
      if (department && department !== "All") {
        query = query.eq("department", department);
      }

      const { data, error } = await query;
      if (error) {
        throw new Error(`Failed to load shared tasks: ${error.message}`);
      }
      return (data || []).map((row: TaskRow) => this.mapSupabaseTask(row));
    }

    const list = this.getStored();
    if (department && department !== "All") {
      return list.filter((t) => t.department === department);
    }
    return list;
  }

  public static async createTask(
    input: CreateTaskInput,
    actor?: { id: string; role: string }
  ): Promise<TaskItem> {
    let newTask: TaskItem;
    if (this.isSupabaseConfigured()) {
      const supabase = this.getSupabaseClient();
      const user = await this.getSignedInUser(supabase);
      const status = input.status || "NOT_STARTED";
      const { data, error } = await supabase
        .from("tasks")
        .insert({
          title: input.title,
          description: input.description,
          status,
          priority: input.priority,
          department: input.department,
          due_date: input.dueDate || null,
          progress_percentage:
            status === "COMPLETED" ? 100 : status === "IN_PROGRESS" ? 50 : 0,
          created_by: user.id,
          assignee_id: input.assigneeId || null,
          assignee_name: input.assigneeName,
          members: input.members?.trim() || null,
        })
        .select("*")
        .single();
      if (error || !data) {
        throw new Error(`Failed to create shared task: ${error?.message || "No task returned."}`);
      }
      newTask = this.mapSupabaseTask(data);
    } else {
      const list = this.getStored();
      newTask = {
        id: `task-${Date.now()}`,
        title: input.title,
        description: input.description,
        status: input.status || "NOT_STARTED",
        priority: input.priority,
        department: input.department,
        assigneeName: input.assigneeName,
        assigneeId: input.assigneeId || "",
        members: input.members?.trim() || "",
        dueDate: input.dueDate,
        progress: input.status === "COMPLETED" ? 100 : input.status === "IN_PROGRESS" ? 50 : 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: actor?.id,
      };
      list.unshift(newTask);
      this.saveStored(list);
    }

    if (actor?.role === "EMPLOYEE" && !this.isSupabaseConfigured()) {
      this.notify({
        recipientId: "HR_ADMIN",
        title: "New Task Created",
        message: `${newTask.assigneeName} created "${newTask.title}" in ${newTask.department}.`,
        category: "TASK",
        link: "/tasks",
      });
    }

    if (newTask.assigneeId && newTask.assigneeId !== actor?.id) {
      this.notify({
        recipientId: newTask.assigneeId,
        title: "New Task Assigned",
        message: `You have been assigned "${newTask.title}" in ${newTask.department}.`,
        category: "TASK",
        link: "/tasks",
      });
    }

    return newTask;
  }

  public static async updateTaskStatus(
    id: string,
    newStatus: TaskStatus,
    actor?: { id: string; role: string }
  ): Promise<TaskItem> {
    let updatedTask: TaskItem;
    if (this.isSupabaseConfigured()) {
      const supabase = this.getSupabaseClient();
      await this.getSignedInUser(supabase);
      const { data, error } = await supabase
        .from("tasks")
        .update({
          status: newStatus,
          progress_percentage:
            newStatus === "COMPLETED" ? 100 : newStatus === "NOT_STARTED" ? 0 : 50,
        })
        .eq("id", id)
        .select("*")
        .single();
      if (error || !data) {
        throw new Error(`Failed to update shared task: ${error?.message || "Task not found."}`);
      }
      updatedTask = this.mapSupabaseTask(data);
    } else {
      const list = this.getStored();
      const index = list.findIndex((t) => t.id === id);
      if (index === -1) throw new Error("Task not found.");

      list[index] = {
        ...list[index],
        status: newStatus,
        progress: newStatus === "COMPLETED" ? 100 : newStatus === "NOT_STARTED" ? 0 : 50,
        updatedAt: new Date().toISOString(),
      };
      this.saveStored(list);
      updatedTask = list[index];
    }

    if (actor?.role === "EMPLOYEE" && !this.isSupabaseConfigured()) {
      this.notify({
        recipientId: "HR_ADMIN",
        title: "Task Status Updated",
        message: `${updatedTask.assigneeName} changed "${updatedTask.title}" to ${newStatus.replace("_", " ")}.`,
        category: "TASK",
        link: "/tasks",
      });
    }
    return updatedTask;
  }

  /**
   * Delete a task from the system
   */
  public static async deleteTask(id: string): Promise<void> {
    if (this.isSupabaseConfigured()) {
      const { data, error } = await this.getSupabaseClient()
        .from("tasks")
        .delete()
        .eq("id", id)
        .select("id")
        .single();
      if (error || !data) {
        throw new Error(`Failed to delete shared task: ${error?.message || "Task not found."}`);
      }
      return;
    }

    const list = this.getStored();
    const updated = list.filter((t) => t.id !== id);
    this.saveStored(updated);
  }
}
