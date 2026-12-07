import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createResetToken } from "@/lib/password-reset";
import { sendPasswordResetEmail } from "@/lib/email-delivery";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const rawEmail = typeof body?.email === "string" ? body.email : "";
    const email = rawEmail.trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json(
        { ok: false, error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const requestOrigin =
      (typeof body?.origin === "string" && body.origin.startsWith("http")
        ? body.origin
        : null) ||
      process.env.NEXT_PUBLIC_APP_URL ||
      request.nextUrl.origin;

    const hasSmtp = Boolean(
      process.env.SMTP_HOST &&
        process.env.SMTP_USER &&
        (process.env.SMTP_PASSWORD || process.env.SMTP_PASS)
    );

    // 1. If custom SMTP is configured, send directly via SMTP using a 15-minute single-use token
    if (hasSmtp) {
      const { token, expiresAt } = createResetToken(email);
      const resetUrl = `${requestOrigin}/reset-password?token=${encodeURIComponent(token)}`;
      const emailResult = await sendPasswordResetEmail({ to: email, resetUrl });

      if (emailResult.delivered) {
        return Response.json({
          ok: true,
          sent: true,
          provider: emailResult.provider,
          expiresAt,
        });
      }

      return Response.json(
        {
          ok: false,
          sent: false,
          error: emailResult.error || "SMTP server failed to send reset link.",
        },
        { status: 502 }
      );
    }

    // 2. If Supabase Auth is configured (and no custom SMTP), use Supabase's resetPasswordForEmail
    const supabase = await createClient();
    if (supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${requestOrigin}/reset-password`,
      });
      if (error) {
        return Response.json(
          { ok: false, error: error.message },
          { status: 400 }
        );
      }
      return Response.json({
        ok: true,
        sent: true,
        provider: "supabase",
      });
    }

    // 3. Otherwise generate a 15-minute single-use signed reset token & try Resend / Brevo / Webhook
    const { token, expiresAt } = createResetToken(email);
    const resetUrl = `${requestOrigin}/reset-password?token=${encodeURIComponent(token)}`;

    const emailResult = await sendPasswordResetEmail({
      to: email,
      resetUrl,
    });

    if (emailResult.delivered) {
      return Response.json({
        ok: true,
        sent: true,
        provider: emailResult.provider,
        expiresAt,
      });
    }

    if (emailResult.reason === "DELIVERY_FAILED") {
      return Response.json(
        {
          ok: false,
          sent: false,
          error: emailResult.error || "Email provider failed to send reset link.",
        },
        { status: 502 }
      );
    }

    // No email provider configured in .env.local — return honest status + local demo reset URL
    return Response.json({
      ok: true,
      sent: false,
      reason: "EMAIL_NOT_CONFIGURED",
      demoResetUrl: resetUrl,
      expiresAt,
    });
  } catch (err: any) {
    return Response.json(
      { ok: false, error: err?.message || "Failed to process password reset request." },
      { status: 500 }
    );
  }
}
