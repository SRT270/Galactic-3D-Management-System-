-- Migration 003: Create Attendance Table & Automatic Hours Calculation
-- Strict Mode constraint: 'Office', 'WFH', 'Leave' only

CREATE OR REPLACE FUNCTION calculate_attendance_hours()
RETURNS TRIGGER AS $$
BEGIN
    -- Business Rule: Leave entries must not have working hours or login/logout times
    IF NEW.mode = 'Leave' THEN
        NEW.hours_worked := 0.00;
        NEW.login_time := NULL;
        NEW.logout_time := NULL;
    ELSIF NEW.login_time IS NOT NULL AND NEW.logout_time IS NOT NULL THEN
        -- Prevent negative hours if logout is before login
        IF NEW.logout_time < NEW.login_time THEN
            RAISE EXCEPTION 'Logout time cannot be earlier than login time';
        END IF;
        
        -- Automatic database-calculated hours worked rounded to 2 decimal places
        NEW.hours_worked := ROUND(
            EXTRACT(EPOCH FROM (NEW.logout_time - NEW.login_time)) / 3600.0, 
            2
        );
    ELSE
        -- Incomplete entry (e.g. logged in, but not yet logged out)
        NEW.hours_worked := NULL;
    END IF;

    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE IF NOT EXISTS attendance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE RESTRICT,
    attendance_date DATE NOT NULL,
    mode TEXT NOT NULL CHECK (mode IN ('Office', 'WFH', 'Leave')),
    login_time TIME,
    logout_time TIME,
    hours_worked NUMERIC(5,2),
    notes TEXT,
    daily_update_sent BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    updated_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Prevent duplicate attendance records for the same employee on the same date
    CONSTRAINT uq_attendance_employee_date UNIQUE (employee_id, attendance_date)
);

-- Indexes for lightning-fast monthly registers & department filters
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(attendance_date);
CREATE INDEX IF NOT EXISTS idx_attendance_employee_id ON attendance(employee_id);
CREATE INDEX IF NOT EXISTS idx_attendance_mode ON attendance(mode);
CREATE INDEX IF NOT EXISTS idx_attendance_emp_date ON attendance(employee_id, attendance_date);

-- Trigger for hours calculation and timestamp update
CREATE TRIGGER trg_calculate_attendance_hours
    BEFORE INSERT OR UPDATE ON attendance
    FOR EACH ROW
    EXECUTE FUNCTION calculate_attendance_hours();
