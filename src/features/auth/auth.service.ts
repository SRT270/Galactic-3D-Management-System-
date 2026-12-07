import { createClient } from "@/lib/supabase/client";
import { UserProfile, UserRole } from "./auth.types";

const INITIAL_DEMO_USERS: Record<string, UserProfile & { passwordHash: string }> = {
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

export const DEMO_USERS: Record<string, UserProfile & { passwordHash: string }> = Object.fromEntries(
  Object.entries(INITIAL_DEMO_USERS).map(([email, user]) => [email, { ...user }])
);

export class AuthService {
  private static STORAGE_KEY = "g3d_active_user";
  private static REGISTERED_USERS_KEY = "g3d_registered_users";
  private static AUTH_ACCOUNTS_KEY = "g3d_auth_accounts_v1";

  static isSupabaseConfigured(): boolean {
    return !!(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
  }

  private static resolveRole(params: {
    role?: string;
    email?: string;
    employeeId?: string;
    department?: string;
  }): UserRole {
    const rawRole = String(params.role || "").toUpperCase();
    const isAdmin =
      rawRole === "ADMIN" ||
      rawRole === "ADMIN / HR" ||
      rawRole === "HR" ||
      params.employeeId === "G3D-EMP-001" ||
      params.email?.toLowerCase() === "admin@galactic-3d.com" ||
      params.department === "Administration & HR";
    return isAdmin ? "ADMIN / HR" : "EMPLOYEE";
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

          const employeeRecord = profile?.employees?.[0];
          const resolvedRole = this.resolveRole({
            role: profile?.role,
            email: data.user.email || trimmedEmail,
            employeeId: employeeRecord?.employee_id,
            department: employeeRecord?.department,
          });

          const userProfile: UserProfile = {
            id: data.user.id,
            employeeId: employeeRecord?.employee_id || "G3D-EMP-001",
            email: data.user.email || trimmedEmail,
            fullName: profile?.full_name || "Galactic 3D User",
            role: resolvedRole,
            department: employeeRecord?.department || (resolvedRole === "ADMIN / HR" ? "Administration & HR" : "Engineering"),
            designation: employeeRecord?.designation || (resolvedRole === "ADMIN / HR" ? "Head of HR & Additive Operations" : "Specialist"),
            themePreference: profile?.theme_preference || "system",
            isActive: employeeRecord?.is_active !== false,
          };

          this.saveLocalSession(userProfile);
          return userProfile;
        }
      }
    }

    // 2. Demo Mode Authentication (Section 14 requirement)
    let demoUser =
      DEMO_USERS[trimmedEmail] ||
      Object.values(DEMO_USERS).find((u) => u.email.toLowerCase() === trimmedEmail);

    // Fallback: Check if employee was registered in localStorage employee registry
    if (!demoUser && typeof window !== "undefined") {
      try {
        const storedRegistry = localStorage.getItem("g3d_employees_registry_v2");
        if (storedRegistry) {
          const list = JSON.parse(storedRegistry);
          const found = list.find((e: any) => e.email?.toLowerCase() === trimmedEmail);
          if (found) {
            const existingByEmpId = Object.values(DEMO_USERS).find(
              (u) => u.employeeId === found.employeeId
            );
            const resolvedRole = this.resolveRole({
              role: found.role || existingByEmpId?.role,
              email: found.email,
              employeeId: found.employeeId,
              department: found.department,
            });
            demoUser = {
              id: existingByEmpId?.id || found.id || `user-${Date.now()}`,
              employeeId: found.employeeId,
              email: found.email.trim().toLowerCase(),
              fullName: found.fullName,
              role: resolvedRole,
              department: found.department,
              designation: found.designation,
              themePreference: existingByEmpId?.themePreference || "system",
              isActive: found.isActive !== false,
              passwordHash: existingByEmpId?.passwordHash || "Galactic@3D",
            };
            DEMO_USERS[demoUser.email] = demoUser;
            this.persistRegisteredUsers();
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

  static async resetPassword(email: string): Promise<{
    sent: boolean;
    provider?: string;
    reason?: string;
    demoResetUrl?: string;
  }> {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      throw new Error("Please enter a valid email address.");
    }

    if (!this.isSupabaseConfigured()) {
      // Demo Mode validation against live accounts and employee registry
      this.loadRegisteredUsers();
      let account =
        DEMO_USERS[trimmedEmail] ||
        Object.values(DEMO_USERS).find((u) => u.email.toLowerCase() === trimmedEmail);

      if (!account && typeof window !== "undefined") {
        try {
          const storedRegistry = localStorage.getItem("g3d_employees_registry_v2");
          if (storedRegistry) {
            const list = JSON.parse(storedRegistry);
            const found = list.find((e: any) => e.email?.toLowerCase() === trimmedEmail);
            if (found) {
              account = {
                id: found.id || `user-${Date.now()}`,
                employeeId: found.employeeId,
                email: found.email.trim().toLowerCase(),
                fullName: found.fullName,
                role: this.resolveRole({
                  role: found.role,
                  email: found.email,
                  employeeId: found.employeeId,
                  department: found.department,
                }),
                department: found.department,
                designation: found.designation,
                themePreference: "system",
                isActive: found.isActive !== false,
                passwordHash: "Galactic@3D",
              };
            }
          }
        } catch {}
      }

      if (!account) {
        throw new Error("No employee account found with this email address.");
      }
      if (!account.isActive) {
        throw new Error("This employee account has been deactivated. Contact HR Administration.");
      }
    }

    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const response = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: trimmedEmail, origin }),
    });

    const data = await response.json();
    if (!response.ok || !data?.ok) {
      throw new Error(data?.error || "Failed to send password reset link.");
    }

    if (data.useSupabaseClient && this.isSupabaseConfigured()) {
      const supabase = createClient();
      if (supabase) {
        const redirectTo =
          data.redirectTo ||
          (typeof window !== "undefined"
            ? `${window.location.origin}/reset-password`
            : "/reset-password");
        const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
          redirectTo,
        });
        if (error) {
          throw new Error(error.message);
        }
        return { sent: true, provider: "supabase" };
      }
    }

    return {
      sent: Boolean(data.sent),
      provider: data.provider,
      reason: data.reason,
      demoResetUrl: data.demoResetUrl,
    };
  }

  static async resetPasswordWithEmailToken(
    email: string,
    newPassword: string
  ): Promise<void> {
    const trimmedEmail = email.trim().toLowerCase();
    this.loadRegisteredUsers();

    const key = Object.keys(DEMO_USERS).find(
      (k) =>
        k.toLowerCase() === trimmedEmail ||
        DEMO_USERS[k].email.toLowerCase() === trimmedEmail
    );

    if (key && DEMO_USERS[key]) {
      DEMO_USERS[key].passwordHash = newPassword;
      this.persistRegisteredUsers();
      return;
    }

    if (typeof window !== "undefined") {
      try {
        const storedRegistry = localStorage.getItem("g3d_employees_registry_v2");
        if (storedRegistry) {
          const list = JSON.parse(storedRegistry);
          const found = list.find((e: any) => e.email?.toLowerCase() === trimmedEmail);
          if (found) {
            DEMO_USERS[trimmedEmail] = {
              id: found.id || `user-${Date.now()}`,
              employeeId: found.employeeId,
              email: trimmedEmail,
              fullName: found.fullName,
              role: this.resolveRole({
                role: found.role,
                email: trimmedEmail,
                employeeId: found.employeeId,
                department: found.department,
              }),
              department: found.department,
              designation: found.designation,
              themePreference: "system",
              isActive: found.isActive !== false,
              passwordHash: newPassword,
            };
            this.persistRegisteredUsers();
            return;
          }
        }
      } catch {}
    }

    throw new Error("No employee account found for this reset link.");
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

    // Demo Mode: persist updated password on active user's auth record
    this.loadRegisteredUsers();
    const session = this.getActiveSession();
    if (!session) {
      throw new Error("No active session. Please use a valid password reset link.");
    }
    const key =
      Object.keys(DEMO_USERS).find(
        (k) =>
          k.toLowerCase() === session.email.toLowerCase() ||
          DEMO_USERS[k].employeeId === session.employeeId
      ) || session.email.toLowerCase();
    if (DEMO_USERS[key]) {
      DEMO_USERS[key].passwordHash = newPassword;
      this.persistRegisteredUsers();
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
    this.loadRegisteredUsers();
    const email = params.email.trim().toLowerCase();
    const DEFAULT_PASSWORD = "Galactic@3D";

    // Check if already registered
    if (
      DEMO_USERS[email] ||
      Object.values(DEMO_USERS).some((u) => u.email.toLowerCase() === email)
    ) {
      throw new Error(`An account with email "${email}" already exists.`);
    }

    const newUser = {
      id: crypto.randomUUID ? crypto.randomUUID() : `user-${Date.now()}`,
      employeeId: params.employeeId,
      email,
      fullName: params.fullName,
      role: this.resolveRole({
        role: params.role,
        email,
        employeeId: params.employeeId,
        department: params.department,
      }),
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

  /**
   * Sync auth credentials and session when an employee's email or details change.
   * Ensures the changed email becomes the active login email and retires the old email.
   */
  static syncEmployeeAuth(params: {
    employeeId: string;
    oldEmail?: string;
    email: string;
    fullName: string;
    department?: string;
    designation?: string;
    isActive?: boolean;
    role?: UserRole;
  }): UserProfile {
    this.loadRegisteredUsers();

    const normalizedNewEmail = params.email.trim().toLowerCase();
    const normalizedOldEmail = params.oldEmail?.trim().toLowerCase();

    // Ensure no other employee owns the new email
    for (const [key, account] of Object.entries(DEMO_USERS)) {
      if (
        (key.toLowerCase() === normalizedNewEmail ||
          account.email.toLowerCase() === normalizedNewEmail) &&
        account.employeeId !== params.employeeId
      ) {
        throw new Error(`An account with email "${params.email.trim()}" already exists.`);
      }
    }

    // Locate existing account by employeeId or oldEmail
    let existingAccount: (UserProfile & { passwordHash: string }) | undefined;
    for (const [key, account] of Object.entries(DEMO_USERS)) {
      if (
        account.employeeId === params.employeeId ||
        (normalizedOldEmail &&
          (key.toLowerCase() === normalizedOldEmail ||
            account.email.toLowerCase() === normalizedOldEmail))
      ) {
        if (!existingAccount) {
          existingAccount = { ...account };
        }
        delete DEMO_USERS[key];
      }
    }

    const updatedAccount: UserProfile & { passwordHash: string } = {
      id: existingAccount?.id || (crypto.randomUUID ? crypto.randomUUID() : `user-${Date.now()}`),
      employeeId: params.employeeId,
      email: normalizedNewEmail,
      fullName: params.fullName,
      role: this.resolveRole({
        role: params.role || existingAccount?.role,
        email: normalizedNewEmail,
        employeeId: params.employeeId,
        department: params.department ?? existingAccount?.department,
      }),
      department: params.department ?? existingAccount?.department ?? "Engineering",
      designation: params.designation ?? existingAccount?.designation ?? "Specialist",
      avatarUrl: existingAccount?.avatarUrl,
      themePreference: existingAccount?.themePreference || "system",
      isActive: params.isActive ?? existingAccount?.isActive ?? true,
      passwordHash: existingAccount?.passwordHash || "Galactic@3D",
    };

    DEMO_USERS[normalizedNewEmail] = updatedAccount;
    this.persistRegisteredUsers();

    // Update active session if the currently logged-in user matches
    if (typeof window !== "undefined") {
      try {
        const sessionRaw = localStorage.getItem(this.STORAGE_KEY);
        if (sessionRaw) {
          const session = JSON.parse(sessionRaw);
          if (
            session.employeeId === params.employeeId ||
            (normalizedOldEmail && session.email?.toLowerCase() === normalizedOldEmail)
          ) {
            const updatedSession: UserProfile = {
              ...session,
              email: updatedAccount.email,
              fullName: updatedAccount.fullName,
              department: updatedAccount.department,
              designation: updatedAccount.designation,
              role: updatedAccount.role,
              isActive: updatedAccount.isActive,
            };
            this.saveLocalSession(updatedSession);
          }
        }
      } catch {}
    }

    const { passwordHash, ...profile } = updatedAccount;
    return profile;
  }

  /**
   * Remove an employee's auth credentials when their record is deleted by HR/Admin.
   */
  static removeEmployeeAuth(employeeId: string, email?: string): void {
    this.loadRegisteredUsers();
    const normalizedEmail = email?.trim().toLowerCase();
    for (const [key, account] of Object.entries(DEMO_USERS)) {
      if (
        account.employeeId === employeeId ||
        (normalizedEmail &&
          (key.toLowerCase() === normalizedEmail ||
            account.email.toLowerCase() === normalizedEmail))
      ) {
        delete DEMO_USERS[key];
      }
    }
    this.persistRegisteredUsers();
  }

  static async updateSupabaseEmailAndProfile(params: {
    userId: string;
    email: string;
    fullName: string;
  }): Promise<void> {
    if (!this.isSupabaseConfigured()) return;
    const supabase = createClient();
    if (!supabase) return;

    const normalizedEmail = params.email.trim().toLowerCase();
    const { data: userData } = await supabase.auth.getUser();
    if (userData?.user && userData.user.email?.toLowerCase() !== normalizedEmail) {
      const { error: authError } = await supabase.auth.updateUser({
        email: normalizedEmail,
      });
      if (authError) {
        throw new Error(authError.message);
      }
    }

    const { error: profileError } = await supabase
      .from("profiles")
      .update({
        email: normalizedEmail,
        full_name: params.fullName,
      })
      .eq("id", params.userId);

    if (profileError) {
      throw new Error(profileError.message);
    }
  }

  // Load registered & updated users from localStorage on initialization
  static loadRegisteredUsers(): void {
    if (typeof window === "undefined") return;
    try {
      const accountsRaw = localStorage.getItem(this.AUTH_ACCOUNTS_KEY);
      if (accountsRaw) {
        const accounts = JSON.parse(accountsRaw) as Record<
          string,
          UserProfile & { passwordHash: string }
        >;
        for (const key of Object.keys(DEMO_USERS)) {
          delete DEMO_USERS[key];
        }
        for (const [email, user] of Object.entries(accounts)) {
          const normalizedKey = email.trim().toLowerCase();
          DEMO_USERS[normalizedKey] = {
            ...user,
            email: (user.email || normalizedKey).trim().toLowerCase(),
            role: this.resolveRole({
              role: user.role,
              email: user.email || normalizedKey,
              employeeId: user.employeeId,
              department: user.department,
            }),
          };
        }

        // Merge any extra legacy entries in g3d_registered_users whose employeeId isn't present yet
        const legacyRaw = localStorage.getItem(this.REGISTERED_USERS_KEY);
        if (legacyRaw) {
          const legacyUsers = JSON.parse(legacyRaw) as Record<
            string,
            UserProfile & { passwordHash: string }
          >;
          const existingEmpIds = new Set(Object.values(DEMO_USERS).map((u) => u.employeeId));
          for (const [email, user] of Object.entries(legacyUsers)) {
            if (!existingEmpIds.has(user.employeeId) && !DEMO_USERS[email.toLowerCase()]) {
              DEMO_USERS[email.toLowerCase()] = {
                ...user,
                email: (user.email || email).trim().toLowerCase(),
              };
            }
          }
        }
        return;
      }

      // First-time load / migration from INITIAL_DEMO_USERS + g3d_registered_users
      for (const key of Object.keys(DEMO_USERS)) {
        delete DEMO_USERS[key];
      }
      for (const [email, user] of Object.entries(INITIAL_DEMO_USERS)) {
        DEMO_USERS[email] = { ...user };
      }

      const stored = localStorage.getItem(this.REGISTERED_USERS_KEY);
      if (stored) {
        const users = JSON.parse(stored);
        // Ensure admin@galactic-3d.com cannot be downgraded on legacy migration
        delete users["admin@galactic-3d.com"];
        for (const [email, user] of Object.entries<any>(users)) {
          DEMO_USERS[email.toLowerCase()] = { ...user, email: (user.email || email).toLowerCase() };
        }
      }

      // Reconcile with any email/name updates already in employee registry
      const empRegistryRaw = localStorage.getItem("g3d_employees_registry_v2");
      if (empRegistryRaw) {
        const empList = JSON.parse(empRegistryRaw) as any[];
        for (const emp of empList) {
          if (!emp?.employeeId || !emp?.email) continue;
          const empEmail = String(emp.email).trim().toLowerCase();
          const matchEntry = Object.entries(DEMO_USERS).find(
            ([, u]) => u.employeeId === emp.employeeId
          );
          if (matchEntry) {
            const [oldKey, oldAccount] = matchEntry;
            if (oldKey.toLowerCase() !== empEmail) {
              delete DEMO_USERS[oldKey];
            }
            DEMO_USERS[empEmail] = {
              ...oldAccount,
              email: empEmail,
              fullName: emp.fullName || oldAccount.fullName,
              department: emp.department || oldAccount.department,
              designation: emp.designation || oldAccount.designation,
              isActive: emp.isActive !== false,
              role: this.resolveRole({
                role: oldAccount.role,
                email: empEmail,
                employeeId: emp.employeeId,
                department: emp.department || oldAccount.department,
              }),
            };
          }
        }
      }
    } catch {}
  }

  private static persistRegisteredUsers(): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(this.AUTH_ACCOUNTS_KEY, JSON.stringify(DEMO_USERS));

      const initialEmails = Object.keys(INITIAL_DEMO_USERS);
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
        // Reconcile session with latest DEMO_USERS record for this employeeId
        const synced = Object.values(DEMO_USERS).find(
          (u) => u.employeeId === parsed.employeeId
        );
        if (synced) {
          parsed.email = synced.email;
          parsed.fullName = synced.fullName;
          parsed.department = synced.department;
          parsed.designation = synced.designation;
          parsed.role = synced.role;
          parsed.themePreference = synced.themePreference || parsed.themePreference;
        } else {
          parsed.role = this.resolveRole({
            role: parsed.role,
            email: parsed.email,
            employeeId: parsed.employeeId,
            department: parsed.department,
          });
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
