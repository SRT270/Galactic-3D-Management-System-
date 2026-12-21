import { NextRequest } from "next/server";
import { createClient as createSupabaseAdminClient } from "@supabase/supabase-js";
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server";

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

function isValidDateOfBirth(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);

  return (
    year > 0 &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export async function PATCH(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return Response.json(
        { ok: false, error: "Supabase server credentials are not configured." },
        { status: 500 }
      );
    }

    // 1. Authenticate caller via server session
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
        { ok: false, error: "Authentication required." },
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

    const isAdmin = callerProfile?.role === "ADMIN";

    // 2. Parse payload and locate existing employee record (never create new Auth accounts here)
    const body = await request.json();
    const lookupId = body.id ? String(body.id) : null;
    const lookupEmployeeId = body.employeeId ? String(body.employeeId) : null;
    const lookupUserId = body.userId ? String(body.userId) : null;

    let existingEmployee: any = null;

    if (lookupId) {
      const { data } = await supabaseAdmin
        .from("employees")
        .select("*")
        .or(`id.eq.${lookupId},employee_id.eq.${lookupId}`)
        .maybeSingle();
      existingEmployee = data;
    } else if (lookupEmployeeId || lookupUserId) {
      const filters: string[] = [];
      if (lookupEmployeeId) filters.push(`employee_id.eq.${lookupEmployeeId}`);
      if (lookupUserId) filters.push(`user_id.eq.${lookupUserId}`);
      const { data } = await supabaseAdmin
        .from("employees")
        .select("*")
        .or(filters.join(","))
        .maybeSingle();
      existingEmployee = data;
    }

    if (!existingEmployee) {
      return Response.json(
        { ok: false, error: "Employee record not found." },
        { status: 404 }
      );
    }

    // 3. Enforce authorization: Admin can edit anyone; non-admin can only edit own record
    const isSelf = existingEmployee.user_id === caller.id;
    if (!isAdmin && !isSelf) {
      return Response.json(
        { ok: false, error: "Forbidden: You can only update your own profile." },
        { status: 403 }
      );
    }

    // 4. Validate fields
    const firstName =
      body.firstName !== undefined
        ? String(body.firstName).trim()
        : existingEmployee.first_name;
    const lastName =
      body.lastName !== undefined
        ? String(body.lastName).trim()
        : existingEmployee.last_name;

    if (!firstName || firstName.length < 2) {
      return Response.json(
        { ok: false, error: "First name must have at least 2 characters." },
        { status: 400 }
      );
    }

    const existingEmail = String(existingEmployee.email || "").trim().toLowerCase();
    const nextEmail =
      body.email !== undefined
        ? String(body.email).trim().toLowerCase()
        : existingEmail;

    if (!nextEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
      return Response.json(
        { ok: false, error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const phone =
      body.phone !== undefined
        ? String(body.phone).trim()
        : String(existingEmployee.phone || "").trim();

    if (!phone) {
      return Response.json(
        { ok: false, error: "Phone number is required." },
        { status: 400 }
      );
    }

    if (body.dateOfBirth !== undefined && !isValidDateOfBirth(body.dateOfBirth)) {
      return Response.json(
        { ok: false, error: "Enter a valid Date of Birth." },
        { status: 400 }
      );
    }

    const fullName = [firstName, lastName].filter(Boolean).join(" ");
    const targetAuthUserId: string | null = existingEmployee.user_id || (isSelf ? caller.id : null);

    const existingEmpCode = String(existingEmployee.employee_id || "").trim();
    const nextEmployeeId =
      body.newEmployeeId !== undefined
        ? String(body.newEmployeeId).trim()
        : existingEmpCode;

    if (!nextEmployeeId) {
      return Response.json(
        { ok: false, error: "Employee ID is required." },
        { status: 400 }
      );
    }

    if (nextEmployeeId !== existingEmpCode) {
      const { data: dupEmpIdRows } = await supabaseAdmin
        .from("employees")
        .select("id")
        .eq("employee_id", nextEmployeeId);

      const conflictingEmpId = (dupEmpIdRows || []).find(
        (e: any) => e.id !== existingEmployee.id
      );

      if (conflictingEmpId) {
        return Response.json(
          { ok: false, error: `Employee ID "${nextEmployeeId}" is already assigned to another employee.` },
          { status: 409 }
        );
      }
    }

    // 5. Duplicate-email validation: SKIP if email is unchanged; otherwise exclude current Auth ID & employee ID
    const emailChanged = nextEmail !== existingEmail;

    if (emailChanged) {
      const { data: dupEmployees } = await supabaseAdmin
        .from("employees")
        .select("id, user_id, employee_id")
        .ilike("email", nextEmail);

      const conflictingEmployee = (dupEmployees || []).find(
        (e: any) =>
          e.id !== existingEmployee.id &&
          (!targetAuthUserId || e.user_id !== targetAuthUserId)
      );

      if (conflictingEmployee) {
        return Response.json(
          { ok: false, error: `An employee with email "${nextEmail}" already exists.` },
          { status: 409 }
        );
      }

      const { data: dupProfiles } = await supabaseAdmin
        .from("profiles")
        .select("id")
        .ilike("email", nextEmail);

      const conflictingProfile = (dupProfiles || []).find(
        (p: any) => !targetAuthUserId || p.id !== targetAuthUserId
      );

      if (conflictingProfile) {
        return Response.json(
          { ok: false, error: `An account with email "${nextEmail}" already exists.` },
          { status: 409 }
        );
      }

      const { data: authUsersData } = await supabaseAdmin.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });

      const conflictingAuthUser = (authUsersData?.users || []).find(
        (u: any) =>
          u.email?.toLowerCase() === nextEmail &&
          (!targetAuthUserId || u.id !== targetAuthUserId)
      );

      if (conflictingAuthUser) {
        return Response.json(
          { ok: false, error: `An account with email "${nextEmail}" already exists.` },
          { status: 409 }
        );
      }
    }

    // 6. Update existing Auth user securely from server if email changed
    if (emailChanged && targetAuthUserId) {
      const { error: authUpdateError } =
        await supabaseAdmin.auth.admin.updateUserById(targetAuthUserId, {
          email: nextEmail,
          email_confirm: true,
          user_metadata: { full_name: fullName },
        });

      if (authUpdateError) {
        return Response.json(
          { ok: false, error: authUpdateError.message },
          { status: 400 }
        );
      }
    }

    // 7. Update existing `profiles` row using existing Auth user ID (preserving role)
    if (targetAuthUserId) {
      const { error: profileUpdateError } = await supabaseAdmin
        .from("profiles")
        .update({
          email: nextEmail,
          full_name: fullName,
        })
        .eq("id", targetAuthUserId);

      if (profileUpdateError) {
        return Response.json(
          { ok: false, error: profileUpdateError.message },
          { status: 500 }
        );
      }
    }

    // 8. Update existing `employees` row (preserving id, user_id)
    const employeePatch: Record<string, any> = {
      employee_id: nextEmployeeId,
      first_name: firstName,
      last_name: lastName,
      email: nextEmail,
      phone,
    };

    if (body.dateOfBirth !== undefined) {
      employeePatch.date_of_birth = body.dateOfBirth;
    }

    if (isAdmin && !body.selfService) {
      if (body.department !== undefined) employeePatch.department = String(body.department);
      if (body.designation !== undefined) {
        const desig = String(body.designation).trim();
        if (!desig) {
          return Response.json(
            { ok: false, error: "Designation is required." },
            { status: 400 }
          );
        }
        employeePatch.designation = desig;
      }
      if (body.employmentType !== undefined) {
        employeePatch.employment_type = String(body.employmentType);
      }
      if (body.workMode !== undefined) {
        employeePatch.work_mode = String(body.workMode);
      }
      if (body.isActive !== undefined) {
        employeePatch.is_active = Boolean(body.isActive);
      }
    }

    const { data: updatedRow, error: empUpdateError } = await supabaseAdmin
      .from("employees")
      .update(employeePatch)
      .eq("id", existingEmployee.id)
      .select("*")
      .single();

    if (empUpdateError || !updatedRow) {
      return Response.json(
        { ok: false, error: empUpdateError?.message || "Failed to update employee record." },
        { status: 500 }
      );
    }

    return Response.json({
      ok: true,
      employee: mapEmployeeRow(updatedRow),
    });
  } catch (err: any) {
    return Response.json(
      { ok: false, error: err?.message || "Unexpected error while updating profile." },
      { status: 500 }
    );
  }
}
