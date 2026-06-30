import React from 'react'
import dynamic from 'next/dynamic'

const StaffAuditLogs = dynamic(() => import('@/components/dashboard/StaffAuditLogs'), { ssr: false })

export default function StaffAuditLogsPage() {
  return (
    <div className="p-6">
      <StaffAuditLogs />
    </div>
  )
}
