import React from 'react'
import dynamic from 'next/dynamic'

const FacultyAuditLogs = dynamic(() => import('@/components/dashboard/FacultyAuditLogs'), { ssr: false })

export default function FacultyAuditLogsPage() {
  return (
    <div className="p-6">
      <FacultyAuditLogs />
    </div>
  )
}
