import nodemailer from "nodemailer";

export interface SendResetEmailResult {
  delivered: boolean;
  provider?: "smtp" | "resend" | "brevo" | "webhook";
  reason?: "EMAIL_NOT_CONFIGURED" | "DELIVERY_FAILED";
  error?: string;
}

function buildResetEmailContent(email: string, resetUrl: string) {
  const subject = "Galactic 3D HRMS — Password Reset Link";
  const text = [
    "Galactic 3D HRMS Password Reset",
    "",
    `A password reset was requested for ${email}.`,
    "Use the single-use link below within 15 minutes to set a new password:",
    resetUrl,
    "",
    "If you did not request this, you can safely ignore this email.",
  ].join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #111827;">
      <h2 style="margin: 0 0 12px; color: #c82d35;">Galactic 3D HRMS</h2>
      <p style="font-size: 14px; line-height: 1.5; margin: 0 0 16px;">
        We received a request to reset the password for <strong>${email}</strong>.
      </p>
      <p style="font-size: 14px; line-height: 1.5; margin: 0 0 20px;">
        Click the button below to set a new password. This link is single-use and expires in <strong>15 minutes</strong>.
      </p>
      <p style="margin: 0 0 24px;">
        <a href="${resetUrl}" style="display: inline-block; background-color: #c82d35; color: #ffffff; text-decoration: none; font-weight: bold; padding: 12px 20px; border-radius: 10px;">
          Reset Password
        </a>
      </p>
      <p style="font-size: 12px; color: #6b7280; word-break: break-all;">
        Or copy and paste this URL into your browser:<br />
        <a href="${resetUrl}">${resetUrl}</a>
      </p>
      <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
      <p style="font-size: 12px; color: #6b7280; margin: 0;">
        If you did not request a password reset, you can safely ignore this email.
      </p>
    </div>
  `.trim();

  return { subject, text, html };
}

export async function sendPasswordResetEmail(params: {
  to: string;
  resetUrl: string;
}): Promise<SendResetEmailResult> {
  const { subject, text, html } = buildResetEmailContent(params.to, params.resetUrl);

  // 1. Custom SMTP (e.g. Gmail SMTP, Microsoft 365, custom mail server)
  const smtpHost = process.env.SMTP_HOST;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = (process.env.SMTP_PASSWORD || process.env.SMTP_PASS || "").replace(/\s+/g, "");
  if (smtpHost && smtpUser && smtpPass) {
    try {
      const port = Number(process.env.SMTP_PORT || 465);
      const secure = port === 465;
      const smtpFrom =
        process.env.EMAIL_FROM || `Galactic 3D HRMS <${smtpUser}>`;

      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port,
        secure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      await transporter.sendMail({
        from: smtpFrom,
        to: params.to,
        subject,
        text,
        html,
      });

      return { delivered: true, provider: "smtp" };
    } catch (err: any) {
      return {
        delivered: false,
        provider: "smtp",
        reason: "DELIVERY_FAILED",
        error: err?.message || "Failed to send email via SMTP.",
      };
    }
  }

  const from = process.env.EMAIL_FROM || "Galactic 3D HRMS <onboarding@resend.dev>";

  // 2. Resend HTTP API
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [params.to],
          subject,
          html,
          text,
        }),
      });

      if (!response.ok) {
        const body = await response.text();
        return {
          delivered: false,
          provider: "resend",
          reason: "DELIVERY_FAILED",
          error: `Resend API error (${response.status}): ${body}`,
        };
      }

      return { delivered: true, provider: "resend" };
    } catch (err: any) {
      return {
        delivered: false,
        provider: "resend",
        reason: "DELIVERY_FAILED",
        error: err?.message || "Failed to connect to Resend API.",
      };
    }
  }

  // 3. Brevo HTTP API
  const brevoKey = process.env.BREVO_API_KEY;
  if (brevoKey) {
    try {
      const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": brevoKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sender: { email: process.env.EMAIL_FROM || "no-reply@galactic-3d.com", name: "Galactic 3D HRMS" },
          to: [{ email: params.to }],
          subject,
          htmlContent: html,
          textContent: text,
        }),
      });

      if (!response.ok) {
        const body = await response.text();
        return {
          delivered: false,
          provider: "brevo",
          reason: "DELIVERY_FAILED",
          error: `Brevo API error (${response.status}): ${body}`,
        };
      }

      return { delivered: true, provider: "brevo" };
    } catch (err: any) {
      return {
        delivered: false,
        provider: "brevo",
        reason: "DELIVERY_FAILED",
        error: err?.message || "Failed to connect to Brevo API.",
      };
    }
  }

  // 4. Generic Webhook
  const webhookUrl = process.env.EMAIL_WEBHOOK_URL;
  if (webhookUrl) {
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (process.env.EMAIL_WEBHOOK_AUTH) {
        headers.Authorization = process.env.EMAIL_WEBHOOK_AUTH;
      }
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers,
        body: JSON.stringify({
          to: params.to,
          from,
          subject,
          html,
          text,
          resetUrl: params.resetUrl,
        }),
      });

      if (!response.ok) {
        const body = await response.text();
        return {
          delivered: false,
          provider: "webhook",
          reason: "DELIVERY_FAILED",
          error: `Email webhook error (${response.status}): ${body}`,
        };
      }

      return { delivered: true, provider: "webhook" };
    } catch (err: any) {
      return {
        delivered: false,
        provider: "webhook",
        reason: "DELIVERY_FAILED",
        error: err?.message || "Failed to call email webhook.",
      };
    }
  }

  return {
    delivered: false,
    reason: "EMAIL_NOT_CONFIGURED",
  };
}
