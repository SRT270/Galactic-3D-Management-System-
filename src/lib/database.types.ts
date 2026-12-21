export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "ADMIN" | "EMPLOYEE";
export type ThemeMode = "light" | "dark" | "system";
export type AttendanceMode = "Office" | "WFH" | "Leave";
export type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED" | "RESCINDED";
export type LeaveType = "Casual" | "Sick" | "Annual" | "Maternity" | "Paternity";
export type TaskStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH";
export type HolidayType = "National" | "Company" | "Optional";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          role: UserRole;
          theme_preference: ThemeMode;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name: string;
          role?: UserRole;
          theme_preference?: ThemeMode;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string;
          role?: UserRole;
          theme_preference?: ThemeMode;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      employees: {
        Row: {
          id: string;
          user_id: string | null;
          employee_id: string;
          first_name: string;
          last_name: string;
          email: string;
          phone: string | null;
          date_of_birth: string | null;
          department: string;
          designation: string;
          joining_date: string;
          employment_type: string;
          work_mode: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          employee_id?: string;
          first_name: string;
          last_name: string;
          email: string;
          phone?: string | null;
          date_of_birth?: string | null;
          department: string;
          designation: string;
          joining_date?: string;
          employment_type?: string;
          work_mode?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          employee_id?: string;
          first_name?: string;
          last_name?: string;
          email?: string;
          phone?: string | null;
          date_of_birth?: string | null;
          department?: string;
          designation?: string;
          joining_date?: string;
          employment_type?: string;
          work_mode?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      attendance: {
        Row: {
          id: string;
          employee_id: string;
          attendance_date: string;
          mode: AttendanceMode;
          login_time: string | null;
          logout_time: string | null;
          hours_worked: number | null;
          notes: string | null;
          daily_update_sent: boolean;
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          employee_id: string;
          attendance_date: string;
          mode: AttendanceMode;
          login_time?: string | null;
          logout_time?: string | null;
          hours_worked?: number | null;
          notes?: string | null;
          daily_update_sent?: boolean;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          employee_id?: string;
          attendance_date?: string;
          mode?: AttendanceMode;
          login_time?: string | null;
          logout_time?: string | null;
          hours_worked?: number | null;
          notes?: string | null;
          daily_update_sent?: boolean;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      leave_balances: {
        Row: {
          id: string;
          employee_id: string;
          year: number;
          casual_leave_total: number;
          casual_leave_used: number;
          sick_leave_total: number;
          sick_leave_used: number;
          annual_leave_total: number;
          annual_leave_used: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          employee_id: string;
          year?: number;
          casual_leave_total?: number;
          casual_leave_used?: number;
          sick_leave_total?: number;
          sick_leave_used?: number;
          annual_leave_total?: number;
          annual_leave_used?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          employee_id?: string;
          year?: number;
          casual_leave_total?: number;
          casual_leave_used?: number;
          sick_leave_total?: number;
          sick_leave_used?: number;
          annual_leave_total?: number;
          annual_leave_used?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      leave_requests: {
        Row: {
          id: string;
          employee_id: string;
          leave_type: LeaveType;
          start_date: string;
          end_date: string;
          days_count: number;
          reason: string;
          status: LeaveStatus;
          reviewed_by: string | null;
          reviewed_at: string | null;
          admin_notes: string | null;
          legacy_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          employee_id: string;
          leave_type: LeaveType;
          start_date: string;
          end_date: string;
          days_count: number;
          reason: string;
          status?: LeaveStatus;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          admin_notes?: string | null;
          legacy_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          employee_id?: string;
          leave_type?: LeaveType;
          start_date?: string;
          end_date?: string;
          days_count?: number;
          reason?: string;
          status?: LeaveStatus;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          admin_notes?: string | null;
          legacy_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      tasks: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          status: TaskStatus;
          priority: TaskPriority;
          department: string | null;
          due_date: string | null;
          progress_percentage: number;
          created_by: string | null;
          assignee_id: string | null;
          assignee_name: string;
          members: string | null;
          legacy_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          status?: TaskStatus;
          priority?: TaskPriority;
          department?: string | null;
          due_date?: string | null;
          progress_percentage?: number;
          created_by?: string | null;
          assignee_id?: string | null;
          assignee_name?: string;
          members?: string | null;
          legacy_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string | null;
          status?: TaskStatus;
          priority?: TaskPriority;
          department?: string | null;
          due_date?: string | null;
          progress_percentage?: number;
          created_by?: string | null;
          assignee_id?: string | null;
          assignee_name?: string;
          members?: string | null;
          legacy_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      task_assignments: {
        Row: {
          id: string;
          task_id: string;
          employee_id: string;
          assigned_at: string;
        };
        Insert: {
          id?: string;
          task_id: string;
          employee_id: string;
          assigned_at?: string;
        };
        Update: {
          id?: string;
          task_id?: string;
          employee_id?: string;
          assigned_at?: string;
        };
      };
      holidays: {
        Row: {
          id: string;
          title: string;
          holiday_date: string;
          holiday_type: HolidayType;
          description: string | null;
          year: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          holiday_date: string;
          holiday_type?: HolidayType;
          description?: string | null;
          year?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          holiday_date?: string;
          holiday_type?: HolidayType;
          description?: string | null;
          year?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      notifications: {
        Row: {
          id: string;
          recipient_id: string;
          title: string;
          message: string;
          category: string;
          link: string | null;
          is_read: boolean;
          created_at: string;
          legacy_id: string | null;
        };
        Insert: {
          id?: string;
          recipient_id: string;
          title: string;
          message: string;
          category?: string;
          link?: string | null;
          is_read?: boolean;
          created_at?: string;
          legacy_id?: string | null;
        };
        Update: {
          id?: string;
          recipient_id?: string;
          title?: string;
          message?: string;
          category?: string;
          link?: string | null;
          is_read?: boolean;
          created_at?: string;
          legacy_id?: string | null;
        };
      };
      intern_weekly_reviews: {
        Row: {
          id: string;
          intern_employee_id: string;
          mentor_employee_id: string;
          review_date: string;
          intern_data: Json;
          mentor_data: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          intern_employee_id: string;
          mentor_employee_id: string;
          review_date: string;
          intern_data: Json;
          mentor_data?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          intern_data?: Json;
          mentor_data?: Json;
          updated_at?: string;
        };
      };
      audit_logs: {
        Row: {
          id: string;
          table_name: string;
          record_id: string;
          action: string;
          old_values: Json | null;
          new_values: Json | null;
          performed_by: string | null;
          ip_address: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          table_name: string;
          record_id: string;
          action: string;
          old_values?: Json | null;
          new_values?: Json | null;
          performed_by?: string | null;
          ip_address?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          table_name?: string;
          record_id?: string;
          action?: string;
          old_values?: Json | null;
          new_values?: Json | null;
          performed_by?: string | null;
          ip_address?: string | null;
          created_at?: string;
        };
      };
    };
    Functions: {
      get_dashboard_attendance_summary: {
        Args: { p_attendance_date?: string };
        Returns: {
          department: string;
          office_count: number;
          wfh_count: number;
          leave_count: number;
        }[];
      };
    };
  };
}
