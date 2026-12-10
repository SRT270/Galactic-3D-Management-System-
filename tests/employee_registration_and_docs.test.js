const test = require("node:test");
const assert = require("node:assert");

// Mock Auth & Employee Store
const DEMO_USERS = {
  "admin@galactic-3d.com": {
    id: "00000000-0000-0000-0000-000000000001",
    employeeId: "G3D-EMP-001",
    email: "admin@galactic-3d.com",
    fullName: "Dr. A. Sharma",
    role: "ADMIN / HR",
    isActive: true,
    passwordHash: "Galactic3D@2026",
  },
  "rajesh.kumar@galactic-3d.com": {
    id: "00000000-0000-0000-0000-000000000002",
    employeeId: "G3D-EMP-002",
    email: "rajesh.kumar@galactic-3d.com",
    fullName: "Rajesh V. Kumar",
    role: "EMPLOYEE",
    isActive: true,
    passwordHash: "Galactic3D@2026",
  },
};

const EMPLOYEES = [
  {
    employeeId: "G3D-EMP-001",
    fullName: "Dr. A. Sharma",
    email: "admin@galactic-3d.com",
  },
  {
    employeeId: "G3D-EMP-002",
    fullName: "Rajesh V. Kumar",
    email: "rajesh.kumar@galactic-3d.com",
  },
];

const DOCUMENTS_STORE = {
  "G3D-EMP-001": { isComplete: true },
  "G3D-EMP-002": { isComplete: true },
};

function registerEmployee({ email, fullName, department, designation, role = "EMPLOYEE", operatorRole = "ADMIN / HR" }) {
  if (operatorRole !== "ADMIN / HR") {
    throw new Error("Unauthorized: Only HR / Admin can register new employees.");
  }

  const DEFAULT_PASSWORD = "Galactic@3D";
  const trimmed = email.trim().toLowerCase();
  if (DEMO_USERS[trimmed]) {
    throw new Error(`An account with email "${email}" already exists.`);
  }

  const nextSeq = EMPLOYEES.length + 1;
  const employeeId = `G3D-EMP-${String(nextSeq).padStart(3, "0")}`;

  const user = {
    id: `user-${Date.now()}`,
    employeeId,
    email: trimmed,
    fullName,
    role,
    department: department || "Metal 3D Printing (DMLS)",
    designation: designation || "Engineer",
    isActive: true,
    passwordHash: DEFAULT_PASSWORD,
  };

  DEMO_USERS[trimmed] = user;
  EMPLOYEES.push({ employeeId, fullName, email: trimmed });
  return { user, employeeId, defaultPassword: DEFAULT_PASSWORD };
}

function authenticate(email, password) {
  const user = DEMO_USERS[email.trim().toLowerCase()];
  if (!user || user.passwordHash !== password) {
    throw new Error("Invalid corporate credentials.");
  }
  if (!user.isActive) {
    throw new Error("This employee account has been deactivated.");
  }
  const { passwordHash, ...profile } = user;
  return profile;
}

function isValidFileType(fileName, mimeType) {
  const isImage = mimeType && mimeType.startsWith("image/");
  const isPdf =
    (mimeType && mimeType === "application/pdf") ||
    (fileName && fileName.toLowerCase().endsWith(".pdf"));
  return isImage || isPdf;
}

function submitOnboardingDocuments(employeeId, docs) {
  if (!employeeId) throw new Error("Employee ID required.");
  if (!docs.aadhar || !docs.aadhar.aadharNumber || docs.aadhar.aadharNumber.replace(/\s/g, "").length < 12) {
    throw new Error("Valid 12-digit Aadhar number required.");
  }
  if (!docs.pan || !docs.pan.panNumber || docs.pan.panNumber.length < 10) {
    throw new Error("Valid 10-character PAN number required.");
  }
  if (!docs.bankDetails || !docs.bankDetails.bankName || !docs.bankDetails.accountNumber || !docs.bankDetails.ifscCode) {
    throw new Error("Complete bank details required.");
  }
  if (!docs.aadhar.document || !docs.pan.document || !docs.bankDetails.document) {
    throw new Error("Aadhar, PAN, and bank documents are required.");
  }

  const record = {
    employeeId,
    submittedAt: new Date().toISOString(),
    isComplete: true,
    ...docs,
  };

  DOCUMENTS_STORE[employeeId] = record;
  return record;
}

test("Employee Registration & Onboarding Document Verification Suite", async (t) => {
  await t.test("Registration of employees can only be performed by HR / Admin (non-HR rejected)", () => {
    assert.throws(
      () =>
        registerEmployee({
          email: "unauthorized.emp@galactic-3d.com",
          fullName: "Unauthorized User",
          operatorRole: "EMPLOYEE",
        }),
      /Only HR \/ Admin can register new employees/
    );
  });

  await t.test("HR/Admin can register new employee with default password Galactic@3D", () => {
    const regResult = registerEmployee({
      email: "kavita.sharma@galactic-3d.com",
      fullName: "Kavita Sharma",
      department: "Quality Assurance & Metrology",
      designation: "Quality Inspector",
    });

    assert.strictEqual(regResult.defaultPassword, "Galactic@3D");
    assert.strictEqual(regResult.user.role, "EMPLOYEE");
    assert.match(regResult.employeeId, /^G3D-EMP-\d{3}$/);
    assert.strictEqual(regResult.user.passwordHash, "Galactic@3D");
  });

  await t.test("Newly registered employee can successfully log in using default password Galactic@3D", () => {
    const profile = authenticate("kavita.sharma@galactic-3d.com", "Galactic@3D");
    assert.strictEqual(profile.email, "kavita.sharma@galactic-3d.com");
    assert.strictEqual(profile.fullName, "Kavita Sharma");
    assert.strictEqual(profile.role, "EMPLOYEE");
  });

  await t.test("Login fails if incorrect password is used for newly registered employee", () => {
    assert.throws(
      () => authenticate("kavita.sharma@galactic-3d.com", "WrongPassword!"),
      /Invalid corporate credentials/
    );
  });

  await t.test("Document upload validates file formats (allows images and PDF, rejects executables/text/etc)", () => {
    // Valid images
    assert.strictEqual(isValidFileType("aadhar.png", "image/png"), true);
    assert.strictEqual(isValidFileType("pan_card.jpg", "image/jpeg"), true);
    assert.strictEqual(isValidFileType("cheque.webp", "image/webp"), true);

    // Valid PDF
    assert.strictEqual(isValidFileType("noc_certificate.pdf", "application/pdf"), true);
    assert.strictEqual(isValidFileType("clearance.pdf", ""), true);

    // Invalid files
    assert.strictEqual(isValidFileType("malware.exe", "application/x-msdownload"), false);
    assert.strictEqual(isValidFileType("script.js", "text/javascript"), false);
    assert.strictEqual(isValidFileType("notes.txt", "text/plain"), false);
  });

  await t.test("Newly registered employee must upload Aadhar, PAN, and bank documents; NOC is optional", () => {
    const newEmpId = "G3D-EMP-003";
    // Before submission, documents are not complete
    assert.strictEqual(DOCUMENTS_STORE[newEmpId], undefined);

    // Submitting complete documents with accompanying information
    const submitted = submitOnboardingDocuments(newEmpId, {
      noc: { document: null },
      aadhar: {
        aadharNumber: "1234 5678 9012",
        nameOnAadhar: "Kavita Sharma",
        document: { fileName: "aadhar.jpg", fileType: "image/jpeg" },
      },
      pan: {
        panNumber: "ABCDE1234F",
        dob: "1994-06-15",
        document: { fileName: "pan.png", fileType: "image/png" },
      },
      bankDetails: {
        bankName: "HDFC Bank",
        accountNumber: "50100987654321",
        ifscCode: "HDFC0000123",
        accountHolderName: "Kavita Sharma",
        document: { fileName: "cheque.pdf", fileType: "application/pdf" },
      },
    });

    assert.strictEqual(submitted.isComplete, true);
    assert.strictEqual(DOCUMENTS_STORE[newEmpId].isComplete, true);
    assert.strictEqual(DOCUMENTS_STORE[newEmpId].bankDetails.bankName, "HDFC Bank");
    assert.strictEqual(DOCUMENTS_STORE[newEmpId].aadhar.aadharNumber, "1234 5678 9012");
  });

  await t.test("Submission fails when required details or any of the three mandatory files are missing", () => {
    assert.throws(
      () =>
        submitOnboardingDocuments("G3D-EMP-004", {
          noc: { document: null },
        }),
      /Valid 12-digit Aadhar number required/
    );

    assert.throws(
      () =>
        submitOnboardingDocuments("G3D-EMP-004", {
          aadhar: { aadharNumber: "123" },
        }),
      /Valid 12-digit Aadhar number required/
    );

    assert.throws(
      () =>
        submitOnboardingDocuments("G3D-EMP-004", {
          aadhar: {
            aadharNumber: "123456789012",
            document: { fileName: "aadhar.jpg" },
          },
          pan: {
            panNumber: "ABCDE1234F",
            document: { fileName: "pan.jpg" },
          },
          bankDetails: {
            bankName: "HDFC Bank",
            accountNumber: "123456",
            ifscCode: "HDFC0000123",
          },
        }),
      /Aadhar, PAN, and bank documents are required/
    );
  });

  await t.test("HR / Admin and pre-seeded demo accounts are NEVER prompted for document verification", () => {
    function shouldShowDocumentVerificationModal(user, isDemoMode, documentsStore) {
      const isHrOrAdmin =
        user?.role === "ADMIN / HR" ||
        user?.role === "ADMIN" ||
        user?.department === "Administration & HR" ||
        user?.email?.toLowerCase() === "admin@galactic-3d.com" ||
        user?.email?.toLowerCase().startsWith("admin");

      if (user && !isHrOrAdmin && user.role === "EMPLOYEE") {
        if (
          isDemoMode &&
          (user.email === "rajesh.kumar@galactic-3d.com" ||
            user.email === "priya.nair@galactic-3d.com")
        ) {
          return false;
        }

        const isComplete = documentsStore[user.employeeId]?.isComplete;
        return !isComplete;
      }
      return false;
    }

    // 1. HR / Admin in demo mode: MUST be false
    const hrUser = {
      employeeId: "G3D-EMP-001",
      email: "admin@galactic-3d.com",
      role: "ADMIN / HR",
      department: "Administration & HR",
    };
    assert.strictEqual(shouldShowDocumentVerificationModal(hrUser, true, DOCUMENTS_STORE), false);
    assert.strictEqual(shouldShowDocumentVerificationModal(hrUser, false, DOCUMENTS_STORE), false);

    // 2. Pre-seeded demo employees in demo mode: MUST be false
    const rajeshUser = {
      employeeId: "G3D-EMP-002",
      email: "rajesh.kumar@galactic-3d.com",
      role: "EMPLOYEE",
      department: "Metal 3D Printing (DMLS)",
    };
    assert.strictEqual(shouldShowDocumentVerificationModal(rajeshUser, true, DOCUMENTS_STORE), false);

    // 3. Brand new employee who hasn't uploaded docs: MUST be true
    const newEmployee = {
      employeeId: "G3D-EMP-099",
      email: "new.hire@galactic-3d.com",
      role: "EMPLOYEE",
      department: "Metal 3D Printing (DMLS)",
    };
    assert.strictEqual(shouldShowDocumentVerificationModal(newEmployee, true, DOCUMENTS_STORE), true);
  });
});
