CREATE TABLE public.intern_weekly_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    intern_employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
    mentor_employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE RESTRICT,
    review_date DATE NOT NULL CHECK (EXTRACT(ISODOW FROM review_date) = 4),
    intern_data JSONB NOT NULL,
    mentor_data JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_intern_weekly_review_date UNIQUE (intern_employee_id, review_date),
    CONSTRAINT ck_intern_weekly_review_mentor CHECK (intern_employee_id <> mentor_employee_id)
);

CREATE INDEX idx_intern_weekly_reviews_mentor
    ON public.intern_weekly_reviews(mentor_employee_id, review_date DESC);

ALTER TABLE public.intern_weekly_reviews ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.intern_weekly_reviews FROM anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.intern_weekly_reviews TO authenticated;
GRANT UPDATE (intern_data, mentor_data) ON TABLE public.intern_weekly_reviews TO authenticated;

CREATE POLICY "Interns and admins can view weekly reviews"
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
    );

CREATE POLICY "Interns can create their own weekly reviews"
    ON public.intern_weekly_reviews FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1
            FROM public.employees AS intern
            WHERE intern.id = intern_weekly_reviews.intern_employee_id
              AND intern.user_id = auth.uid()
              AND intern.employment_type = 'Intern'
              AND intern.is_active = TRUE
        )
        AND EXISTS (
            SELECT 1
            FROM public.employees AS mentor
            WHERE mentor.id = intern_weekly_reviews.mentor_employee_id
              AND mentor.is_active = TRUE
        )
        AND intern_weekly_reviews.mentor_data = '{}'::JSONB
    );

CREATE POLICY "Interns and admins can update weekly reviews"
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

    RAISE EXCEPTION 'Interns can only edit Sections 01–04.';
END;
$$;

CREATE TRIGGER protect_intern_weekly_review_sections
    BEFORE INSERT OR UPDATE ON public.intern_weekly_reviews
    FOR EACH ROW
    EXECUTE FUNCTION public.protect_intern_weekly_review_sections();

CREATE TRIGGER set_intern_weekly_reviews_updated_at
    BEFORE UPDATE ON public.intern_weekly_reviews
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();
