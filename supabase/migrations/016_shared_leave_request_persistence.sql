-- Persist and safely import previously browser-only leave requests.
ALTER TABLE public.leave_requests
    ADD COLUMN IF NOT EXISTS legacy_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS uq_leave_requests_legacy_id
    ON public.leave_requests (legacy_id);

-- Admins can view all requests; employees can view only their own.
DROP POLICY IF EXISTS "Users can view own leave requests or HR can view all"
    ON public.leave_requests;

CREATE POLICY "Employees view own leave requests and admins view all"
    ON public.leave_requests FOR SELECT
    TO authenticated
    USING (
        public.auth_is_admin()
        OR employee_id IN (
            SELECT id
            FROM public.employees
            WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Only HR/Admin can delete leave requests"
    ON public.leave_requests;

CREATE POLICY "Only HR/Admin can delete leave requests"
    ON public.leave_requests FOR DELETE
    TO authenticated
    USING (public.auth_is_admin());
