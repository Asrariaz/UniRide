export const ACTIVE_TRANSPORT_SEMESTER = "Fall 2026";
export const SEMESTER_TRANSPORT_FEE = 62500;

export function hasApprovedSemesterPayment(payments, studentId) {
  return payments.some((payment) =>
    payment.studentId === studentId
    && payment.semester === ACTIVE_TRANSPORT_SEMESTER
    && payment.status === "Approved",
  );
}
