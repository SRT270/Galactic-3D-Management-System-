-- Persist notifications across logins and allow recipients to manage their own.
ALTER TABLE public.notifications
    ADD COLUMN IF NOT EXISTS legacy_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS uq_notifications_legacy_id
    ON public.notifications (legacy_id);

DROP POLICY IF EXISTS "Users can create notifications for themselves or HR alerts"
    ON public.notifications;

CREATE POLICY "Users can create notifications for themselves or HR alerts"
    ON public.notifications FOR INSERT
    TO authenticated
    WITH CHECK (
        public.auth_is_admin()
        OR recipient_id = auth.uid()
        OR recipient_id IN (
            SELECT id
            FROM public.profiles
            WHERE role = 'ADMIN'
        )
    );

DROP POLICY IF EXISTS "Users can delete their own notifications"
    ON public.notifications;

CREATE POLICY "Users can delete their own notifications"
    ON public.notifications FOR DELETE
    TO authenticated
    USING (recipient_id = auth.uid());
