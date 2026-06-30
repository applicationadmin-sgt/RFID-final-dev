'use client'

import AuditLogs from './AuditLogs'

export default function StaffAuditLogs() {
  return (
    <AuditLogs
      departmentType="HR_NON_TEACHING"
      title="HR Non-Teaching Staff Audit Logs"
      description="Activity history and audit trail for HR Non-Teaching department"
    />
  )
}
