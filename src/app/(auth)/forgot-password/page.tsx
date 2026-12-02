"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Mail, CheckCircle2, AlertCircle, ExternalLink, AlertTriangle } from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { AuthService } from "@/features/auth/auth.service";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [result, setResult] = React.useState<{
    sent: boolean;
    provider?: string;
    reason?: string;
    demoResetUrl?: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await AuthService.resetPassword(email);
      setResult(res);
    } catch (err: any) {
      setError(err?.message || "Failed to send recovery instructions.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between p-4 sm:p-8">
      <div className="flex items-center justify-between max-w-6xl w-full mx-auto">
        <Link href="/login" className="flex items-center gap-2">
          <Image
            src="/images/galactic-logo-white.svg"
            alt="Galactic 3D Logo"
            width={140}
            height={36}
            className="hidden dark:block object-contain"
          />
          <Image
            src="/images/galactic-logo.svg"
            alt="Galactic 3D Logo"
            width={140}
            height={36}
            className="block dark:hidden object-contain"
          />
        </Link>
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md mx-auto my-8">
        <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-xl space-y-6">
          <div className="space-y-1.5 text-center">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Reset Password</h1>
            <p className="text-xs text-muted-foreground">
              Enter your email address to receive secure reset instructions.
            </p>
          </div>

          {result?.sent ? (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-center space-y-2.5">
              <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto" />
              <p className="text-xs font-semibold text-foreground">Recovery Link Sent</p>
              <p className="text-[11px] text-muted-foreground">
                A password reset link has been sent to{" "}
                <span className="font-mono text-foreground">{email.trim().toLowerCase()}</span>.
                Please check your inbox and spam folder.
              </p>
              <div className="pt-2">
                <Link href="/login" className="text-xs font-bold text-primary hover:underline">
                  Back to Login
                </Link>
              </div>
            </div>
          ) : result && !result.sent ? (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="space-y-1 text-left">
                  <p className="text-xs font-semibold text-foreground">
                    Email Delivery Not Configured
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    No email provider is configured in <span className="font-mono">.env.local</span>{" "}
                    (<span className="font-mono">RESEND_API_KEY</span>,{" "}
                    <span className="font-mono">BREVO_API_KEY</span>, or Supabase Auth), so an email
                    could not be sent to your inbox.
                  </p>
                </div>
              </div>

              {result.demoResetUrl && (
                <div className="pt-1 space-y-2 text-center">
                  <p className="text-[10px] font-mono text-muted-foreground uppercase">
                    Local Demo Single-Use Reset Link (Expires in 15 min)
                  </p>
                  <Link
                    href={result.demoResetUrl}
                    className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-sm transition-colors"
                  >
                    <span>Reset Password Now</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}

              <div className="text-center pt-1">
                <Link href="/login" className="text-xs font-bold text-primary hover:underline">
                  Back to Login
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="username@galactic-3d.com"
                    className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-md shadow-primary/20 transition-all disabled:opacity-50"
              >
                {loading ? "Sending..." : "Send Reset Instructions"}
              </button>

              <div className="text-center pt-2">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Return to Sign In</span>
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>

      <div className="text-center text-[11px] text-muted-foreground">
        Galactic 3D Additive Manufacturing Pvt Ltd • Internal Access Only
      </div>
    </div>
  );
}
