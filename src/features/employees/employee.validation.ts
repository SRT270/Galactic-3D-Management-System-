import { CreateEmployeeInput, DEPARTMENTS, EMPLOYMENT_TYPES, WORK_MODES } from "./employee.types";

export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
}

export function validateEmployeeInput(input: Partial<CreateEmployeeInput>): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.firstName?.trim()) {
    errors.firstName = "First name is required.";
  } else if (input.firstName.length < 2) {
    errors.firstName = "First name must have at least 2 characters.";
  }

  if (!input.lastName?.trim()) {
    errors.lastName = "Last name is required.";
  }

  if (!input.email?.trim()) {
    errors.email = "Email is required.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!input.phone?.trim()) {
    errors.phone = "Phone number is required.";
  }

  if (!input.department || !DEPARTMENTS.includes(input.department as any)) {
    errors.department = "Please select a valid engineering or administrative department.";
  }

  if (!input.designation?.trim()) {
    errors.designation = "Technical designation or job title is required.";
  }

  if (!input.joiningDate) {
    errors.joiningDate = "Joining date is required.";
  }

  if (!input.employmentType || !EMPLOYMENT_TYPES.includes(input.employmentType)) {
    errors.employmentType = "Please select a valid employment type.";
  }

  if (!input.workMode || !WORK_MODES.includes(input.workMode)) {
    errors.workMode = "Please select a valid work mode.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
