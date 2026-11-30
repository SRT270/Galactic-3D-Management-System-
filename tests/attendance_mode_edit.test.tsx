// Tests for AttendanceRegister mode editing permissions
import React from "react";
import { render, fireEvent, screen } from "@testing-library/react";
import { AttendanceRegister } from "@/components/attendance/AttendanceRegister";
import { AttendanceRecord, AttendanceMode } from "@/features/attendance/attendance.types";

describe("AttendanceRegister mode dropdown permissions", () => {
  const baseRecord = {
    id: "rec1",
    employeeId: "emp1",
    empCode: "E001",
    employeeName: "Alice",
    department: "Engineering",
    attendanceDate: "2023-09-01",
    mode: "Office",
    loginTime: "09:00",
    logoutTime: "18:00",
    loginApprovalStatus: "PENDING",
    logoutApprovalStatus: "PENDING",
    dailyUpdateSent: false,
    notes: "",
  };

  const mockUpdate = jest.fn().mockResolvedValue(undefined);

  test("HR/Admin (canEdit) can edit any row", async () => {
    render(
      <AttendanceRegister
        records={[baseRecord]}
        canEdit={true}
        currentUserId={undefined}
        currentUserEmpCode={undefined}
        onUpdateRecord={mockUpdate}
        onDeleteRecord={jest.fn()}
        onJudgeTime={jest.fn()}
        onResetRejectedTime={jest.fn()}
        onEmployeeSubmitTime={jest.fn()}
      />
    );
    const select = screen.getByDisplayValue("Office");
    expect(select).not.toBeDisabled();
    fireEvent.change(select, { target: { value: "WFH" } });
    expect(mockUpdate).toHaveBeenCalledWith("rec1", expect.objectContaining({ mode: "WFH" }));
  });

  test("Employee can edit only their own row", async () => {
    const otherRecord = { ...baseRecord, id: "rec2", employeeId: "emp2", empCode: "E002" };
    render(
      <AttendanceRegister
        records={[baseRecord, otherRecord]}
        canEdit={false}
        currentUserId="emp1"
        currentUserEmpCode={undefined}
        onUpdateRecord={mockUpdate}
        onDeleteRecord={jest.fn()}
        onJudgeTime={jest.fn()}
        onResetRejectedTime={jest.fn()}
        onEmployeeSubmitTime={jest.fn()}
      />
    );
    const ownSelect = screen.getAllByDisplayValue("Office")[0];
    expect(ownSelect).not.toBeDisabled();
    fireEvent.change(ownSelect, { target: { value: "Leave" } });
    expect(mockUpdate).toHaveBeenCalledWith("rec1", expect.objectContaining({ mode: "Leave" }));
    const otherSelect = screen.getAllByDisplayValue("Office")[1];
    expect(otherSelect).toBeDisabled();
  });
});
