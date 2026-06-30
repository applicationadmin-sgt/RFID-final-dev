import React from 'react'
import dynamic from 'next/dynamic'

const FacultyReissueManagement = dynamic(() => import('@/components/dashboard/FacultyReissueManagement'), { ssr: false })

export default function FacultyReissueManagementPage() {
  return (
    <div className="p-6">
      <FacultyReissueManagement />
    </div>
  )
}
