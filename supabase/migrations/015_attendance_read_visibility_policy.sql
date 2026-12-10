-- Admins can review every attendance record; employees can read only their own.
DROP POLICY IF EXISTS "Attendance viewable by authenticated users"
    ON public.attendance;

CREATE POLICY "Employees view own attendance and admins view all"
    ON public.attendance FOR SELECT
    TO authenticated
    USING (
        public.auth_is_admin()
        OR employee_id IN (
            SELECT id
            FROM public.employees
            WHERE user_id = auth.uid()
        )
    );
