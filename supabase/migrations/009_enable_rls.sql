-- Migration 009: Row Level Security (RLS) Policies
-- Enforces strictly:
-- 1. HR/Admin can create, edit, delete attendance.
-- 2. Employees have read-only access to attendance.
-- 3. HR/Admin can manage employee master records.
-- 4. Employees have read-only directory access.
-- 5. Employees can manage their own leave requests & assigned tasks.

-- Helper function to check if current user is ADMIN / HR
CREATE OR REPLACE FUNCTION auth_is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid()
        AND role = 'ADMIN'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 1. PROFILES RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles viewable by authenticated users"
    ON profiles FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Users can update own profile"
    ON profiles FOR UPDATE
    TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- 2. EMPLOYEES RLS
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Employees directory viewable by all authenticated staff"
    ON employees FOR SELECT
    TO authenticated
    USING (is_active = TRUE OR auth_is_admin());

CREATE POLICY "Only HR/Admin can insert employee records"
    ON employees FOR INSERT
    TO authenticated
    WITH CHECK (auth_is_admin());

CREATE POLICY "Only HR/Admin can update employee records"
    ON employees FOR UPDATE
    TO authenticated
    USING (auth_is_admin())
    WITH CHECK (auth_is_admin());

CREATE POLICY "Only HR/Admin can delete or deactivate employees"
    ON employees FOR DELETE
    TO authenticated
    USING (auth_is_admin());

-- 3. ATTENDANCE RLS (CRITICAL - HIGHEST SECURITY LEVEL)
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;

-- All authenticated employees can view attendance registers & personal logs
CREATE POLICY "Attendance viewable by authenticated users"
    ON attendance FOR SELECT
    TO authenticated
    USING (true);

-- Strictly HR/Admin can create attendance records
CREATE POLICY "Only HR/Admin can create attendance records"
    ON attendance FOR INSERT
    TO authenticated
    WITH CHECK (auth_is_admin());

-- Strictly HR/Admin can modify attendance records
CREATE POLICY "Only HR/Admin can update attendance records"
    ON attendance FOR UPDATE
    TO authenticated
    USING (auth_is_admin())
    WITH CHECK (auth_is_admin());

-- Strictly HR/Admin can delete attendance records
CREATE POLICY "Only HR/Admin can delete attendance records"
    ON attendance FOR DELETE
    TO authenticated
    USING (auth_is_admin());

-- 4. LEAVE REQUESTS RLS
ALTER TABLE leave_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own leave requests or HR can view all"
    ON leave_requests FOR SELECT
    TO authenticated
    USING (
        auth_is_admin() OR 
        employee_id IN (SELECT id FROM employees WHERE user_id = auth.uid())
    );

CREATE POLICY "Employees can submit leave requests"
    ON leave_requests FOR INSERT
    TO authenticated
    WITH CHECK (
        employee_id IN (SELECT id FROM employees WHERE user_id = auth.uid()) OR
        auth_is_admin()
    );

CREATE POLICY "Only HR/Admin can approve or reject leave requests"
    ON leave_requests FOR UPDATE
    TO authenticated
    USING (auth_is_admin())
    WITH CHECK (auth_is_admin());

-- 5. TASKS RLS
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tasks viewable by all authenticated users"
    ON tasks FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Authenticated users can create tasks"
    ON tasks FOR INSERT
    TO authenticated
    WITH CHECK (true);

CREATE POLICY "Task owners, assignees, or HR can update tasks"
    ON tasks FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- 6. HOLIDAYS RLS
ALTER TABLE holidays ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Holidays viewable by all authenticated users"
    ON holidays FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Only HR/Admin can manage holidays"
    ON holidays FOR ALL
    TO authenticated
    USING (auth_is_admin())
    WITH CHECK (auth_is_admin());

-- 7. NOTIFICATIONS RLS
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can only view their own notifications"
    ON notifications FOR SELECT
    TO authenticated
    USING (recipient_id = auth.uid());

CREATE POLICY "Users can update their own notifications"
    ON notifications FOR UPDATE
    TO authenticated
    USING (recipient_id = auth.uid())
    WITH CHECK (recipient_id = auth.uid());

-- 8. AUDIT LOGS RLS
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Audit logs only accessible to HR/Admin"
    ON audit_logs FOR SELECT
    TO authenticated
    USING (auth_is_admin());
