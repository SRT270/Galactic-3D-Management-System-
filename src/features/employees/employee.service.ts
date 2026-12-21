import { createClient } from "@/lib/supabase/client";
import { AuthService } from "@/features/auth/auth.service";
import { Employee, CreateEmployeeInput, UpdateEmployeeInput } from "./employee.types";

// Initial seed employees for local state / hydrated demo mode
const INITIAL_EMPLOYEES: Employee[] = [
  {
    id: "10000000-0000-0000-0000-000000000001",
    userId: "00000000-0000-0000-0000-000000000001",
    employeeId: "G3D-EMP-001",
    firstName: "Meghana",
    lastName: "Kumari",
    fullName: "Meghana Kumari",
    email: "admin@galactic-3d.com",
    phone: "+91 98450 11001",
    department: "Administration & HR",
    designation: "Head of HR & Operations",
    joiningDate: "2023-01-15",
    employmentType: "Full-Time",
    workMode: "Office",
    isActive: true,
    createdAt: "2023-01-15T00:00:00Z",
    updatedAt: "2023-01-15T00:00:00Z",
  },
  // Tech Department
  {
    id: "10000000-0000-0000-0000-000000000002",
    userId: "00000000-0000-0000-0000-000000000002",
    employeeId: "G3D-EMP-002",
    firstName: "Preethi",
    lastName: "",
    fullName: "Preethi",
    email: "preethi@galactic-3d.com",
    phone: "+91 98450 11002",
    department: "Tech Department",
    designation: "Web & Application Developer",
    joiningDate: "2023-03-01",
    employmentType: "Full-Time",
    workMode: "Office",
    isActive: true,
    createdAt: "2023-03-01T00:00:00Z",
    updatedAt: "2023-03-01T00:00:00Z",
  },
  {
    id: "10000000-0000-0000-0000-000000000003",
    userId: "00000000-0000-0000-0000-000000000003",
    employeeId: "G3D-EMP-003",
    firstName: "V S",
    lastName: "Kiran",
    fullName: "V S Kiran",
    email: "vskiran@galactic-3d.com",
    phone: "+91 98450 11003",
    department: "Tech Department",
    designation: "Application & Tools Developer",
    joiningDate: "2023-06-15",
    employmentType: "Full-Time",
    workMode: "Office",
    isActive: true,
    createdAt: "2023-06-15T00:00:00Z",
    updatedAt: "2023-06-15T00:00:00Z",
  },
  // Business Department
  {
    id: "10000000-0000-0000-0000-000000000004",
    userId: "00000000-0000-0000-0000-000000000004",
    employeeId: "G3D-EMP-004",
    firstName: "Akshay",
    lastName: "",
    fullName: "Akshay",
    email: "akshay@galactic-3d.com",
    phone: "+91 98450 11004",
    department: "Business Department",
    designation: "Business Development Lead",
    joiningDate: "2023-08-10",
    employmentType: "Full-Time",
    workMode: "Office",
    isActive: true,
    createdAt: "2023-08-10T00:00:00Z",
    updatedAt: "2023-08-10T00:00:00Z",
  },
  {
    id: "10000000-0000-0000-0000-000000000005",
    userId: "00000000-0000-0000-0000-000000000005",
    employeeId: "G3D-EMP-005",
    firstName: "Sehrish",
    lastName: "Mushtaq",
    fullName: "Sehrish Mushtaq",
    email: "sehrish.mushtaq@galactic-3d.com",
    phone: "+91 98450 11005",
    department: "Business Department",
    designation: "Business & Contract Manufacturing Lead",
    joiningDate: "2023-11-20",
    employmentType: "Full-Time",
    workMode: "Office",
    isActive: true,
    createdAt: "2023-11-20T00:00:00Z",
    updatedAt: "2023-11-20T00:00:00Z",
  },
  // Digital Team
  {
    id: "10000000-0000-0000-0000-000000000006",
    userId: "00000000-0000-0000-0000-000000000006",
    employeeId: "G3D-EMP-006",
    firstName: "Sohana",
    lastName: "",
    fullName: "Sohana",
    email: "sohana@galactic-3d.com",
    phone: "+91 98450 11006",
    department: "Digital Team",
    designation: "Social Media & Digital Lead",
    joiningDate: "2024-01-08",
    employmentType: "Full-Time",
    workMode: "Office",
    isActive: true,
    createdAt: "2024-01-08T00:00:00Z",
    updatedAt: "2024-01-08T00:00:00Z",
  },
  // Research & Development (R&D)
  {
    id: "10000000-0000-0000-0000-000000000007",
    userId: "00000000-0000-0000-0000-000000000007",
    employeeId: "G3D-EMP-007",
    firstName: "Rachana",
    lastName: "",
    fullName: "Rachana",
    email: "rachana@galactic-3d.com",
    phone: "+91 98450 11007",
    department: "Research & Development (R&D)",
    designation: "R&D Engineer",
    joiningDate: "2024-02-15",
    employmentType: "Full-Time",
    workMode: "Office",
    isActive: true,
    createdAt: "2024-02-15T00:00:00Z",
    updatedAt: "2024-02-15T00:00:00Z",
  },
  {
    id: "10000000-0000-0000-0000-000000000008",
    userId: "00000000-0000-0000-0000-000000000008",
    employeeId: "G3D-EMP-008",
    firstName: "Punith",
    lastName: "S",
    fullName: "Punith S",
    email: "punith.s@galactic-3d.com",
    phone: "+91 98450 11008",
    department: "Research & Development (R&D)",
    designation: "R&D Engineer",
    joiningDate: "2024-04-01",
    employmentType: "Full-Time",
    workMode: "Office",
    isActive: true,
    createdAt: "2024-04-01T00:00:00Z",
    updatedAt: "2024-04-01T00:00:00Z",
  },
  {
    id: "10000000-0000-0000-0000-000000000009",
    userId: "00000000-0000-0000-0000-000000000009",
    employeeId: "G3D-EMP-009",
    firstName: "Krish",
    lastName: "V",
    fullName: "Krish V",
    email: "krish.v@galactic-3d.com",
    phone: "+91 98450 11009",
    department: "Research & Development (R&D)",
    designation: "R&D Engineer",
    joiningDate: "2024-05-10",
    employmentType: "Full-Time",
    workMode: "Office",
    isActive: true,
    createdAt: "2024-05-10T00:00:00Z",
    updatedAt: "2024-05-10T00:00:00Z",
  },
  {
    id: "10000000-0000-0000-0000-000000000010",
    userId: "00000000-0000-0000-0000-000000000010",
    employeeId: "G3D-EMP-010",
    firstName: "Sneha",
    lastName: "Rokaya T",
    fullName: "Sneha Rokaya T",
    email: "sneha.rokaya@galactic-3d.com",
    phone: "+91 98450 11010",
    department: "Research & Development (R&D)",
    designation: "R&D Engineer",
    joiningDate: "2024-06-15",
    employmentType: "Full-Time",
    workMode: "Office",
    isActive: true,
    createdAt: "2024-06-15T00:00:00Z",
    updatedAt: "2024-06-15T00:00:00Z",
  },
];

export class EmployeeService {
  private static STORAGE_KEY = "g3d_employees_registry_v2";
  private static SEQUENCE_KEY = "g3d_employee_seq_counter_v2";

  private static isSupabaseConfigured(): boolean {
    return !!(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
  }

  private static getStoredEmployees(): Employee[] {
    if (!AuthService.isDemoModeEnabled()) return [];
    if (typeof window === "undefined") return INITIAL_EMPLOYEES;
    try {
      const data = localStorage.getItem(this.STORAGE_KEY);
      if (data) {
        return JSON.parse(data);
      }
    } catch {}
    this.saveStoredEmployees(INITIAL_EMPLOYEES);
    return INITIAL_EMPLOYEES;
  }

  private static saveStoredEmployees(employees: Employee[]): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(employees));
    } catch {}
  }

  /**
   * Generates next sequential employee ID (e.g. G3D-EMP-009)
   * Prevents duplicates and never reuses deactivated IDs.
   */
  public static generateNextEmployeeId(): string {
    const employees = this.getStoredEmployees();
    
    // Find highest numerical suffix currently or historically registered
    let maxSeq = 10;
    for (const emp of employees) {
      const match = emp.employeeId.match(/G3D-EMP-(\d+)/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxSeq) maxSeq = num;
      }
    }

    // Check localStorage counter if higher
    if (typeof window !== "undefined") {
      const storedSeq = localStorage.getItem(this.SEQUENCE_KEY);
      if (storedSeq) {
        const parsed = parseInt(storedSeq, 10);
        if (parsed > maxSeq) maxSeq = parsed;
      }
    }

    const nextSeq = maxSeq + 1;
    if (typeof window !== "undefined") {
      localStorage.setItem(this.SEQUENCE_KEY, nextSeq.toString());
    }

    return `G3D-EMP-${String(nextSeq).padStart(3, "0")}`;
  }

  /**
   * Fetch all employees with optional filters
   */
  public static async getEmployees(filters?: {
    search?: string;
    department?: string;
    workMode?: string;
    status?: "active" | "inactive" | "all";
  }): Promise<Employee[]> {
    if (this.isSupabaseConfigured()) {
      const supabase = createClient();
      if (!supabase) {
        throw new Error("Unable to initialize Supabase client to load employees.");
      }

      let query = supabase.from("employees").select("*");

      if (filters?.department && filters.department !== "All") {
        query = query.eq("department", filters.department);
      }
      if (filters?.workMode && filters.workMode !== "All") {
        query = query.eq("work_mode", filters.workMode);
      }
      if (filters?.status === "active") {
        query = query.eq("is_active", true);
      } else if (filters?.status === "inactive") {
        query = query.eq("is_active", false);
      }

      const { data, error } = await query;
      if (error) {
        throw new Error(`Failed to load employees: ${error.message}`);
      }

      let mapped: Employee[] = (data || []).map((d: any) => ({
        id: d.id,
        userId: d.user_id,
        employeeId: d.employee_id,
        firstName: d.first_name,
        lastName: d.last_name,
        fullName: [d.first_name, d.last_name].filter(Boolean).join(" "),
        email: d.email,
        phone: d.phone || "",
        dateOfBirth: d.date_of_birth,
        department: d.department,
        designation: d.designation,
        joiningDate: d.joining_date,
        employmentType: d.employment_type,
        workMode: d.work_mode,
        isActive: d.is_active,
        createdAt: d.created_at,
        updatedAt: d.updated_at,
      }));

      if (filters?.search?.trim()) {
        const q = filters.search.trim().toLowerCase();
        mapped = mapped.filter(
          (e) =>
            e.fullName.toLowerCase().includes(q) ||
            e.employeeId.toLowerCase().includes(q) ||
            e.email.toLowerCase().includes(q) ||
            e.designation.toLowerCase().includes(q) ||
            e.department.toLowerCase().includes(q)
        );
      }

      return mapped;
    }

    if (!AuthService.isDemoModeEnabled()) {
      throw new Error(
        "Supabase is not configured. Enable local demo mode only for development."
      );
    }

    // Demo Mode local filter
    let list = this.getStoredEmployees();

    if (filters?.department && filters.department !== "All") {
      list = list.filter((e) => e.department === filters.department);
    }

    if (filters?.workMode && filters.workMode !== "All") {
      list = list.filter((e) => e.workMode === filters.workMode);
    }

    if (filters?.status === "active") {
      list = list.filter((e) => e.isActive);
    } else if (filters?.status === "inactive") {
      list = list.filter((e) => !e.isActive);
    }

    if (filters?.search?.trim()) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (e) =>
          e.fullName.toLowerCase().includes(q) ||
          e.employeeId.toLowerCase().includes(q) ||
          e.email.toLowerCase().includes(q) ||
          e.designation.toLowerCase().includes(q) ||
          e.department.toLowerCase().includes(q)
      );
    }

    return list;
  }

  /**
   * Get single employee by ID or employeeId
   */
  public static async getEmployeeById(id: string): Promise<Employee | null> {
    if (this.isSupabaseConfigured()) {
      const supabase = createClient();
      if (!supabase) {
        throw new Error("Unable to initialize Supabase client to load employee.");
      }

      const { data, error } = await supabase
        .from("employees")
        .select("*")
        .or(`id.eq.${id},employee_id.eq.${id}`)
        .maybeSingle();
      if (error) {
        throw new Error(`Failed to load employee: ${error.message}`);
      }
      if (!data) return null;

      return {
        id: data.id,
        userId: data.user_id,
        employeeId: data.employee_id,
        firstName: data.first_name,
        lastName: data.last_name,
        fullName: `${data.first_name} ${data.last_name}`.trim(),
        email: data.email,
        phone: data.phone || "",
        dateOfBirth: data.date_of_birth,
        department: data.department,
        designation: data.designation,
        joiningDate: data.joining_date,
        employmentType: data.employment_type as Employee["employmentType"],
        workMode: data.work_mode as Employee["workMode"],
        isActive: data.is_active,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      };
    }

    if (!AuthService.isDemoModeEnabled()) return null;
    const list = this.getStoredEmployees();
    return list.find((e) => e.id === id || e.employeeId === id) || null;
  }

  /**
   * Onboard a new employee (HR / Admin only)
   */
  public static async createEmployee(input: CreateEmployeeInput): Promise<Employee> {
    if (this.isSupabaseConfigured()) {
      const response = await fetch("/api/employees/onboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      const payload = await response.json();
      if (!response.ok || !payload?.ok || !payload?.employee) {
        throw new Error(payload?.error || "Failed to onboard employee.");
      }

      const created = payload.employee as Employee;
      // Keep local cache synchronized without blocking on stale demo entries
      const employees = this.getStoredEmployees().filter(
        (e) =>
          e.employeeId !== created.employeeId &&
          e.email.toLowerCase() !== created.email.toLowerCase()
      );
      employees.unshift(created);
      this.saveStoredEmployees(employees);
      return created;
    }

    const employees = this.getStoredEmployees();

    // Check duplicate email
    if (employees.some((e) => e.email.toLowerCase() === input.email.trim().toLowerCase())) {
      throw new Error(`An employee with email "${input.email}" already exists.`);
    }

    const employeeId = this.generateNextEmployeeId();
    const newEmployee: Employee = {
      id: crypto.randomUUID ? crypto.randomUUID() : `emp-${Date.now()}`,
      employeeId,
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      fullName: [input.firstName.trim(), input.lastName.trim()].filter(Boolean).join(" "),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      department: input.department,
      designation: input.designation.trim(),
      joiningDate: input.joiningDate,
      employmentType: input.employmentType,
      workMode: input.workMode,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    employees.unshift(newEmployee);
    this.saveStoredEmployees(employees);

    return newEmployee;
  }

  private static syncLocalCacheAndSession(updated: Employee, previousEmployeeId?: string): void {
    const employees = this.getStoredEmployees();
    const idx = employees.findIndex(
      (e) =>
        e.id === updated.id ||
        e.employeeId === updated.employeeId ||
        (previousEmployeeId && e.employeeId === previousEmployeeId)
    );
    if (idx >= 0) {
      employees[idx] = updated;
    } else {
      employees.unshift(updated);
    }
    this.saveStoredEmployees(employees);

    if (typeof window !== "undefined") {
      try {
        if (previousEmployeeId && previousEmployeeId !== updated.employeeId) {
          const oldDocsKey = `g3d_employee_docs_prod_${previousEmployeeId}`;
          const newDocsKey = `g3d_employee_docs_prod_${updated.employeeId}`;
          const oldDocsRaw = localStorage.getItem(oldDocsKey);
          if (oldDocsRaw) {
            const parsedDocs = JSON.parse(oldDocsRaw);
            parsedDocs.employeeId = updated.employeeId;
            parsedDocs.email = updated.email;
            localStorage.setItem(newDocsKey, JSON.stringify(parsedDocs));
            localStorage.removeItem(oldDocsKey);
          }
        }

        const sessionRaw = localStorage.getItem("g3d_active_user");
        if (sessionRaw) {
          const session = JSON.parse(sessionRaw);
          if (
            session.employeeId === updated.employeeId ||
            (previousEmployeeId && session.employeeId === previousEmployeeId) ||
            (updated.userId && session.id === updated.userId)
          ) {
            session.employeeId = updated.employeeId;
            session.email = updated.email;
            session.fullName = updated.fullName;
            session.department = updated.department;
            session.designation = updated.designation;
            session.isActive = updated.isActive;
            localStorage.setItem("g3d_active_user", JSON.stringify(session));
          }
        }
      } catch {}
    }
  }

  /**
   * Update employee details (HR / Admin only)
   */
  public static async updateEmployee(id: string, input: UpdateEmployeeInput): Promise<Employee> {
    if (this.isSupabaseConfigured()) {
      const { employeeId: newEmployeeId, ...restInput } = input;
      const response = await fetch("/api/employees/update", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          ...restInput,
          ...(newEmployeeId !== undefined ? { newEmployeeId } : {}),
        }),
      });
      const payload = await response.json();
      if (!response.ok || !payload?.ok || !payload?.employee) {
        throw new Error(payload?.error || "Failed to update employee details.");
      }
      const updated = payload.employee as Employee;
      this.syncLocalCacheAndSession(updated, id);
      return updated;
    }

    const employees = this.getStoredEmployees();
    const index = employees.findIndex((e) => e.id === id || e.employeeId === id);

    if (index === -1) {
      throw new Error("Employee record not found.");
    }

    const existing = employees[index];

    const firstName =
      input.firstName !== undefined ? input.firstName.trim() : existing.firstName;
    const lastName =
      input.lastName !== undefined ? input.lastName.trim() : existing.lastName;
    if (!firstName || firstName.length < 2) {
      throw new Error("First name must have at least 2 characters.");
    }

    const existingEmail = existing.email.trim().toLowerCase();
    const nextEmail =
      input.email !== undefined ? input.email.trim().toLowerCase() : existingEmail;
    if (!nextEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
      throw new Error("Please enter a valid email address.");
    }

    // Skip duplicate-email validation when email is unchanged
    if (nextEmail !== existingEmail) {
      const duplicateEmployee = employees.find(
        (e) =>
          e.id !== existing.id &&
          e.employeeId !== existing.employeeId &&
          e.email.toLowerCase() === nextEmail
      );
      if (duplicateEmployee) {
        throw new Error(`An employee with email "${nextEmail}" already exists.`);
      }
    }

    const nextPhone = input.phone !== undefined ? input.phone.trim() : existing.phone;
    if (!nextPhone) {
      throw new Error("Phone number is required.");
    }

    const existingEmpCode = existing.employeeId.trim();
    const nextEmployeeId =
      input.employeeId !== undefined ? input.employeeId.trim() : existingEmpCode;
    if (!nextEmployeeId) {
      throw new Error("Employee ID is required.");
    }
    if (nextEmployeeId !== existingEmpCode) {
      const duplicateEmpId = employees.find(
        (e) => e.id !== existing.id && e.employeeId === nextEmployeeId
      );
      if (duplicateEmpId) {
        throw new Error(`Employee ID "${nextEmployeeId}" is already assigned to another employee.`);
      }
    }

    const nextDepartment = input.department ?? existing.department;
    const nextDesignation =
      input.designation !== undefined ? input.designation.trim() : existing.designation;
    if (!nextDesignation) {
      throw new Error("Designation is required.");
    }

    const newFullName = [firstName, lastName].filter(Boolean).join(" ");

    const updated: Employee = {
      ...existing,
      ...input,
      employeeId: nextEmployeeId,
      firstName,
      lastName,
      fullName: newFullName,
      email: nextEmail,
      phone: nextPhone,
      department: nextDepartment,
      designation: nextDesignation,
      updatedAt: new Date().toISOString(),
    };

    // Sync login/auth credentials first so email uniqueness errors abort before saving
    AuthService.syncEmployeeAuth({
      employeeId: updated.employeeId,
      oldEmployeeId: existing.employeeId,
      oldEmail: existing.email,
      email: updated.email,
      fullName: updated.fullName,
      department: updated.department,
      designation: updated.designation,
      isActive: updated.isActive,
    });

    if (this.isSupabaseConfigured()) {
      const supabase = createClient();
      if (supabase) {
        const { error } = await supabase
          .from("employees")
          .update({
            first_name: updated.firstName,
            last_name: updated.lastName,
            email: updated.email,
            phone: updated.phone,
            department: updated.department,
            designation: updated.designation,
            employment_type: updated.employmentType,
            work_mode: updated.workMode,
            is_active: updated.isActive,
          })
          .eq("employee_id", updated.employeeId);
        if (error) {
          console.warn("Supabase employee update note:", error.message);
        }
      }
    }

    employees[index] = updated;
    this.saveStoredEmployees(employees);

    // Propagate updates across onboarding docs, attendance records, tasks, and leaves
    if (typeof window !== "undefined") {
      try {
        // 1. Update onboarding documents email if present
        const docsKey = `g3d_employee_docs_prod_${updated.employeeId}`;
        const docsRaw = localStorage.getItem(docsKey);
        if (docsRaw) {
          const docs = JSON.parse(docsRaw);
          if (docs.email !== updated.email) {
            docs.email = updated.email;
            localStorage.setItem(docsKey, JSON.stringify(docs));
          }
        }

        // 2. Update attendance records employeeName
        const attendanceRaw = localStorage.getItem("g3d_attendance_records");
        if (attendanceRaw) {
          const attendanceList = JSON.parse(attendanceRaw);
          let changed = false;
          attendanceList.forEach((att: any) => {
            if (att.empCode === updated.employeeId || att.employeeId === updated.id) {
              att.employeeName = updated.fullName;
              if (updated.department) att.department = updated.department;
              changed = true;
            }
          });
          if (changed) {
            localStorage.setItem("g3d_attendance_records", JSON.stringify(attendanceList));
          }
        }

        // 3. Update task assignments
        const tasksRaw = localStorage.getItem("g3d_tasks_v1");
        if (tasksRaw) {
          const tasksList = JSON.parse(tasksRaw);
          let changed = false;
          tasksList.forEach((t: any) => {
            if (t.assigneeId === updated.employeeId || t.assigneeId === updated.id) {
              t.assigneeName = updated.fullName;
              changed = true;
            }
          });
          if (changed) {
            localStorage.setItem("g3d_tasks_v1", JSON.stringify(tasksList));
          }
        }

        // 4. Update leave requests
        const leavesRaw = localStorage.getItem("g3d_leave_requests");
        if (leavesRaw) {
          const leavesList = JSON.parse(leavesRaw);
          let changed = false;
          leavesList.forEach((l: any) => {
            if (l.empCode === updated.employeeId || l.employeeId === updated.id) {
              l.employeeName = updated.fullName;
              if (updated.department) l.department = updated.department;
              changed = true;
            }
          });
          if (changed) {
            localStorage.setItem("g3d_leave_requests", JSON.stringify(leavesList));
          }
        }
      } catch (e) {
        console.warn("Failed to propagate employee update:", e);
      }
    }

    return updated;
  }

  /**
   * Update own contact/personal info (available to both Employees and Admin/HR).
   * Updates the employee profile, syncs login email, and updates active session.
   */
  public static async updateOwnProfile(params: {
    employeeId: string;
    newEmployeeId?: string;
    userId?: string;
    currentEmail?: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  }): Promise<Employee> {
    const firstName = params.firstName.trim();
    const lastName = params.lastName.trim();
    const email = params.email.trim().toLowerCase();
    const phone = params.phone.trim();
    const nextEmployeeId =
      params.newEmployeeId !== undefined ? params.newEmployeeId.trim() : params.employeeId;

    if (!nextEmployeeId) {
      throw new Error("Employee ID is required.");
    }
    if (!firstName || firstName.length < 2) {
      throw new Error("First name must have at least 2 characters.");
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Please enter a valid email address.");
    }
    if (!phone) {
      throw new Error("Phone number is required.");
    }

    const fullName = [firstName, lastName].filter(Boolean).join(" ");

    if (this.isSupabaseConfigured()) {
      const response = await fetch("/api/employees/update", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId: params.employeeId,
          newEmployeeId: nextEmployeeId,
          userId: params.userId,
          firstName,
          lastName,
          email,
          phone,
          selfService: true,
        }),
      });
      const payload = await response.json();
      if (!response.ok || !payload?.ok || !payload?.employee) {
        throw new Error(payload?.error || "Failed to update profile information.");
      }
      const updated = payload.employee as Employee;
      this.syncLocalCacheAndSession(updated, params.employeeId);
      return updated;
    }

    const employees = this.getStoredEmployees();
    const target = employees.find(
      (e) =>
        e.employeeId === params.employeeId ||
        (params.currentEmail && e.email.toLowerCase() === params.currentEmail.toLowerCase())
    );

    if (target) {
      return this.updateEmployee(target.id, {
        employeeId: nextEmployeeId,
        firstName,
        lastName,
        email,
        phone,
      });
    }

    // Fallback if employee record doesn't exist locally yet
    const syncedProfile = AuthService.syncEmployeeAuth({
      employeeId: params.employeeId,
      oldEmail: params.currentEmail,
      email,
      fullName,
    });

    const newEmployee: Employee = {
      id: syncedProfile.id,
      userId: params.userId || syncedProfile.id,
      employeeId: params.employeeId,
      firstName,
      lastName,
      fullName,
      email,
      phone,
      department: syncedProfile.department,
      designation: syncedProfile.designation,
      joiningDate: new Date().toISOString().split("T")[0],
      employmentType: "Full-Time",
      workMode: "Office",
      isActive: syncedProfile.isActive,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    employees.unshift(newEmployee);
    this.saveStoredEmployees(employees);
    return newEmployee;
  }

  /**
   * Toggle employee active status (HR / Admin only)
   * Never deletes records to maintain historical attendance integrity.
   */
  public static async toggleEmployeeStatus(id: string, isActive: boolean): Promise<Employee> {
    return this.updateEmployee(id, { isActive });
  }

  /**
   * Permanently delete an employee record (HR / Admin only).
   */
  public static async deleteEmployee(id: string): Promise<Employee> {
    const employees = this.getStoredEmployees();
    const index = employees.findIndex((e) => e.id === id || e.employeeId === id);

    if (index === -1) {
      throw new Error("Employee record not found.");
    }

    const [removed] = employees.splice(index, 1);
    this.saveStoredEmployees(employees);

    AuthService.removeEmployeeAuth(removed.employeeId, removed.email);

    if (this.isSupabaseConfigured()) {
      const supabase = createClient();
      if (supabase) {
        const { error } = await supabase
          .from("employees")
          .delete()
          .eq("employee_id", removed.employeeId);
        if (error) {
          console.warn("Supabase employee delete note:", error.message);
        }
      }
    }

    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem(`g3d_employee_docs_prod_${removed.employeeId}`);
      } catch {}
    }

    return removed;
  }
}
