import { EmployeeOnboardingDocuments, UploadedFileRecord } from "./employee.types";
import { NotificationService } from "@/features/notifications/notification.service";

const STORAGE_PREFIX = "g3d_employee_docs_prod_";

// In-memory store (starts empty — no documents submitted yet)
const memoryDocsStore: Record<string, EmployeeOnboardingDocuments> = {};

export class EmployeeDocumentsService {
  /**
   * Validate file mime type: allow images (png, jpg, jpeg, webp) or application/pdf
   */
  public static isValidFileType(file: File): boolean {
    const isImage = file.type.startsWith("image/");
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    return isImage || isPdf;
  }

  /**
   * Convert file to base64 Data URL
   */
  public static async fileToDataUrl(file: File): Promise<UploadedFileRecord> {
    return new Promise((resolve, reject) => {
      if (!this.isValidFileType(file)) {
        reject(new Error(`Invalid file type "${file.type}". Only images and PDF files are allowed.`));
        return;
      }

      // Max size limit 10MB
      if (file.size > 10 * 1024 * 1024) {
        reject(new Error("File size exceeds 10MB limit. Please upload a smaller document."));
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        resolve({
          fileData: reader.result as string,
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type || (file.name.endsWith(".pdf") ? "application/pdf" : "image/jpeg"),
        });
      };
      reader.onerror = () => {
        reject(new Error("Failed to read file document."));
      };
      reader.readAsDataURL(file);
    });
  }

  /**
   * Retrieve employee onboarding documents
   */
  public static getEmployeeDocuments(employeeId: string): EmployeeOnboardingDocuments | null {
    if (!employeeId) return null;

    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem(`${STORAGE_PREFIX}${employeeId}`);
        if (stored) {
          return JSON.parse(stored);
        }
      } catch (err) {
        console.error("Error reading employee documents from storage:", err);
      }
    }

    return memoryDocsStore[employeeId] || null;
  }

  /**
   * Check if employee has completed document submission
   */
  public static hasCompletedDocuments(employeeId: string): boolean {
    if (!employeeId) return false;
    const docs = this.getEmployeeDocuments(employeeId);
    return !!(docs && docs.isComplete);
  }

  /**
   * Save onboarding documents
   */
  public static async saveEmployeeDocuments(
    employeeId: string,
    docs: EmployeeOnboardingDocuments
  ): Promise<EmployeeOnboardingDocuments> {
    if (!employeeId) throw new Error("Employee ID is required to save documents.");

    const completedRecord: EmployeeOnboardingDocuments = {
      ...docs,
      employeeId,
      submittedAt: new Date().toISOString(),
      isComplete: true,
    };

    memoryDocsStore[employeeId] = completedRecord;

    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(`${STORAGE_PREFIX}${employeeId}`, JSON.stringify(completedRecord));
      } catch (err) {
        console.error("Failed to save documents to localStorage:", err);
      }
    }

    // Automatically notify HR/Admin of document submission so HR receives them immediately
    try {
      await NotificationService.addNotification({
        recipientId: "HR_ADMIN",
        title: "New Employee Documents Received",
        message: `Employee ${employeeId} (${docs.email || "Employee"}) has submitted mandatory onboarding documents (NOC, Aadhar, PAN, Bank Details) for HR review and offer letter input.`,
        category: "ONBOARDING",
        link: "/employees",
      });
    } catch (e) {
      console.warn("Failed to notify HR of submitted documents:", e);
    }

    return completedRecord;
  }
}
