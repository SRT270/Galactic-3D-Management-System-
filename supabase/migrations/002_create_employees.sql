-- Migration 002: Create Employees Table & Sequence Generator
-- Enforces transactional employee ID generation (e.g. G3D-EMP-001)

CREATE SEQUENCE IF NOT EXISTS employee_id_seq START WITH 1 INCREMENT BY 1;

CREATE OR REPLACE FUNCTION generate_employee_id()
RETURNS TEXT AS $$
DECLARE
    next_val BIGINT;
    new_id TEXT;
    id_exists BOOLEAN;
BEGIN
    LOOP
        SELECT nextval('employee_id_seq') INTO next_val;
        new_id := 'G3D-EMP-' || LPAD(next_val::TEXT, 3, '0');
        
        -- Guarantee this ID was never used even historically for deactivated staff
        SELECT EXISTS(SELECT 1 FROM employees WHERE employee_id = new_id) INTO id_exists;
        IF NOT id_exists THEN
            RETURN new_id;
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE IF NOT EXISTS employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    employee_id TEXT NOT NULL UNIQUE DEFAULT generate_employee_id(),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT,
    department TEXT NOT NULL,
    designation TEXT NOT NULL,
    joining_date DATE NOT NULL DEFAULT CURRENT_DATE,
    employment_type TEXT NOT NULL DEFAULT 'Full-Time' 
        CHECK (employment_type IN ('Full-Time', 'Part-Time', 'Contract', 'Intern')),
    work_mode TEXT NOT NULL DEFAULT 'Office'
        CHECK (work_mode IN ('Office', 'WFH', 'Hybrid')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_employees_employee_id ON employees(employee_id);
CREATE INDEX IF NOT EXISTS idx_employees_department ON employees(department);
CREATE INDEX IF NOT EXISTS idx_employees_is_active ON employees(is_active);
CREATE INDEX IF NOT EXISTS idx_employees_user_id ON employees(user_id);

CREATE TRIGGER set_employees_updated_at
    BEFORE UPDATE ON employees
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
