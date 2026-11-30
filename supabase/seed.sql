-- Supabase Seed Data for Galactic 3D HRMS
-- Industrial Additive Manufacturing & Engineering Workforce

-- Clean existing data for seed
TRUNCATE TABLE audit_logs, notifications, task_assignments, tasks, leave_requests, leave_balances, attendance, employees, holidays, profiles CASCADE;

-- Reset Sequence
ALTER SEQUENCE employee_id_seq RESTART WITH 1;

-- 1. PROFILES (Supabase Auth Mirrors)
INSERT INTO profiles (id, email, full_name, role, theme_preference) VALUES
('00000000-0000-0000-0000-000000000001', 'admin@galactic-3d.com', 'Dr. A. Sharma', 'ADMIN', 'dark'),
('00000000-0000-0000-0000-000000000002', 'rajesh.kumar@galactic-3d.com', 'Rajesh V. Kumar', 'EMPLOYEE', 'system'),
('00000000-0000-0000-0000-000000000003', 'priya.nair@galactic-3d.com', 'Priya Nair', 'EMPLOYEE', 'light'),
('00000000-0000-0000-0000-000000000004', 'vikram.singh@galactic-3d.com', 'Vikram Singh', 'EMPLOYEE', 'dark'),
('00000000-0000-0000-0000-000000000005', 'ananya.deshmukh@galactic-3d.com', 'Ananya Deshmukh', 'EMPLOYEE', 'system'),
('00000000-0000-0000-0000-000000000006', 'karthik.ram@galactic-3d.com', 'Karthik Ram', 'EMPLOYEE', 'dark'),
('00000000-0000-0000-0000-000000000007', 'sneha.patel@galactic-3d.com', 'Sneha Patel', 'EMPLOYEE', 'light'),
('00000000-0000-0000-0000-000000000008', 'arjun.mehta@galactic-3d.com', 'Arjun Mehta', 'EMPLOYEE', 'dark');

-- 2. EMPLOYEES (With generated IDs: G3D-EMP-001 through G3D-EMP-008)
INSERT INTO employees (id, user_id, employee_id, first_name, last_name, email, phone, department, designation, joining_date, employment_type, work_mode, is_active) VALUES
('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'G3D-EMP-001', 'A.', 'Sharma', 'admin@galactic-3d.com', '+91 98450 11001', 'Administration & HR', 'Head of HR & Additive Operations', '2023-01-15', 'Full-Time', 'Office', TRUE),
('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000002', 'G3D-EMP-002', 'Rajesh', 'Kumar', 'rajesh.kumar@galactic-3d.com', '+91 98450 11002', 'Metal 3D Printing (DMLS)', 'Lead Additive Manufacturing Engineer', '2023-03-01', 'Full-Time', 'Office', TRUE),
('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000003', 'G3D-EMP-003', 'Priya', 'Nair', 'priya.nair@galactic-3d.com', '+91 98450 11003', 'DfAM & Engineering Design', 'Senior DfAM Specialist', '2023-06-15', 'Full-Time', 'WFH', TRUE),
('10000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000004', 'G3D-EMP-004', 'Vikram', 'Singh', 'vikram.singh@galactic-3d.com', '+91 98450 11004', 'Metal 3D Printing (DMLS)', 'EOS M290 Lead Operator', '2023-08-10', 'Full-Time', 'Office', TRUE),
('10000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000005', 'G3D-EMP-005', 'Ananya', 'Deshmukh', 'ananya.deshmukh@galactic-3d.com', '+91 98450 11005', 'Quality Assurance & Metrology', 'AS9100 Lead Quality Inspector', '2023-11-20', 'Full-Time', 'Office', TRUE),
('10000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000006', 'G3D-EMP-006', 'Karthik', 'Ram', 'karthik.ram@galactic-3d.com', '+91 98450 11006', 'Materials & Powder Metallurgy', 'Titanium & Inconel Powder Specialist', '2024-01-08', 'Full-Time', 'Office', TRUE),
('10000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000007', 'G3D-EMP-007', 'Sneha', 'Patel', 'sneha.patel@galactic-3d.com', '+91 98450 11007', 'DfAM & Engineering Design', 'Thermal & Lattice Simulation Engineer', '2024-02-15', 'Full-Time', 'Hybrid', TRUE),
('10000000-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000008', 'G3D-EMP-008', 'Arjun', 'Mehta', 'arjun.mehta@galactic-3d.com', '+91 98450 11008', 'Aerospace & Defense Programs', 'Defense Program Manager', '2024-04-01', 'Full-Time', 'Office', TRUE);

-- Update Sequence after explicit inserts
SELECT setval('employee_id_seq', 8);

-- 3. ATTENDANCE (Excel-matching attendance register entries)
INSERT INTO attendance (employee_id, attendance_date, mode, login_time, logout_time, notes, daily_update_sent, created_by) VALUES
('10000000-0000-0000-0000-000000000001', CURRENT_DATE, 'Office', '09:00:00', '18:00:00', 'HR Operations & Monthly Review', TRUE, '00000000-0000-0000-0000-000000000001'),
('10000000-0000-0000-0000-000000000002', CURRENT_DATE, 'Office', '08:45:00', '17:45:00', 'EOS M290 Ti64 batch monitoring', TRUE, '00000000-0000-0000-0000-000000000001'),
('10000000-0000-0000-0000-000000000003', CURRENT_DATE, 'WFH', '09:15:00', '18:15:00', 'EV battery cooling plate topology simulation', TRUE, '00000000-0000-0000-0000-000000000001'),
('10000000-0000-0000-0000-000000000004', CURRENT_DATE, 'Office', '08:30:00', '17:30:00', 'Inconel 718 aerospace nozzle build set up', TRUE, '00000000-0000-0000-0000-000000000001'),
('10000000-0000-0000-0000-000000000005', CURRENT_DATE, 'Office', '09:00:00', '18:00:00', 'CT scan inspection & dimensional metrology', TRUE, '00000000-0000-0000-0000-000000000001'),
('10000000-0000-0000-0000-000000000006', CURRENT_DATE, 'Leave', NULL, NULL, 'Personal Leave (Pre-approved by HR)', FALSE, '00000000-0000-0000-0000-000000000001'),
('10000000-0000-0000-0000-000000000007', CURRENT_DATE, 'WFH', '09:30:00', '18:30:00', 'Lattice generation for Cambridge joint project', TRUE, '00000000-0000-0000-0000-000000000001'),
('10000000-0000-0000-0000-000000000008', CURRENT_DATE, 'Office', '09:00:00', '18:00:00', 'ISRO milestone progress presentation', TRUE, '00000000-0000-0000-0000-000000000001');

-- 4. LEAVE BALANCES
INSERT INTO leave_balances (employee_id, year, casual_leave_total, casual_leave_used, sick_leave_total, sick_leave_used, annual_leave_total, annual_leave_used) VALUES
('10000000-0000-0000-0000-000000000001', 2026, 12, 1, 12, 0, 15, 2),
('10000000-0000-0000-0000-000000000002', 2026, 12, 2, 12, 1, 15, 3),
('10000000-0000-0000-0000-000000000003', 2026, 12, 0, 12, 0, 15, 1),
('10000000-0000-0000-0000-000000000004', 2026, 12, 3, 12, 2, 15, 4),
('10000000-0000-0000-0000-000000000005', 2026, 12, 1, 12, 0, 15, 0),
('10000000-0000-0000-0000-000000000006', 2026, 12, 2, 12, 1, 15, 1),
('10000000-0000-0000-0000-000000000007', 2026, 12, 0, 12, 0, 15, 2),
('10000000-0000-0000-0000-000000000008', 2026, 12, 1, 12, 0, 15, 1);

-- 5. TASKS
INSERT INTO tasks (id, title, description, status, priority, department, due_date, progress_percentage, created_by) VALUES
('20000000-0000-0000-0000-000000000001', 'EOS M290 Chamber Oxygen Sensor Calibration', 'Conduct ppm argon purity check and calibrate optical tomography system before Ti64 aerospace run.', 'COMPLETED', 'HIGH', 'Metal 3D Printing (DMLS)', CURRENT_DATE, 100, '00000000-0000-0000-0000-000000000001'),
('20000000-0000-0000-0000-000000000002', 'Conformal Cooling Plate Topology Optimization', 'Run FEA thermal analysis for EV aluminum battery chiller plate with 30-micron layer thickness.', 'IN_PROGRESS', 'HIGH', 'DfAM & Engineering Design', CURRENT_DATE + INTERVAL '2 days', 65, '00000000-0000-0000-0000-000000000001'),
('20000000-0000-0000-0000-000000000003', 'AS9100 Rev D Internal Audit Documentation', 'Compile powder batch traceability certs for Inconel 718 and Ti64 Grade 5 lots.', 'NOT_STARTED', 'MEDIUM', 'Quality Assurance & Metrology', CURRENT_DATE + INTERVAL '5 days', 20, '00000000-0000-0000-0000-000000000001'),
('20000000-0000-0000-0000-000000000004', 'Cambridge Joint AM Lab Monthly Progress Report', 'Summarize microstructural hardness findings and tensile specimen test data.', 'IN_PROGRESS', 'MEDIUM', 'Materials & Powder Metallurgy', CURRENT_DATE + INTERVAL '3 days', 45, '00000000-0000-0000-0000-000000000001');

INSERT INTO task_assignments (task_id, employee_id) VALUES
('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002'),
('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000003'),
('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000005'),
('20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000006');

-- 6. COMPANY HOLIDAYS (2026 Calendar)
INSERT INTO holidays (title, holiday_date, holiday_type, description, year) VALUES
('Republic Day', '2026-01-26', 'National', 'National holiday celebration', 2026),
('Maha Shivratri', '2026-02-15', 'Optional', 'Festival of Lord Shiva', 2026),
('Holi', '2026-03-04', 'Company', 'Festival of Colors', 2026),
('Ugadi / Gudi Padwa', '2026-03-19', 'Company', 'Karnataka New Year', 2026),
('May Day', '2026-05-01', 'National', 'International Workers Day', 2026),
('Independence Day', '2026-08-15', 'National', 'National holiday celebration', 2026),
('Gandhi Jayanti', '2026-10-02', 'National', 'National holiday observance', 2026),
('Dussehra (Vijayadashami)', '2026-10-20', 'Company', 'Victory of Light over Darkness', 2026),
('Kannada Rajyotsava', '2026-11-01', 'National', 'Karnataka Statehood Day', 2026),
('Diwali (Deepavali)', '2026-11-08', 'Company', 'Festival of Lights', 2026),
('Christmas Day', '2026-12-25', 'Company', 'Christmas holiday celebration', 2026);
