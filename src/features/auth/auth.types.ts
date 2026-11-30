export type UserRole = "ADMIN / HR" | "EMPLOYEE";

export interface UserProfile {
  id: string; // Auth User ID (UUID)
  employeeId: string; // e.g. G3D-EMP-001
  email: string;
  fullName: string;
  role: UserRole;
  department: string;
  designation: string;
  avatarUrl?: string;
  themePreference: "light" | "dark" | "system";
  isActive: boolean;
}

export interface AuthState {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isDemoMode: boolean;
}
