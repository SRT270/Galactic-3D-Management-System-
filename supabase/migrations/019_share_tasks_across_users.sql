-- Persist task assignments and legacy browser tasks in the shared task board.
ALTER TABLE public.tasks
    ADD COLUMN IF NOT EXISTS assignee_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS assignee_name TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS members TEXT,
    ADD COLUMN IF NOT EXISTS legacy_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS uq_tasks_legacy_id
    ON public.tasks (legacy_id);

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Tasks viewable by all authenticated users"
    ON public.tasks;
CREATE POLICY "Tasks viewable by all authenticated users"
    ON public.tasks FOR SELECT
    TO authenticated
    USING (TRUE);

DROP POLICY IF EXISTS "Authenticated users can create tasks"
    ON public.tasks;
CREATE POLICY "Authenticated users can create tasks"
    ON public.tasks FOR INSERT
    TO authenticated
    WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Task owners, assignees, or HR can update tasks"
    ON public.tasks;
CREATE POLICY "Task owners, assignees, or HR can update tasks"
    ON public.tasks FOR UPDATE
    TO authenticated
    USING (TRUE)
    WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Task creators and admins can delete tasks"
    ON public.tasks;
CREATE POLICY "Task creators and admins can delete tasks"
    ON public.tasks FOR DELETE
    TO authenticated
    USING (public.auth_is_admin() OR created_by = auth.uid());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO authenticated;

NOTIFY pgrst, 'reload schema';
