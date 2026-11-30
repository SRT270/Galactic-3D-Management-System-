import { createClient } from "@/lib/supabase/client";
import { UserProfile, UserRole } from "./auth.types";

export const DEMO_USERS: Record<string, UserProfile & { passwordHash: string }> = {
  "admin@galactic-3d.com": {
    id: "00000000-0000-0000-0000-000000000001",
    employeeId: "G3D-EMP-001",
    email: "admin@galactic-3d.com",
    fullName: "Meghana Kumari",
    role: "ADMIN / HR",
    department: "Administration & HR",
    designation: "Head of HR & Operations",
    themePreference: "dark",
    isActive: true,
    passwordHash: "Galactic3D@2026",
  },
  "preethi@galactic-3d.com": {
    id: "00000000-0000-0000-0000-000000000002",
    employeeId: "G3D-EMP-002",
    email: "preethi@galactic-3d.com",
    fullName: "Preethi",
    role: "EMPLOYEE",
    department: "Tech Department",
    designation: "Web & Application Developer",
    themePreference: "system",
    isActive: true,
    passwordHash: "Galactic@3D",
  },
  "vskiran@galactic-3d.com": {
    id: "00000000-0000-0000-0000-000000000003",
    employeeId: "G3D-EMP-003",
    email: "vskiran@galactic-3d.com",
    fullName: "V S Kiran",
    role: "EMPLOYEE",
    department: "Tech Department",
    designation: "Application & Tools Developer",
    themePreference: "light",
    isActive: true,
    passwordHash: "Galactic@3D",
  },
  "akshay@galactic-3d.com": {
    id: "00000000-0000-0000-0000-000000000004",
    employeeId: "G3D-EMP-004",
    email: "akshay@galactic-3d.com",
    fullName: "Akshay",
    role: "EMPLOYEE",
    department: "Business Department",
    designation: "Business Development Lead",
    themePreference: "system",
    isActive: true,
    passwordHash: "Galactic@3D",
  },
  "sehrish.mushtaq@galactic-3d.com": {
    id: "00000000-0000-0000-0000-000000000005",
    employeeId: "G3D-EMP-005",
    email: "sehrish.mushtaq@galactic-3d.com",
    fullName: "Sehrish Mushtaq",
    role: "EMPLOYEE",
    department: "Business Department",
    designation: "Business & Contract Manufacturing Lead",
    themePreference: "system",
    isActive: true,
    passwordHash: "Galactic@3D",
  },
  "sohana@galactic-3d.com": {
    id: "00000000-0000-0000-0000-000000000006",
    employeeId: "G3D-EMP-006",
    email: "sohana@galactic-3d.com",
    fullName: "Sohana",
    role: "EMPLOYEE",
    department: "Digital Team",
    designation: "Social Media & Digital Lead",
    themePreference: "system",
    isActive: true,
    passwordHash: "Galactic@3D",
  },
  "rachana@galactic-3d.com": {
    id: "00000000-0000-0000-0000-000000000007",
    employeeId: "G3D-EMP-007",
    email: "rachana@galactic-3d.com",
    fullName: "Rachana",
    role: "EMPLOYEE",
    department: "Research & Development (R&D)",
    designation: "R&D Engineer",
    themePreference: "system",
    isActive: true,
    passwordHash: "Galactic@3D",
  },
  "punith.s@galactic-3d.com": {
    id: "00000000-0000-0000-0000-000000000008",
    employeeId: "G3D-EMP-008",
    email: "punith.s@galactic-3d.com",
    fullName: "Punith S",
    role: "EMPLOYEE",
    department: "Research & Development (R&D)",
    designation: "R&D Engineer",
    themePreference: "system",
    isActive: true,
    passwordHash: "Galactic@3D",
  },
  "krish.v@galactic-3d.com": {
    id: "00000000-0000-0000-0000-000000000009",
    employeeId: "G3D-EMP-009",
    email: "krish.v@galactic-3d.com",
    fullName: "Krish V",
    role: "EMPLOYEE",
    department: "Research & Development (R&D)",
    designation: "R&D Engineer",
    themePreference: "system",
    isActive: true,
    passwordHash: "Galactic@3D",
  },
  "sneha.rokaya@galactic-3d.com": {
    id: "00000000-0000-0000-0000-000000000010",
    employeeId: "G3D-EMP-010",
    email: "sneha.rokaya@galactic-3d.com",
    fullName: "Sneha Rokaya T",
    role: "EMPLOYEE",
    department: "Research & Development (R&D)",
    designation: "R&D Engineer",
    themePreference: "system",
    isActive: true,
    passwordHash: "Galactic@3D",
  },
};

export class AuthService {
  private static STORAGE_KEY = "g3d_active_user";
  private static REGISTERED_USERS_KEY = "g3d_registered_users";

  static isSupabaseConfigured(): boolean {
    return !!(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
  }

  static async signIn(email: string, password: string): Promise<UserProfile> {
    const trimmedEmail = email.trim().toLowerCase();
    this.loadRegisteredUsers();

    // 1. If Supabase is configured, authenticate via Supabase Auth
    if (this.isSupabaseConfigured()) {
      const supabase = createClient();
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (error) {
          throw new Error(error.message);
        }

        if (data.user) {
          // Fetch profile from profiles table
          const { data: profile } = await supabase
            .from("profiles")
            .select("*, employees(*)")
            .eq("id", data.user.id)
            .single();

          const rawRole = String(profile?.role || "").toUpperCase();
          const isAdminRole =
            rawRole === "ADMIN" ||
            rawRole === "ADMIN / HR" ||
            rawRole === "HR" ||
            trimmedEmail === "admin@galactic-3d.com" ||
            profile?.employees?.[0]?.department === "Administration & HR";

          const userProfile: UserProfile = {
            id: data.user.id,
            employeeId: profile?.employees?.[0]?.employee_id || "G3D-EMP-001",
            email: data.user.email || trimmedEmail,
            fullName: profile?.full_name || "Galactic 3D User",
            role: (isAdminRole ? "ADMIN / HR" : "EMPLOYEE") as UserRole,
            department: profile?.employees?.[0]?.department || (isAdminRole ? "Administration & HR" : "Engineering"),
            designation: profile?.employees?.[0]?.designation || (isAdminRole ? "Head of HR & Additive Operations" : "Specialist"),
            themePreference: profile?.theme_preference || "system",
            isActive: true,
          };

          this.saveLocalSession(userProfile);
          return userProfile;
        }
      }
    }

    // 2. Demo Mode Authentication (Section 14 requirement)
    let demoUser = DEMO_USERS[trimmedEmail];

    // Fallback: Check if employee was registered in localStorage employee registry
    if (!demoUser && typeof window !== "undefined") {
      try {
        const storedRegistry = localStorage.getItem("g3d_employees_registry_v2");
        if (storedRegistry) {
          const list = JSON.parse(storedRegistry);
          const found = list.find((e: any) => e.email?.toLowerCase() === trimmedEmail);
          if (found) {
            demoUser = {
              id: found.id || `user-${Date.now()}`,
              employeeId: found.employeeId,
              email: found.email,
              fullName: found.fullName,
              role: (found.role || "EMPLOYEE") as UserRole,
              department: found.department,
              designation: found.designation,
              themePreference: "system",
              isActive: found.isActive !== false,
              passwordHash: "Galactic@3D",
            };
            DEMO_USERS[trimmedEmail] = demoUser;
          }
        }
      } catch {}
    }

    if (!demoUser || (demoUser.passwordHash !== password && (demoUser.passwordHash !== "Galactic@3D" || password !== "Galactic@3D"))) {
      throw new Error("Invalid corporate credentials. Please verify your email and password.");
    }

    if (!demoUser.isActive) {
      throw new Error("This employee account has been deactivated. Contact HR Administration.");
    }

    const { passwordHash, ...profile } = demoUser;
    this.saveLocalSession(profile);
    return profile;
  }

  static async signOut(): Promise<void> {
    if (this.isSupabaseConfigured()) {
      const supabase = createClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
    }
    this.clearLocalSession();
  }

  static async resetPassword(email: string): Promise<void> {
    const trimmedEmail = email.trim().toLowerCase();
    if (this.isSupabaseConfigured()) {
      const supabase = createClient();
      if (supabase) {
        const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw new Error(error.message);
        return;
      }
    }

    // Demo Mode validation
    if (!DEMO_USERS[trimmedEmail]) {
      // Don't leak user existence in production, but validate email format
      if (!trimmedEmail.includes("@galactic-3d.com")) {
        throw new Error("Please enter an authorized @galactic-3d.com email address.");
      }
    }
  }

  static async updatePassword(newPassword: string): Promise<void> {
    if (this.isSupabaseConfigured()) {
      const supabase = createClient();
      if (supabase) {
        const { error } = await supabase.auth.updateUser({
          password: newPassword,
        });
        if (error) throw new Error(error.message);
        return;
      }
    }
  }

  static registerEmployee(params: {
    email: string;
    fullName: string;
    employeeId: string;
    department: string;
    designation: string;
    role?: UserRole;
  }): UserProfile {
    const email = params.email.trim().toLowerCase();
    const DEFAULT_PASSWORD = "Galactic@3D";

    // Check if already registered
    if (DEMO_USERS[email]) {
      throw new Error(`An account with email "${email}" already exists.`);
    }

    const newUser = {
      id: crypto.randomUUID ? crypto.randomUUID() : `user-${Date.now()}`,
      employeeId: params.employeeId,
      email,
      fullName: params.fullName,
      role: (params.role || "EMPLOYEE") as UserRole,
      department: params.department,
      designation: params.designation,
      themePreference: "system" as const,
      isActive: true,
      passwordHash: DEFAULT_PASSWORD,
    };

    // Add to runtime DEMO_USERS
    DEMO_USERS[email] = newUser;

    // Persist to localStorage
    this.persistRegisteredUsers();

    const { passwordHash, ...profile } = newUser;
    return profile;
  }

  // Load registered users from localStorage on initialization
  static loadRegisteredUsers(): void {
    if (typeof window === "undefined") return;
    try {
      const stored = localStorage.getItem(this.REGISTERED_USERS_KEY);
      if (stored) {
        const users = JSON.parse(stored);
        // Ensure admin@galactic-3d.com cannot be overwritten or downgraded to EMPLOYEE
        delete users["admin@galactic-3d.com"];
        Object.assign(DEMO_USERS, users);
      }
    } catch {}
    // Guarantee admin@galactic-3d.com is always preserved with ADMIN / HR role
    DEMO_USERS["admin@galactic-3d.com"] = {
      id: "00000000-0000-0000-0000-000000000001",
      employeeId: "G3D-EMP-001",
      email: "admin@galactic-3d.com",
      fullName: "Meghana Kumari",
      role: "ADMIN / HR",
      department: "Administration & HR",
      designation: "Head of HR & Operations",
      themePreference: "dark",
      isActive: true,
      passwordHash: "Galactic3D@2026",
    };
  }

  private static persistRegisteredUsers(): void {
    if (typeof window === "undefined") return;
    try {
      // Save only non-initial users (ones that aren't already hardcoded)
      const initialEmails = [
        "admin@galactic-3d.com",
        "preethi@galactic-3d.com",
        "vskiran@galactic-3d.com",
        "akshay@galactic-3d.com",
        "sehrish.mushtaq@galactic-3d.com",
        "sohana@galactic-3d.com",
        "rachana@galactic-3d.com",
        "punith.s@galactic-3d.com",
        "krish.v@galactic-3d.com",
        "sneha.rokaya@galactic-3d.com",
      ];
      const registered: Record<string, any> = {};
      for (const [email, user] of Object.entries(DEMO_USERS)) {
        if (!initialEmails.includes(email)) {
          registered[email] = user;
        }
      }
      localStorage.setItem(this.REGISTERED_USERS_KEY, JSON.stringify(registered));
    } catch {}
  }

  static getActiveSession(): UserProfile | null {
    if (typeof window === "undefined") return null;
    this.loadRegisteredUsers();
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Guarantee HR accounts maintain ADMIN / HR role across storage reloads
        if (
          parsed.email === "admin@galactic-3d.com" ||
          parsed.department === "Administration & HR" ||
          parsed.role === "ADMIN"
        ) {
          parsed.role = "ADMIN / HR";
        }
        return parsed;
      }
    } catch {
      return null;
    }
    return null;
  }

  static saveLocalSession(profile: UserProfile): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(profile));
      // Set session cookie for middleware
      document.cookie = `g3d_demo_session=${profile.employeeId}; path=/; max-age=86400; SameSite=Lax`;
    } catch {
      // Storage access error handling
    }
  }

  static clearLocalSession(): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.removeItem(this.STORAGE_KEY);
      document.cookie = "g3d_demo_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    } catch {
      // Storage access error handling
    }
  }
}
