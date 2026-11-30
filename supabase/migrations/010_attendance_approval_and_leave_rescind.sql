-- Migration 010: Attendance Verification Workflow & Leave Rescind/Edit
-- 1. Adds submitted times and HR verification judgment to attendance
-- 2. Adds RESCINDED status to leave requests

-- 1. ATTENDANCE VERIFICATION & APPROVAL COLUMNS
ALTER TABLE attendance 
ADD COLUMN IF NOT EXISTS submitted_login_time TIME,
ADD COLUMN IF NOT EXISTS submitted_logout_time TIME,
ADD COLUMN IF NOT EXISTS time_approval_status TEXT NOT NULL DEFAULT 'APPROVED' 
    CHECK (time_approval_status IN ('NOT_SUBMITTED', 'PENDING', 'APPROVED', 'REJECTED')),
ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;

-- Update trigger function to enforce:
-- ONLY approved times reflect as official login_time, logout_time and hours_worked!
CREATE OR REPLACE FUNCTION calculate_attendance_hours()
RETURNS TRIGGER AS $$
BEGIN
    -- Business Rule 1: Leave entries have 0 hours and no login/logout
    IF NEW.mode = 'Leave' THEN
        NEW.hours_worked := 0.00;
        NEW.login_time := NULL;
        NEW.logout_time := NULL;
        NEW.time_approval_status := 'APPROVED';
    -- Business Rule 2: If time submission is pending HR judgment, official sheet times are not yet verified
    ELSIF NEW.time_approval_status = 'PENDING' THEN
        NEW.login_time := NULL;
        NEW.logout_time := NULL;
        NEW.hours_worked := NULL;
    -- Business Rule 3: If rejected / judged false by HR
    ELSIF NEW.time_approval_status = 'REJECTED' THEN
        NEW.login_time := NULL;
        NEW.logout_time := NULL;
        NEW.hours_worked := NULL;
    -- Business Rule 4: Once APPROVED by HR, commit official times and calculate hours worked
    ELSIF NEW.time_approval_status = 'APPROVED' THEN
        -- If submitted times exist and login_time is null, populate from submitted
        IF NEW.login_time IS NULL AND NEW.submitted_login_time IS NOT NULL THEN
            NEW.login_time := NEW.submitted_login_time;
        END IF;
        IF NEW.logout_time IS NULL AND NEW.submitted_logout_time IS NOT NULL THEN
            NEW.logout_time := NEW.submitted_logout_time;
        END IF;

        IF NEW.login_time IS NOT NULL AND NEW.logout_time IS NOT NULL THEN
            IF NEW.logout_time < NEW.login_time THEN
                RAISE EXCEPTION 'Logout time cannot be earlier than login time';
            END IF;
            NEW.hours_worked := ROUND(
                EXTRACT(EPOCH FROM (NEW.logout_time - NEW.login_time)) / 3600.0, 
                2
            );
        ELSE
            NEW.hours_worked := NULL;
        END IF;
    END IF;

    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. LEAVE REQUEST RESCIND STATUS
ALTER TYPE leave_status ADD VALUE IF NOT EXISTS 'RESCINDED';

-- 3. PERMISSIONS / RLS ENHANCEMENTS
-- Allow employees to insert/update their own attendance submissions in PENDING state
CREATE POLICY "Employees can submit their daily attendance for verification"
    ON attendance FOR INSERT
    TO authenticated
    WITH CHECK (
        employee_id IN (SELECT id FROM employees WHERE user_id = auth.uid())
        AND time_approval_status = 'PENDING'
    );

CREATE POLICY "Employees can update their pending attendance submissions"
    ON attendance FOR UPDATE
    TO authenticated
    USING (
        employee_id IN (SELECT id FROM employees WHERE user_id = auth.uid())
        AND time_approval_status = 'PENDING'
    )
    WITH CHECK (
        time_approval_status = 'PENDING'
    );

-- Allow employees to edit or rescind their own pending leave requests
CREATE POLICY "Employees can edit or rescind their own pending leave"
    ON leave_requests FOR UPDATE
    TO authenticated
    USING (
        employee_id IN (SELECT id FROM employees WHERE user_id = auth.uid())
        AND status IN ('PENDING', 'APPROVED')
    )
    WITH CHECK (
        employee_id IN (SELECT id FROM employees WHERE user_id = auth.uid())
    );
