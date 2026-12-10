-- Share workforce-wide dashboard counts without exposing employees' attendance rows.
CREATE OR REPLACE FUNCTION public.get_dashboard_attendance_summary(
    p_attendance_date DATE DEFAULT CURRENT_DATE
)
RETURNS TABLE (
    department TEXT,
    office_count BIGINT,
    wfh_count BIGINT,
    leave_count BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication is required to view dashboard attendance.'
            USING ERRCODE = '42501';
    END IF;

    RETURN QUERY
    SELECT
        COALESCE(NULLIF(e.department, ''), 'Unassigned') AS department,
        COUNT(a.id) FILTER (WHERE a.mode = 'Office') AS office_count,
        COUNT(a.id) FILTER (WHERE a.mode = 'WFH') AS wfh_count,
        COUNT(a.id) FILTER (WHERE a.mode = 'Leave') AS leave_count
    FROM public.employees AS e
    LEFT JOIN public.attendance AS a
        ON a.employee_id = e.id
        AND a.attendance_date = p_attendance_date
    WHERE e.is_active = TRUE
    GROUP BY COALESCE(NULLIF(e.department, ''), 'Unassigned')
    ORDER BY COALESCE(NULLIF(e.department, ''), 'Unassigned');
END;
$$;

REVOKE ALL ON FUNCTION public.get_dashboard_attendance_summary(DATE)
    FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_dashboard_attendance_summary(DATE)
    TO authenticated;

NOTIFY pgrst, 'reload schema';
