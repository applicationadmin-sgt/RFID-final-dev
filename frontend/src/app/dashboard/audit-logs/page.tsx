import dynamic from 'next/dynamic'

const AuditLogs = dynamic(() => import('@/components/dashboard/AuditLogs'), { ssr: false })

export default function GlobalAuditLogsPage() {
  return (
    <div className="p-6">
      <AuditLogs 
        title="System Audit Logs"
        description="Complete audit trail of all system activities and changes"
      />
    </div>
  )
}
