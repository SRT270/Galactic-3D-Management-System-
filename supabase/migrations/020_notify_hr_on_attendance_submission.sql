-- Send attendance submission alerts transactionally so employee logout punches
-- are not lost when the browser's notification request fails.
CREATE OR REPLACE FUNCTION public.notify_hr_on_attendance_submission()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_login_submitted BOOLEAN := FALSE;
    v_logout_submitted BOOLEAN := FALSE;
    v_employee_name TEXT;
    v_employee_code TEXT;
    v_submitted_times TEXT;
    v_notification_count INTEGER;
BEGIN
    IF auth.uid() IS NULL
       OR EXISTS (
           SELECT 1
           FROM public.profiles AS p
           WHERE p.id = auth.uid()
             AND p.role = 'ADMIN'
       )
       OR NOT EXISTS (
           SELECT 1
           FROM public.employees AS e
           WHERE e.id = NEW.employee_id
             AND e.user_id = auth.uid()
       ) THEN
        RETURN NEW;
    END IF;

    IF TG_OP = 'INSERT' THEN
        v_login_submitted :=
            NEW.submitted_login_time IS NOT NULL
            AND NEW.login_approval_status = 'PENDING';
        v_logout_submitted :=
            NEW.submitted_logout_time IS NOT NULL
            AND NEW.logout_approval_status = 'PENDING';
    ELSE
        v_login_submitted :=
            NEW.submitted_login_time IS DISTINCT FROM OLD.submitted_login_time
            AND NEW.submitted_login_time IS NOT NULL
            AND NEW.login_approval_status = 'PENDING';
        v_logout_submitted :=
            NEW.submitted_logout_time IS DISTINCT FROM OLD.submitted_logout_time
            AND NEW.submitted_logout_time IS NOT NULL
            AND NEW.logout_approval_status = 'PENDING';
    END IF;

    IF NOT v_login_submitted AND NOT v_logout_submitted THEN
        RETURN NEW;
    END IF;

    SELECT
        concat_ws(' ', e.first_name, e.last_name),
        e.employee_id
    INTO v_employee_name, v_employee_code
    FROM public.employees AS e
    WHERE e.id = NEW.employee_id;

    v_submitted_times := concat_ws(
        ' and ',
        CASE
            WHEN v_login_submitted
            THEN 'login ' || to_char(NEW.submitted_login_time, 'HH24:MI')
        END,
        CASE
            WHEN v_logout_submitted
            THEN 'logout ' || to_char(NEW.submitted_logout_time, 'HH24:MI')
        END
    );

    INSERT INTO public.notifications (
        recipient_id,
        title,
        message,
        category,
        link
    )
    SELECT
        p.id,
        'Attendance Submitted',
        format(
            '%s (%s) submitted %s for %s.',
            v_employee_name,
            v_employee_code,
            v_submitted_times,
            NEW.attendance_date
        ),
        'ATTENDANCE',
        '/attendance'
    FROM public.profiles AS p
    WHERE p.role = 'ADMIN';

    GET DIAGNOSTICS v_notification_count = ROW_COUNT;
    IF v_notification_count = 0 THEN
        RAISE EXCEPTION 'No administrator profiles are configured to receive attendance notifications.';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_hr_on_attendance_submission
    ON public.attendance;

CREATE TRIGGER trg_notify_hr_on_attendance_submission
    AFTER INSERT OR UPDATE
    ON public.attendance
    FOR EACH ROW
    EXECUTE FUNCTION public.notify_hr_on_attendance_submission();

NOTIFY pgrst, 'reload schema';
