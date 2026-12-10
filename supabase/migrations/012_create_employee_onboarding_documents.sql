CREATE TABLE IF NOT EXISTS employee_onboarding_documents (
    employee_id TEXT PRIMARY KEY
        REFERENCES employees(employee_id) ON UPDATE CASCADE ON DELETE CASCADE,
    documents JSONB NOT NULL
);

ALTER TABLE employee_onboarding_documents ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON employee_onboarding_documents TO authenticated;

CREATE POLICY "Employees and admins can view onboarding documents"
    ON employee_onboarding_documents FOR SELECT
    TO authenticated
    USING (
        auth_is_admin()
        OR EXISTS (
            SELECT 1
            FROM employees
            WHERE employees.employee_id = employee_onboarding_documents.employee_id
              AND employees.user_id = auth.uid()
        )
    );

CREATE POLICY "Employees and admins can submit onboarding documents"
    ON employee_onboarding_documents FOR INSERT
    TO authenticated
    WITH CHECK (
        auth_is_admin()
        OR EXISTS (
            SELECT 1
            FROM employees
            WHERE employees.employee_id = employee_onboarding_documents.employee_id
              AND employees.user_id = auth.uid()
        )
    );

CREATE POLICY "Employees and admins can update onboarding documents"
    ON employee_onboarding_documents FOR UPDATE
    TO authenticated
    USING (
        auth_is_admin()
        OR EXISTS (
            SELECT 1
            FROM employees
            WHERE employees.employee_id = employee_onboarding_documents.employee_id
              AND employees.user_id = auth.uid()
        )
    )
    WITH CHECK (
        auth_is_admin()
        OR EXISTS (
            SELECT 1
            FROM employees
            WHERE employees.employee_id = employee_onboarding_documents.employee_id
              AND employees.user_id = auth.uid()
        )
    );
