-- Attendance changes can be submitted by employees, but only HR/Admin can
-- access audit logs directly. Run the trigger insert with the function owner.
CREATE OR REPLACE FUNCTION public.log_attendance_audit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
    IF (TG_OP = 'UPDATE') THEN
        INSERT INTO public.audit_logs (table_name, record_id, action, old_values, new_values, performed_by)
        VALUES (
            'attendance',
            OLD.id,
            'UPDATE',
            to_jsonb(OLD),
            to_jsonb(NEW),
            NEW.updated_by
        );
        RETURN NEW;
    ELSIF (TG_OP = 'DELETE') THEN
        INSERT INTO public.audit_logs (table_name, record_id, action, old_values, performed_by)
        VALUES (
            'attendance',
            OLD.id,
            'DELETE',
            to_jsonb(OLD),
            OLD.updated_by
        );
        RETURN OLD;
    ELSIF (TG_OP = 'INSERT') THEN
        INSERT INTO public.audit_logs (table_name, record_id, action, new_values, performed_by)
        VALUES (
            'attendance',
            NEW.id,
            'INSERT',
            to_jsonb(NEW),
            NEW.created_by
        );
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$$;
