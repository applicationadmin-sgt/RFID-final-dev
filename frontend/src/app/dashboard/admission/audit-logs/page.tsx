import dynamic from 'next/dynamic'

const AuditLogs = dynamic(() => import('@/components/dashboard/AuditLogs'), { ssr: false })

export default function AdmissionAuditLogsPage() {
  return (
    <div className="p-6">
      <AuditLogs 
        departmentType="ADMISSION"
        title="Admission Department Audit Logs"
        description="Activity history and audit trail for Admission department"
      />
    </div>
  )
}
