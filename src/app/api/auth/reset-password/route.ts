import { NextRequest } from "next/server";
import { createClient as createSupabaseAdminClient } from "@supabase/supabase-js";
import { verifyResetToken, consumeResetToken } from "@/lib/password-reset";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") || "";
  const result = verifyResetToken(token);
  if (!result.valid) {
    return Response.json(
      { valid: false, error: result.error },
      { status: 400 }
    );
  }
  return Response.json({
    valid: true,
    email: result.email,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const token = typeof body?.token === "string" ? body.token : "";
    const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";

    if (newPassword && newPassword.length < 8) {
      return Response.json(
        { valid: false, error: "Password must contain at least 8 characters." },
        { status: 400 }
      );
    }

    const result = consumeResetToken(token);
    if (!result.valid) {
      return Response.json(
        { valid: false, error: result.error },
        { status: 400 }
      );
    }

    let supabaseUpdated = false;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (newPassword && supabaseUrl && serviceRoleKey) {
      try {
        const supabaseAdmin = createSupabaseAdminClient(supabaseUrl, serviceRoleKey, {
          auth: { autoRefreshToken: false, persistSession: false },
        });

        const { data: listData, error: listError } =
          await supabaseAdmin.auth.admin.listUsers();

        if (!listError && listData?.users) {
          const targetUser = listData.users.find(
            (u) => u.email?.toLowerCase() === result.email.toLowerCase()
          );
          if (targetUser) {
            const { error: updateError } =
              await supabaseAdmin.auth.admin.updateUserById(targetUser.id, {
                password: newPassword,
              });
            if (updateError) {
              return Response.json(
                { valid: false, error: updateError.message },
                { status: 500 }
              );
            }
            supabaseUpdated = true;
          }
        }
      } catch (err: any) {
        console.warn("Supabase admin password update note:", err?.message);
      }
    }

    return Response.json({
      valid: true,
      email: result.email,
      supabaseUpdated,
    });
  } catch {
    return Response.json(
      { valid: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
