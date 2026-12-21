import { NextRequest } from "next/server";
import { createClient as createSupabaseAdminClient } from "@supabase/supabase-js";
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server";
import { validateEmployeeInput } from "@/features/employees/employee.validation";

const DEFAULT_EMPLOYEE_PASSWORD = "Galactic@3D";

function formatNextEmployeeId(existingIds: string[]): string {
  let maxSeq = 0;
  for (const empId of existingIds) {
    const match = String(empId || "").match(/G3D-EMP-(\d+)/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxSeq) maxSeq = num;
    }
  }
  return `G3D-EMP-${String(maxSeq + 1).padStart(3, "0")}`;
}

function mapEmployeeRow(d: any) {
  return {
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
  };
}

export async function POST(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return Response.json(
        { ok: false, error: "Supabase server credentials are not configured." },
        { status: 500 }
      );
    }

    // 1. Verify caller is authenticated and has ADMIN / HR privileges
    const serverClient = await createServerSupabaseClient();
    if (!serverClient) {
      return Response.json(
        { ok: false, error: "Unable to initialize Supabase session." },
        { status: 500 }
      );
    }

    const {
      data: { user: caller },
      error: callerError,
    } = await serverClient.auth.getUser();

    if (callerError || !caller) {
      return Response.json(
        { ok: false, error: "Authentication required to onboard employees." },
        { status: 401 }
      );
    }

    const supabaseAdmin = createSupabaseAdminClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: callerProfile } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", caller.id)
      .maybeSingle();

    if (callerProfile?.role !== "ADMIN") {
      return Response.json(
        { ok: false, error: "Forbidden: Only HR / Admin can onboard employees." },
        { status: 403 }
      );
    }

    // 2. Parse & validate input
    const body = await request.json();
    const validation = validateEmployeeInput(body);
    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0] || "Invalid employee input.";
      return Response.json({ ok: false, error: firstError, errors: validation.errors }, { status: 400 });
    }

    const firstName = String(body.firstName).trim();
    const lastName = String(body.lastName).trim();
    const fullName = [firstName, lastName].filter(Boolean).join(" ");
    const email = String(body.email).trim().toLowerCase();
    const phone = String(body.phone).trim();
    const department = String(body.department);
    const designation = String(body.designation).trim();
    const joiningDate = String(body.joiningDate);
    const employmentType = String(body.employmentType);
    const workMode = String(body.workMode);
    const profileRole = department === "Administration & HR" ? "ADMIN" : "EMPLOYEE";

    // 3. Check if employee record already exists in `employees` table
    const { data: existingEmployee, error: empLookupError } = await supabaseAdmin
      .from("employees")
      .select("*")
      .ilike("email", email)
      .maybeSingle();

    if (empLookupError) {
      return Response.json(
        { ok: false, error: empLookupError.message },
        { status: 500 }
      );
    }

    if (existingEmployee && existingEmployee.user_id) {
      return Response.json(
        { ok: false, error: `An employee with email "${email}" already exists.` },
        { status: 409 }
      );
    }

    // 4. Find or create Supabase Auth user (idempotent on partial-failure retry)
    let authUserId: string | null = null;
    const { data: usersPage, error: listUsersError } =
      await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });

    if (listUsersError) {
      return Response.json(
        { ok: false, error: listUsersError.message },
        { status: 500 }
      );
    }

    const existingAuthUser = usersPage?.users?.find(
      (u) => u.email?.toLowerCase() === email
    );

    if (existingAuthUser) {
      authUserId = existingAuthUser.id;
    } else {
      const { data: createdAuth, error: createAuthError } =
        await supabaseAdmin.auth.admin.createUser({
          email,
          password: DEFAULT_EMPLOYEE_PASSWORD,
          email_confirm: true,
          user_metadata: { full_name: fullName },
        });

      if (createAuthError || !createdAuth?.user) {
        return Response.json(
          { ok: false, error: createAuthError?.message || "Failed to create Auth account." },
          { status: 500 }
        );
      }
      authUserId = createdAuth.user.id;
    }

    // 5. Upsert linked `profiles` row (idempotent)
    const { error: profileUpsertError } = await supabaseAdmin
      .from("profiles")
      .upsert(
        {
          id: authUserId,
          email,
          full_name: fullName,
          role: profileRole,
          theme_preference: "system",
        },
        { onConflict: "id" }
      );

    if (profileUpsertError) {
      return Response.json(
        { ok: false, error: `Failed to create user profile: ${profileUpsertError.message}` },
        { status: 500 }
      );
    }

    // 6. Link existing unlinked employee row OR insert new `employees` row
    if (existingEmployee && !existingEmployee.user_id) {
      const { data: linkedRow, error: linkError } = await supabaseAdmin
        .from("employees")
        .update({ user_id: authUserId })
        .eq("id", existingEmployee.id)
        .select("*")
        .single();

      if (linkError || !linkedRow) {
        return Response.json(
          { ok: false, error: linkError?.message || "Failed to link employee record." },
          { status: 500 }
        );
      }

      return Response.json({
        ok: true,
        employee: mapEmployeeRow(linkedRow),
      });
    }

    // Generate next sequential G3D-EMP-XXX from existing database rows
    const { data: allIds } = await supabaseAdmin
      .from("employees")
      .select("employee_id");

    const nextEmployeeId = formatNextEmployeeId(
      (allIds || []).map((r: any) => r.employee_id)
    );

    const { data: insertedRow, error: insertError } = await supabaseAdmin
      .from("employees")
      .insert({
        user_id: authUserId,
        employee_id: nextEmployeeId,
        first_name: firstName,
        last_name: lastName,
        email,
        phone,
        department,
        designation,
        joining_date: joiningDate,
        employment_type: employmentType,
        work_mode: workMode,
        is_active: true,
      })
      .select("*")
      .single();

    if (insertError || !insertedRow) {
      return Response.json(
        { ok: false, error: insertError?.message || "Failed to create employee record." },
        { status: 500 }
      );
    }

    return Response.json({
      ok: true,
      employee: mapEmployeeRow(insertedRow),
    });
  } catch (err: any) {
    return Response.json(
      { ok: false, error: err?.message || "Unexpected error during employee onboarding." },
      { status: 500 }
    );
  }
}
