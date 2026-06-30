import React from 'react'
import dynamic from 'next/dynamic'

const ApproveStaffData = dynamic(() => import('@/components/dashboard/ApproveStaffData'), { ssr: false })

export default function ApproveStaffDataPage() {
  return (
    <div className="p-6">
      <ApproveStaffData />
    </div>
  )
}
