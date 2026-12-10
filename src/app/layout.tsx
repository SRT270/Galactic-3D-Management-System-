import type { Metadata } from "next";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/features/auth/auth-context";
import { GlobalErrorHandler } from "@/components/GlobalErrorHandler";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "Galactic 3D | Internal HRMS & Team Management",
  description:
    "Enterprise Human Resource & Additive Manufacturing Workforce Management System for Galactic 3D.",
  icons: {
    icon: "/favicon.ico",
  },
};

import Head from 'next/head';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <Head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#D32F2F" />
        <link rel="apple-touch-icon" href="/images/galactic-logo-192.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      </Head>
      <body className="font-sans min-h-screen bg-background text-foreground">
        <ServiceWorkerRegister />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <GlobalErrorHandler />
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
