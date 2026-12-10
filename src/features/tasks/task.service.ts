import { TaskItem, TaskStatus, TaskPriority, CreateTaskInput } from "./task.types";
import { NotificationService } from "@/features/notifications/notification.service";

const INITIAL_TASKS: TaskItem[] = [];

export class TaskService {
  private static STORAGE_KEY = "g3d_tasks_prod";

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
    const list = this.getStored();
    const newTask: TaskItem = {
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
    };

    list.unshift(newTask);
    this.saveStored(list);

    if (actor?.role === "EMPLOYEE") {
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
    if (actor?.role === "EMPLOYEE") {
      this.notify({
        recipientId: "HR_ADMIN",
        title: "Task Status Updated",
        message: `${list[index].assigneeName} changed "${list[index].title}" to ${newStatus.replace("_", " ")}.`,
        category: "TASK",
        link: "/tasks",
      });
    }
    return list[index];
  }

  /**
   * Delete a task from the system
   */
  public static async deleteTask(id: string): Promise<void> {
    const list = this.getStored();
    const updated = list.filter((t) => t.id !== id);
    this.saveStored(updated);
  }
}
