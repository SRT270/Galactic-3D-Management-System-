import { NextRequest } from "next/server";
import { createClient as createSupabaseAdminClient } from "@supabase/supabase-js";
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const employeeId = request.nextUrl.searchParams.get("employeeId")?.trim();
  if (!employeeId) {
    return Response.json(
      { ok: false, error: "Employee ID is required." },
      { status: 400 }
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    return Response.json(
      { ok: false, error: "Supabase server credentials are not configured." },
      { status: 500 }
    );
  }

  try {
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
    const { data: callerProfile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", caller.id)
      .maybeSingle();

    if (profileError) {
      return Response.json(
        { ok: false, error: `Failed to verify administrator access: ${profileError.message}` },
        { status: 500 }
      );
    }
    if (callerProfile?.role !== "ADMIN") {
      return Response.json(
        { ok: false, error: "Forbidden: Only HR / Admin can view other employees' documents." },
        { status: 403 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("employee_onboarding_documents")
      .select("documents")
      .eq("employee_id", employeeId)
      .maybeSingle();

    if (error) {
      return Response.json(
        { ok: false, error: `Failed to load employee documents: ${error.message}` },
        { status: 500 }
      );
    }

    return Response.json({ ok: true, documents: data?.documents || null });
  } catch (error) {
    console.error("Unexpected error loading employee documents:", error);
    return Response.json(
      { ok: false, error: "Unexpected error while loading employee documents." },
      { status: 500 }
    );
  }
}
