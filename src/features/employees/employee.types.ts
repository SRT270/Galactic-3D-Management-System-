export type EmploymentType = "Full-Time" | "Part-Time" | "Contract" | "Intern";
export type WorkMode = "Office" | "WFH" | "Hybrid";

export interface Employee {
  id: string; // UUID
  userId?: string | null;
  employeeId: string; // G3D-EMP-XXX
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth?: string | null;
  department: string;
  designation: string;
  joiningDate: string;
  employmentType: EmploymentType;
  workMode: WorkMode;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEmployeeInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  joiningDate: string;
  employmentType: EmploymentType;
  workMode: WorkMode;
}

export interface UpdateEmployeeInput extends Partial<CreateEmployeeInput> {
  employeeId?: string;
  isActive?: boolean;
  dateOfBirth?: string;
}

export const DEPARTMENTS = [
  "Tech Department",
  "Business Department",
  "Digital Team",
  "Research & Development (R&D)",
  "Administration & HR",
] as const;

export const DEPARTMENT_RESPONSIBILITIES: Record<string, string[]> = {
  "Tech Department": [
    "Website maintenance",
    "Developing new applications and tools for other teams",
  ],
  "Business Department": [
    "Overseas markets",
    "Indian training and expos",
    "General contract manufacturing in India",
  ],
  "Digital Team": [
    "Social media handling",
    "All media-related activities",
  ],
  "Research & Development (R&D)": [
    "Research & Development",
    "Drone Engine",
    "On-Chip Cooling",
  ],
  "Administration & HR": [
    "HR Operations & Onboarding",
    "Compliance & Attendance Governance",
  ],
};

export const EMPLOYMENT_TYPES: EmploymentType[] = [
  "Full-Time",
  "Part-Time",
  "Contract",
  "Intern",
];

export const WORK_MODES: WorkMode[] = ["Office", "WFH", "Hybrid"];

export interface UploadedFileRecord {
  fileData: string; // base64 Data URL (image or pdf)
  fileName: string;
  fileSize: number; // in bytes
  fileType: string; // image/jpeg, image/png, application/pdf, etc.
}

export interface EmployeeOnboardingDocuments {
  employeeId: string;
  email: string;
  submittedAt: string;
  isComplete: boolean;
  dateOfBirth?: string;

  // 1. NOC (No Objection Certificate)
  noc: {
    document?: UploadedFileRecord | null;
    previousOrganization?: string;
    clearanceRefNumber?: string;
    issueDate?: string;
  };

  // 2. Aadhar Card
  aadhar: {
    document?: UploadedFileRecord | null;
    aadharNumber: string;
    nameOnAadhar: string;
  };

  // 3. PAN Card
  pan: {
    document?: UploadedFileRecord | null;
    panNumber: string;
    dob: string;
  };

  // 4. Bank Details
  bankDetails: {
    document?: UploadedFileRecord | null; // Cheque / Passbook proof
    bankName: string;
    accountNumber: string;
    ifscCode: string;
    accountHolderName: string;
    branchName?: string;
  };
}
