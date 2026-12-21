# Galactic 3D – Internal HRMS & Team Management Platform

A modern, secure, and production‑ready Human Resource Management System built for **Galactic 3D Pvt Ltd**. The app replaces legacy spreadsheet‑based processes with a web‑first workflow while keeping the familiar tabular UI for attendance, leave, and task management.

---

## 🎯 Project Purpose
- Centralised employee directory and role‑based dashboards.
- Attendance tracking with **Office**, **WFH**, and **Leave** modes.
- Leave requests, approvals, and audit trails.
- Kanban‑style task board split by department.
- Intern weekly reviews with separate intern and mentor editing.
- Exportable reports (CSV/Excel) for HR analytics.
- Real‑time notifications and theming (light/dark/system).

---

## 🏗️ Technical Overview
- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, Lucide React.
- **State & Theme:** `next-themes` for light/dark/system mode.
- **Data & Auth:** Supabase PostgreSQL with Row‑Level Security (RLS).
- **Local demo mode:** Set `NEXT_PUBLIC_ENABLE_DEMO_MODE=true` only when Supabase is not configured; demo profiles are disabled by default.
- **Charts & Export:** Recharts for visual dashboards, SheetJS (`xlsx`) for spreadsheet exports.
- **Deployment‑Ready:** Pre‑configured for Vercel edge hosting (one‑click deploy).

---

## 🔐 Role‑Based Access Model
| Module | ADMIN / HR | EMPLOYEE |
|---|---|---|
| Dashboard (`/dashboard`) | Full metrics & analytics | Personal overview |
| My Day (`/my-day`) | Full access | Personal workspace |
| Employee Directory (`/employees`) | Add / Edit / Deactivate | View active colleagues |
| Attendance Register (`/attendance`) | Edit / Delete / Log | Read‑only |
| Intern Weekly Review (`/intern-weekly-review`) | Create own review; view all reviews; edit own Sections 01–04 and all Sections 05–07 | Create and edit own Sections 01–04; view own review |
| Leave Management (`/leave`) | Approve / Reject | Apply & view balance |
| Task Management (`/tasks`) | Create / Assign / Manage | Create & update own tasks |
| Reports (`/reports`) | Full analytics & exports | Export own data |
| Holiday Calendar (`/holidays`) | Manage holidays | View calendar |
| Notifications (`/notifications`) | System alerts & approvals | Personal alerts |
| Settings (`/settings`) | Admin & personal settings | Personal settings |

---

## 🎨 Brand Identity & Design Tokens
- **Logos:** `public/images/galactic-logo.svg` (dark) & `galactic-logo-white.svg` (light).
- **Primary Color:** Galactic Engineering Crimson (`#D32F2F`).
- **Accent Colors:** Deep Sintered Red, Laser Red, Emerald Green (Office), Electric Blue (WFH), Amber (Leave).
- **Typography & Icons:** Consistent across light/dark themes using Tailwind utilities and Lucide icons.

---

## 📦 Project Structure (high‑level)
```
src/
  app/                # Next.js app router pages
  components/         # UI building blocks
  features/           # Domain services (auth, employee, attendance…)
  lib/                # Supabase client & utilities
public/
  images/             # Brand assets
supabase/
  migrations/         # SQL schema migrations
  seed.sql            # Initial demo data
```

---

## ✅ Quality Assurance
- Comprehensive Jest test suite covering authentication, role permissions, database migrations, and business logic (71 tests, 100% pass).
- TypeScript strict mode ensures compile‑time safety.

---

*© 2026 Galactic 3D Pvt Ltd – Metal 3D Printing & Additive Manufacturing Center, Bangalore, India.*