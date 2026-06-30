import React from 'react'
import dynamic from 'next/dynamic'

const StaffImageCapture = dynamic(() => import('@/components/dashboard/StaffImageCapture'), { ssr: false })

export default function StaffImageCapturePage() {
  return (
    <div className="p-6">
      <StaffImageCapture />
    </div>
  )
}
