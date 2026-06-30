import React from 'react'
import dynamic from 'next/dynamic'

// Client component dynamically imported to avoid server-side rendering issues
const ApproveData = dynamic(() => import('@/components/dashboard/ApproveData'), { ssr: false })

export default function RegistrarApproveDataPage() {
  return (
    <div className="p-6">
      <ApproveData />
    </div>
  )
}
