"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Lock, Eye, EyeOff, CheckCircle2, ArrowRight, AlertCircle } from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { AuthService } from "@/features/auth/auth.service";
import { createClient } from "@/lib/supabase/client";

function formatSupabaseRecoveryError(rawError: string, errorCode?: string | null): string {
  const normalized = `${errorCode || ""} ${rawError}`.toLowerCase();
  if (
    normalized.includes("code verifier") ||
    normalized.includes("pkce") ||
    normalized.includes("verifier not found")
  ) {
    return "This reset link was opened in a different browser or its session storage was cleared. Request a new link and open it in the same browser.";
  }
  if (
    normalized.includes("expired") ||
    normalized.includes("otp_expired") ||
    normalized.includes("already") ||
    normalized.includes("used") ||
    normalized.includes("invalid") ||
    normalized.includes("access_denied")
  ) {
    return "This password reset link is invalid, expired, or has already been used. Please request a new one.";
  }
  return rawError || "This password reset link is invalid or expired. Please request a new one.";
}

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const code = searchParams.get("code") || "";
  const tokenHash = searchParams.get("token_hash") || "";
  const tokenType = searchParams.get("type") || "";
  const urlError =
    searchParams.get("error_description") || searchParams.get("error") || "";
  const urlErrorCode = searchParams.get("error_code");

  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [verifyingSession, setVerifyingSession] = React.useState(true);
  const [recoveryEmail, setRecoveryEmail] = React.useState<string | null>(null);
  const [linkError, setLinkError] = React.useState("");
  const [success, setSuccess] = React.useState(false);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    let cancelled = false;
    const supabase = createClient();

    if (!supabase) {
      setLinkError(
        "Supabase Auth is not configured. Please check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
      );
      setVerifyingSession(false);
      return;
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (cancelled) return;
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session?.user)) {
        setRecoveryEmail(session?.user?.email || null);
        setLinkError("");
        setVerifyingSession(false);
      }
    });

    async function validateRecoverySession() {
      setVerifyingSession(true);
      try {
        const hashParams =
          typeof window !== "undefined" && window.location.hash
            ? new URLSearchParams(window.location.hash.replace(/^#/, ""))
            : null;
        const hashError =
          hashParams?.get("error_description") || hashParams?.get("error") || "";
        const hashErrorCode = hashParams?.get("error_code");

        if (urlError || hashError) {
          if (!cancelled) {
            setLinkError(
              formatSupabaseRecoveryError(urlError || hashError, urlErrorCode || hashErrorCode)
            );
          }
          return;
        }

        if (tokenHash) {
          if (tokenType !== "recovery") {
            setLinkError(
              "This password reset link is invalid, expired, or has already been used. Please request a new one."
            );
            return;
          }

          const { data, error: verifyError } = await supabase!.auth.verifyOtp({
            token_hash: tokenHash,
            type: "recovery",
          });
          if (!cancelled) {
            if (verifyError) {
              setLinkError(formatSupabaseRecoveryError(verifyError.message));
            } else if (data?.user) {
              setRecoveryEmail(data.user.email || null);
            } else {
              setLinkError(
                "This password reset link is invalid, expired, or has already been used. Please request a new one."
              );
            }
          }
          return;
        }

        if (code) {
          const { data, error: exchangeError } =
            await supabase!.auth.exchangeCodeForSession(code);
          if (!cancelled) {
            if (exchangeError) {
              setLinkError(formatSupabaseRecoveryError(exchangeError.message));
            } else if (data?.user) {
              setRecoveryEmail(data.user.email || null);
            } else {
              setLinkError(
                "This password reset link is invalid, expired, or has already been used. Please request a new one."
              );
            }
          }
          return;
        }

        const { data } = await supabase!.auth.getSession();
        if (!cancelled) {
          if (data?.session?.user) {
            setRecoveryEmail(data.session.user.email || null);
          } else if (!hashParams?.get("access_token")) {
            setLinkError(
              "This password reset link is invalid, expired, or has already been used. Please request a new one."
            );
          }
        }
      } catch {
        if (!cancelled) {
          setLinkError("Unable to verify password reset link. Please request a new one.");
        }
      } finally {
        if (!cancelled) {
          setVerifyingSession(false);
        }
      }
    }

    validateRecoverySession();
    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [code, tokenHash, tokenType, urlError, urlErrorCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await AuthService.updatePassword(password);
      await AuthService.signOut();
      setSuccess(true);
    } catch (err: any) {
      setError(err?.message || "Failed to update password.");
    } finally {
      setLoading(false);
    }
  };

  if (verifyingSession) {
    return (
      <div className="py-6 text-center text-xs text-muted-foreground space-y-2">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        <p>Verifying reset link...</p>
      </div>
    );
  }

  if (linkError) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{linkError}</span>
        </div>
        <div className="text-center">
          <Link
            href="/forgot-password"
            className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover transition-colors"
          >
            Request New Reset Link
          </Link>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-center space-y-3">
        <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto" />
        <p className="text-xs font-semibold text-foreground">Password Successfully Updated</p>
        <p className="text-[11px] text-muted-foreground">
          Your password has been updated. You may now sign in with your new password.
        </p>
        <div className="pt-2">
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-sm transition-colors"
          >
            <span>Continue to Sign In</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {recoveryEmail && (
        <p className="text-[11px] text-center text-muted-foreground">
          Resetting password for <span className="font-mono text-foreground">{recoveryEmail}</span>
        </p>
      )}

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-foreground">New Password</label>
        <div className="relative">
          <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type={showPassword ? "text" : "password"}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full pl-9 pr-10 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-foreground">Confirm New Password</label>
        <div className="relative">
          <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type={showPassword ? "text" : "password"}
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-2.5 px-4 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-md shadow-primary/20 transition-all disabled:opacity-50"
      >
        {loading ? "Updating..." : "Save New Password"}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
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
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Set New Password</h1>
            <p className="text-xs text-muted-foreground">
              Configure your secure corporate access credentials.
            </p>
          </div>

          <React.Suspense
            fallback={
              <div className="py-6 text-center text-xs text-muted-foreground">
                Loading reset form...
              </div>
            }
          >
            <ResetPasswordForm />
          </React.Suspense>
        </div>
      </div>

      <div className="text-center text-[11px] text-muted-foreground">
        Galactic 3D Additive Manufacturing Pvt Ltd • Security Compliance
      </div>
    </div>
  );
}
