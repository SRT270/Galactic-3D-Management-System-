"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Mail, CheckCircle2 } from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [submitted, setSubmitted] = React.useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      setSubmitted(true);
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
              Enter your corporate email address to receive secure reset instructions.
            </p>
          </div>

          {submitted ? (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-center space-y-2">
              <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto" />
              <p className="text-xs font-semibold text-foreground">Recovery Link Dispatched</p>
              <p className="text-[11px] text-muted-foreground">
                If an authorized employee account matches <span className="font-mono text-foreground">{email}</span>, a reset link has been dispatched.
              </p>
              <div className="pt-2">
                <Link href="/login" className="text-xs font-bold text-primary hover:underline">
                  Back to Login
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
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
                className="w-full py-2.5 px-4 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-md shadow-primary/20 transition-all"
              >
                Send Reset Instructions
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
