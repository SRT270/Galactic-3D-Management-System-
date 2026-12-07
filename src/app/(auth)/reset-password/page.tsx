"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Lock, Eye, EyeOff, CheckCircle2, ArrowRight, AlertCircle } from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { AuthService } from "@/features/auth/auth.service";
import { createClient } from "@/lib/supabase/client";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const code = searchParams.get("code") || "";
  const urlError =
    searchParams.get("error_description") || searchParams.get("error") || "";

  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [verifyingToken, setVerifyingToken] = React.useState(true);
  const [tokenEmail, setTokenEmail] = React.useState<string | null>(null);
  const [tokenError, setTokenError] = React.useState("");
  const [success, setSuccess] = React.useState(false);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    let cancelled = false;
    const supabase = createClient();
    let subscription: { unsubscribe: () => void } | null = null;

    if (supabase) {
      const { data } = supabase.auth.onAuthStateChange((event, session) => {
        if (cancelled) return;
        if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session?.user)) {
          setTokenEmail(session?.user?.email || null);
          setTokenError("");
          setVerifyingToken(false);
        }
      });
      subscription = data.subscription;
    }

    async function verify() {
      setVerifyingToken(true);
      try {
        // Check hash errors or query errors returned by Supabase Auth
        const hashParams =
          typeof window !== "undefined" && window.location.hash
            ? new URLSearchParams(window.location.hash.replace(/^#/, ""))
            : null;
        const hashError =
          hashParams?.get("error_description") || hashParams?.get("error") || "";
        const combinedError = urlError || hashError;
        if (combinedError) {
          if (!cancelled) {
            setTokenError(combinedError);
          }
          return;
        }

        if (code) {
          if (supabase) {
            const { data, error: exchangeError } =
              await supabase.auth.exchangeCodeForSession(code);
            if (!cancelled) {
              if (exchangeError) {
                setTokenError(
                  exchangeError.message || "Invalid or expired recovery link."
                );
              } else if (data?.user?.email) {
                setTokenEmail(data.user.email);
              }
            }
          }
          return;
        }

        if (token) {
          const res = await fetch(
            `/api/auth/reset-password?token=${encodeURIComponent(token)}`
          );
          const data = await res.json();
          if (!cancelled) {
            if (!res.ok || !data?.valid) {
              setTokenError(data?.error || "Invalid or expired reset link.");
            } else {
              setTokenEmail(data.email);
            }
          }
          return;
        }

        // Check existing Supabase recovery/auth session (e.g. implicit hash recovery)
        if (supabase) {
          const { data } = await supabase.auth.getSession();
          if (!cancelled) {
            if (data?.session?.user) {
              setTokenEmail(data.session.user.email || null);
            } else if (!hashParams?.get("access_token")) {
              setTokenError(
                "Invalid or expired password reset link. Please request a new one."
              );
            }
          }
        }
      } catch {
        if (!cancelled) {
          setTokenError("Unable to verify reset link.");
        }
      } finally {
        if (!cancelled) {
          setVerifyingToken(false);
        }
      }
    }

    verify();
    return () => {
      cancelled = true;
      subscription?.unsubscribe();
    };
  }, [token, code, urlError]);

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
      if (token) {
        const consumeRes = await fetch("/api/auth/reset-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, newPassword: password }),
        });
        const consumeData = await consumeRes.json();
        if (!consumeRes.ok || !consumeData?.valid || !consumeData?.email) {
          throw new Error(consumeData?.error || "Reset link is invalid or expired.");
        }
        if (consumeData.supabaseUpdated) {
          try {
            await AuthService.resetPasswordWithEmailToken(consumeData.email, password);
          } catch {}
        } else {
          await AuthService.resetPasswordWithEmailToken(consumeData.email, password);
        }
      } else {
        await AuthService.updatePassword(password);
      }
      setSuccess(true);
    } catch (err: any) {
      setError(err?.message || "Failed to update password.");
    } finally {
      setLoading(false);
    }
  };

  if (verifyingToken) {
    return (
      <div className="py-6 text-center text-xs text-muted-foreground space-y-2">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        <p>Verifying reset link...</p>
      </div>
    );
  }

  if (tokenError) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{tokenError}</span>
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
          Your credentials have been securely stored. You may now sign in.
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
      {tokenEmail && (
        <p className="text-[11px] text-center text-muted-foreground">
          Resetting password for <span className="font-mono text-foreground">{tokenEmail}</span>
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
