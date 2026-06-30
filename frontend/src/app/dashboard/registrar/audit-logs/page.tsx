import dynamic from 'next/dynamic'

const AuditLogs = dynamic(() => import('@/components/dashboard/AuditLogs'), { ssr: false })

export default function RegistrarAuditLogsPage() {
  return (
    <div className="p-6">
      <AuditLogs 
        departmentType="REGISTRAR"
        title="Registrar Department Audit Logs"
        description="Activity history and audit trail for Registrar department"
      />
    </div>
  )
}
