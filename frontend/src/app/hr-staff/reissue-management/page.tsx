import React from 'react'
import dynamic from 'next/dynamic'

const StaffReissueManagement = dynamic(() => import('@/components/dashboard/StaffReissueManagement'), { ssr: false })

export default function StaffReissueManagementPage() {
  return (
    <div className="p-6">
      <StaffReissueManagement />
    </div>
  )
}
