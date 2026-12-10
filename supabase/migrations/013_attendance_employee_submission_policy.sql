-- Allow employees to submit the second punch after HR has approved the first one.
DROP POLICY IF EXISTS "Employees can update their pending attendance submissions"
    ON public.attendance;

CREATE POLICY "Employees can update their pending attendance submissions"
    ON public.attendance FOR UPDATE
    TO authenticated
    USING (
        employee_id IN (SELECT id FROM public.employees WHERE user_id = auth.uid())
        AND (
            time_approval_status = 'PENDING'
            OR (
                login_approval_status = 'APPROVED'
                AND logout_approval_status = 'NOT_SUBMITTED'
            )
            OR (
                logout_approval_status = 'APPROVED'
                AND login_approval_status = 'NOT_SUBMITTED'
            )
        )
    )
    WITH CHECK (
        employee_id IN (SELECT id FROM public.employees WHERE user_id = auth.uid())
        AND time_approval_status = 'PENDING'
    );
