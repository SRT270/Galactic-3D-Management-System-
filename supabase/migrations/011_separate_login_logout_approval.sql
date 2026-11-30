-- 011_separate_login_logout_approval.sql
-- Enables independent submission and separate HR verification for morning login time and evening logout time.

ALTER TABLE public.attendance
  ADD COLUMN IF NOT EXISTS login_approval_status TEXT NOT NULL DEFAULT 'NOT_SUBMITTED',
  ADD COLUMN IF NOT EXISTS logout_approval_status TEXT NOT NULL DEFAULT 'NOT_SUBMITTED',
  ADD COLUMN IF NOT EXISTS login_reviewed_by TEXT,
  ADD COLUMN IF NOT EXISTS login_reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS login_rejection_reason TEXT,
  ADD COLUMN IF NOT EXISTS logout_reviewed_by TEXT,
  ADD COLUMN IF NOT EXISTS logout_reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS logout_rejection_reason TEXT;

-- Validation check on approval statuses
ALTER TABLE public.attendance
  DROP CONSTRAINT IF EXISTS chk_login_approval_status,
  ADD CONSTRAINT chk_login_approval_status
    CHECK (login_approval_status IN ('NOT_SUBMITTED', 'PENDING', 'APPROVED', 'REJECTED'));

ALTER TABLE public.attendance
  DROP CONSTRAINT IF EXISTS chk_logout_approval_status,
  ADD CONSTRAINT chk_logout_approval_status
    CHECK (logout_approval_status IN ('NOT_SUBMITTED', 'PENDING', 'APPROVED', 'REJECTED'));

-- Trigger enforcing that official login_time is only recorded when login_approval_status = 'APPROVED',
-- and official logout_time is only recorded when logout_approval_status = 'APPROVED'.
CREATE OR REPLACE FUNCTION public.enforce_separate_time_approvals()
RETURNS TRIGGER AS $$
BEGIN
  -- If login is not approved, clear official login_time
  IF NEW.login_approval_status != 'APPROVED' AND NEW.mode != 'Leave' THEN
    NEW.login_time := NULL;
  END IF;

  -- If logout is not approved, clear official logout_time
  IF NEW.logout_approval_status != 'APPROVED' AND NEW.mode != 'Leave' THEN
    NEW.logout_time := NULL;
  END IF;

  -- Only compute hours if both login and logout are officially approved
  IF NEW.login_approval_status = 'APPROVED' AND NEW.logout_approval_status = 'APPROVED' 
     AND NEW.login_time IS NOT NULL AND NEW.logout_time IS NOT NULL THEN
    NEW.hours_worked := ROUND((EXTRACT(EPOCH FROM (NEW.logout_time - NEW.login_time)) / 3600)::numeric, 2);
  ELSE
    IF NEW.mode != 'Leave' THEN
      NEW.hours_worked := NULL;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_enforce_separate_time_approvals ON public.attendance;
CREATE TRIGGER trg_enforce_separate_time_approvals
  BEFORE INSERT OR UPDATE ON public.attendance
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_separate_time_approvals();
