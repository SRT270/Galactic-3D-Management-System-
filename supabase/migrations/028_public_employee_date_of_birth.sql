ALTER TABLE public.employees
  ADD COLUMN IF NOT EXISTS date_of_birth DATE;

DO $$
DECLARE
  employee_record RECORD;
BEGIN
  FOR employee_record IN
    SELECT
      employees.employee_id,
      onboarding.documents ->> 'dateOfBirth' AS date_of_birth
    FROM public.employees AS employees
    JOIN public.employee_onboarding_documents AS onboarding
      ON onboarding.employee_id = employees.employee_id
    WHERE employees.date_of_birth IS NULL
      AND onboarding.documents ->> 'dateOfBirth' IS NOT NULL
  LOOP
    BEGIN
      UPDATE public.employees
      SET date_of_birth = employee_record.date_of_birth::DATE
      WHERE employee_id = employee_record.employee_id;
    EXCEPTION
      WHEN invalid_datetime_format OR datetime_field_overflow THEN
        RAISE NOTICE 'Skipping invalid Date of Birth for employee %',
          employee_record.employee_id;
    END;
  END LOOP;
END
$$;
