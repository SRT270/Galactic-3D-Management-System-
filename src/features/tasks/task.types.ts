export type TaskStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH";

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  department: string;
  assigneeName: string;
  assigneeId: string;
  members?: string;
  dueDate: string;
  progress: number;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
}

export interface CreateTaskInput {
  title: string;
  description: string;
  priority: TaskPriority;
  department: string;
  assigneeName: string;
  assigneeId?: string;
  members?: string;
  dueDate: string;
  status?: TaskStatus;
}
