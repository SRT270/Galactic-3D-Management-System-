DROP POLICY IF EXISTS "Interns mentors and admins can view weekly reviews"
    ON public.intern_weekly_reviews;
DROP POLICY IF EXISTS "Interns and admins can view weekly reviews"
    ON public.intern_weekly_reviews;

CREATE POLICY "Interns mentors and admins can view weekly reviews"
    ON public.intern_weekly_reviews FOR SELECT
    TO authenticated
    USING (
        public.auth_is_admin()
        OR EXISTS (
            SELECT 1
            FROM public.employees AS intern
            WHERE intern.id = intern_weekly_reviews.intern_employee_id
              AND intern.user_id = auth.uid()
        )
        OR EXISTS (
            SELECT 1
            FROM public.employees AS mentor
            WHERE mentor.id = intern_weekly_reviews.mentor_employee_id
              AND mentor.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Interns mentors and admins can update weekly reviews"
    ON public.intern_weekly_reviews;
DROP POLICY IF EXISTS "Interns and admins can update weekly reviews"
    ON public.intern_weekly_reviews;

CREATE POLICY "Interns mentors and admins can update weekly reviews"
    ON public.intern_weekly_reviews FOR UPDATE
    TO authenticated
    USING (
        public.auth_is_admin()
        OR EXISTS (
            SELECT 1
            FROM public.employees AS intern
            WHERE intern.id = intern_weekly_reviews.intern_employee_id
              AND intern.user_id = auth.uid()
              AND intern.employment_type = 'Intern'
        )
        OR EXISTS (
            SELECT 1
            FROM public.employees AS mentor
            WHERE mentor.id = intern_weekly_reviews.mentor_employee_id
              AND mentor.user_id = auth.uid()
        )
    )
    WITH CHECK (
        public.auth_is_admin()
        OR EXISTS (
            SELECT 1
            FROM public.employees AS intern
            WHERE intern.id = intern_weekly_reviews.intern_employee_id
              AND intern.user_id = auth.uid()
              AND intern.employment_type = 'Intern'
        )
        OR EXISTS (
            SELECT 1
            FROM public.employees AS mentor
            WHERE mentor.id = intern_weekly_reviews.mentor_employee_id
              AND mentor.user_id = auth.uid()
        )
    );

CREATE OR REPLACE FUNCTION public.protect_intern_weekly_review_sections()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_employee_id UUID;
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF public.auth_is_admin() THEN
            RAISE EXCEPTION 'HR/Admin users cannot create intern weekly reviews.';
        END IF;

        SELECT e.id
          INTO v_employee_id
          FROM public.employees AS e
         WHERE e.user_id = auth.uid()
           AND e.is_active = TRUE
         LIMIT 1;

        IF NEW.intern_employee_id <> v_employee_id
           OR NOT EXISTS (
               SELECT 1
               FROM public.employees AS intern
               WHERE intern.id = v_employee_id
                 AND intern.employment_type = 'Intern'
           )
           OR NEW.mentor_data <> '{}'::JSONB THEN
            RAISE EXCEPTION 'Only interns can create their own intern weekly review.';
        END IF;
        RETURN NEW;
    END IF;

    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.intern_employee_id IS DISTINCT FROM OLD.intern_employee_id
       OR NEW.mentor_employee_id IS DISTINCT FROM OLD.mentor_employee_id
       OR NEW.review_date IS DISTINCT FROM OLD.review_date
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
        RAISE EXCEPTION 'Review details cannot be reassigned or changed.';
    END IF;

    IF public.auth_is_admin() THEN
        IF NEW.intern_data IS NOT DISTINCT FROM OLD.intern_data THEN
            RETURN NEW;
        END IF;

        RAISE EXCEPTION 'HR/Admin users can only edit Sections 05–07.';
    END IF;

    SELECT e.id
      INTO v_employee_id
      FROM public.employees AS e
     WHERE e.user_id = auth.uid()
       AND e.is_active = TRUE
     LIMIT 1;

    IF v_employee_id IS NULL THEN
        RAISE EXCEPTION 'An active employee record is required to edit intern weekly reviews.';
    END IF;

    IF v_employee_id = OLD.intern_employee_id
       AND NEW.mentor_data IS NOT DISTINCT FROM OLD.mentor_data THEN
        RETURN NEW;
    END IF;

    IF v_employee_id = OLD.mentor_employee_id
       AND NEW.intern_data IS NOT DISTINCT FROM OLD.intern_data THEN
        RETURN NEW;
    END IF;

    RAISE EXCEPTION 'Interns can only edit Sections 01–04; assigned Mentors can only edit Sections 05–07.';
END;
$$;
