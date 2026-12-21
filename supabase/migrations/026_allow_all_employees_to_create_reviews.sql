DROP POLICY IF EXISTS "Interns and admins can create their own weekly reviews"
    ON public.intern_weekly_reviews;
DROP POLICY IF EXISTS "Employees and admins can create their own weekly reviews"
    ON public.intern_weekly_reviews;

CREATE POLICY "Employees and admins can create their own weekly reviews"
    ON public.intern_weekly_reviews FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1
            FROM public.employees AS owner
            WHERE owner.id = intern_weekly_reviews.intern_employee_id
              AND owner.user_id = auth.uid()
              AND owner.is_active = TRUE
        )
        AND EXISTS (
            SELECT 1
            FROM public.employees AS mentor
            WHERE mentor.id = intern_weekly_reviews.mentor_employee_id
              AND mentor.is_active = TRUE
        )
        AND (
            intern_weekly_reviews.intern_employee_id
                <> intern_weekly_reviews.mentor_employee_id
            OR public.auth_is_admin()
        )
        AND intern_weekly_reviews.mentor_data = '{}'::JSONB
    );

DROP POLICY IF EXISTS "Interns mentors and admins can update weekly reviews"
    ON public.intern_weekly_reviews;
DROP POLICY IF EXISTS "Employees mentors and admins can update weekly reviews"
    ON public.intern_weekly_reviews;

CREATE POLICY "Employees mentors and admins can update weekly reviews"
    ON public.intern_weekly_reviews FOR UPDATE
    TO authenticated
    USING (
        public.auth_is_admin()
        OR EXISTS (
            SELECT 1
            FROM public.employees AS owner
            WHERE owner.id = intern_weekly_reviews.intern_employee_id
              AND owner.user_id = auth.uid()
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
            FROM public.employees AS owner
            WHERE owner.id = intern_weekly_reviews.intern_employee_id
              AND owner.user_id = auth.uid()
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
    SELECT e.id
      INTO v_employee_id
      FROM public.employees AS e
     WHERE e.user_id = auth.uid()
       AND e.is_active = TRUE
     LIMIT 1;

    IF v_employee_id IS NULL THEN
        RAISE EXCEPTION 'An active employee record is required to manage weekly reviews.';
    END IF;

    IF TG_OP = 'INSERT' THEN
        IF NEW.intern_employee_id <> v_employee_id
           OR NEW.mentor_data <> '{}'::JSONB THEN
            RAISE EXCEPTION 'Employees can only create their own weekly review.';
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
        IF v_employee_id = OLD.intern_employee_id
           OR NEW.intern_data IS NOT DISTINCT FROM OLD.intern_data THEN
            RETURN NEW;
        END IF;

        RAISE EXCEPTION 'HR/Admin users can only edit their own Sections 01–04 and Sections 05–07.';
    END IF;

    IF v_employee_id = OLD.intern_employee_id
       AND NEW.mentor_data IS NOT DISTINCT FROM OLD.mentor_data THEN
        RETURN NEW;
    END IF;

    IF v_employee_id = OLD.mentor_employee_id
       AND NEW.intern_data IS NOT DISTINCT FROM OLD.intern_data THEN
        RETURN NEW;
    END IF;

    RAISE EXCEPTION 'Employees can only edit Sections 01–04; assigned Mentors can only edit Sections 05–07.';
END;
$$;
