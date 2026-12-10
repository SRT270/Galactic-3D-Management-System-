"use client";

import * as React from "react";
import {
  CheckSquare,
  Plus,
  Clock,
  AlertCircle,
  CheckCircle2,
  Kanban,
  List,
  Users,
  Calendar,
  Trash2,
  Layers,
  ChevronRight,
  Cpu,
  Compass,
  ShieldAlert,
  Flame,
  Plane,
  Briefcase,
} from "lucide-react";
import { useAuth } from "@/features/auth/auth-context";
import { DEPARTMENTS } from "@/features/employees/employee.types";
import { TaskItem, TaskStatus, TaskPriority } from "@/features/tasks/task.types";
import { TaskService } from "@/features/tasks/task.service";

export default function TasksPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = React.useState<TaskItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [taskError, setTaskError] = React.useState("");
  const [selectedDept, setSelectedDept] = React.useState<string>("All");
  const [viewMode, setViewMode] = React.useState<"kanban" | "list">("kanban");
  const [priorityFilter, setPriorityFilter] = React.useState<string>("All");
  const [showAddModal, setShowAddModal] = React.useState(false);

  // Form state
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [priority, setPriority] = React.useState<TaskPriority>("MEDIUM");
  const [department, setDepartment] = React.useState<string>(DEPARTMENTS[0]);
  const [dueDate, setDueDate] = React.useState(new Date().toISOString().split("T")[0]);
  const [assigneeName, setAssigneeName] = React.useState(user?.fullName || "");
  const [members, setMembers] = React.useState("");

  React.useEffect(() => {
    if (user) setAssigneeName(user.fullName);
  }, [user]);

  const loadTasks = async () => {
    setLoading(true);
    setTaskError("");
    try {
      const data = await TaskService.getTasks();
      setTasks(data);
    } catch (error) {
      setTaskError(error instanceof Error ? error.message : "Failed to load tasks.");
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    loadTasks();
  }, []);

  const handleStatusChange = async (id: string, newStatus: TaskStatus) => {
    try {
      const updated = await TaskService.updateTaskStatus(
        id,
        newStatus,
        user ? { id: user.id, role: user.role } : undefined
      );
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      setTaskError("");
    } catch (error) {
      setTaskError(error instanceof Error ? error.message : "Failed to update task.");
    }
  };

  const handleDeleteTask = async (id: string, taskTitle: string) => {
    if (confirm(`Are you sure you want to delete task "${taskTitle}"?`)) {
      try {
        await TaskService.deleteTask(id);
        setTasks((prev) => prev.filter((t) => t.id !== id));
        setTaskError("");
      } catch (error) {
        setTaskError(error instanceof Error ? error.message : "Failed to delete task.");
      }
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      const created = await TaskService.createTask({
        title,
        description,
        priority,
        department,
        assigneeName,
        assigneeId: user?.id,
        members,
        dueDate,
      }, user ? { id: user.id, role: user.role } : undefined);

      setTasks((prev) => [created, ...prev]);
      setShowAddModal(false);
      setTitle("");
      setDescription("");
      setMembers("");
      setTaskError("");
    } catch (error) {
      setTaskError(error instanceof Error ? error.message : "Failed to create task.");
    }
  };

  const columns: { title: string; status: TaskStatus; color: string }[] = [
    { title: "Not Started", status: "NOT_STARTED", color: "border-zinc-500/20 bg-muted/30" },
    { title: "In Progress", status: "IN_PROGRESS", color: "border-blue-500/20 bg-blue-500/5" },
    { title: "Completed", status: "COMPLETED", color: "border-emerald-500/20 bg-emerald-500/5" },
  ];

  // Helper icons per department
  const getDeptIcon = (dept: string) => {
    switch (dept) {
      case "Tech Department":
        return <Cpu className="h-4 w-4 text-emerald-500" />;
      case "Business Department":
        return <Plane className="h-4 w-4 text-blue-500" />;
      case "Digital Team":
        return <Compass className="h-4 w-4 text-amber-500" />;
      case "Research & Development (R&D)":
        return <Flame className="h-4 w-4 text-rose-500" />;
      case "Administration & HR":
        return <Briefcase className="h-4 w-4 text-purple-500" />;
      default:
        return <Layers className="h-4 w-4 text-muted-foreground" />;
    }
  };

  // Departments to display
  const activeDepartments = React.useMemo(() => {
    if (selectedDept !== "All") {
      return [selectedDept];
    }
    return DEPARTMENTS as readonly string[];
  }, [selectedDept]);

  return (
    <div className="space-y-6">
      {taskError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          {taskError}
        </div>
      )}

      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
            <CheckSquare className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-foreground">Task &amp; Sprint Management</h2>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                Departmental Kanban
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Division by departments first, followed by independent department Kanban boards.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View mode toggle */}
          <div className="flex items-center p-1 rounded-xl border border-border bg-muted/30">
            <button
              onClick={() => setViewMode("kanban")}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                viewMode === "kanban"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              <span>Kanban</span>
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                viewMode === "list"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>List</span>
            </button>
          </div>

          <button
            onClick={() => {
              if (selectedDept !== "All") setDepartment(selectedDept);
              setShowAddModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-md shadow-primary/20 transition-all"
          >
            <Plus className="h-4 w-4" />
            <span>Create Task</span>
          </button>
        </div>
      </div>

      {/* Primary Division: Department Tabs Selector */}
      <div className="space-y-2">
        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">
          Select Department Division:
        </span>
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <button
            onClick={() => setSelectedDept("All")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              selectedDept === "All"
                ? "bg-primary text-white shadow-md shadow-primary/20"
                : "border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>All Departments ({tasks.length})</span>
          </button>

          {DEPARTMENTS.map((dept) => {
            const count = tasks.filter((t) => t.department === dept).length;
            const isSelected = selectedDept === dept;

            return (
              <button
                key={dept}
                onClick={() => setSelectedDept(dept)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-all ${
                  isSelected
                    ? "border-primary bg-primary text-white shadow-md shadow-primary/20"
                    : "border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {getDeptIcon(dept)}
                <span>{dept}</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                    isSelected ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area: Grouped by Department first, then Kanban for each */}
      {loading ? (
        <div className="p-12 text-center text-xs text-muted-foreground">
          Loading departmental tasks...
        </div>
      ) : (
        <div className="space-y-8">
          {activeDepartments.map((dept) => {
            const deptTasks = tasks.filter((t) => {
              const matchDept = t.department === dept;
              if (priorityFilter === "All") return matchDept;
              return matchDept && t.priority === priorityFilter;
            });

            const completedCount = deptTasks.filter((t) => t.status === "COMPLETED").length;
            const inProgressCount = deptTasks.filter((t) => t.status === "IN_PROGRESS").length;
            const notStartedCount = deptTasks.filter((t) => t.status === "NOT_STARTED").length;

            return (
              <div
                key={dept}
                className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-5"
              >
                {/* Department Header Banner */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-border">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-muted/60 border border-border shrink-0">
                      {getDeptIcon(dept)}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                        <span>{dept}</span>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-muted text-muted-foreground">
                          {deptTasks.length} {deptTasks.length === 1 ? "task" : "tasks"}
                        </span>
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {dept === "Tech Department"
                          ? "Website maintenance and developing new applications and tools for other teams"
                          : dept === "Business Department"
                          ? "Overseas markets, Indian training and expos, and general contract manufacturing in India"
                          : dept === "Digital Team"
                          ? "Social media handling and all media-related activities"
                          : dept === "Research & Development (R&D)"
                          ? "Research & Development, Drone Engine, and On-Chip Cooling"
                          : "HR onboarding, compliance, and administration"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className="px-2 py-1 rounded bg-muted text-muted-foreground">
                      {notStartedCount} Not Started
                    </span>
                    <span className="px-2 py-1 rounded bg-blue-500/10 text-blue-500 border border-blue-500/20">
                      {inProgressCount} In Progress
                    </span>
                    <span className="px-2 py-1 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                      {completedCount} Done
                    </span>
                  </div>
                </div>

                {/* Department Kanban Board */}
                {viewMode === "kanban" ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {columns.map((col) => {
                      const colTasks = deptTasks.filter((t) => t.status === col.status);

                      return (
                        <div
                          key={col.status}
                          className={`rounded-2xl border ${col.color} p-4 space-y-3 min-h-[340px] flex flex-col`}
                        >
                          <div className="flex items-center justify-between pb-2 border-b border-border/60">
                            <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">
                              {col.title}
                            </h4>
                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-muted text-muted-foreground">
                              {colTasks.length}
                            </span>
                          </div>

                          <div className="space-y-3 flex-1 overflow-y-auto">
                            {colTasks.length === 0 ? (
                              <div className="h-28 flex items-center justify-center text-[11px] text-muted-foreground/60 italic border border-dashed border-border/60 rounded-xl">
                                No {col.title.toLowerCase()} tasks
                              </div>
                            ) : (
                              colTasks.map((task) => (
                                <div
                                  key={task.id}
                                  className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-2.5 hover:border-primary/40 transition-all group relative"
                                >
                                  {/* Priority and Due Date */}
                                  <div className="flex items-start justify-between gap-2">
                                    <span
                                      className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border uppercase ${
                                        task.priority === "HIGH"
                                          ? "bg-red-500/10 text-red-500 border-red-500/20"
                                          : task.priority === "MEDIUM"
                                          ? "bg-amber-500/10 text-amber-500 border-amber-500/20"
                                          : "bg-blue-500/10 text-blue-500 border-blue-500/20"
                                      }`}
                                    >
                                      {task.priority}
                                    </span>

                                    <div className="flex items-center gap-1.5">
                                      <span className="text-[10px] font-mono text-muted-foreground">
                                        {task.dueDate}
                                      </span>
                                      {/* Requirement: Delete Task Button */}
                                      {(user?.role === "ADMIN / HR" || task.createdBy === user?.id) && (
                                        <button
                                          onClick={() => handleDeleteTask(task.id, task.title)}
                                          className="p-1 rounded text-muted-foreground/50 hover:text-destructive hover:bg-destructive/10 transition-colors opacity-0 group-hover:opacity-100"
                                          title="Delete this task"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </button>
                                      )}
                                    </div>
                                  </div>

                                  <h5 className="text-xs font-bold text-foreground group-hover:text-primary transition-colors leading-snug">
                                    {task.title}
                                  </h5>

                                  <p className="text-[11px] text-muted-foreground line-clamp-2">
                                    {task.description}
                                  </p>

                                  {/* Progress bar */}
                                  <div className="space-y-1 pt-1">
                                    <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                                      <span>Progress</span>
                                      <span>{task.progress}%</span>
                                    </div>
                                    <div className="w-full bg-muted rounded-full h-1 overflow-hidden">
                                      <div
                                        className={`h-1 rounded-full ${
                                          task.progress === 100
                                            ? "bg-emerald-500"
                                            : task.progress > 50
                                            ? "bg-primary"
                                            : "bg-blue-500"
                                        }`}
                                        style={{ width: `${task.progress}%` }}
                                      />
                                    </div>
                                  </div>

                                  {/* Assignee, Members & Status Mover */}
                                  <div className="space-y-1.5 pt-2 border-t border-border text-[11px] text-muted-foreground">
                                    <div className="flex items-center justify-between">
                                      <span className="font-medium text-foreground truncate max-w-[130px]">
                                        {task.assigneeName}
                                      </span>
                                      <select
                                        value={task.status}
                                        onChange={(e) =>
                                          handleStatusChange(task.id, e.target.value as TaskStatus)
                                        }
                                        className="bg-muted text-[10px] font-semibold rounded px-1.5 py-0.5 border border-border focus:outline-none cursor-pointer"
                                      >
                                        <option value="NOT_STARTED">Not Started</option>
                                        <option value="IN_PROGRESS">In Progress</option>
                                        <option value="COMPLETED">Completed</option>
                                      </select>
                                    </div>
                                    {task.members && (
                                      <p className="text-[10px] text-muted-foreground truncate">
                                        <span className="font-semibold">Members:</span> {task.members}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* List View for this Department */
                  <div className="rounded-2xl border border-border overflow-hidden">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-border bg-muted/40 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                          <th className="py-2.5 px-4">Task Title</th>
                          <th className="py-2.5 px-4">Priority</th>
                          <th className="py-2.5 px-4">Due Date</th>
                          <th className="py-2.5 px-4">Assignee</th>
                          <th className="py-2.5 px-4">Progress</th>
                          <th className="py-2.5 px-4">Status</th>
                          <th className="py-2.5 px-4 text-right">Delete</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {deptTasks.map((t) => (
                          <tr key={t.id} className="hover:bg-muted/30 transition-colors">
                            <td className="py-3 px-4">
                              <p className="font-semibold text-foreground">{t.title}</p>
                              <p className="text-[11px] text-muted-foreground truncate max-w-sm">
                                {t.description}
                              </p>
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                                  t.priority === "HIGH"
                                    ? "bg-red-500/10 text-red-500 border-red-500/20"
                                    : t.priority === "MEDIUM"
                                    ? "bg-amber-500/10 text-amber-500 border-amber-500/20"
                                    : "bg-blue-500/10 text-blue-500 border-blue-500/20"
                                }`}
                              >
                                {t.priority}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-mono text-muted-foreground">{t.dueDate}</td>
                            <td className="py-3 px-4 font-medium text-foreground">
                              <span>{t.assigneeName}</span>
                              {t.members && (
                                <p className="text-[10px] text-muted-foreground">Members: {t.members}</p>
                              )}
                            </td>
                            <td className="py-3 px-4 font-mono">{t.progress}%</td>
                            <td className="py-3 px-4">
                              <select
                                value={t.status}
                                onChange={(e) =>
                                  handleStatusChange(t.id, e.target.value as TaskStatus)
                                }
                                className="bg-card text-foreground border border-border rounded px-2 py-1 text-xs font-semibold focus:outline-none"
                              >
                                <option value="NOT_STARTED">Not Started</option>
                                <option value="IN_PROGRESS">In Progress</option>
                                <option value="COMPLETED">Completed</option>
                              </select>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                onClick={() => handleDeleteTask(t.id, t.title)}
                                className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                                title="Delete task"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create Task Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl relative space-y-5 my-8">
            <div className="flex items-center gap-3 border-b border-border pb-4">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
                <CheckSquare className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-foreground">Create Engineering Task</h3>
                <p className="text-xs text-muted-foreground">Assign additive task deliverable</p>
              </div>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-foreground">Department *</label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 font-medium"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Task Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High Priority</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">Due Date</label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">Assignee Name *</label>
                  <input
                    type="text"
                    required
                    value={assigneeName}
                    onChange={(e) => setAssigneeName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">Members Name(s)</label>
                  <input
                    type="text"
                    value={members}
                    onChange={(e) => setMembers(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-border text-muted-foreground hover:bg-muted font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-primary text-white font-bold hover:bg-primary-hover shadow-md shadow-primary/20 transition-all"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
