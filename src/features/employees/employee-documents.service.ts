import { EmployeeOnboardingDocuments, UploadedFileRecord } from "./employee.types";
import { NotificationService } from "@/features/notifications/notification.service";
import { createClient } from "@/lib/supabase/client";

const STORAGE_PREFIX = "g3d_employee_docs_prod_";
const DOCUMENTS_TABLE = "employee_onboarding_documents";

// In-memory store (starts empty — no documents submitted yet)
const memoryDocsStore: Record<string, EmployeeOnboardingDocuments> = {};

export class EmployeeDocumentsService {
  private static isSupabaseConfigured(): boolean {
    return !!(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
  }

  private static getLegacyDocuments(employeeId: string): EmployeeOnboardingDocuments | null {
    if (typeof window === "undefined") return null;

    try {
      const stored = localStorage.getItem(`${STORAGE_PREFIX}${employeeId}`);
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      console.error("Error reading legacy employee documents from localStorage:", error);
      return null;
    }
  }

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
  public static async getEmployeeDocuments(
    employeeId: string
  ): Promise<EmployeeOnboardingDocuments | null> {
    if (!employeeId) return null;

    if (this.isSupabaseConfigured()) {
      const supabase = createClient();
      if (!supabase) {
        throw new Error("Unable to initialize Supabase to load employee documents.");
      }

      const { data, error } = await supabase
        .from(DOCUMENTS_TABLE)
        .select("documents")
        .eq("employee_id", employeeId)
        .maybeSingle();

      if (error) {
        throw new Error(`Failed to load employee documents: ${error.message}`);
      }

      if (data?.documents) {
        return data.documents as EmployeeOnboardingDocuments;
      }

      const legacyDocuments = this.getLegacyDocuments(employeeId);
      if (!legacyDocuments) return null;

      const { error: migrationError } = await supabase
        .from(DOCUMENTS_TABLE)
        .upsert(
          { employee_id: employeeId, documents: legacyDocuments },
          { onConflict: "employee_id" }
        );

      if (migrationError) {
        throw new Error(`Failed to sync existing employee documents: ${migrationError.message}`);
      }

      return legacyDocuments;
    }

    return memoryDocsStore[employeeId] || this.getLegacyDocuments(employeeId);
  }

  /**
   * Check if employee has completed document submission
   */
  public static async hasCompletedDocuments(employeeId: string): Promise<boolean> {
    if (!employeeId) return false;
    const docs = await this.getEmployeeDocuments(employeeId);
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

    if (this.isSupabaseConfigured()) {
      const supabase = createClient();
      if (!supabase) {
        throw new Error("Unable to initialize Supabase to save employee documents.");
      }

      const { error } = await supabase
        .from(DOCUMENTS_TABLE)
        .upsert(
          { employee_id: employeeId, documents: completedRecord },
          { onConflict: "employee_id" }
        );

      if (error) {
        throw new Error(`Failed to save employee documents: ${error.message}`);
      }
    } else {
      memoryDocsStore[employeeId] = completedRecord;

      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(`${STORAGE_PREFIX}${employeeId}`, JSON.stringify(completedRecord));
        } catch (error) {
          console.error("Failed to save documents to localStorage:", error);
        }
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
