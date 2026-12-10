-- Centralized admin fan-out for employee-originated activity.
CREATE OR REPLACE FUNCTION public.notify_admin_profiles(
    p_title TEXT,
    p_message TEXT,
    p_category TEXT,
    p_link TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_recipient_count INTEGER;
BEGIN
    INSERT INTO public.notifications (
        recipient_id,
        title,
        message,
        category,
        link
    )
    SELECT p.id, p_title, p_message, p_category, p_link
    FROM public.profiles AS p
    WHERE p.role = 'ADMIN';

    GET DIAGNOSTICS v_recipient_count = ROW_COUNT;
    IF v_recipient_count = 0 THEN
        RAISE EXCEPTION 'No administrator profiles are configured to receive notifications.';
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_admin_profiles(TEXT, TEXT, TEXT, TEXT)
    FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.notify_admins_of_leave_activity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_employee_name TEXT;
    v_employee_code TEXT;
    v_action TEXT;
BEGIN
    IF auth.uid() IS NULL
       OR EXISTS (
           SELECT 1
           FROM public.profiles AS p
           WHERE p.id = auth.uid()
             AND p.role = 'ADMIN'
       ) THEN
        RETURN NEW;
    END IF;

    SELECT
        concat_ws(' ', e.first_name, e.last_name),
        e.employee_id
    INTO v_employee_name, v_employee_code
    FROM public.employees AS e
    WHERE e.id = NEW.employee_id
      AND e.user_id = auth.uid();

    IF NOT FOUND THEN
        RETURN NEW;
    END IF;

    IF TG_OP = 'INSERT' THEN
        v_action := 'applied';
    ELSIF NEW.leave_type IS DISTINCT FROM OLD.leave_type
       OR NEW.start_date IS DISTINCT FROM OLD.start_date
       OR NEW.end_date IS DISTINCT FROM OLD.end_date
       OR NEW.days_count IS DISTINCT FROM OLD.days_count
       OR NEW.reason IS DISTINCT FROM OLD.reason
       OR NEW.status IS DISTINCT FROM OLD.status THEN
        v_action := CASE
            WHEN NEW.status = 'RESCINDED' THEN 'withdrew'
            ELSE 'updated'
        END;
    ELSE
        RETURN NEW;
    END IF;

    PERFORM public.notify_admin_profiles(
        'Leave Request ' || initcap(v_action),
        format(
            '%s (%s) %s a %s leave request for %s to %s (%s day(s)).',
            v_employee_name,
            v_employee_code,
            v_action,
            NEW.leave_type,
            NEW.start_date,
            NEW.end_date,
            NEW.days_count
        ),
        'LEAVE',
        '/leave'
    );

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_admins_of_leave_activity
    ON public.leave_requests;
CREATE TRIGGER trg_notify_admins_of_leave_activity
    AFTER INSERT OR UPDATE
    ON public.leave_requests
    FOR EACH ROW
    EXECUTE FUNCTION public.notify_admins_of_leave_activity();

CREATE OR REPLACE FUNCTION public.notify_admins_of_task_activity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_actor_name TEXT;
    v_action TEXT;
BEGIN
    IF auth.uid() IS NULL
       OR NOT EXISTS (
           SELECT 1
           FROM public.profiles AS p
           WHERE p.id = auth.uid()
             AND p.role = 'EMPLOYEE'
       ) THEN
        RETURN NEW;
    END IF;

    SELECT p.full_name
    INTO v_actor_name
    FROM public.profiles AS p
    WHERE p.id = auth.uid();

    IF TG_OP = 'INSERT' THEN
        v_action := 'created';
    ELSIF NEW.title IS DISTINCT FROM OLD.title
       OR NEW.description IS DISTINCT FROM OLD.description
       OR NEW.status IS DISTINCT FROM OLD.status
       OR NEW.priority IS DISTINCT FROM OLD.priority
       OR NEW.department IS DISTINCT FROM OLD.department
       OR NEW.due_date IS DISTINCT FROM OLD.due_date
       OR NEW.assignee_id IS DISTINCT FROM OLD.assignee_id
       OR NEW.assignee_name IS DISTINCT FROM OLD.assignee_name
       OR NEW.members IS DISTINCT FROM OLD.members THEN
        v_action := 'updated';
    ELSE
        RETURN NEW;
    END IF;

    PERFORM public.notify_admin_profiles(
        'Task ' || initcap(v_action),
        format(
            '%s %s task "%s" in %s (status: %s, priority: %s).',
            COALESCE(v_actor_name, 'An employee'),
            v_action,
            NEW.title,
            COALESCE(NEW.department, 'Unassigned'),
            replace(NEW.status::TEXT, '_', ' '),
            NEW.priority
        ),
        'TASK',
        '/tasks'
    );

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_admins_of_task_activity
    ON public.tasks;
CREATE TRIGGER trg_notify_admins_of_task_activity
    AFTER INSERT OR UPDATE
    ON public.tasks
    FOR EACH ROW
    EXECUTE FUNCTION public.notify_admins_of_task_activity();

CREATE OR REPLACE FUNCTION public.notify_admins_of_onboarding_documents()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_employee_name TEXT;
BEGIN
    IF auth.uid() IS NULL
       OR EXISTS (
           SELECT 1
           FROM public.profiles AS p
           WHERE p.id = auth.uid()
             AND p.role = 'ADMIN'
       )
       OR NEW.documents ->> 'isComplete' IS DISTINCT FROM 'true'
       OR NOT EXISTS (
           SELECT 1
           FROM public.employees AS e
           WHERE e.employee_id = NEW.employee_id
             AND e.user_id = auth.uid()
       ) THEN
        RETURN NEW;
    END IF;

    IF TG_OP = 'UPDATE' AND NEW.documents IS NOT DISTINCT FROM OLD.documents THEN
        RETURN NEW;
    END IF;

    SELECT concat_ws(' ', e.first_name, e.last_name)
    INTO v_employee_name
    FROM public.employees AS e
    WHERE e.employee_id = NEW.employee_id;

    PERFORM public.notify_admin_profiles(
        'Onboarding Documents Submitted',
        format(
            '%s (%s) submitted mandatory onboarding documents for HR review.',
            COALESCE(v_employee_name, NEW.employee_id),
            NEW.employee_id
        ),
        'ONBOARDING',
        '/employees'
    );

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_admins_of_onboarding_documents
    ON public.employee_onboarding_documents;
CREATE TRIGGER trg_notify_admins_of_onboarding_documents
    AFTER INSERT OR UPDATE
    ON public.employee_onboarding_documents
    FOR EACH ROW
    EXECUTE FUNCTION public.notify_admins_of_onboarding_documents();

NOTIFY pgrst, 'reload schema';
