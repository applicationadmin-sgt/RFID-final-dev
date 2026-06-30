import React from 'react'
import dynamic from 'next/dynamic'

const ApproveFacultyData = dynamic(() => import('@/components/dashboard/ApproveFacultyData'), { ssr: false })

export default function ApproveFacultyDataPage() {
  return (
    <div className="p-6">
      <ApproveFacultyData />
    </div>
  )
}
